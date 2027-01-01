// Veri katmanı. Uygulama yalnızca bu arayüzü kullanır; APK sürümünde aynı fonksiyonlar Strava REST API ve
// Open-Meteo ile yeniden yazılır (window.SOURCE değişir), geri kalan kod aynı kalır.
(function (root) {
  const DAY = 864e5;
  const errCode = e => (e && e.code) || 'upstream_error';
  // REST ve OAuth bağımsız yapılandırılır. Adres değişikliği için sürümden önce uyumluluk sınaması gerekir.


  const STRAVA = { api: 'https://www.strava.com/api/v3', oauth: 'https://www.strava.com/oauth' };

  // ---- claude.ai bağlayıcıları (Strava MCP + AccuWeather) ----
  function mcpSource(mcp) {
    const call = (srv, tool, input, stale, refresh) => mcp.callTool(srv, tool, input, { cache: { staleTime: stale, gcTime: 7 * DAY, refresh: !!refresh } }).then(r => r.payload);
    let wxSrv = null;
    async function wx(tool, q) {
      const names = wxSrv ? [wxSrv] : ['AccuWeather®', 'AccuWeather'];
      for (const n of names) {
        try { const p = await call(n, tool, { queryParams: q }, 30 * 60e3); wxSrv = n; return p; }
        catch (e) { if (n === names[names.length - 1] || !['server_not_connected', 'not_in_manifest', 'server_not_found'].includes(errCode(e))) throw e; }
      }
    }
    const kmh = s => { const m = /([\d.]+)/.exec(s || ''); return m ? +m[1] : 0; };
    return {
      name: 'Strava (claude.ai)',
      // Koşular, en yeniden eskiye, sayfa sayfa
      runs: (offset, first, refresh) => call('Strava', 'search_activities', { sport_types: ['Run', 'TrailRun', 'VirtualRun'], first, offset }, 5 * 60e3, refresh)
        .then(p => ({ items: (p.activities || []).map(norm), next: p.has_next_page ? p.next_offset : null, total: p.total_count })),
      // Rota çizgileri (harita arka planı ve rüzgâr sayfası için), sayfa sayfa
      polys: (offset, refresh) => call('Strava', 'search_activities', { sport_types: ['Run', 'TrailRun'], first: 100, offset, include_polyline: true }, 30 * 60e3, refresh)
        .then(p => ({ items: (p.activities || []).filter(a => a.reduced_polyline).map(a => [String(a.id), a.reduced_polyline]), next: p.has_next_page ? p.next_offset : null })),
      // Tek koşunun akışları (koşu detayı). Geçmiş koşu değişmez: 30 gün önbellek.
      streams: id => call('Strava', 'get_activity_streams', { activity_id: String(id), streams: ['time', 'distance', 'heart_rate', 'velocity_smooth', 'altitude', 'cadence', 'location'], resolution: 600 }, 30 * DAY),
      perf: id => call('Strava', 'get_activity_performance', { activity_id: String(id) }, 30 * DAY).then(p => ({
        hr: p.has_heartrate ? p.average_heartrate : null, mx: p.has_heartrate ? p.max_heartrate : null,
        be: Object.fromEntries((p.best_efforts || []).map(b => [b.type_value || b.name, b.value]))
      })),
      hrStream: id => call('Strava', 'get_activity_streams', { activity_id: String(id), streams: ['time', 'heart_rate'], resolution: 400 }, 30 * DAY)
        .then(p => ({ time: p.time, hr: p.heart_rate })),
      profile: () => call('Strava', 'get_athlete_profile', {}, DAY),
      allBest: () => call('Strava', 'get_athlete_best_efforts', { sports: ['Run'], best_effort_types: ['Fastest5k', 'Fastest10k', 'FastestHalfMarathon', 'FastestMarathon'] }, DAY).then(p => p.efforts || []),
      zones: () => call('Strava', 'get_athlete_zones', {}, DAY),
      wxSearch: q => wx('widgets-search-claude', { query: q }).then(p => (p && p.results || []).map(r => ({ key: r.locationKey, name: r.name }))),
      // Tahmin dilimleri: {t, lab, day, dir(°, geldiği yön), kmh (10 m), gust, temp, feel, rain(%), phrase, coarse}
      wxForecast: async key => {
        const q = { locationKey: key, unit: 'metric', lang: 'tr' };
        const [h, d] = await Promise.all([wx('widgets-hourly-claude', q), wx('widgets-daily-claude', q).catch(() => null)]);
        const out = (h && h.hourlyForecast || []).map(x => ({ t: new Date(x.date).getTime(), lab: new Date(x.date).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }), day: x.dayOfWeek, dir: x.extended.windDegrees, kmh: x.extended.windValue ?? kmh(x.extended.wind), gust: x.extended.gustsValue, temp: x.temperatureValue, feel: x.realFeelValue, rain: x.precipValue, phrase: x.phrase }));
        const last = out.length ? out[out.length - 1].t : 0;
        for (const x of (d && d.dailyForecast || [])) for (const [part, off, name] of [['day', 0, 'Gündüz'], ['night', 12, 'Gece']]) {
          const p = x[part]; if (!p) continue; const t = new Date(x.date).getTime() + off * 36e5; if (t <= last) continue;
          out.push({ t, lab: name, day: x.dayOfWeek + ' ' + x.shortDisplayDate, dir: p.extended.windDegrees, kmh: kmh(p.extended.wind), gust: kmh(p.extended.gusts), temp: p.temperature, feel: p.realFeelValue, rain: p.precipValue, phrase: p.phrase, coarse: true });
        }
        return out.filter(s => s.t > Date.now() - 36e5);
      }
    };
  }
  // ---- APK: Strava REST API + Open-Meteo (aynı arayüz) ----
  // auth: {token(): Promise<string>} — OAuth jetonunu tazeleyerek verir (app.js)
  function restSource(auth) {
    const API = STRAVA.api;
    const budget={resume:0,remaining:null};let queue=Promise.resolve();
    function slot(url,headers) {
      if(!url.startsWith(API))return fetch(url,{headers});
      const run=async()=>{
        if(Date.now()<budget.resume)throw Object.assign(new Error('Kota bekleniyor'),{code:'rate_limited'});
        const res=await fetch(url,{headers});
        const hdr=name=>res.headers?.get?.(name), vals=n=>(hdr(n)||'').split(',').filter(Boolean).map(Number);
        const limits=vals('X-ReadRateLimit-Limit'),used=vals('X-ReadRateLimit-Usage');
        if(limits.length&&limits.length===used.length)budget.remaining=limits.map((v,i)=>v-used[i]);
        const now=Date.now(),reset=budget.remaining?.[1]<=0?DAY:900000, next=(Math.floor(now/reset)+1)*reset;
        if(res.status===429||budget.remaining?.some(x=>x<=0))budget.resume=Math.max(next,now+(Number(hdr('Retry-After'))||0)*1000);
        return res;
      };
      const pending=queue.then(run);queue=pending.then(()=>{},()=>{});return pending;
    }
    async function get(url) {
      const r = await slot(url, url.startsWith(API) ? { Authorization: 'Bearer ' + await auth.token() } : {});
      if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { code: r.status === 401 ? 'needs_reauth' : r.status === 429 ? 'rate_limited' : r.status >= 500 ? 'server_unavailable' : 'tool_error' });
      return r.json();
    }
    const RUN = ['Run', 'TrailRun', 'VirtualRun'];
    // Strava en iyi eforun adını hesabın dilinde yollar ("Half-Marathon", "Yarı Maraton"): mesafesiyle eşlenir (metre, Strava yuvarlar: 805, 3219, 16090, 21097), mesafe yoksa İngilizce adıyla
    const BE = { '400m': 'Fastest400', '1/2 mile': 'FastestHalfMile', '2k': 'Fastest2k', '3k': 'Fastest3k', '5 mile': 'Fastest5Mile', '1k': 'Fastest1k', '1 mile': 'FastestMile', '2 mile': 'Fastest2Mile', '5k': 'Fastest5k', '10k': 'Fastest10k', '15k': 'Fastest15k', '10 mile': 'Fastest10Mile', '20k': 'Fastest20k', 'half-marathon': 'FastestHalfMarathon', '30k': 'Fastest30k', 'marathon': 'FastestMarathon' }, be = b => Object.keys(root.RM.DIST).find(k => Math.abs(b.distance / root.RM.DIST[k] - 1) < 0.005) || BE[String(b.name).toLowerCase()];
    const page = (offset, n) => get(API + '/athlete/activities?per_page=' + n + '&page=' + (Math.floor(offset / n) + 1));
    // Strava akışları tam çözünürlükte gelir; MCP'deki gibi ~600 noktaya seyrelt
    const thin = (o, max) => { const n = (o.time || []).length, k = Math.max(1, Math.ceil(n / max)), out = {}; for (const key in o) out[key] = o[key].filter((_, i) => i % k === 0 || i === n - 1); return out; };
    const streams = async (id, keys, max) => {
      const j = await get(API + '/activities/' + id + '/streams?key_by_type=true&keys=' + keys.join(','));
      const m = { heartrate: 'heart_rate', latlng: 'location' }, o = {};
      for (const k in j) o[m[k] || k] = k === 'cadence' ? j[k].data.map(x => x * 2) : j[k].data; // Strava koşu kadansı tek bacak
      return thin(o, max);
    };
    const WMO = c => c === 0 ? 'Açık' : c <= 2 ? 'Az bulutlu' : c === 3 ? 'Kapalı' : c <= 48 ? 'Sis' : c <= 57 ? 'Çisenti' : c <= 67 ? 'Yağmur' : c <= 77 ? 'Kar' : c <= 82 ? 'Sağanak' : c <= 86 ? 'Kar sağanağı' : 'Gök gürültülü';
    return {
      name: 'Strava',budget,
      runs: (offset, first) => page(offset, first).then(a => ({ items: a.filter(x => RUN.includes(x.sport_type)).map(normRest).filter(r=>Number.isFinite(r.t)&&r.time>0&&r.dist>0), next: a.length === first ? offset + first : null, total: null })),
      polys: offset => page(offset, 200).then(a => ({ items: a.filter(x => RUN.includes(x.sport_type) && x.map && x.map.summary_polyline).map(x => [String(x.id_str ?? x.id), x.map.summary_polyline]), next: a.length === 200 ? offset + 200 : null })),
      streams: id => streams(id, ['time', 'distance', 'heartrate', 'velocity_smooth', 'altitude', 'cadence', 'latlng', 'watts'], Infinity),
      perf: id => get(API + '/activities/' + id).then(p => ({
        hr: p.has_heartrate ? p.average_heartrate : null, mx: p.has_heartrate ? p.max_heartrate : null,
        be: Object.fromEntries((p.best_efforts || []).filter(b => be(b) && b.elapsed_time > 0).map(b => [be(b), b.elapsed_time])), v: 3
      })),
      perfV: 3, // eski sürümün eşleyemediği en iyi eforlar için kayıtlar bir kez yeniden çekilir (syncPerf)
      hrStream: id => streams(id, ['time', 'heartrate'], 4000).then(p => ({ time: p.time, hr: p.heart_rate })),
      profile: () => get(API + '/athlete').then(a => ({ id:a.id_str || (a.id==null?null:String(a.id)), first_name: a.firstname, last_name: a.lastname, weight: a.weight, location: { city: a.city }, shoes: (a.shoes || []).map(g => ({ id: g.id, name: g.name || g.nickname || 'Ayakkabı', km: (g.distance || 0) / 1000, primary: !!g.primary, retired: !!g.retired })) })),
      ayak: id => get(API + '/gear/' + encodeURIComponent(id)).then(g => ({ name: g.name || g.nickname || 'Ayakkabı', km: (g.distance || 0) / 1000 })),
      allBest: async () => [], // REST'te yok: rekorlar koşu başına en iyi eforlardan çıkarılır (app.js best())
      zones: () => get(API + '/athlete/zones'),
      wxSearch: q => get('https://geocoding-api.open-meteo.com/v1/search?count=1&language=tr&name=' + encodeURIComponent(q))
        .then(j => (j.results || []).map(r => ({ key: r.latitude + ',' + r.longitude, name: r.name + (r.admin1 && r.admin1 !== r.name ? ', ' + r.admin1 : '') }))),
      // Strava REST koşularında hava kaydı yok: geçmiş saatlik rüzgâr/sıcaklık/yağış Open-Meteo'dan (yerel saat, m/s, mm).
      // Arşiv son ~5 günü içermez: son 90 günün koşuları tahmin servisinin geçmiş günlerinden (past_days), daha eskiler arşivden.
      wxHistory: (key, d0, d1, recent) => { const [la, lo] = key.split(','), q = 'latitude=' + la + '&longitude=' + lo + '&hourly=temperature_2m,precipitation,wind_speed_10m,wind_direction_10m&wind_speed_unit=ms'; // saatler GMT: uygulama koşu saatini UTC ile eşler
        return get(recent ? 'https://api.open-meteo.com/v1/forecast?' + q + '&forecast_days=1&past_days=' + Math.min(92, Math.ceil((Date.now() - Date.parse(d0)) / DAY) + 1) : 'https://archive-api.open-meteo.com/v1/archive?' + q + '&start_date=' + d0 + '&end_date=' + d1).then(j => j.hourly); },
      // 24 saat saatlik, sonra 3 saatte bir (kaba) dilim; saatler cihazın yerel saati
      wxForecast: async key => {
        const [la, lo] = key.split(','), yer = 'latitude=' + la + '&longitude=' + lo, h = (await get('https://api.open-meteo.com/v1/forecast?' + yer + '&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation_probability,precipitation,snowfall,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,is_day&wind_speed_unit=kmh&timezone=auto&forecast_days=3&past_days=1')).hourly;
        const q = (await get('https://air-quality-api.open-meteo.com/v1/air-quality?' + yer + '&hourly=european_aqi&timezone=auto&forecast_days=3').catch(() => null))?.hourly, aqi = new Map((q?.time || []).map((t, i) => [t, q.european_aqi[i]])); // hava kirliliği ayrı servisten; gelmezse yalnız o bilgi eksik kalır
        const now = Date.now(), out = [];
        h.time.forEach((ts, i) => {
          const t = new Date(ts).getTime(), ahead = (t - now) / 36e5; if (ahead < -1 || ahead > 60) return;
          if(![h.wind_direction_10m[i],h.wind_speed_10m[i],h.temperature_2m[i]].every(Number.isFinite))return;
          const coarse = ahead > 24; if (coarse && new Date(t).getHours() % 3) return;
          out.push({ t, lab: new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }), day: new Date(t).toLocaleDateString('tr-TR', { weekday: 'short' }), dir: h.wind_direction_10m[i], kmh: h.wind_speed_10m[i], gust: h.wind_gusts_10m[i], temp: h.temperature_2m[i], feel: h.apparent_temperature?.[i] ?? h.temperature_2m[i], rain: h.precipitation_probability?.[i] ?? null, phrase: WMO(h.weather_code[i]), code: h.weather_code[i], coarse,
            mm: h.precipitation?.[i] ?? null, kar: h.snowfall?.[i] ?? null, gunduz: h.is_day?.[i] ?? null, nem: h.relative_humidity_2m?.[i] ?? null, aqi: aqi.get(ts) ?? null, p12: h.precipitation ? h.precipitation.slice(Math.max(0, i - 11), i + 1).reduce((a, b) => a + (b || 0), 0) : null }); // p12: önceki 12 saatin yağışı (mm)
        });
        return out.filter(s => s.t > now - 36e5);
      }
    };
  }
  // Strava REST özetini aynı biçime çevir. start_date_local yerel saattir ama sonunda 'Z' taşır.
  function normRest(a) {
    return { id: String(a.id_str ?? a.id), timeUncertain: /T00:00:0[01](?:\.0+)?Z?$/.test(a.start_date_local) && a.start_date === a.start_date_local, utc:Date.parse(a.start_date)||null, localStart:a.start_date_local, t:a.start_date && !(/T00:00:0[01]Z$/.test(a.start_date_local)&&a.start_date===a.start_date_local) ? Date.parse(a.start_date) : new Date(String(a.start_date_local).replace('Z', '')).getTime(), dist: a.distance || 0, time: a.moving_time || 0, v: a.average_speed || 0, re: a.suffer_score ?? null, wx: null, name: a.name || '', sport: a.sport_type, cad: a.average_cadence ? a.average_cadence * 2 : null, elev: a.total_elevation_gain ?? null, loc: a.location_city || '', gear: a.gear_id || null };
  }
  // ---- Intervals.icu koşu kaynağı (aynı biçim; kimlik 'i…', src 'icu') ----
  // icu: {key, id} (Ayarlar'daki API anahtarı). Intervals, Strava'dan aktarılan koşuları API'de vermez (yalnız kimlik ve not döner): listeden atılır.
  // Listede en iyi efor ve rota çizgisi yoktur, ikisi de saniyelik kayıttan çıkarılır. Akış adları 'heartrate' ve 'latlng' (enlem data, boylam data2).
  const EFOR = { Fastest400: 400, FastestHalfMile: 804.67, Fastest1k: 1000, FastestMile: 1609.34, Fastest2Mile: 3218.69, Fastest5k: 5000, Fastest10k: 10000, Fastest15k: 15000, Fastest10Mile: 16093.4, Fastest20k: 20000, FastestHalfMarathon: 21097.5, Fastest30k: 30000, FastestMarathon: 42195 }; // Strava'nın verdiği mesafeler
  // En hızlı kesintisiz bölüm, geçen süreyle (Strava gibi durmalar dahil). Bölüm bir kayıt noktasında başlar, sonu iki nokta arasında bulunur
  function eforlar(time, ham) {
    const be = {}, dist = [0]; if (!time || !ham || time.length !== ham.length) return be;
    for (let i = 1; i < ham.length; i++) dist.push(dist[i - 1] + Math.min(ham[i] - ham[i - 1], 10 * (time[i] - time[i - 1]))); // 10 m/sn üstü koşu değil, konum sıçramasıdır
    for (const k in EFOR) { const D = EFOR[k]; let en = Infinity;
      for (let i = 0, j = 0; i < dist.length; i++) { while (j < dist.length && dist[j] - dist[i] < D) j++; if (j === dist.length) break;
        const a = dist[j] - dist[j - 1], t = time[j] - (a > 0 ? (dist[j] - dist[i] - D) / a * (time[j] - time[j - 1]) : 0) - time[i]; if (t < en) en = t; }
      if (en < Infinity) be[k] = Math.round(en); }
    return be;
  }
  // Rota çizgisi (RM.decode'un okuduğu biçim), en çok 300 nokta
  function cizgi(P) {
    if (!P || P.length < 2) return ''; const k = Math.max(1, Math.ceil(P.length / 300)); let o = '', la = 0, lo = 0;
    const yaz = d => { let v = d < 0 ? ~(d << 1) : d << 1, r = ''; while (v >= 32) { r += String.fromCharCode((32 | v & 31) + 63); v >>= 5; } return r + String.fromCharCode(v + 63); };
    P.forEach((q, i) => { if (i % k && i !== P.length - 1) return; const a = Math.round(q[0] * 1e5), b = Math.round(q[1] * 1e5); o += yaz(a - la) + yaz(b - lo); la = a; lo = b; });
    return o;
  }
  // Koşuda adım sayısı kaynağa göre tek bacağın ya da iki bacağın olabilir. İki bacakla 110'un altında koşulmaz
  const ikiBacak = c => c > 0 && c < 110 ? 2 : 1;
  // Huawei nabzı ve adımı 5 saniyede bir yazar. Kısa boşluk (≤ sn) iki okumanın arasından doldurulur, daha uzunu 0 kalır: ölçüm yok demektir
  function doldur(a, time, sn) {
    const n = a.length, out = new Array(n).fill(0); let p = -1;
    for (let i = 0; i < n; i++) { if (!(a[i] > 0)) continue; out[i] = a[i];
      if (i - p > 1 && time[i] - time[Math.max(p, 0)] <= sn) for (let q = p + 1; q < i; q++) out[q] = p < 0 ? a[i] : a[p] + (a[i] - a[p]) * (time[q] - time[p]) / (time[i] - time[p] || 1);
      p = i; }
    if (p >= 0) for (let q = p + 1; q < n && time[q] - time[p] <= sn; q++) out[q] = a[p];
    return out;
  }
  // Mesafe ve yükselti: boşlukta son değer sürer, baştaki boşluk ilk değeri alır
  const surdur = a => { let p = a.find(Number.isFinite); return a.map(x => p = Number.isFinite(x) ? x : p); };
  function icuAkis(j) {
    const x = Object.fromEntries((Array.isArray(j) ? j : []).filter(q => q && Array.isArray(q.data) && q.data.some(Number.isFinite)).map(q => [q.type, q])), D = x.distance && x.distance.data;
    if (!D) return {}; const n = D.length, time = x.time && x.time.data.length === n && x.time.data.every(Number.isFinite) ? x.time.data : D.map((_, i) => i), al = k => x[k] && x[k].data.length === n ? x[k].data : null, o = { time };
    let m = 0; o.distance = surdur(D).map(d => m = Math.max(m, d)); // mesafe geri gitmez
    const v = al('velocity_smooth'); o.velocity_smooth = v ? v.map((y, i) => Number.isFinite(y) ? y : i && time[i] > time[i - 1] ? (o.distance[i] - o.distance[i - 1]) / (time[i] - time[i - 1]) : 0) : o.distance.map((d, i) => i && time[i] > time[i - 1] ? (d - o.distance[i - 1]) / (time[i] - time[i - 1]) : 0);
    const h = al('heartrate'); if (h) o.heart_rate = doldur(h, time, 15).map(Math.round);
    const c = al('cadence'); if (c) { const s = c.filter(y => y > 0).sort((a, b) => a - b), k = ikiBacak(s[Math.floor(s.length * 0.9)]); o.cadence = doldur(c, time, 15).map(y => Math.round(y * k)); }
    const w = al('watts'); if (w) o.watts = w.map(y => y > 0 ? y : 0); // yalnız güç ölçen saat ya da sensör yazar
    const e = al('altitude'); if (e) o.altitude = surdur(e);
    const la = al('latlng'), lo = la && x.latlng.data2; if (lo && lo.length === n) { let i = la.findIndex((y, q) => Number.isFinite(y) && Number.isFinite(lo[q])), p = [la[i], lo[i]]; o.location = la.map((y, q) => p = Number.isFinite(y) && Number.isFinite(lo[q]) ? [y, lo[q]] : p);
      const g = gpsMesafe(o, la.filter((y, q) => Number.isFinite(y) && Number.isFinite(lo[q])).length); if (g) Object.assign(o, g); }
    return o;
  }
  // Huawei'nin gönderdiği dosyada mesafe ilk dakikalarda yarım yazılıp eksiği son dakikaya eklenebiliyor (saatin kendi ekranında doğru); 5K 50 sn hızlı çıkıyordu.
  // Toplam tuttuğu için mesafeden anlaşılmaz: konum kaydı sağlamsa ve saatin mesafesiyle ayrışıyorsa mesafe ve hız konumdan alınır, yoksa null
  function gpsMesafe(o, dolu) {
    const P = o.location, D = o.distance, T = o.time, n = P.length, top = D.at(-1) - D[0], G = [0], rad = Math.PI / 180; if (n < 60 || dolu < 0.98 * n || !(top > 0)) return null;
    for (let i = 1; i < n; i++) { const [a, b] = P[i - 1], [c, d] = P[i], m = 6371008.8 * Math.hypot((c - a) * rad, (d - b) * rad * Math.cos((a + c) / 2 * rad)), dt = T[i] - T[i - 1];
      if (m > 12 * Math.max(1, dt)) return null; G.push(G[i - 1] + m); } // sıçrama: tünel ya da konum hatası, saate güvenilir
    const k = top / G[n - 1]; if (!(k > 0.95 && k < 1.05)) return null;
    if (!D.some((d, i) => Math.abs(d - D[0] - G[i] * k) > Math.max(20, 0.003 * top))) return null;
    const s = Math.min(1, k), distance = G.map(x => x * s); let a = 0, b = 0; // konumun titremesi yolu yalnız uzatır: saatin toplamını geçmez
    return { gps: true, distance, velocity_smooth: T.map(t => { while (T[a] < t - 5) a++; while (b < n - 1 && T[b + 1] <= t + 5) b++; return T[b] > T[a] ? (distance[b] - distance[a]) / (T[b] - T[a]) : 0; }) };
  }
  // Saniyelik kayıt koşunun kendi toplamlarıyla tutmalı: toplam mesafe aynı, süre hareket süresinden kısa olamaz. Tutmuyorsa (eksik nokta, başka mesafe ölçüsü)
  // kayıt toplamlara ölçeklenir; yoksa tempo ve en iyi eforlar olduğundan hızlı çıkar. %20'den büyük fark düzeltilmez, kayıt başka bir şeydir
  function denkle(s, a) {
    const D = s.distance, T = s.time; if (!a || !D || D.length < 2) return s;
    const kd = a.distance / D.at(-1), sn = T.at(-1) - T[0], kt = a.moving_time / sn, iyi = k => k > 0.8 && k < 1.2, d = !s.gps && iyi(kd) && Math.abs(kd - 1) > 0.003 ? kd : 1, t = iyi(kt) && kt > 1.003 ? kt : 1;
    return d === 1 && t === 1 ? s : { ...s, distance: D.map(x => x * d), time: T.map(x => Math.round((T[0] + (x - T[0]) * t) * 10) / 10), velocity_smooth: s.velocity_smooth.map(x => x * d / t) };
  }
  function intervalsSource(icu) {
    const B = 'https://intervals.icu/api/v1', aid = () => (String(icu.id || '0').replace(/^i/i, '') === '0' ? '0' : 'i' + String(icu.id).replace(/^i/i, '')), gun = t => new Date(t).toLocaleDateString('sv-SE');
    async function get(url) {
      const r = await fetch(B + url, { headers: { Authorization: 'Basic ' + btoa('API_KEY:' + icu.key), Accept: 'application/json' } });
      if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { code: r.status === 401 || r.status === 403 ? 'needs_reauth' : r.status === 429 ? 'rate_limited' : r.status >= 500 ? 'server_unavailable' : 'tool_error' });
      return r.json();
    }
    const RUNS = ['Run', 'TrailRun', 'VirtualRun'], ok = a => a && RUNS.includes(a.type) && a.start_date_local && a.distance > 0 && a.moving_time > 0, ham = new Map(), son = new Map();
    const al = async t => { const a = await get('/athlete/' + aid() + '/activities?oldest=' + gun(t || Date.UTC(2000, 0, 1)) + '&newest=' + gun(Date.now() + DAY)); return Array.isArray(a) ? a : []; };
    // Aynı koşunun kaydı rekor, rota ve koşu özeti için art arda istenir: son birkaçı bellekte tutulur
    const ozet = async id => { if (!ham.has(id)) ham.set(id, await get('/activity/' + encodeURIComponent(id))); return ham.get(id); };
    const streams = id => { if (!son.has(id)) { const s = Promise.all([get('/activity/' + encodeURIComponent(id) + '/streams.json?types=time,distance,heartrate,velocity_smooth,altitude,cadence,latlng,watts'), ozet(id).catch(() => null)]).then(([j, a]) => denkle(icuAkis(j), a)); son.set(id, s); s.catch(() => son.delete(id)); if (son.size > 8) son.delete(son.keys().next().value); } return son.get(id); };
    return {
      name: 'Intervals.icu', streams, hrStream: id => streams(id).then(s => ({ time: s.time, hr: s.heart_rate })),
      list: async t => { const a = (await al(t)).filter(ok); for (const x of a) ham.set(String(x.id), x); return { owner: a[0] && a[0].icu_athlete_id ? String(a[0].icu_athlete_id) : null, items: a.map(normIcu).filter(r => Number.isFinite(r.t)) }; },
      perf: async id => { const a = await ozet(id), s = await streams(id).catch(e => { if (e.code === 'tool_error') return {}; throw e; }), h = (s.heart_rate || []).filter(x => x > 40);
        return { hr: a.average_heartrate || (h.length ? h.reduce((x, y) => x + y, 0) / h.length : null), mx: a.max_heartrate || (h.length ? h.reduce((x, y) => Math.max(x, y), 0) : null), be: eforlar(s.time, s.distance) }; },
      poly: async id => cizgi((await streams(id)).location),
      profile: async () => { const a = await get('/athlete/' + aid()), [f, ...l] = String(a.name || '').trim().split(/\s+/); return { icu: String(a.id || '0'), first_name: a.firstname || f || '', last_name: a.lastname || l.join(' '), weight: a.icu_weight || a.weight || null, location: { city: a.city } }; },
      // Kaynak denetimi (Ayarlar): Intervals'taki koşular kaynağa göre, kaç tanesi API'de kullanılabilir, en yenisinin akışında ne var
      audit: async () => { const a = (await al()).filter(x => x && (RUNS.includes(x.type) || x.source === 'STRAVA')), by = {};
        for (const x of a) { const k = x.source || 'bilinmiyor'; by[k] = by[k] || { n: 0, ok: 0 }; by[k].n++; if (ok(x)) by[k].ok++; }
        const last = a.filter(ok).sort((x, y) => String(y.start_date_local).localeCompare(String(x.start_date_local)))[0];
        let st = null; if (last) try { const s = await streams(String(last.id)); st = Object.keys(s).filter(k => s[k] && s[k].length); } catch (e) { st = 'hata: ' + e.message; }
        return { by, last: last ? normIcu(last) : null, streams: st }; }
    };
  }
  function normIcu(a) {
    const utc = /Z$/.test(a.start_date || '') ? Date.parse(a.start_date) : NaN;
    return { id: String(a.id), src: 'icu', t: Number.isFinite(utc) ? utc : new Date(String(a.start_date_local).replace('Z', '')).getTime(), dist: a.distance || 0, time: a.moving_time || 0, v: a.distance / a.moving_time || 0, re: null, wx: null, name: a.name || '', sport: a.type, cad: a.average_cadence ? a.average_cadence * ikiBacak(a.average_cadence) : null, elev: a.total_elevation_gain ?? null, loc: '', gear: null };
  }

  // ---- İki kaynaktan gelen aynı koşu ----
  // Koşunun kimliği hiç değişmez: notlar, Eir'in kaydı ve hesaplar kimliğe bağlıdır. İlk hangi kaynaktan geldiyse o kimlik kalır, ötekinin kimliği alt'a yazılır.
  // src 'icu': koşunun sayıları ve ayrıntısı Intervals'tan. st.icuFrom: geçiş anı; daha eski koşular Strava'dan geldiği gibi kalır, geçmişteki sayılar oynamaz.
  const icuMu = id => String(id)[0] === 'i', telMi = id => String(id)[0] === 'd', tur = id => icuMu(id) ? 'i' : telMi(id) ? 'd' : 's'; // d: kaydı telefonda duran koşu (dosyadan ya da Health Connect'ten)
  // Bir kişi aynı anda iki koşu yapamaz: kayıtların yarısından çoğu üst üste biniyorsa ya da başlangıç ±5 dk ve mesafe ±%3 (en az 200 m) ise aynı koşudur
  const ayniKosu = (a, b) => { const x = (a.time || 0) * 1e3, y = (b.time || 0) * 1e3;
    return Math.min(a.t + x, b.t + y) - Math.max(a.t, b.t) > Math.min(x, y) / 2 && x > 0 && y > 0 || Math.abs(a.t - b.t) <= 5 * 60e3 && Math.abs(a.dist - b.dist) <= Math.max(200, 0.03 * b.dist); };
  const yakin = (runs, x) => runs.filter(r => (tur(x.id) !== 's' || tur(r.id) !== 's') && ayniKosu(r, x)).sort((a, b) => Math.abs(a.t - x.t) - Math.abs(b.t - x.t))[0];
  // Kaynaktan gelen bir koşuyu listeye katar. Dönen: yeni eklendiyse true
  function kat(st, x) {
    let i = st.runs.findIndex(r => r.id === x.id || r.alt === x.id), r = st.runs[i];
    if (!r) {
      r = yakin(st.runs, x); if (!r) { if (x.src === 'icu' && x.t < (st.icuFrom || 0)) return false; st.runs.push(x); return true; }
      if (r.alt || telMi(x.id) || tur(r.id) === tur(x.id)) return false; // aynı koşunun aynı kaynaktaki ikinci kaydı
      i = st.runs.indexOf(r); r = st.runs[i] = { ...r, alt: x.id };
    }
    if (telMi(r.id)) { st.runs[i] = { ...r, gear: x.gear || r.gear, loc: r.loc || x.loc, re: x.re ?? r.re }; return false; } // telefondaki kaydın sayıları sonradan bağlanan hesapla oynamaz
    if (x.src !== 'icu' && r.src === 'icu') { st.runs[i] = { ...r, gear: x.gear || r.gear, loc: r.loc || x.loc, re: x.re ?? r.re }; return false; } // Strava'dan yalnız ayakkabı ve yer
    if (x.src === 'icu' && r.src !== 'icu' && r.t < (st.icuFrom || 0)) return false; // eski koşu: yalnız kimliği bilinir
    const olcu = r.ham && { ...r, ...r.ham }, degisti = ['t', 'time', 'dist', 'v', 'sport'].some(k => (olcu || r)[k] !== x[k]); // ham: kaynağın ölçtüğü mesafe; koşuda yazan, aynı yoldaki öteki koşularla düzeltilmiş olandır
    if (degisti) { r = { ...r }; delete r.ham;
      if (r.src === x.src || r.src !== 'icu' && x.src !== 'icu') { (st.changed ||= []).push(r.id); for (const k of ['perf', 'lt', 'dec', 'wxh']) if (st[k]) delete st[k][r.id]; }
      else { if (st.perf?.[r.id]) st.perf[r.id].v = 0; if (st.dec?.[r.id]) st.dec[r.id].algo = 0; } // Strava'dan Intervals'a geçen koşu: yenisi okunana kadar eldeki nabız durur
    }
    st.runs[i] = { ...r, ...x, ...(r.ham ? { dist: r.dist, v: r.v } : {}), id: r.id, ...(r.alt ? { alt: r.alt } : {}), gear: x.gear || r.gear || null, loc: x.loc || r.loc, re: x.re ?? r.re, name: x.name || r.name };
    return false;
  }
  // Intervals.icu'daki koşuları alır: ilk seferde ve haftada bir hepsi (eskilerin yalnız kimliği eşlenir), arada son 30 gün
  async function syncIcu(icu, st, force) {
    const hep = force || !st.icuFull || Date.now() - st.icuFull > 7 * DAY, L = await icu.list(hep ? 0 : Date.now() - 30 * DAY);
    if (L.owner && st.icuOwner && st.icuOwner !== L.owner) throw Object.assign(new Error('başka hesap'), { code: 'other_owner' });
    st.icuFrom ??= st.runs.length ? st.runs.reduce((a, r) => Math.max(a, r.t), 0) + 5 * 60e3 : 0; if (L.owner) st.icuOwner = L.owner;
    const uzak = x => { const r = yakin(st.runs, x); return r ? Math.abs(r.t - x.t) : 0; }; let n = 0;
    for (const [x] of L.items.map(x => [x, uzak(x)]).sort((a, b) => a[1] - b[1])) if (kat(st, x)) n++; // aynı koşunun iki kaydı varsa en yakını
    st.runs.sort((a, b) => b.t - a.t); if (hep) st.icuFull = Date.now(); st.lastSync = Date.now(); save(st); return n;
  }
  // Ayrıntıyı koşunun kendi kaynağından, orada yoksa öteki kayıttan okur. bul(id): telefondaki koşu; V: {strava, icu} hangisi bağlı. Hava işlevleri hep temel'den (Open-Meteo)
  function kaynak(temel, icu, V, bul) {
    const yol = id => { const r = bul(id) || { id }, I = [r.id, r.alt].filter(Boolean).map(String), i = I.find(icuMu), s = I.find(x => tur(x) === 's'), a = V.icu && i && [icu, i], b = V.strava && s && [temel, s], t = r.yer && [telefon, r.id]; return [telMi(r.id) && t, ...(r.src === 'icu' || !s ? [a, b] : [b, a]), !telMi(r.id) && t].filter(Boolean); };
    const oku = async (id, f, tam) => { const L = yol(id); let en = null; if (!L.length) throw Object.assign(new Error('kaynak yok'), { code: 'tool_error' });
      for (const [k, [q, x]] of L.entries()) try { const v = await q[f](x); if (tam(v)) return v; en ||= v; } catch (e) { if (k === L.length - 1 && !en) throw e; }
      return en; };
    return Object.assign({}, temel, {
      name: [V.icu && 'Intervals.icu', V.strava && 'Strava'].filter(Boolean).join(' ve '), budget: V.strava ? temel.budget : undefined, var: r => yol(r.id).length > 0,
      // Rekor ve nabız koşunun kendi kaynağından: iki kayıt mesafeyi ayrı ölçer (aynı koşunun 5K'sı 23:22 ile 22:29 çıktı). Strava sınırı dolunca ya da bağlantı kopunca
      // ötekine geçilmez, beklenir. k: 's' Strava'ya soruldu, 'g' yalnız Intervals (mesafe konumla denetlendi; eskisi 'i'). asil: koşunun kendi kaynağı şu an bağlı mı
      asil: r => r.src === 'icu' ? V.icu : telMi(r.id) ? true : V.strava && !icuMu(r.id),
      perf: async id => { const r = bul(id) || { id }; let p = null, k = 'g';
        if (r.src !== 'icu' && tur(r.id) === 's' && V.strava) { k = 's'; try { p = await temel.perf(String(r.id)); } catch (e) { if (!r.alt || !V.icu || (e.code ? errCode(e) : 'offline') !== 'tool_error') throw e; } }
        return { ...(p && p.hr ? p : await oku(id, 'perf', q => q.hr).catch(e => { if (p) return p; throw e; })), v: temel.perfV, k }; }, streams: async id => { const s = await oku(id, 'streams', s => s.velocity_smooth && s.velocity_smooth.length), k = (bul(id) || {}).ham?.k;
        return k && s && s.distance && s.velocity_smooth ? { ...s, hamD: s.distance, distance: RM.rotaKoy(s.distance, k), velocity_smooth: RM.rotaHiz(s.velocity_smooth, s.distance, k) } : s; }, hrStream: id => oku(id, 'hrStream', s => s.hr),
      polys: V.strava ? temel.polys : async () => ({ items: [], next: null }), poly: V.icu ? id => { const r = bul(id), i = r && [r.id, r.alt].find(x => x && icuMu(x)); return i ? icu.poly(i) : ''; } : null,
      profile: V.strava ? temel.profile : V.icu ? icu.profile : async () => null, allBest: V.strava ? temel.allBest : async () => [], ayak: V.strava ? temel.ayak : null
    });
  }
  // Strava özetini uygulamanın tek biçimine çevir. start_local yerel saattir.
  function norm(a) {
    const s = a.summary || {};
    return { id: String(a.id), t: new Date(a.start_local).getTime(), dist: s.distance || 0, time: s.moving_time || 0, v: s.avg_speed || 0, re: s.relative_effort ?? null, wx: a.weather || null, name: a.name || '', sport: a.sport_type, cad: s.avg_cadence || null, elev: s.elevation_gain ?? null, loc: a.location_summary || '' };
  }

  // ---- Yerel önbellek + senkron ----
  // 4.1 Kalıcı kayıt IndexedDB'de ('kl' veritabanı, 'kv' deposu; anahtarlar 'st' koşular+nabız+akış özetleri, 'polys' rota çizgileri,
  // 'well' sağlık). localStorage ~5 MB ile sınırlı ve yazma hatası sessiz kalıyordu. Eski localStorage kaydı (kl.v2, kl.polys, kl.icu.w)
  // açılışta bir kez IndexedDB'ye taşınır ve yazma başarılı olunca silinir; localStorage'da kayıt varsa o yazılır (eski sürümün yazdığı
  // daha yenidir). IndexedDB yoksa localStorage'a yazılır. Yazma hatası onErr ile ekrana gider.
  const OLD = { st: 'kl.v2', polys: 'kl.polys', well: 'kl.icu.w' };
  const ls = k => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch { return null; } };
  const DB = { ok: typeof indexedDB !== 'undefined', onErr: null, onSave: null, n: 0 }; // onSave: başarılı her kayıttan sonra (APK'da kalıcı ayna)
  const idb = (mode, f) => new Promise((ok, no) => { const q = indexedDB.open('kl', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onerror = () => no(q.error);
    q.onsuccess = () => { const db = q.result; let t, r; try { t = db.transaction('kv', mode); r = f(t.objectStore('kv')); } catch (e) { db.close(); return no(e); } t.oncomplete = () => { db.close(); ok(r && r.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; }; });
  // yazılar sırayla gider (eski yazı yenisini ezmesin); her yazı nesnenin o anki kopyasını alır
  const pendingErrors = new Map(); let chain = Promise.resolve();
  function put(k, v) {
    const saved = () => {
      pendingErrors.delete(k);
      if (pendingErrors.size) DB.err = [...pendingErrors.values()].join(' · ');
      else if (DB.ok || DB.err === oldError) DB.err = null;
      if (DB.onSave) DB.onSave(k);
    };
    const oldError = pendingErrors.get(k);
    const err = e => { DB.n++; DB.err = (e && (e.name || e.message)) || String(e); pendingErrors.set(k, DB.err); if (DB.onErr) DB.onErr(DB.err); };
    if (!DB.ok) { try { localStorage.setItem(OLD[k], JSON.stringify(v)); saved(); } catch (e) { err(e); } return chain; }
    let c; try { c = structuredClone(v); } catch (e) { err(e); return chain; }
    return chain = chain.then(() => idb('readwrite', s => s.put(c, k))).then(saved, err);
  }
  const get = k => DB.ok ? idb('readonly', s => s.get(k)) : Promise.resolve(ls(OLD[k]));
  // Açılış: kayıtları IndexedDB'den nesnelerin içine yükler (st ve ps yerinde güncellenir), sağlığı döndürür
  async function open(st, ps) {
    const out = {};
    for (const [k, o] of [['st', st], ['polys', ps], ['well', null]]) {
      let v = null, old = ls(OLD[k]);
      if (DB.ok) { try { v = await get(k); } catch (e) { DB.ok = false; DB.err = 'kayıt alanı açılamadı, ' + ((e && e.name) || e); if (DB.onErr) DB.onErr(DB.err); v = old; old = null; } }
      else { v = old; old = null; }
      if (old) { v = old; await put(k, old); if (DB.ok && !DB.err) localStorage.removeItem(OLD[k]); } // taşıma
      if (v && o) Object.assign(o, v); out[k] = v;
    }
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) navigator.storage.persist().then(p => { DB.persist = p; }, () => {});
    return out;
  }
  const save = st => put('st', st);

  // ---- Ayakkabılar ----
  // S.ayk: koşucunun eklediği [{id, ad, km0 (uygulamada görünmeyen km), t, son (emekliye ayrıldığı an)}], S.aykV: hangi andan sonra hangisi giyiliyor [{t, id}], S.aykR: koşu sayfasında elle seçilen {koşu: ayakkabı ya da ''}.
  // Her koşu tek ayakkabıya yazılır: elle seçilen, yoksa Strava'daki, yoksa o gün giyilen. Strava'nın toplamı kendi koşularını zaten içerdiği için üstüne yalnız oraya yazılmamış koşular eklenir.
  // Dönen: {L: [{id, name, km, retired, primary, el (elle eklenmiş)}], of(koşu): ayakkabının kimliği ya da null}
  function ayakkabi(st, S) {
    const P = st.profile?.shoes || [], E = S.ayk || [], G = [...P, ...Object.entries(st.ayak || {}).filter(([id]) => !P.some(x => x.id === id)).map(([id, x]) => ({ ...x, id, retired: true }))], ids = new Set([...G, ...E].map(x => x.id)), V = (S.aykV || []).filter(v => !v.id || ids.has(v.id)).sort((a, b) => a.t - b.t);
    const of = r => { const e = S.aykR?.[r.id]; return e === '' || ids.has(e) ? e || null : r.gear || V.findLast(v => v.t <= r.t)?.id || null; }, km = {}, ek = (id, x) => { km[id] = (km[id] || 0) + x; };
    for (const r of st.runs) { const a = of(r), g = r.gear || null; if (a !== g) { if (a) ek(a, r.dist / 1000); if (g) ek(g, -r.dist / 1000); } }
    const simdi = V.at(-1)?.id; return { of, L: [...G.map(x => ({ ...x, km: Math.max(0, x.km + (km[x.id] || 0)), primary: V.length ? x.id === simdi : !!x.primary })), ...E.map(x => ({ id: x.id, name: x.ad, km: (+x.km0 || 0) + (km[x.id] || 0), retired: !!x.son, primary: x.id === simdi, el: 1, t: x.t }))] };
  }

  // ---- Telefonda duran koşu kaydı (dosyadan ya da Health Connect'ten): her koşunun akışı ayrı anahtarda ('a:' + koşu kimliği), küçük sayı dizileriyle ----
  const DIZI = { time: Float32Array, distance: Float32Array, velocity_smooth: Float32Array, altitude: Float32Array, heart_rate: Uint8Array, cadence: Uint8Array, watts: Uint16Array }, akisYok = () => Object.assign(new Error('kayıt yok'), { code: 'tool_error' });
  const akisYaz = (id, s) => { if (!DB.ok) return Promise.reject(Error('Telefonun kayıt alanı açılamadı, bu yüzden hiçbir şey değiştirilmedi.')); const o = {}; for (const k in DIZI) if (s[k]) o[k] = DIZI[k].from(s[k]); if (s.location) { o.la = Int32Array.from(s.location, p => Math.round(p[0] * 1e6)); o.lo = Int32Array.from(s.location, p => Math.round(p[1] * 1e6)); } return idb('readwrite', x => x.put(o, 'a:' + id)); };
  const akisOku = async id => { const o = DB.ok && await get('a:' + id); if (!o) throw akisYok(); const s = {}; for (const k in DIZI) if (o[k]) s[k] = Array.from(o[k]); if (o.la) s.location = Array.from(o.la, (x, i) => [x / 1e6, o.lo[i] / 1e6]); return s; };
  const akisSil = id => DB.ok ? idb('readwrite', x => x.delete('a:' + id)) : Promise.resolve();
  const telefon = { streams: akisOku, hrStream: id => akisOku(id).then(s => ({ time: s.time, hr: s.heart_rate })),
    perf: async id => { const s = await akisOku(id), h = (s.heart_rate || []).filter(x => x > 40); return { hr: h.length ? h.reduce((a, x) => a + x, 0) / h.length : null, mx: h.length ? h.reduce((a, x) => Math.max(a, x), 0) : null, be: eforlar(s.time, s.distance) }; } };
  // ±5 saniyenin ortalama hızı; seyrek kayıtta (bazı saatler yalnız yön değişince yazar) en az komşu iki nokta arası
  function hizOf(T, D) { const n = T.length; let a = 0, b = 0; return T.map((t, i) => { while (T[a] < t - 5) a++; while (b < n - 1 && T[b + 1] <= t + 5) b++; const x = Math.min(a, Math.max(0, i - 1)), y = Math.max(b, Math.min(n - 1, i + 1)); return T[y] > T[x] ? (D[y] - D[x]) / (T[y] - T[x]) : 0; }); }
  // Okunan koşuyu (DOSYA ya da SAAT biçimi) uygulamanın biçimine çevirir: {run, s: akış}. Hareket süresi: ortalama hızın yürümekten de düşük kaldığı yerler sayılmaz, saatin kendi süresini geçmez
  function telKosu(k, src) {
    let s = icuAkis(k.akis); if (!s.distance) return null; const sn = s.time.at(-1); if (k.sure && !(k.sure > 0.5 * sn && k.sure <= sn * 1.02)) k = { ...k, sure: null };
    const V = hizOf(s.time, s.distance); if (!k.akis.some(a => a.type === 'velocity_smooth')) s.velocity_smooth = V;
    let m = 0; for (let i = 1; i < s.time.length; i++) { const dt = s.time[i] - s.time[i - 1]; if (dt > 15 ? s.distance[i] - s.distance[i - 1] > 0.8 * dt : V[i] > 0.5) m += dt; }
    if (!(m > 0.3 * sn)) m = k.sure || sn; const time = Math.round(Math.min(m, k.sure || m)); if (k.mesafe) s = denkle(s, { distance: k.mesafe, moving_time: time }); delete s.gps;
    const dist = s.distance.at(-1), v = dist / time; if (!(time >= 60 && dist >= 200 && v > 0.8 && v < 8)) return null;
    const c = (s.cadence || []).filter(x => x > 0), e = s.altitude; let up = 0, a = e && e[0]; if (e) for (const y of e) { if (y > a + 2) { up += y - a; a = y; } else if (y < a) a = y; } // 2 m altındaki oynama yükseltinin titremesidir
    return { s, run: { id: 'd' + Math.round(k.t / 1000), src, yer: 1, t: k.t, dist: +dist.toFixed(1), time, v, re: null, wx: null, name: k.ad || '', sport: k.sport || 'Run', cad: c.length ? c.reduce((a, x) => a + x, 0) / c.length : null, elev: e ? Math.round(up) : null, loc: '', gear: null } };
  }
  // Koşuyu listeye ve kaydını telefona koyar. Aynı koşu başka hesaptan zaten varsa sayıları değişmez, kaydı yedek olarak durur; telefondaki eski kayıtta nabız ya da konum yoksa yenisi onun yerine geçer.
  // Dönen: 'yeni', 'vardi' ya da null (kullanılamayan kayıt)
  async function telEkle(st, ps, k, src) {
    const x = telKosu(k, src); if (!x) return null; const { run, s } = x, r = st.runs.find(r => r.id === run.id) || yakin(st.runs, run), ciz = id => { const p = cizgi(s.location); if (p || !(id in ps.p)) ps.p[id] = p; };
    if (!r) { await akisYaz(run.id, s); st.runs.push(run); ciz(run.id); return 'yeni'; }
    if (!r.yer) { await akisYaz(r.id, s); r.yer = 1; if (!ps.p[r.id]) ciz(r.id); return 'vardi'; }
    if (telMi(r.id)) { const o = await akisOku(r.id).catch(() => ({})); if (!o.time || !o.heart_rate && s.heart_rate && (s.location || !o.location) || !o.location && s.location && (s.heart_rate || !o.heart_rate)) { await akisYaz(r.id, s); const { ham, ...q } = r; st.runs[st.runs.indexOf(r)] = { ...q, ...run, id: r.id, gear: r.gear }; for (const a of ['perf', 'lt', 'dec', 'wxh']) if (st[a]) delete st[a][r.id]; delete ps.z[r.id]; delete ps.p[r.id]; ciz(r.id); return 'yeni'; } }
    return 'vardi';
  }
  // Health Connect'teki koşu telefonda zaten var mı; kaydı (akışı) eksikse yok sayılır, yeniden okunur (yedekten dönen koşuda akış yoktur)
  const telVar = async (st, bas, bit) => { const r = yakin(st.runs, { id: 'd', t: bas, time: (bit - bas) / 1000, dist: 0 }); if (!r || !telMi(r.id)) return !!r; const a = await get('a:' + r.id); return !!a && (!!a.heart_rate || Date.now() - bit > 2 * DAY); }; // nabız koşudan sonra yazılmış olabilir: iki gün yeniden bakılır
  function store() {
    return { runs: [], perf: {}, lt: {}, dec: {}, profile: null, allBest: [], zones: null, lastFull: 0, lastSync: 0, total: 0 };
  }

  // Tüm geçmişi (haftada bir) ya da sadece yeni koşuları çeker. Senkron ekler, silmez: kaynakta görünmeyen koşu telefonda kalır
  async function syncRuns(src, st, onProg, force) {
    const full = force || !st.runs.length || !st.lastFull || Date.now() - st.lastFull > 7 * DAY;
    if (full) {
      const all = []; let off = 0, total = 0;
      while (off != null) { const p = await src.runs(off, 100, force); all.push(...p.items); total = p.total || all.length; off = p.next; onProg && onProg(total + ' koşunun ' + all.length + ' tanesi alındı'); }
      for (const r of all) kat(st, r);
      st.lastFull = Date.now(); st.total = total;
    } else {
      let p = await src.runs(0, 30, true), fresh = p.items.reduce((n, r) => n + kat(st, r), 0); st.total = p.total || st.runs.length;
      while (p.next != null && (p.items.length > 0 && fresh === p.items.length || !p.items.length && src.budget)) { p = await src.runs(p.next, 30, true); fresh = p.items.reduce((n, r) => n + kat(st, r), 0); } // sayfanın hepsi yeniyse arada boşluk var
    }
    st.runs.sort((a, b) => b.t - a.t); st.lastSync = Date.now(); save(st);
    return st;
  }
  // Nabız/en iyi efor verisi eksik koşuları sırayla tamamlar (Strava istek sınırına saygılı: tur başına ≤ max)
  async function syncPerf(src, st, onProg, max = 40) {
    // err: başarısız indirmenin zamanı; 3 gün sonra yeniden denenir (eski kayıtlardaki err: 1 hemen denenir)
    // karisik: Strava koşusunun kaydı bir ara Intervals'tan okunmuş olabilir (k yoksa bilinmiyor); Strava bağlıyken bir kez oradan okunur
    const karisik = r => !!src.asil && r.src !== 'icu' && !!r.alt && tur(r.id) === 's' && src.asil(r) && !!st.perf[r.id] && !st.perf[r.id].err && st.perf[r.id].k !== 's';
    // denetsiz: Intervals koşusunun rekoru, mesafe konumla denetlenmeden önce hesaplanmış; bir kez yeniden okunur, akıştan çıkan tür ve olaylar da
    const denetsiz = r => !!src.asil && r.src === 'icu' && src.asil(r) && !!st.perf[r.id] && !st.perf[r.id].err && st.perf[r.id].k !== 'g';
    const need = r => { const p = st.perf[r.id]; if (karisik(r) || denetsiz(r)) return r.time > 0; if (p && !p.err && src.asil && !src.asil(r)) return false; return r.time > 0 && (!src.var || src.var(r)) && (!p || (p.err ? Date.now() - p.err > 3 * DAY : src.perfV && p.v !== src.perfV && !(p.v === 2 && p.be?.Fastest400))); }; // 2: yalnız İngilizce adları tanıyan sürüm. 400 m'si olan kaydın adları zaten eşlenmiş
    const yeni = r => !st.perf[r.id], todo = st.runs.filter(need).sort((a, b) => yeni(b) - yeni(a) || karisik(b) - karisik(a) || (yeni(a) ? 0 : karisik(a) ? b.t - a.t : b.dist - a.dist)).slice(0, max); // önce hiç okunmamış koşular, sonra kaynağı karışmış olanlar (puanlar son koşulardan, yeniden eskiye), sonra uzundan kısaya: eksik rekor en çok uzun koşularda
    let done = 0, stop = null;
    const worker = async () => {
      while (todo.length && !stop) {
        const r = todo.shift();
        try { const d = denetsiz(r); st.perf[r.id] = await src.perf(r.id); if (d && st.dec?.[r.id]) st.dec[r.id].algo = 0; }
        catch (e) { const c = e && e.code ? errCode(e) : 'offline'; // kodsuz hata = bağlantı yok: koşuyu işaretleme, senkronu durdur
          if (['offline', 'server_unavailable', 'rate_limited', 'needs_reauth', 'server_not_connected'].includes(c)) stop = c; else st.perf[r.id] = { hr: null, mx: null, be: {}, ...st.perf[r.id], err: Date.now() }; } // yeniden okunamayan koşunun eldeki kaydı durur
        done++; onProg && onProg(done, todo.length + done);
        if (done % 8 === 0) save(st);
      }
    };
    await Promise.all([worker(), worker()]); save(st);
    return { done, left: st.runs.filter(need).length, stop };
  }
  // Friel penceresi için en sert 3 koşunun nabız akışı
  async function syncLT(src, st, lthrGuess) {
    const RM = root.RM;
    const c = st.runs.filter(r => r.t > Date.now() - 365 * DAY && r.time >= 1800 && st.perf[r.id] && st.perf[r.id].hr >= 0.95 * lthrGuess && !(r.id in st.lt) && (!src.var || src.var(r)) && !RM.mixed(st.dec?.[r.id]?.k))
      .sort((a, b) => st.perf[b.id].hr - st.perf[a.id].hr).slice(0, 3);
    let saved = 0; for (const r of c) { try { const s = await src.hrStream(r.id); const f=RM.frielWindow(s.time,s.hr);
      st.lt[r.id]=f && f>0 && f<=Math.max(st.perf[r.id].mx||0,...s.hr.filter(Number.isFinite).slice(-6000)) ? f : 0;
      (st.ltStatus||={})[r.id]={at:r.t,mode:'automatic',usable:!!st.lt[r.id]}; saved++; } catch { break; } }
    save(st); return saved;
  }

  // Koşu akışı özeti (kalıcı, koşu başına bir kez): koşu içi olaylar (RM.events: hızlanma, tempo sabitken nabız sapması),
  // temiz ortalama farkları (dh, dv) ve nabız kayması (Friel Pa:HR; olaylar ayıklanmış, yalnız ≥ 40 dk koşularda). Son 400 gün, tur başına ≤ 15.
  // st.dec[id] = { k, p, s, e: [olay], dh, dv, lo, iv } | 0 (akış yok); k: akıştan tür (prog/int/brk/null), brk: yarım kalan tempo özeti (RM.broken), iv: interval özeti (RM.intervals sum). e ya da k alanı olmayan eski kayıtlar yeniden işlenir
  function decOf(RM, s, r, b, cap) {
    if (!s || !s.velocity_smooth || !s.time) return 0;
    let E = s.heart_rate && RM.events(s.time, s.velocity_smooth, s.heart_rate, { b, dist: s.distance, alt: s.altitude });
    if (E && E.hrF) s = { ...s, heart_rate: E.hrF }; // bant teması kopan bölüm düzeltilmiş nabızla
    // interval: tekrarlar ve aralar olay ya da kayma değildir; koşu nabız–hız modeline hiç girmediği için ortalaması da temizlenmez (yalnız bant kopması düzeltilir)
    const sk = RM.streamKind(s, { cap }), iv = sk && sk.iv, brk = sk && sk.brk, mix = iv || brk;
    if (mix && E) E = { ...E, ev: E.ev.filter(e => e.k === 'stop' || e.k === 'lo'), dh: E.hrF ? E.dh : 0, dv: 0 };
    const v = E ? s.velocity_smooth.map((x, i) => E.mask[i] ? 0 : x) : s.velocity_smooth, d = !mix && s.heart_rate && r.time >= 2400 ? RM.decoupling(s.time, v, E ? E.hrC : s.heart_rate) : null;
    const rd = (x, k = 0) => x == null ? null : +x.toFixed(k);
    // Yalnız mesafenin değişmediği aralık duruş sayılır. Yavaş koşu korunur.

    const dd = s.distance, D = dd ? dd[dd.length - 1] : 0, tm = [0];

    if(dd)for(let i=1;i<dd.length;i++)tm.push(tm.at(-1)+(dd[i]>dd[i-1]?Math.max(0,s.time[i]-s.time[i-1]):0));

    const T = tm[tm.length - 1], sp = dd ? RM.kmSplits({ ...s, time: tm }).filter(x => x.len >= 990).map(x => x.pace) : [], mp = sp.length >= 3 ? sp.reduce((a, b) => a + b, 0) / sp.length : null;
    // c: tam km bölümlerinin tempo değişkenlik katsayısı (7.5 Saat Gibi), en az 3 tam km
    // h: ikinci yarı süresi ÷ ilk yarı − 1 (7.6 Geç Açılan); l: son 1000 m temposu ÷ ortalama tempo − 1 (7.6 Son Sprint); m: hareket süresi sürümü
    const tAt = x => { const i = dd.findIndex(y => y >= x); return i <= 0 ? tm[Math.max(i, 0)] : tm[i - 1] + (tm[i] - tm[i - 1]) * (x - dd[i - 1]) / ((dd[i] - dd[i - 1]) || 1); };
    const h1 = D >= 2000 ? tAt(D / 2) : 0;
    // hs: hareket süresine göre 30 sn'lik ortalama nabız (tam sayı); duruşlar çıkarılmış, nabız akışı yoksa yok
    let hs = null;
    if (s.heart_rate && s.heart_rate.length === s.time.length) {
      const mt = dd && dd.length === s.time.length ? tm : s.time.reduce((a, t, i) => (i && a.push(a[i - 1] + (s.velocity_smooth[i] > 0.5 ? Math.min(30, Math.max(0, t - s.time[i - 1])) : 0)), a), [0]);
      const sum = [], wt = [];
      for (let i = 1; i < mt.length; i++) {
        let a = mt[i - 1], b = mt[i];
        if (!(b > a)) continue;
        const h0 = s.heart_rate[i - 1], h1r = s.heart_rate[i];
        const hr = Number.isFinite(h1r) && h1r > 40 ? h1r : Number.isFinite(h0) && h0 > 40 ? h0 : 0;
        if (!hr) continue;
        while (a < b - 1e-9) {
          const k = Math.floor((a + 1e-9) / 30), nxt = Math.min(b, (k + 1) * 30), w = nxt - a;
          sum[k] = (sum[k] || 0) + hr * w; wt[k] = (wt[k] || 0) + w; a = nxt;
        }
      }
      let last = -1; for (let k = wt.length - 1; k >= 0; k--) if (wt[k] >= 15) { last = k; break; }
      if (last >= 0) { hs = []; for (let k = 0; k <= last; k++) hs.push(wt[k] > 0 ? Math.round(sum[k] / wt[k]) : 0); }
    }
    return { h: h1 > 0 ? rd((T - h1) / h1 - 1, 4) : null, m: 1, algo: 8, slope: Number.isFinite(b)?b:null, moving:T, elapsed:s.time.at(-1)-s.time[0], l: D >= 2000 ? rd((T - tAt(D - 1000)) / 1000 / (T / D) - 1, 4) : null, k: sk ? sk.k : null, c: mp ? rd(Math.sqrt(sp.reduce((a, x) => a + (x - mp) ** 2, 0) / sp.length) / mp, 4) : null, p: d ? rd(d.pahr, 4) : null, s: d && d.steady ? 1 : 0, dh: E ? rd(E.dh, 2) : 0, dv: E ? rd(E.dv, 3) : 0, ...(hs ? { hs } : {}), ...(iv ? { iv: Object.fromEntries(Object.entries(iv.sum).map(([k, x]) => [k, Number.isFinite(x) ? rd(x, k === 'vr' ? 3 : 1) : x])) } : {}), ...(brk ? { brk: Object.fromEntries(Object.entries(brk).filter(([k]) => k !== 'parts').map(([k, x]) => [k, x == null ? null : rd(x, 1)])) } : {}), ...(E && E.hrF ? { lo: Math.round(E.ev.reduce((a, x) => a + (x.k === 'lo' ? x.t1 - x.t0 : 0), 0)) } : {}),
      e: E ? E.ev.map(x => x.k === 'srg' ? { k: 'srg', t0: x.t0, t1: x.t1, d: x.d, v: rd(x.v, 2), hm: x.hm, at: rd(x.at) } : x.k === 'stop' || x.k === 'lo' ? { k: x.k, t0: x.t0, t1: x.t1, at: rd(x.at) } : { k: 'hr', t0: x.t0, t1: x.t1, dh: rd(x.dh, 1), pk: rd(x.pk, 0), at: rd(x.at) }) : [] };
  }
  const decFull = q => !!(q && q.e && 'k' in q && 'c' in q && q.m === 1); // eksik alanlı eski kayıt yeniden işlenir
  // güncel özet: algo 4 hareket süresine göre 30 sn nabız dizisi (hs) ekledi; eski kayıtlar (algo ≤ 3) yeniden işlenir (tur başına ≤ 15)
  // algo 5 bant teması kopmasını düzeltir (lo = düzeltilen süre, sn); algo 4 kaydı yalnız nabız dizisinde 1 dk içinde 20+ atım sıçrama varsa yeniden okunur
  const hsJump = hs => !!hs && hs.some((x, i) => i > 1 && x > 40 && Math.max(hs[i + 1] || 0, hs[i + 2] || 0) - x >= 20);
  // algo 6 tekrarları yeniden bulur (RM.intervals) ve özetini iv olarak yazar; eski kayıtlardan yalnız interval ya da progresif sayılanlar yeniden okunur
  // algo 8 yarım kalan tempoyu ayırır (RM.broken; 7 dalgalı tempoda kaçırıyordu); eski kayıtlardan interval sayılanlar ve sert koşarken nabzı 90 sn içinde 15+ atım düşenler yeniden okunur
  const hsDip = hs => !!hs && hs.some((x, i) => i > 14 && x > 40 && Math.max(hs[i - 1], hs[i - 2], hs[i - 3]) - x >= 15);
  const decCur = q => decFull(q) && (q.algo >= 8 || q.k !== 'int' && !hsDip(q.hs) && (q.algo >= 6 || q.k !== 'prog' && (q.algo === 5 || q.algo === 4 && !hsJump(q.hs))));
  async function syncDec(src, st, b, cap, ps) {
    const RM = root.RM; st.dec = st.dec || {};
    const c = st.runs.filter(r => r.t > Date.now() - 400 * DAY && r.time >= 900 && st.perf[r.id] && (!src.var || src.var(r)) && !(st.dec[r.id] === 0 || decCur(st.dec[r.id]))).sort((a, b) => b.t - a.t).slice(0, 15);
    let n = 0, iz = 0;
    for (const r of c) {
      try { const s = await src.streams(r.id); st.dec[r.id] = decOf(RM, s, r, b, cap); n++; if (ps && !(r.id in ps.z)) { ps.z[r.id] = izAl(s); iz = 1; } }
      catch { break; }
    }
    if (iz) put('polys', ps); if (n) save(st); return n;
  }

  // ---- Mesafenin aynı yoldaki öteki koşularla düzeltilmesi (RM.rotaOlc) ----
  // ps.z[id]: koşunun izi (RM.izYaz), '' = GPS'siz ya da seyrek kayıt. r.ham: {dist, v: kaynağın ölçtüğü, n: o sıradaki iz sayısı, k: düzeltme ya da null}. perf.beH: kaynağın en iyi eforları
  const izAl = s => RM.izYaz(s && s.hamD ? { ...s, distance: s.hamD } : s || {});
  const izsiz = (src, st, ps) => st.runs.filter(r => r.time > 0 && !(r.id in ps.z) && ps.p[r.id] !== '' && (!src.var || src.var(r)));
  async function syncIz(src, st, ps, max = 30) {
    const L = izsiz(src, st, ps).sort((a, b) => b.t - a.t).slice(0, max); let n = 0;
    for (const r of L) { const [k, g] = src.budget?.remaining || []; if (k < 25 || g < 100) break; // Strava'nın 15 dakikalık ve günlük sınırı yeni koşulara ve açılan ekranlara da kalsın
      try { ps.z[r.id] = izAl(await src.streams(r.id)); n++; } catch (e) { if ((e && e.code ? errCode(e) : 'offline') !== 'tool_error') break; ps.z[r.id] = ''; n++; } }
    if (n) put('polys', ps); return { n, left: izsiz(src, st, ps).length };
  }
  // Bütün izler gelince uygulanır: yarısı düzeltilmiş rekor listesi adil olmaz. Bir koşunun mesafesi sonra oynamaz, yalnız iz sayısı iki katına çıkınca yeniden ölçülür. Dönen: değişen koşular
  // Koşu koşu hesaplanır, arada ekrana sıra verilir; sonuçlar hepsi bitince birden yazılır
  async function duzelt(src, st, ps) {
    const L = st.runs.filter(r => ps.z[r.id]), n = L.length, out = []; if (n < 4 || izsiz(src, st, ps).length) return out;
    const yeni = L.filter(r => !r.ham || r.ham.n * 2 <= n), kalan = L.filter(r => r.ham && r.ham.k && !yeni.includes(r) && st.perf[r.id]?.be && !st.perf[r.id].beH); if (!yeni.length && !kalan.length) return out;
    const Z = new Map((yeni.length ? L : kalan).map(r => [r.id, RM.izOku(ps.z[r.id])])), B = yeni.length ? RM.rotaAg([...Z]) : null, Q = new Map();
    for (const r of yeni) { Q.set(r, RM.rotaOlc(r.id, Z.get(r.id), B)); await new Promise(ok => setTimeout(ok)); }
    for (const r of yeni) { const q = Q.get(r), h = r.ham ? { dist: r.ham.dist, v: r.ham.v } : { dist: r.dist, v: r.v }, D = Z.get(r.id).D, k = q && q.k;
      r.ham = { ...h, n, k: k || null }; r.dist = k ? +(h.dist + RM.rotaKoy([0, D.at(-1)], k)[1] - D.at(-1)).toFixed(1) : h.dist; r.v = h.v * r.dist / h.dist; out.push(r.id); const p = st.perf[r.id]; if (p && p.beH) { p.be = p.beH; delete p.beH; } }
    // en iyi eforlar: kaynağın süresine, aynı izde düzeltmeyle ve düzeltmesiz bulunan sürelerin farkı eklenir. 3 km'den kısası kaynaktaki gibi kalır: hızlı koşan köşeyi gerçekten
    // daha içten döner, birkaç yüz metrede bu fark GPS hatasından ayrılamaz (gerçek bir koşuda 400 m 87 yerine 84 sn çıkıyordu)
    for (const r of [...yeni, ...kalan]) { const p = st.perf[r.id], z = Z.get(r.id); if (!r.ham.k || !p || !p.be) continue; const a = eforlar(z.T, z.D), b = eforlar(z.T, RM.rotaKoy(z.D, r.ham.k)), be = { ...p.be };
      for (const k of new Set([...Object.keys(p.be), ...Object.keys(b)])) if (EFOR[k] >= 3000) be[k] = Math.round(p.be[k] && a[k] && b[k] ? p.be[k] + b[k] - a[k] : p.be[k] ? p.be[k] * r.ham.dist / r.dist : b[k]); // sınırdaki koşu (5.004 m) düzeltilince efor kaybolmaz, süresi uzar
      p.beH = p.be; p.be = be; if (!out.includes(r.id)) out.push(r.id); }
    save(st); return out;
  }

  // Tüm koşuların rota çizgileri: ayrı anahtar (büyük), haftada bir tam yenileme, arada yalnız ilk sayfa
  function polyStore() { return { at: 0, p: {}, z: {} }; }
  async function syncPolys(src, ps, st, force) {
    const full = force || Date.now() - ps.at > 7 * DAY || st.runs.filter(r => !(r.id in ps.p)).length > 100;
    let off = 0; const kim = new Map(st.runs.flatMap(r => [r.id, r.alt].filter(Boolean).map(x => [x, r])));
    do { const pg = await src.polys(off, force); for (const [id, p] of pg.items) { const r = kim.get(id); if (r && r.src === 'icu') ps.p[r.id] ||= p; else if (r || !src.budget) ps.p[r ? r.id : id] = p; } off = full ? pg.next : null; } while (off != null);
    // Intervals'tan gelen koşunun çizgisi kendi kaydından, tur başına ≤ 15; okunamayan sonraki tura kalır
    if (src.poly) for (const r of st.runs.filter(r => r.src === 'icu' && !(r.id in ps.p)).slice(0, 15)) { try { ps.p[r.id] = await src.poly(r.id); } catch (e) { if (e.code !== 'tool_error') break; ps.p[r.id] = ''; } }
    if (full) { for (const r of st.runs) if (r.src !== 'icu' && !(r.id in ps.p)) ps.p[r.id] = ''; ps.at = Date.now(); } // '' = GPS'siz (bant) koşu
    put('polys', ps);
    return ps;
  }

  // 4.2 Yedek: tek JSON. Strava ve Intervals.icu anahtarları (kl.strava, kl.icu) yedeğe girmez.
  const NO_BACKUP = ['kl.strava', 'kl.icu'];
  const ALLOW=['kl.set','kl.theme','kl.cm','kl.ledger','kl.xp','kl.an','kl.route'];
  function checkImport(b,st,well){
    if(!b||b.kau!==1||!Array.isArray(b.st?.runs))throw Error('Seçtiğin dosya bir K.A.U yedeği değil.');
    if(b.units&&b.units!=='m-s-bpm')throw Error('Beklenmeyen birimler');
    const owner=st.owner||st.profile?.id, remote=b.st.owner||b.st.profile?.id;
    if(owner&&remote&&String(owner)!==String(remote))throw Error('Bu yedek başka bir Strava profiline ait.');
    if(well?.owner&&b.well?.owner&&well.owner!==b.well.owner)throw Error('Bu yedekteki uyku ve nabız kayıtları başka bir Intervals.icu hesabına ait.');
    const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
    for(const x of [b.st.perf,b.st.lt,b.st.dec,b.st.wxh,b.polys,b.polys?.p,b.ls])if(x!=null&&!obj(x))throw Error('Beklenmeyen veri türü');
    for(const v of Object.values(b.st.lt||{}))if(v!=null&&(!Number.isFinite(v)||v<0||v>260))throw Error('Eşik kaydı geçersiz');
    for(const v of Object.values(b.st.dec||{}))if(v&&(!obj(v)||v.e!=null&&!Array.isArray(v.e)||['dh','dv','p'].some(k=>v[k]!=null&&!Number.isFinite(v[k]))))throw Error('Akış özeti geçersiz');
    for(const v of Object.values(b.st.wxh||{}))if(v!=null&&(!Array.isArray(v)||v.slice(0,5).some(y=>y!=null&&!Number.isFinite(y))))throw Error('Hava verisi geçersiz');
    for(const v of Object.values(b.polys?.p||{}))if(v!=null&&typeof v!=='string')throw Error('Rota kaydı geçersiz');
    if(b.st.profile?.shoes&&!Array.isArray(b.st.profile.shoes))throw Error('Ayakkabı kaydı geçersiz');
    for(const k of ['inactiveIcu','incompleteRuns'])if(b.st[k]&&(!Array.isArray(b.st[k])||b.st[k].some(v=>!obj(v)||v.id==null)))throw Error('Arşiv kaydı geçersiz');
    const ids=new Set();
    for(const r of b.st.runs){
      if(!r||r.id==null||!String(r.id).trim()||!Number.isFinite(r.t)||!(r.t>0&&r.t<8640000000000000)||!Number.isFinite(r.dist)||r.dist<=0||
        r.time!=null&&(!Number.isFinite(r.time)||r.time<=0)||ids.has(String(r.id)))throw Error('Eksik veya yinelenen koşu kaydı');
      ids.add(String(r.id));
    }
    for(const [id,p] of Object.entries(b.st.perf||{})){
      if(!p||typeof p!=='object'||[p.mx,p.hr].some(x=>x!=null&&(!Number.isFinite(x)||x<0))||Object.values(p.be||{}).some(v=>!(Number.isFinite(v)&&v>0)))throw Error('Geçersiz performans kaydı '+id);
    }
    if(b.well && (!Array.isArray(b.well.days)||b.well.days.some(x=>!x||!/^\d{4}-\d\d-\d\d$/.test(x.d)||!Number.isFinite(Date.parse(x.d))||new Date(x.d).toISOString().slice(0,10)!==x.d||['sl','kg','rhr','hrv'].some(k=>x[k]!=null&&!Number.isFinite(x[k])))))throw Error('Geçersiz sağlık günü');
    for(const [k,v] of Object.entries(b.ls||{}))if(ALLOW.includes(k)){
      if(typeof v!=='string')throw Error('Ayar kaydı geçersiz');
      const parsed=JSON.parse(v);
      if(['kl.cm','kl.set','kl.ledger','kl.xp'].includes(k)&&!obj(parsed))throw Error('Ayar grubu geçersiz');
      if(k==='kl.cm')for(const n of ['adv','next','plans','focus','ekg','bes'])if(parsed[n]!=null&&(!Array.isArray(parsed[n])||parsed[n].some(x=>!obj(x)||n==='plans'&&!Array.isArray(x.rows))))throw Error('Antrenör geçmişi geçersiz');
      if(k==='kl.set'){
        if(parsed.weekGoals!=null&&(!obj(parsed.weekGoals)||Object.values(parsed.weekGoals).some(x=>!Number.isInteger(x)||x<1||x>5)))throw Error('Hafta hedefi geçersiz');
        if(parsed.journal!=null&&(!obj(parsed.journal)||Object.values(parsed.journal).some(q=>!obj(q)||q.effort!=null&&!(+q.effort>=1&&+q.effort<=10)||q.minutes!=null&&!(+q.minutes>=1&&+q.minutes<=240))))throw Error('Efor kaydı geçersiz');
        if(!(root.EKIP?root.EKIP.eir:require('./ekip/eir.js')).gecerli(parsed))throw Error('Eir\'in kaydı geçersiz');
      }
    }
    return {runs:ids.size, days:b.well?.days.length||0, owner:remote, unknown:!!((owner||remote)&&!(owner&&remote))};
  }
  function legacyPreference(b,k,v){
    if (b.units || !/^kl\.[a-zA-Z]{1,32}$/.test(k) || typeof v!=='string'||v.length>256 || /oauth|strava|icu|key|token|auth|pass|user|profile|secret|id$|loc|ayna|ovrw|notif/i.test(k)) return false;
    try{return ['string','number','boolean'].includes(typeof JSON.parse(v))}catch{return false}
  }
  function backup(st, ps, well) {
    const ls = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (ALLOW.includes(k) && /^kl\./.test(k) && !NO_BACKUP.includes(k) && !Object.values(OLD).includes(k)) ls[k] = localStorage.getItem(k); } } catch (e) {}
    return { kau: 1, units:'m-s-bpm', at: Date.now(), st, polys: { at: ps.at, p: ps.p }, well, ls }; // izler yedeğe girmez: büyük, kaynaktan yeniden okunur
  }
  // İçe aktarma birleştirir, silmez: telefonda olmayan koşu, nabız, akış özeti, rota ve sağlık günü eklenir; var olan kayıt korunur.
  // Ayarlar yalnız telefonda boşsa yazılır. Dönen sayılar ekrana yazılır.
  function restore(st, ps, well, b, preview=false) {
    if (!b || b.kau !== 1 || !b.st || !Array.isArray(b.st.runs)) throw new Error('Seçtiğin dosya bir K.A.U yedeği değil.');
    const info=checkImport(b,st,well);
    if(preview)return info;
    if(!st.owner && info.owner && !st.runs.length)st.owner=String(info.owner);
    for(const key of ['inactiveIcu','incompleteRuns'])if(Array.isArray(b.st[key]))st[key]=[...new Map([...(st[key]||[]),...b.st[key]].map(r=>[String(r.id),r])).values()];
    const n = { runs: 0, perf: 0, well: 0, ls: 0 }, ids = new Set(st.runs.map(r => String(r.id))), eski = r => st.runs.find(x => x.alt === r.id || r.alt && [x.id, x.alt].includes(r.alt)) || yakin(st.runs, r); // öteki kaynaktan kaydı zaten telefonda
    if (st.icuFrom == null && Number.isFinite(b.st.icuFrom)) st.icuFrom = b.st.icuFrom; if (!st.icuOwner && typeof b.st.icuOwner === 'string') st.icuOwner = b.st.icuOwner;
    for (const r of b.st.runs) if (r && r.id != null && (r.time == null || Number.isFinite(r.time) && r.time>0) && [r.t,r.dist].every(x => Number.isFinite(x) && x > 0) && r.t < 8640000000000000 && !ids.has(String(r.id)) && !eski(r)) { st.runs.push({ ...r, incomplete: !r.time, v: Number.isFinite(r.v) && r.v > 0 ? r.v : r.time ? r.dist / r.time : null, id: String(r.id) }); ids.add(String(r.id)); n.runs++; }
    st.runs.sort((x, y) => y.t - x.t);
    for (const k of ['perf', 'lt', 'dec', 'wxh']) { st[k] = st[k] || {}; for (const [id, v] of Object.entries(b.st[k] || {})) if (!(id in st[k])) { st[k][id] = v; if (k === 'perf') n.perf++; } }
    for (const k of ['profile', 'allBest', 'zones']) if (!st[k] || (Array.isArray(st[k]) && !st[k].length)) if (b.st[k]) st[k] = b.st[k];
    if (b.polys && b.polys.p) for (const [id, v] of Object.entries(b.polys.p)) if (!ps.p[id]) ps.p[id] = v;
    let w = well;
    if (b.well && Array.isArray(b.well.days)) { const m = new Map(((well && well.days) || []).map(x => [x.d, x])); for (const x of b.well.days) if (x && x.d && m.has(x.d)) {
      const old = m.get(x.d), merged = {...old};
      for (const [k,v] of Object.entries(x)) if (merged[k] == null && v != null) merged[k]=v;
      m.set(x.d,merged);
    } else if (x && x.d) { m.set(x.d, x); n.well++; }
      w = { ...(b.well), ...(well || {}), days: [...m.values()].sort((x, y) => x.d < y.d ? -1 : 1) }; }
    // 9.4 eski depolama anahtarları (kl.v2 …) yazılmaz: açılışta IndexedDB'deki yeni verinin üstüne taşınırdı
    try { for (const [k, v] of Object.entries(b.ls || {})) if ((ALLOW.includes(k) || legacyPreference(b,k,v)) && /^kl\./.test(k) && !NO_BACKUP.includes(k) && !Object.values(OLD).includes(k) && localStorage.getItem(k) == null && typeof v === 'string') { localStorage.setItem(k, v); n.ls++; } } catch (e) {}
    return { n, well: w };
  }

  root.DATA = { checkpoint:()=>DB.ok?get('beforeImport'):null, checkImport, STRAVA, intervalsSource, kat, syncIcu, kaynak, eforlar, cizgi, icuAkis, denkle, ayniKosu, backup, restore, mcpSource, restSource, store, save, ayakkabi, open, put, DB, telKosu, telEkle, telVar, akisOku, akisSil, syncRuns, syncPerf, syncLT, syncDec, decOf, decFull, decCur, errCode, polyStore, syncPolys, syncIz, duzelt };
})(this);

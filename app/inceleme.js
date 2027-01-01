// Tek koşunun incelemesi: rekor sırası, seçilen bölüm, koşu gücü, verimlilik, kadans ve koşudan koşuya değişim. Saf fonksiyonlar; RM dışında bağımlılığı yok.
// Mesafe ve en iyi eforlar burada hesaplanmaz: koşu kaydındaki dist ve perf.be ne diyorsa o okunur.
(function (root) {
  const RM = root.RM || global.RM, DAY = 864e5;
  const median = a => { const b = [...a].sort((x, y) => x - y), n = b.length; return n ? (b[(n - 1) >> 1] + b[n >> 1]) / 2 : null; };
  const AD = { Fastest400: '400 m', FastestHalfMile: 'yarım mil', Fastest1k: '1K', Fastest1500: '1500 m', FastestMile: '1 mil', Fastest2k: '2K', Fastest3k: '3K', Fastest2Mile: '2 mil', Fastest5k: '5K', Fastest5Mile: '5 mil', Fastest10k: '10K', Fastest15k: '15K', Fastest10Mile: '10 mil', Fastest20k: '20K', FastestHalfMarathon: 'yarı maraton', Fastest30k: '30K', FastestMarathon: 'maraton' };
  // "en hızlı 3. 5K'n"
  const senin = k => { const n = AD[k]; return / m$/.test(n) ? n.replace(/ m$/, ' metren') : /mil$/.test(n) ? n + 'in' : /maraton$/.test(n) ? n + 'un' : n + '\'n'; };

  // Koşudaki her mesafenin bütün koşular arasındaki yeri. o: koşulduğu gün rekor muydu (önceden aynı mesafe varsa)
  function rekorlar(runs, perf, r) {
    const be = perf[r.id] && perf[r.id].be || {};
    return Object.keys(be).filter(k => RM.DIST[k] && be[k] > 0).map(k => {
      const s = be[k], L = runs.filter(x => x.id !== r.id && perf[x.id] && perf[x.id].be && perf[x.id].be[k] > 0).map(x => ({ id: x.id, t: x.t, s: perf[x.id].be[k] })), en = L.reduce((m, x) => !m || x.s < m.s ? x : m, null), once = L.filter(x => x.t < r.t);
      return { k, d: RM.DIST[k], s, sira: 1 + L.filter(x => x.s < s).length, n: L.length + 1, en, fark: en ? s - en.s : null, o: once.length > 0 && once.every(x => x.s > s) };
    }).sort((a, b) => a.d - b.d);
  }
  // Sayfanın başlığı ve antrenörün sözü: en iyi sıra; eşitlikte uzun mesafe. 1 km'den kısası ve az koşulmuş mesafe öne çıkmaz
  const onde = L => L.filter(x => x.d >= 1000 && x.n >= 5).sort((a, b) => a.sira - b.sira || b.d - a.d)[0] || null;

  // ---- koşu gücü ----
  // Saat güç yazmışsa o okunur. Yoksa tahmin: P = kilo × hız × verim × (düz yol maliyeti + yokuş farkı + hava direnci). Düz yol ve hava, rüzgâr modeliyle aynı (RM.cost).
  // Yokuş: Minetti 2002, J/kg/m; düzde 3,6, yüzde 20 inişte 1,8, yüzde 45 çıkışta 19,4
  const egim = i => 155.4 * i ** 5 - 30.4 * i ** 4 - 43.3 * i ** 3 + 46.3 * i * i + 19.5 * i;
  const watt = (v, i, kg, T = 15) => v > 0.5 ? kg * v * RM.ETA * Math.max(0, RM.cost(v, 0, kg, T) + egim(RM.clamp(i, -0.3, 0.3))) : 0;
  function guc(s, kg, T) {
    const t = s && s.time, v = s && s.velocity_smooth, n = t ? t.length : 0; if (!v || n < 30) return null;
    const w = s.watts, olculen = !!w && w.length === n && w.filter(x => x > 0).length > n / 2; if (!olculen && !(kg > 30)) return null;
    const d = s.distance, al = s.altitude && s.altitude.length === n && d ? s.altitude : null; let a = 0, b = 0;
    // eğim 100 metrelik pencereden: yükselti kaydının titremesi yokuş sayılmasın
    const P = olculen ? w.map(x => x > 0 ? x : 0) : v.map((x, i) => { let g = 0; if (al) { while (d[i] - d[a] > 50) a++; while (b < n - 1 && d[b] - d[i] < 50) b++; const m = d[b] - d[a]; if (m >= 40) g = (al[b] - al[a]) / m; } return watt(x, g, kg, T); });
    let x = 0, y = 0; for (let i = 0; i + 1 < n; i++) { const dt = Math.min(30, t[i + 1] - t[i]); if (P[i] > 0 && dt > 0) { x += P[i] * dt; y += dt; } }
    return y ? { P, ort: x / y, wkg: kg > 30 ? x / y / kg : null, olculen } : null;
  }

  // ---- seçilen bölüm ----
  // a–b: metre (u 'km') ya da başlangıçtan geçen saniye (u 'dk'). Tempo, kilometre tablosu gibi hareket süresinden
  function bolum(s, a, b, u, P) {
    const t = s.time, d = s.distance, o = { dist: 0, sure: 0, mov: 0, h: 0, hw: 0, mx: 0, c: 0, cw: 0, p: 0, pw: 0, al: null }; if (!t || !d || t.length !== d.length || !(b > a)) return null;
    for (let i = 1; i < t.length; i++) {
      const dt = t[i] - t[i - 1], dd = d[i] - d[i - 1], x = u === 'km' ? d[i - 1] : t[i - 1] - t[0], y = u === 'km' ? d[i] : t[i] - t[0]; if (!(dt > 0)) continue;
      const w = y > x ? Math.max(0, Math.min(y, b) - Math.max(x, a)) / (y - x) : x >= a && x < b ? 1 : 0; if (!w) continue;
      o.sure += dt * w; if (!(dd > 0)) continue;
      const q = dt * w, h = s.heart_rate && s.heart_rate[i - 1], c = s.cadence && s.cadence[i - 1]; o.mov += q; o.dist += dd * w;
      if (h > 40) { o.h += h * q; o.hw += q; if (h > o.mx) o.mx = h; } if (c > 100) { o.c += c * q; o.cw += q; } if (P && P[i - 1] > 0) { o.p += P[i - 1] * q; o.pw += q; }
      if (s.altitude && Number.isFinite(s.altitude[i]) && Number.isFinite(s.altitude[i - 1])) o.al = (o.al || 0) + (s.altitude[i] - s.altitude[i - 1]) * w;
    }
    if (!(o.dist > 0 && o.mov > 0)) return null;
    const v = o.dist / o.mov, hr = o.hw ? o.h / o.hw : null, cad = o.cw ? o.c / o.cw : null;
    return { dist: o.dist, sure: o.sure, pace: 1000 / v, hr, mx: o.mx || null, cad, adim: cad ? v * 60 / cad : null, al: o.al, guc: o.pw ? o.p / o.pw : null, ef: hr ? v * 60 / hr : null };
  }

  // ---- verimlilik ----
  // Koşunun hızı, kişisel nabız modelinin eğimiyle Verimlilik statının nabzına (A.hrFair) taşınır: kolay ve sert koşu aynı ölçüyle okunur. Metre/atım bunu yapmaz, koşu yavaşlayınca düşer.
  // Nabız modeli gibi: interval, yarım kalan tempo, 15 dakikadan kısa koşu ve o nabızdan 30 atımdan uzak koşu dışarıda
  function verimV(A, r) {
    const q = A.perf[r.id], m = A.regT && A.Tref != null && A.regT.b > 5 ? A.regT : A.reg, x = A.runs.find(y => y.id === r.id) || r;
    if (!q || !q.hr || !A.hrFair || !m || !(m.b > 5) || !(m.r2 > 0.3) || r.time < 900 || RM.mixed(A.dec && A.dec[r.id] && A.dec[r.id].k) || ['VirtualRun', 'TrailRun'].includes(x.sport)) return null;
    const T = r.wx && r.wx.temperature, hr = q.hr - (m === A.regT && Number.isFinite(T) ? m.c * (T - A.Tref) : 0); if (Math.abs(hr - A.hrFair) > 30) return null;
    const v = x.v + (A.hrFair - hr) / m.b; return v > 1.2 ? v : null;
  }
  const oncekiler = (A, r, gun) => A.runs.filter(x => x.t < r.t && x.t >= r.t - gun * DAY && !(A.part && A.part[x.id]));
  function verim(A, r) {
    const v = verimV(A, r); if (!v) return null;
    const L = oncekiler(A, r, 90).map(x => verimV(A, x)).filter(Boolean), P = A.prefs || {}, by = +P.by, std = by > 1900 ? RM.fairStd(new Date(r.t).getFullYear() - by, !!P.female) : null;
    return { v, hr: A.hrFair, L, n: L.length, ort: L.length >= 4 ? median(L) : null, en: L.length >= 6 && v > Math.max(...L), g: std ? RM.gradeOf(v / std * 100) : null };
  }

  // ---- kadans ----
  // Adım hızla sıklaşır: koşu, son 180 günde o tempoda atılan adımla kıyaslanır. Hızla ilişki zayıfsa ya da tempo alışılanın dışındaysa ortanca
  function kadans(A, r) {
    const ok = x => x.cad > 120 && x.v > 0 && !RM.mixed(A.dec && A.dec[x.id] && A.dec[x.id].k); if (!ok(r)) return null;
    const L = oncekiler(A, r, 180).filter(x => ok(x) && x.time >= 600); if (L.length < 8) return { c: r.cad, bek: null };
    const f = RM.linreg(L.map(x => x.v), L.map(x => x.cad)), v = r.v, vs = L.map(x => x.v), i = !!f && f.b > 0 && f.r2 > 0.2 && v >= Math.min(...vs) && v <= Math.max(...vs), m = median(L.map(x => x.cad)), g = x => i ? f.a + f.b * x.v : m;
    const sap = median(L.map(x => Math.abs(x.cad - g(x)))), d = r.cad - g(r);
    return { c: r.cad, bek: g(r), L: L.map(x => x.cad - g(x) + g(r)), tempo: i, d, fark: Math.abs(d) >= Math.max(3, 3 * sap) };
  }

  // ---- koşudan koşuya ----
  // Tür kümeleri: kolay kolayla, tempo tempoyla kıyaslanır; adları ve sözleri arayüzde
  const KUME = { rec: 'easy', easy: 'easy', long: 'long', ltempo: 'long', tempo: 'tempo', thr: 'tempo', prog: 'tempo', race: 'race', int: 'int' };
  // Bu koşu ve ondan önceki en çok 19 koşu (ayni: yalnız bu süzgeçten geçenler), eskiden yeniye. ort: bu koşudan önceki 10 değerin ortalaması
  const OLCU = {
    cad: (A, x) => x.cad > 120 ? x.cad : null,
    adim: (A, x) => x.cad > 120 && x.v > 0 ? (x.v0 || x.v) * 60 / x.cad : null,
    hr: (A, x) => { const p = A.perf[x.id]; return p && (p.hr0 || p.hr) || null; },
    tempo: (A, x) => x.dist > 0 && x.time > 0 ? x.time / x.dist * 1000 : null,
    verim: (A, x) => { const v = verimV(A, x); return v ? 1000 / v : null; }
  };
  function seri(A, r, k, ayni = () => true) {
    const f = OLCU[k], y = f(A, A.runs.find(x => x.id === r.id) || r), L = A.runs.filter(x => x.t < r.t && !(A.part && A.part[x.id]) && ayni(x)).map(x => ({ x: x.t, y: f(A, x) })).filter(p => p.y != null);
    return ozet(L, r, y);
  }
  const ozet = (L, r, y) => { const P = L.slice(-10); return { rows: L.slice(-19).concat(y != null ? [{ x: r.t, y }] : []), y, n: P.length, ort: P.length >= 3 ? P.reduce((a, p) => a + p.y, 0) / P.length : null }; };
  // İnterval koşusunda ortalama tempo ve nabız bir şey anlatmaz: tekrarların özeti, tekrar süresi yakın öteki intervallerle kıyaslanır. v: bu koşunun özeti (RM.intervals sum)
  function seriIv(A, r, v) {
    const L = A.runs.filter(x => x.t < r.t && A.dec && A.dec[x.id] && A.dec[x.id].iv).map(x => ({ x: x.t, v: A.dec[x.id].iv })), yakin = L.filter(q => Math.abs(Math.log(q.v.dur / v.dur)) < 0.35), B = yakin.length >= 2 ? yakin : L;
    return { yakin: B === yakin, n: B.length, hepsi: L.length, olcu: Object.fromEntries(['p', 'pk', 'lo', 'd60'].map(k => [k, ozet(B.filter(q => q.v[k] > 0).map(q => ({ x: q.x, y: q.v[k] })), r, v[k] > 0 ? v[k] : null)])) };
  }

  const api = { AD, senin, rekorlar, onde, watt, guc, bolum, verim, kadans, KUME, seri, seriIv };
  if (typeof module !== 'undefined') module.exports = api; else root.INCELEME = api;
})(this);

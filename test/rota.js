// Mesafenin aynı yoldaki öteki koşularla düzeltilmesi (RM.rotaOlc, DATA.syncIz, DATA.duzelt): uzunluğu bilinen uydurma yollar, GPS hatalı koşular.
// Çalıştır: node test/rota.js   (kaynak: KOSU_SRC ya da ../app)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.localStorage = { getItem: () => null, setItem() {}, length: 0 }; global.RM = require(SRC + '/model.js');
const { DATA } = require(SRC + '/data.js'), RM = global.RM, DAY = 864e5, fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info != null ? ' (' + info + ')' : '')); };
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, nr = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(6.2832 * rnd());
const boy = p => { const c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return c; };
const sade = (P, h) => P.map((_, i) => { let x = 0, y = 0, k = Math.min(h, i, P.length - 1 - i); for (let j = i - k; j <= i + k; j++) { x += P[j][0]; y += P[j][1]; } return [x / (2 * k + 1), y / (2 * k + 1)]; });
const yol = (kenar, don) => { const p = [[0, 0]]; let h = 0.3; kenar.forEach((L, i) => { h += don[i] || 0; for (let j = 0; j < L; j++) p.push([p.at(-1)[0] + Math.cos(h), p.at(-1)[1] + Math.sin(h)]); }); return sade(p, 4); };
// GPS: dakikada bir değişen 2,5 m kayma ve hızlı titreme; saat konumu 3 sn'lik ortalamayla yumuşatır. Yer: lat0, lon0
const kos = (p, v, lat0 = 48.1, lon0 = 11.5) => { const c = boy(p), q = []; let ex = nr() * 2.5, ey = nr() * 2.5, fx = 0, fy = 0, j = 1; const a = Math.exp(-1 / 60), f = Math.exp(-1 / 4);
  for (let d = 0; ; d += v) { while (j < c.length - 1 && c[j] < d) j++; const t = (Math.min(d, c.at(-1)) - c[j - 1]) / (c[j] - c[j - 1]); q.push([p[j - 1][0] + (p[j][0] - p[j - 1][0]) * t + ex + fx, p[j - 1][1] + (p[j][1] - p[j - 1][1]) * t + ey + fy]);
    ex = ex * a + nr() * 2.5 * Math.sqrt(1 - a * a); ey = ey * a + nr() * 2.5 * Math.sqrt(1 - a * a); fx = fx * f + nr() * .3 * Math.sqrt(1 - f * f); fy = fy * f + nr() * .3 * Math.sqrt(1 - f * f); if (d >= c.at(-1)) break; }
  const P = sade(q, 1), K = 6371008.8 * Math.PI / 180;
  return { location: P.map(([x, y]) => [+(lat0 + y / K).toFixed(6), +(lon0 + x / K / Math.cos(lat0 * Math.PI / 180)).toFixed(6)]), distance: boy(P), time: P.map((_, i) => i), velocity_smooth: P.map(() => v) }; };
const ort = a => a.reduce((x, y) => x + y, 0) / a.length, rms = a => Math.sqrt(ort(a.map(x => x * x))), sap = a => { const m = ort(a); return rms(a.map(x => x - m)); };
const hepsi = S => { const Z = S.map(s => RM.izOku(RM.izYaz(s))), B = RM.rotaAg(Z.map((z, i) => [String(i), z])); return S.map((s, i) => { const q = RM.rotaOlc(String(i), Z[i], B); return q ? RM.rotaKoy(s.distance, q.k).at(-1) : s.distance.at(-1); }); };
const geri = p => p.concat(p.slice(0, -1).reverse());

// 1) iz gidiş dönüş aynı; rekor süresi izden 1 sn içinde
{ const s = kos(yol([2600, 2600], [0, .4]), 3.1), z = RM.izOku(RM.izYaz(s)), a = DATA.eforlar(s.time, s.distance), b = DATA.eforlar(z.T, z.D);
  chk('iz toplamı', Math.abs(z.D.at(-1) - s.distance.at(-1)) < .1 && z.T.at(-1) === s.time.at(-1)); chk('izden rekor', ['Fastest1k', 'Fastest5k'].every(k => Math.abs(a[k] - b[k]) <= 1), JSON.stringify([a, b]));
  chk('seyrek ve konumsuz kayıt iz vermez', RM.izYaz({ ...s, location: null }) === '' && RM.izYaz({ ...s, time: s.time.map(t => t * 5) }) === ''); }

// 2) düz, köşeli, kıvrımlı gidiş dönüş ve pist: koşudan koşuya oynama en az yarıya iner, genel uzunluk kaymaz
const KK = Array.from({ length: 24 }, (_, i) => 60 + (i * 53) % 190), YOLLAR = { düz: geri(yol(Array(20).fill(160), Array.from({ length: 20 }, (_, i) => (i % 3 - 1) * .1))), köşeli: geri(yol(KK, KK.map((_, i) => i ? (i % 2 ? 1 : -1) * Math.PI / 2 : 0))), kıvrımlı: geri(yol(Array(260).fill(12), Array.from({ length: 260 }, (_, i) => Math.sin(i / 9) * .22))),
  pist: yol(Array.from({ length: 9 }, () => [84, ...Array(20).fill(6), 84, ...Array(20).fill(6)]).flat(), Array.from({ length: 9 }, () => [Math.PI / 20, ...Array(20).fill(Math.PI / 20), 0, ...Array(20).fill(Math.PI / 20)]).flat()) };
for (const [ad, p] of Object.entries(YOLLAR)) { const g = boy(p).at(-1), S = Array.from({ length: 14 }, () => kos(p, 2.4 + rnd() * 1.4)), h = S.map(s => (s.distance.at(-1) / g - 1) * 100), d = hepsi(S).map(x => (x / g - 1) * 100);
  if (process.env.YAZ) console.log(ad, (g / 1000).toFixed(1) + ' km', 'ham %' + ort(h).toFixed(2) + ' ±' + sap(h).toFixed(2), 'düzeltilmiş %' + ort(d).toFixed(2) + ' ±' + sap(d).toFixed(2));
  chk(ad + ': oynama azalır', sap(d) < sap(h) * (ad === 'pist' ? .85 : .6), sap(h).toFixed(3) + ' → ' + sap(d).toFixed(3)); chk(ad + ': uzunluk kaymaz', Math.abs(ort(d) - ort(h)) < .25, ort(h).toFixed(2) + ' → ' + ort(d).toFixed(2)); }

// 3) gerçekten farklı yol korunur: bir koşuda 60 m'lik ek sapak, bir koşu hiç geçilmemiş yolda, bir koşu aynı yolun yarısında
{ const d = YOLLAR.düz, i = Math.round(d.length / 4), n = [d[i + 1][1] - d[i][1], d[i][0] - d[i + 1][0]], sapak = [...d.slice(0, i), ...Array.from({ length: 30 }, (_, k) => [d[i][0] + n[0] * k, d[i][1] + n[1] * k]), ...Array.from({ length: 30 }, (_, k) => [d[i][0] + n[0] * (29 - k), d[i][1] + n[1] * (29 - k)]), ...d.slice(i)];
  const S = [...Array.from({ length: 8 }, () => kos(d, 3)), kos(sapak, 3), kos(d, 3, 48.3), kos(d.slice(0, 1500), 3)], u = hepsi(S), b = ort(u.slice(0, 8));
  chk('sapak silinmez', Math.abs(u[8] - b - 58) < 15, (u[8] - b).toFixed(1)); chk('tek kez koşulan yol olduğu gibi', u[9] === S[9].distance.at(-1)); chk('yolun yarısı', Math.abs(u[10] - 1499) < 12, u[10].toFixed(0)); }

// 4) uygulamadaki akış: izler tur tur iner, hepsi gelince bir kez uygulanır, sonra oynamaz; kaynağın sayısı saklanır
(async () => {
  const p = YOLLAR.köşeli, N = 40, K = Array.from({ length: N }, (_, i) => ({ id: String(900 + i), s: kos(p, 2.4 + rnd() * 1.4), t: Date.now() - (N - i) * 3 * DAY })), by = new Map(K.map(k => [k.id, k]));
  const kosu = k => { const d = k.s.distance.at(-1), T = k.s.time.at(-1); return { id: k.id, t: k.t, dist: +d.toFixed(1), time: T, v: d / T, sport: 'Run', name: '', gear: null, loc: '', re: null }; };
  const st = { ...DATA.store(), runs: K.slice(0, N - 1).map(kosu).sort((a, b) => b.t - a.t) }, ps = DATA.polyStore(); let istek = 0, hata = null; const butce = { remaining: [90, 900] };
  const temel = { budget: butce, perfV: 3, streams: async id => { if (hata) throw hata; istek++; butce.remaining[0]--; return by.get(id).s; }, perf: async id => ({ hr: 150, mx: 170, be: DATA.eforlar(by.get(id).s.time, by.get(id).s.distance), v: 3 }) }, src = DATA.kaynak(temel, null, { strava: true, icu: false }, id => st.runs.find(r => r.id === id));
  for (const r of st.runs) st.perf[r.id] = await src.perf(r.id); const once = JSON.parse(JSON.stringify(st));
  const a = await DATA.syncIz(src, st, ps, 30); chk('ilk tur', a.n === 30 && a.left === 9 && !(await DATA.duzelt(src, st, ps)).length && JSON.stringify(st.runs) === JSON.stringify(once.runs), JSON.stringify(a));
  hata = Object.assign(Error('x'), {}); chk('bağlantı yokken koşu işaretlenmez', (await DATA.syncIz(src, st, ps)).left === 9); hata = null;
  butce.remaining[0] = 28; chk('Strava sınırına pay kalır', (await DATA.syncIz(src, st, ps)).n === 4); butce.remaining[0] = 90; await DATA.syncIz(src, st, ps);
  chk('hepsi gelince uygulanır', (await DATA.duzelt(src, st, ps)).length === N - 1); const d = st.runs.map(r => r.dist), h = once.runs.map(r => r.dist);
  chk('mesafeler yaklaşır, toplam kaymaz', sap(d) < .6 * sap(h) && Math.abs(ort(d) - ort(h)) < 20, sap(h).toFixed(1) + ' → ' + sap(d).toFixed(1)); chk('tempo mesafeyle tutar', st.runs.every(r => Math.abs(r.v - r.dist / r.time) < 1e-3));
  chk('kaynağın mesafesi ve eforları saklanır', st.runs.every((r, i) => r.ham.dist === once.runs[i].dist && JSON.stringify(st.perf[r.id].beH || st.perf[r.id].be) === JSON.stringify(once.perf[r.id].be)));
  const ek = st.runs.map((r, i) => st.perf[r.id].be.Fastest5k / once.perf[r.id].be.Fastest5k - r.ham.dist / r.dist); chk('5K süresi mesafeyle aynı yönde ve ölçüde değişir', rms(ek) < .004, rms(ek).toFixed(4));
  chk('kısa efor kaynaktaki gibi', st.runs.every((r, i) => st.perf[r.id].be.Fastest1k === once.perf[r.id].be.Fastest1k));
  const r0 = st.runs[3], s0 = await src.streams(r0.id); chk('açılan koşunun kaydı aynı mesafeyi verir', Math.abs(s0.distance.at(-1) - r0.dist) < 1 && Math.abs(s0.hamD.at(-1) - r0.ham.dist) < 1);
  const sabit = JSON.stringify(st); chk('ikinci çağrı hiçbir şeyi değiştirmez', !(await DATA.duzelt(src, st, ps)).length && JSON.stringify(st) === sabit);
  for (const k of K.slice(0, N - 1)) DATA.kat(st, kosu(k)); chk('Strava listesi yeniden gelince düzeltme durur', JSON.stringify(st.runs.map(r => [r.id, r.dist, r.v])) === JSON.stringify(JSON.parse(sabit).runs.map(r => [r.id, r.dist, r.v])) && !st.changed, JSON.stringify(st.changed));
  st.perf[r0.id] = await src.perf(r0.id); await DATA.duzelt(src, st, ps); chk('yeniden okunan rekor yeniden düzeltilir', JSON.stringify(st.perf[r0.id].be) === JSON.stringify(JSON.parse(sabit).perf[r0.id].be));
  // yeni koşu: yalnız kendisi düzeltilir, eskiler oynamaz
  const y = kosu(K[N - 1]); DATA.kat(st, y); st.runs.sort((x, z) => z.t - x.t); st.perf[y.id] = await src.perf(y.id); istek = 0; await DATA.syncIz(src, st, ps); const c = await DATA.duzelt(src, st, ps);
  chk('yeni koşu tek istekle düzeltilir', istek === 1 && c.length === 1 && c[0] === y.id && JSON.stringify(st.runs.slice(1).map(r => r.dist)) === JSON.stringify(JSON.parse(sabit).runs.map(r => r.dist)), istek + ' ' + c);
  // kaynakta düzenlenen koşu: düzeltme kalkar, kaydı yeniden istenir
  const yy = kosu(K[N - 1]); DATA.kat(st, { ...yy, dist: yy.dist / 2, v: yy.v / 2 }); const q = st.runs.find(r => r.id === y.id); chk('kaynakta değişen koşu kaynağın sayısına döner', q.dist === yy.dist / 2 && !q.ham && st.changed.includes(y.id) && !st.perf[y.id]);
  // yedek: izler girmez, düzeltilmiş sayılar girer ve yeni telefonda durur
  const yd = JSON.parse(JSON.stringify(DATA.backup(st, ps, null))), s2 = { ...DATA.store(), runs: [] }, p2 = DATA.polyStore(); DATA.restore(s2, p2, null, yd); chk('yedekten dönüş', !yd.polys.z && s2.runs.find(r => r.id === r0.id).dist === r0.dist && s2.runs.find(r => r.id === r0.id).ham.dist === r0.ham.dist);
  // yıllarca aynı yolda koşan: 120 koşunun hesabı telefonu dondurmaz
  { const Z = new Map(Array.from({ length: 120 }, (_, i) => [String(i), RM.izOku(RM.izYaz(K[i % 30].s))])), B = RM.rotaAg([...Z]), t0 = Date.now(); for (const id of ['3', '50', '90']) RM.rotaOlc(id, Z.get(id), B); chk('aynı yolda 120 koşu', Date.now() - t0 < 600, (Date.now() - t0) + ' ms'); }
  // 5) telefon taklidi: uygulama koşuları Strava'dan alır, kayıtları okur, düzeltilmiş mesafeyi koşu incelemesinde yazar. playwright yoksa atlanır
  let chromium = null; try { ({ chromium } = require('playwright')); } catch { console.log('playwright yok, ekran atlandı'); }
  if (chromium) { const N2 = 20, L = K.slice(0, N2).map((k, i) => { const r = kosu(k), t = Date.now() - (N2 - i) * 3 * DAY; return { id: +r.id, name: 'Koşu', sport_type: 'Run', start_date: new Date(t).toISOString(), start_date_local: new Date(t).toISOString(), distance: r.dist, moving_time: r.time, elapsed_time: r.time, average_speed: r.v, average_cadence: 88, total_elevation_gain: 5, map: { summary_polyline: DATA.cizgi(k.s.location) } }; }).reverse();
    const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 400, height: 900 }, deviceScaleFactor: +process.env.OLCEK || 1 }), errs = [], json = b => ({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(b) }); pg.on('pageerror', e => errs.push(e.message));
    await pg.route(/^https?:/, r => { const u = new URL(r.request().url()); if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' } }); if (!/strava/.test(u.host)) return r.abort(); let m;
      if (/athlete\/activities/.test(u.pathname)) return r.fulfill(json(+u.searchParams.get('page') === 1 ? L : []));
      if (m = /activities\/(\d+)\/streams/.exec(u.pathname)) { const s = by.get(m[1]).s; return r.fulfill(json({ time: { data: s.time }, distance: { data: s.distance }, latlng: { data: s.location }, velocity_smooth: { data: s.velocity_smooth }, heartrate: { data: s.time.map(() => 150) }, cadence: { data: s.time.map(() => 88) } })); }
      if (m = /activities\/(\d+)$/.exec(u.pathname)) { const s = by.get(m[1]).s, be = DATA.eforlar(s.time, s.distance); return r.fulfill(json({ has_heartrate: true, average_heartrate: 150, max_heartrate: 172, best_efforts: [{ name: '1K', distance: 1000, elapsed_time: be.Fastest1k }, { name: '5K', distance: 5000, elapsed_time: be.Fastest5k }] })); }
      return r.fulfill(json(/athlete$/.test(u.pathname) ? { id: 1, firstname: 'Deneme', shoes: [] } : {})); });
    await pg.addInitScript(() => { let D; Object.defineProperty(window, 'DATA', { get: () => D, set(d) { const f = d.duzelt; d.duzelt = (q, st, ps) => { Object.assign(window, { ST: st, PZ: ps }); return f(q, st, ps); }; D = d; } }); window.Capacitor = { isNativePlatform: () => true, Plugins: { App: { addListener() {}, getLaunchUrl: async () => null } } }; localStorage.setItem('kl.strava', JSON.stringify({ id: '1', secret: 's', access: 'a', refresh: 'r', exp: 4e9 })); });
    await pg.goto('file://' + SRC + '/index.html'); const dur = await pg.waitForFunction(() => window.ST && ST.runs.length === 20 && ST.runs.every(r => r.ham), null, { timeout: 60e3 }).then(() => 1, () => 0);
    const x = await pg.evaluate(() => ({ n: window.ST?.runs.length, z: Object.keys(window.PZ?.z || {}).length, r: (window.ST?.runs || []).map(r => [r.id, r.dist, r.ham && r.ham.dist]), st: document.body.innerText.slice(0, 200) })); chk('telefonda izler indi ve uygulandı', dur, JSON.stringify(x).slice(0, 300));
    if (dur) { const e = x.r.reduce((a, b) => Math.abs(b[1] - b[2]) > Math.abs(a[1] - a[2]) ? b : a); await pg.evaluate(id => { location.hash = '#kosu/' + id; }, e[0]); await pg.waitForTimeout(1500);
    const yz = await pg.evaluate(() => document.getElementById('runDet').innerText), km = v => (v / 1000).toLocaleString('tr', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); chk('koşu incelemesi iki mesafeyi de yazar', yz.includes('Saatin ' + km(e[2]) + ' km ölçtü') && yz.includes(km(e[1]) + ' km çıkıyor'), e + ' ' + yz.slice(-300)); chk('sayfa hatası yok', !errs.length, errs.join(' | '));
    if (process.env.RESIM) { await pg.evaluate(() => [...document.querySelectorAll('#runDet .mute')].find(y => /Saatin/.test(y.textContent)).scrollIntoView({ block: 'center' })); await pg.waitForTimeout(500); await pg.screenshot({ path: process.env.RESIM }); } } await br.close(); }
  console.log(fails.length ? 'HATA\n' + fails.join('\n') : 'mesafe düzeltmesi: hepsi geçti'); process.exit(fails.length ? 1 : 0);
})();

// Sentetik sağlık verisi testi: dinlenik nabzı, uykusu ve bunların koşu nabzına etkisi BİLİNEN koşucular üretilir;
// coach.wellness bu etkileri geri buluyor mu, etkisi olmayan koşucuda yalancı "anlamlı" sonuç az mı?
// Çalıştır: node test/well.js   (kaynak: KOSU_SRC ya da ../app)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js'), RM = global.RM;
const DAY = 864e5;
let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, gauss = s => { let u = 0; for (let i = 0; i < 12; i++) u += rnd(); return (u - 6) * s; };
const ymd = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const NOW = new Date(2026, 11, 10, 23, 0).getTime();

// fx: {m1, m2}: ertesi / ikinci sabah nabız artışı (atım / 100 TRIMP); sl: uyku 1 saat azalınca koşu nabzı artışı; rh: sabah nabzı 1 atım
// yüksekken koşu nabzı artışı; night: koşu gecesi uyku farkı (saat)
function athlete(s, fx) {
  seed = s; const L = 172, M = 192, rest = 50, V = 45, vT = RM.vAtVO2(0.88 * V), vE = RM.vAtVO2(0.68 * V), hrAt = v => 0.80 * L + (v - vE) / (vT - vE) * 0.20 * L;
  const runs = [], perf = {}, days = [], extra = new Map(), ran = new Set();
  const day0 = new Date(NOW); day0.setHours(0, 0, 0, 0);
  // önce koşu günleri ve yükleri
  const plan = []; for (let d = 365; d > 0; d -= 2 + Math.floor(rnd() * 4)) plan.push(d);
  const trimp = new Map();
  for (const d of plan) { const v = rnd() < 0.35 ? vT * (0.97 + rnd() * 0.03) : vE * (0.95 + rnd() * 0.1), dist = 6000 + rnd() * 9000; trimp.set(d, { v, dist }); ran.add(d); }
  // sabahlar (gün d = d gün önce; o günün sabahı d'nin önceki gecesinden sonra)
  const rh = new Map(), sl = new Map();
  for (let d = 365; d >= 0; d--) {
    const t = day0.getTime() - d * DAY + 8 * 36e5;
    let r = rest + gauss(1.5), z = 7 + gauss(0.7) + (ran.has(d + 1) ? fx.night : 0);
    for (const [k, j] of [[d + 1, 'm1'], [d + 2, 'm2']]) if (trimp.has(k)) { const p = trimp.get(k), tr = RM.trimp(p.dist / p.v / 60, hrAt(p.v), rest, M, true); r += fx[j] * tr / 100; }
    rh.set(d, r); sl.set(d, z); days.push({ d: ymd(t), rhr: Math.round(r), sl: Math.round(z * 100) / 100 });
  }
  let id = 1;
  for (const d of plan) {
    const { v, dist } = trimp.get(d), t = day0.getTime() - d * DAY + 21.5 * 36e5, time = Math.round(dist / v);
    const hr = hrAt(v) - fx.sl * (sl.get(d) - 7) + fx.rh * (rh.get(d) - rest) + gauss(2);
    const r = { id: String(id++), t, dist, time, v, name: 'Run', sport: 'Run', wx: null }; runs.push(r); perf[r.id] = { hr, mx: Math.min(M, hr + 6), be: {}, v: 2 };
  }
  return { D: { runs, perf, lt: {} }, H: { days }, rest };
}
const fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
// 1) etkili koşucu
{
  const { D, H, rest } = athlete(7, { m1: 4, m2: 1.5, sl: 2.5, rh: 0.8, night: -0.5 });
  const A = C.analyze(D, { rest, max: 192 }, NOW), W = C.wellness(H, A, NOW);
  const P = W.resp, hard = P.hard.j[1].m, Lh = P.hard.L, exp1 = 4 * Lh * A.lu / 100; // etki ham TRIMP başına; uygulama yükü eşikte 1 saat = 100 ölçeğinde (A.lu)
  console.log({ rest: W.rest, base: +W.rhr.base.toFixed(1), resp: { n: P.n, rt: P.rt, hard1: +hard.toFixed(2), exp1: +exp1.toFixed(2), hard2: +P.hard.j[2].m.toFixed(2), slope: +(P.fit.b * 100 / A.lu).toFixed(2) }, perf: { sleep: [+W.perf.sleep.b.toFixed(2), W.perf.sleep.sig], rhr: [+W.perf.rhr.b.toFixed(2), W.perf.rhr.sig] }, night: +W.night.d.toFixed(2) });
  chk('dinlenik nabız normali ±1', Math.abs(W.rhr.base - 50 - 0.0) < 1.5, W.rhr.base);
  chk('ertesi sabah artışı ±%35', Math.abs(hard / exp1 - 1) < 0.35, hard.toFixed(2) + ' / ' + exp1.toFixed(2));
  chk('yük eğimi 4/100 TRIMP ±1,2', Math.abs(P.fit.b * 100 / A.lu - 4) < 1.2, (P.fit.b * 100 / A.lu).toFixed(2));
  chk('toparlanma süresi 2–3 sabah', P.rt >= 2 && P.rt <= 3, P.rt);
  chk('uyku etkisi −2,5 ±1,2 ve anlamlı', Math.abs(W.perf.sleep.b + 2.5) < 1.2 && W.perf.sleep.sig, W.perf.sleep.b.toFixed(2));
  chk('sabah nabzı etkisi 0,8 ±0,4 ve anlamlı', Math.abs(W.perf.rhr.b - 0.8) < 0.4 && W.perf.rhr.sig, W.perf.rhr.b.toFixed(2));
  chk('koşu gecesi −0,5 sa ±0,25', Math.abs(W.night.d + 0.5) < 0.25 && Math.abs(W.night.d) > W.night.ci, W.night.d.toFixed(2));
  A.rec = W; const tp = C.topics(A, null, null, {}).map(x => x.k); chk('antrenör konularında uyku etkisi var', tp.includes('Uyku etkisi'), tp.join(','));
}
// 2) etkisiz koşucular: yalancı anlamlılık oranı (%95 aralık → beklenen ~%5)
{
  let fp = 0, n = 0, rt1 = 0;
  for (let s = 20; s < 50; s++) {
    const { D, H, rest } = athlete(s, { m1: 0, m2: 0, sl: 0, rh: 0, night: 0 });
    const A = C.analyze(D, { rest, max: 192 }, NOW), W = C.wellness(H, A, NOW);
    for (const c of [W.perf.sleep, W.perf.rhr]) { n++; if (c.sig) fp++; }
    if (Math.abs(W.night.d) > W.night.ci) fp++, n++; else n++;
    if (W.resp.rt === 1) rt1++;
  }
  console.log({ yalanciAnlamli: fp + '/' + n, rtBir: rt1 + '/30' });
  chk('yalancı anlamlılık ≤ %10', fp / n <= 0.1, fp + '/' + n);
  chk('etkisizde toparlanma süresi çoğunlukla 1', rt1 >= 25, rt1 + '/30');
}
// 3) uç durumlar: boş, tek gün, yalnız uyku
chk('boş veri null', C.wellness(null) === null && C.wellness({ days: [] }) === null);
{ const W = C.wellness({ days: [{ d: ymd(NOW), sl: 7.2 }] }, null, NOW); chk('yalnız uyku çalışır', W && W.sleep && W.sleep.h === 7.2 && !W.rhr); }
{ const W = C.wellness({ days: [{ d: ymd(NOW - DAY), rhr: 70 }] }, null, NOW); chk('tek sabah: normal yok, uyarı yok', W && W.rhr.base == null && W.level === 0); }
{ const W = C.wellness({ days: [{ d: ymd(NOW - DAY), rhr: 50 }, { d: ymd(NOW), rhr: 70 }] }, null, NOW); chk('bugünün dinlenik nabzı kesin sayılmaz', W.rhr.now === 50 && W.rhr.prov === 70 && W.rhr.fresh, JSON.stringify(W.rhr)); }
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('well tamam');

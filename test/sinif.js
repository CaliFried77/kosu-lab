// Koşu türü sınıflaması kabul testleri (Görev 5): ana bloktan sınıflama (classify) ve 30 sn hareket süresi nabız dizisi (decOf).
// Sentetik verilerle: LTHR 182, azami nabız 195. Çalıştır: node test/sinif.js
process.env.TZ = 'Europe/Istanbul';
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js');
const C = require(SRC + '/coach.js');
const { DATA } = require(SRC + '/data.js');
const RM = global.RM;
const DAY = 864e5, NOW = Date.parse('2026-12-10T19:00:00+03:00');
const LT = 182, MAX = 195, S = { rest: 50, max: MAX, lthr: LT };
const fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info != null ? ' (' + info + ')' : '')); };

const rep = (n, x) => Array.from({ length: n }, () => x);
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
const bpm = f => Math.round(f * LT);

// Temel geçmiş: son 30 günde 12 km en uzun koşu + 15 adet 7 km koşu (ortanca 7 km, L30 = 12 km)
function mkBase() {
  const runs = [], perf = {};
  for (let i = 15; i >= 1; i--) {
    const id = 'b' + i, dist = i === 3 ? 12000 : 7000, time = Math.round(dist / 2.7);
    runs.push({ id, t: NOW - i * 2 * DAY, dist, time, v: dist / time, name: 'Run', sport: 'Run' });
    perf[id] = { hr: 150 + (i % 5) * 4, mx: MAX, be: {} };
  }
  return { runs, perf, lt: {}, dec: {} };
}

function addTestRun(D, id, { dist, hs, k = null, hr = null, time = null, withHs = true }) {
  const sec = time != null ? time : hs.length * 30;
  const avgHr = hr != null ? hr : mean(hs);
  const r = { id, t: NOW - 36e5, dist, time: sec, v: dist / sec, name: 'Run', sport: 'Run' };
  D.runs.push(r);
  D.perf[id] = { hr: avgHr, mx: Math.max(...(hs || [avgHr]), avgHr), be: {} };
  if (withHs) D.dec[id] = { m: 1, algo: 4, k, c: 0.02, e: [], dh: 0, dv: 0, s: 0, p: null, h: 0, l: 0, hs };
  else if (k != null) D.dec[id] = { m: 1, algo: 3, k, c: 0.02, e: [], dh: 0, dv: 0, s: 0, p: null, h: 0, l: 0 };
  return r;
}

// A: 10 dk ısınma (%80) + 3 × 8 dk %96 (2 dk %82 ara) + 10 dk soğuma → thr (eski ortalama nabız yöntemi easy/tempo derdi)
{
  const hs = [
    ...rep(20, bpm(0.80)),
    ...rep(16, bpm(0.96)), ...rep(4, bpm(0.82)),
    ...rep(16, bpm(0.96)), ...rep(4, bpm(0.82)),
    ...rep(16, bpm(0.96)),
    ...rep(20, bpm(0.80))
  ];
  const Dnew = mkBase(), rNew = addTestRun(Dnew, 'A', { dist: 8500, hs });
  const Dold = mkBase(), rOld = addTestRun(Dold, 'A', { dist: 8500, hs, withHs: false });
  const cNew = C.classify(rNew, C.analyze(Dnew, S, NOW));
  const cOld = C.classify(rOld, C.analyze(Dold, S, NOW));
  console.log('A (3×8 dk eşik): eski=' + cOld.k + ' (ort ' + (cOld.f * 100).toFixed(1) + '% LTHR), yeni=' + cNew.k);
  chk('A: ana bloktan thr', cNew.k === 'thr', cNew.k);
  chk('A: eski ortalama nabız yöntemi easy veya tempo diyordu', cOld.k === 'easy' || cOld.k === 'tempo', cOld.k);
}

// B: 2 km ısınma (~11 dk %80) + 25 dk kesintisiz %98 → race
{
  const hs = [...rep(22, bpm(0.80)), ...rep(50, bpm(0.98))];
  const D = mkBase(), r = addTestRun(D, 'B', { dist: 7200, hs });
  const c = C.classify(r, C.analyze(D, S, NOW));
  const Dold = mkBase(), rOld = addTestRun(Dold, 'B', { dist: 7200, hs, withHs: false });
  const cOld = C.classify(rOld, C.analyze(Dold, S, NOW));
  console.log('B (2 km ısınma + 25 dk %98): eski=' + cOld.k + ', yeni=' + c.k);
  chk('B: 2 km ısınma + 25 dk %98 → race', c.k === 'race', c.k);
}

// C: 60 dk %84 kolay → long (60 dk kuralı), 40 dk %84 → easy
{
  const hs60 = rep(120, bpm(0.84)), hs40 = rep(80, bpm(0.84));
  // dist 9 km < 0.8 × 12 km (9.6 km): yalnız 60 dk kuralıyla long olmalı
  const D60 = mkBase(), r60 = addTestRun(D60, 'C60', { dist: 9000, hs: hs60 });
  const c60 = C.classify(r60, C.analyze(D60, S, NOW));
  const D40 = mkBase(), r40 = addTestRun(D40, 'C40', { dist: 6000, hs: hs40 });
  const c40 = C.classify(r40, C.analyze(D40, S, NOW));
  console.log('C: 60 dk %84=' + c60.k + ', 40 dk %84=' + c40.k);
  chk('C: 60 dk %84 → long (60 dk kuralı)', c60.k === 'long', c60.k);
  chk('C: 40 dk %84 → easy', c40.k === 'easy', c40.k);
}

// D: 45 dk, %85'i easyHi altında ama son 6 dk %99 bitiş.
// Gerekçe: 45 dk = 90 dilim; 77 dilim (%85,6 ≥ %80) easyHi (163) altında, 1 geçiş, son 12 dilim (6 dk) %99 (180).
// Ana blok ilk 10 dk (20) ve son 5 dk (10) çıkarılarak alınır; son 6 dk'nın 5 dk'sı soğumaya gittiği için ana blokta
// yalnız 1 dk ≥ %94 kalır (yarış/eşik/tempo tutmaz) ve koşunun ≥ %80'i easyHi altında olduğundan akış k'sı yoksa
// kural gereği 'easy' çıkar. Hız akışı progresif (dec.k = 'prog') bulduysa dec.k en son öncelikle 'prog' verir.
{
  const hs = [...rep(77, 150), 160, ...rep(12, bpm(0.99))];
  const D1 = mkBase(), r1 = addTestRun(D1, 'D1', { dist: 7500, hs, k: null });
  const c1 = C.classify(r1, C.analyze(D1, S, NOW));
  const D2 = mkBase(), r2 = addTestRun(D2, 'D2', { dist: 7500, hs, k: 'prog' });
  const c2 = C.classify(r2, C.analyze(D2, S, NOW));
  console.log('D (45 dk %85 kolay + son 6 dk %99): dec.k=null → ' + c1.k + ', dec.k=prog → ' + c2.k);
  chk('D: dec.k yokken kural gereği easy (≥%80 easyHi altında, son 5 dk kırpılır)', c1.k === 'easy', c1.k);
  chk('D: dec.k=prog varken en son öncelikle prog', c2.k === 'prog', c2.k);
}

// E: hs olmayan koşu → eski sonuçla birebir aynı (tüm eski sınıflar + dec.k)
{
  const cases = [
    { id: 'Erace', dist: 6000, time: 1500, hr: 0.98 * LT, exp: 'race' },
    { id: 'Ethr', dist: 6000, time: 1800, hr: 0.96 * LT, exp: 'thr' },
    { id: 'Etmp', dist: 6000, time: 1800, hr: 0.92 * LT, exp: 'tempo' },
    { id: 'Eeasy', dist: 6000, time: 2100, hr: 0.87 * LT, exp: 'easy' },
    { id: 'Erec', dist: 5000, time: 1800, hr: 0.80 * LT, exp: 'rec' },
    { id: 'Elong', dist: 12000, time: 4200, hr: 0.87 * LT, exp: 'long' },
    { id: 'Eltemp', dist: 12000, time: 3900, hr: 0.93 * LT, exp: 'ltempo' },
    { id: 'Eprog', dist: 7000, time: 2400, hr: 0.87 * LT, k: 'prog', exp: 'prog' }
  ];
  for (const tc of cases) {
    const D = mkBase(), r = addTestRun(D, tc.id, { dist: tc.dist, time: tc.time, hr: tc.hr, k: tc.k || null, withHs: false });
    const c = C.classify(r, C.analyze(D, S, NOW));
    chk('E (' + tc.id + '): hs yokken ' + tc.exp, c.k === tc.exp, c.k);
  }
}

// F: 30 sn'lik tek dilim düşüşü kesinti sayılmaz; 2 dilim düşüş sayılır
{
  // 10 dk ısınma (20) + 15 dilim %98 + 1 dilim %90 + 15 dilim %98 + 5 dk soğuma (10) → race
  const hs1 = [...rep(20, bpm(0.80)), ...rep(15, bpm(0.98)), bpm(0.90), ...rep(15, bpm(0.98)), ...rep(10, bpm(0.80))];
  const D1 = mkBase(), r1 = addTestRun(D1, 'F1', { dist: 8500, hs: hs1 });
  const c1 = C.classify(r1, C.analyze(D1, S, NOW));
  // 15 dilim %98 + 1 dilim %90 + 14 dilim %98 (tam 15 dk blokta tek düşüş) → race
  const hs1b = [...rep(20, bpm(0.80)), ...rep(15, bpm(0.98)), bpm(0.90), ...rep(14, bpm(0.98)), ...rep(10, bpm(0.80))];
  const D1b = mkBase(), r1b = addTestRun(D1b, 'F1b', { dist: 8500, hs: hs1b });
  const c1b = C.classify(r1b, C.analyze(D1b, S, NOW));
  // 15 dilim %98 + 2 dilim %90 + 15 dilim %98 → kesinti sayılır → race değil, thr (30 dilim ≥ %94)
  const hs2 = [...rep(20, bpm(0.80)), ...rep(15, bpm(0.98)), bpm(0.90), bpm(0.90), ...rep(15, bpm(0.98)), ...rep(10, bpm(0.80))];
  const D2 = mkBase(), r2 = addTestRun(D2, 'F2', { dist: 8500, hs: hs2 });
  const c2 = C.classify(r2, C.analyze(D2, S, NOW));
  console.log('F: 1-dilim=' + c1.k + '/' + c1b.k + ', 2-dilim=' + c2.k);
  chk('F: tek 30 sn düşüş kesinti sayılmaz (15+1+15 → race)', c1.k === 'race', c1.k);
  chk('F: tek 30 sn düşüş kesinti sayılmaz (15+1+14 → race)', c1b.k === 'race', c1b.k);
  chk('F: 2 dilim düşüş kesinti sayılır (race değil, thr)', c2.k === 'thr', c2.k);
}

// G: Saf işlev: aynı girdiyle aynı sonuç, A değişmez
{
  const hs = [...rep(20, bpm(0.80)), ...rep(30, bpm(0.95)), ...rep(10, bpm(0.80))];
  const D = mkBase(), r = addTestRun(D, 'G', { dist: 8000, hs });
  const A = C.analyze(D, S, NOW);
  const snap = JSON.stringify({ runs: A.runs, perf: A.perf, dec: A.dec, lthr: A.lthr, hrmax: A.hrmax });
  const c1 = C.classify(r, A), c2 = C.classify(r, A);
  const after = JSON.stringify({ runs: A.runs, perf: A.perf, dec: A.dec, lthr: A.lthr, hrmax: A.hrmax });
  chk('G: aynı girdiyle aynı sonuç', JSON.stringify(c1) === JSON.stringify(c2), JSON.stringify([c1, c2]));
  chk('G: A değişmez', snap === after);
}

// Ek kural denetimleri: tempo, ltempo, rec, L30 %80 uzun kuralı, <25 dk kısa koşu kırpma, decOf hs & decCur
{
  // tempo: ana blokta ≥ 15 dk %90–94
  const hsT = [...rep(20, bpm(0.80)), ...rep(32, bpm(0.92)), ...rep(10, bpm(0.80))];
  const Dt = mkBase(), rt = addTestRun(Dt, 'T', { dist: 8000, hs: hsT });
  chk('ek: ana blokta ≥ 15 dk %92 → tempo', C.classify(rt, C.analyze(Dt, S, NOW)).k === 'tempo');

  // ltempo: uzun (≥ 60 dk) + kalite (≥ 12 dk %95)
  const hsLT = [...rep(20, bpm(0.82)), ...rep(30, bpm(0.95)), ...rep(70, bpm(0.84))];
  const Dlt = mkBase(), rlt = addTestRun(Dlt, 'LT', { dist: 11000, hs: hsLT });
  chk('ek: uzun + kalite → ltempo', C.classify(rlt, C.analyze(Dlt, S, NOW)).k === 'ltempo');

  // uzun rahat koşuda nabız kayması: 70 dk, ana bloğun ~%45'i %90–93 → tempo değil long
  const hsDr = [...rep(20, bpm(0.86)), ...rep(55, bpm(0.88)), ...rep(50, bpm(0.91)), ...rep(15, bpm(0.88))];
  const Ddr = mkBase(), rdr = addTestRun(Ddr, 'DR', { dist: 11000, hs: hsDr });
  const cdr = C.classify(rdr, C.analyze(Ddr, S, NOW));
  chk('ek: uzun koşuda nabız kayması → long (ltempo değil)', cdr.k === 'long', cdr.k);

  // dec.k = int ama ana blokta 20 dk kesintisiz %98 → race (yarıştaki tek duruş tekrar sanılmasın)
  const hsRi = [...rep(20, bpm(0.85)), ...rep(40, bpm(0.98)), ...rep(10, bpm(0.90))];
  const Dri = mkBase(), rri = addTestRun(Dri, 'RI', { dist: 8000, hs: hsRi, k: 'int' });
  const cri = C.classify(rri, C.analyze(Dri, S, NOW));
  chk('ek: dec.k=int ama 20 dk kesintisiz yarış nabzı → race', cri.k === 'race', cri.k);

  // rec: ≥ %80 < %81 LTHR (147)
  const hsR = rep(60, 140);
  const Dr = mkBase(), rr = addTestRun(Dr, 'R', { dist: 5000, hs: hsR });
  chk('ek: ≥ %80 %81 LTHR altında → rec', C.classify(rr, C.analyze(Dr, S, NOW)).k === 'rec');

  // L30 %80 kuralı: 50 dk (< 60 dk) ama 10 km ≥ %80 × 12 km (9,6 km) → long
  const hsL30 = rep(100, bpm(0.84));
  const Dl = mkBase(), rl = addTestRun(Dl, 'L30', { dist: 10000, hs: hsL30 });
  chk('ek: <60 dk ama ≥ %80 L30 (L30≥8km) → long', C.classify(rl, C.analyze(Dl, S, NOW)).k === 'long');

  // < 25 dk kısa koşu: 5 dk ısınma + 13 dk %95 + 2 dk soğuma = 20 dk (40 dilim) → 10+4 kırpılır, 26 dilim kalır ≥ 24 → thr
  const hsS = [...rep(10, bpm(0.80)), ...rep(26, bpm(0.95)), ...rep(4, bpm(0.80))];
  const Ds = mkBase(), rs = addTestRun(Ds, 'SH', { dist: 4000, hs: hsS });
  chk('ek: <25 dk koşuda 5+2 dk kırpma → thr', C.classify(rs, C.analyze(Ds, S, NOW)).k === 'thr');

  // DATA.decOf: 2 saatlik koşuda 240 tam sayı, duruş çıkarılır, nabız yoksa hs yok, algo 9, decCur eski kayıtları yeniden işler
  const t2 = [], d2 = [], v2 = [], h2 = [];
  for (let i = 0; i <= 7200; i += 5) { t2.push(i); d2.push(i * 2.8); v2.push(2.8); h2.push(155.4); }
  const q2 = DATA.decOf(RM, { time: t2, distance: d2, velocity_smooth: v2, heart_rate: h2 }, { time: 7200 }, 35, 163);
  chk('decOf: 2 saatlik koşuda hs 240 tam sayı', Array.isArray(q2.hs) && q2.hs.length === 240 && q2.hs.every(x => Number.isInteger(x) && x === 155), q2.hs && q2.hs.length);
  chk('decOf: algo 9 ve decCur güncel', q2.algo === 9 && DATA.decCur(q2) === true, q2.algo);
  chk('decCur: algo 8 kayıtları yeniden işlenir', DATA.decCur({ ...q2, algo: 8 }) === false);

  // duruş çıkarımı: 3000 sn hareket (150 bpm) + ortada 240 sn duruş (100 bpm) → 100 dilim, hepsi 150
  const ts = [0], ds = [0], vs = [3], hrs = [150];
  let x = 0;
  for (let t = 1; t <= 3240; t++) {
    const stop = t > 1500 && t <= 1740;
    if (!stop) x += 3;
    ts.push(t); ds.push(x); vs.push(stop ? 0 : 3); hrs.push(stop ? 100 : 150);
  }
  const qStop = DATA.decOf(RM, { time: ts, distance: ds, velocity_smooth: vs, heart_rate: hrs }, { time: 3000 }, 35, 163);
  chk('decOf: duruş hs dışına çıkarılır', qStop.hs.length === 100 && qStop.hs.every(v => v === 150), qStop.hs.length + '/' + Math.min(...qStop.hs));

  // nabız akışı yoksa hs yok
  const qNoHr = DATA.decOf(RM, { time: t2, distance: d2, velocity_smooth: v2 }, { time: 7200 }, 35, 163);
  chk('decOf: nabız akışı yoksa hs yok', !('hs' in qNoHr) && qNoHr.algo === 9 && DATA.decCur(qNoHr) === true);
}

if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('sinif tamam');

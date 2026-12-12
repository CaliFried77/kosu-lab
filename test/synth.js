// Sentetik koşucu testi: fizyolojisi bilinen (VDOT, LTHR, maks. nabız) üç farklı koşucunun bir yıllık verisini üretir,
// coach.analyze'a verir ve modelin bu değerleri veriden geri bulup bulmadığını denetler.
// Çalıştır: node test/synth.js   (kaynak: KOSU_SRC ya da ../app)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js'), RM = global.RM;
const DAY = 864e5, NOW = Date.UTC(2026, 11, 10);
let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, between = (a, b) => a + (b - a) * rnd(), gauss = s => (rnd() + rnd() + rnd() - 1.5) * s * 1.41;
const STD = { Fastest400: 400, Fastest1k: 1000, FastestMile: 1609.34, Fastest2Mile: 3218.69, Fastest5k: 5000, Fastest10k: 10000, Fastest15k: 15000, FastestHalfMarathon: 21097.5 };

function athlete({ V, L, M, rest, s, peakInt = false }) {
  seed = s;
  const vI = RM.vAtVO2(V), vT = RM.vAtVO2(0.88 * V), vE = RM.vAtVO2(0.68 * V);
  const hrAt = v => Math.min(M - 2, 0.80 * L + (v - vE) / (vT - vE) * 0.20 * L); // (vE → %80 LTHR, vT → LTHR) doğrusu
  const runs = [], perf = {}, lt = {};
  let id = 1, obs = 0;
  const add = (t, dist, v, kind, extra = {}) => {
    const time = Math.round(dist / v), r = { id: String(id++), t, dist, time, v, name: kind, sport: 'Run', wx: null };
    const hr = (extra.hr || hrAt(v)) + gauss(2), be = {};
    for (const k in STD) if (STD[k] <= dist) be[k] = Math.round(STD[k] / (extra.beV && extra.beV[k] || v) * between(0.99, 1.0));
    let mx = kind === 'race' && dist === 5000 ? M - Math.round(rnd() * 2) : Math.round(Math.min(M, hr + between(4, 8))); // 5K sonunda depara kalkar
    if (peakInt && kind === 'interval' && rnd() < 0.3) mx = M; // tepe nabız interval seansında: ortalama düşük, maks. yüksek
    obs = Math.max(obs, mx); // verinin gerçekten gösterdiği en yüksek nabız
    runs.push(r); perf[r.id] = { hr, mx, be, v: 2 };
    if (extra.friel) lt[r.id] = L + gauss(1.5);
  };
  let lastRace = 400;
  for (let d = 365; d > 0; d -= 2 + Math.floor(rnd() * 2)) {
    const t = NOW - d * DAY, roll = rnd();
    if (lastRace - d >= 42 && (lastRace = d)) { /* ~6 haftada bir yarış */ const D = rnd() < 0.5 ? 5000 : 10000, v = D / RM.danielsTime(V, D); add(t, D, v, 'race', { hr: D === 5000 ? 1.03 * L : 1.0 * L }); }
    else if (roll < 0.12) add(t, 8000, vE * 1.08, 'interval', { hr: 0.93 * L, beV: { Fastest400: vI * 1.06, Fastest1k: vI, FastestMile: vI * 0.97 } });
    else if (roll < 0.27) add(t, Math.round(between(7000, 9000)), vT, 'tempo', { hr: L * 0.99, friel: true });
    else if (roll < 0.40) add(t, Math.round(between(14000, 18000)), vE * 0.97, 'long');
    else add(t, Math.round(between(5000, 9000)), vE * between(0.95, 1.05), 'easy');
  }
  return { D: { runs, perf, lt }, truth: { V, L, M: () => obs, t10: RM.danielsTime(V, 10000) } };
}

const rows = [], fails = [];
for (const p of [{ V: 32, L: 162, M: 184, rest: 70, s: 3 }, { V: 45, L: 172, M: 193, rest: 58, s: 5 }, { V: 62, L: 176, M: 190, rest: 45, s: 9 }, { V: 45, L: 172, M: 193, rest: 58, s: 11, peakInt: true }]) {
  const { D, truth } = athlete(p), A = C.analyze(D, { rest: p.rest }, NOW);
  const t10 = A.pred(10000), stats = Object.fromEntries(A.stats.map(s => [s.key, s.score]));
  const row = { VDOT: [truth.V, +A.V.v.toFixed(1)], LTHR: [truth.L, Math.round(A.lthr)], maxHR: [truth.M(), A.hrmax], '10K dk': [+(truth.t10 / 60).toFixed(1), +(t10 / 60).toFixed(1)], OVR: A.ovr, stats };
  rows.push(row);
  const chk = (name, ok) => { if (!ok) fails.push(p.V + ' VDOT koşucu: ' + name); };
  chk('VDOT ±2', Math.abs(A.V.v - truth.V) <= 2);
  chk('LTHR ±4', Math.abs(A.lthr - truth.L) <= 4);
  chk('maks. nabız ±2', Math.abs(A.hrmax - truth.M()) <= 2);
  chk('10K ±%4', Math.abs(t10 / truth.t10 - 1) <= 0.04);
  chk('tüm statlar dolu', A.stats.every(s => s.score != null));
  const E = C.effVO2(A); row.formVO2 = E && +E.now.toFixed(1); row.k = E && +E.k.toFixed(3); chk('form VO2max ±3 (her koşudan)', E && Math.abs(E.now - truth.V) <= 3);
  const M = C.monotony(A), R = C.readiness(A); chk('monotonluk/hazırlık hesaplanır', M.length === 8 && R.rows.length === 4 && R.rows.every(r => r.p >= 0 && r.p <= 1));
}
console.log(JSON.stringify(rows, null, 1));
// farklı veri, farklı sonuç: statlar koşucudan koşucuya artmalı
const order = k => rows[0].stats[k] < rows[1].stats[k] && rows[1].stats[k] < rows[2].stats[k];
for (const k of ['aero', 'spd']) if (!order(k)) fails.push(k + ' statı koşucunun seviyesiyle artmıyor');
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('synth tamam');

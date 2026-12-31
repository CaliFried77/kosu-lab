// 7.2–7.4 Koşu sınıfı: Kerem örneği (araştırma belgesi, 23 yaş erkek) ve geçen yıl karşılaştırması.   Çalıştır: node test/classes.js
const SRC = process.env.KOSU_SRC || process.argv[2] || require('path').join(__dirname, '../app'); global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js');
const fails = [], ok = (c, m) => { if (!c) fails.push(m); }, near = (a, b, e, m) => ok(a != null && Math.abs(a - b) <= e, m + ': ' + (a && a.toFixed(2)) + ' (beklenen ' + b + ')');
const now = Date.UTC(2026, 11, 17, 12), DAY = 864e5, runs = [], perf = {};
const add = (daysAgo, be) => { const id = 'r' + runs.length, t = now - daysAgo * DAY; runs.push({ id, t, dist: 22000, time: 9000 }); perf[id] = { hr: 160, be }; };
add(60, { FastestMile: 433, Fastest5k: 1402 }); add(60, { Fastest10k: 3027 }); add(200, { FastestHalfMarathon: 7311 });                          // 2026
add(420, { Fastest5k: 1525 }); add(430, { Fastest10k: 3155 }); add(500, { FastestHalfMarathon: 9178 });                                      // 2025
const A = { now, runs: runs.sort((a, b) => a.t - b.t), perf };
ok(C.classes(A, {}) === null, 'doğum yılı yokken sınıf verilmemeli');
const K = C.classes(A, { by: '2003' });
near(K.ag.Fastest5k.p, 54.9, 0.1, '5K yaş derecesi'); near(K.ag.Fastest10k.p, 52.4, 0.15, '10K yaş derecesi'); near(K.ag.FastestHalfMarathon.p, 47.2, 0.1, 'YM yaş derecesi');
ok(K.g === 'C', 'genel C olmalı: ' + K.g); ok(K.used.map(x => x.k).join() === 'Fastest5k,Fastest10k', 'genel en iyi iki (5K, 10K) olmalı');
ok(K.spd.g === 'C' && K.spd.k === 'Fastest5k', 'Sürat C (5K) olmalı: ' + K.spd.g + ' ' + K.spd.k);
ok(K.end.g === 'D' && K.end.k === 'FastestHalfMarathon', 'Dayanıklılık D (YM) olmalı: ' + K.end.g);
ok(K.aero && K.aero.g === 'C', 'Aerobik motor C olmalı: ' + (K.aero && K.aero.g + ' VDOT ' + K.aero.v.toFixed(1)));
near(K.aero.q.p, 30, 6, 'FRIEND yüzdeliği (araştırma: ~30)');
ok(K.prev.end && K.prev.end.g === 'E', 'geçen yıl Dayanıklılık E olmalı: ' + (K.prev.end && K.prev.end.g));
near(K.prev.p, 50.3, 0.2, 'geçen yıl genel'); ok(K.prev.g === 'C', 'geçen yıl genel C');
const W = C.classes(A, { by: '2003', female: '1' }); ok(W.p > K.p + 4, 'aynı süreler kadında daha yüksek yaş derecesi vermeli');
// yaş grubu sınırında (29 → 30) yüzdelik sıçramaz; tek uzun koşu yarışa hazır göstermez
for (let y = 21; y < 40; y++) ok(Math.abs(RM.friendPct(43, y).p - RM.friendPct(43, y - 1).p) < 3, 'FRIEND yüzdeliği ' + y + ' yaşında sıçrıyor');
{ const T = Date.parse('2026-12-20T09:00:00+03:00'), r = { id: 'u', t: T - 5 * 864e5, dist: 18000, time: 6500, v: 18000 / 6500, name: 'Run', sport: 'Run' }, R = C.readiness(C.analyze({ runs: [r], perf: {}, dec: {}, lt: {} }, {}, T)); ok(Math.abs(R.lg - 6) < 1e-9, 'tek uzun koşu üç koşu sayılıyor: ' + R.lg); }
const O = C.classes(A, { by: '1966' }); ok(O.p > K.p && O.aero && O.aero.q === null, '60 yaşta yaş derecesi yükselmeli; FRIEND satırı olmayan yaşta harf yok');
// Bant sınırları
ok(['S+', 'S', 'A', 'B', 'C', 'D', 'E', 'F'].join() === [95, 85, 75, 65, 55, 45, 35, 10].map(RM.gradeOf).join(), 'bant harfleri');
ok(RM.gradeOf(90) === 'S+' && RM.gradeOf(89.99) === 'S' && RM.gradeOf(30) === 'E' && RM.gradeOf(29.9) === 'F', 'bant sınırları');
console.log('genel', K.p.toFixed(1), K.g, '· sürat', K.spd.g, '· day.', K.end.g, '· aero', K.aero.g, K.aero.v.toFixed(1), 'VDOT p' + K.aero.q.p.toFixed(0), '· geçen yıl', K.prev.g, K.prev.end.g);
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('classes tamam');

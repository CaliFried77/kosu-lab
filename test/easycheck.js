// Kolay tempo ileri sınaması (COACH.easyCheck). Çalıştır: node test/easycheck.js
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js');
const DAY = 864e5, NOW = new Date(2026, 11, 10, 19, 0).getTime(), fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
const S = { rest: 50, max: 192, lthr: 182 };
// nabız = 60 + 36·hız; her 3 günde bir, hızlar dönüşümlü. off: son 60 günün koşularına eklenen nabız (form değişimi)
function A(off) {
  const runs = [], perf = {};
  for (let d = 200, k = 0; d > 1; d -= 3, k++) { const v = 2.3 + (k % 6) * 0.12, t = new Date(NOW - d * DAY).setHours(21, 0, 0, 0), r = { id: 'h' + k, t, dist: v * 2700, time: 2700, v, sport: 'Run' }; runs.push(r); perf[r.id] = { hr: 60 + 36 * v + (d < 60 ? off : 0), mx: 180, be: {} }; }
  return C.analyze({ runs, perf, dec: {}, lt: {} }, S, NOW);
}
const e0 = C.easyCheck(A(0));
chk('kolay koşular sınanır', e0.n >= 10, e0.n);
chk('doğru modelde sapma ~0', e0.mae < 1 && Math.abs(e0.bias) < 1, e0.mae + ' ' + e0.bias);
chk('sınanan her koşu Z2 içinde ya da altında', e0.list.every(x => x.hr <= RM.hrZones(182)[1].hi));
const e1 = C.easyCheck(A(-6)); // form gelişti: aynı tempoda nabız düştü → geçmişe dayalı model yavaş söyler (bias > 0)
chk('model yavaş kalınca bias artı', e1.bias > 5, e1.bias);
chk('nabızlı koşu yoksa n 0', C.easyCheck({ ...A(0), withHr: [] }).n === 0);
console.log(fails.length ? 'BAŞARISIZ:\n- ' + fails.join('\n- ') : 'easyCheck: tüm kontroller geçti');
process.exit(fails.length ? 1 : 0);

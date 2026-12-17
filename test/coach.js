// Antrenör kuralları testi (Aşama 1): sentetik koşu geçmişiyle coach() önerileri.
// Çalıştır: node test/coach.js   (kaynak: KOSU_SRC ya da ../app)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js');
const DAY = 864e5, NOW = new Date(2026, 11, 10, 19, 0).getTime(), fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
const HARD = ['thr', 'int', 'spd', 'long'];
// günler: bugünden kaç gün önce koşuldu (hepsi 45 dk kolay, 21:00)
function hist(days) {
  const runs = [], perf = {};
  days.forEach((d, k) => { const v = 2.5 + (k % 5) * 0.1, t = new Date(NOW - d * DAY).setHours(21, 0, 0, 0), r = { id: 'r' + k, t, dist: v * 2700, time: 2700, v, name: 'Run', sport: 'Run' }; runs.push(r); perf[r.id] = { hr: 60 + 36 * v, mx: 190, be: {} }; });
  return { runs, perf, lt: {} };
}
const regular = []; for (let d = 120; d > 40; d -= 3) regular.push(d);
const w = (days, at = NOW) => C.coach(C.analyze(hist(days), { rest: 50, max: 192, lthr: 182 }, at));
// 1.4 uzun aradan dönüş
{ const a = w([...regular, 1]); console.log('30+ gün ara + 1 kolay koşu, ertesi gün:', a.type, '|', a.why);
  chk('1.4 30 gün ara + 1 koşu → ertesi gün kalite/uzun yok', !HARD.includes(a.kind), a.kind);
  const b = w([...regular, 9, 5]); chk('1.4 30 gün ara + 2 koşu (son 5 gün önce) → hâlâ kolay', !HARD.includes(b.kind), b.kind);
  const c = w([...regular, 16, 13, 10, 7, 4]); console.log('30+ gün ara, dönüşün 16. günü:', c.type);
  chk('1.4 dönüşten 2 hafta sonra kural kalkar', c.kind !== 'easy' || !/aradan sonra/.test(c.why), c.why);
  const r10 = []; for (let d = 60; d > 13; d -= 3) r10.push(d);
  const e = w([...r10, 3, 2]); chk('1.4 10 gün ara + 2 koşu → kolay', !HARD.includes(e.kind) && /3\. koşun/.test(e.why), e.type + ' ' + e.why);
  const f = w([...r10, 5, 4, 3]); chk('1.4 10 gün ara + 3 koşu → kural kalkar', !/aradan sonra/.test(f.why), f.why);
  const g = w(regular.map(d => d - 39)); chk('1.4 düzenli koşucuda kural yok', !/aradan sonra/.test(g.why), g.why); }
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('coach tamam');

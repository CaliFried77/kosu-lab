// Seviye kuralı: dakika XP'si, primler, donmuş kayıt ve atlama sıklığı. Çalıştır: node test/seviye.js
const path = require('path'), SRC = process.env.KOSU_SRC || path.join(__dirname, '../app');
global.RM = require(path.join(SRC, 'model.js')); const C = require(path.join(SRC, 'coach.js'));
const DAY = 864e5, NOW = Date.parse('2026-12-20T20:00:00+03:00'), fails = [], ok = (c, m) => { if (!c) fails.push(m); }; // pazar
// [gün önce, dakika, km, nabız, en iyi derece]
const mk = (L, S = {}, now = NOW) => { const D = { runs: [], perf: {}, lt: {}, dec: {} };
  for (const [ago, min, km, hr, be] of L) { const id = 'r' + ago; D.runs.push({ id, t: NOW - ago * DAY - 2 * 36e5, dist: km * 1000, time: min * 60, v: km * 1000 / min / 60, name: 'x', sport: 'Run' }); D.perf[id] = { hr, mx: hr + 10, be: be || {} }; }
  D.runs.sort((a, b) => b.t - a.t); return C.analyze(D, { lthr: 180, max: 198, rest: 55, wkN: 3, ...S }, now); };
const of = (V, ago) => V.rows.find(x => x.r.id === 'r' + ago), hafta = w => [[w * 7 + 5, 45, 7, 150], [w * 7 + 3, 45, 8, 172], [w * 7, 75, 11, 152]]; // sal kolay, per sert, paz uzun
const plan = [0, 1, 2, 3, 4, 5, 6, 7].flatMap(hafta);

{ const V = C.levels(mk(plan));
  ok(of(V, 5).b === 'e' && of(V, 5).xp === 70, 'kolay koşu 45 + 25: ' + JSON.stringify(of(V, 5)));
  ok(of(V, 3).b === '' && of(V, 3).xp === 45, 'sert koşu yalnız dakikası kadar: ' + JSON.stringify(of(V, 3)));
  ok(of(V, 0).b === 'elw' && of(V, 0).xp === 180, 'uzun koşu haftayı da tamamlar: ' + JSON.stringify(of(V, 0)));
  ok(V.xp === V.rows.reduce((s, x) => s + x.xp, 0) && V.L === Math.floor(V.xp / 200) + 1 && V.into === V.xp % 200, 'toplam ve seviye tutarlı');
  ok(V.week.n === 3 && V.week.goal === 3 && V.week.b.includes('w'), 'süren hafta: ' + JSON.stringify(V.week));
  const wk = V.xp / 8; ok(wk >= 200 && wk <= 400, 'planı uygulayan haftada en az bir seviye atlar: ' + wk); }
// aynı süre, daha yüksek nabız daha çok XP vermez
ok(C.levels(mk(plan.map(([a, m, k, h]) => [a, m, k, h + 15]))).xp <= C.levels(mk(plan)).xp, 'sert koşmak seviyeyi hızlandırmamalı');
// rekor: ilk 5K ve iyileştirme prim alır, yavaş olan almaz
{ const V = C.levels(mk([[30, 25, 5, 175, { Fastest5k: 1500 }], [20, 26, 5, 175, { Fastest5k: 1560 }], [10, 24, 5, 178, { Fastest5k: 1440 }]]));
  ok(of(V, 30).b.includes('r') && !of(V, 20).b.includes('r') && of(V, 10).b.includes('r'), 'rekor primi: ' + V.rows.map(x => x.b)); }
// 14 günden eski koşunun primi donar: eşik nabzı düşünce geçmiş seviye oynamaz, son iki hafta yeniden hesaplanır
{ const a = C.levels(mk(plan)), led = Object.fromEntries(a.rows.map(x => [x.r.id, x.b])), A2 = mk(plan, { lthr: 160 }), b = C.levels(A2, led), c = C.levels(A2);
  ok(c.xp < a.xp && of(b, 26).b === of(a, 26).b && of(b, 5).b === '', 'donmuş kayıt: ' + [a.xp, b.xp, c.xp]); }
// 20 dakikadan kısa kolay koşu prim almaz; bölünmüş koşunun parçası haftanın koşusu sayılmaz
ok(!C.levels(mk([[5, 15, 2, 140]])).rows[0].b.includes('e'), 'kısa koşuya kolay primi yok');
{ const D = plan.concat(); const A = mk(D); A.part = { r5: 'r3' }; ok(C.levels(A).week.n === 2, 'parça ayrı koşu sayılmaz'); }
// koşu yokken ve tek koşuyla çökmez
ok(C.levels(mk([[1, 30, 5, 150]])).L === 1, 'tek koşu: seviye 1');
console.log(fails.length ? fails.join('\n') + '\nKALDI' : 'seviye: tamam'); process.exit(fails.length ? 1 : 0);

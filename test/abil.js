// 7.5 Yetenekler (Demir Kalp, Saat Gibi): uygun koşu filtresi, Uyanış (7/10), Kazanım (art arda N), seviye, uykuda.   Çalıştır: node test/abil.js
const SRC = process.env.KOSU_SRC || process.argv[2] || require('path').join(__dirname, '../app'); global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js');
const fails = [], ok = (c, m) => { if (!c) fails.push(m); }, DAY = 864e5, NOW = Date.UTC(2026, 11, 17, 20);
const mk = list => { const runs = [], perf = {}, dec = {}; list.forEach(([ago, dist, time, hr, q], i) => { const id = 'r' + i; runs.push({ id, t: NOW - ago * DAY, dist, time }); perf[id] = { hr }; if (q) dec[id] = { k: null, s: 1, p: null, c: null, ...q }; });
  runs.sort((a, b) => a.t - b.t); return { now: NOW, runs, perf, dec, lthr: 180, hrOf: r => perf[r.id].hr }; };
const get = (A, k) => C.abilities(A).find(a => a.key === k);
// 1) Uyanış: 10 uzun sabit koşunun 8'inde kayma %2, 2'sinde %7; kolay 10 km (nabız %80 LTHR)
{ const L = []; for (let i = 0; i < 10; i++) L.push([100 - i * 7, 10500, 3600, 145, { p: i % 5 === 2 ? 0.07 : 0.02 }]);
  const A = mk(L), d = get(A, 'iron');
  ok(d.at && d.how === 'wake' && d.lvl === 1 && !d.sleep, 'Demir Kalp uyanmalı, seviye I: ' + JSON.stringify(d));
  ok(d.np === 8 && d.n10 === 10, 'son 10 uygunun 8 geçişi: ' + d.np + '/' + d.n10);
  const A2 = mk(L.concat([[10, 16000, 5600, 148, { p: 0.03 }], [5, 16500, 5800, 148, { p: 0.04 }]])), d2 = get(A2, 'iron');
  ok(d2.lvl === 2, 'iki 15 km+ geçişle seviye II: ' + d2.lvl);
  // 40 dk altı, progresif ya da sabit olmayan koşu uygun sayılmaz
  const A3 = mk([[30, 6000, 2000, 150, { p: 0.01 }], [20, 9000, 3000, 150, { p: 0.01, k: 'prog' }], [10, 9000, 3000, 150, { p: 0.01, s: 0 }]]);
  ok(get(A3, 'iron').n === 0, 'kısa / progresif / sabit olmayan koşu uygun sayılmamalı: ' + get(A3, 'iron').n); }
// 2) Kazanım: 10 koşuda 3 geçiş (uyanış yok), sonra art arda 3 geçiş
{ const L = []; for (let i = 0; i < 10; i++) L.push([200 - i * 10, 10000, 3500, 145, { p: i % 3 === 1 ? 0.03 : 0.08 }]);
  const A0 = mk(L); ok(!get(A0, 'iron').at, 'yalnız 3/10 geçişle açılmamalı');
  const Aw = mk(L.concat([[70, 10000, 3500, 145, { p: 0.03 }], [40, 10000, 3500, 145, { p: 0.04 }], [10, 10000, 3500, 145, { p: 0.02 }]]));
  ok(!get(Aw, 'iron').at, 'Demir Kalp: art arda 3 geçiş 4 haftaya sığmazsa kazanım yok');
  const A = mk(L.concat([[30, 10000, 3500, 145, { p: 0.03 }], [20, 10000, 3500, 145, { p: 0.04 }], [10, 10000, 3500, 145, { p: 0.02 }]])), d = get(A, 'iron');
  ok(d.at === NOW - 10 * DAY && d.how === 'gain' && d.streak === 3, 'art arda 3 geçişle kazanım: ' + JSON.stringify(d)); }
// 3) Uykuda: açıldı ama son 8 haftada geçiş yok; silinmez
{ const L = []; for (let i = 0; i < 8; i++) L.push([300 - i * 7, 10000, 3500, 145, { p: 0.02 }]); L.push([40, 10000, 3500, 145, { p: 0.09 }]);
  const d = get(mk(L), 'iron'); ok(d.at && d.sleep, 'son geçiş 8 haftadan eski: uykuda (açık kalır): ' + JSON.stringify(d)); }
// 4) Saat Gibi: yalnız tempo/yarış koşuları; kolay koşunun sabit temposu sayılmaz; interval sayılmaz
{ const L = []; for (let i = 0; i < 5; i++) L.push([60 - i * 10, 5000, 1500, 176, { c: 0.02 }]);
  for (let i = 0; i < 10; i++) L.push([65 - i * 5, 8000, 2900, 140, { c: 0.01 }]);
  L.push([3, 8000, 2400, 176, { c: 0.01, k: 'int' }]);
  const d = get(mk(L), 'clock'); ok(d.n === 5 && d.at && d.how === 'gain' && d.lvl === 1, 'Saat Gibi: 5 yarış eforunda kazanım, kolay ve interval sayılmaz: ' + JSON.stringify(d));
  const d0 = get(mk(L.slice(0, 4).concat(L.slice(5))), 'clock'); ok(!d0.at && d0.streak === 4, 'art arda 4 yetmez (N = 5)'); }
// 5) Akış verisinden c: sabit tempoda küçük, değişken tempoda büyük
{ const t = [], d = [], v = [], hr = []; let x = 0; for (let i = 0; i <= 1800; i++) { const sp = 3.3; x += sp; t.push(i); d.push(x); v.push(sp); hr.push(160); }
  const DATA = require(SRC + '/data.js').DATA;
  const dd = DATA.decOf(RM, { time: t, distance: d, velocity_smooth: v, heart_rate: hr }, { time: 1800 }, 0);
  ok(dd && dd.c != null && dd.c < 0.005, 'sabit tempoda c ≈ 0: ' + (dd && dd.c));
  const d2 = [], v2 = []; x = 0; for (let i = 0; i <= 1800; i++) { const sp = Math.floor(i / 300) % 2 ? 2.8 : 3.6; x += sp; d2.push(x); v2.push(sp); }
  const de = DATA.decOf(RM, { time: t, distance: d2, velocity_smooth: v2, heart_rate: hr }, { time: 1800 }, 0);
  ok(de && de.c > 0.05, 'değişken tempoda c büyük: ' + (de && de.c)); }
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('abil tamam');

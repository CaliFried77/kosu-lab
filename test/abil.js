// 7.5–7.6 Yetenekler: uygun koşu filtresi, en az 10 uygun koşu (veri birikiyor / ölçülemiyor), Uyanış, Kazanım, seviye, uykuda, zıt çift.
// Çalıştır: node test/abil.js
const SRC = process.env.KOSU_SRC || process.argv[2] || require('path').join(__dirname, '../app'); global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js');
const fails = [], ok = (c, m) => { if (!c) fails.push(m); }, DAY = 864e5, NOW = new Date(2026, 11, 17, 20).getTime();
// satır: [kaç gün önce, mesafe, süre, ortalama nabız, akış özeti (dec), saat?, en iyi eforlar?]
const mk = list => { const runs = [], perf = {}, dec = {}; list.forEach(([ago, dist, time, hr, q, hh, be], i) => { const id = 'r' + i, d = new Date(NOW - ago * DAY); d.setHours(hh ?? 20, 30, 0, 0);
    runs.push({ id, t: d.getTime(), dist, time, v: dist / time }); perf[id] = { hr, be: be || {} }; if (q) dec[id] = { k: null, s: 1, p: null, c: null, h: null, l: null, ...q }; });
  runs.sort((a, b) => a.t - b.t); return { now: NOW, runs, perf, dec, lthr: 180, wkN: 2, hrOf: r => perf[r.id].hr, withHr: runs.filter(r => perf[r.id].hr) }; };
const get = (A, k) => C.abilities(A).find(a => a.key === k), rep = (n, f) => Array.from({ length: n }, (_, i) => f(i));
// Demir Kalp: uyanış (8/10), seviye süreyle (60 / 90 dk iki kez)
{ const L = rep(10, i => [100 - i * 7, 10500, 3700, 145, { p: i % 5 === 2 ? 0.07 : 0.02 }]), d = get(mk(L), 'iron');
  ok(d.state === 'open' && d.how === 'wake' && d.lvl === 1 && d.np === 8, 'Demir Kalp uyanmalı, seviye I: ' + JSON.stringify(d));
  ok(get(mk(L.concat([[10, 16000, 5600, 148, { p: 0.02 }], [5, 16500, 5800, 148, { p: 0.025 }]])), 'iron').lvl === 2, 'iki 90 dk+ geçişle seviye II');
  const w = get(mk(L.slice(0, 9)), 'iron'); ok(w.state === 'wait' && w.n === 9 && !w.at, '9 uygun koşuda değerlendirilmez (veri birikiyor 9/10): ' + w.state);
  const A3 = mk([[30, 6000, 2000, 150, { p: 0.01 }], [20, 9000, 3000, 150, { p: 0.01, k: 'prog' }], [10, 9000, 3000, 150, { p: 0.01, s: 0 }]]);
  ok(get(A3, 'iron').state === 'none', 'kısa / progresif / sabit olmayan koşu uygun değil → ölçülemiyor'); }
// Kazanım: 3/10 geçişten sonra 4 hafta içinde art arda 3
{ const L = rep(10, i => [200 - i * 10, 10000, 3500, 145, { p: i % 3 === 1 ? 0.02 : 0.04 }]);
  ok(get(mk(L), 'iron').state === 'lock', '3/10 ile kilitli');
  ok(!get(mk(L.concat([[70, 10000, 3500, 145, { p: 0.02 }], [40, 10000, 3500, 145, { p: 0.025 }], [10, 10000, 3500, 145, { p: 0.02 }]])), 'iron').at, '3 geçiş 4 haftaya sığmazsa kazanım yok');
  const d = get(mk(L.concat([[30, 10000, 3500, 145, { p: 0.02 }], [20, 10000, 3500, 145, { p: 0.025 }], [10, 10000, 3500, 145, { p: 0.02 }]])), 'iron');
  ok(d.how === 'gain' && d.streak === 3 && d.state === 'open', 'art arda 3 geçişle kazanım: ' + JSON.stringify(d)); }
// Uykuda: açıldı, son 8 haftada geçiş yok; silinmez
{ const d = get(mk(rep(10, i => [300 - i * 7, 10000, 3700, 145, { p: 0.02 }]).concat([[40, 10000, 3700, 145, { p: 0.09 }]])), 'iron');
  ok(d.at && d.state === 'sleep', 'uykuda: ' + d.state); }
// Saat Gibi: yalnız tempo/yarış, ≥ 5 km; kolay ve interval sayılmaz; art arda 5
{ const race = (ago, c, k) => [ago, 5000, 1500, 176, { c, k }], easy = rep(10, i => [65 - i * 5, 8000, 2900, 140, { c: 0.01 }]);
  const L = rep(6, i => race(200 - i * 10, 0.05)).concat(rep(4, i => race(60 - i * 10, 0.02)), easy, [race(3, 0.01, 'int')]);
  const d = get(mk(L), 'clock'); ok(d.n === 10 && !d.at && d.streak === 4, 'art arda 4 yetmez, kolay/interval sayılmaz: ' + JSON.stringify(d));
  ok(get(mk(L.concat([race(1, 0.02)])), 'clock').how === 'gain', 'art arda 5 ile kazanım'); }
// Geç Açılan: ≥ 8 km tempo/uzun, ikinci yarı ≥ %1 hızlı
{ const L = rep(10, i => [100 - i * 8, 10000, 3000, 172, { h: i < 8 ? -0.02 : -0.005 }]), d = get(mk(L), 'neg');
  ok(d.state === 'open' && d.np === 8 && d.lvl === 1, 'Geç Açılan 8/10 ile uyanır, 10 km seviye I: ' + JSON.stringify(d)); }
// Son Sprint: %60 kuralı (6/10), seviye %5 / %8
{ const L = rep(10, i => [100 - i * 8, 6000, 2000, 150, { l: i >= 4 ? -0.06 : 0 }]), d = get(mk(L), 'kick');
  ok(d.state === 'open' && d.how === 'wake' && d.lvl === 1, 'Son Sprint 6/10 ile uyanır: ' + JSON.stringify(d));
  ok(get(mk(rep(10, i => [100 - i * 8, 6000, 2000, 150, { l: i < 5 ? -0.06 : 0 }])), 'kick').state === 'lock', '5/10 yetmez');
  ok(get(mk(L.concat([[4, 6000, 2000, 150, { l: -0.09 }], [2, 6000, 2000, 150, { l: -0.1 }]])), 'kick').lvl === 2, 'iki %8+ bitişle seviye II'); }
// Gece Kuşu / Şafak Koşucusu: tek kod, zıt çift
{ const nightL = rep(12, i => [60 - i * 4, 7500, 2700, 150, null, i < 10 ? 22 : 18]), o = get(mk(nightL), 'owl'), l = get(mk(nightL), 'lark');
  ok(o.state === 'open' && o.lvl === 1 && l.state === 'lock', 'gece koşucusunda Gece Kuşu açık (I), Şafak kilitli: ' + o.state + ' ' + o.lvl + ' ' + l.state);
  ok(get(mk(rep(10, i => [40 - i * 3, 7500, 2700, 150, null, 1])), 'owl').state === 'open', '01:00 koşusu (04:00 gün sınırından önce) gece sayılır');
  const both = mk(rep(10, i => [200 - i * 5, 7500, 2700, 150, null, 6]).concat(rep(10, i => [60 - i * 4, 7500, 2700, 150, null, 22]))), A = C.abilities(both);
  const O = A.find(a => a.key === 'owl'), S = A.find(a => a.key === 'lark');
  ok(O.state === 'open' && S.at && S.state === 'lock' && S.oppBy === 'Gece Kuşu', 'zıt çift aynı anda açılmaz: ' + O.state + ' ' + S.state); }
// Zincir: haftada 2 hedefi, art arda haftalar; ara verince uykuda
{ const d = get(mk(rep(25, i => [i * 3, 7000, 2500, 150])), 'chain'); ok(d.state === 'open' && d.lvl === 1 && d.x >= 8, 'her 3 günde koşu: zincir açık, seviye I: ' + JSON.stringify(d));
  const s = get(mk(rep(25, i => [80 + i * 3, 7000, 2500, 150])), 'chain'); ok(s.state === 'sleep' && s.x === 0, '11 hafta ara: uykuda: ' + s.state); }
// Sakin Kalp: aynı tempoda nabız 8 haftada %4 düşük
{ const L = rep(16, i => { const old = i < 8, v = 2.6 + (i % 4) * 0.05; return [old ? 110 - i * 6 : 52 - (i - 8) * 6, v * 2700, 2700, (old ? 150 : 144) + 20 * (v - 2.7)]; });
  const d = get(mk(L), 'calm'); ok(d.state === 'open' && d.lvl === 1 && Math.abs(d.x + 0.04) < 0.005, 'Sakin Kalp −%4: ' + JSON.stringify(d));
  const f = get(mk(L.map(r => [r[0], r[1], r[2], r[0] < 56 ? r[3] + 6 : r[3]])), 'calm'); ok(f.state === 'lock', 'nabız değişmezse kilitli: ' + f.state); }
// Uzak Menzil: yarış benzeri 5K ve 10K'dan Riegel üssü (nabız ≥ %93 LTHR)
{ const R = (ago, d, s, k) => [ago, d, s, 176, null, 20, { [k]: s }];
  const d = get(mk([R(60, 5000, 1200, 'Fastest5k'), R(30, 10000, 2490, 'Fastest10k')]), 'range'); ok(d.state === 'open' && d.lvl === 1 && Math.abs(d.x - 1.053) < 0.002, 'k 1,053 → açık: ' + JSON.stringify(d));
  const k = get(mk([R(60, 5000, 1402, 'Fastest5k'), R(30, 10000, 3027, 'Fastest10k')]), 'range'); ok(k.state === 'lock' && Math.abs(k.x - 1.111) < 0.002, 'Kerem 23:22 / 50:27 → k 1,11 kilitli: ' + k.state + ' ' + k.x);
  ok(get(mk([R(30, 5000, 1300, 'Fastest5k')]), 'range').state === 'wait', 'tek mesafe: veri birikiyor'); }
// 8.2 Durak (ışık, mola) bölünme ölçülerini bozmaz: 5:00/km sabit 10 km, 3. km'de 4 dk durak; 1 sn ve seyrek (23 sn) akışta ±%0,5
{ const DATA = require(SRC + '/data.js').DATA;
  const run = (stop, dtS) => { const time = [0], distance = [0], v = [3.3333], hr = [150]; let x = 0, t = 0, st = 0;
    while (x < 10000) { const moving = !(stop && x >= 3000 && st < 240); if (moving) x = Math.min(10000, x + 3.3333 * dtS); else st += dtS; t += dtS; time.push(t); distance.push(x); v.push(moving ? 3.3333 : 0); hr.push(150); }
    return DATA.decOf(RM, { time, distance, velocity_smooth: v, heart_rate: hr }, { time: 3000 }, 0); };
  for (const dtS of [1, 23]) { const a = run(false, dtS), b = run(true, dtS);
    for (const k of ['h', 'l', 'c']) ok(a[k] != null && b[k] != null && Math.abs(a[k] - b[k]) <= 0.005, '8.2 ' + dtS + ' sn akış, ' + k + ': duraksız ' + a[k] + ' duraklı ' + b[k]); } }
// 8.7 Sakin Kalp sıcaklığı: kondisyon aynı, hava 24 °C → 10 °C (nabız sıcaklıkla 0,4/°C). Önce −%3,8 ile açılıyordu
{ const L = rep(16, i => { const old = i < 8, v = 2.6 + (i % 4) * 0.05, T = old ? 24 : 10; return [old ? 110 - i * 6 : 52 - (i - 8) * 6, v * 2700, 2700, 140 + 20 * (v - 2.7) + 0.4 * (T - 17), null, 20, null, T]; });
  const A = mk(L); A.runs.forEach((r, k) => { r.wx = { temperature: L.find(x => Math.abs(NOW - x[0] * DAY - r.t) < DAY)[7] }; });
  const n0 = get(A, 'calm'); ok(n0.state === 'none' && /sıcaklığı 14 °C farklı/.test(n0.na), 'sıcaklık modeli yokken 14 °C fark: ölçülemiyor: ' + n0.state + ' ' + n0.na);
  A.regT = { a: 90, b: 20, c: 0.4 }; A.Tref = 17; const n1 = get(A, 'calm');
  ok(n1.state === 'lock' && Math.abs(n1.x) < 0.005, 'kişisel sıcaklık katsayısıyla düzeltilince değişim yok: ' + n1.state + ' ' + n1.x); }
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('abil tamam');

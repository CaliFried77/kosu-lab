// Stat puanları adil mi: yeni başlayandan dünya düzeyine, kadın ve yaşlı koşucuda 0'a da 99'a da yapışmaz; kimin nesi eksikse o stat en düşük çıkar.
// Çalıştır: node test/adalet.js   (kaynak: KOSU_SRC ya da ../app)
process.env.KOSU_SRC ||= require('path').join(__dirname, '../app');
const K = require('./esik-kosucu.js'), C = require(K.APP + '/coach.js'), RM = global.RM, fails = [], chk = (n, ok, i) => { if (!ok) fails.push(n + (i != null ? ' (' + i + ')' : '')); };
const yaris = { kolay: .5, uzun: .2, tempo: .13, int: .1, yaris5: .04, yaris10: .03 }, yeni = { kolay: .8, yaris5: .2 };
// 1) Dengeli koşucular: fizyolojisi bilinen uydurma koşucu (Daniels tablosu kullanılmaz)
const L = [['ilk 6 hafta', { CS: 1.75, Dp: 80, rest: 75, L: 165, M: 188, uz: .45, hafta: 2.5, gun: 42, p: yeni }], ['yeni', { CS: 2.25, Dp: 110, rest: 68, L: 166, M: 188, uz: .65, hafta: 3, p: yaris }], ['hobi', { CS: 3.05, Dp: 150, rest: 58, L: 170, M: 190, uz: .9, hafta: 3, p: yaris }],
  ['iyi', { CS: 4, Dp: 190, rest: 50, L: 172, M: 190, uz: 1.2, hafta: 5, p: yaris }], ['ulusal', { CS: 5.35, Dp: 240, rest: 44, L: 174, M: 190, uz: 1.7, hafta: 8, gun: 200, p: yaris }], ['dünya', { CS: 6.2, Dp: 280, rest: 38, L: 174, M: 190, uz: 2.1, hafta: 11, gun: 200, p: yaris }],
  ['dünya kadın', { CS: 5.65, Dp: 230, rest: 40, L: 174, M: 190, uz: 2, hafta: 11, gun: 200, p: yaris, female: true }], ['60 yaş kadın', { CS: 2.65, Dp: 110, rest: 56, L: 150, M: 166, uz: .8, hafta: 3, p: yaris, female: true, by: 1966 }]], P = {};
for (const [n, o] of L) { const x = K.kosucu({ ...o, f: .07, tte: 3300, tC: .3, seed: 22 }), A = C.analyze(x.D, { rest: o.rest, by: o.by || 1998, female: o.female }, K.NOW), s = P[n] = Object.fromEntries(A.stats.map(z => [z.key, z.score])); s.ovr = A.ovr;
  const v = A.stats.map(z => z.score).filter(z => z != null), hiz = [s.aero, s.thr, s.spd].filter(z => z != null);
  chk(n + ': hiçbir puan 10\'un altında değil', Math.min(...v) >= 10, v); chk(n + ': hız puanları dengeli koşucuda birbirine yakın', Math.max(...hiz) - Math.min(...hiz) <= 6, hiz); chk(n + ': puanlar 99\'a yığılmıyor', v.filter(z => z === 99).length <= 2, v); }
for (let i = 1; i < 6; i++) for (const k of ['aero', 'thr', 'end', 'spd', 'ovr']) chk(L[i][0] + ' > ' + L[i - 1][0] + ': ' + k, P[L[i][0]][k] > P[L[i - 1][0]][k], P[L[i - 1][0]][k] + '→' + P[L[i][0]][k]);
chk('dünya kadın ile erkek aynı düzeyde', Math.abs(P['dünya kadın'].ovr - P['dünya'].ovr) <= 4, P['dünya kadın'].ovr + ' ' + P['dünya'].ovr);
// 2) Eksiği bilinen koşucu: aynı eksik hobi ve dünya düzeyinde de en düşük stat çıkar. Yarış süreleri ve yük elle verilir
const kos = ({ t, uz = 30, gun = 1, kolay, yuk }) => { const runs = [], perf = {}; let id = 0; const ekle = (g, d, s, hr, be = {}) => { const r = { id: String(++id), t: K.NOW - g * K.DAY, dist: d, time: s, v: d / s, name: 'Run', sport: 'Run' }; runs.push(r); perf[r.id] = { hr, mx: hr + 8, be }; };
  for (let g = 150; g > 0; g -= gun) { const v = kolay * (1 + .12 * Math.sin(g)); ekle(g, v * yuk, yuk, 50 + 135 * (.70 + .5 * (v / kolay - 1))); } ekle(20.5, uz * 1000, uz * 1000 / kolay, 150);
  Object.entries(t).forEach(([d, s], i) => ekle(30.5 + i * 9, +d, s, 176, { [{ 5000: 'Fastest5k', 10000: 'Fastest10k', 21097.5: 'FastestHalfMarathon', 42195: 'FastestMarathon' }[d]]: s }));
  return C.analyze({ runs, perf, dec: {}, lt: {} }, { rest: 50, max: 185, lthr: 168, by: 1998 }, K.NOW); };
const W = RM.worldStd(28, false), sur = (d, p) => RM.danielsTime(RM.vdot(d, { 5000: W.t5, 10000: W.t10, 21097.5: 3451, 42195: W.tM }[d] / p), d);
for (const [n, p, yuk, gun] of [['hobi', .5, 2700, 2], ['dünya', .95, 5400, .6]]) { const v = W.vFair * p, D = { 5000: sur(5000, p), 10000: sur(10000, p), 21097.5: sur(21097.5, p) }, o = { t: D, uz: 35 * p ** 2, gun, kolay: v, yuk }, st = x => Object.fromEntries(kos(x).stats.map(z => [z.key, z.score])), en = (x, ks) => { const s = st(x), m = Object.entries(s).filter(z => z[1] != null).sort((a, b) => a[1] - b[1])[0]; return [ks.includes(m[0]), JSON.stringify(s)]; };
  const d0 = st(o); chk(n + ' eksiksiz: statlar yakın', Math.max(...Object.values(d0)) - Math.min(...Object.values(d0)) <= 22, JSON.stringify(d0));
  chk(n + ' sürati zayıf', ...en({ ...o, t: { 5000: D[5000] * 1.25, 10000: D[10000] * 1, 21097.5: D[21097.5] } }, ['spd']));
  chk(n + ' verimi zayıf', ...en({ ...o, kolay: v * .7 }, ['eco'])); chk(n + ' az koşuyor', ...en({ ...o, gun: gun * 5 }, ['fit'])); chk(n + ' uzun mesafesi zayıf', ...en(p < .9 ? { ...o, uz: 5, yuk: 1800, gun: 1, t: { 5000: D[5000] } } : { ...o, t: { 5000: D[5000], 10000: D[10000] * 1.06, 21097.5: D[21097.5] * 1.15 } }, ['end', 'thr'])); // hobide uzun koşusu yok, dünya düzeyinde mesafe uzayınca çok yavaşlıyor
  const a = st(o), b = st({ ...o, t: { 5000: D[5000], 10000: D[10000] * 1.06, 21097.5: D[21097.5] * 1.15 } }); chk(n + ': uzadıkça yavaşlayanın eşiği süratine göre düşer', b.spd - b.thr >= a.spd - a.thr + 3 && b.thr < a.thr, JSON.stringify([a, b])); }
// 3) Doğum yılı yokken puan yine çıkar; özet cümlesi en zayıf yanı söyler
{ const A = kos({ t: { 5000: 1500 }, uz: 10, gun: 3, kolay: 2.4, yuk: 2400 }), B = C.analyze(A, { rest: 50, max: 185, lthr: 168 }, K.NOW); chk('doğum yılı yokken puanlar aynı ölçekte', B.stats.every((z, i) => Math.abs(z.score - A.stats[i].score) <= 1), B.stats.map(z => z.score)); const z = A.stats.slice().sort((a, b) => a.score - b.score)[0]; chk('özet en zayıf yanı söyler', C.statSay(A).includes(z.name.toLocaleLowerCase('tr') + ', ' + z.score + ' puan'), C.statSay(A)); }
if (fails.length) { console.log(JSON.stringify(P), '\nBAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('adalet tamam ' + Object.entries(P).map(([n, s]) => n + ' ' + s.ovr).join(', '));

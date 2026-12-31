// Antrenör ekibi açıkken seyrek görülen koşular (interval, yarım kalan tempo, bant kopması, duruş, rüzgâr, soğuk, ikinci parça, nabızsız kayıt): bütün yazılar eksiksiz dolar.
// Çalıştır: TZ=Europe/Istanbul node test/ekipkosu.js   (kaynak: KOSU_SRC ya da ../app; YAZ=1: bütün yazıları yazar)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js'), { DATA } = require(SRC + '/data.js'), RM = global.RM;
const DAY = 864e5, NOW = new Date(2026, 11, 10, 22, 0).getTime(), fails = [], hepsi = new Map();
let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, g = s => { let u = 0; for (let i = 0; i < 12; i++) u += rnd(); return (u - 6) * s; };
// bölümler [süre sn, hız m/s, kadans, nabız hedefi]; nabız 28 sn gecikmeyle izler; dus: bu saniyeler arasında bant kopar
function akis(segs, dus) {
  const s = { time: [], distance: [], velocity_smooth: [], heart_rate: [], cadence: [] }; let t = 0, d = 0, h = 110;
  for (const [sec, v, c, ht] of segs) for (let i = 0; i < sec; i++, t++) { h += (ht - h) / 28; const x = Math.max(0, v + (v ? g(0.1) : 0)); if (t % 3 === 0) { s.time.push(t); s.distance.push(+d.toFixed(1)); s.velocity_smooth.push(+x.toFixed(2)); s.heart_rate.push(Math.round(dus && t > dus[0] && t < dus[1] ? 92 : h)); s.cadence.push(c); } d += x; }
  return s;
}
const ser = (n, h, a, son = []) => { const L = [[300, 2.7, 172, 155]]; for (let i = 0; i < n; i++) { L.push(typeof h === 'function' ? h(i) : h); if (i < n - 1 || son.length) L.push(typeof a === 'function' ? a(i) : a); } return [...L, ...son, [240, 2.5, 170, 150]]; };
const F = [105, 3.9, 186, 192], JOG = [150, 2.5, 173, 158], WALK = [120, 1.5, 112, 115], DUR = [90, 0, 0, 120], T = (sec, v = 3.4) => [sec, v, 184, 187], W = [100, 1.4, 112, 125], E = (sec, v = 2.7, h = 158) => [sec, v, 172, h];
const ORNEK = {
  'yavaş koşu aralı': [ser(8, F, JOG, [[35, 5.4, 204, 195]]), 'int'], 'yürüyüş aralı': [ser(6, [180, 3.7, 184, 190], WALK), 'int'], 'durma aralı': [ser(5, [180, 3.7, 184, 190], DUR), 'int'], 'karışık aralar': [ser(6, F, i => i % 2 ? WALK : JOG), 'int'],
  'sona doğru yavaşlayan': [ser(6, i => [180, 3.9 - i * 0.09, 184, 190], JOG), 'int'], 'nabzı inmeyen': [ser(6, i => [180, 3.8, 184, 186 + i * 2], i => [120, 2.5, 172, 150 + i * 7]), 'int'], 'araları kısalan': [ser(6, i => [180, 3.9 - i * 0.07, 184, 188 + i], i => [150 - i * 22, 2.4, 172, 152 + i * 6]), 'int'], 'sona doğru hızlanan': [ser(5, i => [180, 3.6 + i * 0.08, 184, 190], JOG), 'thr'], 'iki tekrar': [ser(2, [180, 3.7, 184, 190], JOG), 'int'],
  'yarım kalan tempo': [[T(1130), W, T(705, 3.3), W, T(320, 3.45)], 'thr'], 'tek yürüyüşlü tempo': [[T(900), W, T(500)], 'thr'], 'hızlı açılıp yarım kalan': [[T(300, 3.9), T(600, 3.4), W, T(300, 3.3)], 'thr'],
  'kopan bant': [[E(2700)], 'easy', { dus: [900, 1300] }], 'iki duruş': [[E(900), DUR, E(700), DUR, E(700)], 'easy'], 'tek duruş': [[E(900), DUR, E(900)], 'easy'], 'kısa hızlanma': [[E(900), [60, 4.4, 190, 176], E(1200)], 'easy'], 'nabız sıçraması': [[E(900), E(120, 2.7, 182), E(1200)], 'easy'],
  'soğuk': [[E(2400)], 'easy', { wx: { temperature: 1, precip: 1 } }], 'sıcak': [[E(2400, 2.7, 172)], 'easy', { wx: { temperature: 29 } }], 'karşı rüzgâr': [[E(2400)], 'easy', { ruz: 38 }], 'arkadan rüzgâr': [[E(2400)], 'long', { ruz: -31 }], 'az rüzgâr': [[E(2400)], 'easy', { ruz: 6 }], 'nabızsız': [[E(2400)], 'easy', { nb: 0 }], 'ikinci parça': [[E(1200)], 'easy', { parca: 1 }], 'hızlanan koşu': [[E(600), E(600, 2.95, 168), E(600, 3.2, 178), E(600, 3.45, 188)], 'long'], 'kadansı düşen uzun koşu': [[E(2400), [2400, 2.5, 164, 172]], 'long'],
};
const yaz = (ad, yer, t) => { if (t == null || t === false || t === '') return; if (Array.isArray(t)) return t.forEach(x => yaz(ad, yer, x)); t = String(t); hepsi.set(yer + '|' + t, ad); if (/(dakikada|saniyede|\d saatte)[.,]|undefined|null|NaN|\{|\}|\[object|  | \.|\.\.|; |[a-zçğıöşü]\.[A-ZÇĞİÖŞÜ]/.test(t)) fails.push(ad + ' ' + yer + ': ' + t); };
for (const [ad, [segs, plan, o = {}]] of Object.entries(ORNEK)) for (let gun = 0; gun < 3; gun++) {
  const now = NOW + gun * DAY, runs = [], perf = {}, dec = {};
  for (let k = 0; k < 40; k++) { const v = 2.4 + (k % 6) * 0.2, r = { id: 'h' + k, t: now - (k + 2) * 3 * DAY, dist: v * 2700, time: 2700, v, name: 'Run', sport: 'Run', wx: { temperature: 12 + k % 9 } }; runs.push(r); perf[r.id] = { hr: 68 + 35 * v + (k % 3 - 1), mx: 195, be: {} }; }
  const s = akis(segs, o.dus), r = { id: 'x' + gun, t: now - 3 * 36e5, dist: s.distance.at(-1), time: s.time.at(-1), name: 'Run', sport: 'Run', wx: o.wx || null }; r.v = r.dist / r.time;
  if (o.parca) { const p = { ...r, id: 'p', t: r.t - 5e6, dist: 6000, time: 2200, v: 6000 / 2200 }; runs.push(p); perf.p = { hr: 160, mx: 175, be: {} }; }
  const S = { rest: 50, max: 200, lthr: 188, ekip: 1, wkN: 3 }, base = C.analyze({ runs: [...runs], perf, lt: {}, dec: {} }, S, now); runs.push(r); const ort = s.heart_rate.reduce((a, b) => a + b, 0) / s.heart_rate.length;
  perf[r.id] = o.nb === 0 ? { be: {} } : { hr: Math.round(ort), mx: Math.max(...s.heart_rate), be: {} }; if (o.nb !== 0) dec[r.id] = DATA.decOf(RM, s, r, base.reg.b, 169); if (o.nb === 0) delete s.heart_rate;
  const adv = [{ d: C.dayStart(r.t), at: r.t - 6 * 36e5, kind: plan, type: { int: 'VO2max interval', thr: 'Eşik antrenmanı', easy: 'Kolay koşu', long: 'Uzun koşu' }[plan], text: plan === 'int' ? '6 km: 10 dk rahat ısınma, 4 × 3 dk VO2max temposu (4:39/km), aralarda 2 dk çok yavaş koşu, sonra 8 dk soğuma.' : '6 km', km: 6, e2: 160 }];
  const an = J => Object.assign(C.analyze({ runs, perf, lt: {}, dec }, { ...S, journal: J }, now), { adv, ekg: [], fu: [] }), A = an({}), A30 = C.analyze({ runs, perf, lt: {}, dec }, S, now - 30 * DAY), rep = C.runReport(r, s, A, { wind: o.ruz ? { delta: o.ruz, kmh: 19, dirTr: 'kuzeyden' } : null });
  rep.items.forEach(x => yaz(ad, 'rapor ' + x.k, x.t)); rep.items.forEach(x => { yaz(ad, 'bulgu ' + x.kim + ' ' + x.k, x.kt); if (x.kim ? !x.kt || x.kt === x.t : x.kt != null) fails.push(ad + ' bulgu ' + x.k + ' antrenörünün sözü yok'); }); const V = C.runReview(r, s, rep, A, adv[0]); for (const k in V || {}) if (typeof V[k] === 'string' || Array.isArray(V[k])) yaz(ad, 'inceleme', [V[k]].flat().filter(x => typeof x === 'string'));
  const ctx = { mem: { adv, said: [], judged: [], fu: [], ekg: [], next: [] }, slot: 0 }; C.topics(A, A30, null, ctx).forEach(t => yaz(ad, 'konu ' + t.k, [t.obs, t.why, t.act])); (C.note(A, A30, ctx).kutu || []).forEach(b => yaz(ad, 'not', b.t));
  const a = C.ask(A); if (a) { yaz(ad, 'soru', a.q); for (const e of a.f === 'effort' ? [3, 6, 8, 9] : ['food', 'tired', 'sleep', 'pace', 'heat', 'unk']) yaz(ad, 'cevap', (C.ask(an({ [a.key]: { [a.f]: e } })) || {}).say); }
}
if (process.env.YAZ) for (const [k, ad] of hepsi) console.log(ad + '|' + k);
console.log(Object.keys(ORNEK).length + ' koşu, ' + hepsi.size + ' yazı');
if (fails.length) { console.error('KALDI (' + fails.length + '):\n  ' + [...new Set(fails)].slice(0, 40).join('\n  ')); process.exit(1); }
console.log('ekipkosu tamam');

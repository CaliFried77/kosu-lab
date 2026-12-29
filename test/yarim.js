// Yarım kalan tempo testi (RM.broken, DATA.decOf, COACH): sert tempoda yürümek zorunda kalınan koşu interval sayılmaz, antrenör fark eder.
// Çalıştır: node test/yarim.js   (kaynak: KOSU_SRC ya da ../app)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js'), { DATA } = require(SRC + '/data.js'), RM = global.RM;
const DAY = 864e5, NOW = new Date(2026, 11, 10, 22, 0).getTime(), CAP = 169, fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info != null ? ' (' + info + ')' : '')); };
let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, g = s => { let u = 0; for (let i = 0; i < 12; i++) u += rnd(); return (u - 6) * s; };
// bölümler [süre sn, hız m/s, kadans, nabız hedefi]; nabız 28 sn gecikmeyle izler
function akis(segs, { dt = 1, cad = true } = {}) {
  const s = { time: [], distance: [], velocity_smooth: [], heart_rate: [], ...(cad ? { cadence: [] } : {}) }; let t = 0, d = 0, h = 110;
  for (const [sec, v, c, ht] of segs) for (let i = 0; i < sec; i++, t++) {
    h += (ht - h) / 28; const x = Math.max(0, v + (v ? g(0.12) : 0));
    if (t % dt === 0) { s.time.push(t); s.distance.push(+d.toFixed(1)); s.velocity_smooth.push(+x.toFixed(2)); s.heart_rate.push(Math.round(h)); if (cad) s.cadence.push(c); } d += x;
  }
  return s;
}
const T = (sec, v = 3.4) => [sec, v, 184, 187], W = [100, 1.4, 112, 125], kind = s => (RM.streamKind(s, { cap: CAP }) || {}).k || null;
const zor = [T(1130), W, T(705, 3.3), W, T(320, 3.45)]; // Kerem'in 29 Ara koşusunun biçimi

for (const dt of [1, 5, 10]) for (const cad of [true, false]) { const s = akis(zor, { dt, cad }), b = RM.broken(s, { cap: CAP });
  chk(dt + ' sn akış, kadans ' + cad, kind(s) === 'brk' && b.n === 2 && Math.abs(b.d1 - 3840) < 80 && Math.abs(b.walk - 200) < 40, kind(s) + ' ' + JSON.stringify(b)); }
chk('tek yürüyüş', kind(akis([T(900), W, T(500)])) === 'brk');
chk('ısınma ve soğumayla', kind(akis([[600, 2.6, 170, 155], T(900), W, T(420), W, T(200), [400, 2.5, 170, 160]])) === 'brk');
const not = (n, segs) => { const k = kind(akis(segs)); chk(n + ' yarım kalan tempo değil', k !== 'brk', k); return k; };
chk('yürüyüş aralı 3 × 10 dk interval', not('3 × 10 dk', [[600, 2.6, 170, 155], T(600), W, T(600), W, T(600)]) === 'int');
chk('son tekrarı eksik kalan interval', not('3 × 10 dk eksik', [T(600), W, T(600), W, T(250)]) === 'int');
chk('kısa tekrarlar', not('6 × 3 dk', [[400, 2.6, 170, 155], ...Array(6).fill([T(180, 3.7), W]).flat()]) === 'int');
chk('trafik ışığı ne interval ne yarım kalan', not('duruş', [T(1130), [50, 0, 0, 140], T(705), [50, 0, 0, 140], T(320)]) === null);
not('yürüyüş molalı kolay koşu', [[900, 2.5, 170, 156], W, [500, 2.5, 170, 157], W, [300, 2.5, 170, 157]]);
not('tempodan sonra yürüyüp yavaş dönüş', [T(1200), W, [600, 2.3, 168, 158]]);
not('kesintisiz tempo', [T(2100)]);

{ const s = akis(zor); let h = 0; s.altitude = s.time.map((t, i) => { const w = s.velocity_smooth[i] < 2.2; h += w ? 0.12 : -0.01; return h; }); chk('dik yokuşu yürüyerek çıkmak', kind(s) === null, kind(s)); }
// kural kişiye bağlı değil: eşik nabzı 150–192, tempo 3:20–6:40/km, dalgalı hız, ısınmalı ve ısınmasız 200 uydurma koşucu
{ const U = (a, b) => a + (b - a) * rnd(), say = { brk: 0, int: 0, ez: 0 }, N = 200;
  for (let k = 0; k < N; k++) { const L = U(150, 192), v = U(2.5, 5), e = v * 0.74, o = { dt: [1, 3, 5, 10][k % 4], cad: k % 5 > 0 }, cap = Math.round(L * 0.9), a = U(9, 22) * 60, w = k % 2 ? [[600, e, 170, L * 0.84]] : [];
    const R = m => { const P = []; for (let t = 0, d = 0; t < m; t += 20) { d = 0.8 * d + g(0.03); P.push([Math.min(20, Math.ceil(m - t)), v * (1 + d), 182, L]); } return P; }, Y = () => [Math.round(U(45, 150)), U(1.2, 1.6), 112, L * 0.68], K = segs => (RM.streamKind(akis(segs, o), { cap }) || {}).k;
    const t = U(8, 12) * 60, b = a * U(0.25, 0.7);
    if (K([...w, ...R(a), Y(), ...R(b), ...(k % 3 ? [Y(), ...R(b * U(0.4, 1))] : [])]) === 'brk') say.brk++;
    if (K([[600, e, 170, L * 0.84], ...R(t), Y(), ...R(t), Y(), ...R(t)]) !== 'brk') say.int++;
    if (K([[a, e, 170, L * 0.84], Y(), [b, e, 170, L * 0.84]]) !== 'brk') say.ez++; }
  chk('her koşucuda tanınır, interval ve kolay koşuyla karışmaz', say.brk >= 0.98 * N && say.int >= 0.98 * N && say.ez === N, JSON.stringify(say)); console.log('200 koşucu:', JSON.stringify(say)); }

// özet, model ve metinler
const runs = [], perf = {}; for (let k = 0; k < 40; k++) { const v = 2.4 + (k % 6) * 0.2, r = { id: 'h' + k, t: NOW - (k + 2) * 3 * DAY, dist: v * 2700, time: 2700, v, name: 'Run', sport: 'Run' }; runs.push(r); perf[r.id] = { hr: 68 + 35 * v, mx: 195, be: {} }; }
const s = akis(zor), r = { id: 'x', t: NOW - 36e5, dist: s.distance.at(-1), time: s.time.at(-1), name: 'Run', sport: 'Run' }; r.v = r.dist / r.time;
const S = { rest: 50, max: 200, lthr: 188 }, base = C.analyze({ runs: [...runs], perf, lt: {}, dec: {} }, S, NOW), q = DATA.decOf(RM, s, r, base.reg.b, CAP);
runs.push(r); perf.x = { hr: 179, mx: 190, be: {} };
const an = J => C.analyze({ runs, perf, lt: {}, dec: { x: q } }, { ...S, journal: J }, NOW), A = an({}), rep = C.runReport(r, s, A), adv = [{ d: C.dayStart(r.t), kind: 'thr', type: 'Eşik antrenmanı', text: '2 kez 10 dakika' }];
chk('özet kalıcı, interval özeti yok', q.k === 'brk' && q.brk.n === 2 && !q.iv && q.p === null && q.dv === 0, JSON.stringify(q.brk));
chk('modele girmez, yükü sayılır', Math.abs(A.reg.b - base.reg.b) < 1e-9 && A.loadOf(r) > 0);
chk('eski interval kaydı ve nabzı düşen eski kayıt yeniden okunur', !DATA.decCur({ ...q, algo: 6, k: 'int' }) && !DATA.decCur({ ...q, algo: 6, k: null }) && DATA.decCur({ ...q, algo: 6, k: null, hs: q.hs.map(() => 170) }) && DATA.decCur(q) && !DATA.decCur({ ...q, algo: 7, k: 'prog' }));
chk('tür adı', rep.kind.name === 'Yarım kalan tempo' && C.krun(C.classify(r, A)) === 'Yarım kalan tempo koşusu' && rep.kind.k !== 'race', JSON.stringify(rep.kind));
chk('rapor', /2 seferde toplam .* yürüdün/.test(rep.items[0].t) && !rep.items.some(i => /[Ii̇]nterval antrenmanı/.test(i.t)), rep.items[0].t);
chk('eski kayıt interval dese de koşu sayfası akışa bakar', C.runReport(r, s, C.analyze({ runs, perf, lt: {}, dec: { x: { ...q, k: 'int' } } }, S, NOW)).kind.name === 'Yarım kalan tempo');
chk('plandaki sert gün yapılmış sayılıp övülmez', C.runReview(r, s, rep, A, { adv }).plan.ok === false && !/Eline sağlık/.test(C.note(A, A, { mem: { adv } }).paras.join(' ')));
const n = C.note(A, A, { mem: { adv: [] } }); chk('not bununla açılır', /iki kez yürümen gerekti/.test(n.lead) && /seni aşan bir tempo değildi/.test(n.paras[0]), n.lead);
const ak = C.ask(A), F = an({ runx: { reason: 'food' } }); chk('sebep sorulur, efor sorulmaz', ak.f === 'reason' && ak.a == null && ak.opts.length === 6);
chk('her cevabın karşılığı var', ak.opts.every(([k]) => { const x = C.ask(an({ runx: { reason: k } })); return x.a === k && x.say.length > 20 && !/undefined/.test(x.say); }));
chk('sebep nota ve öneriye geçer', /az yemek/.test(C.note(F, F, { mem: { adv: [] } }).paras.join(' ')) && /karbonhidratlı/.test(C.brkSay(F, r, q.brk).act));
// aynı koşu iki sayfada aynı cümleyle anlatılmaz (Kerem, 30 Ara)
{ const cum = t => t.split(/(?<=[.!?;:]) /).map(x => x.toLocaleLowerCase('tr')).filter(x => x.length > 20), L = [];
  for (const kind of ['', 'rest', 'easy', 'long', 'thr']) for (const j of [{}, { reason: 'food' }, { effort: 8 }]) { const A = an({ runx: j }), adv = kind ? [{ d: C.dayStart(r.t), kind, type: 'Kolay koşu', km: 4, text: '4 km' }] : [];
    const rp = C.runReport(r, s, A), V = C.runReview(r, s, rp, A, { adv }), P = new Set(cum([...rp.items.map(i => i.t), V.plan && V.plan.say || ''].join(' '))); L.push(...cum(C.note(A, A, { mem: { adv } }).paras.join(' ')).filter(x => P.has(x))); }
  chk('not ile koşu sayfası aynı cümleyi kurmaz', !L.length, [...new Set(L)].join(' | ')); }
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('yarım kalan tempo tamam');

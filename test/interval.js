// İnterval testi (RM.intervals, DATA.decOf, COACH): bilinen tekrarları olan sentetik koşular. Tekrar sayısı, araların biçimi, sondaki depar,
// tekrar olmayan koşular ve interval koşusunun nabız–hız modeline girmemesi. Çalıştır: node test/interval.js   (kaynak: KOSU_SRC ya da ../app)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js'), { DATA } = require(SRC + '/data.js'), RM = global.RM;
const DAY = 864e5, NOW = new Date(2026, 11, 10, 20, 0).getTime(), CAP = 169, fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info != null ? ' (' + info + ')' : '')); };
let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, g = s => { let u = 0; for (let i = 0; i < 12; i++) u += rnd(); return (u - 6) * s; };
// bölümler [süre sn, hız m/s, kadans, nabız hedefi]; nabız 28 sn gecikmeyle izler; dt akış aralığı
function akis(segs, { dt = 3, cad = true, dip = 0 } = {}) {
  const s = { time: [], distance: [], velocity_smooth: [], heart_rate: [], ...(cad ? { cadence: [] } : {}) }; let t = 0, d = 0, h = 110;
  for (const [sec, v, c, ht] of segs) for (let i = 0; i < sec; i++, t++) {
    h += (ht - h) / 28; const x = dip && v > 3.3 && i > 20 && i % 50 < dip ? 2.3 : Math.max(0, v + (v ? g(0.12) : 0)); // dip: tekrar içinde GPS'in bir iki saniyelik düşüşü
    if (t % dt === 0) { s.time.push(t); s.distance.push(+d.toFixed(1)); s.velocity_smooth.push(+x.toFixed(2)); s.heart_rate.push(Math.round(h)); if (cad) s.cadence.push(c); } d += x;
  }
  return s;
}
const seri = (n, hizli, ara, son = []) => { const L = [[300, 2.7, 172, 155]]; for (let i = 0; i < n; i++) { L.push(hizli); if (i < n - 1 || son.length) L.push(ara); } return [...L, ...son, [240, 2.5, 170, 150]]; };
const I = s => RM.intervals(s, { cap: CAP }), F = [105, 3.9, 186, 192], JOG = [150, 2.5, 173, 158], WALK = [120, 1.5, 112, 115];

// 1) yavaş koşu aralı 8 tekrar + depar: ısınma ve depar tekrar sayılmaz, GPS düşüşü tekrarı bölmez, akış aralığı sonucu değiştirmez
for (const dt of [1, 3, 7, 12]) { const q = I(akis(seri(8, F, JOG, [[35, 5.4, 204, 195]]), { dt, dip: 3 }));
  chk(dt + ' sn akış: 8 tekrar ve depar', q && q.reps.length === 8 && q.fin, q && q.reps.length + ' ' + !!q.fin);
  chk(dt + ' sn akış: aralar yavaş koşu, tempo doğru', q && q.recs.every(c => c.mode === 'run') && Math.abs(q.sum.vr - 2.5) < 0.1 && Math.abs(q.sum.dur - 105) <= 6, q && q.recs.map(c => c.mode).join() + ' ' + q.sum.vr + ' ' + q.sum.dur); }
// 2) yürüyüş arası: kadansla da kadanssız da yürüyüş; yalnız tekrar ve yürüyüşten oluşan antrenman da bulunur
for (const cad of [true, false]) { const q = I(akis(seri(6, [180, 3.7, 184, 190], WALK), { cad })); chk('yürüyüş arası, kadans ' + cad, q && q.reps.length === 6 && q.sum.md === 'walk', q && q.reps.length + ' ' + q.sum.md); }
{ const L = []; for (let i = 0; i < 6; i++) L.push([150, 3.6, 184, 190], WALK); const q = I(akis(L)); chk('ısınmasız koşu ve yürüyüş', q && q.reps.length === 6 && q.sum.md === 'walk', q && q.reps.length); }
{ const q = I(akis(seri(2, [180, 3.7, 184, 190], [120, 2.3, 170, 160]))); chk('plandaki 2 × 3 dakika', q && q.reps.length === 2, q && q.reps.length); }
// 3) interval olmayanlar
const yok = (n, s) => { const q = I(s); chk(n + ' interval değil', !q, q && q.reps.map(r => r.t0 + '-' + r.t1).join()); };
for (let k = 0; k < 20; k++) yok('sabit koşu', akis([[2400, 3.2, 178, 184]], { dt: 1 + k % 9 }));
yok('hızlanarak biten koşu', akis([[600, 2.7, 172, 160], [600, 2.9, 174, 170], [600, 3.1, 176, 178], [600, 3.4, 180, 186], [60, 4.6, 192, 195]]));
yok('yürüyüş molalı yavaş koşu', akis([[600, 2.4, 168, 155], WALK, [500, 2.4, 168, 157], WALK, [400, 2.4, 168, 156], WALK, [500, 2.4, 168, 158], [60, 4, 182, 180]]));
yok('iki farklı hızlanma', akis([[900, 2.6, 172, 165], [150, 3.7, 184, 186], [800, 2.6, 172, 166], [60, 4.4, 190, 186], [600, 2.6, 172, 166]]));
{ const L = [[600, 3.1, 178, 178]]; for (let i = 0; i < 5; i++) L.push([120, 2.8, 176, 188], [120, 3.7, 184, 174]); yok('inişli çıkışlı yolda sabit efor (hız iner, nabız çıkar)', akis(L)); }

// 4) özet, model ve metinler
const runs = [], perf = {}; for (let k = 0; k < 40; k++) { const v = 2.4 + (k % 6) * 0.15, r = { id: 'h' + k, t: NOW - (k + 2) * 3 * DAY, dist: v * 2700, time: 2700, v, name: 'Run', sport: 'Run' }; runs.push(r); perf[r.id] = { hr: 70 + 38 * v, mx: 195, be: {} }; }
const s = akis(seri(8, F, JOG, [[35, 5.4, 204, 195]])), r = { id: 'x', t: NOW - 36e5, dist: s.distance.at(-1), time: s.time.at(-1), name: 'Run', sport: 'Run' }; r.v = r.dist / r.time;
const S = { rest: 50, max: 200, lthr: 188 }, base = C.analyze({ runs: [...runs], perf, lt: {}, dec: {} }, S, NOW);
runs.push(r); perf.x = { hr: 190, mx: 198, be: { Fastest5k: 5000 / r.v } }; // bilerek modelden uzak ortalama nabız
const q = DATA.decOf(RM, s, r, base.reg.b, CAP), A = C.analyze({ runs, perf, lt: { x: 199 }, dec: { x: q } }, S, NOW), A0 = C.analyze({ runs, perf, lt: {}, dec: {} }, S, NOW);
chk('kalıcı özet: tür, tekrar sayısı; kayma ve olay yok', q.k === 'int' && q.iv.n === 8 && q.p === null && q.dv === 0 && !q.e.some(e => e.k === 'srg' || e.k === 'hr'), JSON.stringify({ k: q.k, iv: q.iv, e: q.e }));
chk('interval modeli değiştirmez', Math.abs(A.reg.a - base.reg.a) < 1e-9 && Math.abs(A.reg.b - base.reg.b) < 1e-9 && Math.abs(A0.reg.a - base.reg.a) > 0.05, A.reg.a + ' ' + base.reg.a);
chk('interval yarış eforu ve eşik penceresi sayılmaz, yükü sayılır', !A.race.some(e => e.id === 'x') && !A.frielRun && A.loadOf(r) > 0);
chk('eski interval kaydı yeniden okunur, düz koşununki okunmaz', !DATA.decCur({ ...q, algo: 5 }) && DATA.decCur({ ...q, algo: 5, k: null, hs: q.hs.map(() => 160) }) && DATA.decCur(q));
const rep = C.runReport(r, s, A), adv = [{ d: C.dayStart(r.t), kind: 'int', type: 'VO2max interval', text: '6 km: 10 dk rahat ısınma, 2 × 3 dk VO2max temposu (4:39/km), aralarda 2 dk çok yavaş koşu, sonra 8 dk soğuma.' }], V = C.runReview(r, s, rep, A, { adv }), say = rep.items.map(i => i.t).join(' ');
chk('rapor tekrar sayısını söyler', /8 tekrar koştun, her biri ortalama 1 dakika 45 saniye/.test(say) && /depar/.test(say), rep.items[0].t);
chk('kart: yürümedin, beklenen nabız modelden', /hiç yürümedin, 6:\d\d\/km ile yavaş koştun/.test(V.iv.say.how) && Math.abs(V.iv.say.exp - (A.reg.a + A.reg.b * q.iv.vr)) < 1, V.iv.say.how + ' ' + V.iv.say.exp);
chk('plan ile karşılaştırma', V.plan.ok === false && /^o gün 2 kez 3 dakika sert koş demiştim; sen 8 kez 1 dakika 45 saniye koştun\./.test(V.plan.say) && !V.plan.more, JSON.stringify(V.plan));
{ const kart = '7,5 km. Önce 10 dakika rahat ısın. Sonra 4:39/km ile 5 kez 3 dakika koş, aralarda 2 dakika çok yavaşla. 8 dakika soğumayla bitir.', P = C.runReview(r, s, rep, A, { adv: [{ ...adv[0], text: kart }] }).plan; // Bugün kartının cümlesi; süre plana yakın
  chk('kart metnindeki tekrarlar okunur', P.ok && /Planda 4:39\/km ile 5 kez 3 dakika vardı; sen 8 kez .* plana yakın/.test(P.more), JSON.stringify(P)); }
const say2 = C.ivSay(A, { ...q.iv, lo1: 160, lo2: 172, rd1: 150, rd2: 150, p1: 250, p2: 268 });
chk('yorulan antrenman: nabız inmiyor, tempo düşüyor, öneri var', /160 civarına.*172 civarında/.test(say2.lows) && /18 saniye yavaştı/.test(say2.fade) && /ilk tekrarı biraz daha sakin aç/.test(say2.tip), JSON.stringify(say2));
chk('not interval koşusunu anlatır', C.note(A, A, { mem: { adv: [] } }).topics.some(t => t.k === 'Son koşu' && /8 tekrar yaptın/.test(t.obs)));
console.log(V.iv.say.low); console.log(V.iv.say.lows, V.iv.say.fade);
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('interval tamam');

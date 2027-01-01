// Kolay koşunun uzunluğu: evden çıkmaya değen alt sınır koşucunun kendi koşularından gelir, atlanan koşudan sonra biraz uzar, korumalar durur
process.env.TZ = 'Europe/Istanbul'; global.localStorage = { getItem: () => null, setItem() {} };
global.RM = require('../app/model.js'); const C = require('../app/coach.js'), DAY = 864e5, r1 = x => Math.round(x * 10) / 10;
let bad = 0; const chk = (ad, ok, x) => { console.log((ok ? '✓ ' : '✗ ') + ad + (ok ? '' : '  ' + JSON.stringify(x))); if (!ok) bad++; };
const PZT = Date.parse('2026-11-30T00:00:00+03:00'); // pazartesi
// hafta: [gün, km, eşiğin payı]; n: geçmiş hafta
function kur(hafta, o = {}) {
  const runs = [], perf = {}; for (let w = o.hw ?? 16; w > 0; w--) for (const [d, km, f] of hafta) { const t = PZT - w * 7 * DAY + d * DAY + 18 * 36e5, id = 'r' + runs.length, v = 1.2 + 1.9 * f; runs.push({ id, t, dist: km * 1000, time: km * 1000 / v, v, sport: 'Run', name: 'x' }); perf[id] = { hr: 172 * f, mx: 172 * f + 10, be: {} }; }
  for (const [d, km, f] of o.bu || []) { const id = 'b' + d, v = 1.2 + 1.9 * f; runs.push({ id, t: PZT + d * DAY + 18 * 36e5, dist: km * 1000, time: km * 1000 / v, v, sport: 'Run', name: 'x' }); perf[id] = { hr: 172 * f, mx: 172 * f + 10, be: {} }; }
  runs.sort((a, b) => b.t - a.t); const S = { rest: 55, lthr: 172, max: 192, wkN: o.n || 3, ...(o.eski ? {} : { ekip: 1 }), journal: o.j || {} };
  return (g, adv = [], rec = null) => { const A = C.analyze({ runs, perf, lt: {}, dec: {} }, S, PZT + g * DAY + 12 * 36e5); A.adv = adv.map(([d, kind]) => ({ d: C.dayStart(PZT + d * DAY + 12 * 36e5), at: PZT + d * DAY + 10 * 36e5, kind, type: 'x', text: 'x' })); if (rec) A.rec = rec; return A; };
}
const kolay = P => P.ses.find(s => s.k === 'easy' && !s.done), ses = P => P.ses.map(s => s.k + s.km + (s.done ? '✓' : '')).join(' ');
const YEDI = [[1, 7.5, .93], [6, 10.7, .87]], BES = [[1, 4.5, .93], [6, 7, .87]];
for (const eski of [0, 1]) { const e = eski ? ' (eski düzen)' : '';
  { const P = C.weekPlan(kur(YEDI, { eski })(0)); chk('hep 7,5 ve üstü koşana 3 km yazılmaz' + e, kolay(P) && kolay(P).km >= 7, ses(P)); chk('uzun en çok %10 kısalır' + e, P.ses.find(s => s.k === 'long').km >= 9.6, ses(P)); }
  { const P = C.weekPlan(kur(BES, { eski })(0)); chk('kısa koşana 7,5 yazılmaz' + e, kolay(P).km >= 4 && kolay(P).km <= 5.5, ses(P)); }
  { const k = kur(YEDI, { eski, bu: [[1, 7.5, .93]] }), a = kolay(C.weekPlan(k(4))).km, A1 = k(4, [[3, 'easy']]), P1 = C.weekPlan(A1), b = kolay(P1).km, w = C.coach(A1); // salı koşuldu, perşembe atlandı, bugün cuma
    chk('dün atlandıysa uzar' + e, C.calendar(A1, P1).days[0].k === 'easy' && b > a && b <= r1(a * 1.1), [a, b, ses(P1)]);
    chk('kart sebebini ve yeni uzunluğu söyler' + e, w.kind === 'easy' && /dinlen/.test(w.why) && w.text.includes(String(b).replace('.', ',') + ' km'), [w.text, w.why]);
    const c = kolay(C.weekPlan(k(4, [[3, 'long']]))).km; chk('kaçan uzun koşu kolaya eklenmez' + e, c === a, [a, c]);
    const i = kolay(C.weekPlan(k(4, [[2, 'easy'], [3, 'easy']]))).km; chk('iki gün: en çok %20, uzunu geçmez' + e, i >= b && i <= Math.min(r1(a * 1.2), 10.7), i);
    const t = kolay(C.weekPlan(k(5, [[4, 'easy']]))); chk('yarın uzun koşu varsa uzamaz' + e, !t.uzadi, t); chk('ileri günde uzamaz' + e, !/fazla dinlen/.test(C.forecast(A1, A1.now + DAY).why)); }
  const day = 'day' + C.lday(PZT + 4 * DAY + 12 * 36e5);
  for (const [ad, j] of [['ağrı', { pain: '1' }], ['soğuk algınlığı', { ill: 'up' }]]) { const s = kolay(C.weekPlan(kur(YEDI, { eski, bu: [[1, 7.5, .93]], j: { [day]: j } })(4, [[3, 'easy']]))); chk(ad + ' varken uzun kolay koşu yok' + e, !s || s.km <= 7.5 && !s.uzadi, s); }
  { const s = kolay(C.weekPlan(kur(YEDI, { eski, bu: [[1, 7.5, .93]], j: { [day]: { state: 'tired' } } })(4, [[3, 'easy']]))); chk('yorgunken uzamaz' + e, !s.uzadi, s); }
  { const A = kur(YEDI, { eski })(11), s = kolay(C.weekPlan(A)); chk('12 gün aradan sonra alışığın 0,7 katı' + e, s.km >= 5 && s.km <= 5.5, ses(C.weekPlan(A))); }
}
// rastgele koşucular: hiçbir koşu L30'un %110'unu geçmez, plan kendi yük uyarısını çaldırmaz, alışığı olan koşucuya alışığının beşte dördünden kısa kolay koşu yazılmaz
{ let sd = 11, asim = 0, kisa = 0, n = 0, yuk = 0, tam = 0; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 120; i++) { const b = 3 + R() * 9, g = [0, 2, 4, 6].slice(0, 2 + Math.floor(R() * 3)), h = g.map((d, j) => [d, b * (j === g.length - 1 ? 1.5 : 0.85 + R() * 0.3), j ? 0.87 : 0.93]), k = kur(h, { n: 2 + Math.floor(R() * 4), eski: R() < 0.3 }), d = Math.floor(R() * 7), A = k(0, [[-1, 'easy']]), P = C.weekPlan(A); n++;
    if (P.ses.some(s => !s.done && s.km > P.L30 * 1.1 + 0.06)) asim++; if (!P.deload && P.ses.some(s => !s.done && !s.opt && s.k === 'easy' && !s.was && s.km < 0.8 * Math.min(...h.map(x => x[1])) - 0.06)) { kisa++; if (kisa < 4) console.log('  ', ses(P), h.map(x => r1(x[1])), A.wkN); }
    if (P.ses.some(s => s.k === 'easy' && s.km > 3.05)) { tam++; if (P.ses.reduce((a, s) => a + s.km, 0) > P.odaK + 0.15) { yuk++; if (yuk < 6) console.log('  yük', ses(P), P.odaK, P.L30, P.lim.why); } } }
  chk('L30 sınırı', !asim, asim); chk('evden çıkmaya değmeyen koşu yok', !kisa, kisa + '/' + n); chk('yük sınırı (' + tam + ' koşucu)', tam > 40 && !yuk, yuk); }
console.log(bad ? bad + ' hata' : 'kolay koşu: hepsi geçti'); process.exit(bad ? 1 : 0);

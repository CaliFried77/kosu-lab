// Sentetik HRV testi: gece HRV'si, sert koşudan sonraki düşüşü ve koşu nabzına etkisi BİLİNEN koşucular üretilir;
// coach.wellness (hrvState) normal aralığı, haftalık düşüşü ve kişisel etkileri geri buluyor mu? Antrenör düşük haftada sert antrenman önermiyor mu?
// Etkisi olmayan koşucularda yalancı "anlamlı" sonuç az mı?   Çalıştır: node test/hrv.js   (kaynak: KOSU_SRC ya da ../app)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js'), RM = global.RM;
const DAY = 864e5;
let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, gauss = s => { let u = 0; for (let i = 0; i < 12; i++) u += rnd(); return (u - 6) * s; };
const ymd = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const NOW = new Date(2026, 11, 10, 12, 0).getTime();

// fx: h1: sert koşudan sonraki gece HRV değişimi (ln birimi / 100 TRIMP); hr: HRV'nin ln farkı başına koşu nabzı (atım; negatif = düşük HRV → yüksek nabız)
// last7: son 7 gecenin ln kayması; sl: uyku 1 saat → ln HRV
function athlete(s, fx, days = 200) {
  seed = s; const L = 172, M = 192, rest = 50, V = 45, vT = RM.vAtVO2(0.88 * V), vE = RM.vAtVO2(0.68 * V), hrAt = v => 0.80 * L + (v - vE) / (vT - vE) * 0.20 * L;
  const runs = [], perf = {}, out = [], ran = new Map();
  const day0 = new Date(NOW); day0.setHours(0, 0, 0, 0);
  for (let d = days; d > 1; d -= 2 + Math.floor(rnd() * 4)) { const v = rnd() < 0.4 ? vT * (0.97 + rnd() * 0.03) : vE * (0.95 + rnd() * 0.1), dist = 6000 + rnd() * 9000; ran.set(d, { v, dist }); }
  const lh = new Map();
  for (let d = days; d >= 0; d--) {
    const t = day0.getTime() - d * DAY + 8 * 36e5, z = 7 + gauss(0.7);
    let h = Math.log(60) + gauss(0.07) + (fx.sl || 0) * (z - 7) + (d < 7 ? fx.last7 || 0 : 0);
    if (ran.has(d + 1)) { const p = ran.get(d + 1), tr = RM.trimp(p.dist / p.v / 60, hrAt(p.v), rest, M, true); h += fx.h1 * tr / 100; }
    lh.set(d, h); out.push({ d: ymd(t), rhr: Math.round(rest + gauss(1.5)), sl: Math.round(z * 100) / 100, hrv: Math.round(Math.exp(h)) });
  }
  let id = 1;
  for (const [d, { v, dist }] of ran) {
    const t = day0.getTime() - d * DAY + 21.5 * 36e5, time = Math.round(dist / v), hr = hrAt(v) + fx.hr * (lh.get(d) - Math.log(60)) + gauss(2);
    const r = { id: String(id++), t, dist, time, v, name: 'Run', sport: 'Run', wx: null }; runs.push(r); perf[r.id] = { hr, mx: Math.min(M, hr + 6), be: {}, v: 2 };
  }
  runs.sort((a, b) => a.t - b.t);
  return { D: { runs, perf, lt: {} }, H: { days: out }, rest };
}
const fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
const HARD = ['thr', 'int', 'spd', 'long'];
// 1) etkili koşucu, normal hafta
{
  const { D, H, rest } = athlete(11, { h1: -0.12, hr: -25, sl: 0.04 });
  const A = C.analyze(D, { rest, max: 192 }, NOW), W = C.wellness(H, A, NOW), h = W.hrv;
  console.log({ base: +h.base.toFixed(1), lo: +h.lo.toFixed(1), hi: +h.hi.toFixed(1), r7: +h.r7.toFixed(1), st7: h.st7, cv7: +h.cv7.toFixed(2), resp: W.hrvResp && { n: W.hrvResp.n, rt: W.hrvResp.rt, hard1: +W.hrvResp.hard.j[1].m.toFixed(1) }, perf: W.perf.hrv && [+W.perf.hrv.b.toFixed(2), W.perf.hrv.sig], sleep: W.hrvSleep && [+W.hrvSleep.b.toFixed(1), W.hrvSleep.sig] });
  chk('normal ≈ 60 ms (sert koşu düşüşleri ortalamayı biraz indirir)', h.base > 54 && h.base < 61, h.base);
  chk('bant normal ± 0,5 SD', Math.abs(Math.log(h.hi) - Math.log(h.base) - 0.5 * h.sd) < 1e-9 && h.lo < h.base && h.hi > h.base);
  chk('normal haftada bayrak yok', !W.flags.some(f => /HRV/.test(f)) && !h.low7, W.flags.join('; '));
  chk('haftalık tablo 12 hafta, aylık tablo var', h.weeks.length === 12 && h.months.length >= 6, h.weeks.length + '/' + h.months.length);
  const wk = h.weeks[1], lnm = Math.exp(H.days.filter(x => { const k = C.lday(new Date(x.d + 'T08:00:00+03:00').getTime()); return k >= wk.k0 && k < wk.k0 + 7; }).reduce((s, x, _, a) => s + Math.log(x.hrv) / a.length, 0));
  chk('haftalık ortalama geometrik', Math.abs(wk.avg - lnm) < 1e-6, wk.avg + ' / ' + lnm);
  const R = W.hrvResp; chk('sert koşudan sonra HRV düşüşü bulunuyor', R && R.hard.j[1].m < -5 && R.hard.j[1].m + R.hard.j[1].ci < 0 && R.rt >= 2, R && R.hard.j[1].m);
  chk('hafif koşudan sonraki düşüş sertten küçük', R && R.easy.j[1].m > R.hard.j[1].m);
  chk('HRV → koşu nabzı etkisi anlamlı ve doğru yönde', W.perf.hrv && W.perf.hrv.sig && W.perf.hrv.b < 0, W.perf.hrv && W.perf.hrv.b);
  chk('uyku → HRV ilişkisi pozitif', W.hrvSleep && W.hrvSleep.b > 0 && W.hrvSleep.sig, W.hrvSleep && W.hrvSleep.b);
  A.rec = W; const tp = C.topics(A, null, null, {}).map(x => x.k); chk('antrenör konularında HRV ve sert koşu var', tp.includes('HRV ve sert koşu'), tp.join(','));
}
// 2) son hafta HRV %20 düşük: bayrak, sert antrenman yok, not konusu
{
  const { D, H, rest } = athlete(12, { h1: -0.05, hr: 0, last7: Math.log(0.8) });
  const A = C.analyze(D, { rest, max: 192 }, NOW), W = C.wellness(H, A, NOW), h = W.hrv; A.rec = W;
  chk('düşük hafta: st7 = −1', h.st7 === -1 && h.low7, h.st7 + ' r7 ' + h.r7 + ' lo ' + h.lo);
  chk('düşük hafta: bayrak', W.flags.some(f => /HRV/.test(f)), W.flags.join('; ')); 
  const LM = C.limits(A); chk('düşük hafta: limits sert antrenmana izin vermiyor', !LM.hard && LM.why.some(x => /HRV|toparlanma/.test(x)), LM.why.join('; ') + ' / ' + W.flags.join('; '));
  { const W1 = { ...W, flags: W.flags.filter(f => /HRV/.test(f)), level: 1 }; A.rec = W1; const L1 = C.limits(A); chk('yalnız HRV bayrağıyla da sert yok', !L1.hard && L1.why.some(x => /HRV/.test(x)), L1.why.join('; ')); const w1 = C.coach(A); chk('yalnız HRV: antrenör gerekçesi HRV', !HARD.includes(w1.kind), w1.kind); A.rec = W; }
  const w = C.coach(A); chk('düşük hafta: antrenör sert antrenman önermiyor', !HARD.includes(w.kind), w.kind + ' ' + w.type);
  const wp = C.weekPlan(A); chk('düşük hafta: haftalık planda kalite yok', !wp.ses.some(s => !s.done && ['thr', 'int', 'spd'].includes(s.k)), wp.ses.map(s => s.k).join(','));
  const tp = C.topics(A, null, null, {}); chk('düşük hafta: HRV konusu uyarı', tp.some(x => x.k === 'HRV' && x.tone === 'warn'), tp.map(x => x.k).join(','));
}
// 3) son hafta yüksek: bayrak yok, iyi konu
{
  const { D, H, rest } = athlete(13, { h1: 0, hr: 0, last7: Math.log(1.2) });
  const A = C.analyze(D, { rest, max: 192 }, NOW), W = C.wellness(H, A, NOW); A.rec = W;
  chk('yüksek hafta: st7 = 1, bayrak yok', W.hrv.st7 === 1 && !W.flags.some(f => /HRV/.test(f)), W.hrv.st7);
  chk('yüksek hafta: limits serbest', C.limits(A).hard, C.limits(A).why.join('; '));
}
// 4) az veri: 10 gece → normal yok, bayrak yok; son 7 günde 2 gece → haftalık ortalama yok
{
  const { D, H, rest } = athlete(14, { h1: 0, hr: 0 });
  const few = { days: H.days.map((x, i, a) => i >= a.length - 10 ? x : { ...x, hrv: undefined }) };
  const A = C.analyze(D, { rest, max: 192 }, NOW), W = C.wellness(few, A, NOW);
  chk('10 gece: normal aralık yok', W.hrv && W.hrv.base == null && !W.flags.some(f => /HRV/.test(f)), W.hrv && W.hrv.base);
  const gap = { days: H.days.map((x, i, a) => i >= a.length - 7 && i < a.length - 2 ? { ...x, hrv: undefined } : x) };
  const W2 = C.wellness(gap, A, NOW); chk('son 7 günde 2 gece: haftalık ortalama yok', W2.hrv.r7 == null && W2.hrv.st7 == null, W2.hrv.n7);
  const none = { days: H.days.map(x => ({ ...x, hrv: undefined })) }, W3 = C.wellness(none, A, NOW);
  chk('HRV hiç yoksa hrv alanı yok', !W3.hrv && !W3.hrvResp);
}
// 5) tek gece düşük (Kiviniemi): haftalık normal, bu sabah −1 SD altı → tek bayrak, plan değişmez
{
  const { D, H, rest } = athlete(15, { h1: 0, hr: 0 });
  const A0 = C.analyze(D, { rest, max: 192 }, NOW), W0 = C.wellness(H, A0, NOW), low = Math.round(W0.hrv.base * Math.exp(-2.2 * W0.hrv.sd));
  const d2 = { days: H.days.map((x, i, a) => i === a.length - 1 ? { ...x, hrv: low } : x) }, A = C.analyze(D, { rest, max: 192 }, NOW), W = C.wellness(d2, A, NOW); A.rec = W;
  chk('tek gece düşük: bu sabah bayrağı', W.hrv.z <= -1 && W.flags.some(f => /bu sabahki HRV/.test(f)), W.hrv.z);
  chk('tek gece düşük: haftalık bant içinde, limits serbest', !W.hrv.low7 && C.limits(A).hard, W.hrv.st7);
}
// 5b) ani düşüş: son iki gece −1,5 SD → bayrak ve konu; dinlenik nabız da yüksekse dinlenme günü
{
  const { D, H, rest } = athlete(16, { h1: 0, hr: 0 });
  const A0 = C.analyze(D, { rest, max: 192 }, NOW), W0 = C.wellness(H, A0, NOW), low = Math.round(W0.hrv.base * Math.exp(-1.6 * W0.hrv.sd));
  const n = H.days.length, d2 = { days: H.days.map((x, i) => i >= n - 2 ? { ...x, hrv: low } : x) };
  const A = C.analyze(D, { rest, max: 192 }, NOW), W = C.wellness(d2, A, NOW); A.rec = W;
  chk('iki gece düşük: drop', W.hrv.drop === 'two' && W.flags.some(f => /son iki gecedir/.test(f)), W.hrv.drop + ' ' + W.flags.join('; '));
  chk('iki gece düşük: HRV düşüşü konusu', C.topics(A, null, null, {}).some(x => x.k === 'HRV düşüşü'));
  chk('iki gece düşük, nabız normal: dinlenme önerilmez', C.coach(A).kind !== 'rest' || A.L.tsb < -25, C.coach(A).kind);
  const d3 = { days: d2.days.map((x, i) => i >= n - 7 ? { ...x, rhr: rest + 6 } : x) }, A3 = C.analyze(D, { rest, max: 192 }, NOW), W3 = C.wellness(d3, A3, NOW); A3.rec = W3;
  chk('HRV düşük + nabız yüksek: both', W3.hrv.both, JSON.stringify(W3.flags));
  const w3 = C.coach(A3); chk('HRV düşük + nabız yüksek: dinlenme ya da koşu tamam', w3.kind === 'rest' || w3.kind === 'done', w3.kind + ' ' + w3.type);
}
// 5c) son gecelerde yükseliş (Kerem 29 Ara: iyi uykuyla yükselen HRV kötü yorumlandı): rise var, dalgalanma uyarısı yok; dinlenik nabız uzun dönem farkı
{
  const { D, H, rest } = athlete(21, { h1: 0, hr: 0 }), n = H.days.length;
  const A0 = C.analyze(D, { rest, max: 192 }, NOW), W0 = C.wellness(H, A0, NOW), hi = k => Math.round(W0.hrv.base * Math.exp(k * W0.hrv.sd));
  const up = [1.2, 1.8, 1.5], d2 = { days: H.days.map((x, i) => i >= n - 3 ? { ...x, hrv: hi(up[i - n + 3]) } : i >= n - 7 ? { ...x, hrv: hi(-0.3) } : x) };
  const A = C.analyze(D, { rest, max: 192 }, NOW), W = C.wellness(d2, A, NOW); A.rec = W;
  chk('yükseliş: rise', W.hrv.rise && W.hrv.rise.length === 3, JSON.stringify(W.hrv.rise));
  chk('yükseliş: dalgalanma uyarısı yok', !W.hrv.cvUp);
  const tp = C.topics(A, null, null, {}).map(x => x.k);
  chk('yükseliş: dalgalanma konusu yok, HRV iyi konusu var', !tp.includes('HRV dalgalanması') && tp.includes('HRV'), tp.join(', '));
  const d3 = { days: H.days.map((x, i) => i >= n - 28 ? { ...x, rhr: x.rhr - 3 } : x) }, W3 = C.wellness(d3, A, NOW);
  chk('dinlenik nabız: üç ayda düşüş', W3.rhr.lt != null && W3.rhr.lt <= -2, W3.rhr.lt);
}
// 6) etkisiz koşucular: yalancı anlamlılık
{
  let fp = 0, n = 0, rf = 0;
  for (let s = 30; s < 60; s++) {
    const { D, H, rest } = athlete(s, { h1: 0, hr: 0 });
    const A = C.analyze(D, { rest, max: 192 }, NOW), W = C.wellness(H, A, NOW);
    if (W.perf && W.perf.hrv) { n++; if (W.perf.hrv.sig) fp++; }
    if (W.hrvSleep) { n++; if (W.hrvSleep.sig) fp++; }
    if (W.hrvResp && W.hrvResp.rt >= 2) rf++;
    if (W.hrv.st7 === -1) rf++;
  }
  console.log({ yalanci: fp + '/' + n, yalanciToparlanma: rf });
  chk('yalancı anlamlılık ≤ %12', n >= 40 && fp / n <= 0.12, fp + '/' + n);
  chk('etkisiz koşucuda yalancı düşük hafta/toparlanma ≤ 6/30', rf <= 6, rf);
}
if (fails.length) { console.log('KALDI:\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('HRV testi geçti');

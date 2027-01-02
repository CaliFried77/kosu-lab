// Benzer iki söz aynı ekranda iki kez görünmesin (Kerem, 2 Ocak 2027). Saat iki bilgiyi de verdiyse tek söz, birini verdiyse yalnız onun sözü.
// 1) sert koşudan sonra nabız ve HRV: ikisi, yalnız biri, hiçbiri, ters yön, farklı gün sayısı   2) öteki birleşen konular
// 3) uydurma koşucularla Antrenör ve Analiz ekranları taranır: benzer cümle çifti çıkarsa kırmızı   Çalıştır: node test/benzer.js   (kaynak: KOSU_SRC ya da ../app)
process.env.TZ = 'Europe/Istanbul';
const fs = require('fs'), vm = require('vm'), SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js'), RM = global.RM, O = require(SRC + '/ekip/ortak.js'), { benzer, cumle } = require('../app/ekip/ortak.js'), AYAR = require(SRC + '/ekip/ayar.js'), SOZ = require(SRC + '/ekip/soz.js'), DAY = 864e5;
const fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info != null ? ' (' + info + ')' : '')); };
let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, gauss = s => { let u = 0; for (let i = 0; i < 12; i++) u += rnd(); return (u - 6) * s; }, sec = a => a[Math.floor(rnd() * a.length)], gunYaz = t => new Date(t).toLocaleDateString('sv-SE');

// Uydurma koşucu. nz1/nz2, hv1/hv2: sert koşunun ertesi ve ikinci sabahı nabız (atım) ve HRV (ln) farkı; uyN/uyH: bir saat uykunun nabza ve HRV'ye etkisi;
// koU/koN/koH: uykunun, sabah nabzının, HRV'nin koşu nabzına etkisi; n7/h7: son haftanın kayması; R/H/U: saat bu bilgiyi veriyor mu
function kosucu(s, fx, NOW) {
  seed = s; for (let i = 0; i < 5; i++) rnd(); const L = 172, M = 192, rest = 50, vT = RM.vAtVO2(0.88 * 45), vE = RM.vAtVO2(0.68 * 45), hrAt = v => 0.8 * L + (v - vE) / (vT - vE) * 0.2 * L;
  const runs = [], perf = {}, days = [], P = new Map(), d0 = new Date(NOW); d0.setHours(0, 0, 0, 0); const g0 = d0.getTime(), nb = new Map(), hv = new Map(), sl = new Map();
  for (let d = 365; d >= (fx.son || 0); d -= (fx.sik || 2) + Math.floor(rnd() * 3)) P.set(d, { v: rnd() < (fx.sert ?? 0.35) ? vT * (0.97 + rnd() * 0.03) : vE * (0.95 + rnd() * 0.1), dist: (6000 + rnd() * 9000) * (d < 14 ? fx.son14 || 1 : 1) });
  for (let d = 365; d >= 0; d--) {
    let n = rest + gauss(1.3), z = 7 + gauss(0.6) + (d < 8 ? fx.uyku || 0 : 0), h = Math.log(60) + gauss(0.06); n -= (fx.uyN || 0) * (z - 7); h += (fx.uyH || 0) * (z - 7);
    for (const [k, a, b] of [[d + 1, 'nz1', 'hv1'], [d + 2, 'nz2', 'hv2']]) if (P.has(k) && RM.trimp(P.get(k).dist / P.get(k).v / 60, hrAt(P.get(k).v), rest, M, true) > 70) { n += fx[a] || 0; h += fx[b] || 0; }
    if (d < 7) { n += fx.n7 || 0; h += fx.h7 || 0; } if (d < 2) { n += fx.n1 || 0; h += fx.h1 || 0; } nb.set(d, n); hv.set(d, h); sl.set(d, z);
    days.push({ d: gunYaz(g0 - d * DAY + 8 * 36e5), ...(fx.R !== 0 && { rhr: Math.round(n) }), ...(fx.H !== 0 && { hrv: Math.round(Math.exp(h)) }), ...(fx.U !== 0 && { sl: Math.round(z * 100) / 100, ss: 75 }) });
  }
  let id = 1; for (const [d, { v, dist }] of P) {
    const t = g0 - d * DAY + 19 * 36e5, time = Math.round(dist / v), hr = hrAt(v) - (fx.koU || 0) * (sl.get(d) - 7) + (fx.koN || 0) * (nb.get(d) - rest) + (fx.koH || 0) * (hv.get(d) - Math.log(60)) + gauss(2);
    runs.push({ id: String(id), t, dist, time, v, name: 'Run', sport: 'Run', cad: 172, wx: null }); perf[id++] = { hr, mx: Math.min(M, hr + 6), be: dist > 5000 ? { Fastest5k: 5000 / v } : {}, v: 3 };
  }
  return { D: { runs: runs.sort((a, b) => a.t - b.t), perf, lt: {}, dec: {} }, H: { days } };
}
// Analiz kartlarının notları app.js'ten alınır: sayfa kurmadan aynı sözler
const app = fs.readFileSync(SRC + '/app.js', 'utf8'), EKN = app.slice(app.indexOf('const N = (kim, k, d, i) =>'), app.indexOf('function renderCn()')), EKKt = app.match(/^const EKK = .*$/m)[0];
const num = (x, n = 0) => Number(x).toFixed(n).replace('.', ',');
function kartlar(A, now) {
  const ctx = { A, simdiForm: () => A.formAt(now), REC: A.rec, S: { ekip: 1 }, COACH: C, RM, DAY, EKIP: { ortak: O, ayar: AYAR }, num, fmtT: C.fmtT, F: C.fmtPace, BT: null, FE: null, gucZ: null, efSeries: () => [], kgOf: () => 70, HC: { d: null }, kgTrend: () => null, pirSay: () => null, console, Math, Object, Number, recDay: t => { const g = C.lday(now) - C.lday(t); return g ? g === 1 ? 'dün' : g + ' gün önce' : 'bugün'; }, Date: class extends Date { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } } };
  vm.createContext(ctx); vm.runInContext(EKKt + '\n' + EKN + '\n;globalThis.E = EKN; globalThis.K = EKK;', ctx); const o = {};
  for (const k of Object.keys(ctx.E)) { const r = ctx.E[k](); if (r) o[k] = [...r]; }
  for (const u of C.ekip(A).satir.filter(x => x.yon < 0)) { const id = ctx.K[u.kim]?.(u.sinyal); if (o[id]) o[id] = [u.metin, SOZ.istekMi(u.key) ? null : o[id][1]]; } // putCn: uyarı kartın kendi sözünün yerine yazılır, içinde istek varsa plan satırı da düşer
  return o;
}
const kur = (X, t, mem, ekip = 1) => { const A = C.analyze({ ...X.D, runs: X.D.runs.filter(r => r.t < t) }, { rest: 50, max: 192, lthr: 172, wkN: 3, ekip, journal: {} }, t); A.adv = []; A.ekg = []; A.fu = []; A.rec = C.wellness({ days: X.H.days.filter(x => x.d <= gunYaz(t)) }, A, t); return A; };
const notu = (A, X, t, mem = { said: [], judged: [], adv: [], fu: [] }) => C.note(A, kur(X, t - 30 * DAY, mem), { mem, slot: 0, prof: null, prev: null });
const SAYFA = [['chRhr', 'wResp', 'chHrv', 'wHrvResp', 'wHrvT', 'wPerf'], ['chSleep', 'chDebt', 'wReg', 'wLate', 'wDose'], ['chLoad', 'chWeek', 'chMono', 'detr'], ['ready', 'chVdot', 'chEff', 'chEf']];

// 1) sert koşudan sonra: her durumun kendi sözü var ve saat ne verdiyse yalnız onu söylüyor
const T0 = new Date(2026, 11, 10, 9, 10).getTime();
if (C.sertIki) {
  const g = (m, rt, yon) => ({ missing: false, rt, hard: { n: 20, j: [null, { n: 20, m: yon * m, ci: 1 }] } }), S = (a, b, prefs = { ekip: 1 }, now = T0) => (C.sertIki({ now, prefs, rec: { resp: a, hrvResp: b } }) || {}).obs, nz = (m, rt) => g(m, rt, 1), hv = (m, rt) => g(m, rt, -1);
  for (let gun = 0; gun < 6; gun++) for (const [ad, a, b, var_, yok] of [
    ['ikisi, aynı gün sayısı', nz(3.4, 3), hv(12, 3), [/3,4/, /12/, /iki/i, /nab/, /HRV/], [/\bbir günde/]], ['nabız geç', nz(3.4, 3), hv(12, 2), [/3,4/, /12/, /iki g/, /bir günde/], []], ['HRV geç', nz(3.4, 2), hv(12, 3), [/3,4/, /12/, /iki g/, /bir günde/], []],
    ['ikisi de uzun', nz(3.4, 4), hv(12, 4), [/en az 4|en az dört|4 gün/, /HRV/, /nab/], []], ['yalnız nabız oynuyor', nz(3.4, 3), hv(0.4, 1), [/HRV/, /nab/], [/yüzde 0/]], ['yalnız HRV oynuyor', nz(0.4, 1), hv(12, 3), [/HRV/, /nab/], [/0,4/]], ['ikisi de oynamıyor', nz(0.4, 1), hv(0.4, 1), [/HRV/, /nab/], [/0,4|yüzde 0/]]]) {
    const t = S(a, b, { ekip: 1 }, T0 + gun * DAY), e = S(a, b, {}, T0 + gun * DAY);
    chk('sert ' + ad, t && var_.every(r => r.test(t)) && !yok.some(r => r.test(t)), t); chk('sert eski düzen ' + ad, e && /nab/.test(e) && /HRV/.test(e), e);
  }
  chk('yalnız nabız verisi: birleşik söz yok', S(nz(3, 3), null) === undefined); chk('yalnız HRV verisi: birleşik söz yok', S(null, hv(10, 3)) === undefined); chk('eksik sabahlar: birleşik söz yok', S(nz(3, 3), { ...hv(10, 3), missing: true }) === undefined); chk('hiç veri yok', S(null, null) === undefined);
}
// aynı koşucu, dört saat: not ve kartlar
for (const ekip of [1, 0]) for (const [ad, sa] of [['ikisi', {}], ['yalnız nabız', { H: 0 }], ['yalnız HRV', { R: 0 }], ['hiçbiri', { R: 0, H: 0, U: 0 }]]) {
  const X = kosucu(11, { nz1: 4, nz2: 2, hv1: -0.15, hv2: -0.07, ...sa }, T0), A = kur(X, T0, null, ekip), n = notu(A, X, T0), t = n.paras.join(' '), k = ekip ? kartlar(A, T0) : {}, ks = C.topics(A, null, null, {}).map(x => x.k), N1 = ks.includes('Toparlanma süresi'), H1 = ks.includes('HRV ve sert koşu');
  chk(ad + ': konular saatin verdiği kadar', N1 === (sa.R !== 0) && H1 === (sa.H !== 0), ks.join());
  const sertSoz = cumle(t).filter(c => /sert koşu/i.test(c) && /nab|HRV/.test(c)); chk(ad + ': notta sert koşunun etkisi bir kez', n.said.includes('Toparlanma süresi') === n.said.includes('HRV ve sert koşu') || !(N1 && H1), n.said.join() + ' ' + sertSoz.join(' / '));
  if (ekip) { chk(ad + ': nabız kartı', !!(k.wResp && k.wResp[0]) === N1, k.wResp); chk(ad + ': HRV kartı yalnız tekse kendi sözünü söyler', !!(k.wHrvResp && k.wHrvResp[0]) === (H1 && !N1), k.wHrvResp); if (N1 && !H1) chk('HRV yokken HRV denmez', !/HRV/.test(k.wResp[0]), k.wResp[0]); if (N1 && H1) chk('kart ikisini de söyler', /HRV/.test(k.wResp[0]) && /nab/.test(k.wResp[0]), k.wResp[0]); }
}
// notta iki konu da aynı gün konuşulabilecek durumdaysa (Kerem'in ekranındaki çift) tek söz çıkar, iki ayrı söz çıkmaz
{
  let tek = 0; for (let s = 1; s < 25; s++) { const X = kosucu(s, { nz1: 4, nz2: 2, hv1: -0.15, hv2: -0.07, sert: 0.5 }, T0), A = kur(X, T0), B = A.rec.resp, D = A.rec.hrvResp; const n = notu(A, X, T0), L = (n.kutu || []).filter(b => b.kim === 'gece').flatMap(b => b.t), iz = L.filter(t => /sert (koşu|gün)|Kalbin sert/i.test(t)); if (B && D && iz.length) { tek++; chk('notta tek söz, koşucu ' + s, iz.length === 1 && /nab/.test(iz[0]) && /HRV/.test(iz[0]), iz.join(' / ')); } }
  chk('notta sert koşu sözü hiç denenmedi', tek >= 3, tek);
}
// 2) ters yöndeki haftalık nabız ve HRV birleşmez, aynı yöndeki birleşir
if (C.haftaIki) {
  const H = (trend, st7, x) => C.haftaIki({ rec: { rhr: { trend, d7: 3 * trend, up: false }, hrv: { base: 60, r7: 60 + 8 * st7, lo: 57, hi: 63, st7, z: st7, ...x } } });
  chk('ikisi de kötü', H(1, -1)?.k === 'hafta.iki.kotu'); chk('ikisi de iyi', H(-1, 1)?.k === 'hafta.iki.iyi'); chk('nabız yüksek, HRV yüksek: ayrı', H(1, 1) === null); chk('nabız düşük, HRV düşük: ayrı', H(-1, -1) === null); chk('ani düşüşte ayrı', H(-1, 1, { drop: 'one' }) === null);
}
// 3) tarama
// sözcükleri ortak ama söylediği ayrı olan çiftler
const AYRI = [/^Haftanın .* ~ .*hafta (üst üste|boyunca)/, /^Dinlenik nabzın( bugün)? .*atım.* ~ .*(tempoda|koşu nabzın|saati|saat az)/ /* bu sabah ~ uykunun ya da sabahın koşuya kalıcı etkisi */, /^Dinlenik nabz.* ~ .*(ertesi sabah|o sabah|sert koşu|böyle sabah)/i /* bu sabah ~ sert koşuların kalıcı izi */, /bu hafta.* ~ .*koştuğun haftada/i /* bu hafta ~ en çok ve en az koşulan hafta */, /en uzunu.* ~ .*koştun/, /gün önce.* ~ .*mesafesini/];
let ekran = 0; const cift = new Map();
const tara = (ad, L) => { ekran++; L = L.filter(x => x && x[1]); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) for (const a of cumle(L[i][1])) for (const b of cumle(L[j][1])) if (benzer(a, b, 0.65) && !AYRI.some(r => r.test(a) && r.test(b) || r.test(a + ' ~ ' + b) || r.test(b + ' ~ ' + a))) { const q = ad + ': ' + L[i][0] + ' ~ ' + L[j][0]; cift.set(q, [(cift.get(q) || [0])[0] + 1, a, b]); } };
for (let n = 0; n < (+process.argv[2] || 36); n++) {
  seed = 7 + n * 101; for (let i = 0; i < 9; i++) rnd();
  const fx = { nz1: sec([0, 3, 4]), nz2: sec([0, 0, 2]), hv1: sec([0, -0.08, -0.15]), hv2: sec([0, 0, -0.08]), uyN: sec([0, 1.5]), uyH: sec([0, 0.06]), koU: sec([0, 3]), koN: sec([0, 1.5]), koH: sec([0, -25]), uyku: sec([0, 0, -1.5, 1]), n7: sec([0, 0, 4, -3]), h7: sec([0, 0, -0.15, 0.12]), n1: sec([0, 0, 6]), h1: sec([0, 0, -0.3]), sert: sec([0.1, 0.35, 0.7]), sik: sec([2, 3, 5]), son: sec([0, 1, 3, 12]), son14: sec([1, 1, 2.2]), R: sec([1, 1, 1, 0]), H: sec([1, 1, 1, 0]), U: sec([1, 1, 1, 0]) };
  const t1 = T0 + sec([0, 4, 11]) * 36e5, X = kosucu(n + 3, fx, t1 + 2 * DAY), mem = { said: [], judged: [], adv: [], fu: [] };
  for (let g = 0; g < 4; g++) {
    const t = t1 + g * DAY, A = kur(X, t, mem), nt = notu(A, X, t, mem), K = C.ekip(A), w = C.coach(A), acik = K.satir.filter(r => r.acik).map(r => ['uyarı ' + r.kim, r.metin]), E = kartlar(A, t);
    mem.said.push(...nt.said.map(k => ({ k, t, v: nt.vals && nt.vals[k] }))); if (nt.gor) mem.gor = nt.gor;
    const neden = O.tekrarsiz ? O.tekrarsiz((w.why || '').trim(), [K.metin, ...acik.map(x => x[1])]) : w.why, NK = { Yük: 'Yük artışı', Gelişim: 'Kolay tempo' }, dedi = nt.said.map(k => NK[k] || k);
    tara('Antrenör', [['karar', K.metin], ['neden', neden], ...acik, ...(nt.kutu || []).map(b => ['not ' + b.kim, b.t.join(' ')]), ...C.insights(A, null).filter(i => !(i.ks || [i.k]).some(k => dedi.includes(k))).map(i => ['gözlem ' + i.k, i.t])]);
    for (const L of SAYFA) tara('Analiz', L.flatMap(k => (E[k] || []).map(x => [k, x])));
  }
}
for (const [q, [n, a, b]] of cift) fails.push('benzer cümle, ' + q + ' ' + n + ' kez\n      ' + a + '\n      ' + b);
chk('söz hatası yok', !(O.hatalar || []).length, JSON.stringify(O.hatalar));
if (fails.length) { console.log(fails.map(f => '  ✗ ' + f).join('\n')); console.log(fails.length + ' sorun'); process.exit(1); }
console.log('tamam: ' + ekran + ' ekranda benzer cümle yok');

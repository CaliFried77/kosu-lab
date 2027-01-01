// Koşucu profili ve antrenör notu testi: antrenman karışımı bilinen iki sentetik koşucu (çoğunlukla kolay / çoğunlukla tempo).
// Lif eğilimi ve sınıf doğru yöne çıkmalı; not metni 30 günlük her durumda bozuk ifade içermemeli.
// Çalıştır: node test/profile.js   (kaynak: KOSU_SRC ya da ../app)
const KY = require('./kayma-kaydi.cjs');
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js'), RM = global.RM;
const DAY = 864e5, NOW = Date.UTC(2026, 11, 10, 19);
let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function runner(hardShare, s, every = 2) {
  seed = s; const V = 45, L = 172, vE = RM.vAtVO2(0.68 * V), vT = RM.vAtVO2(0.88 * V), runs = [], perf = {}, dec = {};
  const hrAt = v => 0.8 * L + (v - vE) / (vT - vE) * 0.2 * L;
  let id = 1;
  for (let d = 200; d > 0; d -= every + (rnd() < 0.3 ? 1 : 0)) {
    const hard = rnd() < hardShare, long = !hard && rnd() < 0.25, dist = long ? 15000 : hard ? 8000 : 7000, v = hard ? vT * (0.97 + rnd() * 0.04) : vE * (0.96 + rnd() * 0.06);
    const r = { id: String(id++), t: NOW - d * DAY, dist, time: Math.round(dist / v), v, cad: 160 + rnd() * 12, wx: null };
    runs.push(r); perf[r.id] = { hr: hrAt(v) + (rnd() - 0.5) * 3, mx: 190, be: { Fastest5k: Math.round(RM.danielsTime(V, 5000) * (hard ? 1.02 : 1.2)) } };
    if (r.time >= 2400) dec[r.id] = { ky: KY(hard ? 0.06 : 0.02) };
  }
  return { D: { runs, perf, lt: {}, dec } };
}
const fails = [], out = {};
for (const [name, share, expect] of [['kolay', 0.08, 'low'], ['tempo', 0.75, 'high']]) {
  const { D } = runner(share, name === 'kolay' ? 3 : 7), A = C.analyze(D, { rest: 55 }, NOW), P = C.profile(A);
  out[name] = { ft: P.ft && +P.ft.toFixed(2), sınıf: P.cls.name, kayma: P.drift && P.drift.med, kadans: Math.round(P.cad) };
  if (expect === 'low' && !(P.ft <= 0.35 && P.cls.k === 'dizel')) fails.push(name + ': lif eğilimi düşük ve sınıf Dizel olmalı');
  if (expect === 'high' && !(P.ft >= 0.6 && ['esik', 'hiz'].includes(P.cls.k))) fails.push(name + ': lif eğilimi yüksek ve sınıf Eşik/5K Avcısı olmalı');
  if (!P.drift || !(P.drift.n >= 2)) fails.push(name + ': nabız kayması hesaplanmadı');
  let mem = {};
  for (let off = 0; off <= 30; off++) {
    const now = NOW + off * DAY, A1 = C.analyze(D, { rest: 55 }, now), A0 = C.analyze(D, { rest: 55 }, now - 30 * DAY);
    const n = C.note(A1, A0, { mem, prof: C.profile(A1), prev: C.profile(A0) }), txt = n.paras.join(' ');
    if (/undefined|NaN|null|\[object/.test(txt) || n.paras.length < 1 || txt.length < 60) fails.push(name + ' +' + off + ' gün: bozuk not: ' + txt.slice(0, 120));
    if (off >= 14 && !/koşmadın/.test(txt)) fails.push(name + ' +' + off + ' gün: uzun ara notta yok');
    if (off >= 7 && /Bugün için önerim: (uzun|eşik|vo2max|5k)/i.test(txt)) fails.push(name + ' +' + off + ' gün: uzun aradan sonra sert antrenman önerildi');
    mem = { said: n.said.map(k => ({ k, t: now - DAY })) };
  }
}
console.log(JSON.stringify(out));
if (fails.length) { console.log('BAŞARISIZ:\n- ' + [...new Set(fails)].slice(0, 12).join('\n- ')); process.exit(1); }
console.log('profil tamam');

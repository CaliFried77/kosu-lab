// Eir testlerinin ortak koşucusu: 16 hafta geçmişi olan, haftası w düzeninde bir kişi. Gün 0 = 1 Haziran 2026, pazartesi.
process.env.TZ = 'Europe/Istanbul';
const path = require('path'), SRC = process.env.KOSU_SRC || path.join(__dirname, '../app'); global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js');
const DAY = 864e5, H = 36e5, BAS = Date.parse('2026-06-01T00:00:00+03:00'), HIZ = { easy: 2.55, rec: 2.45, long: 2.5, thr: 3.15, int: 3.2, spd: 3.2 }, W = { 2: '..q...l', 3: 'e.q...l', 4: 'e.qe..l', 5: 'eeqe..l' };
function kosucu(o = {}) {
  const n = o.n || 4, w = o.w || W[n], KM = o.km || { e: 4.6, q: 6.1, l: 10 }, h0 = o.saat ?? 19, runs = [], perf = {}, S = { rest: 54, max: 198, lthr: 176, wkN: n, journal: {}, ...(o.eski ? {} : { ekip: 1, ...(!o.tan && { eirTan: { d: C.lday(BAS) - 60 }, eirSus: ['duzen.bosgun', 'hafta'] }) }), ...(o.tr && { eir: { soru: [{ d: C.lday(BAS) - 1, q: 'tarama', t: 'saglik', a: 0 }] } }), ...o.S }, cm = {};
  const ekle = (t, k, km) => { const v = HIZ[k] || HIZ.easy, id = 'r' + t, r = { id, t, dist: km * 1000, time: km * 1000 / v, v, name: 'Run', sport: 'Run' }; runs.push(r); runs.sort((a, b) => a.t - b.t); perf[id] = { hr: 176 * (['easy', 'rec', 'long'].includes(k) || !HIZ[k] ? 0.84 : 0.98), mx: 190, be: {} }; return r; };
  for (let i = -112; i < 0; i++) { const k = w[((i % 7) + 7) % 7]; if (k !== '.') ekle(BAS + i * DAY + h0 * H, { e: 'easy', q: 'thr', l: 'long' }[k], KM[k]); }
  if (!o.eski) S.journal['run' + runs.at(-1).id] = { effort: '3' }; // geçmişin son koşusunun zorluğu yazılmış: ilk gün o sorulmasın
  const an = (g, s) => BAS + g * DAY + s * H;
  const A = (g, s = 8) => { const t = an(g, s), a = C.analyze({ runs: runs.filter(r => r.t < t), perf, lt: {}, dec: {} }, S, t); Object.assign(a, { adv: [], ekg: [], kg: null, rec: null, ...cm }); return a; };
  // Eir'in satırındaki soruyu açar, düğmelere sırayla basar (yazısıyla ya da sırasıyla). Dönen: son görünüm ve o anki A
  const ac = (g, s, ...dug) => { const a = A(g, s); C.eir.bakim(a); let v = C.eir.goster(a); for (const d of dug) { const o = v && v.sec.find(o => typeof d === 'number' ? o.n === d : o.y === d); if (!o) throw Error('düğme yok: ' + d + ' | ' + JSON.stringify(v)); v = C.eir.cevapla(a, v.q, o.n); } return { A: a, v, q: v && v.q }; };
  const kart = (g, s, ...dug) => { const a = A(g, s); let v = C.eir.kart(a); for (const d of dug) { const o = v && v.sec.find(o => typeof d === 'number' ? o.n === d : o.y === d); if (!o) throw Error('kart düğmesi yok: ' + d + ' | ' + JSON.stringify(v)); v = C.eir.kartSec(a, v.q, o.n); } return { A: a, v, q: v && v.q }; };
  const gunlukYaz = (g, o) => { const k = 'day' + C.lday(an(g, 12)); S.journal[k] = { ...S.journal[k], ...o }; };
  const plan = (g, s = 8) => { const a = A(g, s), c = C.coach(a), P = C.weekPlan(a); return { a, kind: c.kind, km: c.km, c, P, cal: C.calendar(a, P), sert: P.ses.filter(x => !x.done && !x.opt && ['thr', 'int', 'spd', 'long'].includes(x.k)).length, kalan: P.ses.filter(x => !x.done && !x.opt).length }; };
  return { ac, kart, gunlukYaz, plan, S, cm, runs, perf, ekle, A, an, gun: g => C.lday(an(g, 12)) };
}
const fails = [], chk = (ad, ok, i) => { if (!ok) fails.push(ad + (i !== undefined ? ' (' + (typeof i === 'string' ? i : JSON.stringify(i)) + ')' : '')); };
const bitir = ad => { if (fails.length) { console.error('KALDI (' + fails.length + '):\n  ' + [...new Set(fails)].slice(0, 40).join('\n  ')); process.exit(1); } console.log(ad + ' tamam'); };
module.exports = { SRC, C, DAY, H, BAS, HIZ, kosucu, chk, bitir };

// Eşik sınaması: fizyolojisi bilinen uydurma koşucularda (kritik hız + D' + yorgunluk; Daniels tablosu kullanılmaz) eşik temposu ve eşik nabzı geri bulunuyor mu.
// Çalıştır: node test/esik.js   (kaynak: KOSU_SRC ya da ../app)
process.env.KOSU_SRC ||= require('path').join(__dirname, '../app');
const K = require('./esik-kosucu.js'), C = require(K.APP + '/coach.js'), RM = global.RM, N = 10, fails = [], ort = a => a.sort((x, y) => x - y)[a.length >> 1];
const D = {};
for (const s in K.SEV) for (const t in K.TIP) { const h = [], l = [];
  for (let i = 1; i <= N; i++) { const R = K.rng(i * 31 + 7), x = K.kosucu({ ...K.SEV[s], ...K.TIP[t], f: .05 + .05 * R(), tte: 2700 + 1500 * R(), tC: .2 + .4 * R(), seed: i * 13 + s.length * 101 + t.length * 7 }), A = C.analyze(x.D, { rest: x.truth.rest, by: Math.round(2026 - (208 - x.truth.M) / .7) }, K.NOW);
    h.push((A.mlss / x.truth.vM - 1) * 100); l.push(A.lthr - x.truth.L); }
  const zor = t === 'yarissiz', eh = ort(h), el = ort(l); D[s + ' ' + t] = [+eh.toFixed(1), +el.toFixed(1)];
  if (Math.abs(eh) > (zor ? 10 : 4)) fails.push(s + ' ' + t + ': eşik temposu %' + eh.toFixed(1)); if (Math.abs(el) > (zor ? 8 : 6)) fails.push(s + ' ' + t + ': eşik nabzı ' + el.toFixed(1)); }
if (fails.length) { console.log(JSON.stringify(D), '\nBAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('esik tamam ' + JSON.stringify(D));

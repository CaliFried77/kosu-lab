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
// Yaş payı yavaş girer: beklenen maksimum birer yıl kayınca eşik nabzı ve temposu sıçramaz
for (const s in K.SEV) { const x = K.kosucu({ ...K.SEV[s], ...K.TIP.yarissiz, f: .07, tte: 3300, tC: .3, seed: 41 }), mx = Math.max(...Object.values(x.D.perf).map(p => p.mx || 0)); let o = null;
  for (let by = Math.round(2026 - (208 - mx - 6) / .7), i = 0; i < 26; i++) { const A = C.analyze(x.D, { rest: x.truth.rest, by: by + i }, K.NOW); if (o && (Math.abs(A.lthr - o.lthr) > 4 || Math.abs(A.mlss / o.mlss - 1) > .06)) fails.push(s + ': yaş ' + (by + i) + ' eşiği sıçratıyor ' + o.lthr.toFixed(1) + '→' + A.lthr.toFixed(1) + ', ' + o.mlss.toFixed(2) + '→' + A.mlss.toFixed(2)); o = A; } }
// Efor eskidikçe VDOT basamak yapmadan iner: 120 güne kadar aynı, sonra günde en çok 0,03; bir yıldan sonra yok
{ const T = K.NOW, d = { id: 'e', t: T, dist: 5000, time: 1400, v: 5000 / 1400, name: 'Run', sport: 'Run' }, perf = { e: { hr: 180, mx: 190, be: { Fastest5k: 1400 } } }, v = g => C.guc([d], perf, T + g * 864e5).V.v; let o = v(1);
  if (!(o > 30) || v(119) !== o) fails.push('120 güne kadar VDOT aynı kalır: ' + o + ' ' + v(119)); for (let g = 2; g < 364; g++) { const y = v(g); if (!(y <= o && o - y < .03)) { fails.push('VDOT ' + g + '. günde basamak: ' + o + '→' + y); break; } o = y; } if (v(370)) fails.push('bir yıllık efor sayılıyor'); }
if (fails.length) { console.log(JSON.stringify(D), '\nBAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('esik tamam ' + JSON.stringify(D));

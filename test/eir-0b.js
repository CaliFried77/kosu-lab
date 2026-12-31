// Yazıldığı kadar koşulan kısa uzun koşu aynı hafta yeniden istenmez.   Çalıştır: node test/eir-0b.js
const { kosucu, C, chk, bitir, HIZ } = require('./eir-kosucu.cjs');
for (const n of [2, 3, 4, 5]) for (const o of [1, 0.75, 0.6]) for (const eski of [0, 1]) {
  const X = kosucu({ n, km: { e: 4.6 * o, q: 6.1 * o, l: 10 * o }, eski }); let uzun = 0, yok = 0;
  for (let i = 0; i < 63; i++) {
    const c = C.coach(X.A(i, 8)); if (['rest', 'done'].includes(c.kind)) continue; X.ekle(X.an(i, 19), HIZ[c.kind] ? c.kind : 'easy', c.km || 4);
    if (c.kind === 'long') { uzun++; const L = C.weekPlan(X.A(i, 23)).ses.find(s => s.k === 'long'); if (L && !L.done) yok++; }
  }
  chk('haftada ' + n + ', ölçek ' + o, uzun >= 4 && !yok, { uzun, yok });
}
bitir('eir 0b');

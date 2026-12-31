// Aradan dönüş: plan haftalarca tek kısa koşuda takılmıyor, toparlanma eskisinden yavaş değil, tek koşu artışı sınırda.   Çalıştır: node test/eir-0a.js
const { kosucu, C, chk, bitir, HIZ } = require('./eir-kosucu.cjs');
for (const [n, km] of [[2, { e: 6, q: 6, l: 9 }], [3, { e: 4, q: 4, l: 8 }], [4]]) for (const ara of [13, 20, 27, 34, 48]) for (const eski of [0, 1]) {
  const X = kosucu({ n, km, eski }), hf = []; let artis = 0;
  for (let i = ara; i < ara + 70; i++) {
    const A = X.A(i, 18), c = C.coach(A), h = Math.floor((i - ara) / 7); hf[h] ||= { k: 0, km: 0 }; if (['rest', 'done'].includes(c.kind) || !c.km) continue;
    const son = A.runs.filter(r => r.t > A.now - 30 * 864e5).map(r => r.dist / 1000); if (son.length && ara > 28) artis = Math.max(artis, c.km / Math.max(...son)); X.ekle(X.an(i, 19), HIZ[c.kind] ? c.kind : 'easy', c.km); hf[h].k++; hf[h].km += c.km;
  }
  const ad = n + ' koşu, ' + ara + ' gün ara' + (eski ? ', eski düzen' : ''), eksik = hf.slice(1, 9).filter(x => x.k < n - 1).length;
  chk(ad + ': eksik hafta', eksik <= 1, hf); chk(ad + ': 8. hafta', hf[7].km >= (n === 4 ? 12 : 10), hf[7]); chk(ad + ': tek koşu artışı', artis <= 1.35, artis);
}
bitir('eir 0a');

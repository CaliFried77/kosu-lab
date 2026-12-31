// Üşenmenin ertesi sabahı: isteksiz çıkılan kolay koşu, istekli çıkılan benzer koşularla karşılaştırılır. Sonuç S.eir.olay 'usenson' {d, s: 'hakli' | 'gerekyok' | 'belirsiz', m, m2}.
// Beş sonuç birikince sonraki üşenmede tavrı belirler; ağrı, hastalık, bekleme ve kısaltma kurallarını hiç gevşetmez.
(function (root) {
  const E = root.EKIP ? root.EKIP.eir : require('./eir.js'), { AY, olay, olaylar, sorular, kosular } = E, ER = AY.ertesi, HR = 36e5; let C = null;
  E.kurunca(c => { C = c; });
  const ort = L => L.reduce((a, x) => a + x, 0) / L.length, sapma = (L, alt) => { const m = ort(L); return Math.max(alt, Math.sqrt(L.reduce((a, x) => a + (x - m) ** 2, 0) / Math.max(1, L.length - 1))); };
  const gec = r => (r.t + r.time * 1e3 - C.dayStart(r.t)) / HR >= ER.gecSa;
  // Koşunun beklenenden farkı; tekrarlı, etkeni belli ya da kaydı bozuk koşu sayılmaz
  const kolay = (A, r) => !['int', 'mix'].includes(A.dec?.[r.id]?.k) && ['easy', 'rec', 'long'].includes(C.classify(r, A).k), fark = (A, r) => { const p = A.perf[r.id] || {}, e = p.hr > 0 && !p.hrBad ? C.pulseAt(A, r.v, r.wx?.temperature) : null; return e == null ? null : p.hr - e; };
  // u gününün sonucu; veri yetmiyorsa null, sabahın değeri daha gelmediyse 'bekle'
  function sonuc(X, d) {
    const A = X.A, R = A.rec || {}, J = E.gunluk(A, X.J), kotu = k => { const g = J['day' + k] || {}; return +g.pain > 0 || ['up', 'down'].includes(g.ill) || g.belirsiz; }, L = kosular(A), r = L.filter(r => C.lday(r.t) === d).at(-1);
    if (!r || r.time < ER.dk * 60 || !kolay(A, r) || C.etkenOf(A, r) || kotu(d) || kotu(d + 1) || A.perf[r.id]?.hrBad || R.gece && R.gece.kalan) return null;
    const G = L.filter(q => { const k = C.lday(q.t); return k < d && d - k <= ER.gun && q.time <= r.time * 4 / 3 && q.time >= r.time * 2 / 3 && gec(q) === gec(r) && kolay(A, q) && !C.etkenOf(A, q) && !X.E.olay.some(o => (o.ne === 'usen' || o.ne === 'neden') && o.d === k); }); if (G.length < ER.kosu) return null;
    const e = fark(A, r), F = G.map(q => fark(A, q)).filter(x => x != null), M = (S, f) => new Map(((S && S.series) || []).map(x => [C.lday(x.t), f(x.v)])), h = M(R.rhr, v => v), v = M(R.hrv, v => -Math.log(v)); if (R.rhr && R.rhr.live && R.rhr.live.est != null) h.set(C.lday(R.rhr.live.t), R.rhr.live.est);
    const z = [], sabah = (S, alt) => { const D = G.map(q => S.get(C.lday(q.t) + 1)).filter(x => x != null); return S.has(d + 1) && D.length >= ER.kosu ? (S.get(d + 1) - ort(D)) / sapma(D, alt) : null; }, zh = sabah(h, ER.enAz), zv = sabah(v, 0.03);
    if (zh == null && zv == null && [...h.keys()].some(k => k > d - 14) && d === X.d - 1) return 'bekle'; // gece saati takıyor, bu sabahın değeri daha gelmedi
    if (e != null && F.length >= ER.kosu) z.push((e - ort(F)) / sapma(F, ER.enAz)); const zs = [zh, zv].filter(x => x != null); if (zs.length) z.push(ort(zs)); if (!z.length) return null;
    const t = z.reduce((a, x) => a + x, 0) / Math.sqrt(z.length); return { s: t >= ER.hakli ? 'hakli' : t <= ER.gerekyok ? 'gerekyok' : 'belirsiz', m: e != null && F.length ? Math.round(e - ort(F)) : null, m2: h.has(d + 1) && R.rhr.base != null ? Math.round(h.get(d + 1) - R.rhr.base) : null };
  }
  // Son on iki haftanın en çok on sonucu: beşten azsa null
  function ozet(X) { const L = olaylar(X, 'usenson', ER.ozetGun).slice(-10), n = L.length, k = s => L.filter(o => o.s === s).length, h = k('hakli'), y = k('gerekyok'); return n < AY.defter.usen ? null : { n, h, y, s: h * 2 >= n ? 'hakli' : y >= 0.6 * n && h <= 1 ? 'gerekyok' : 'yari' }; }
  E.ekle({
    bak: [X => { if (X.h >= 22) return; for (const d of [X.d - 2, X.d - 1]) { if (!X.E.olay.some(o => o.ne === 'usen' && o.d === d) || X.E.olay.some(o => o.ne === 'usenson' && o.d === d)) continue; const s = sonuc(X, d); if (s && s !== 'bekle') olay(X, 'usenson', { d, ...s, gun: 400 }); } }],
    // Dünün sonucu bu sabah söylenir; değeri geç gelen gün yalnız yazılır, "dün" denemez. Koşu nabzı yoksa cümle de yok
    soru: [[13, X => { const o = X.E.olay.find(o => o.ne === 'usenson' && o.d === X.d - 1); if (X.h >= 14 || !o || o.m == null || o.s === 'hakli' && o.m < 1 || sorular(X, /^usen\.(hakli|gerekyok|belirsiz)$/, 1).length) return null; return { q: 'usen.' + o.s, tur: 'kosu', v: { m: o.m, m2: o.m2 } }; }]],
    soz: { 'usen.hakli': (X, v) => v.m2 >= 2 ? null : [1], 'usen.gerekyok': (X, v) => v.m2 != null && v.m2 <= 1 ? null : [1, 2] },
  });
  Object.assign(E, { usenOzet: ozet, usenSonuc: sonuc });
  if (typeof module !== 'undefined') module.exports = E;
})(this);

// Günlük sorular: sert ya da uzun koşu sabahı, ertesi sabah bacaklar, kısa gece, haftanın yoğunluğu, sebepsiz yüksek nabız, yeni başlayanın ilk haftası.
// Kayıt (S.eir.olay): yogun {d} bu hafta km artmaz; uykuduz {d} o gecenin puanı yarıya iner; saatdegis {d} on dört gün nabız ve HRV puan almaz. Zararsız sebep hiçbir uyarıyı hafifletmez.
(function (root) {
  const E = root.EKIP ? root.EKIP.eir : require('./eir.js'), { AY, yaz, gun, olay, olaylar, sorular, sorali, kosular } = E, SERT = ['thr', 'int', 'spd'], G = AY.gunluk; let C = null;
  E.kurunca(c => { C = c; });
  const ara = (X, q, dengeli, sik = dengeli) => sorali(X, q) >= (E.sik(X) === 'sik' ? sik : dengeli), soru = (q, v) => ({ q, tur: 'olagan', grup: 'gunluk', v }), sabah = X => X.h < 14, OL = A => A.prefs.eir && A.prefs.eir.olay || [];
  const kostu = X => kosular(X.A).some(r => C.lday(r.t) === X.d), zorMu = (A, r) => { const c = { r, ...C.classify(r, A) }; return C.isL(c) || C.isDoneQ(c, A); };

  function nasilSoru(X) { if (!sabah(X) || !ara(X, 'bugun.nasil', 7, 4) || gun(X).state) return null; const b = E.havaBugun(X); return b && (SERT.includes(b.k) || b.k === 'long') ? soru('bugun.nasil', { tur: b.k }) : null; }
  function bacakSoru(X) { return sabah(X) && ara(X, 'bacak', 7, 4) && !gun(X).state && !(+gun(X).pain > 0) && kosular(X.A).some(r => C.lday(r.t) === X.d - 1 && zorMu(X.A, r)) ? soru('bacak', {}) : null; }
  function uykuSoru(X) {
    if (!sabah(X) || !ara(X, 'uyku', 7, 3) || kostu(X)) return null; const P = C.weekPlan(X.A), K = P.ekip, u = X.A.rec && X.A.rec.sleep; if (!u || u.h == null || !K || !(K.adim >= 1) || !(K.kosu || K.kay) || !(K.sebep || []).some(r => r.kim === 'uyku' && r.sinyal === 'gece')) return null;
    return soru('uyku', { saatUyku: C.hm(u.h).replace('sa', 'saat').replace('dk', 'dakika'), degisti: K.adim >= 2 ? 1 : 0 });
  }
  function haftaSoru(X) { const w = C.dowOf(X.d); if (!sabah(X) || w > 1 || !ara(X, 'hafta', 7) || !kosular(X.A).length) return null; const P = C.weekPlan(X.A); return P.deload || P.taper || P.lim.ret || E.etki(X.A).artmaz ? null : soru('hafta', {}); }
  // İlk koşusundan sonraki ilk pazartesi, yazılan bütün koşular yapıldıysa; bir kez
  function ilkSoru(X) { if (!sabah(X) || C.dowOf(X.d) !== 0 || sorular(X, 'hafta.ilk').length) return null; const L = kosular(X.A); if (!L.length || X.d - C.lday(L[0].t) > 10) return null; const F = E.firsat(X, 7); return F.length >= 2 && F.every(f => f.oldu || f.baska) ? soru('hafta.ilk', {}) : null; }
  function nabizSoru(X) {
    const R = X.A.rec, h = R && R.rhr, s = sorular(X, 'nabiz.sebepsiz').at(-1); if (!sabah(X) || !h || h.base == null || !h.up || R.cause || s && X.d - s.d < (s.a === 2 ? 1 : 7) || olaylar(X, 'saatdegis', G.saat).length) return null;
    const dun = h.series.filter(x => C.lday(x.t) === X.d - 1).at(-1), u = R.sleep; if (!dun || dun.v - h.base < G.nabizDun * (h.thr1 || 5) || u && u.h != null && (u.h < 6 || u.avg60 != null && u.h < u.avg60 - 1)) return null;
    if ([X.d, X.d - 1].some(k => { const g = gun(X, k); return +g.pain > 0 || ['up', 'down'].includes(g.ill) || g.belirsiz; }) || kosular(X.A).some(r => X.d - C.lday(r.t) <= 3 && zorMu(X.A, r)) || kosular(X.A).some(r => C.lday(r.t) === X.d - 1 && r.t + r.time * 1e3 >= C.dayStart(r.t) + AY.ertesi.gecSa * 36e5)) return null;
    return { q: 'nabiz.sebepsiz', tur: 'saglik', v: {} };
  }
  E.NIYET.yogun = X => E.kartKoy(X, 'k.hafta.yogun', {});
  E.NIYET.uyku = X => { const P = C.weekPlan(X.A), y = C.calendar(X.A, P).days[0]; return y && y.d === X.d && y.si != null ? E.kartKoy(X, 'k.uyku.duzelt', { tur: P.ses[y.si].k, kmDeg: P.ses[y.si].km }) : null; };
  const yogun = X => { if (!olaylar(X, 'yogun', 7).some(o => E.pzt(o.d) === E.pzt(X.d))) olay(X, 'yogun'); };
  E.ekle({
    soru: [[8.5, X => X.S.dur || X.S.ara ? null : nabizSoru(X)], [12.5, uykuSoru], [13.1, ilkSoru], [13.2, haftaSoru], [14.5, bacakSoru], [15, nasilSoru]],
    sec: { 'bugun.nasil': (X, o) => { if (o.n < 2) yaz(X, { state: 'normal' }); }, 'bacak': (X, o) => { if (o.n === 2) yaz(X, { state: 'tired' }); } },
    gir: { 'hafta.yogun': (X, K) => { yogun(X); K.niyet = { ne: 'yogun' }; }, 'hafta.ilk.zor': (X, K) => { yogun(X); K.niyet = { ne: 'yogun' }; }, 'uyku.hayir': (X, K) => { olay(X, 'uykuduz'); K.niyet = { ne: 'uyku' }; }, 'nabiz.saat': X => olay(X, 'saatdegis') },
    soz: { 'uyku': (X, v) => v.degisti ? null : [0] },
    etki: [(x, A, d) => { if (OL(A).some(o => o.ne === 'yogun' && E.pzt(o.d) === E.pzt(d))) x.artmaz = 1; }],
  });
  // Ekibin girdisi: yanlış ölçülen gecenin payı ve yeni saatin öğrenme süresi
  const uykuPay = A => { const d = C.lday(A.now); return OL(A).some(o => o.ne === 'uykuduz' && o.d === d) ? 0.5 : 1; }, saatYeni = A => { const o = OL(A).filter(o => o.ne === 'saatdegis').at(-1), k = o ? o.d + G.saat - C.lday(A.now) : 0; return k > 0 ? k : 0; };
  Object.assign(E, { uykuPay, saatYeni });
  if (typeof module !== 'undefined') module.exports = E;
})(this);

// Eir koşu biçimini sezer: hep kaçan tür, yazılandan hızlı ya da uzun koşmak, bir gün sonra koşmak, boş günde koşmak, hep geç çıkmak. Planı koşucunun cevabı değiştirir.
// Not (S.eir.not): 'egilim' {deger: 'hizli'} kolay koşu nabızla yazılır, 'uzuyor', 'kaydir' {gunler: kolay koşunun yeni günleri}, 'saat' {sa}. Zorluktan kaçmayan daha çok yük almaz.
(function (root) {
  const E = root.EKIP ? root.EKIP.eir : require('./eir.js'), { GUN, liste, say: SAY } = root.EKIP ? root.EKIP.eirEk : require('./eir-ek.js'), { AY, olay, olaylar, kosular } = E, SERT = ['thr', 'int', 'spd'], TR = AY.tur, HR = 36e5; let C = null;
  E.kurunca(c => { C = c; });
  const yarisYakin = X => (C.goalContext(X.A)?.left ?? 99) <= 14, soru = (q, v = {}) => ({ q, tur: 'olagan', grup: 'duzen', v }), kere = (X, q) => E.sorular(X, q, AY.duzen.sessiz).length;
  // Haftada en çok bir değişiklik; yarışa iki haftadan az kala düzen sorusu yok
  const uygun = X => X.h < 14 && !yarisYakin(X) && !X.E.not.some(n => ['tur', 'kaydir', 'egilim', 'yer', 'gun'].includes(n.konu) && X.d - n.d < 7);

  function turSoru(X) {
    if (!uygun(X) || E.duzensiz(X) || E.turNot(X.S, X.d).length || E.kacanGun(X)) return null; const F = E.firsat(X);
    for (const [q, f] of [['duzen.tur', k => SERT.includes(k)], ['duzen.tur.uzun', k => k === 'long']]) { if (kere(X, q)) continue; const a = F.filter(y => f(y.k)).slice(-TR.son), b = F.filter(y => q === 'duzen.tur' ? ['easy', 'rec'].includes(y.k) : !f(y.k)).slice(-8), o = L => L.filter(E.kacti).length / L.length; if (a.length === TR.son && a.filter(E.kacti).length >= TR.kac && b.length >= 4 && o(a) >= 2 * o(b)) return soru(q); }
    return null;
  }
  const onerili = (X, f) => { const M = new Map(); for (const a of X.A.adv || []) M.set(C.lday(a.d + 12 * HR), a); return kosular(X.A).filter(r => X.d - C.lday(r.t) <= 60 && C.lday(r.t) < X.d).map(r => ({ r, a: M.get(C.lday(r.t)) })).filter(x => x.a && f(x.a)).slice(-TR.son); }, hepsi = (L, g) => L.length === TR.son && L.filter(g).length >= 4;
  function egilimSoru(X) {
    if (!uygun(X)) return null; const v = x => x.a.vHi > 0 ? x.r.v > x.a.vHi * 1.05 : x.a.hrHi > 0 && (X.A.perf[x.r.id] || {}).hr > x.a.hrHi + 5;
    if (!E.not(X, 'egilim') && !kere(X, 'duzen.egilim') && !E.rast(X, 'egilim') && hepsi(onerili(X, a => ['easy', 'rec'].includes(a.kind)), v)) return soru('duzen.egilim');
    return !E.not(X, 'uzuyor') && !kere(X, 'duzen.egilim.uzun') && hepsi(onerili(X, a => a.kind === 'long' && a.km > 0), x => C.session(X.A, x.r).dist / 1000 >= x.a.km * 1.1) ? soru('duzen.egilim.uzun') : null;
  }
  const kaydirSoru = X => uygun(X) && !E.duzensiz(X) && !E.not(X, 'kaydir') && !kere(X, 'duzen.kaydir') && !E.rast(X, 'kaydir') && E.ertesici(X) ? soru('duzen.kaydir') : null;
  function plansizSoru(X) {
    if (!uygun(X) || kere(X, 'duzen.plansiz') || E.rast(X, 'plansiz')) return null; const K = [...new Set(kosular(X.A).map(r => C.lday(r.t)))].filter(d => d < X.d && X.d - d <= 14), M = new Map((X.A.adv || []).map(a => [C.lday(a.d + 12 * HR), a.kind])), p = [...M].filter(([d, k]) => d < X.d && X.d - d <= 14 && !['rest', 'done'].includes(k)).length;
    return K.filter(d => M.get(d) === 'rest' && !X.E.olay.some(o => o.ne === 'tasi' && o.yeni === d)).length >= TR.plansiz && K.length > p ? soru('duzen.plansiz') : null;
  }
  // "Daha sonra" dört kezin üçünde olağan saatten en az iki saat geç
  function saatSoru(X) {
    if (!uygun(X) || kere(X, 'duzen.saat') || E.rast(X, 'saat') || E.not(X, 'saat')) return null; const Hb = C.calendar(X.A).habit.hour, h4 = h => h < 4 ? h + 24 : h, L = olaylar(X, 'sonra', 60).filter(o => o.d < X.d).slice(-4).map(o => { const r = kosular(X.A).find(r => C.lday(r.t) === o.d); return r ? { h: h4(C.hourOf(r)), hb: h4(o.hb ?? Hb[C.dowOf(o.d)]) } : null; }), G = L.filter(x => x && x.h >= x.hb + 2);
    return L.length === 4 && G.length >= 3 ? soru('duzen.saat', { sa: G.map(x => x.h).sort((a, b) => a - b)[G.length >> 1] % 24 }) : null;
  }

  // ---- Kheiron ----
  const hafta = X => { const S = C.snapAt(C.sozlu(X.A), C.ldayT(E.pzt(X.d) + 7) + 8 * HR), P = C.weekPlan(S); return C.calendar(S, P).days.filter(y => y.si != null && !P.ses[y.si].opt).map(y => ({ w: y.dow, k: y.k })); };
  E.NIYET.kaydir = X => {
    const L = hafta(X), son = w => (w + 1) % 7, g = k => (L.find(y => E.grup(y.k) === k) || {}).w; if (!L.length) return null; const once = JSON.stringify(X.E.not);
    X.E.not = X.E.not.filter(n => !(n.konu === 'yer' && !n.deneme) && n.konu !== 'kaydir'); for (const k of ['q', 'long']) if (g(k) != null) X.E.not.push({ konu: 'yer', k, w: son(g(k)), d: X.d }); X.E.not.push({ konu: 'kaydir', d: X.d, gunler: L.filter(y => E.grup(y.k) === 'easy').map(y => son(y.w)) });
    const Y = hafta(X); if (Y.length < L.length || Y.map(y => y.w).join() === L.map(y => y.w).join()) { X.E.not = JSON.parse(once); return null; } return E.kartKoy(X, 'k.kaydir', { gunListe: liste(Y.map(y => GUN[y.w])) });
  };
  E.NIYET.artir = X => { const n = +X.A.wkN, P = C.weekPlan(X.A); return n >= 5 || !P.lim.hard || P.lim.ret || P.n < n || E.agriBekle(X.A, X.J, C.BEKLE) || (C.goalContext(X.A) || {}).phase === 'Azaltma' ? null : E.kartKoy(X, 'k.sayi.artir', { cok: SAY(n + 1), nCok: n + 1 }); };
  E.ekle({
    soru: [[12.15, turSoru], [12.25, kaydirSoru], [12.35, egilimSoru], [12.45, plansizSoru], [12.55, saatSoru]],
    sec: {
      'duzen.egilim.uzun': X => E.notYaz(X, 'uzuyor', 1), 'k.sayi.artir': (X, o) => { if (o.n) olay(X, 'sayi.kal'); },
      'duzen.saat': (X, o, K) => { if (o.n) E.rastYaz(X, 'saat', AY.duzen.sessiz); else E.notYaz(X, 'saat', 1, { sa: K.v.sa }); },
    },
    gir: {
      'duzen.egilim.son': X => E.notYaz(X, 'egilim', 'hizli'), 'duzen.kaydir.evet': (X, K) => { K.niyet = { ne: 'kaydir' }; }, 'duzen.kaydir.hayir': X => E.rastYaz(X, 'kaydir', AY.duzen.sessiz),
      'duzen.plansiz.ekle': (X, K) => { K.niyet = { ne: 'artir' }; }, 'duzen.plansiz.bos': X => E.rastYaz(X, 'plansiz', AY.duzen.sessiz), 'duzen.plansiz.can': X => E.rastYaz(X, 'plansiz', AY.duzen.sessiz), 'k.sayi.artti': (X, K) => E.sayiYaz(X, K.v.nCok),
    },
    etki: [(x, A) => { const N = (A.prefs.eir && A.prefs.eir.not) || [], b = k => N.find(n => n.konu === k), s = b('saat'), v = b('sev'); if (b('egilim')) x.kolayNabiz = 1; if (b('kaydir')) x.kolayGun = b('kaydir').gunler; if (s && x.saatHep == null) x.saatHep = s.sa; if (v) x.sev = v.deger; }],
  });
  Object.assign(E, { yarisYakin });
  if (typeof module !== 'undefined') module.exports = E;
})(this);

// Kendiliğinden anlaşılanlar: saat farkı, yeni ayakkabı, haritası olmayan koşu, hedef yarıştan sonrası. Her biri bir kez sorulur.
(function (root) {
  const E = root.EKIP ? root.EKIP.eir : require('./eir.js'), { AY, olay, olaylar, sorular, kosular } = E, UF = AY.ufak; let C = null;
  E.kurunca(c => { C = c; });
  const sonKosu = X => { const r = kosular(X.A).at(-1); return r && X.d - C.lday(r.t) <= 1 ? r : null; }, sordu = (X, q, r) => X.E.soru.some(s => s.q === q && s.r === C.lday(r.t));
  // ---- Saat farkı ---- A.saatDilimi: telefonun UTC farkı (saat). E.ev: alışılan saat; ilk görülen yazılır
  function dilim(X) {
    const s = X.A.saatDilimi; if (!Number.isFinite(s)) return; if (X.E.ev == null) { X.E.ev = X.E.dilim = s; return; } const onceki = X.E.dilim ?? X.E.ev; if (s === onceki) return; X.E.dilim = s;
    if (Math.abs(s - onceki) >= UF.saat) olay(X, 'saatfarki', { fark: s - onceki, ...(Math.abs(s - X.E.ev) < UF.saat && { don: 1 }) }); // eve dönüşte soru yok, sert koşu yine bekler
  }
  const bekle = f => Math.min(UF.saatGun, Math.ceil(Math.abs(f) * (f > 0 ? 1 : 0.5))); // doğuya saat başına bir gün, batıya yarım
  function saatSoru(X) { const o = olaylar(X, 'saatfarki', 2).at(-1); return o && !o.don && !X.S.dur && !X.S.ara && !sorular(X, 'saatfarki', X.d - o.d + 1).length ? { q: 'saatfarki', tur: 'kosu', v: { n: String(Math.abs(o.fark)).replace('.', ',') } } : null; }
  function saatV(X) { // sert ya da uzun koşu bu hafta beklemeden sonraya kaldıysa Kheiron söyler, bir kez
    const o = olaylar(X, 'saatfarki', 2).at(-1); if (!o || o.kart || X.S.dur || X.S.ara || E.serbest(X.S)) return null; o.kart = 1; const n = bekle(o.fark), y = C.calendar(X.A, C.weekPlan(X.A)).days.find(y => y.si != null && C.HARD.includes(y.k) && y.d >= o.d + n); return y ? { n: String(n), tur: y.k, ...E.yerV(X, y.d) } : null;
  }
  // Bildirimler yeni yerin saatine kayar (saat); orada dört koşu birikince olağan saat zaten oraya göredir
  function saatKay(A) { const o = (A.prefs.eir && A.prefs.eir.olay || []).filter(o => o.ne === 'saatfarki').at(-1); return o && !o.don && kosular(A).filter(r => C.lday(r.t) >= o.d).length < 4 ? o.fark : 0; }
  // ---- Yeni ayakkabı ----
  function ayakkabiSoru(X) {
    const r = sonKosu(X), L = kosular(X.A), once = r && L.filter(x => x.t < r.t && x.gear); if (!r || !r.gear || once.length < UF.ayakkabi || once.some(x => x.gear === r.gear) || sordu(X, 'ayakkabi', r)) return null;
    return { q: 'ayakkabi', tur: 'kosu', v: { kosu: C.lday(r.t) } };
  }
  // ---- Haritası olmayan koşu ---- A.yolsuz: haritası gelmeyen son koşunun kimliği. Bantta denirse hızı tempo hesabına girmez (coach.js analyze)
  const bantYaz = (X, id, b) => { X.J['run' + id] = { ...X.J['run' + id], bant: b, gun: X.d }; }, cevap = X => Object.entries(X.J).filter(([k, j]) => k.startsWith('run') && j.bant != null).sort((a, b) => (a[1].gun || 0) - (b[1].gun || 0)).slice(-UF.bant).map(([, j]) => +j.bant);
  const yolsuz = X => { const r = sonKosu(X); return r && r.sport === 'Run' && X.A.yolsuz === r.id && (X.J['run' + r.id] || {}).bant == null ? r : null; };
  const hepBant = X => { const L = cevap(X); return (E.not(X, 'zemin') || {}).deger === 'bant' ? 1 : L.length === UF.bant && L.every(b => b === L[0]) ? L[0] : null; }; // üç kez aynı cevabı veren ya da hep bantta koşan sorulmaz
  function bantSoru(X) { const r = yolsuz(X); return r && hepBant(X) == null && !sordu(X, 'bant', r) ? { q: 'bant', tur: 'kosu', v: { kosu: C.lday(r.t) } } : null; }
  // ---- Hedef yarış koşuldu ----
  function yarisSoru(X) { const r = sonKosu(X), S = X.S; if (!r || !S.goalT || !(+S.goalD > 0) || C.lday(r.t) !== C.lday(Date.parse(S.goalT + 'T09:00:00+03:00')) || C.session(X.A, r).dist < 0.25 * S.goalD || sordu(X, 'yaris.bitti', r)) return null; return { q: 'yaris.bitti', tur: 'kosu', v: { kosu: C.lday(r.t) } }; }
  const acik = f => X => X.S.dur || X.S.ara ? null : f(X);
  E.ekle({
    soru: [[2.5, saatSoru], [4.9, acik(yarisSoru)], [5.4, acik(ayakkabiSoru)], [5.6, acik(bantSoru)]],
    bak: [dilim, X => { const r = yolsuz(X), b = r && hepBant(X); if (r && b != null) bantYaz(X, r.id, b); }],
    sec: { 'bant': (X, o) => { const r = sonKosu(X); if (r) bantYaz(X, r.id, o.n ? 0 : 1); }, 'saatfarki': (X, o, K) => { if (o.n) X.E.ev = X.E.dilim; K.niyet = { ne: 'saatfarki' }; } },
    etki: [(x, A, d) => { for (const o of (A.prefs.eir && A.prefs.eir.olay || [])) if (o.ne === 'saatfarki') x.sertten = Math.max(x.sertten, o.d + bekle(o.fark)); }],
    kart: [[8.5, (X, K) => { const o = !K && olaylar(X, 'saatfarki', 1).at(-1), v = o && o.don ? saatV(X) : null; return v ? { q: 'k.saatfarki', v } : null; }]],
  });
  E.NIYET.saatfarki = X => { const v = saatV(X); return v ? E.kartKoy(X, 'k.saatfarki', v) : null; };
  Object.assign(E, { saatKay });
  if (typeof module !== 'undefined') module.exports = E;
})(this);

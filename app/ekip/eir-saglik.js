// Eir: ağrı, hastalık ve sağlık durdurması. Ağrı ve hastalık var olan günlük alanlarına (pain, ill) yazılır; plan onları coach.js health ve bekle ile okur.
// Üç kural hiç gevşemez: tehlikeli belirtide koşular durur ve yalnız doktor düğmesiyle açılır; susmak "geçti" sayılmaz; kayıtlı bir koşu durdurmayı kaldırmaz.
(function (root) {
  const E = root.EKIP ? root.EKIP.eir : require('./eir.js'), { say: SAY } = root.EKIP ? root.EKIP.eirEk : require('./eir-ek.js'), { AY, gun, yaz, olay, olaylar, sorular, sorali, kosular } = E; let C = null;
  E.kurunca(c => { C = c; });
  const g = (X, i) => gun(X, X.d - i);
  // Bugünkü koşulara etki eden kayıt: durdurma açılınca ara silinir
  function dur(X, ne) { X.S.dur = { ne, d: X.d, sor: X.d }; delete X.S.durSon; delete X.S.ara; }
  function durBitti(X) { const { ne } = X.S.dur || {}; if (!ne) return; delete X.S.dur; X.S.durSon = { ne, kalan: 2, d: X.d }; }
  // Süren ağrı dizisi: son ağrı kaydı "geçti" denmeden duruyorsa. n: kaçıncı gün
  function agri(X) {
    const O = E.agriDizi(X.J, X.d), s = O.at(-1); if (!s) return null; const ge = [...Array(Math.max(0, X.d - s.son)).keys()].map(i => s.son + 1 + i).filter(k => String(gun(X, k).pain) === '0');
    return { ...s, n: X.d - s.bas + 1, son: s.son, gecti: ge, buyukSon: +gun(X, s.son).pain || 0, bugun: gun(X).pain != null };
  }
  const nokta = yer => ['ayak', 'kaval', 'kalca'].includes(yer); // ayak, kaval ve kasıkta tek nokta da sorulur
  // Ağrı cevabından sonra eksik kalan yer ya da dinlenirken sorusu; hepsi doluysa null
  function eksik(X) { const a = agri(X), p = gun(X), yer = p.painYer || a && a.yer; return !yer ? 'agri.yer' : p.painGece == null && !(a && a.gece != null) ? nokta(yer) ? 'agri.nokta' : 'agri.gece' : null; }
  const agriYaz = (X, n) => { yaz(X, { pain: String(n), belirsiz: null }); if (+n === 2 && [1, 2].every(i => +g(X, i).pain === 2)) { if (!X.S.dur) dur(X, 'artan'); } };
  const hastaYaz = (X, ill) => yaz(X, { ill, belirsiz: null });
  const topal = X => +gun(X).pain >= 3;
  // Cevabın karşılığı: üç günü geçen hastalık, iki haftayı geçen ve üçüncü kez dönen ağrı kendi sözünü alır
  const hastaGun = X => { let n = 0; while (n < 30 && gun(X, X.d - n).ill === 'down') n++; return n; };
  const uzunYa = (X, K) => { const a = agri(X); if (!a || topal(X)) return null; return E.donen(E.agriDizi(X.J, X.d)) >= AY.donen[1] && !olaylar(X, 'soyle.donen', AY.donen[0]).length ? 'agri.donen' : a.son - a.bas + 1 > AY.uzunAgri && !olaylar(X, 'soyle.uzun', 7).length ? 'agri.uzun' : null; };
  const son = X => X.E.k && X.E.k.yol.some(y => y[0] === 'sor.agri') ? E.sorSon(X) : topal(X) ? 'neden.agri.topal' : 'neden.agri.son';

  // ---- Ne zaman sorulur ----
  const kac = (X, ad, k0) => sorular(X, ad).filter(s => s.d > k0).length;
  function hastaSoru(X) {
    const b = gun(X); if (b.ill || b.belirsiz) return null;
    for (let i = 1; i <= AY.sessiz; i++) {
      const y = g(X, i); if (!y.ill && !y.belirsiz) continue; const k = X.d - i;
      if (kosular(X.A).some(r => C.lday(r.t) > k)) return null; // koşmuş: ilk koşu sorusu gelir
      if (y.belirsiz) { const n = kac(X, 'hasta.belirsiz', k); return n < AY.hastaSabah ? { q: 'hasta.belirsiz', tur: 'saglik' } : y.belirsiz === 'belki' ? null : { q: 'hasta.sessiz', tur: 'saglik', kal: 1 }; }
      if (y.ill === 'no') return null; const n = kac(X, 'hasta.sabah', k);
      return n < AY.hastaSabah ? { q: 'hasta.sabah', tur: 'saglik' } : y.ill === 'down' ? { q: 'hasta.sessiz', tur: 'saglik', kal: 1 } : null;
    }
    return null;
  }
  function agriSoru(X) {
    const a = agri(X), p = gun(X); if (p.pain != null) return +p.pain > 0 && !X.S.dur && eksik(X) && !sorular(X, /^agri\./, 1).length && !(X.E.k && X.E.k.d === X.d && X.E.k.yol.some(y => /agri/.test(y[0]))) ? { q: eksik(X), tur: 'saglik' } : null; // formdan yazıldıysa yalnız eksik kalan sorulur
    if (!a || X.d - a.son > 28) return null;
    const ara = X.d - Math.max(a.son, sorular(X, /^agri\.sabah/).at(-1)?.d ?? 0), q = X.d - a.son === 1 ? 'agri.sabah' : 'agri.sabah.ara';
    if (a.gecti.length) { // "geçti" dendi: artan ve topallatan ağrıda ertesi sabah, dönen ağrıda yedinci sabah bir kez daha
      const iki = a.buyuk >= 2 && a.gecti.length === 1 && a.gecti[0] === X.d - 1, yedi = E.donen(E.agriDizi(X.J, X.d)) >= AY.donen[1] && X.d - a.son === AY.donen[2];
      return iki || yedi ? { q: 'agri.sabah.ara', tur: 'saglik' } : null;
    }
    return ara >= (a.n <= 4 ? 1 : a.n <= AY.uzunAgri + 1 ? AY.agriAra[0] : AY.agriAra[1]) ? { q, tur: 'saglik' } : null;
  }
  // Son koşu, daha soru sorulmadıysa: durdurmadan ya da hastalıktan sonraki ilk koşuda güvenlik sorusu koşu sorusunun yerine geçer
  function kosuGuven(X) {
    const r = kosular(X.A).at(-1); if (!r) return null; const k = C.lday(r.t), ds = X.S.durSon; if (X.d - k > 2) return null;
    if (ds && k > ds.d && ds.son !== k && sorali(X, 'dur.kosu') > X.d - k) return { q: 'dur.kosu', tur: 'saglik', v: { kosu: k } };
    return hastaSonrasi(X, k) && sorali(X, 'hasta.ilkkosu') > X.d - k ? { q: 'hasta.ilkkosu', tur: 'saglik' } : null;
  }
  // k günündeki koşu, boyun altı bir hastalıktan sonraki ilk koşu mu
  function hastaSonrasi(X, k) { for (let i = 1; i <= AY.sessiz; i++) { if (gun(X, k - i).ill === 'down') return !gun(X, k - i).dun; if (kosular(X.A).some(r => C.lday(r.t) === k - i)) return false; } return false; }
  const durSoru = X => { const s = X.S.dur; if (!s) return null; const ne = s.ne === 'doktor'; return X.d - (s.sor ?? s.d) >= (ne ? AY.izinSor : AY.durSor) ? { q: ne ? 'dur.sor.izin' : 'dur.sor', tur: 'saglik' } : null; };
  const agirSoru = X => sorali(X, 'agir.bes') >= 7 && C.ekipGirdi(X.A).beden.sor ? { q: 'agir.bes', tur: 'saglik' } : null;
  const taramaGun = X => X.E.not.some(n => n.konu === 'sakat' && n.deger !== 'yok') ? AY.tarama[1] : AY.tarama[0];
  function taramaSoru(X) {
    const n = taramaGun(X), r = kosular(X.A).at(-1); if (!r || X.E.soru.some(s => s.d === X.d) || X.d - C.lday(r.t) > 7 || sorali(X, 'tarama') < n || X.S.eirTan && X.d - X.S.eirTan.d < 7) return null;
    for (let i = 0; i < 14; i++) if (g(X, i).pain != null) return null;
    return { q: 'tarama', tur: 'saglik' };
  }

  E.ekle({
    soru: [
      [1, durSoru], [2, X => X.S.dur ? null : kosuGuven(X)], [3, X => X.S.dur || X.S.ara ? null : hastaSoru(X)], [4, X => X.S.dur && X.S.dur.ne !== 'artan' || X.S.ara ? null : agriSoru(X)],
      [6, X => X.S.dur || X.S.ara ? null : agirSoru(X)], [13.15, X => X.S.dur || X.S.ara ? null : taramaSoru(X)],
    ],
    // ---- Düğmenin yazdığı ----
    sec: {
      'hasta.sabah': (X, o) => { [() => hastaYaz(X, 'no'), () => hastaYaz(X, 'up'), () => hastaYaz(X, 'down'), () => hastaYaz(X, 'down')][o.n]?.(); },
      'neden.hasta': (X, o) => { [() => hastaYaz(X, 'up'), () => hastaYaz(X, 'down'), () => hastaYaz(X, 'down'), () => yaz(X, { belirsiz: 'hasta', ill: null }), () => yaz(X, { belirsiz: 'agri', ill: X.J['day' + X.d]?.ill === 'no' ? 'no' : null })][o.n]?.(); },
      'nabiz.hasta': (X, o) => { [() => hastaYaz(X, 'up'), () => hastaYaz(X, 'down'), () => hastaYaz(X, 'down')][o.n]?.(); },
      'sor.hasta': (X, o) => { [() => hastaYaz(X, 'up'), () => hastaYaz(X, 'down'), () => hastaYaz(X, 'down')][o.n]?.(); },
      'hasta.sessiz': (X, o) => { if (!o.n) hastaYaz(X, 'no'); },
      'hasta.belirsiz': (X, o) => { if (!o.n) { hastaYaz(X, 'no'); if (gun(X).pain == null) yaz(X, { pain: '0' }); } },
      'dun.hasta': (X, o) => { if (!o.n) { if (gun(X, X.d - 1).ill !== 'down') yaz(X, { ill: 'down', dun: 1 }, X.d - 1); hastaYaz(X, 'no'); } }, // dünkü kayıt iz bırakır: hastalıktan sonraki kolay günler çalışır
      'neden.agri': (X, o) => agriYaz(X, o.n + 1), 'agri.sabah': (X, o) => agriYaz(X, o.n), 'agri.sabah.ara': (X, o) => agriYaz(X, o.n), 'agri.simdi': (X, o) => agriYaz(X, o.n), 'agri.eski': (X, o) => agriYaz(X, o.n), 'ayakkabi.agri': (X, o) => agriYaz(X, o.n + 1), 'sor.agri': (X, o) => { if (o.n < 3) agriYaz(X, o.n + 1); },
      'agri.yer': (X, o) => { const yer = E.YER[o.n]; yaz(X, { painYer: yer }); return nokta(yer) ? 'agri.nokta' : 'agri.gece'; },
      'agri.nokta': (X, o) => { yaz(X, { painGece: o.n ? 0 : 1 }); if (o.n) return son(X); }, 'agri.gece': (X, o) => { yaz(X, { painGece: o.n ? 0 : 1 }); if (o.n) return son(X); },
      'dur.kosu': (X, o) => { const s = X.S.durSon; if (!s) return; if (o.n) { const ne = s.ne; dur(X, ne); return ['belirti', 'nefes'].includes(ne) ? 'hasta.ilkkosu.acil' : 'dur.kosu.evet'; } s.son = X.E.k.v.kosu; if (--s.kalan <= 0) delete X.S.durSon; },
      'hasta.ilkkosu': (X, o) => { olay(X, 'ilkkosu'); if (o.n) dur(X, 'belirti'); },
      'dur.sor': (X, o) => { if (X.S.dur) X.S.dur.sor = X.d; }, 'dur.sor.izin': (X, o) => { if (X.S.dur) X.S.dur.sor = X.d; },
      'k.dur': (X, o) => { if (!o.n) durBitti(X); }, 'k.agri.artan': X => durBitti(X),
      'duzen.tur.nefes': (X, o, K) => { if (o.n) dur(X, 'nefes'); else K.niyet = { ne: 'tur' }; },
    },
    gir: {
      'neden.hasta': X => { if (!gun(X).ill || gun(X).ill === 'no') yaz(X, { belirsiz: 'hasta', ill: null }); }, 'neden.agri': X => { if (!(+gun(X).pain > 0)) yaz(X, { belirsiz: 'agri', pain: null }); }, 'nabiz.hasta': X => { if (!gun(X).ill) yaz(X, { belirsiz: 'belki' }); }, 'nabiz.belli': X => yaz(X, { belirsiz: 'belki' }),
      'neden.acil': X => dur(X, 'belirti'), 'agri.gece.evet': X => dur(X, 'dinlenirken'), 'ara.doktor': X => dur(X, 'doktor'), 'dur.sor.evet': X => durBitti(X),
      'agri.gecti': X => { const s = X.S.dur; if (s && s.ne === 'artan' && String(g(X, 1).pain) === '0') durBitti(X); },
      'agri.uzun': X => olay(X, 'soyle.uzun'), 'agri.donen': X => olay(X, 'soyle.donen'),
      'bugun.yorgun': X => yaz(X, { state: 'tired' }), 'bugun.dinlen': X => yaz(X, { state: 'stop' }),
    },
    // Ağrı cevabından sonra önce eksik kalan yer ve dinlenirken sorusu gelir
    yon: {
      'hasta.ates': X => hastaGun(X) >= 3 ? 'hasta.uzun' : null, 'k.dur.bitti': X => E.serbest(X.S) ? 'k.gunluk.dur' : null,
      ...Object.fromEntries(['agri.hafif', 'agri.artiyor', 'agri.topal'].map(q => [q, X => eksik(X) || (q === 'agri.topal' ? null : uzunYa(X))])),
      'agri.yer': X => eksik(X) || son(X),
    },
    soz: { 'neden.hasta': (X, v) => /^dun\.hasta|^gun\.|^neden\./.test(X.E.k?.q || '') && X.E.k.ac?.includes(0) ? [1] : null },
    veri: {
      'hasta.uzun': X => ({ n: SAY(hastaGun(X)) }),
      'k.gunluk.dur': () => ({ dk: AY.durDk }), 'k.dur.bitti': X => ({ ...C.ilkGun(X.A, X.d + 1), dk: AY.durDk }),
    },
    // ---- Kheiron'un kendi kartları ----
    kart: [
      [1, X => X.S.dur ? { q: X.S.dur.ne === 'artan' ? 'k.agri.artan' : 'k.dur' } : null],
      [2, (X, K) => X.S.durSon && X.S.durSon.d === X.d && !(K && ['k.dur.bitti', 'k.gunluk.dur'].includes(K.q)) ? { q: 'k.dur.bitti' } : null],
      // uzayan ve dönen ağrı: beklemenin başında bir kez, sürerse haftada bir söylenir
      [8, (X, K) => { if (K || X.S.dur) return null; const J = E.gunluk(X.A, X.J), b = +gun({ J, d: X.d }).pain >= 2 ? null : E.agriBekle(X.A, J, C.BEKLE); const q = b && (b.donen ? 'k.agri.donen' : b.uzun ? 'k.agri.uzun' : null); if (!q || olaylar(X, 'kart.' + q, 7).length) return null; olay(X, 'kart.' + q); return { q }; }],
    ],
  });
  Object.assign(E, { dur, durBitti, agri, eksik, hastaSonrasi });
  if (typeof module !== 'undefined') module.exports = E;
})(this);

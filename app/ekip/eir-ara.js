// Ara hâli: S.ara = {d, at, neden: 'mola' | 'hasta' | 'agri', sessiz, sor, tekrar, kos}. Sürerken plan, hatırlatma ve dönüş dışında soru yoktur.
// Mola koşu kaydıyla kendiliğinden biter; hastalık ve ağrıyla başlayan ara, dönüş sorusu cevaplanmadan bitmez.
(function (root) {
  const E = root.EKIP ? root.EKIP.eir : require('./eir.js'), { say: SAY } = root.EKIP ? root.EKIP.eirEk : require('./eir-ek.js'), { AY, gun, yaz, olay, olaylar, sorular, sorali, kosular } = E, HR = 36e5; let C = null;
  E.kurunca(c => { C = c; });
  const sonK = X => { const L = C.sozlu(X.A).runs.filter(r => r.t <= X.A.now); return L.length ? Math.max(...L.map(r => C.lday(r.t))) : null; }; // "koştum" denen koşu da sayılır
  function basla(X, neden, ek = {}) { if (X.S.dur) return; X.S.ara = { d: X.d, at: X.A.now, neden, ...ek }; olay(X, 'ara', { neden, gun: 400 }); }
  // Son 28 günün en yeni hastalık ya da ağrı kaydı, "geçti" denmediyse
  function acikHal(X) { let h = null, a = null; for (let i = 28; i >= 0; i--) { const g = gun(X, X.d - i); if (g.ill || g.belirsiz === 'hasta') h = g.ill === 'no' ? null : X.d - i; if (g.pain != null || g.belirsiz === 'agri') a = +g.pain > 0 || g.belirsiz === 'agri' ? X.d - i : null; } return h == null && a == null ? null : (a ?? -1) >= (h ?? -1) ? 'agri' : 'hasta'; }
  const bitir = X => { const a = X.S.ara; delete X.S.ara; const o = X.E.olay.filter(o => o.ne === 'ara').at(-1); if (a && o) o.son = X.d; };
  const erteleSoru = (X, neden) => { if (!X.S.ara) basla(X, neden || acikHal(X) || 'mola'); const s = X.S.ara; if (!s) return; if (neden) s.neden = neden; delete s.kos; if (s.neden !== 'mola') s.tekrar = X.d + AY.ara.tekrar; };
  const soruldu = X => { const s = X.S.ara; if (!s) return; if (s.tekrar != null) delete s.tekrar; else if (!s.kos) s.sor = (s.sor || 0) + 1; else if (++s.kos > 3) delete s.kos; }; // arada koşana üç sabah sorulur; // yedi gün sonraki yineleme 14, 28 ve 56. günün sayısına girmez
  const agriDon = X => (X.S.ara ? X.S.ara.neden : acikHal(X)) === 'agri' || acikHal(X) === 'agri';

  // ---- Ne zaman sorulur ----
  function araSor(X) {
    if (X.S.dur || X.S.ara || X.h >= 14) return null; const k = sonK(X); if (k == null || (C.goalContext(X.A)?.left ?? 99) <= 14) return null; const n = X.d - k, ar = C.aralik(X.A) || 0;
    if (n < Math.max(AY.ara.sor, 1.5 * ar)) return null; const bos = new Set((X.A.adv || []).filter(a => !['rest', 'done'].includes(a.kind)).map(a => C.lday(a.d + 12 * HR)).filter(d => d > k && d < X.d)).size; if (bos < AY.ara.bos) return null;
    if (sorali(X, /^ara\.sor/) < (olaylar(X, 'arahayir').length >= 2 ? AY.ara.seyrek : AY.ara.sik)) return null; return { q: acikHal(X) ? 'ara.sor.hasta' : 'ara.sor', tur: 'neden' };
  }
  function donSor(X) {
    const s = X.S.ara; if (!s || X.S.dur) return null; const q = s.neden === 'agri' ? 'ara.don.agri' : s.kos ? 'ara.don.evet' : s.neden === 'hasta' ? 'ara.sor.hasta' : 'ara.don';
    if (s.kos || s.tekrar != null && X.d >= s.tekrar) return { q, tur: 'saglik' }; if (s.tekrar != null) return null;
    const i = (AY.ara.don.findIndex(g => X.d - s.d < g) + 4) % 4; return i && (s.sor || 0) < i ? { q, tur: 'saglik' } : null; // 14, 28 ve 56. gün
  }
  // "Ara mı veriyorsun" cevapsız kaldı: bir hafta soru yok, haftada tek kolay koşu
  const cevapsiz = (X, S = X.E.soru) => { const s = S.filter(s => /^ara\.sor/.test(s.q)).at(-1), k = sonK(X); return !!s && s.a == null && s.d < X.d && (k == null || k < s.d) ? X.d - s.d : null; };
  const suskun = X => { const n = cevapsiz(X); return !!n && n <= 7; };

  // Cevapsız 14 gün: son koşudan ve hiç cevaplanmayan ara sorusundan, ya da ateşli hastalık ve artan ağrıdan bu yana
  function sessiz(X) {
    if (X.S.ara || X.S.dur) return; const k = sonK(X), ses = Math.max(k ?? -1, ...X.E.soru.filter(s => s.a >= 0).map(s => s.d)), J = X.J; let h = null; for (let i = AY.sessiz + 7; i >= AY.sessiz; i--) { const g = J['day' + (X.d - i)] || {}; if (g.ill === 'down' || g.belirsiz === 'hasta') h = ['hasta', X.d - i]; else if (+g.pain >= 2 || g.belirsiz === 'agri') h = ['agri', X.d - i]; }
    if (h && ses <= h[1] && ![...Array(X.d - h[1]).keys()].some(i => { const g = J['day' + (h[1] + 1 + i)] || {}; return g.ill || g.pain != null || g.belirsiz; })) return basla(X, h[0], { sessiz: 1 });
    if (k != null && X.d - k >= Math.max(AY.sessiz, 1.5 * (C.aralik(X.A) || 0)) && cevapsiz(X) && ses < X.E.soru.filter(s => /^ara\.sor/.test(s.q)).at(-1).d) basla(X, acikHal(X) || 'mola', { sessiz: 1 });
  }
  function kosuldu(X) { const s = X.S.ara; if (!s) return; const r = kosular(X.A).at(-1); if (!r || r.t + r.time * 1e3 <= s.at) return; if (s.neden !== 'mola') { if (r.t > (s.sonKos || 0)) { s.kos = 1; s.sonKos = r.t; } return; } bitir(X); olay(X, 'donus'); }

  const araV = X => { const k = sonK(X), g = k == null ? 0 : X.d - k; return { g, ara: g < 14 ? (g === 7 ? 'bir hafta' : SAY(g).replace(/^\d+$/, x => x) + ' gün') : g < 56 ? SAY(Math.round(g / 7)) + ' hafta' : SAY(Math.round(g / 30)) + ' ay' }; };
  E.NIYET.donus = X => { const v = araV(X); if (v.g < 10) return null; const P = C.weekPlan(X.A), s = P.ses.find(s => !s.done && s.km > 0); if (!s && v.g < 15) return null; return E.kartKoy(X, 'k.donus', { ...v, dk: s ? Math.round(s.km * (P.minutes || 6.5) / 5) * 5 : null }); };
  function don(X, K) { const v = acikHal(X); if (v) { if (gun(X).ill == null) yaz(X, { ill: 'no' }); if (gun(X).pain == null) yaz(X, { pain: '0' }); } bitir(X); olay(X, 'donus'); K.niyet = { ne: 'donus' }; }
  E.ekle({
    soru: [
      [1.5, donSor], [9.5, araSor],
      [13, X => { const o = olaylar(X, 'donus', 14).at(-1); if (!o || X.h >= 14 || C.dowOf(X.d) !== 0 || E.pzt(o.d) !== X.d - 7 || sorular(X, 'hafta.donus', 14).length) return null; return kosular(X.A).filter(r => C.lday(r.t) >= X.d - 7 && C.lday(r.t) < X.d).length >= Math.min(2, X.A.wkN) ? { q: 'hafta.donus', tur: 'olagan' } : null; }],
    ],
    sus: [X => X.S.ara ? /^(ara\.|dur\.)/ : suskun(X) ? 'saglik' : null],
    etki: [(x, A, d) => {
      if (A.prefs.ara) { x.yok = 1; return; } const e = A.prefs.eir; if (!e || !e.soru || !cevapsiz({ A, d, E: { soru: e.soru } })) return; const h0 = x.hafta;
      x.hafta = (ses, o, kolay) => { let n = h0 ? h0(ses, o, kolay) || 0 : 0; const L = ses.filter(s => !s.done && !s.ek), tut = L.find(s => ['easy', 'rec'].includes(s.k)) || L[0]; for (const s of L) if (s !== tut) { ses.splice(ses.indexOf(s), 1); n++; } if (tut && C.HARD.includes(tut.k)) kolay(tut); return n; };
    }],
    sec: {
      'ara.sebep': (X, o) => { if (o.n === 1) basla(X, 'hasta', { tekrar: X.d + AY.ara.tekrar }); else if (o.n === 2) basla(X, 'agri', { tekrar: X.d + AY.ara.tekrar }); },
      'ara.sor.hasta': (X, o) => { if (!o.n && agriDon(X)) return 'ara.don.agri'; }, 'ara.don.evet': (X, o) => { if (!o.n) return agriDon(X) ? 'ara.don.agri' : undefined; erteleSoru(X, o.n === 1 ? 'agri' : 'hasta'); },
    },
    gir: {
      'ara.verdi': X => { if (!X.S.ara) basla(X, 'mola'); },
      'ara.don': soruldu, 'ara.sor.hasta': soruldu, 'ara.don.agri': soruldu,
      'ara.hayir': X => olay(X, 'arahayir'), 'ara.don.tamam': don, 'ara.don.hayir': X => erteleSoru(X), 'ara.don.agri.hayir': X => erteleSoru(X, 'agri'),
    },
    yon: { 'neden.agri.son': X => X.S.ara ? 'ara.agri' : null },
    soz: { 'ara.don.hayir': X => X.S.ara && X.S.ara.neden === 'mola' && X.d - X.S.ara.d >= AY.ara.don[2] ? [0] : null, 'k.donus': (X, v) => v.g >= 15 ? null : [1] },
    kart: [[1.5, X => X.S.ara ? { q: 'k.ara', hep: 1 } : null]],
    bak: [kosuldu, sessiz],
  });
  // Ara olan hafta: düzenli hafta sayısını ne bozar ne ilerletir. w: haftanın pazartesi günü
  const araHafta = (A, w) => (A.prefs && A.prefs.eir && A.prefs.eir.olay || []).some(o => o.ne === 'ara' && o.d < w + 7 && (o.son ?? 1e9) >= w);
  Object.assign(E, { araHafta, acikHal, araBasla: basla });
  if (typeof module !== 'undefined') module.exports = E;
})(this);

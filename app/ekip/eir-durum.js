// "Başka bir şey var": yol, aşı, kan, zor gün, soru istememek. Koşucunun söylemesi gerekenler; Eir tahmin edip sormaz.
// Kayıt: S.yol koşu saatinin sorulmayacağı günler; S.eir.olay asi, kan, zorgun, sorma; S.eir.not 'yol' {bas, son, bos}.
(function (root) {
  const E = root.EKIP ? root.EKIP.eir : require('./eir.js'), { GUN, buyuk } = root.EKIP ? root.EKIP.eirEk : require('./eir-ek.js'), { AY, gun, yaz, olay, olaylar, sorali } = E; let C = null;
  E.kurunca(c => { C = c; });
  const dizi = (a, n) => Array.from({ length: n }, (_, i) => a + i), sert = X => { const P = C.weekPlan(X.A); return C.calendar(X.A, P).days.find(x => x.si != null && C.HARD.includes(x.k)); };
  // Bugünün koşusu ilgilendiren sebeple kayar; Kheiron ayrıca bir şey söylemiyorsa sessizdir
  const kay = (X, enErken) => E.kaydirQ(X, enErken ? { enErken } : {});
  const yolda = (X, days, bos) => { X.S.yol = [...new Set([...(X.S.yol || []).filter(d => d >= X.d), ...days])].sort((a, b) => a - b); X.E.not = X.E.not.filter(n => n.konu !== 'yolda'); X.E.not.push({ konu: 'yolda', deger: bos ? 'bos' : 'kolay', gunler: days, d: X.d }); };
  const yolBitti = X => { delete X.S.yol; X.E.not = X.E.not.filter(n => n.konu !== 'yolda'); };
  // Aşıdan ve kan bağışından sonraki sert koşu nereye geçti (Kheiron'un sözü için): önceki ve sonraki dizilim
  function asiKart(X) {
    if (E.serbest(X.S)) { olay(X, 'asi'); return null; } // sert koşu etki'deki sertten ile bekler
    const s0 = sert(X), t = X.d + AY.asi; if (!s0 || s0.d >= t) { olay(X, 'asi'); return null; } const H = E.hesap(X, { d: s0.d, enErken: t }); olay(X, 'asi');
    if (H && H.en) { E.uygula(X, E.kimlik(H), { yeni: H.en.d }); return E.kartKoy(X, 'k.asi', { ...E.bilgiV(X, H), ...E.yerV(X, H.en.d) }); } if (!H) return null; const b = E.birak(X, H); return E.kartKoy(X, b.q, { ...E.bilgiV(X, H), ...b.v });
  }
  Object.assign(E.NIYET, {
    yol: X => E.kartKoy(X, 'k.yol', {}), asi: asiKart, zorgun: X => { kay(X); return null; },
    kan: X => { const y = C.goalContext(X.A)?.left; kay(X); if (!X.E.olay.some(o => o.ne === 'bos' && o.d === X.d)) olay(X, 'bos'); return E.kartKoy(X, y != null && y > 0 && y <= 28 ? 'k.kan.yaris' : 'k.kan', {}); },
    gizli: (X, K, d) => E.NIYET.buhafta(X, K, d),
  });
  const kosuVar = X => { const y = C.calendar(X.A, C.weekPlan(X.A)).days[0]; return !!y && y.d === X.d && y.si != null; };
  E.ekle({
    etki: [(x, A, d) => {
      const S = A.prefs, O = S.eir && S.eir.olay || [], N = (S.eir && S.eir.not || []).filter(n => n.konu === 'yolda');
      x.yolda = new Set(S.yol || []); for (const n of N) if (n.deger === 'bos') x.bos.push(...n.gunler); else if (n.gunler.includes(d)) x.tavan = 30;
      for (const o of O) if (o.ne === 'asi') x.sertten = Math.max(x.sertten, o.d + AY.asi); else if (o.ne === 'kan' && d - o.d < AY.kan) x.zorlukla = 1;
      const kolayGun = new Set(N.filter(n => n.deger !== 'bos').flatMap(n => n.gunler)); if (!kolayGun.size) return;
      const h0 = x.hafta, pz = E.pzt(d); x.hafta = (ses, o, kolay) => { const n = h0 ? h0(ses, o, kolay) || 0 : 0; if (dizi(d, pz + 7 - d).every(k => kolayGun.has(k))) for (const s of ses) if (!s.done && C.HARD.includes(s.k)) { kolay(s); if (o.dakika) { s.km = Math.min(s.km, Math.round(30 / o.dakika * 10) / 10); s.text = o.kolay(s.km); } } return n; };
      x.sertYok = k => kolayGun.has(k);
    }],
    soru: [
      [8, X => { const n = E.not(X, 'yolda', n => n.firsat); return n && X.d - n.d >= 14 && sorali(X, 'yol.dondu') >= 14 ? { q: 'yol.dondu', tur: 'neden' } : null; }],
      [21, X => X.h < 14 && olaylar(X, 'zorgun', 14).length >= 4 && sorali(X, 'zorgun.uzun') >= 1e9 ? { q: 'zorgun.uzun', tur: 'saglik' } : null],
    ],
    dugme: {
      'durum.liste': (X, L) => L.filter(o => ![1, 5].includes(o.n) || kosuVar(X)),
      'yol.gunler': (X, L, ek, K) => [...dizi(X.d, 7).map((d, i) => ({ y: buyuk(GUN[C.dowOf(d)]), n: 10 + i, on: (K.v.gs || []).includes(d) ? 1 : 0, w: d, ad: 'gs' })), ...((K.v.gs || []).length ? [{ y: 'Tamam', n: 0, h: 'yol.kisa' }] : [])],
    },
    sec: {
      'yol': (X, o, K) => { if (o.n < 2) { yolda(X, dizi(X.d, o.n ? 7 : 2)); K.niyet = { ne: 'yol' }; } },
      'yol.gunler': (X, o, K) => { yolda(X, K.v.gs, 1); }, 'yol.dondu': (X, o) => { if (!o.n) yolBitti(X); },
    },
    gir: {
      'yol.firsat': (X, K) => { yolda(X, dizi(X.d, 14)); X.E.not.at(-1).firsat = 1; K.niyet = { ne: 'yol' }; }, 'asi.yok': (X, K) => { K.niyet = { ne: 'asi' }; }, 'asi.var': X => { olay(X, 'asi'); yaz(X, { ill: 'down', belirsiz: null }); },
      'kan': (X, K) => { olay(X, 'kan'); K.niyet = { ne: 'kan' }; }, 'zorgun': (X, K) => { olay(X, 'zorgun'); if (kosuVar(X)) E.neden(X, 'zor'); K.niyet = { ne: 'zorgun' }; }, 'sorma': X => olay(X, 'sorma'),
      'neden.gizli': (X, K) => { E.neden(X, 'gizli', E.hg(X, K)); K.niyet = { ne: 'gizli' }; },
    },
    bak: [X => { if (X.S.yol) { X.S.yol = X.S.yol.filter(d => d >= X.d); if (!X.S.yol.length) delete X.S.yol; } X.E.not = X.E.not.filter(n => n.konu !== 'yolda' || n.firsat || Math.max(...n.gunler) >= X.d); }],
  });
  // Tempo istenmeyen dönemde sert koşunun yazısı: tempo çıkar, eşikte nabız kalır, kısa tekrarlarda zorluk söylenir (k.tempo'nun sözü)
  const ZOR = ' ' + E.SOZ['k.tempo'].s.map(s => s.split(/(?<=\.)\s/).find(c => /iki üç sözcük/.test(c))).find(Boolean).replace(/, iki tekrar yeter/, '');
  function yazim(A, s) {
    if (!s.dose || !E.etki(A).zorlukla) return; const at = t => t.replace(/ (\(|)\d+:\d\d\/km(, |\)| ile)/g, (m, a, b) => b === ', ' ? ' (' : b === ' ile' ? '' : '').replace(/ (eşik|5K|VO2max) temposu(nda|)/g, '').replace(/ \(\)/g, '');
    s.text = at(s.text); s.say = at(s.say); if (s.k !== 'thr') { s.text += ZOR; s.say += ZOR; }
  }
  Object.assign(E, { yazim, yolBitti });
  if (typeof module !== 'undefined') module.exports = E;
})(this);

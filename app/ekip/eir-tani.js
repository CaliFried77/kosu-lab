// Tanıma soruları: her biri bir kez, yirmi altı hafta geri gelmez, cevabı tek bir şeyi değiştirir. Sırası öteki bütün sorulardan sonradır.
(function (root) {
  const E = root.EKIP ? root.EKIP.eir : require('./eir.js'), { GUN, buyuk } = root.EKIP ? root.EKIP.eirEk : require('./eir-ek.js'), { AY, sorular, kosular } = E, SERT = ['thr', 'int', 'spd'], TN = AY.tani; let C = null;
  E.kurunca(c => { C = c; });
  // soru: [not konusu, düğme sırasıyla yazılan değerler]; null hiçbir şey yazmaz
  const DEGER = {
    gun: ['gunsec', ['ici', 'son', null]], hava: ['hava', ['yagmur', 'soguk', 'ruzgar', 'sicak', 'hic']], olcu: ['olcu', ['km', 'sure', null]], sert: ['sertolcu', ['tempo', 'nabiz', 'his']], yer: ['zemin', ['yol', 'pist', 'patika', 'bant']], hatirlat: ['hatirlat', [1, 2, 'sabah', 'yok']],
    kotu: ['kotu', ['neden', 'kisa', 'rahat']], kuvvet: ['kuvvet', ['duzenli', 'ara', 'yok', 'onerme']], yeni: ['yeni', ['severim', 'ara', 'yok']], hafta: ['kotuhafta', ['kaldigim', 'hafif', null]], iyigelen: ['iyigelen', ['uyku', 'bos', 'hafif', 'is', null]],
  };
  const yaz = k => (X, o) => { const [konu, L] = DEGER[k], d = L[o.n]; X.E.not = X.E.not.filter(n => n.konu !== konu); if (d != null) E.notYaz(X, konu, d); }, bir = (X, w) => { E.notYaz(X, 'biri', 1, { w }); };
  const sertVar = X => { try { return C.weekPlan(X.A).ses.some(s => SERT.includes(s.k)); } catch (e) { return false; } }, uzunVar = X => { try { return C.weekPlan(X.A).ses.some(s => s.k === 'long'); } catch (e) { return false; } };
  const KOSUL = { olcu: uzunVar, sert: sertVar, yaris: X => !X.S.goalT, hatirlat: X => (X.S.notif ?? 'auto') === 'auto', biri: X => X.A.wkN >= 2 }, SIRA = ['gun', 'hava', 'biri', 'sert', 'olcu', 'kotu', 'hatirlat', 'yer', 'kuvvet', 'yaris', 'yeni', 'hafta'];
  function taniSoru(X) {
    const t = X.S.eirTan; if (!t || X.d - t.d < TN.once || t.kalan && t.kalan.length || E.yarisYakin(X)) return null;
    const k = SIRA.find(k => !sorular(X, 'tani.' + k, TN.gun).length && !(X.S.eirSus || []).includes('tani.' + k) && !E.silindi(X, 'tani.' + k) && (!KOSUL[k] || KOSUL[k](X))); return k ? { q: 'tani.' + k, tur: 'olagan', grup: 'tani' } : null;
  }
  // Kötü dönemden iyi çıkan: önceki dört haftada en az üç yorgun, hasta ya da ağrılı gün, son iki haftada hiç yok ve koşular yerinde
  function iyiSoru(X) {
    if (sorular(X, 'tani.iyigelen', TN.gun).length) return null; const kotu = k => { const g = X.J['day' + k] || {}; return ['tired', 'stop'].includes(g.state) || +g.pain > 0 || ['up', 'down'].includes(g.ill); }, say = (a, b) => { let n = 0; for (let k = X.d - a; k <= X.d - b; k++) n += kotu(k); return n; };
    return say(42, 14) >= TN.kotu && !say(13, 0) && new Set(kosular(X.A).filter(r => X.d - C.lday(r.t) <= 14).map(r => C.lday(r.t))).size >= 2 * X.A.wkN - 1 ? { q: 'tani.iyigelen', tur: 'olagan', grup: 'tani' } : null;
  }
  const gunler = X => (X.E.k && X.E.k.yol.at(-1) || [])[1] === 1 ? [5, 6] : [0, 1, 2, 3, 4];
  // Kötü haftadan sonra ilk koşu hafif: koşucunun olağan günlerinden bugün ya da sonraki ilk gün geçene kadar sert koşu yok
  const ilkGun = (A, d) => { const n = Array(7).fill(0); const K = new Set(kosular(A).map(r => C.lday(r.t))); for (const k of K) if (d - k <= 56) n[C.dowOf(k)]++; for (let i = 0; i < 7; i++) if (n[C.dowOf(d + i)] >= 3 && !K.has(d + i - 1)) return d + i; return d; };
  const kotuHafta = (A, d) => { const hf = E.pzt(d), K = [...new Set(kosular(A).map(r => C.lday(r.t)))]; return K.some(k => k < hf - 7) && K.filter(k => k >= hf - 7 && k < hf).length <= A.wkN / 2 && !K.some(k => k >= hf); };
  E.ekle({
    soru: [[30, iyiSoru], [31, taniSoru]],
    sec: { ...Object.fromEntries(Object.keys(DEGER).map(k => ['tani.' + k, yaz(k)])), 'tani.biri': (X, o) => { if (o.n === 2) X.E.not = X.E.not.filter(n => n.konu !== 'biri'); }, 'tani.biri.gun': (X, o) => bir(X, o.n) },
    dugme: { 'tani.biri.gun': X => gunler(X).map(w => ({ y: buyuk(GUN[w]), n: w, h: 'tesekkur' })) },
    soz: { 'tesekkur': X => { const y = X.E.k && X.E.k.yol.at(-1); return y && (y[0].startsWith('hava.') || /^(Hayır|Böyle iyi|Fark etmez|Bilmiyorum|Sen seç|Hatırlatma istemiyorum|Bana önerme)/.test(y[2])) ? [2] : null; } },
    etki: [(x, A, d) => {
      const N = (A.prefs.eir && A.prefs.eir.not) || [], b = k => (N.find(n => n.konu === k) || {}).deger, s = b('sertolcu'), z = b('zemin'); x.gunsec = b('gunsec'); x.hava = b('hava'); x.sure = b('olcu') === 'sure'; x.hatirlat = b('hatirlat'); x.kuvvetYok = ['duzenli', 'onerme'].includes(b('kuvvet')); x.bant = z === 'bant';
      if (s === 'his') x.zorlukla = 1; if (s === 'nabiz' || z === 'patika') x.temposuz = 1; if (b('yeni') === 'severim') x.cesit = 1; const g = N.find(n => n.konu === 'biri'); if (g) x.biri = g.w; if (b('kotuhafta') === 'hafif' && kotuHafta(A, d)) x.sertten = Math.max(x.sertten, ilkGun(A, d) + 1);
    }],
    // Kötü koşudan sonra rahat bırakılmak isteyene ertesi gün ağrı ve hastalık dışında soru yok
    sus: [X => { if ((E.not(X, 'kotu') || {}).deger !== 'rahat') return null; const r = kosular(X.A).at(-1); return r && X.d - C.lday(r.t) <= 1 && +(X.J['run' + r.id] || {}).effort >= 7 ? /^(hasta|agri|dur|hava|kosu|tarama|agir)/ : null; }],
  });
  if (typeof module !== 'undefined') module.exports = E;
})(this);

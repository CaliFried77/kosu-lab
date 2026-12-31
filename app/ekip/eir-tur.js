// Birkaç haftalık değişiklikler: koşular kısalır, sert koşu başka biçimde yazılır, saat değişir. Not (S.eir.not) konu 'tur' {deger, bas, son, dk?, sa?}; süresi dolunca plan kendiliğinden eskisine döner.
// Yükü yalnız azaltır ya da aynı tutar. Haftayı coach.js kurar; burada kurulan oturumun türü, uzunluğu ve yazısı değişir.
(function (root) {
  const E = root.EKIP ? root.EKIP.eir : require('./eir.js'), { AY, olaylar, sorular, sorali, kosular } = E, SERT = ['thr', 'int', 'spd'], TR = AY.tur; let C = null;
  E.kurunca(c => { C = c; });
  const turNot = (S, d) => ((S.eir && S.eir.not) || []).filter(n => n.konu === 'tur' && d >= n.bas && d < n.son), turYaz = (X, deger, gun, ek = {}) => { X.E.not = X.E.not.filter(n => n.konu !== 'tur'); X.E.not.push({ konu: 'tur', deger, d: X.d, bas: X.d, son: X.d + gun, ...ek }); };
  const kisaDk = X => { const S = C.snapAt(X.A, C.ldayT(E.pzt(X.d) + 7) + 8 * 36e5), P = [C.weekPlan(X.A), C.weekPlan(S)], m = P[0].minutes, k = P.flatMap(p => p.ses).filter(s => !s.done && !s.opt && ['easy', 'rec'].includes(s.k)).map(s => s.km * m); if (!m || !k.length) return null; const t = Math.max(...k), dk = Math.max(TR.enAz, Math.floor(t * TR.kisa / 5) * 5); return dk <= t - 3 ? dk : null; }; // kolay koşu zaten kısaysa seçenek çıkmaz

  // ---- Sert koşunun yazısı: aynı iş, başka biçim. s.text ve s.say'i coach.js fitSession yazar, burada tekrar sayısı, süresi ve arası değişir ----
  const BIRIM = { thr: ['8 dk', '8 dakika', 8], int: ['3 dk', '3 dakika', 3], spd: ['1 km', '1 kilometre', 1] };
  // yeni: {n, t: '4 dk', s: '4 dakika', ara: dk} | {tek: '20 dk', s} | {dizi: [1, 2, 3, 2, 1]}
  function bicim(s, y) {
    const [t, say] = BIRIM[s.k], ara = q => q.replace(/, aralarda 2 (dk|dakika) (çok yavaş koşu|çok yavaşla)/, (m, b, c) => y.tek || y.n === 1 ? '' : ', aralarda ' + (y.ara || 2) + ' ' + b + ' ' + c);
    s.text = ara(s.text.replace(new RegExp('\\d+ × ' + t), y.dizi ? y.dizi.join('-') + ' dk' : y.tek || (y.n > 1 ? y.n + ' × ' : '') + y.t)); if (s.say) s.say = ara(s.say.replace(new RegExp('\\d+ kez ' + say), y.dizi ? 'sırayla ' + y.dizi.slice(0, -1).join(', ') + ' ve ' + y.dizi.at(-1) + ' dakika' : y.tek ? y.s : (y.n > 1 ? y.n + ' kez ' : 'bir kez ') + y.s));
  }
  // Haftadan haftaya değişen biçim; toplam sert süre aynı ya da biraz az
  function baska(k, n, i) {
    if (k === 'thr') return i % 2 ? { tek: Math.min(20, n * 7) + ' dk', s: Math.min(20, n * 7) + ' dakika' } : { n: n * 2, t: '4 dk', s: '4 dakika', ara: 1 };
    if (k === 'int') { const D = { 2: [1, 2, 2, 1], 3: [1, 2, 3, 2, 1], 4: [1, 2, 3, 3, 2, 1] }[n]; return i % 2 && D ? { dizi: D } : { n: n * 3, t: '1 dk', s: '1 dakika', ara: 1 }; }
    return i % 2 ? { n: Math.floor(n * 2.5), t: '400 m', s: '400 metre', ara: 1 } : { n: n * 2, t: '500 m', s: '500 metre', ara: 1 };
  }
  const KISA = { thr: { t: '4 dk', s: '4 dakika', ara: 3 }, int: { t: '2 dk', s: '2 dakika', ara: 3 }, spd: { t: '500 m', s: '500 metre', ara: 3 } };
  const once = E.yazim;
  function yazim(A, s) {
    const d = C.lday(A.now), n = turNot(A.prefs, d)[0]; if (n && s.dose) { const w = Math.floor((E.pzt(d) - E.pzt(n.bas)) / 7), c = s.dose.count; if (n.deger === 'cesit') bicim(s, baska(s.k, c, w)); else if (n.deger === 'nefes') bicim(s, { n: c, ...KISA[s.k] }); else if (n.deger === 'buyuk') bicim(s, { n: Math.min(c, 1 + w), t: BIRIM[s.k][0], s: BIRIM[s.k][1] }); }
    const x = E.etki(A); if (s.dose && !n && x.cesit) { const w = Math.floor(E.pzt(d) / 7); if (w % 2) bicim(s, baska(s.k, s.dose.count, w >> 1)); } // yeni tür seven: iki haftada bir başka biçim
    if (s.dose && x.temposuz && s.k === 'thr') { const at = t => t.replace(/ \((\d+:\d\d\/km), /, ' (').replace(/ \d+:\d\d\/km ile/, ''); s.text = at(s.text); s.say = at(s.say); } // eşikte nabız kalır, tempo çıkar
    once(A, s);
  }

  // ---- "Ne değişse kolaylaşır?" ----
  const DILIM = [[4, 11, 7], [11, 16, 12], [16, 21, 19], [21, 28, 21]], saatKi = (X, i) => { const [a, b, y] = DILIM[i], L = kosular(X.A).slice(-60).map(r => C.hourOf(r)).filter(Number.isFinite).map(h => h < 4 ? h + 24 : h).filter(h => h >= a && h < b).sort((p, q) => p - q); return (L.length >= 3 ? L[L.length >> 1] : y) % 24; };
  const sertVar = X => { try { return C.weekPlan(X.A).ses.some(s => SERT.includes(s.k)) || C.weekPlan(C.snapAt(X.A, C.ldayT(E.pzt(X.d) + 7) + 8 * 36e5)).ses.some(s => SERT.includes(s.k)); } catch (e) { return false; } };
  E.NIYET.alt = (X, K) => {
    const a = K.alt, T = TR.gun; if (a === 0) { const dk = kisaDk(X); if (!dk) return null; turYaz(X, 'kisa', T, { dk }); return E.kartKoy(X, 'k.alt.kisa', { dk }); } if (a === 1) { turYaz(X, 'cesit', T); return E.kartKoy(X, 'k.alt.cesit', {}); }
    if (a === 3) { turYaz(X, 'hafif', TR.hafif); return E.kartKoy(X, 'k.alt.hafif', {}); } const sa = saatKi(X, K.sa); turYaz(X, 'saat', T, { sa }); return E.kartKoy(X, 'k.alt.saat', { saat: String(sa).padStart(2, '0') + ':00' });
  };
  // ---- "Sert koşularda zor gelen ne?" ve uzun koşu ----
  const TUR = { tempo: ['tempo', 'k.tur.tempo', 'temposuz sert koşuyu'], nefes: ['nefes', 'k.tur.nefes', 'kısa tekrarları'], sikici: ['cesit', 'k.tur.sikici', 'farklı koşuları'], buyuk: ['buyuk', 'k.tur.buyuk', 'az tekrarla başlamayı'], istemiyor: ['istemiyor', 'k.tur.istemiyor', null], uzun: ['uzun', 'k.tur.uzun', 'daha kısa uzun koşuyu'], kisa: ['kisa', '', 'daha kısa koşuları'] };
  E.NIYET.tur = (X, K) => {
    const [deger, q] = TUR[K.tur]; if (K.tur === 'uzun') { const P = C.weekPlan(C.snapAt(X.A, C.ldayT(E.pzt(X.d) + 7) + 8 * 36e5)), s = P.ses.find(s => s.k === 'long') || C.weekPlan(X.A).ses.find(s => s.k === 'long'); if (!s || !P.minutes) return null; const dk = Math.floor(s.km * P.minutes * TR.uzunPay / 5) * 5; turYaz(X, deger, TR.gun, { dk, ad: K.tur }); return E.kartKoy(X, q, { dk }); }
    turYaz(X, deger, TR.gun, { ad: K.tur }); X.E.not = X.E.not.filter(n => n.konu !== 'zor'); if (K.tur === 'tempo' || K.tur === 'buyuk') X.E.not.push({ konu: 'zor', deger: K.tur, d: X.d, son: X.d + TR.gun }); return E.kartKoy(X, q, {});
  };
  // Dört hafta dolunca nasıl gittiği sorulur; o türden dört koşu yazıldıysa
  const biten = X => X.E.not.find(n => n.konu === 'tur' && TUR[n.ad || n.deger] && TUR[n.ad || n.deger][2] && X.d >= n.son && !n.kal);
  function bittiSoru(X) {
    const n = biten(X); if (!n || X.h >= 14 || E.yarisYakin(X)) return null; const g = n.deger === 'uzun' ? k => k === 'long' : n.deger === 'kisa' ? k => k === 'easy' || k === 'rec' : k => SERT.includes(k), F = E.firsat(X).filter(f => f.d >= n.bas && f.d < n.son && g(f.k)).slice(-4), y = F.filter(f => f.oldu).length;
    return F.length === 4 && y ? { q: 'deneme.bitti', tur: 'olagan', grup: 'duzen', konu: 'deneme', v: { deneme: TUR[n.ad || n.deger][2], nSay: y, tn: 1 } } : null;
  }
  const dene = E.NIYET.deneme; E.NIYET.deneme = (X, K) => {
    if (!K.v.tn) return dene(X, K); const n = biten(X); if (!n) return null; if (K.den) { X.E.not = X.E.not.filter(m => m !== n && m.konu !== 'zor'); return E.kartKoy(X, 'k.deneme.geri', {}); }
    if (['buyuk', 'uzun'].includes(n.deger)) X.E.not = X.E.not.filter(m => m !== n); else { n.son = X.d + 3650; n.kal = 1; } const z = E.not(X, 'zor'); if (z) z.son = X.d + 3650; return E.kartKoy(X, 'k.deneme.kalsin', {}); // tekrar sayısı ve uzun koşu zaten büyüyerek eskisine ulaştı
  };
  const secT = (q, i) => { const L = q === 'duzen.tur.uzun' ? ['uzun', 'uzun', 'uzun', 'uzun', null] : ['tempo', 'nefes', 'sikici', 'buyuk', 'istemiyor', null]; return L[i]; }, tur = q => (X, o, K) => { const t = secT(q, o.n); if (!t) return; K.tur = t; if (t !== 'nefes') K.niyet = { ne: 'tur' }; };

  function altSoru(X) {
    if (X.h >= 14 || turNot(X.S, X.d).length || E.yarisYakin(X) || olaylar(X, 'usen', TR.gun).filter(o => !o.is).length < 3) return null; const s = sorular(X, 'usen.alt').at(-1); if (s && X.d - s.d < (s.a === 4 || s.a == null ? TR.gun : TR.yineleme)) return null; return { q: 'usen.alt', tur: 'olagan', grup: 'duzen' };
  }
  E.ekle({
    soru: [[12.05, altSoru], [12.3, bittiSoru]],
    dugme: { 'deneme.bitti': (X, L, ek, K) => K.v.tn ? L.slice(0, 2) : L, 'usen.alt': (X, L) => L.filter(o => o.n === 0 ? kisaDk(X) : o.n !== 1 || sertVar(X)) },
    sec: { ...Object.fromEntries(['duzen.tur', 'duzen.tur.neden', 'duzen.tur.uzun'].map(q => [q, tur(q)])), 'usen.alt': (X, o, K) => { if (o.n === 4) return; K.alt = o.n; if (o.n !== 2) K.niyet = { ne: 'alt' }; }, 'usen.alt.saat': (X, o, K) => { K.sa = o.n; K.niyet = { ne: 'alt' }; } },
    etki: [(x, A, d) => {
      const n = turNot(A.prefs, d)[0]; if (!n) return; if (n.deger === 'saat') { x.saatHep = n.sa; return; } if (n.deger === 'tempo') { x.zorlukla = 1; return; } const w = Math.floor((E.pzt(d) - E.pzt(n.bas)) / 7), h0 = x.hafta;
      x.hafta = (ses, o, kolay) => { const kes = (s, dk) => { const km = o.dakika ? Math.round(dk / o.dakika * 10) / 10 : s.km; if (km < s.km) { s.km = km; s.text = s.k === 'long' ? o.uzun(km) : o.kolay(km); } };
        for (const s of ses) { if (s.done) continue; const sert = SERT.includes(s.k); if (n.deger === 'kisa' && !sert && s.k !== 'long') kes(s, n.dk); if (n.deger === 'hafif') { if (s.k !== 'easy' && s.k !== 'rec') kolay(s); s.km = Math.round(Math.max(Math.min(3, s.km), s.km * TR.hafifPay) * 10) / 10; s.text = o.kolay(s.km); } if (n.deger === 'istemiyor' && sert) kolay(s); if (n.deger === 'uzun' && s.k === 'long') kes(s, n.dk * 1.1 ** w); }
        return h0 ? h0(ses, o, kolay) || 0 : 0; };
    }],
    bak: [X => { X.E.not = X.E.not.filter(n => n.konu !== 'tur' || n.son > X.d || X.d < n.son + 14 && biten(X) === n); }],
  });
  Object.assign(E, { yazim, turNot, turYaz });
  if (typeof module !== 'undefined') module.exports = E;
})(this);

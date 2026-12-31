// Eir düzeni sezer: hep kaçan gün, üst üste "yalnız bu hafta", kapalı günde koşmak, hiç koşulmayan gün, denenen yeni gün.
// Sezgi yalnız soru doğurur, planı koşucunun cevabı değiştirir. Tek istisna (karar 11): düzen sorusu iki kez cevapsız kalırsa Kheiron günü bir kez kendisi değiştirir.
// Not (S.eir.not): 'gun' kapalı gün, 'yer' koşunun seçilen günü (deneme: bu güne deneniyor), 'buara' iki hafta kısa ve kolay gün, 'rast' {ad} on iki hafta sorma, 'saat' {sa}.
(function (root) {
  const E = root.EKIP ? root.EKIP.eir : require('./eir.js'), { GUN, buyuk } = root.EKIP ? root.EKIP.eirEk : require('./eir-ek.js'), { AY, gun, olay, olaylar, sorular, sorali, kosular } = E, SERT = ['thr', 'int', 'spd'], HARD = [...SERT, 'long'], DZ = AY.duzen, HR = 36e5; let C = null;
  E.kurunca(c => { C = c; });
  // Planda koşu olan geçmiş günler (A.adv), en yenisi sonda: {d, w, k, oldu, ertesi}. Kheiron'un kaldırdığı, ağrılı, hasta, yolda, ara ve yarış günleri sayılmaz;
  // planda olmayan bir güne koşulan koşu haftanın kaçan koşusunun yerine geçer
  function firsat(X, son = DZ.gun) {
    if (X.frs) return X.frs.filter(f => X.d - f.d <= son); const A = C.sozlu(X.A), K = new Set(A.runs.filter(r => r.t <= X.A.now).map(r => C.lday(r.t))), P = new Map(), J = E.gunluk(X.A, X.J), O = X.E.olay;
    for (const a of X.A.adv || []) { const d = C.lday(a.d + 12 * HR); if (d < X.d) P.set(d, ['rest', 'done'].includes(a.kind) ? null : a.kind); }
    const yaris = X.S.goalT ? C.lday(Date.parse(X.S.goalT + 'T12:00:00+03:00')) : null, haric = d => { const g = J['day' + d] || {}, n = O.find(o => o.ne === 'neden' && o.d === d); return ['up', 'down'].includes(g.ill) || +g.pain > 0 || g.belirsiz || ['stop', 'tired'].includes(g.state) || ['ill', 'pain'].includes(g.miss) || yaris != null && Math.abs(d - yaris) <= 1 || O.some(o => ['tehlike', 'asi', 'kan', 'zorgun'].includes(o.ne) && o.d === d || o.ne === 'ara' && o.d <= d && (o.son ?? 1e9) >= d || ['bos', 'dus', 'tasi'].includes(o.ne) && o.d === d) || n && (n.hafta || ['hasta', 'hava', 'zor'].includes(n.n)); };
    const L = [...P].filter(([, k]) => k).sort((a, b) => a[0] - b[0]).map(([d, k]) => ({ d, w: C.dowOf(d), k, oldu: K.has(d) })), bos = [...K].filter(d => !P.get(d)), al = new Set();
    for (const f of L) if (!f.oldu) { f.ertesi = K.has(f.d + 1); const y = bos.find(d => !al.has(d) && d > f.d && E.pzt(d) === E.pzt(f.d)); if (y != null) { al.add(y); f.baska = 1; } }
    X.frs = L.filter(f => f.oldu || !haric(f.d)); return X.frs.filter(f => X.d - f.d <= son);
  }
  const kacti = f => !f.oldu && !f.baska, rast = (X, ad) => X.E.not.some(n => n.konu === 'rast' && n.ad === ad && X.d < n.bit), rastYaz = (X, ad, g) => { X.E.not = X.E.not.filter(n => !(n.konu === 'rast' && n.ad === ad)); X.E.not.push({ konu: 'rast', ad, d: X.d, bit: X.d + g }); };
  // Koşularını çoğunlukla bir gün sonra yapan: gün kapatılmaz (soru duzen.kaydir)
  const ertesici = X => { const k = firsat(X).filter(f => !f.oldu).slice(-DZ.son), e = k.filter(f => f.ertesi); return k.length >= DZ.son && e.length >= DZ.kac && new Set(e.map(f => f.w)).size >= 2; };
  // Hep kaçan gün: o güne konan son dört koşunun üçü olmamış, öteki günlerde ise düzen yerinde
  function kacanGun(X) {
    if (E.duzensiz(X) || ertesici(X)) return null; const F = firsat(X);
    for (let i = 0; i < 7; i++) { const w = (C.dowOf(X.d) + 6 - i) % 7; if (E.kapali(X, w)) continue; const f = F.filter(f => f.w === w).slice(-DZ.son), o = F.filter(f => f.w !== w).slice(-8); if (f.length < DZ.son || f.filter(kacti).length < DZ.kac || o.length < DZ.oteki || o.filter(kacti).length / o.length >= 0.5) continue; const k = f.filter(kacti); return { w, k: k.at(-1).k, tek: k.every(x => SERT.includes(x.k)) && F.some(x => x.w !== w && !SERT.includes(x.k)) }; }
    return null;
  }
  // Takvim o güne hâlâ koşu koyuyor mu; kendiliğinden kaymışsa sormaya gerek yok
  function planda(X, w) { const A = C.sozlu(X.A), S = C.snapAt(A, C.ldayT(E.pzt(X.d) + 7) + 8 * HR); return [A, S].some(a => C.calendar(a, C.weekPlan(a)).days.some(y => y.dow === w && y.si != null && y.d >= X.d)); }
  const gunS = (X, w, kn = 'duzen.gun') => X.E.soru.filter(s => s.kn === kn && s.w === w && X.d - s.d < DZ.sessiz), cevapsiz = (X, w, kn) => { const L = gunS(X, w, kn); let n = 0; for (const s of L) n = s.a == null ? n + 1 : 0; return n; };
  function gunSoru(X) {
    if (X.h >= 14) return null; const f = kacanGun(X); if (!f || rast(X, 'gun' + f.w) || cevapsiz(X, f.w) >= 2) return null; const L = gunS(X, f.w).at(-1); if (L && X.d - L.d < 14 || !planda(X, f.w)) return null;
    return { q: f.tek ? 'duzen.guntur' : 'duzen.gun', tur: 'olagan', grup: 'duzen', konu: 'duzen.gun', v: { gun: f.w, hg: X.d - ((C.dowOf(X.d) - f.w + 7) % 7 || 7), tk: f.k, w: f.w } };
  }
  // "Yalnız bu hafta" üç hafta üst üste
  function ucSoru(X) {
    if (X.h >= 14 || E.duzensiz(X) || rast(X, 'uc')) return null; const p = E.pzt(X.d), N = X.E.olay.filter(o => o.ne === 'neden' && o.hafta), H = [0, 1, 2].map(i => N.filter(o => E.pzt(o.d) === p - 7 * i).at(-1)); let L = H; if (!H[0]) L = [1, 2, 3].map(i => N.filter(o => E.pzt(o.d) === p - 7 * i).at(-1));
    if (!L.every(Boolean) || X.d - L[0].d > 7) return null; const W = L.map(o => C.dowOf(o.d)), ay = W.every(w => w === W[0]); if (ay && (E.kapali(X, W[0]) || rast(X, 'gun' + W[0]))) return null;
    return { q: ay ? 'duzen.gun.uc' : 'duzen.uc', tur: 'olagan', grup: 'duzen', konu: 'duzen.uc', v: ay ? { gun: W[0], hg: L[0].d, tk: L[0].k, w: W[0] } : {} };
  }
  // Kapalı günde iki kez koştu
  function acSoru(X) {
    if (X.h >= 14) return null; for (let w = 0; w < 7; w++) { const n = E.kapali(X, w); if (!n || n.son || rast(X, 'ac' + w)) continue; const K = new Set(kosular(X.A).map(r => C.lday(r.t)).filter(d => C.dowOf(d) === w && X.d - d < DZ.ac[0] && d > n.d)); if (K.size >= DZ.ac[1]) return { q: 'duzen.ac', tur: 'olagan', grup: 'duzen', konu: 'duzen.ac', v: { gun: w, w } }; }
    return null;
  }
  function bosSoru(X) {
    const K = [...new Set(kosular(X.A).filter(r => X.A.now - r.t < 240 * 864e5).map(r => C.lday(r.t)))]; if (X.h >= 14 || K.length < DZ.bosKosu || !X.S.eirTan || X.d - X.S.eirTan.d < 14 || E.duzensiz(X) || kacanGun(X)) return null; const V = new Set(K.map(C.dowOf)), bos = [0, 1, 2, 3, 4, 5, 6].filter(w => !V.has(w));
    const w = bos.find(w => !E.kapali(X, w) && !rast(X, 'gun' + w) && !gunS(X, w, 'duzen.bosgun').length); return w == null || E.acikSay(X, w) < Math.max(AY.enAzGun, +X.A.wkN) + 1 ? null : { q: 'duzen.bosgun', tur: 'olagan', grup: 'duzen', konu: 'duzen.bosgun', v: { gun: w, w } };
  }
  // Koşucunun seçtiği yeni gün: dört fırsat sonra nasıl gittiği sorulur
  function denemeSoru(X) {
    if (X.h >= 14) return null; const n = X.E.not.find(n => n.konu === 'yer' && n.deneme); if (!n) return null; const F = firsat(X).filter(f => f.d > n.deneme && f.w === n.w && E.grup(f.k) === n.k).slice(0, DZ.son); if (F.length < DZ.son) return null;
    const y = F.filter(f => f.oldu).length; return y ? { q: 'deneme.bitti', tur: 'olagan', grup: 'duzen', konu: 'deneme', v: { deneme: GUN[n.w] + ' gününü', nSay: y, w: n.w } } : null;
  }
  const deney = X => X.E.not.find(n => n.konu === 'yer' && n.deneme);
  // Koşu saati defterdekinden ayrıldı
  function saatSoru(X) { const n = E.not(X, 'saat'); if (X.h >= 14 || !n || rast(X, 'saat')) return null; const L = kosular(X.A).slice(-4).map(r => C.hourOf(r)), f = h => Math.abs((h - n.sa + 36) % 24 - 12); if (L.length < 4 || L.filter(h => f(h) >= 2).length < 3) return null; const g = L.map(h => h < 4 ? h + 24 : h).sort((a, b) => a - b), o = Math.round(g[1]) % 24; return { q: 'eski.bilgi', tur: 'olagan', grup: 'duzen', konu: 'eski.bilgi', v: { saat: String(o).padStart(2, '0') + ':00', sa: o } }; }

  // Karar 11: iki kez cevapsız kalan düzen sorusunda Kheiron günü kendisi değiştirir. 28 günde bir, yarışa 14 günden az varken hiç
  function kendi(X) {
    const f = kacanGun(X); if (!f || (X.S.eirSus || []).includes('duzen.gun') || (C.goalContext(X.A)?.left ?? 99) <= 14 || olaylar(X, 'kendi', 28).length || X.E.olay.some(o => o.ne === 'kendi.geri' && o.w === f.w) || cevapsiz(X, f.w) < 2 || rast(X, 'gun' + f.w) || !planda(X, f.w)) return null;
    const s = gunS(X, f.w).at(-1); if (s.d === X.d || E.acikSay(X, f.w) < Math.max(AY.enAzGun, +X.A.wkN)) return null; const once = JSON.parse(JSON.stringify(X.E.not)); E.gunKapat(X, f.w, { kaynak: 'kendi' }); const R = E.kalici(X, f.w, f.k); if (!R.L.length || R.az) { X.E.not = once; rastYaz(X, 'gun' + f.w, DZ.sessiz); return null; }
    E.yerSec(X, R.k || f.k, R.L[0].w); olay(X, 'kendi', { w: f.w, once }); return { q: 'k.kendi', v: { gun: f.w, tur: R.k || f.k, yeni: R.L[0].w } };
  }
  E.NIYET.buara = (X, K) => { const w = K.v.w; X.E.not = X.E.not.filter(n => !(n.konu === 'buara' && n.w === w)); X.E.not.push({ konu: 'buara', w, k: E.grup(K.v.tk || 'easy'), d: X.d, bas: X.d, son: X.d + AY.ikiHafta }); rastYaz(X, 'gun' + w, AY.ikiHafta + 28); return E.kartKoy(X, 'k.buara', { gun: w }); };
  E.NIYET.deneme = (X, K) => {
    const n = deney(X); if (!n) return null; if (K.den === 0) { delete n.deneme; delete n.eski; n.nSay = K.v.nSay; n.d = X.d; return E.kartKoy(X, 'k.deneme.kalsin', {}); }
    const w = n.eski, y = n.w; X.E.not = X.E.not.filter(m => m !== n); if (K.den === 1) { if (w != null) E.gunAc(X, w); rastYaz(X, 'gun' + w, DZ.sessiz); return E.kartKoy(X, 'k.deneme.geri', {}); }
    const R = w != null && E.kalici(X, w, n.k === 'q' ? 'thr' : n.k), L = R ? R.L.filter(l => l.w !== y) : []; if (!L.length) { if (w != null) E.gunAc(X, w); return E.kartKoy(X, 'k.deneme.geri', {}); }
    E.yerSec(X, n.k === 'q' ? 'thr' : n.k, L[0].w); Object.assign(X.E.not.at(-1), { deneme: X.d, eski: w }); return E.kartKoy(X, 'k.deneme.baska', { yeni: L[0].w });
  };
  E.ekle({
    soru: [[9.8, gunSoru], [12.1, ucSoru], [12.2, acSoru], [12.3, denemeSoru], [12.4, saatSoru], [19, bosSoru]],
    kart: [[7, kendi]],
    etki: [(x, A, d) => {
      const N = (A.prefs.eir && A.prefs.eir.not || []).filter(n => n.konu === 'buara' && d <= n.son); if (!N.length) return; const h0 = x.hafta;
      x.hafta = (ses, o, kolay) => { const n = h0 ? h0(ses, o, kolay) || 0 : 0; for (const b of N) { const g = E.pzt(d) + b.w; if (g < d || g > b.son || x.bos.includes(g)) continue; const s = ses.find(s => !s.done && s.tasi == null && E.grup(s.was || s.k) === b.k); if (!s) continue; if (s.k !== 'easy') kolay(s); s.km = Math.max(2, Math.round((o.dakika ? AY.buaraDk / o.dakika : 3) * 10) / 10); s.text = o.kolay(s.km); s.tasi = g; } return n; };
    }],
    sec: { 'k.kendi': (X, o) => { if (o.n) { const y = olaylar(X, 'kendi', 28).at(-1); if (y) { X.E.not = y.once; olay(X, 'kendi.geri', { w: y.w }); delete y.once; } } }, 'deneme.bitti': (X, o, K) => { K.den = o.n; K.niyet = { ne: 'deneme' }; }, 'eski.bilgi': (X, o, K) => { const n = E.not(X, 'saat'); if (o.n) rastYaz(X, 'saat', DZ.sessiz); else if (n) { n.sa = K.v.sa; n.d = X.d; } } },
    gir: {
      'duzen.geccer': (X, K) => { K.niyet = { ne: 'buara' }; }, 'duzen.rastlanti': (X, K) => rastYaz(X, { 'duzen.uc': 'uc', 'duzen.egilim': 'egilim' }[K.ilk] || 'gun' + K.v.w, DZ.sessiz), 'duzen.uc.ara': X => rastYaz(X, 'uc', DZ.ucAra),
      'duzen.ac.evet': (X, K) => E.gunAc(X, K.v.w), 'duzen.ac.hayir': (X, K) => rastYaz(X, 'ac' + K.v.w, DZ.ac[0]), 'duzen.bosgun.dolu': (X, K) => { E.gunKapat(X, K.v.w, { kaynak: 'bos' }); },
    },
    bak: [X => { X.E.not = X.E.not.filter(n => !(n.konu === 'rast' && n.bit <= X.d) && !(n.konu === 'buara' && n.son < X.d)); const k = olaylar(X, 'kendi').at(-1); if (k && k.once && X.d - k.d >= 28) delete k.once; }],
  });
  Object.assign(E, { firsat, kacti, ertesici, kacanGun, rast, rastYaz });
  if (typeof module !== 'undefined') module.exports = E;
})(this);

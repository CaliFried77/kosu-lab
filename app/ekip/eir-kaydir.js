// Koşuyu kaydırmak: "Bu gün olmuyor", "Bugün koşabilirim", gün kapatma ve Kheiron'un karar kartı.
// Eir yalnız bu haftaya mı, hep mi diye sorar; günü Kheiron, ekip/ertele.js'in hesabıyla kendi kartında yazar.
// Kayıt (S.eir.olay): bos {d} o gün koşu yok; tasi {d, i0, k, km, hf, yeni} koşu yeni güne; dus {d, i0, hf} koşu bu hafta yok; kolay {d, dk} kısa kolay koşu; dizi haftanın ilk dizilimi.
// gece: 1 olan kayıt o gün koşulmazsa 04:00'te geçer. Kapalı gün ve seçilen gün S.eir.not'ta: konu 'gun' {w, bas, son}, konu 'yer' {k, w}.
(function (root) {
  const E = root.EKIP ? root.EKIP.eir : require('./eir.js'), T = root.EKIP ? root.EKIP.ertele : require('./ertele.js'), { say: SAY, GUN, buyuk, e: YE } = root.EKIP ? root.EKIP.eirEk : require('./eir-ek.js'), { AY, gun, olay, olaylar, sorali, kosular } = E; let C = null;
  E.kurunca(c => { C = c; });
  // Koşularını güne bağlamak istemeyen (S.eir.not 'hafta': 'gunluk'): koşu başka güne yazılmaz, sırada bekler
  const serbest = S => (S.eir && S.eir.not || []).some(n => n.konu === 'hafta' && n.deger === 'gunluk');
  const { HARD, SERT } = T, pzt = d => d - C.dowOf(d), grup = k => SERT.includes(k) ? 'q' : k === 'long' ? 'long' : 'easy', yonel = s => s === 'dört' ? 'dörde' : YE(s);
  const OL = A => A.prefs.eir && A.prefs.eir.olay || [], gecti = (o, t) => !o.gece || t > o.d;

  // ---- Planı değiştiren kayıtlar ----
  E.ekle({ etki: [(x, A, t) => {
    const O = OL(A).filter(o => gecti(o, t)), N = (A.prefs.eir && A.prefs.eir.not || []);
    x.olay = O.filter(o => o.ne === 'tasi' || o.ne === 'dus'); for (const o of O) if (o.ne === 'bos') x.bos.push(o.d); else if (o.ne === 'kolay' && o.d === t) x.kolay = o.dk;
    const K = N.filter(n => n.konu === 'gun' && n.deger === 'kapali'), once = x.kapali; if (K.length) x.kapali = (d, w) => K.some(n => n.w === w && d >= n.bas && !(n.son && d > n.son)) || !!(once && once(d, w));
    for (const n of N) if (n.konu === 'yer') x.tercih[n.k] = n.w;
    const h0 = x.hafta; x.hafta = (ses, o, kolay) => { let n = h0 ? h0(ses, o, kolay) || 0 : 0; const hf = pzt(t), sil = [];
      for (const y of x.olay) if (y.hf === hf) { const s = ses.find(s => s.i0 === y.i0 && grup(s.was || s.k) === grup(y.k)) || null; if (!s || s.done) continue; if (y.ne === 'dus' || y.yeni >= hf + 7) sil.push(s); else if (y.yeni >= t) s.tasi = y.yeni; }
      for (const s of sil) { ses.splice(ses.indexOf(s), 1); n++; } return n; };
  }] });
  // Geçen haftadan pazartesi ya da salıya alınan koşu ve plandan ayrı kısa koşu: o günün kaydı haftanın oturumlarını kapatmaz
  const ekGun = A => { const t = C.lday(A.now); return OL(A).filter(o => gecti(o, t) && (o.ne === 'tasi' && o.yeni >= o.hf + 7 || o.ne === 'kolay' && !o.yerine)).map(o => o.ne === 'kolay' ? o.d : o.yeni); };
  function ekKosu(A, ses, yaz) {
    const t = C.lday(A.now), hf = pzt(t); if (E.etki(A).yok) return;
    for (const o of OL(A)) if (o.ne === 'tasi' && gecti(o, t) && o.yeni >= o.hf + 7 && pzt(o.yeni) === hf) { const r = A.runs.find(r => r.t <= A.now && C.lday(r.t) === o.yeni) || null; if (!r && o.yeni < t) continue; const y = yaz(o.k), s = { k: o.k, name: y.name, km: o.km, text: y.text(o.km), done: r, opt: false, tasi: o.yeni, ek: 1, i0: -1 }; if (y.sonra && !r) y.sonra(s); ses.push(s); }
  }
  const tasindi = (A, d) => OL(A).some(o => ['bos', 'tasi', 'dus'].includes(o.ne) && o.d === d && !(o.ne === 'tasi' && o.yeni === d));

  // ---- Hesap ve uygulama ----
  const ilk = X => X.E.olay.find(o => o.ne === 'dizi' && o.hf === pzt(X.d));
  function hesap(X, o = {}) { const r = ilk(X); try { return T.hesap(C, X.A, { ...o, ref: r && r.m }); } catch (e) { (root.EKIP ? root.EKIP.ortak : require('./ortak.js')).hata('ertele', e); return null; } }
  const diziYaz = (X, H) => { if (!ilk(X)) olay(X, 'dizi', { hf: H.mon, m: H.refI }); };
  // hs: {d, i0, k, km, hf} koşunun kimliği. nereye: {yeni} | {dus: 1} | null (yerinde kalsın). gece: bugün koşulmazsa geçer
  const kimlik = H => ({ d: H.gun, i0: H.i0, k: H.k, km: H.km, hf: H.mon });
  function uygula(X, hs, nereye, gece) {
    X.E.olay = X.E.olay.filter(o => !(['tasi', 'dus'].includes(o.ne) && o.hf === hs.hf && o.i0 === hs.i0) && !(o.ne === 'bos' && o.d === hs.d)); if (!nereye) return; const g = gece ? { gece: 1 } : {};
    if (serbest(X.S)) { if (nereye.yeni === X.d) olay(X, 'tasi', { ...hs, yeni: X.d }); else olay(X, 'bos', { d: hs.d, ...g }); return; }
    olay(X, 'bos', { d: hs.d, ...g }); olay(X, nereye.dus ? 'dus' : 'tasi', { ...hs, ...(nereye.dus ? {} : { yeni: nereye.yeni }), ...g }); if (!nereye.dus && !X.E.olay.some(o => o.ne === 'kez' && o.d === X.d && o.i0 === hs.i0)) olay(X, 'kez', { hf: hs.hf, i0: hs.i0 }); // aynı koşu haftada en çok iki kez kayar
  }
  const yerV = (X, d) => ({ yeni: C.dowOf(d), yarin: d === X.d + 1 });
  // Kart sözlerinin ortak bilgisi: koşu, öteki koşu ve gün düğmeleri
  function bilgiV(X, H, L = []) {
    const s2 = L.slice(0, 2), ad = d => buyuk(d === X.d + 1 ? 'yarın' : GUN[C.dowOf(d)]);
    return { gun: C.dowOf(H.gun), tur: H.k, oteki: H.oteki ? H.oteki.k : 'easy', tek: H.oteki ? 0 : 1, hs: kimlik(H), ...(s2[0] && { gunA: ad(s2[0].d), dA: s2[0].d }), ...(s2[1] && { gunB: ad(s2[1].d), dB: s2[1].d }) };
  }
  const secilir = (H, x) => x.derece !== 'boz' && !x.b.includes('sor') && !x.hafta;
  // Uzun koşuya yer yoksa ve bir kolay koşunun günü ona uyuyorsa uzun koşu oraya geçer, kolay koşu düşer
  function uzunaYer(X, H) {
    if (H.k !== 'long') return null; const c = C.calendar(X.A, H.P, { bos: [H.gun] }), m = T.dizi(c), yeni = m[H.si]; if (yeni == null || !H.dows[C.dowOf(yeni)]) return null;
    const dusen = Object.keys(H.m0).find(i => m[i] == null && ['easy', 'rec'].includes(H.P.ses[i].k)); return dusen == null ? null : { yeni, dusen: { d: H.m0[dusen], i0: H.P.ses[dusen].i0, k: H.P.ses[dusen].k, km: H.P.ses[dusen].km, hf: H.mon } };
  }
  // Koşuyu bu hafta bırakır; söylenecek durumu döner
  function birak(X, H, gece) {
    const u = uzunaYer(X, H); if (u) { uygula(X, kimlik(H), { yeni: u.yeni }, gece); X.E.olay.push({ ne: 'dus', ...u.dusen, ...(gece && { gece: 1 }) }); return { q: 'k.engel.sigmaz', v: { tur: 'easy', oteki: 'long' } }; }
    uygula(X, kimlik(H), { dus: 1 }, gece); return { q: H.oteki ? 'k.engel.sigmaz' : 'k.haftaya', v: {} };
  }
  // Bu haftanın koşusunu kaydırır; Kheiron'un söyleyeceği durumu ve bilgisini döner. o: {d, enErken, kotu, q: gün düğmeli söz, tekQ: başka uyan gün yoksa, bosQ: yer yoksa, bugunYok}
  function kaydirQ(X, o = {}) {
    const H = o.H || hesap(X, o); if (!H) return null;
    if (serbest(X.S)) { const v = bilgiV(X, H); uygula(X, v.hs, { dus: 1 }); if (HARD.includes(H.k)) for (let d = H.gun + 1; d < (o.enErken || 0); d++) olay(X, 'bos', { d }); return { q: 'k.gunluk.bekler', v }; }
    diziYaz(X, H); const L = H.uygun, sec = L.filter(x => secilir(H, x)), en = sec[0] || L[0]; let v = bilgiV(X, H);
    if (!en) { const b = birak(X, H); return { q: o.bosQ || b.q, v: { ...v, ...(!o.bosQ && b.v) } }; }
    uygula(X, v.hs, { yeni: en.d }); v = { ...bilgiV(X, H, sec.slice(1)), ...yerV(X, en.d), kaydi: en.b.includes('oteki') ? 1 : 0, yd: en.d };
    return { q: en.hafta ? 'k.pazartesi' : en.b.includes('sor') ? 'k.hickosmadi' : v.gunA ? o.q || 'k.engel' : o.tekQ || 'k.tekgun', v };
  }
  const kaydir = (X, o) => { const r = kaydirQ(X, o); return r && E.kartKoy(X, r.q, r.v); };

  // ---- Gün kapatma ----
  const NOT = X => X.E.not, kapali = (X, w, d = X.d) => NOT(X).find(n => n.konu === 'gun' && n.deger === 'kapali' && n.w === w && !(n.son && n.son < d));
  const acikSay = (X, w) => [0, 1, 2, 3, 4, 5, 6].filter(i => i !== w && !kapali(X, i)).length;
  const sonKapat = X => NOT(X).some(n => n.konu === 'gun' && n.deger === 'kapali' && !n.kaynak && X.d - n.d < AY.gunKapat);
  function gunKapat(X, w, ek = {}) { X.E.not = NOT(X).filter(n => !(n.konu === 'gun' && n.w === w) && !(n.konu === 'yer' && n.w === w)); const s = olaylar(X, 'neden', 8).filter(o => C.dowOf(o.d) === w).at(-1), n = { konu: 'gun', deger: 'kapali', w, d: X.d, bas: X.d, ...(s && { neden: s.n }), ...ek }; NOT(X).push(n); return n; }
  function gunAc(X, w) { X.E.not = NOT(X).filter(n => !(n.konu === 'gun' && n.w === w)); }
  const yerSec = (X, k, w) => { X.E.not = NOT(X).filter(n => !(n.konu === 'yer' && n.k === grup(k))); NOT(X).push({ konu: 'yer', k: grup(k), w, d: X.d }); };
  // Gelecek haftanın koşusu kapanan günden hangi günlere, öteki koşular yerinden oynamadan geçebilir
  function kalici(X, w, k0) {
    const A = X.A, mon = pzt(X.d), S = C.snapAt(C.sozlu(A), C.ldayT(mon + 7) + 8 * 36e5), n = kapali(X, w); if (n) n.deger = 'bekle'; const P = C.weekPlan(S), c0 = C.calendar(S, P); if (n) n.deger = 'kapali'; // önce kapanmamış hâli
    const y = c0.days.find(d => d.dow === w && d.si != null), c1 = C.calendar(S, P, { kapali: [w] }), say = c => c.days.filter(d => d.si != null).length, az = say(c1) < say(c0); if (!y) return { k: k0 || null, L: [], az };
    const m0 = T.dizi(c0), ek = NOT(X).filter(n => n.konu === 'gun' && n.deger === 'kapali').map(n => n.w), L = [];
    for (let i = 0; i < 7; i++) { if (i === w || ek.includes(i)) continue; const m = T.dizi(C.calendar(S, P, { kapali: [w], zor: { si: y.si, d: mon + 7 + i } })); if (m[y.si] !== mon + 7 + i || Object.keys(m).length < Object.keys(m0).length) continue; L.push({ w: i, ayni: Object.keys(m0).every(j => +j === y.si || m[j] === m0[j]), kos: c0.habit.dows[i], uz: Math.abs(i - w) }); }
    L.sort((a, b) => b.ayni - a.ayni || !!b.kos - !!a.kos || a.uz - b.uz); const ot = P.ses.map((s, i) => ({ s, i })).filter(({ s, i }) => i !== y.si && !s.opt).sort((a, b) => HARD.includes(b.s.k) - HARD.includes(a.s.k))[0];
    return { k: y.k, L, az, oteki: ot ? ot.s.k : null };
  }
  function kapatKart(X, w, d, ek) {
    const H = d >= X.d ? hesap(X, { d }) : null, R = (gunKapat(X, w, ek), kalici(X, w, H && H.k)), n = X.A.wkN; if (H) { diziYaz(X, H); const en = H.uygun.filter(x => !x.b.includes('sor')).find(x => R.L[0] && C.dowOf(x.d) === R.L[0].w) || H.uygun.filter(x => secilir(H, x))[0]; if (en) uygula(X, kimlik(H), { yeni: en.d }); else birak(X, H); }
    if (ek && ek.son) return E.kartKoy(X, 'k.ikihafta', { gun: w });
    if (!R.L.length || R.az) return n > 1 && sorali2(X) ? sayi(X, 'k.sayi') : null; const y = R.L[0], dene = () => Object.assign(NOT(X).at(-1), { deneme: X.d, eski: w }); yerSec(X, R.k, y.w); dene(); const ad = i => buyuk(GUN[R.L[i].w]);
    return E.kartKoy(X, y.ayni ? 'k.kapandi' : 'k.baska.kalici', { gun: w, tur: R.k, oteki: R.oteki || 'easy', yeni: y.w, tek: R.oteki ? 0 : 1, kal: 1, ...(R.L[1] && { gunA: ad(1), wA: R.L[1].w }), ...(R.L[2] && { gunB: ad(2), wB: R.L[2].w }) });
  }
  const sorali2 = X => olaylar(X, 'sayi.kal', AY.sayiSor).length === 0;
  const sayiV = X => { const n = +X.A.wkN, az = SAY(n - 1), cok = SAY(n); return { az, cok, aza: yonel(az), nAz: n - 1 }; };
  const sayi = (X, q) => X.A.wkN > 1 ? E.kartKoy(X, q, sayiV(X)) : null;
  function sayiYaz(X, n) { // Ayarlar'daki koşu sayısı; geçmiş haftalar eski hedefiyle kalır (app.js sWkN gibi)
    const wk = t => C.lday(C.weekStart(t) + 12 * 36e5), G = X.S.weekGoals = X.S.weekGoals || {}, now = wk(X.A.now); for (const r of X.A.runs) if (wk(r.t) < now) G[wk(r.t)] ??= X.A.wkN; X.S.wkN = String(n);
  }

  // ---- "Bugün koşabilirim" ----
  const engelli = X => { const S = X.S, J = E.gunluk(X.A, X.J), g = J['day' + X.d] || {}, dn = X.J['day' + (X.d - 1)] || {}, P = C.weekPlan(X.A), b = P.lim.bekle || {}; return !!(S.dur || S.durSon || S.ara || +g.pain > 0 || ['up', 'down'].includes(g.ill) || g.state === 'stop' || g.state === 'tired' || (+dn.pain > 0 || ['up', 'down'].includes(dn.ill) || dn.belirsiz) && X.J['day' + X.d]?.pain == null && !X.J['day' + X.d]?.ill || b.agri || b.yaris || b.nabiz || P.ekip && P.ekip.adim >= 1); };
  function bugunVar(A) { const X = E.ctx(A), c = C.calendar(A, C.weekPlan(A)), d0 = c.days[0]; return !C.sozlu(A).runs.some(r => r.t <= A.now && C.lday(r.t) === X.d) && !!d0 && d0.d === X.d && d0.si == null && c.days.some(x => x.si != null) && !olaylar(X, 'kolay', 1).length && !engelli(X); }
  function bugunKos(A) {
    const X = E.ctx(A); if (!bugunVar(A)) return null; const S = C.sozlu(A), P = C.weekPlan(A), c0 = C.calendar(A, P), m0 = T.dizi(c0), y = c0.days.find(x => x.si != null), G = new Set(S.runs.filter(r => r.t <= A.now).map(r => C.lday(r.t))), n = +A.wkN; let u = 0; while (G.has(X.d - 1 - u)) u++;
    const hard = HARD.includes(y.k), s = P.ses[y.si], v = { gun: C.dowOf(X.d), tur: y.k, ...yerV(X, y.d), dk: P.ekip ? P.ekip.cap : 20 }, koy = q => E.kartKoy(X, serbest(X.S) && { 'k.bugun': 'k.gunluk.bugun', 'k.bugun.uc': 'k.gunluk.dinlen' }[q] || q, v), c1 = C.calendar(A, P, { zor: { si: y.si, d: X.d } }), m = T.dizi(c1), var0 = Object.keys(m0), eksik = var0.some(i => m[i] == null), ileri = new Set(Object.values(m)); let dz = u + 1; while (ileri.has(X.d + dz - u)) dz++;
    v.ust = u >= AY.ustUste[n <= 4 ? 0 : 1]; if (v.ust || n >= 5 && dz > AY.ustUste[2]) return koy('k.bugun.uc');
    const sonH = Math.max(-99, ...kosular(S).slice(-8).filter(r => { const c = { r, ...C.classify(r, S) }; return C.isDoneQ(c, S) || C.isL(c); }).map(r => C.lday(r.t)));
    if (hard && (X.d - sonH <= 1 || m[y.si] !== X.d && X.d - sonH < 3)) return koy('k.bugun.olmaz'); if (hard && n <= 4 && u >= 1) return koy('k.bugun.dun'); if (m[y.si] !== X.d || eksik) return koy('k.bugun.uc');
    const hs = { d: y.d, i0: s.i0, k: y.k, km: s.km, hf: pzt(X.d) }; uygula(X, hs, { yeni: X.d }); return koy('k.bugun');
  }
  const kolayKos = (X, dk, d = X.d) => { X.E.olay = X.E.olay.filter(o => !(o.ne === 'kolay' && o.d === d)); olay(X, 'kolay', { d, dk }); };

  // Eir'in konuşması bitince Kheiron'un ne yapacağı K.niyet'tedir; öteki dosyalar NIYET'e kendi işini ekler
  const NIYET = {
    buhafta: (X, K, d) => d >= X.d ? kaydir(X, { d }) : null,
    genel: (X, K, d) => kapatKart(X, C.dowOf(d), d), ikihafta: (X, K, d) => kapatKart(X, C.dowOf(d), d, { son: X.d + AY.ikiHafta, kaynak: 'ara' }), hep: X => sayi(X, 'k.sayi.dar'),
  };
  const hg = (X, K) => K.v.hg ?? X.d;
  // Haftası hep değişende ve yarışa az kala "genelde böyle" sorulmaz
  const duzensiz = X => ['degisken', 'gunluk'].includes(E.not(X, 'hafta')?.deger) || (C.goalContext(X.A)?.left ?? 99) <= 14;
  const secGun = h => (X, o, K) => { const d = K.v['d' + h[o.n]]; if (d == null) return; uygula(X, K.v.hs, { yeni: d }); Object.assign(K.v, yerV(X, d)); };
  E.ekle({
    // koşu günü olmayana o günün koşusu sorulmaz
    sus: [X => serbest(X.S) ? /^(?!gun\.|dun\.|duzen\.(plansiz|kaydir|saat))/ : null],
    sec: {
      'k.engel': secGun({ 1: 'A', 2: 'B' }), 'k.baska': secGun({ 0: 'A', 1: 'B' }),
      'k.pazartesi': (X, o, K) => { if (o.n) uygula(X, K.v.hs, null); }, 'k.hickosmadi': (X, o, K) => { if (o.n) { uygula(X, K.v.hs, null); const h = hesap(X, { d: K.v.hs.d, bugunYok: K.v.hs.d !== X.d }), L = h ? h.uygun.filter(x => secilir(h, x)) : []; if (!L.length) return 'k.haftaya'; Object.assign(K.v, { gunA: null, gunB: null, dA: null, dB: null }, bilgiV(X, h, L)); uygula(X, K.v.hs, { yeni: L[0].d }); } },
      'k.baska.kalici': (X, o, K) => { const w = K.v[['wA', 'wB'][o.n]]; if (w != null) { yerSec(X, K.v.tur, w); Object.assign(NOT(X).at(-1), { deneme: X.d, eski: K.v.gun }); K.v.yeni = w; } },
      'k.kapandi': (X, o, K) => { if (o.n && K.v.gunA == null) return sorali2(X) && X.A.wkN > 1 ? 'k.sayi' : 'k.haftaya'; },
      'k.bugun.olmaz': (X, o, K) => { if (!o.n) kolayKos(X, K.v.dk); }, 'k.bugun.dun': (X, o, K) => { if (!o.n) kolayKos(X, K.v.dk); },
    },
    gir: {
      'neden.buhafta': (X, K) => { E.neden(X, K.neden || 'haber', hg(X, K), { hafta: 1 }); K.niyet = K.niyet || { ne: 'buhafta' }; }, 'neden.genel': (X, K) => { E.neden(X, K.neden || 'haber', hg(X, K)); K.niyet = { ne: 'genel' }; },
      'duzen.uc.hep': (X, K) => { K.niyet = { ne: 'hep' }; }, 'duzen.ikinci.ara': (X, K) => { K.niyet = { ne: 'ikihafta' }; },
      'k.haftaya': (X, K) => { if (K.v.hs) uygula(X, K.v.hs, { dus: 1 }); }, 'k.sayi.indi': (X, K) => sayiYaz(X, K.v.nAz), 'k.sayi.kaldi': X => olay(X, 'sayi.kal'), 'k.sayi.kaldi2': X => olay(X, 'sayi.kal'),
    },
    yon: {
      'plan.olmuyor': X => duzensiz(X) ? 'neden.buhafta' : null,
      // haftada bir gün kapanır, en az koşu sayısı kadar ve en az iki gün açık kalır
      'neden.genel': (X, K) => { const w = C.dowOf(hg(X, K)); return acikSay(X, w) < Math.max(AY.enAzGun, +X.A.wkN) ? 'duzen.uc.hep' : sonKapat(X) ? 'duzen.ikinci' : null; },
    },
    soz: {
      'neden.buhafta': (X, v) => { const d = v.hg ?? X.d, H = d >= X.d ? hesap(X, { d }) : null; return H && H.uygun.filter(x => secilir(H, x)).length > 1 ? null : [0, 2, 3]; },
      'k.engel': (X, v) => v.kaydi ? [3] : null, 'k.haftaya': (X, v) => v.tek ? [0] : null, 'k.kapandi': (X, v) => v.tek ? [1] : null, 'k.bugun.uc': (X, v) => v.ust ? [0] : [1], 'satir.konustuk': (X, v) => v.kh ? null : [1],
    },
    veri: {
      'plan.olmuyor': (X, K) => ({ gun: C.dowOf(hg(X, K)) }), 'neden.buhafta': (X, K) => ({ gun: C.dowOf(hg(X, K)) }), 'neden.genel': (X, K) => ({ gun: C.dowOf(hg(X, K)) }),
      'k.sayi': sayiV, 'k.sayi.dar': sayiV, 'k.sayi.indi': (X, K) => ({ az: K.v.az || sayiV(X).az, nAz: K.v.nAz || sayiV(X).nAz }),
    },
    dugme: {
      'k.sayi': (X, L, ek, K) => { K.v = { ...K.v, Aza: buyuk(K.v.aza), Cok: buyuk(K.v.cok) }; return L; }, 'k.sayi.dar': (X, L, ek, K) => { K.v = { ...K.v, Aza: buyuk(K.v.aza), Cok: buyuk(K.v.cok) }; return L; },
    },
    bitir: [(X, K) => { if (!K.niyet || K.atla && !K.yol.length || X.S.dur) return; const f = NIYET[K.niyet.ne]; if (f && f(X, K, hg(X, K))) K.kh = 1; }],
    bak: [X => { const t = X.d; X.E.not = NOT(X).filter(n => !(n.konu === 'gun' && n.son && n.son < t - 28)); }],
  });
  // Plan sayfasındaki kapalı gün satırları; [Değiştir] günü açar
  Object.assign(E, { serbest, hesap, uygula, kimlik, kaydirQ, kaydir, birak, bilgiV, yerV, secilir, diziYaz, kapatKart, gunKapat, gunAc, kalici, yerSec, kapali, acikSay, sonKapat, sayi, sayiYaz, sayiV, bugunVar, bugunKos, kolayKos, engelli, ekGun, ekKosu, tasindi, NIYET, hg, duzensiz, grup, pzt: d => pzt(d) });
  if (typeof module !== 'undefined') module.exports = E;
})(this);

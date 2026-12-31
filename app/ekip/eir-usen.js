// "Üşeniyorum": Eir küçük işaretlere bakar, gördüğünü söyler ve kapatır. İşaret varsa Kheiron bugünü hafifletir; yoksa ertelemenin haftada neyi değiştirdiğini söyler.
// Bozuyorsa bir kez diretir, haftada en çok bir. Cevapsız kalan kart 04:00'te en az zararlı dizilimi yazar (kayıtlar gece: 1).
(function (root) {
  const E = root.EKIP ? root.EKIP.eir : require('./eir.js'), kucuk = root.EKIP ? root.EKIP.kucuk : require('./kucuk.js'), { GUN, say, e: YE } = root.EKIP ? root.EKIP.eirEk : require('./eir-ek.js'), { AY, olay, olaylar, kosular } = E, SERT = ['thr', 'int', 'spd'], HARD = [...SERT, 'long']; let C = null;
  E.kurunca(c => { C = c; });
  const girdi = X => { try { return C.ekipGirdi(X.A); } catch (e) { return {}; } }, sonSapma = g => { const L = g.gelisim && g.gelisim.sapma; return L && L.length ? L.at(-1) : null; };
  function bak(X) {
    const g = girdi(X), B = X.A.byDay || new Map(), top = (a, b) => { let n = 0; for (let k = X.d - a; k < X.d - b; k++) n += B.get(k) || 0; return n; }; // bugün hariç
    return kucuk(X.A.rec, X.d, sonSapma(g), kosular(X.A).length >= 8 ? [top(7, 0), top(35, 7) / 4] : null, C.lday);
  }
  // Eir'in cümlesine giren parça: en güçlü işaret; ekip bugünü zaten hafiflettiyse onun gördüğü
  const PARCA = { nabiz: n => n >= 2 ? 'nabzın iki sabahtır ' + n + ' atım yüksek' : 'nabzın iki sabahtır biraz yüksek', hrv: () => 'HRV değerin iki sabahtır düşük', uyku: () => 'son gecelerde her zamankinden az uyumuşsun', kosu: () => 'son koşunda nabzın her zamankinden yüksekti', yuk: () => 'son bir haftada her zamankinden çok yüklendin' };
  const parca = b => b.L.length ? PARCA[b.L[0].ne](b.L[0].n) : null;
  const adimParca = (X, b) => { const R = X.A.rec || {}; return parca(b) || (R.rhr && R.rhr.up ? 'bu sabah nabzın her zamankinden yüksek' : R.hrv && R.hrv.z <= -1 ? 'bu sabah HRV değerin düşük' : R.sleep && R.sleep.h < 6 ? 'dün gece az uyumuşsun' : null); };
  const sonAgri = X => { const N = E.gunluk(X.A, X.J); for (let k = X.d; k > X.d - 8; k--) { const g = N['day' + k] || {}; if (['up', 'down'].includes(g.ill)) return 'hasta'; if (+g.pain > 0) return 'agri'; } return null; };
  function yon(X, K) {
    const s = sonAgri(X); K.usen = 'sakin'; if (s) return 'neden.usen.' + s;
    const b = bak(X), P = C.weekPlan(X.A), g = girdi(X), gece = g.gece; K.v = { ...K.v, bak: b.bak.slice(0, 3) };
    if (P.ekip && P.ekip.adim >= 1) { K.v.isaret = adimParca(X, b); if (K.v.isaret) { K.usen = 'adim'; return 'neden.usen.adim'; } }
    K.usen = 'normal'; if (!gece && sonSapma(g) == null || !b.bak.length && !b.L.length) return 'neden.usen.veriyok'; if (gece && gece.kalan) return 'neden.usen.ilk';
    if (b.var) { K.usen = 'isaret'; K.v.isaret = parca(b); return 'neden.usen.isaret'; } if (!b.bak.length) return 'neden.usen.veriyok';
    return null;
  }
  const gir = (X, K) => { E.neden(X, 'usen', X.d); X.E.olay = X.E.olay.filter(o => !(o.ne === 'usen' && o.d === X.d)); olay(X, 'usen', { is: K.usen === 'normal' ? 0 : 1, k: (E.havaBugun(X) || {}).k || 'easy' }); K.niyet = { ne: 'usen' }; }; // is: işaretli, ağrılı ya da hafifletilmiş gün üşenme sayılmaz

  // ---- Kheiron ----
  const cap = X => C.weekPlan(X.A).ekip?.cap || 25, kisalt = (X, H, pay) => Math.max(20, Math.round(H.km * (C.weekPlan(X.A).minutes || 6.5) * pay / 5) * 5);
  // Bugün kısa ve kolay; asıl koşu başka güne, yer yoksa bu hafta düşer. Dönen: yeni gün ya da null
  function hafif(X, H, enErken, dk) { const en = E.hesap(X, { enErken }).uygun.find(x => E.secilir(H, x)); E.uygula(X, E.kimlik(H), en ? { yeni: en.d } : { dus: 1 }); E.kolayKos(X, dk); return en ? en.d : null; }
  const yerinde = (X, H, dk) => { E.kolayKos(X, dk); X.E.olay.at(-1).yerine = 1; }; // haftanın bu koşusu kısa hâliyle yapılır
  function isaretKart(X, H) {
    const dk = cap(X), v = E.bilgiV(X, H), koy = (q, ek) => E.kartKoy(X, q, { ...v, dk, ...ek }); E.diziYaz(X, H);
    if (!HARD.includes(H.k)) { const d = Math.min(dk, kisalt(X, H, 0.65)); yerinde(X, H, d); return koy('k.isaret.kolay', { dk: d }); }
    if (H.k === 'long') { const y = E.hesap(X, { enErken: X.d + 2 }).uygun.find(x => E.secilir(H, x)); if (!y) { const d = kisalt(X, H, 0.8); yerinde(X, H, d); return koy('k.isaret.kolay', { dk: d }); } return koy('k.isaret.uzun', E.yerV(X, hafif(X, H, X.d + 2, dk))); }
    const y = hafif(X, H, X.d + 2, dk); if (y == null) return koy('k.isaret.kolay'); olay(X, 'usensert'); return koy(X.A.rec && X.A.rec.rhr && X.A.rec.rhr.base != null ? 'k.isaret.sert' : 'k.isaret.sert.nabizsiz', E.yerV(X, y));
  }
  const oncekiUsen = X => { const L = X.E.olay.filter(o => o.ne === 'usen' && o.d < X.d && X.d - o.d <= 7 && !o.is).at(-1); return !!L && !kosular(X.A).some(r => C.lday(r.t) >= L.d) && !X.E.olay.some(o => o.ne === 'neden' && o.d > L.d && o.d < X.d); };
  // Diretilmeyen hâller: kötü hava, geç saat, yarışa az kala, aynı hafta ikinci kez
  function diretir(X) { const b = E.havaBugun(X), w = b && b.w; return !(w && w.k >= 1 || X.h >= 22 && b && X.h > E.geceye(b.at) + 2 || (C.goalContext(X.A)?.left ?? 99) <= 14 || X.E.olay.some(o => o.ne === 'diret' && E.pzt(o.d) === E.pzt(X.d))); }
  function bozSoz(X, H) {
    const Y = H.yarin, ot = H.oteki && !H.oteki.yapildi, plan = H.P.ses.filter(s => !s.opt && !s.ek).length, bag = X.E.olay.some(o => o.ne === 'bedava' && o.d === X.d - 1 && o.i0 === H.i0);
    const sigmaz = !Y || Y.b.includes('sayi') || Y.b.includes('yabanci') && ot && Object.keys(H.m0).some(i => Y.m[i] == null);
    if (X.d === H.mon + 6) return { q: 'k.boz.son', v: { plan: say(plan), olan: say(plan - 1) } };
    if (sigmaz) return ot && Object.keys(H.m0).length > 1 ? { q: bag ? 'k.boz.dun' : 'k.boz.sigmaz', v: { ara: HARD.includes(H.k) && HARD.includes(H.oteki.k) ? 1 : 0 } } : null;
    if (Y.b.includes('uzunara') && H.son > 0 && X.d + 1 - H.son > H.sinir) return { q: 'k.boz.ara', v: { n: say(X.d + 1 - H.son) } };
    const f = Y.b.includes('yabanci') && Y.oteki.find(i => !H.dows[C.dowOf(Y.m[i])]); if (f != null && f !== false) return { q: 'k.boz.gun', v: { oteki: H.P.ses[f].k, otekiYeni: C.dowOf(Y.m[f]) } };
    return Y.b.includes('eksilir') && HARD.includes(H.k) && H.refN.sert != null ? { q: 'k.boz.gelecek', v: {} } : null;
  }
  // Yarın daha iyi mi: dün koştuysa sert koşuya, hava yarın açılıyorsa her koşuya
  function yarinIyi(X, H) {
    if (SERT.includes(H.k) && kosular(X.A).some(r => C.lday(r.t) === X.d - 1)) return 0; const b = E.havaBugun(X), w = b && b.w, y = w && w.k >= 1 && E.havaBak(X, X.d + 1, b.at, b.km); return y && y.k === 0 ? 1 : null;
  }
  function normalKart(X, H) {
    const v = E.bilgiV(X, H), hs = v.hs, koy = (q, ek = {}) => E.kartKoy(X, q, { ...v, ...ek }), en = H.uygun.find(x => E.secilir(H, x)); E.diziYaz(X, H);
    if (oncekiUsen(X)) { const dk = Math.min(cap(X), kisalt(X, H, 0.8)); if (HARD.includes(H.k)) hafif(X, H, X.d + 1, dk); else yerinde(X, H, dk); return koy('k.usen.iki', { dk }); }
    if (en && en.derece === 'bedava') {
      E.uygula(X, hs, { yeni: en.d }, 1); olay(X, 'bedava', { i0: H.i0 }); const L = H.uygun.filter(x => x.derece === 'bedava' && E.secilir(H, x)).map(x => x.d).sort((a, b) => a - b), y = { ...E.yerV(X, en.d), yd: en.d }, i = en.d === X.d + 1 ? yarinIyi(X, H) : null;
      if (i != null) return koy('k.bedava.iyi', { ...y, iyi: i }); if (L.length > 1) return koy('k.bedava.iki', { ...y, son: GUN[C.dowOf(L.at(-1))] });
      const s = en.d + 1, ot = H.oteki && !H.oteki.yapildi; if (ot && s < H.mon + 7) return koy('k.bedava', { ...y, sonrayaKalirsa: YE(GUN[C.dowOf(s)]) + ' kalırsa', yari: en.d === X.d + 1 && !H.L.some(x => x.d === s && !x.b.includes('sayi')) ? 1 : 0 });
      E.uygula(X, hs, { yeni: en.d }); return koy('k.tekgun', y); // "oraya koydum" der, o yüzden hemen geçer
    }
    if (en && en.oteki.length) { const i = en.oteki[0]; E.uygula(X, hs, { yeni: en.d }, 1); return koy('k.kucuk', { ...E.yerV(X, en.d), yd: en.d, oteki: H.P.ses[i].k, otekiYeni: C.dowOf(en.m[i]) }); }
    if (!en && H.uygun.length) { const r = E.kaydirQ(X, { H }); return r && koy(r.q, r.v); } // yalnız hiç koşmadığı gün ya da pazartesi: sorulur
    const z = !en && diretir(X) && bozSoz(X, H); if (!z) { const r = E.kaydirQ(X, { H }); return r && koy(r.q, r.v); }
    olay(X, 'diret'); E.birak(X, H, 1); const o = E.usenOzet(X); if (o && o.s === 'gerekyok') { const D = { ...v, ...z.v }, i = E.sozSec(X, z.q, D); return koy('k.boz.defter', { ...z.v, n: say(o.n), kSay: o.y, devam: E.dolu(E.SOZ[z.q].s[i], D).split(/(?<=[.?!]) /)[0] }); }
    return koy(z.q, z.v);
  }
  E.NIYET.usen = (X, K, d) => { if (d !== X.d || K.usen === 'adim') return null; if (E.serbest(X.S)) return E.kaydir(X, K.usen === 'isaret' ? { enErken: X.d + 2 } : {}); const H = E.hesap(X); if (!H) return null; const o = E.usenOzet(X); return K.usen === 'isaret' || K.usen === 'normal' && o && o.s === 'hakli' ? isaretKart(X, H) : K.usen === 'normal' ? normalKart(X, H) : E.kaydir(X); };
  const kolaySil = X => { X.E.olay = X.E.olay.filter(o => !(o.ne === 'kolay' && o.d === X.d)); }, al = (X, K) => { if (K.v.yd != null) E.uygula(X, K.v.hs, { yeni: K.v.yd }); };
  const isaretSec = (X, o, K) => { if (!o.n) return; kolaySil(X); if (o.n === 2) E.uygula(X, K.v.hs, null); }; // dinlenince asıl koşunun yeni yeri kalır
  const bozSec = (X, o, K) => {
    if (o.n === 1) { E.uygula(X, K.v.hs, null); olay(X, 'ondk'); E.kisaSay(X, K.v.hs.km); E.kolayKos(X, 10); X.E.olay.at(-1).yerine = 1; }
    if (o.n === 2) { const dk = cap(X); E.uygula(X, K.v.hs, { dus: 1 }); E.kolayKos(X, dk); K.v.dk = dk; } if (o.n === 3) { E.uygula(X, K.v.hs, null); return E.bugunBirak(X, K); }
  };
  const BOZ = ['sigmaz', 'son', 'ara', 'gun', 'gelecek', 'dun', 'defter'].map(a => 'k.boz.' + a), hep = (L, f) => Object.fromEntries(L.map(q => [q, f]));
  E.ekle({
    soru: [[8, X => olaylar(X, 'usen', 7).filter(o => o.is).length >= 3 && E.sorali(X, 'agir.bes') >= 14 ? { q: 'agir.bes', tur: 'saglik' } : null]], // haftada üç kez işaretli üşenme: bir değişiklik mi var
    yon: { 'neden.usen.yok': yon },
    gir: { ...hep(['isaret', 'adim', 'yok', 'veriyok', 'ilk', 'agri', 'hasta', 'agri.son'].map(a => 'neden.usen.' + a), gir) },
    sec: {
      ...hep(['neden.usen.agri', 'neden.usen.hasta'], (X, o, K) => { if (!o.n) K.niyet = null; }), // "Evet": ağrı ya da hastalık yolu kendi kararını yazar
      ...hep(BOZ, bozSec), 'k.isaret.sert': isaretSec, 'k.isaret.sert.nabizsiz': isaretSec, 'k.isaret.uzun': isaretSec,
      'k.isaret.kolay': (X, o, K) => { if (!o.n) return; kolaySil(X); const r = E.kaydirQ(X); if (r) Object.assign(K.v, r.v); },
      'k.bedava': (X, o, K) => { if (!o.n) al(X, K); }, 'k.bedava.iki': (X, o, K) => { if (!o.n) al(X, K); }, 'k.bedava.iyi': (X, o, K) => { if (!o.n) al(X, K); }, 'k.kucuk': (X, o, K) => { if (o.n) al(X, K); },
      'k.usen.iki': (X, o, K) => { if (!o.n) return; const t = X.E.olay.find(y => y.ne === 'tasi' && y.d === X.d && y.i0 === K.v.hs.i0); kolaySil(X); if (t) { Object.assign(K.v, E.yerV(X, t.yeni), { yd: t.yeni }); return; } E.uygula(X, K.v.hs, null); return E.bugunBirak(X, K); },
    },
    soz: {
      'k.bedava': (X, v) => v.yari ? null : [1, 2], 'k.bedava.iyi': (X, v) => [v.iyi], 'k.boz.sigmaz': (X, v) => v.ara ? null : [1, 2], 'k.dinlen': (X, v) => HARD.includes(v.tur) ? null : [0],
    },
    dugme: hep(BOZ, (X, L, ek, K) => HARD.includes(K.v.tur) && K.v.oteki && !K.v.tek ? L : L.filter(o => o.h !== 'k.kolaya')),
    // ertesi sabah: üşenilen koşunun yeni gününü Kheiron tek cümleyle söyler; akşam kendi seçtiyse yinelemez
    kart: [[6, X => { if (X.h >= 14 || X.S.dur || X.S.ara || olaylar(X, 'ertesi', 1).length) return null; const u = X.E.olay.find(o => o.ne === 'usen' && o.d === X.d - 1), t = u && X.E.olay.find(o => o.ne === 'tasi' && o.d === X.d - 1 && o.yeni >= X.d && (o.gece || X.E.olay.some(y => y.ne === 'usensert' && y.d === X.d - 1)));
      if (!t || kosular(X.A).some(r => C.lday(r.t) === X.d - 1) && t.gece) return null; olay(X, 'ertesi'); return { q: 'k.ertesi.usen', v: { gun: C.dowOf(t.d), tur: t.k, ...E.yerV(X, t.yeni) } }; }]],
  });
  Object.assign(E, { kucukBak: bak });
  if (typeof module !== 'undefined') module.exports = E;
})(this);

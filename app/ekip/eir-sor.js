// Eir'e sor: o güne uyan hazır sorular. Cevap bugünkü plandan ve yazılı kurallardan gelir; koşu yasakken koşuyla ilgili her cevap sor.durdu olur.
(function (root) {
  const E = root.EKIP ? root.EKIP.eir : require('./eir.js'), { AY, SOZ, gun, sorular, kosular, dolu } = E, HARD = ['long', 'thr', 'int', 'spd']; let C = null;
  E.kurunca(c => { C = c; });
  // "sebebi ..." cümlesine giren ad hâli; anahtarlar soz.js CUNKU ile aynı
  const AD = { 'uyku.gece': 'dün geceki kısa uykun', 'uyku.hafta': 'günlerdir az uyuman', 'gece.ikili': 'vücudunun yorgun olması', 'gece.hrv7': 'bu hafta iyi toparlanamaman', 'gece.hrv1': 'bu sabah tam toparlanmamış olman', 'gece.nabiz1': 'bugün tam dinlenmemiş olman', 'gece.nabiz7': 'günlerdir tam dinlenememen',
    'yuk.form': 'üst üste çok koşman', 'yuk.tek': 'son uzun koşunun ağır geçmesi', 'yuk.sicrama': 'bu ara çok koşman', 'yuk.donus': 'aradan yeni dönmen',
    'beden.dur': 'kendini iyi hissetmemen', 'beden.hasta': 'hastalığın', 'beden.hastaSordu': 'daha iyileşmemiş olabilmen', 'beden.topal': 'ağrın', 'beden.agri': 'ağrın', 'beden.nezle': 'nezle olman', 'beden.iyilesme': 'hastalıktan yeni çıkman', 'beden.sordu': 'dünkü ağrın', 'beden.yorgun': 'yorgunluğun', 'beden.zor': 'son koşunun seni çok yorması', 'beden.kolayzor': 'kolay koşuların bile sana ağır gelmesi', 'beden.desen': 'bu ara çabuk yorulman', 'beden.kilo': 'kilo kaybetmen',
    'gelisim.agir': 'son koşularının ağır geçmesi' }, DUR = { belirti: 'bana söylediğin belirti', dinlenirken: 'dinlenirken de süren ağrın', nefes: 'nefesinin yetmemesi', doktor: 'doktorunun beklemeni istemesi', artan: 'üç gündür koşarken artan ağrın' };
  // Bugünün durumu: k kart, K ekip kararı, y takvimin bugünü, bitti koştu mu, yasak koşu yok
  function hal(X) {
    if (X.sorH) return X.sorH; const A = X.A, w = C.coach(A), P = C.weekPlan(A), K = P.ekip || {}, G = E.gunluk(A, X.J)['day' + X.d] || {}, y = C.calendar(A, P).days[0], s = (K.sebep || [])[0], bitti = kosular(A).some(r => C.lday(r.t) === X.d);
    const yasak = !!X.S.dur || !bitti && (w.kind === 'rest' && !!w.health || G.ill === 'down' || +G.pain >= 3), b = P.lim.bekle || {};
    return X.sorH = { w, P, K, bitti, yasak, var: !bitti && y && y.d === X.d && y.si != null && w.kind !== 'rest', y, neden: X.S.dur ? DUR[X.S.dur.ne] || DUR.belirti : G.ill === 'down' ? AD['beden.hasta'] : +G.pain >= 3 ? AD['beden.agri'] : s ? AD[s.kim + '.' + s.sinyal] : b.agri ? AD['beden.agri'] : null, dun: kosular(A).some(r => C.lday(r.t) === X.d - 1) };
  }
  const sirada = X => { const y = C.ilkGun(X.A, X.d + 1); return y.yeni != null ? y : null; }; // {yeni, yarin}
  const kacti = X => { if (E.serbest(X.S)) return null; for (let k = E.pzt(X.d); k < X.d; k++) { const a = (X.A.adv || []).filter(a => C.lday(a.d + 12 * 36e5) === k).at(-1); if (a && !['rest', 'done'].includes(a.kind) && !kosular(X.A).some(r => C.lday(r.t) === k) && !E.tasindi(X.A, k)) return true; } return false; };
  const kapali = X => X.E.not.filter(n => n.konu === 'gun' && n.son == null).slice(-2);
  const KISA = ['kisa', 'tekrarAz', 'uzunAz', 'erteleKolay', 'sigmadi'];
  // [soru, koşul]; önce güne özgü olanlar, en çok AY.sor soru; ağrı, hastalık ve defter her zaman yer bulur
  const SORU = [
    ['sor.kisaldi', (X, h) => h.var && KISA.includes(h.K.karar) && !!h.neden], ['sor.kalkti', (X, h) => !h.bitti && !h.var && !X.S.ara && (h.yasak || !!sirada(X) && (h.dun || !!h.neden))],
    ['sor.nabiz', X => !!(X.A.rec && X.A.rec.rhr && X.A.rec.rhr.fresh && X.A.rec.rhr.up)], ['sor.kacirdim', (X, h) => !X.S.ara && kacti(X) && (h.yasak || !!sirada(X))], ['sor.istemiyorum', (X, h) => h.var && !h.yasak], ['sor.one', X => E.bugunVar(X.A)],
    ['sor.gecyatis', (X, h) => h.var && !h.yasak && X.h < 20], ['sor.yavas', (X, h) => h.var && h.w.kind === 'easy'], ['sor.yemek', (X, h) => h.var && !h.yasak], ['sor.degisiklik', X => !X.S.dur && X.A.wkN > 1],
  ], HEP = ['sor.agri', 'sor.hasta', 'sor.tanima'], SAF = [...SORU.map(s => s[0]).filter(q => !['sor.nabiz', 'sor.istemiyorum', 'sor.one'].includes(q)), 'sor.ac', 'sor.durdu', 'sor.gun', 'sor.gun.kheiron', 'sor.tanima', 'sor.yok'];
  function liste(X) {
    const h = hal(X), L = SORU.map(([q, f], n) => f(X, h) && { q, y: SOZ[q].b, n }).filter(Boolean);
    const G = X.S.dur ? [] : kapali(X).map(n => ({ q: n.kaynak === 'kendi' ? 'sor.gun.kheiron' : 'sor.gun', y: dolu(SOZ['sor.gun'].b, { gun: n.w }), w: n.w, n: 20 + n.w })); L.splice(L.filter(s => s.n < 6).length, 0, ...G); // n sabittir: ekran açıkken liste değişse de basılan soru cevaplanır
    return [...L.slice(0, AY.sor - HEP.length), ...HEP.map((q, i) => ({ q, y: SOZ[q].b, n: 30 + i })), { q: 'sor.yok', y: SOZ['sor.yok'].b, n: 40 }];
  }
  const son = X => X.S.ara ? 'neden.agri.son' : +gun(X).pain >= 3 ? 'neden.agri.topal' : hal(X).yasak ? 'sor.durdu' : +gun(X).pain === 2 ? 'sor.agri.artan' : 'sor.agri.hafif';
  E.ekle({
    dugme: { 'sor.ac': X => liste(X).map(s => ({ y: s.y, n: s.n, h: s.q })) },
    sec: { 'sor.ac': (X, o, K) => { if (o.n >= 20 && o.n < 30) K.v.gun = o.n - 20; if (o.h === 'sor.istemiyorum') Object.assign(K.v, E.gunV(X)); } },
    veri: Object.fromEntries(['sor.kisaldi', 'sor.kalkti', 'sor.kacirdim', 'sor.durdu'].map(q => [q, X => ({ neden: hal(X).neden || AD['beden.dur'], ...sirada(X) })])),
    soz: { 'sor.kalkti': X => hal(X).neden && ['dinlen', 'ertele', 'bosUyari'].includes(hal(X).K.karar) || !hal(X).dun ? [1] : [0] },
    yon: { ...Object.fromEntries(['sor.kisaldi', 'sor.kalkti', 'sor.kacirdim', 'sor.gecyatis'].map(q => [q, X => hal(X).yasak ? 'sor.durdu' : null])), 'sor.hasta': X => hal(X).yasak ? 'sor.durdu' : null, 'sor.agri.hafif': X => E.eksik(X) || son(X), 'sor.agri.artan': X => E.eksik(X) || son(X) },
    gir: { 'sor.one': (X, K) => { K.niyet = { ne: 'one' }; } },
  });
  E.NIYET.one = X => { E.bugunKos(X.A); return X.E.kart; };
  // Pencere açılır: satırda bekleyen soru saklanır, yalnız cevap alınıp kapanınca geri gelir
  function sorAc(A) { const X = E.ctx(A), k0 = X.E.k; const es = k0 && k0.ilk === 'sor.ac' && saf(k0) ? k0.eski : k0; E.basla(X, 'sor.ac', { yer: 'p' }); X.E.k.eski = es || null; return X.E.k; }
  const saf = K => SAF.includes(K.q) && K.yol.every(y => y[0] === 'sor.ac');
  function sorKapandi(X) { const K = X.E.k; if (!K || K.ilk !== 'sor.ac') return false; if (saf(K)) { X.E.k = K.eski; return true; } delete K.eski; return false; }
  Object.assign(E, { sorAc, sorKapandi, sorSon: son });
  if (typeof module !== 'undefined') module.exports = E;
})(this);

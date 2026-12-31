// Eir'in defteri: S.eir.not içindeki notlar Eir'in bir iki cümlesi olur. Koşu kayıtlarından görülenler (eir-gordu.js) onların altında durur; tahmin yazılmaz. Sayfayı defter.js çizer.
// Satır: {id, metin, d, soru: dokununca ne denir, deg: "Artık değil" hangi soruyu getirir, plan: planı değiştiriyor mu}
(function (root) {
  const E = root.EKIP ? root.EKIP.eir : require('./eir.js'), { say } = root.EKIP ? root.EKIP.eirEk : require('./eir-ek.js'), { AY, SOZ, olay, olaylar, kosular, dolu } = E, SERT = ['thr', 'int', 'spd'], DF = AY.defter; let C = null;
  E.kurunca(c => { C = c; });
  const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'], TA = ['ta', 'ta', 'ta', 'da', 'ta', 'da', 'da', 'ta', 'de', 'de', 'da', 'ta'];
  const ayi = d => new Date(C.ldayT(d) + 12 * 36e5).getMonth(), yili = d => new Date(C.ldayT(d) + 12 * 36e5).getFullYear(),
    // on aydan eski kayıtta yıl da yazılır: "29 Aralık'ta" bir yıl sonra yanlış anlaşılır
    tarihte = (d, bugun) => new Date(C.ldayT(d) + 12 * 36e5).getDate() + ' ' + AYLAR[ayi(d)] + (bugun - d > 300 ? ' ' + yili(d) + ' günü' : "'" + TA[ayi(d)]), ayinda = (d, bugun) => (bugun - d > 300 ? yili(d) + ' ' : '') + AYLAR[ayi(d)] + ' ayında', HAVA = { yagmur: 'yağmuru', soguk: 'soğuğu', ruzgar: 'rüzgârı', sicak: 'sıcağı' };
  const takvim = X => X.dtk = X.dtk || (() => { try { const P = C.weekPlan(X.A); return C.calendar(X.A, P).days.filter(y => y.si != null); } catch (e) { return []; } })(), varMi = (X, f) => takvim(X).some(f), son = (X, g) => kosular(X.A).filter(r => X.d - C.lday(r.t) < g);
  // konu: (X, not) => [söz, sırası, bilgi, sonuç cümlesi hâlâ doğru mu] | null. Etki kalktıysa nottan son cümle çıkar
  const SATIR = {
    gun: (X, n) => n.son != null ? null : n.kaynak === 'kendi' ? (y => y && ['def.gun.sessiz', 0, { gun: n.w, tur: y.k === 'q' ? 'thr' : y.k, yeni: y.w }])(X.E.not.find(m => m.konu === 'yer' && m.d === n.d)) : n.kaynak === 'bos' ? ['def.gun.bos', 0, { gun: n.w }] : n.neden === 'yorgun' ? ['def.gun.yorgun', 0, { gun: n.w }] : ['def.gun.kapali', 1, { gun: n.w }, !kosular(X.A).some(r => C.lday(r.t) > n.d && C.dowOf(C.lday(r.t)) === n.w)],
    yer: (X, n) => n.nSay ? ['def.deneme', 0, { yeni: n.w, nSay: n.nSay }] : null,
    gunsec: (X, n) => n.deger === 'son' ? ['def.gunSecim', 0, {}, varMi(X, y => y.k === 'long' && y.dow > 4)] : n.deger === 'ici' ? ['def.gunSecim', 1, {}, (L => L.filter(r => C.dowOf(C.lday(r.t)) < 5).length * 2 > L.length)(son(X, 28))] : null,
    hava: (X, n) => HAVA[n.deger] ? ['def.hava.sevmez', 0, { havayi: HAVA[n.deger] }] : n.deger === 'hic' ? (h => h && (h[0] === h[1] ? ['def.hava.kacmaz', 0, {}] : h[0] >= h[1] * 0.8 ? ['def.hava.cogu', 0, {}] : null))(yagmurda(X)) : null,
    saat: (X, n) => { const L = son(X, 90).map(r => C.hourOf(r)), s = L.filter(h => h >= 4 && h < 11).length; return n.sa >= 21 || n.sa < 4 ? ['def.saat.gece', 0, {}] : n.sa >= 17 && s && s * 5 <= L.length ? ['def.saat', 0, { n: s }] : ['def.saat', 1, { saat: String(n.sa).padStart(2, '0') + ':00' }]; },
    sev: (X, n) => n.deger === 'uzun' ? ['def.sevdigi', 0, {}] : n.deger === 'hizli' ? ['def.sevdigi', 1, {}] : null,
    istek: (X, n) => ({ kafa: ['def.istek', 0, {}], uzun: ['def.istek', 1, {}], hiz: ['def.istek', 2, {}, varMi(X, y => SERT.includes(y.k))], saglik: ['def.istek', 3, {}] })[n.deger],
    engel: (X, n) => ({ vakit: ['def.erteleten', 0, {}], usen: ['def.erteleten', 1, {}], pek: ['def.erteleten', 2, {}] })[n.deger],
    sakat: (X, n) => ({ gecti: ['def.sakat', 0, {}], suruyor: ['def.sakat', 1, {}] })[n.deger],
    zor: (X, n) => ({ tempo: ['def.tur.zor', 0, {}, n.son > X.d], buyuk: ['def.tur.zor', 1, {}, n.son > X.d] })[n.deger],
    egilim: () => ['def.egilim', 0, {}], uzuyor: () => ['def.egilim', 1, {}],
    kaydir: () => ['def.kaydir', 0, {}], iyigelen: (X, n) => ({ bos: ['def.iyigelen', 0, {}], uyku: ['def.iyigelen', 1, {}] })[n.deger], biri: (X, n) => ['def.biri', 0, { gun: n.w }],
    kuvvet: (X, n) => n.deger === 'duzenli' ? ['def.kuvvet', 0, {}] : null, kotu: (X, n) => ({ rahat: ['def.kotu', 0, {}], neden: ['def.kotu', 1, {}] })[n.deger], saatsiz: () => ['def.saatsiz', 0, {}], hafta: (X, n) => ({ degisken: ['def.hafta', 0, {}], gunluk: ['def.hafta', 1, {}] })[n.deger],
  };
  const PLAN = ['gun', 'yer', 'gunsec', 'sev', 'sakat', 'zor', 'egilim', 'kaydir', 'biri', 'hafta'], GORDU = ['saat', 'egilim', 'uzuyor', 'kaydir', 'yer']; // GORDU: koşulardan görülüp koşucunun doğruladığı
  // "Artık değil" hangi soruyu getirir; o sorunun düğmesi aynı işi yapar. Silinen konu da bu soruyla on iki hafta sorulmaz
  const SOR = { istek: 'tanis.1', hafta: 'tanis.2.hiz', engel: 'tanis.3', sev: 'tanis.4', sakat: 'tanis.5', gunsec: 'tani.gun', hava: 'tani.hava', biri: 'tani.biri', kuvvet: 'tani.kuvvet', kotu: 'tani.kotu', zor: 'duzen.tur.neden', egilim: 'duzen.egilim', uzuyor: 'duzen.egilim.uzun', kaydir: 'duzen.kaydir' };
  const EK = { istek: 'tanis.y1', hafta: 'tanis.y2', engel: 'tanis.y3', sev: 'tanis.y4', sakat: 'tanis.y5', saat: 'duzen.saat', iyigelen: 'tani.iyigelen', zor: 'duzen.tur' };
  const silindi = (X, q) => olaylar(X, 'sil', DF.silGun).some(o => o.k && (SOR[o.k] === q || EK[o.k] === q));
  // Yağmurlu saatte koşulacak günlerden kaçında çıktı: [çıktığı, fırsat]
  function yagmurda(X) { const k = son(X, 365).filter(r => r.wx && r.wx.precip >= 0.5).length, v = X.E.olay.filter(o => o.ne === 'neden' && o.n === 'hava').length; return k + v >= DF.firsat ? [k, k + v] : null; }
  const cumle = (q, i, v, etki = true) => { let t = dolu(SOZ[q].s[i], v); if (t && !etki) t = t.replace(/(?<=[.?!]) [^.?!]+[.?!]$/, ''); return t; };

  function defter(A) {
    const X = E.ctx(A), L = [], koy = (id, y, o) => { const t = y && cumle(...y); if (t) L.push({ id, metin: t, ...o }); };
    for (const n of [...X.E.not].reverse()) { const f = SATIR[n.konu]; if (!f || n.konu === 'saatsiz' && L.some(y => y.id === 'saatsiz')) continue; const gordu = GORDU.includes(n.konu) || n.konu === 'hava' && n.deger === 'hic'; koy(n.konu + (n.konu === 'gun' ? n.w : n.konu === 'yer' ? n.k : ''), f(X, n), { d: n.d, plan: PLAN.includes(n.konu), deg: n.konu === 'gun' || !!SOR[n.konu], sor: n.kaynak === 'kendi' ? null : gordu ? 'def.dokun.gordu' : 'def.dokun.soyledi' }); }
    const gizli = k => olaylar(X, 'sil', DF.silGun).some(o => o.k === k), O = E.agriDizi(X.J, X.d).filter(o => o.son < X.d - 7).at(-1), g = O ? [...Array(O.son - O.bas + 1).keys()].filter(i => +(X.J['day' + (O.bas + i)] || {}).pain > 0).length : 0;
    if (g >= DF.agri && !gizli('agri')) koy('agri', ['def.agri.tarih', 0, { ay: ayinda(O.bas, X.d), n: g }], { d: O.son, sor: 'def.dokun.soyledi' });
    const u = E.usenOzet(X); if (u && u.s !== 'yari' && !gizli('usen')) koy('usen', u.s === 'gerekyok' ? ['def.usen', 0, { n: say(u.n), kSay: u.y }] : ['def.usen', 1, {}], { d: olaylar(X, 'usenson').at(-1).d, sor: 'def.dokun.gordu' });
    const y = X.S.goalT && C.goalContext(A), hf = y ? Math.floor(y.left / 7) : 0; if (hf >= 1 && X.S.goalD) koy('yaris', ['def.yaris', 0, { yaris: { 5000: '5 km yarışı', 10000: '10 km yarışı', 21097: 'yarı maraton', 42195: 'maraton' }[Math.round(+X.S.goalD)] || 'yarış', n: hf }], { d: 0, sor: null, sabit: 1 }); // hedef Ayarlar'dadır, buradan silinmez
    const G = E.gordukleri(A).filter(([k]) => k !== 'yagmur' || !L.some(n => n.id === 'hava')).map(([k, q, i, v, plan]) => ({ id: 'g.' + k, metin: cumle(q, i, v), d: -1, sor: 'def.dokun.kayit', plan: !!plan })).filter(n => n.metin);
    return [...L.sort((a, b) => b.d - a.d).slice(0, DF.not), ...G]; // söyledikleri önce, kayıtlardan görülenler sonra
  }
  const satir = (A, id) => defter(A).find(n => n.id === id), notu = (X, id) => X.E.not.find(n => SATIR[n.konu] && n.konu + (n.konu === 'gun' ? n.w : n.konu === 'yer' ? n.k : '') === id);
  const dokun = (A, id) => { const s = satir(A, id); return s && s.sor ? dolu(SOZ[s.sor].s[0], { tarihte: tarihte(s.d, C.lday(A.now)) }) : null; };
  // "Artık değil": {metin, sec: [[yazı, sıra]]}; birkaç adımlı soru Eir'in penceresinde açılır: {ac: soru}
  const ADIMLI = ['biri', 'zor', 'kaydir', 'egilim', 'uzuyor'];
  function duzelt(A, id) { const X = E.ctx(A), n = notu(X, id); if (!n) return null; if (n.konu === 'gun') return { metin: dolu(SOZ['def.degisti'].s[0], { gun: n.w }), sec: [['Uyuyor', 0], ['Uymuyor', 1]] }; const q = SOR[n.konu]; return ADIMLI.includes(n.konu) ? { ac: q } : q ? { metin: SOZ['def.degisti'].s[1], sec: SOZ[q].c.map(([y], i) => [y, i]) } : null; }
  function duzeltSec(A, id, i) {
    const X = E.ctx(A), n = notu(X, id); if (!n) return; if (n.konu === 'gun') { if (i === 0) E.gunAc(X, n.w); else n.d = X.d; return; }
    X.E.not = X.E.not.filter(m => m !== n); const q = SOR[n.konu], K = { ilk: q, q, v: {}, yol: [], ayar: 1 }, o = { n: i, h: SOZ[q].c[i][1] }; E.isle(X, q, o, K); // yeni cevap eskisinin yerine yazılır
  }
  // "Bunu sil": kayıt hemen silinir; geri() sayfa kapanana kadar eski hâline getirir
  function sil(A, id) {
    const X = E.ctx(A), s = satir(A, id); if (!s) return null; const once = JSON.stringify([X.E.not, X.E.olay]), n = notu(X, id);
    if (n) { X.E.not = X.E.not.filter(m => m !== n && !(n.konu === 'gun' && m.konu === 'yer' && m.d === n.d) && !(n.konu === 'hafta' && m.konu === 'pazar')); if (n.konu === 'gun') E.rastYaz(X, 'gun' + n.w, DF.silGun); }
    olay(X, 'sil', { k: n ? n.konu : id }); return { metin: SOZ[s.plan ? 'def.sil.plan' : 'def.sil'].s[0], geri: () => { const Y = E.ctx(A); [Y.E.not, Y.E.olay] = JSON.parse(once); } };
  }
  // "Beni baştan tanı": koşular, ağrı kayıtları ve planın olayları kalır
  function bastan(A) { const X = E.ctx(A); X.E.not = []; delete X.S.eirTan; X.E.olay = X.E.olay.filter(o => o.ne !== 'sil'); X.E.soru = X.E.soru.filter(s => !/^tani/.test(s.q)); X.E.k = null; }

  // En çok yirmi not: fazlası gelince planı değiştirmeyen en eski not çıkar
  E.ekle({ bak: [X => { const L = X.E.not.filter(n => SATIR[n.konu]); if (L.length <= DF.not) return; const e = L.filter(n => !PLAN.includes(n.konu)).sort((a, b) => a.d - b.d).slice(0, L.length - DF.not); X.E.not = X.E.not.filter(n => !e.includes(n)); }] });
  Object.assign(E, { defter, defterDokun: dokun, defterDuzelt: duzelt, defterSec: duzeltSec, defterSil: sil, bastan, silindi, yagmurda });
  if (typeof module !== 'undefined') module.exports = E;
})(this);

// Uyku antrenörü. Girdi: g.uyku = {h: dün gece (saat, yoksa null), avg7, avg60, son5: [saat]} ya da null.
(function (root) {
  const E = root.EKIP, AY = (E ? E.ayar : require('./ayar.js')).uyku, { clamp, saat, rapor } = E ? E.ortak : require('./ortak.js');
  function uyku(g) {
    const u = g.uyku; if (!u || u.h == null && u.avg7 == null) return [rapor('uyku', {})];
    // kısa gece sınırı: kişinin olağan uykusunun 1 saat altı; 14 geceden az veride genel sınır
    const L = u.avg60 != null ? clamp(u.avg60 - AY.pay, AY.alt, AY.ust) : AY.sinir, guven = u.avg60 != null ? 1 : AY.azVeri, Lg = L - AY.pay15, k = u.son5.filter(x => x < Lg).length, out = [];
    const d = { h: u.h != null ? saat(u.h) : null, n: u.avg60 != null ? saat(u.avg60) : null, a: u.avg7 != null ? saat(u.avg7) : null, k };
    if (u.h != null && u.h < Lg) { const on = u.son5.at(-2); out.push(rapor('uyku', { sinyal: 'gece', yon: -1, onem: clamp(AY.taban + AY.egim * (L - u.h) + (k >= 3 ? AY.ust3 : 0), 0, AY.enCok), guven, yumusar: true, kisa: 'dün gece ' + d.h + ' uyudun',
      bag: k >= 2 ? on != null && on < Lg && u.h >= on + AY.duzel ? 'duzel' : 'tekrar' : d.n ? 'ilk' : 'az', d })); }
    if (u.avg7 != null && u.avg7 < L) out.push(rapor('uyku', { sinyal: 'hafta', yon: -1, onem: clamp(AY.haftaTaban + AY.haftaEgim * (L - u.avg7), 0, AY.haftaEnCok), guven, kapsam: 'hafta', yumusar: true, kisa: 'son 7 gecede ortalama ' + d.a + ' uyudun', d }));
    else if (u.avg7 != null && u.avg7 < AY.genel) out.push(rapor('uyku', { sinyal: 'hafta', yon: -1, onem: AY.genelOnem, guven, bilgi: true, kisa: 'son 7 gecede ortalama ' + d.a + ' uyudun', d }));
    if (!out.length) out.push(u.h == null ? rapor('uyku', { sinyal: 'gelmedi', d }) : u.h >= AY.yeter ? rapor('uyku', { sinyal: 'iyi', yon: 1, onem: AY.iyi, guven, d }) : rapor('uyku', { sinyal: 'normal', d }));
    return out;
  }
  if (typeof module !== 'undefined') module.exports = uyku; else E.uyku = uyku;
})(this);

// Çizimlerin hâli: koşucunun gerçek ilerlemesi. Karar koduna bağlı değildir, kararı etkilemez; veri yoksa ilk ya da sakin hâl görünür.
// Uzun dönem (hoca, yuk, beden, gelisim) yalnız ileri gider: bütün geçmişin toplamına ya da en iyisine bakar, bir ara ya da kötü gün geriletmez.
// Kısa dönem (uyku, gece) her gün değişir.
(function (root) {
  const E = root.EKIP, AY = (E ? E.ayar : require('./ayar.js')).durum, kac = (x, L) => 1 + L.filter(s => x >= s).length;
  // g: {uyku: ekipGirdi().uyku, raporlar: karar().raporlar, dakika: [haftalık koşu dakikası, eskiden yeniye], tamam: hedefi tamamlanan hafta sayısı, kosu: toplam koşu, dusus: son 12 ayda aynı hızda nabız düşüşü (atım)}
  function durum(g) {
    const u = g.uyku, a = u && u.avg7, n = u && u.avg60, r = (g.raporlar || []).filter(x => x.kim === 'gece' && x.yon < 0), d = g.dakika || [];
    let enIyi = 0; for (let i = 0; i + 8 <= d.length; i++) enIyi = Math.max(enIyi, d.slice(i, i + 8).reduce((s, x) => s + x, 0) / 8);
    return {
      hoca: kac(g.tamam || 0, AY.hoca), yuk: kac(enIyi, AY.yuk), beden: kac(g.kosu || 0, AY.beden), gelisim: kac(g.dusus || 0, AY.gelisim),
      uyku: a == null ? 2 : n == null ? kac(a, AY.uykuSaat) : kac(a - n, AY.uyku), // olağan uykusuna göre; 14 geceden azsa saate göre
      gece: !r.length ? 1 : r.some(x => x.kapsam === 'hafta' || x.fren) ? 3 : 2
    };
  }
  if (typeof module !== 'undefined') module.exports = durum; else E.durum = durum;
})(this);

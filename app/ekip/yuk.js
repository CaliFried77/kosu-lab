// Yük antrenörü. Girdi: g.yuk = {asiri: form sınırın altında mı, form, tek: {oran, km, L30, gun} | null, sicrama, km14, taban14, donus: {g, n, need, sik: kişinin olağan aralığı mı} | null, uzun: bugün uzun koşu varsa {L30, ust} | undefined, yaris: hedef yarıştan bu yana gün | undefined} ya da null.
// Sınırların kendisi coach.js'tedir (load14, tekAsim, donus): tek yerde kalsın.
(function (root) {
  const E = root.EKIP, AY = (E ? E.ayar : require('./ayar.js')).yuk, { sayi, rapor } = E ? E.ortak : require('./ortak.js'), r0 = Math.round;
  function yuk(g) {
    const y = g.yuk, out = []; if (!y) return [rapor('yuk', {})]; const D = { k: r0(y.km14), t: r0(y.taban14) };
    if (y.asiri) out.push(rapor('yuk', { sinyal: 'form', yon: -1, onem: AY.form, kapsam: 'hafta', fren: 'dinlen', kisa: 'son haftaların yükü çok yüksek' }));
    if (y.donus) out.push(rapor('yuk', { sinyal: 'donus', yon: -1, onem: AY.donus, kapsam: 'hafta', kisa: y.donus.sik ? 'koşularının arası uzun' : y.donus.g + ' günlük aradan dönüyorsun', bag: y.donus.sik ? y.donus.n ? 'sikSonra' : 'sik' : y.donus.n ? 'basladi' : null, d: { g: y.donus.g, i: y.donus.n + 1, o: y.donus.n, need: y.donus.need } }));
    // sakatlıkla ilişkili olan tek koşunun aşımıdır; iki haftalık toplamın artışı değil (Frandsen 2025). O yüzden toplam yalnız hafif bir yorgunluk işareti
    if (y.tek) out.push(rapor('yuk', { sinyal: 'tek', yon: -1, onem: y.tek.oran > 1 ? AY.tekCok : AY.tek, kisa: 'son koşularından biri alıştığından çok uzundu', d: { gun: ['dünkü', 'önceki günkü'][y.tek.gun - 1] || y.tek.gun + ' gün önceki', km: sayi(y.tek.km), y: r0(y.tek.oran * 100) } }));
    if (y.sicrama) out.push(rapor('yuk', { sinyal: 'sicrama', yon: -1, onem: AY.sicrama, kisa: 'son 14 günün kilometresi hızlı arttı', d: D }));
    const sakin = y.taban14 > 5 && y.km14 < y.taban14 * AY.hafif ? 'hafif' : 'normal';
    if (!out.length && y.uzun) return [rapor('yuk', { sinyal: 'uzun', sakin, d: { ...D, l: sayi(y.uzun.L30), u: sayi(y.uzun.ust) } })]; // uzun koşu sabahı: tek koşu sınırını önceden söyler. Kheiron koşuyu kısalttıysa ya da kaldırdıysa sakin sözü söylenir
    if (!out.length && y.yaris) return [rapor('yuk', { sinyal: 'normal', bag: 'yaris', d: { ...D, g: y.yaris } })]; // yarıştan sonraki sakin günler
    return out.length ? out : [rapor('yuk', { sinyal: sakin, d: D })];
  }
  if (typeof module !== 'undefined') module.exports = yuk; else E.yuk = yuk;
})(this);

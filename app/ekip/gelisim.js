// Gelişim antrenörü: son iki koşunun nabzı, kişisel modelin beklediğinden ne kadar saptı.
// Girdi: g.gelisim = {r2, n: modelin gücü ve koşu sayısı, sapma: [önceki, son] atım, agirGun: uyarı kaç gündür sürüyor, uzun: on günü geçti mi} ya da null. Seansın türünü seçmek coach.js qualKind'dedir.
(function (root) {
  const E = root.EKIP, AY = (E ? E.ayar : require('./ayar.js')).gelisim, { clamp, rapor } = E ? E.ortak : require('./ortak.js'), r0 = Math.round;
  function gelisim(g) {
    const x = g.gelisim; if (!x || !(x.r2 > AY.r2) || x.n < AY.n) return [rapor('gelisim', { bag: g.iz || null })]; // iz: çok koşusu var ama nabzıyla hızı neden okunamıyor
    const agir = x.sapma.length > 1 && x.sapma.every(e => e >= AY.sapma); if (x.etken && !agir) return [rapor('gelisim', { sinyal: 'etken', d: { ne: x.etken } })];
    if (x.sapma.length < 2) return [rapor('gelisim', { sinyal: 'az' })];
    const m = (x.sapma[0] + x.sapma[1]) / 2;
    if (x.sapma.every(e => e >= AY.sapma)) return [rapor('gelisim', { sinyal: 'agir', yon: -1, onem: clamp(AY.taban + AY.egim * (m - AY.sapma), 0, AY.enCok), yumusar: true, kisa: 'son iki koşuda nabzın yüksekti', d: { m: r0(m), g: x.agirGun }, bag: x.uzun ? 'uzun' : null })];
    if (x.sapma.every(e => e <= -AY.iyiSapma)) return [rapor('gelisim', { sinyal: 'iyi', yon: 1, onem: AY.iyi, d: { m: r0(-m) } })];
    return [rapor('gelisim', { sinyal: 'normal' })];
  }
  if (typeof module !== 'undefined') module.exports = gelisim; else E.gelisim = gelisim;
})(this);

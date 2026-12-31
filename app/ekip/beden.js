// Beden ve his antrenörü: yalnız koşucunun yazdıkları. Hiçbir ölçüm bunları yumuşatmaz.
// Girdi: g.beden = {dur: 'dur'|'hasta'|'topal'|null, temkin: 'agri'|'nezle'|'iyilesme'|'sordu'|null, his: 'yorgun'|'zor'|'kolayzor'|'desen'|null, kilo: kgWhy'ın cümlesi ya da null, yazdi: bugün bir şey girdi mi, yorgunGun: üst üste yorgun yazılan gün, agriSonra: ağrıdan sonra iki ağrısız gün bekleniyor mu, sor: 'soru'|'soruUzun'|null (koşular ağır, ağrı yazılmamış)}.
(function (root) {
  const E = root.EKIP, AY = (E ? E.ayar : require('./ayar.js')).beden, { rapor } = E ? E.ortak : require('./ortak.js');
  const KISA = { dur: 'bugün dinlenmek istediğini yazdın', hasta: 'hastasın', hastaSordu: 'dün hastaydın', topal: 'topallatan bir ağrın var', agri: 'ağrın var', nezle: 'hafif soğuk algınlığı belirtilerin var', iyilesme: 'hastalıktan yeni çıktın', sordu: 'dün ağrı yazmıştın', yorgun: 'yorgun olduğunu yazdın', zor: 'son koşunu çok zor buldun', kolayzor: 'kolay koşuları zor buldun', desen: 'zor günlerden sonra ağırlaşıyorsun' };
  function beden(g) {
    const b = g.beden || {}, out = [], ek = (sinyal, onem, o) => out.push(rapor('beden', { sinyal, yon: -1, onem, kisa: KISA[sinyal], ...o }));
    if (b.dur) ek(b.dur, AY.dur, { fren: 'dinlen', bag: b.dur === 'hasta' && b.hastaGun >= 3 ? 'uzun' : null });
    else if (b.temkin) ek(b.temkin, AY.temkin, { kapsam: 'hafta', fren: 'kolay', bag: b.temkin === 'agri' && b.agriGun >= 3 ? 'uzun' : b.temkin === 'iyilesme' && b.son ? 'son' : null, d: { n: b.agriGun } });
    else if (b.his) ek(b.his, AY.his, b.his === 'yorgun' && b.yorgunGun >= 3 ? { bag: b.yorgunGun >= AY.yorgunDoktor ? 'doktor' : 'uzun', d: { n: b.yorgunGun } } : null);
    if (b.kilo) ek('kilo', AY.kilo, { kapsam: 'hafta', kisa: b.kilo, bag: /hastalık/.test(b.kilo) ? 'hasta' : null });
    return out.length ? out : [rapor('beden', { sinyal: b.yazdi ? 'yazdi' : 'sessiz', bag: b.agriSonra ? 'agriSonra' : b.sizi ? b.agriGun >= 3 ? 'siziUzun' : 'sizi' : b.yazdi ? null : b.sor || null, d: { n: b.agriGun } })];
  }
  if (typeof module !== 'undefined') module.exports = beden; else E.beden = beden;
})(this);

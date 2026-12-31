// Gece toparlanması antrenörü: HRV ve dinlenik nabız tek aile.
// Girdi: g.gece = {hrv: {bugun, z, low7, drop, both, iyi, now, base, r7, n7} | null, nabiz: {up, d, thr1, trend, d7, thr7, taze, tahminsiz} | null, sebep: 'sleep'|'run'|'part'|'week'|'none'|null} ya da null.
(function (root) {
  const E = root.EKIP, AY = (E ? E.ayar : require('./ayar.js')).gece, { clamp, sayi, rapor } = E ? E.ortak : require('./ortak.js'), r0 = Math.round;
  function gece(g) {
    const x = g.gece, v = x && x.hrv, h = x && x.nabiz; if (!v && !h) return [rapor('gece', x && x.kalan ? { sinyal: 'alisma', d: { k: x.kalan } } : {})]; // ilk üç hafta: kişinin normali henüz belli değil
    // sebep başka bir antrenörün konusuysa kök onunki olur: aynı hikâye iki kez sayılmaz. Sert koşunun beklenen etkisi yarı sayılır
    const kosu = x.sebep === 'run', kok = x.sebep === 'sleep' ? 'uyku' : kosu ? 'kosu' : 'gece', kat = kosu ? AY.beklenen : 1, iki = !!(v && h && h.up && v.both), out = []; // iki: iki gösterge aynı yönde (Buchheit 2014)
    const D = v ? { v: r0(v.now), b: r0(v.base), r: v.r7 != null ? r0(v.r7) : null } : {};
    if (v && v.drop && v.both) return [rapor('gece', { sinyal: 'ikili', yon: -1, onem: AY.ikili, kok, fren: 'dinlen', kisa: 'HRV\'n düştü, dinlenik nabzın yükseldi', d: D })];
    if (v && v.low7) out.push(rapor('gece', { sinyal: 'hrv7', yon: -1, onem: AY.hrvHafta, kapsam: 'hafta', kisa: 'HRV\'nin haftalık ortalaması normal aralığının altında', olc: D.r, d: D }));
    if (v && v.bugun && v.z != null && v.z <= -1) out.push(rapor('gece', { sinyal: 'hrv1', yon: -1, onem: clamp(AY.hrvTaban + AY.hrvEgim * (-v.z - 1) + (v.drop === 'two' ? AY.ikiGece : 0), 0, v.drop === 'two' ? AY.enCok : v.drop ? AY.tekGece : AY.tekTavan) * kat, kok,
      kisa: v.drop === 'two' ? 'HRV\'n son iki gecedir düşük' : 'bu sabahki HRV\'n düşük', bag: kosu ? 'kosu' : v.drop === 'two' ? 'iki' : null, d: D }));
    if (h && h.up) out.push(rapor('gece', { sinyal: 'nabiz1', yon: -1, onem: clamp(AY.nabizTaban + AY.nabizEgim * (h.d - h.thr1) + (iki ? AY.ikiGosterge : 0), 0, iki ? AY.enCok : AY.tekGece) * kat, guven: h.tahminsiz && !iki ? AY.tahminsiz : 1, kok,
      kisa: 'dinlenik nabzın normalinden ' + r0(h.d) + ' atım yüksek', bag: iki ? 'ikili' : kosu ? 'kosu' : null, d: { d: r0(h.d) } }));
    else if (h && h.trend === 1) out.push(rapor('gece', { sinyal: 'nabiz7', yon: -1, onem: clamp(AY.nabizHafta + AY.nabizHaftaEgim * (h.d7 - h.thr7), 0, AY.haftaEnCok), kapsam: 'hafta', kisa: 'dinlenik nabzın bir haftadır yüksek', olc: -2 * h.d7, d: { d: sayi(h.d7) } }));
    if (out.length) return out;
    if (v && v.iyi) return [rapor('gece', { sinyal: 'yukselis', yon: 1, onem: AY.yukselis, d: D })];
    if (v && v.bugun && v.z != null && v.z >= 0 || h && h.taze && h.d != null && h.d <= 0) return [rapor('gece', { sinyal: 'iyi', yon: 1, onem: AY.normal })];
    return [rapor('gece', { sinyal: 'normal' })];
  }
  if (typeof module !== 'undefined') module.exports = gece; else E.gece = gece;
})(this);

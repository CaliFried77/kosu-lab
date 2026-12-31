// "Üşeniyorum" denince bakılan küçük işaretler: olağan aralıkta kalan ama yorgunluğu düşündüren kaymalar. Başka hiçbir yer okumaz, koşucu bir şey demeden planı değiştirmez.
// Saf: R coach.js wellness çıktısı (ya da null), t bugün, son: son koşunun nabız sapması (ya da null), yuk: [son 7 gün, önceki dört haftanın haftalık ortalaması] (ya da null), gunOf: zaman → gün.
// Dönen {var, L: [{ne, guc 1-2, n}] güçlüden zayıfa, bak: bakılıp olağan çıkan değerler}
(function (root) {
  const Y = (root.EKIP ? root.EKIP.ayar : require('./ayar.js')).eir.kucuk;
  function kucuk(R, t, son, yuk, gunOf) {
    const L = [], bak = [], ort = a => (a[0] + a[1]) / 2, iki = (S, f) => { const M = new Map(S.map(x => [gunOf(x.t), f(x)])), k = M.has(t) ? t : t - 1; return M.has(k) && M.has(k - 1) ? [M.get(k - 1), M.get(k)] : null; };
    const yaz = (ne, guc, n) => guc ? L.push({ ne, guc, n }) : bak.push(ne), h = R && R.rhr, v = R && R.hrv, u = R && R.sleep;
    if (h && h.base != null) { // bugünün değeri kesinleşmediyse gün sonu tahmini; o da yoksa son iki bitmiş gün
      const S = [...h.series, ...(h.live && h.live.est != null ? [{ t: h.live.t, v: h.live.est }] : [])], z = iki(S, x => x.v - h.base); if (z) { const m = ort(z), s = m / h.sd, art = Math.min(...z) > 0; yaz('nabiz', art && m >= Y.nabiz && s >= 1 ? 2 : art && s >= Y.zayif ? 1 : 0, Math.round(m)); }
    }
    if (v && v.base != null) { const z = iki(v.series, x => (Math.log(x.v) - Math.log(v.base)) / v.sd); if (z) { const m = -ort(z), art = Math.max(...z) < 0; yaz('hrv', art && m >= 1 ? 2 : art && m >= Y.zayif ? 1 : 0); } }
    if (u && u.avg60 != null) { const z = iki(u.series, x => x.v); if (z) yaz('uyku', z.every(x => u.avg60 - x >= Y.uyku) ? 1 : 0); }
    if (yuk && yuk[1] > 0) yaz('yuk', yuk[0] >= Y.yuk * yuk[1] ? 1 : 0);
    if (son != null) yaz('kosu', son >= Y.kosu ? 1 : 0);
    L.sort((a, b) => b.guc - a.guc); return { var: L.reduce((a, x) => a + x.guc, 0) >= 2, L, bak };
  }
  if (typeof module !== 'undefined') module.exports = kucuk; else root.EKIP.kucuk = kucuk;
})(this);

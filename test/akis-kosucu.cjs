// Saniye saniye kaydı olan uydurma koşular: nabız hızı 60 sn geriden izler, rüzgâr ve yorgunluk bilinen kadar eklenir. Yer uydurmadır (açık deniz).
const K = require('../app/kayma.js'), HR = v => 100 + 20 * v; // 3,0 m/sn → 160, 3,6 → 172, 4,0 → 180
const KISI = { lthr: 172, hrmax: 190, vEsik: 3.6, vMax: 4.0, vKolay: 3.0 };
// parca: [[sn, hız, kadans?]]; o: {git: gidiş dönüş, w: {u10, from, T}, kay: atım/saat, tirman: ikinci yarıda eğim}
function kos(parca, o = {}) {
  const s = { time: [], distance: [], velocity_smooth: [], heart_rate: [], altitude: [], cadence: [], location: [] }, top = parca.reduce((a, p) => a + p[0], 0), f = 1 - Math.exp(-1 / 60); let t = 0, d = 0, x = 0, y = 5, L = parca[0][1], Lw = 0, Lg = 0;
  for (const [n, v, c = 170] of parca) for (let i = 0; i < n; i++) {
    const don = o.git && t >= top / 2 ? -1 : 1, g = o.tirman && t >= top / 2 ? o.tirman : 0, dw = o.w ? K.denkHiz(v, K.ruz2(o.w.u10) * Math.cos((o.w.from - (don > 0 ? 90 : 270)) * Math.PI / 180), 70, o.w.T) - v : 0;
    L += f * (v - L); Lw = t ? Lw + f * (dw - Lw) : dw; Lg += f * (v * 3.3 * g - Lg);
    s.time.push(t); s.distance.push(d); s.velocity_smooth.push(v); s.cadence.push(c); s.altitude.push(y); s.location.push([40, -40 + x / (111195 * Math.cos(40 * Math.PI / 180))]); s.heart_rate.push(HR(L) + 20 * (Lw + Lg) + (o.kay || 0) * t / 3600 + (o.ek || 0)); t++; d += v; x += v * don; y += v * g; }
  return s;
}
const ruzgar = (u10, yon, T) => ({ wind_speed: u10, wind_direction: yon, temperature: T });
// Bir koşucunun altı ayı: haftada üç koşu. tip: dengeli | tempocu | az (haftada bir, hep hızlı) → {runs, perf, lt, dec: {}, akis: {kimlik: akış}}
function gecmis(now, tip = 'dengeli', hafta = 26) {
  const DAY = 864e5, D = { runs: [], perf: {}, lt: {}, dec: {} }, akis = {}; let n = 0;
  const ekle = (gun, parca, o = {}) => { const s = kos(parca, { git: 1, ...o }), id = 'u' + n++, T = s.time.at(-1), m = s.distance.at(-1), hr = s.heart_rate.reduce((a, x) => a + x, 0) / s.time.length, be = {};
    for (const [k, q] of [['Fastest1k', 1000], ['Fastest5k', 5000]]) if (m >= q && o.yaris) be[k] = Math.round(q / parca[0][1]);
    akis[id] = s; D.runs.push({ id, t: now - gun * DAY, dist: m, time: T, v: m / T, name: 'Koşu', sport: 'Run', cad: 170, elev: 5, wx: o.w ? ruzgar(o.w.u10, o.w.from === 270 ? 'W' : 'E', o.w.T) : null }); D.perf[id] = { hr, mx: Math.max(...s.heart_rate), be }; };
  for (let h = hafta; h >= 1; h--) { const g = h * 7 - 5, T = Math.round(15 + 11 * Math.sin(h / 4)), w = { u10: 2 + h % 5, from: h % 2 ? 270 : 90, T }, sic = 0.6 * Math.max(0, T - 8), v = 2.35 + h % 4 * .05;
    if (tip === 'az') { ekle(g, [[300, 2.5], [1800, 3.25], [300, 2.4]], { w }); continue; }
    ekle(g + 4, [[2700, v]], { w, kay: sic }); if (h % 8 === 0) ekle(g + 2, [[1400, 3.6]], { w, yaris: 1 });
    else if (tip === 'tempocu') ekle(g + 2, [[600, 2.45], [1800, 3.3 + h % 3 * .04], [300, 2.5]], { w }); else ekle(g + 2, [[780, 2.45], ...[0, 1, 2, 3].flatMap(() => [[180, 3.8], [150, 2.1]]), ...[0, 1].flatMap(() => [[25, 4.9], [95, 2]]), [400, 2.6]], { w });
    ekle(g, [[3900, v - .05]], { w, kay: sic }); }
  return { ...D, akis };
}
module.exports = { kos, gecmis, KISI, HR, ruzgar };

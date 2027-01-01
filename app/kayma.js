// Nabız kayması ve sebepleri: koşunun ikinci yarısında nabız neden yükseldi? Tempo, yokuş, rüzgâr ve sıcağın payı ayrılır, geri kalanı dayanıklılığın payıdır.
// ozet() akıştan bir kez çıkarılır ve saklanır (dec.ky). coz() havayı ve kişisel katsayıları sonradan katar: hava geç gelse de, katsayı değişse de akış yeniden istenmez.
(function (root) {
  const CR = 3.8, CDA = 0.24, EV = 0.35, EA = 1.2; // J/kg/m; m²; karşı ve arka rüzgârda görünen verim (Davies 1980; karşı rüzgâr da Silva 2022 ile uyumlu)
  const TAU = 60, B0 = 24;                         // nabzın hıza uyma süresi (sn) ve 1 m/sn'nin nabız karşılığı (Hunt 2015: 57,6 sn; 24,2 atım)
  const DIK = 0.03, YON = 16, FARK = 0.12;         // dik sayılan eğim; yön dilimi; iki yarının hızı bundan çok ayrılırsa kıyas yapılmaz
  const SD = 1.8, T0 = 15, SICAK = 28;             // rüzgârsız günlerde iki yarı farkının kendi oynaması (atım); sıcağın sayıldığı °C; tek koşudan hüküm verilmeyen °C
  const RAHAT = 0.03, ZOR = 0.05;                  // rahat taşıdı / biraz zorladı / zorladı
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), rad = x => x * Math.PI / 180, rho = T => 101325 / (287.05 * (T + 273.15)), ruz2 = (u, z0 = 0.1) => u * Math.log(2 / z0) / Math.log(10 / z0);
  function bedel(v, head, kg, T) { const q = 0.5 * rho(T) * CDA, r = v + head, F0 = q * v * v, dF = q * r * Math.abs(r) - F0; return CR + F0 / (kg * EV) + dF / (kg * (dF > 0 ? EV : EA)); }
  // rüzgârda v hızıyla koşmanın gücü, durgun havada hangi hıza denk?
  function denkHiz(v, head, kg, T) { const P = v * bedel(v, head, kg, T); let lo = 0.3, hi = v * 3; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; m * bedel(m, 0, kg, T) > P ? hi = m : lo = m; } return (lo + hi) / 2; }
  // s: akış; hr: ayıklanmış nabız; mask: hızlanma ve kuyruğu (kıyasa girmez).
  // → {h1, a: nabız artışı, v: hız farkı, g: yokuş farkı, v1, v2, y1, y2: her yönde geçen sürenin binde payı} | {x: 1} (iki yarının temposu çok farklı) | null (kıyasa yetecek bölüm yok)
  function ozet(s, hr = s && s.heart_rate, mask) {
    const t = s && s.time, d = s && s.distance, n = t ? t.length : 0; if (!hr || !d || n < 60) return null;
    const N = Math.round(t[n - 1] - t[0]); if (!(N >= 2400) || N > 2e5) return null;
    const al = s.altitude, lo = s.location && s.location.length === n ? s.location : null, c = s.cadence, F = () => new Float64Array(N + 1), D = F(), H = F(), Y = F(), X1 = F(), X2 = F(), C = F().fill(180), yok = new Uint8Array(N + 1), L0 = lo && lo.find(p => p), cs = L0 ? Math.cos(rad(L0[0])) * 111195 : 0;
    for (let i = 1; i < n; i++) { const a = Math.round(t[i - 1] - t[0]), e = Math.min(N, Math.round(t[i] - t[0])), P = lo && lo[i - 1], R = lo && lo[i];
      for (let k = a; k <= e; k++) { const q = e > a ? (k - a) / (e - a) : 0; D[k] = d[i - 1] + (d[i] - d[i - 1]) * q; H[k] = hr[i - 1]; if (al) Y[k] = al[i - 1] + (al[i] - al[i - 1]) * q; if (P && R) { X1[k] = (P[0] + (R[0] - P[0]) * q) * 111195; X2[k] = (P[1] + (R[1] - P[1]) * q) * cs; } if (c) C[k] = c[i - 1]; if (e - a > 30) yok[k] = 1; else if (mask && mask[i - 1]) yok[k] = yok[k] || 2; } }
    const S = new Float64Array(N + 2); for (let k = 0; k <= N; k++) S[k + 1] = S[k] + Y[k]; const ys = k => { const a = Math.max(0, k - 30), e = Math.min(N + 1, k + 31); return (S[e] - S[a]) / (e - a); };
    const f = 1 - Math.exp(-1 / TAU), U = []; let Lv, Lg, dur = -1e9;
    for (let k = 0; k <= N; k++) {
      const a = Math.max(0, k - 10), e = Math.min(N, k + 10), m = D[e] - D[a], v = m / (e - a), g = al ? clamp((ys(e) - ys(a)) / Math.max(5, m), -0.1, 0.1) : 0;
      if (!k) { Lv = v; Lg = 0; } else { Lv += f * (v - Lv); Lg += f * (v * 3.3 * g - Lg); } // nabız hızı ve yokuşu geriden izler
      if (v < 1.6 || C[k] < 140 || yok[k] === 1 || Math.abs(g) > DIK) dur = k;              // duruş, yürüyüş ve dik yol, sonraki 2 dakikayla birlikte kıyasa girmez
      if (k >= 600 && k - dur > 120 && H[k] > 40 && !yok[k]) { const dx = X1[e] - X1[a], dy = X2[e] - X2[a]; U.push([k, H[k], Lv, Lg, dx || dy ? (Math.round(Math.atan2(dy, dx) / (2 * Math.PI) * YON) + YON) % YON : -1]); }
    }
    if (U.length < 1200) return null; const orta = (U[0][0] + U[U.length - 1][0]) / 2, h = [U.filter(x => x[0] < orta), U.filter(x => x[0] >= orta)]; if (h.some(x => x.length < 480)) return null;
    const o = (q, j) => q.reduce((a, x) => a + x[j], 0) / q.length, v1 = o(h[0], 2), v2 = o(h[1], 2), R = (x, k) => +x.toFixed(k); if (Math.abs(v2 / v1 - 1) > FARK) return { x: 1 };
    const yon = q => { const B = new Array(YON).fill(0); for (const x of q) if (x[4] >= 0) B[x[4]]++; return B.map(x => Math.round(1000 * x / q.length)); };
    return { h1: R(o(h[0], 1), 1), a: R(o(h[1], 1) - o(h[0], 1), 2), v: R(v2 - v1, 4), g: R(o(h[1], 3) - o(h[0], 3), 4), v1: R(v1, 3), v2: R(v2, 3), ...(lo ? { y1: yon(h[0]), y2: yon(h[1]) } : {}) };
  }
  const SAK = new WeakMap(); // analiz günde çok kez kurulur: aynı koşunun rüzgâr payı bir kez hesaplanır
  function ruzFark(ky, w, kg) {
    const key = w.u10 + '|' + w.from + '|' + w.T + '|' + kg, q = SAK.get(ky); if (q && q[0] === key) return q[1];
    const U = ruz2(w.u10), T = Number.isFinite(w.T) ? w.T : T0, ek = (Y, v) => Y.reduce((a, x, i) => x ? a + x / 1000 * (denkHiz(v, U * Math.cos(rad(w.from - i * 360 / YON)), kg, T) - v) : a, 0), d = ek(ky.y2, ky.v2) - ek(ky.y1, ky.v1);
    SAK.set(ky, [key, d]); return d;
  }
  // w: {u10 (m/sn), from (derece), T (°C)} | null; p: {b: kişisel nabız–hız eğimi, kg, k: kişisel rüzgâr çarpanı, c: kişisel sıcak katsayısı | null}. Paylar atım; p: geri kalanın ilk yarı nabzına oranı
  function coz(ky, w, p = {}) {
    if (!ky || !ky.h1) return null; const b = clamp(p.b || B0, 12, 36), T = w && Number.isFinite(w.T) ? w.T : null;
    const ham = w && ky.y1 && Number.isFinite(w.u10) && Number.isFinite(w.from) ? b * ruzFark(ky, w, p.kg || 70) : null, r = { h1: ky.h1, artis: ky.a, tempo: b * ky.v, yokus: b * ky.g, ruzgar: ham == null ? null : ham * (p.k ?? 1), ruzgarHam: ham, T };
    r.ara = r.artis - r.tempo - r.yokus; r.sicak = p.c > 0 && T != null ? Math.max(0, p.c * (T - T0)) : null; // sıcağın payı yalnız kişisel katsayı varsa sayıya döner
    r.kalan = r.ara - (r.ruzgar || 0) - (r.sicak || 0); r.p = r.kalan / ky.h1; return r;
  }
  // Rüzgâr çarpanı 1'den (araştırma) başlar, koşular biriktikçe kişinin kendi yollarına kayar; en az 0,25, çünkü yol ne kadar kuytu olsa da rüzgârın etkisi sıfır olmaz (kendi seçimimiz). L: [{x: beklenen rüzgâr payı, y: olağan kayma ve sıcak çıkınca kalan}]
  function carpan(L) { const xx = L.reduce((a, q) => a + q.x * q.x, 0), xy = L.reduce((a, q) => a + q.x * q.y, 0), on = 1 / 0.25, v = 1 / (SD * SD); return clamp((on + xy * v) / (on + xx * v), 0.25, 1.5); }
  // Kişisel sıcak katsayısı: kalan ~ a + c·sıcaklık. En az 20 koşu, en az 12 °C aralık ve c ≥ 2·se yoksa null
  function sicakKat(L) {
    const n = L.length; if (n < 20) return null; const m = g => L.reduce((a, q) => a + g(q), 0) / n, mx = m(q => q.T), my = m(q => q.y), sx = L.reduce((a, q) => a + (q.T - mx) ** 2, 0), Ts = L.map(q => q.T);
    if (!(sx > 0) || Math.max(...Ts) - Math.min(...Ts) < 12) return null; const c = L.reduce((a, q) => a + (q.T - mx) * (q.y - my), 0) / sx, a = my - c * mx, se = Math.sqrt(L.reduce((z, q) => z + (q.y - a - c * q.T) ** 2, 0) / (n - 2) / sx); return c > 0 && c >= 2 * se ? { c, a } : null;
  }
  // Kişinin katsayıları. K: [{ky, w}], son bir yılın ölçülebilen koşuları
  function ogren(K, p) {
    const L = K.map(q => ({ r: coz(q.ky, q.w, p) })).filter(q => q.r && q.r.T != null).map(({ r }) => ({ T: r.T, y: r.ara, x: r.ruzgarHam })), S = sicakKat(L), Y = L.filter(q => q.x != null), o = Y.length ? Y.reduce((a, q) => a + q.y, 0) / Y.length : 0;
    return { ...p, c: S ? S.c : null, k: carpan(Y.map(q => ({ x: q.x, y: q.y - (S ? S.a + S.c * q.T : o) }))) };
  }
  const seviye = r => r.p < RAHAT ? 0 : r.p < ZOR ? 1 : 2;
  const api = { ozet, coz, ogren, carpan, sicakKat, seviye, bedel, denkHiz, ruz2, SD, T0, SICAK, RAHAT, ZOR };
  if (typeof module !== 'undefined') module.exports = api; else root.KAYMA = api;
})(this);

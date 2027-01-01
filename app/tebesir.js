// Piramidin tebeşir çizimi. Ölçüler kişiye göre değiştiği için hazır resim olamaz, tuvale çizilir.
// Renkler madalya ve derece rozetlerindeki tebeşirden ölçüldü (r-S, r-B, r-D, m-zirve); koyu kırmızı aynı ailenin z5b tonu.
// Gündüzde süzgeç yerine kendi renkleri var: ters çevirme koyu kırmızıyı pembeye çeviriyor.
(function (root) {
  const GECE = { sut: [242, 237, 224], kat: [[156, 188, 207], [246, 192, 108], [226, 139, 97], [205, 82, 58]], bos: [122, 128, 134] },
    GUNDUZ = { sut: [30, 34, 38], kat: [[47, 97, 126], [176, 112, 14], [190, 88, 42], [146, 38, 20]], bos: [150, 158, 164] };
  const karma = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  function pur(x, y, s) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), p = karma(i, j, s), q = karma(i + 1, j, s), r = karma(i, j + 1, s), t = karma(i + 1, j + 1, s); return p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b; }
  const adim = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // liste: {yol: [[x, y]…], kalin, renk, tohum, kuru?, kesik?} çizgi ya da {alan: [[x, y]…], renk, tohum, yogun?} tarama
  function ciz(tuval, w, h, liste, dpr = 2) {
    const W = tuval.width = Math.round(w * dpr), H = tuval.height = Math.round(h * dpr), c = tuval.getContext('2d'), G = c.createImageData(W, H), A = G.data;
    const koy = (i, r, a) => { const e = A[i + 3] / 255, n = a + e * (1 - a); if (!(n > 0)) return; for (let k = 0; k < 3; k++) A[i + k] = (r[k] * a + A[i + k] * e * (1 - a)) / n; A[i + 3] = 255 * n; };
    for (const q of liste) {
      const P = q.yol || q.alan, s = q.tohum, pay = (q.kalin || 0) + 3, xs = P.map(p => p[0]), ys = P.map(p => p[1]);
      const x0 = Math.max(0, Math.floor((Math.min(...xs) - pay) * dpr)), x1 = Math.min(W, Math.ceil((Math.max(...xs) + pay) * dpr)), y0 = Math.max(0, Math.floor((Math.min(...ys) - pay) * dpr)), y1 = Math.min(H, Math.ceil((Math.max(...ys) + pay) * dpr));
      const bas = [0]; for (let i = 1; i < P.length; i++) bas[i] = bas[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      for (let py = y0; py < y1; py++) for (let px = x0; px < x1; px++) {
        let x = px / dpr, y = py / dpr, a = 0;
        if (q.yol) { // kalın çizgi: el titremesi, pütürlü kenar, yer yer kuruyan tebeşir
          const tx = x + (pur(x / 26, y / 26, s) - .5) * 3, ty = y + (pur(x / 26, y / 26, s + 9) - .5) * 3; let en = 1e9, yer = 0;
          for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], dx = P[i][0] - ax, dy = P[i][1] - ay, u = Math.min(1, Math.max(0, ((tx - ax) * dx + (ty - ay) * dy) / (dx * dx + dy * dy || 1))), m = Math.hypot(tx - ax - u * dx, ty - ay - u * dy); if (m < en) { en = m; yer = bas[i - 1] + u * (bas[i] - bas[i - 1]); } }
          if (en > pay) continue; if (q.kesik && yer % q.kesik > q.kesik * .58) continue;
          const yari = q.kalin / 2 * (.86 + .3 * pur(yer / 22, 3.3, s)), kenar = (pur(x / 1.3, y / 1.3, s + 1) - .5) * .85 + (pur(x / 3.4, y / 3.4, s + 2) - .5) * 1.1;
          a = adim(yari + kenar - en, -.25, .3);
          if (a > 0) { const kuru = adim(pur(yer / 34, 7.7, s + 3), .58, .92) * (q.kuru ?? 1), delik = pur(x / 1.25, y / 1.25, s + 4) * .7 + pur(x / .6, y / .6, s + 5) * .3; a *= 1 - adim(delik, .86 - .36 * kuru, .9 - .36 * kuru); }
        } else { // tarama: tebeşirin yanıyla, tek yöne doğru
          const X = x + (pur(x / 5, y / 5, s + 6) - .5) * 4, Y = y + (pur(x / 5, y / 5, s + 7) - .5) * 2; let ic = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if (yi > Y !== yj > Y && X < (xj - xi) * (Y - yi) / (yj - yi) + xi) ic = !ic; }
          if (!ic) continue;
          const u = x * .82 + y * .57, v = -x * .57 + y * .82, sut = pur(v / 2.3, u / 55, s) * .62 + pur(v / 7, u / 90, s + 1) * .38, tane = pur(x / .75, y / .75, s + 2) * .6 + pur(x / 1.6, y / 1.6, s + 3) * .4;
          a = adim(sut * .55 + tane * .45, .6 - .22 * (q.yogun ?? 1), .68 - .22 * (q.yogun ?? 1)) * (q.saydam ?? .78);
        }
        if (a > 0) koy((py * W + px) * 4, q.renk, a);
      }
    }
    c.putImageData(G, 0, 0);
  }
  // Üçgen: cx taban ortası, y0 taban, B taban eni, H boy. en: katların genişlik çarpanı (PIRAMIT.piramit().en) → çizim listesi
  function ucgen({ cx, y0, B, H, en, ara = 7, kalin = 4.6, renk = GECE }) {
    const L = [], kh = (H - 3 * ara) / 4, gen = u => B * (1 - u / H), orta = [];
    for (let k = 0; k < 4; k++) { const a = k * (kh + ara), b = a + kh, e = en[k], g0 = Math.max(9, gen(a) * e) / 2, g1 = k === 3 ? 0 : Math.max(5, gen(b) * e) / 2, ya = y0 - a, yb = y0 - b, r = renk.kat[k], s = 11 + k * 20;
      const K = k === 3 ? [[cx - g0, ya], [cx + .5, yb], [cx + g0, ya]] : [[cx - g0, ya], [cx - g1, yb], [cx + g1, yb], [cx + g0, ya]];
      L.push({ alan: K, renk: r, tohum: s }, { yol: [...K, [cx - g0 - 2, ya + .5]], kalin, renk: r, tohum: s + 7 }); orta.push({ y: (ya + yb) / 2, sag: cx + (g0 + g1) / 2 }); }
    const t = kalin * 1.4, o = B / H * t; // dengeli üçgen, katların hemen dışından
    L.push({ yol: [[cx - B / 2 - o - 3, y0 + t], [cx - .5, y0 - H - t * 1.9], [cx + B / 2 + o + 3, y0 + t], [cx - B / 2 - o - 7, y0 + t + 1]], kalin: kalin * .6, renk: renk.sut, tohum: 5, kuru: .8 });
    return { liste: L, orta };
  }
  // Üçgenin ölçüleri. w: tuvalin eni, yb: yanındaki yazının bir kat için istediği boy. Taşan kat sığmıyorsa üçgen daralır
  function yerles(G, w, yb = 0) {
    const ara = 7, pay = Math.max(1, ...G.en.map((e, i) => e * (1 - i * .25))), B = Math.min(206, Math.max(176, 206 * G.boy / .93), (w - 20) / pay), H = Math.max(172, B * .97, 4 * yb - ara), h = Math.round(H) + 34;
    return { cx: w / 2, y0: h - 16, B, H, h, ara, en: G.en };
  }
  // Koşu sayfasının küçük üçgeni: dolu (0–1) her katın bu koşuda ne kadar dolduğu
  function kucuk({ cx, y0, B, H, dolu, kalin = 3.4, renk = GECE }) {
    const L = [], ara = 5, kh = (H - 3 * ara) / 4, gen = u => B * (1 - u / H);
    for (let k = 0; k < 4; k++) { const a = k * (kh + ara), ya = y0 - a, yb = ya - kh, g0 = gen(a) / 2, g1 = k === 3 ? 0 : gen(a + kh) / 2, d = Math.min(1, dolu[k]), s = 200 + k * 20;
      if (d > .04) { const x = cx - g0 + 2 * g0 * d, sag = t => cx + g0 + (g1 - g0) * t, K = [[cx - g0, ya]]; const sol = t => cx - g0 + (g0 - g1) * t;
        for (let i = 0; i <= 12; i++) { const t = i / 12; if (sol(t) <= x) K.push([sol(t), ya - kh * t]); } for (let i = 12; i >= 0; i--) { const t = i / 12; if (sol(t) <= x) K.push([Math.min(x, sag(t)), ya - kh * t]); }
        L.push({ alan: K, renk: renk.kat[k], tohum: s, yogun: 1.5, saydam: .95 }); }
      L.push({ yol: k === 3 ? [[cx - g0, ya], [cx, yb], [cx + g0, ya], [cx - g0 - 1, ya]] : [[cx - g0, ya], [cx - g1, yb], [cx + g1, yb], [cx + g0, ya], [cx - g0 - 1, ya]], kalin, renk: d > .04 ? renk.kat[k] : renk.bos, tohum: s + 7 }); }
    return L;
  }
  const api = { GECE, GUNDUZ, ciz, yerles, ucgen, kucuk };
  if (typeof module !== 'undefined') module.exports = api; else root.TEBESIR = api;
})(this);

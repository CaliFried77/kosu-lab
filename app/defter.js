// Eir'in defteri: notlar bir filizin yapraklarıdır. Ölçüler, kıvrım ve süreler Kerem'in onayladığı hâldir (filiz-acilis.mp4), değiştirmeden önce sorulur.
// DEFTER.ciz(kutu, {satir: [{html, hal, dus}], cicek, oynat: 0 | 1 | 'kisa', daha, don, alt}). Uzunluk birimi css px, süre saniye.
const DEFTER = (() => {
  const ACIK_N = 5, SX = 39, X = 92, EIR = 160, SIK = 8.5, U = .186, DN = devicePixelRatio || 1, azalt = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const YP = { '5r': [211.2, 147.1, .0225, .8755], '5l': [217.3, 154, .9876, .893], '4r': [194.7, 142.8, .02, .8715], '4l': [169.6, 160.1, .9877, .897], '5n': [167.9, 150.6, .027, .8885] }, SIRA = ['5n', '4l', '5r', '5l', '4r', '4l', '5r', '5l'];
  // Sapın kıvrımı: topraktan yüksekliğe göre yana kayma (doğal kübik eğri). Yaprak sayısından bağımsız
  const EGRI = [[0, 0], [34, -1], [92, -7.5], [150, -3], [196, 5.5], [262, 8.5], [330, 1], [372, -6], [436, -8.5], [488, -2.5], [560, 7.5], [598, 8], [676, -3], [742, -8], [846, 1.5], [900, 8], [968, 5], [1052, -6.5], [1130, -8], [1236, 4], [1300, 7.5], [1420, -5], [1520, 0], [1640, 7], [1760, -6], [1900, 2]];
  const eg = (P => {
    const n = P.length, h = P.slice(1).map((p, i) => p[0] - P[i][0]), m = Array(n).fill(0), c = Array(n).fill(0), d = Array(n).fill(0);
    for (let i = 1; i < n - 1; i++) { const b = 2 * (h[i - 1] + h[i]) - h[i - 1] * c[i - 1]; c[i] = h[i] / b; d[i] = (6 * ((P[i + 1][1] - P[i][1]) / h[i] - (P[i][1] - P[i - 1][1]) / h[i - 1]) - h[i - 1] * d[i - 1]) / b; }
    for (let i = n - 2; i > 0; i--) m[i] = d[i] - c[i] * m[i + 1];
    return q => { q = Math.min(Math.max(q, 0), P[n - 1][0]); let i = 0; while (i < n - 2 && q >= P[i + 1][0]) i++; const a = P[i + 1][0] - q, b = q - P[i][0], H = h[i]; return (m[i] * a ** 3 + m[i + 1] * b ** 3) / (6 * H) + (P[i][1] / H - m[i] * H / 6) * a + (P[i + 1][1] / H - m[i + 1] * H / 6) * b; };
  })(EGRI);
  const der = r => r * 180 / Math.PI, aci = h => der(Math.atan((eg(h + 2) - eg(h - 2)) / 4)), lin = t => Math.max(0, Math.min(1, t)), ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, acil = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2;
  const GEC = .18, SUR = .8, ADIM = .055, SON = GEC + SUR + ADIM * (2 * ACIK_N - 1) + .45;
  const govde = new Image; let bit = null, bekle = 0; // bit: süren hareketi bitirir, bekle: gövde çizimi yükleniyor

  // Sap: gövde parçası satır satır kıvrıma oturtulur; inc uçta incelen boy, sal(h) uzarken salınım
  function sap(cv, s, boy, inc, sal) {
    const g = cv.getContext('2d'), w = 60, dn = Math.min(DN, 3), H = Math.ceil(s.BOY); if (cv.width !== w * dn || cv.height !== H * dn) { cv.width = w * dn; cv.height = H * dn; cv.style.height = H + 'px'; } if (!govde.naturalWidth) return;
    g.setTransform(dn, 0, 0, dn, 0, 0); g.clearRect(0, 0, w, H); const GH = govde.naturalHeight, GW = govde.naturalWidth, T = 741.1 * U, en = 88.3 * U, k = GH / T;
    for (let y = 0; y < boy; y++) { const R = GH * (1 - (y % T) / T), o = 44.1 * U + 9 * U * Math.sin(2 * Math.PI * R / GH), kw = inc ? Math.min(1, .22 + .78 * lin((boy - y) / inc) ** .7) : 1, c = w / 2 + eg(y) + (sal ? sal(y) : 0); g.drawImage(govde, 0, Math.max(0, R - k), GW, Math.min(k, GH), c - o * kw, H - y - 1, en * kw, 1.35); }
  }
  function ciz(box, o) {
    bit && bit(); const N = o.satir.length, sayfa = Math.max(1, Math.ceil(N / ACIK_N)), bud = N >= 3; let p = 0;
    box.innerHTML = '<div class="dft"><canvas aria-hidden="true"></canvas><img class="dfk" alt="" src="medya/e-beden-gb.webp">' + (bud ? '<img class="dfy" data-b alt="" src="medya/f-' + (o.cicek ? 'cicek' : 'tomurcuk') + '.webp">' : '') + o.satir.map((s, i) => '<img class="dfy" data-y="' + i + '" alt="" src="medya/f-y' + SIRA[i % 8] + '.webp">').join('') + o.satir.map((s, i) => '<div class="dfn' + (s.hal ? ' ' + s.hal : '') + '" data-i="' + i + '">' + s.html + '</div>').join('') +
      (sayfa > 1 ? '<button type="button" class="dfe" data-g="ust"></button><button type="button" class="dfe" data-g="alt"></button>' : '') + '<p class="dfa">' + o.alt + '</p></div>';
    const kok = box.firstElementChild, cv = kok.firstElementChild, Y = [...kok.querySelectorAll('[data-y]')], M = [...kok.querySelectorAll('.dfn')], B = kok.querySelector('[data-b]'), ET = { ust: kok.querySelector('[data-g=ust]'), alt: kok.querySelector('[data-g=alt]') }, s = {};
    Y.forEach((y, i) => { const [w, h, px, py] = YP[SIRA[i % 8]]; Object.assign(y.style, { width: w * U + 'px', height: h * U + 'px', left: -px * w * U + 'px', top: -py * h * U + 'px', transformOrigin: px * 100 + '% ' + py * 100 + '%' }); });
    const BB = o.cicek ? [41, 43.1, .629, .762] : [127 * U, 158 * U, 62 / 127, 1]; if (B) Object.assign(B.style, { width: BB[0] + 'px', height: BB[1] + 'px', left: -BB[2] * BB[0] + 'px', top: -BB[3] * BB[1] + (o.cicek ? 0 : 7 * U) + 'px', transformOrigin: BB[2] * 100 + '% ' + BB[3] * 100 + '%' });
    // Bir sayfanın dizilişi: açık beş not, üstte ve altta sık duran yapraklar. alan verilirse artan yer notların arasına dağıtılır
    const bolge = n => n ? Math.max(n * SIK + 16, 44) : 0;
    function duzen(p, alan) {
      const a = p * ACIK_N, b = Math.min(N, a + ACIK_N), al = N - b, h = M.slice(a, b).map(m => m.offsetHeight), ger = bolge(a) + bolge(al) + h.reduce((x, y) => x + y, 0) + 20 * (h.length - 1) + 18, bos = alan && N > 2 ? (alan - ger) / Math.max(1, h.length) : 0, D = { y: [], t: {}, e: {}, ger }; let y = 42;
      if (a) { for (let i = 0; i < a; i++) D.y[i] = [y + i * SIK + 12, .72]; D.e.ust = y + a * SIK / 2 - 4; y += bolge(a); } y += 6;
      h.forEach((hh, i) => { D.y[a + i] = [y + 27, 1]; D.t[a + i] = y; y += hh + 20 + bos; });
      if (al) { const yb = 42 + (alan || ger) - bolge(al); for (let i = b; i < N; i++) D.y[i] = [yb + (i - b) * SIK + 16, .72]; D.e.alt = yb + al * SIK / 2 + 2; } D.al = al; return D;
    }
    function yerlestir() {
      s.alan = Math.max(...Array.from({ length: sayfa }, (_, i) => duzen(i).ger)) + (N < 3 ? 44 : 0); s.D = Array.from({ length: sayfa }, (_, i) => duzen(i, s.alan)); s.taban = 42 + s.alan + EIR - 46; s.BOY = s.taban - 34;
      kok.style.height = s.taban + 17 + 'px'; cv.style.top = 34 + 'px'; kok.querySelector('.dfk').style.top = s.taban + 13 - EIR + 'px'; kok.querySelector('.dfa').style.top = s.taban - 75 + 'px';
    }
    const duzenY = i => s.D[p].t[i] != null ? s.D[p].y[i][0] : null; // silinen notun yaprağı düşer
    const cx = y => SX + eg(s.taban - y), koy = (el, x, y, o, d) => { el.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) rotate(' + d.toFixed(2) + 'deg) scale(' + o.toFixed(3) + ')'; el.style.opacity = o <= .02 ? 0 : 1; };
    const yazi = (i, a, D) => { const m = M[i]; m.style.opacity = a; m.style.visibility = a > 0 ? '' : 'hidden'; if (D) m.style.top = D.t[i] + 'px'; }, etiket = (g, a, D, y) => { const b = ET[g]; if (!b) return; b.style.opacity = a; b.style.visibility = a > 0 ? '' : 'hidden'; if (D && y != null) { b.style.top = y - 22 + 'px'; b.textContent = g === 'ust' ? o.don : D.al + ' ' + o.daha; } };
    const budKoy = (y, o, d, dx = 0) => B && koy(B, cx(y) + dx, y, o, d);
    function dur() { const D = s.D[p]; sap(cv, s, s.BOY, bud ? 0 : 46); budKoy(34, 1, aci(s.BOY)); Y.forEach((el, i) => { const [y, b] = D.y[i]; koy(el, cx(y), y, b, aci(s.taban - y) * .8); }); M.forEach((m, i) => yazi(i, D.t[i] != null ? 1 : 0, D.t[i] != null && D)); for (const g in ET) etiket(g, D.e[g] != null ? 1 : 0, D, D.e[g]); }
    // Açılış: uç yükselir, geçtiği yaprağı açar, notu ardından belirir
    const uz = () => .5 + .7 * Math.min(1, s.BOY / 560), gecis = h => uz() * (1 - Math.max(0, 1 - h / s.BOY) ** (1 / 2.3)) ** (1 / 1.35), acSon = () => Math.max(uz() + .34, ...s.D[0].y.map(([y]) => gecis(s.taban - y) + .56));
    function ac(t) {
      const D = s.D[0], T = uz(), u = lin(t / T), b = s.BOY * (1 - (1 - u ** 1.35) ** 2.3), kal = 1 - u, sal = h => 9 * kal * lin(h / Math.max(b, 1)) ** 2 * Math.sin(2 * Math.PI * 1.15 * u + .6) * Math.min(1, b / 120); sap(cv, s, b > 3 ? b : 0, bud ? Math.min(b * .6, 60) * kal ** .5 : 46 * Math.min(1, b / 90), sal);
      budKoy(s.taban - b, acil(lin((t - T * .72) / .42)), aci(b) + der(Math.atan((sal(b) - sal(b - 6)) / 6)), sal(b));
      Y.forEach((el, i) => { const [y, o] = D.y[i], h = s.taban - y, q = b > h ? acil(lin((t - gecis(h) - .03) / .36)) : 0; koy(el, cx(y) + sal(h), y, o * q, aci(h) * .8 + (SIRA[i % 8][1] === 'l' ? 1 : -1) * 48 * (1 - Math.min(1, q))); });
      M.forEach((m, i) => yazi(i, D.t[i] != null ? lin((t - gecis(s.taban - D.y[i][0]) - .12) / .3) : 0, D.t[i] != null && D)); etiket('ust', 0); etiket('alt', D.e.alt != null ? lin((t - T * .5) / .3) : 0, D, D.e.alt);
    }
    // Eski notlara geçiş: yapraklar sap boyunca kayar, sap ve Eir yerinde durur
    function gec(t, a, b) {
      const A = s.D[a], Z = s.D[b], geri = b < a, bas = Math.min(a, b) * ACIK_N, sira = i => geri ? Math.max(0, Math.min(2 * ACIK_N, 2 * ACIK_N - 1 - i + bas)) : Math.max(0, Math.min(2 * ACIK_N, i - bas));
      Y.forEach((el, i) => { const e = ease((t - GEC - ADIM * sira(i)) / SUR), [ya, oa] = A.y[i], [yb, ob] = Z.y[i], y = ya + (yb - ya) * e; koy(el, cx(y), y, oa + (ob - oa) * e, aci(s.taban - y) * .8); });
      M.forEach((m, i) => A.t[i] != null ? yazi(i, 1 - lin(t / .22)) : Z.t[i] != null && yazi(i, lin((t - GEC - ADIM * sira(i) - SUR + .06) / .28), Z));
      for (const g in ET) t < .22 ? etiket(g, A.e[g] != null ? 1 - lin(t / .22) : 0) : etiket(g, Z.e[g] != null ? lin((t - SON + .42) / .3) : 0, Z, Z.e[g]);
    }
    // Hareketi oynatır. İlk dokunuş ya da kaydırma hemen bitirir ve o dokunuş başka iş yapmaz (atla: geçişte yok sayılır)
    function oyna(f, sure, son, atla) {
      let r, t0 = null; const bitir = () => { cancelAnimationFrame(r); for (const k of ['pointerdown', 'wheel', 'touchmove']) removeEventListener(k, dok, true); if (bit === bitir) bit = null; son(); };
      const yut = e => { e.preventDefault(); e.stopPropagation(); }, dok = e => { if (e.type === 'pointerdown') { addEventListener('click', yut, { capture: true, once: true }); setTimeout(() => removeEventListener('click', yut, true), 700); if (atla) return; } bitir(); };
      for (const k of atla ? ['pointerdown'] : ['pointerdown', 'wheel', 'touchmove']) addEventListener(k, dok, { capture: true, passive: true });
      const adim = z => { t0 = t0 ?? z; const t = (z - t0) / 1e3; if (t >= sure || !kok.isConnected) return bitir(); f(t); r = requestAnimationFrame(adim); }; bit = bitir; f(0); r = requestAnimationFrame(adim);
    }
    for (const g in ET) if (ET[g]) ET[g].addEventListener('click', () => { const a = p, b = g === 'ust' ? 0 : p + 1; if (bit || !s.D[b]) return; p = b; if (azalt) { M.forEach(m => m.style.transition = 'opacity .15s'); return dur(); } oyna(t => gec(t, a, b), SON, dur, 1); });
    const hazir = () => { if (!kok.isConnected) return; yerlestir(); if (o.oynat && !azalt) { const S = acSon(), k = o.oynat === 'kisa' ? S / .5 : 1; oyna(t => ac(t * k), S / k, dur); } else { dur(); requestAnimationFrame(() => o.satir.forEach((s, i) => { if (!s.dus) return; const el = Y[i], y = duzenY(i); if (y == null) return; if (s.dus === 'yeni') el.style.transition = 'transform .5s ease-in,opacity .5s'; koy(el, cx(y) - 9, y + 40, 1, SIRA[i % 8][1] === 'l' ? -62 : 62); el.style.opacity = .5; })); } };
    if (!govde.src) govde.src = 'medya/f-govde.webp'; if (govde.complete && govde.naturalWidth) hazir(); else { bekle = 1; kok.style.visibility = 'hidden'; (govde.decode ? govde.decode().catch(() => {}) : Promise.resolve()).then(() => { bekle = 0; kok.style.visibility = ''; hazir(); }); } return { sayfa: i => { p = Math.min(i, sayfa - 1); if (s.D) dur(); }, p: () => p };
  }
  return { ciz, bitir: () => bit && bit(), suruyor: () => !!(bit || bekle) };
})();

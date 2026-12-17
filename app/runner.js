// Koşucu figürü: riso baskı görünümlü parametrik bir koşucu. Canvas'ta gerçek bir koşu döngüsüyle (eklem açıları) hareket eder.
// Görünüşü koşucu profilinden (COACH.profile → look) gelir; burada veri hesaplanmaz, yalnız çizilir.
(function (root) {
  const TAU = Math.PI * 2, D2R = Math.PI / 180;
  // Bir koşu döngüsü (yakın bacak, 0 = yere temas), derece. Koşu biyomekaniği ortalamalarına yakın (Novacheck 1998).
  // kalça + = öne fleksiyon, diz + = büküm, ayak bileği + = dorsifleksiyon
  const KF = {
    hip: [[0, 26], [.14, 12], [.36, -16], [.5, -6], [.62, 14], [.8, 33], [.9, 31]],
    knee: [[0, 16], [.14, 40], [.36, 14], [.5, 74], [.63, 108], [.78, 74], [.92, 20]],
    ank: [[0, 4], [.14, 20], [.36, -28], [.5, -14], [.7, 2], [.9, 6]]
  };
  const N = 120;
  function table(kf) {
    const out = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const t = i / N; let j = kf.findIndex(k => k[0] > t); if (j < 0) j = kf.length;
      const a = kf[j - 1], b = kf[j % kf.length], tb = j === kf.length ? b[0] + 1 : b[0];
      out[i] = a[1] + (b[1] - a[1]) * (t - a[0]) / ((tb - a[0]) || 1);
    }
    for (let p = 0; p < 3; p++) { const c = out.slice(); for (let i = 0; i < N; i++) { let s = 0; for (let k = -4; k <= 4; k++) s += c[(i + k + N) % N]; out[i] = s / 9; } }
    return out;
  }
  const TB = { hip: table(KF.hip), knee: table(KF.knee), ank: table(KF.ank) };
  const at = (tb, ph) => { ph = ((ph % 1) + 1) % 1; const x = ph * N, i = Math.floor(x), f = x - i; return tb[i % N] * (1 - f) + tb[(i + 1) % N] * f; };
  // segment boyları (boy = 1), Drillis & Contini
  const LEN = { th: .245, sh: .246, ua: .186, fa: .146, tr: .29 };
  // kesit profilleri: [t, ön, arka] yarı kalınlık (boy oranı)
  const PR = {
    th: [[0, .052, .06], [.18, .06, .056], [.5, .055, .042], [.82, .04, .032], [1, .031, .03]],
    sh: [[0, .03, .031], [.22, .03, .045], [.45, .026, .037], [.78, .019, .021], [1, .017, .019]],
    tr: [[0, .058, .068], [.12, .056, .07], [.32, .052, .05], [.52, .055, .048], [.74, .068, .055], [.92, .062, .058], [1, .05, .052], [1.1, .026, .04]],
    ua: [[0, .029, .031], [.3, .029, .027], [.75, .022, .02], [1, .019, .018]],
    fa: [[0, .02, .02], [.35, .023, .02], [1, .016, .015]],
    nk: [[0, .024, .028], [1, .022, .024]]
  };
  const bump = (t, c, w) => Math.exp(-(((t - c) / w) ** 2));
  // kas: lif eğilimi m (0 dayanıklılık → 1 güç) bölgesel hacmi değiştirir
  const MOD = {
    th: (t, f, m) => (f ? 1 + .34 * m * bump(t, .5, .32) : 1 + .24 * m * bump(t, .1, .18) + .18 * m * bump(t, .45, .3)) * (.88 + .12 * m),
    sh: (t, f, m) => (f ? 1 : 1 + .45 * m * bump(t, .25, .2)) * (.9 + .1 * m),
    tr: (t, f, m) => f ? 1 + .1 * m * bump(t, .76, .18) : 1 + .06 * m * bump(t, .12, .15),
    ua: (t, f, m) => (1 + .22 * m * bump(t, .25, .3)) * (.9 + .1 * m),
    fa: (t, f, m) => .95 + .05 * m,
    nk: () => 1
  };
  function prof(k, t, front, m) {
    const p = PR[k], c = Math.max(p[0][0], Math.min(p[p.length - 1][0], t));
    let i = 1; while (i < p.length - 1 && p[i][0] < c) i++;
    const a = p[i - 1], b = p[i], f = (c - a[0]) / ((b[0] - a[0]) || 1), w = (front ? a[1] + (b[1] - a[1]) * f : a[2] + (b[2] - a[2]) * f);
    const end = t < p[0][0] ? 1 - (p[0][0] - t) / .07 * .45 : t > p[p.length - 1][0] ? 1 - (t - p[p.length - 1][0]) / .07 * .45 : 1; // uçlar yuvarlanır
    return w * MOD[k](c, front, m) * end * (k === 'nk' ? 1 : 1.16);
  }
  function seg(k, P, Q, H, m, up, from) {
    const dx = Q[0] - P[0], dy = Q[1] - P[1], L = Math.hypot(dx, dy) || 1, d = [dx / L, dy / L], n = up ? [-d[1], d[0]] : [d[1], -d[0]];
    const t0 = from ?? PR[k][0][0] - .07, t1 = PR[k][PR[k].length - 1][0] + .07, F = [], B = [];
    for (let i = 0; i <= 14; i++) { const t = t0 + (t1 - t0) * i / 14, x = P[0] + d[0] * t * L, y = P[1] + d[1] * t * L, wf = prof(k, t, 1, m) * H, wb = prof(k, t, 0, m) * H; F.push([x + n[0] * wf, y + n[1] * wf]); B.push([x - n[0] * wb, y - n[1] * wb]); }
    const pts = F.concat(B.reverse());
    return { k, P, d, n, L, H, m, t0, t1, path: smooth(pts), pts };
  }
  function smooth(pts) {
    const p = new Path2D(), n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const s = mid(pts[n - 1], pts[0]); p.moveTo(s[0], s[1]);
    for (let i = 0; i < n; i++) { const a = pts[i], b = mid(a, pts[(i + 1) % n]); p.quadraticCurveTo(a[0], a[1], b[0], b[1]); }
    p.closePath(); return p;
  }
  const rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
  const add = (p, v, s = 1) => [p[0] + v[0] * s, p[1] + v[1] * s];
  const dirA = a => [Math.sin(a), Math.cos(a)]; // dikeyden (aşağı) açı, + öne (sağa)

  // Poz: faz ph (0–1) için tüm eklemler. look: mus, sp (adım), fat (yorgunluk)
  function pose(ph, look, H) {
    const sp = look.sp ?? .5, fat = look.fat || 0, hipS = .82 + .4 * sp, kneeS = .85 + .25 * sp - .12 * fat, armS = (.85 + .3 * sp) * (1 - .35 * fat);
    const lean = (5 + 4 * sp + 6 * fat) * D2R;
    const leg = p => {
      const h = at(TB.hip, p) * hipS, k = at(TB.knee, p) * kneeS, a = at(TB.ank, p);
      const a1 = h * D2R, a2 = (h - k) * D2R, th = dirA(a1), sh = dirA(a2), fwd = rot([sh[1], -sh[0]], 0), foot = rot(fwd, -a * D2R);
      return { h, th, sh, foot };
    };
    const R = leg(ph), Lg = leg(ph + .5);
    const arm = (hipAng, p) => { const s = (-1.15 * (hipAng - 8)) * armS, e = 102 + (s > 0 ? .5 : .2) * s; const a1 = lean + s * D2R; return { ua: dirA(a1), fa: dirA(a1 + e * D2R) }; };
    const fl = p => { p = ((p % 1) + 1) % 1; return p > .36 && p < .5 ? Math.sin(Math.PI * (p - .36) / .14) : p > .86 ? Math.sin(Math.PI * (p - .86) / .14) : 0; };
    return { R, L: Lg, aR: arm(Lg.h, ph), aL: arm(R.h, ph + .5), lean, flight: Math.max(fl(ph), fl(ph + .5)) * (.016 + .012 * sp) * (1 - .4 * fat), fat };
  }
  // ayakkabı noktaları (ayak yönü f, yukarı u; boy oranı); ayak bileği orijin
  const SHOE = [[-.042, .028], [-.052, -.006], [-.05, -.034], [.112, -.04], [.134, -.026], [.116, -.006], [.05, .012], [.012, .034]];
  const shoePts = (A, f, H) => { const u = [f[1], -f[0]]; return SHOE.map(([x, y]) => [A[0] + (f[0] * x + u[0] * y) * H, A[1] + (f[1] * x + u[1] * y) * H]); };

  function colors() {
    const cs = getComputedStyle(document.body), g = k => cs.getPropertyValue(k).trim();
    return { ink: g('--ink') || '#1A1714', paper: g('--surface') || '#FBF8F1', red: g('--amber') || '#C9361E', sea: g('--sea') || '#1D6A85', mute: g('--mute') || '#5E564B', line: g('--line') || '#CBC1AD' };
  }
  let grain = null;
  function grainTex(c) {
    const g = document.createElement('canvas'); g.width = g.height = 160; const x = g.getContext('2d');
    let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    x.fillStyle = c.ink; for (let i = 0; i < 900; i++) { x.globalAlpha = .04 + r() * .07; x.fillRect(r() * 160, r() * 160, r() < .85 ? 1 : 2, 1); }
    return g;
  }

  // Tek kare
  function draw(ctx, W, Hc, ph, look, C, labels, tSec) {
    const H = Hc * .8, gy = Hc * .94, cx = W * .33, m = look.mus ?? .5, fade = look.fade || 0, P = pose(ph, look, H);
    ctx.clearRect(0, 0, W, Hc);
    // yer: hareket eden pist çizgileri (adım uzunluğu × kadans hızında)
    const v = (look.cad || 165) / 60 * (look.stride || 1) / 1.75 * H * .62, off = (tSec * v) % 34;
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(8, gy); ctx.lineTo(W - 8, gy); ctx.stroke();
    ctx.lineWidth = 1; for (let x = W - off; x > 6; x -= 34) { ctx.beginPath(); ctx.moveTo(x, gy + 4); ctx.lineTo(x - 7, gy + 9); ctx.stroke(); }
    // kalça yüksekliği: yere en yakın ayak yere değer, uçuş fazında yükselir
    const hip0 = [cx, 0], legPts = L => { const K = add(hip0, L.th, LEN.th * H), A = add(K, L.sh, LEN.sh * H); return { K, A, sp: shoePts(A, L.foot, H) }; };
    const lr = legPts(P.R), ll = legPts(P.L), low = Math.max(...lr.sp.map(p => p[1]), ...ll.sp.map(p => p[1]));
    const hy = gy - low - P.flight * H, hip = [cx, hy];
    const mv = p => [p[0], p[1] + hy];
    const S = add(hip, dirA(Math.PI - P.lean), LEN.tr * H); // omuz (gövde öne eğik)
    // gölge: kırmızı yarım ton elips
    const shR = H * .2 * (1 - P.flight * 6), dotsIn = (fn, col, g, rmax) => { ctx.fillStyle = col; ctx.beginPath(); for (let y = 0; y < Hc; y += g) for (let x = 0; x < W; x += g) { const xx = x + ((y / g) % 2 ? g / 2 : 0), r = fn(xx, y) * rmax; if (r > .3) { ctx.moveTo(xx + r, y); ctx.arc(xx, y, r, 0, TAU); } } ctx.fill(); };
    ctx.globalAlpha = .9 * (1 - fade * .5); dotsIn((x, y) => { const q = ((x - cx - H * .03) / shR) ** 2 + ((y - gy - 2) / (H * .028)) ** 2; return q < 1 ? Math.sqrt(1 - q) : 0; }, C.red, 3.4, 1.5); ctx.globalAlpha = 1;

    const lw = Math.max(1.3, H * .0075), g = Math.max(2.6, H * .014), ang = 30 * D2R, ca = Math.cos(ang), sa = Math.sin(ang), ox = H * .006, oy = -H * .004;
    const inkA = 1 - .55 * fade, colA = 1 - .6 * fade;
    function group(segs, opt = {}) {
      const p = new Path2D(); for (const s of segs) p.addPath(s.path); if (opt.extra) p.addPath(opt.extra);
      ctx.globalAlpha = inkA; ctx.lineJoin = 'round'; ctx.strokeStyle = C.ink; ctx.lineWidth = lw * 2; ctx.stroke(p);
      ctx.globalAlpha = 1; ctx.fillStyle = C.paper; ctx.fill(p);
      ctx.save(); ctx.clip(p);
      // renk bölgeleri (riso kayması: renk kalıbı çizgiden biraz kaymış)
      for (const s of segs) for (const [a, b, col] of s.reg || []) {
        ctx.save(); ctx.translate(ox, oy); ctx.clip(s.path); ctx.globalAlpha = col === C.ink ? inkA : colA * .92; ctx.fillStyle = col;
        const q = [add(add(s.P, s.d, a * s.L), s.n, H), add(add(s.P, s.d, b * s.L), s.n, H), add(add(s.P, s.d, b * s.L), s.n, -H), add(add(s.P, s.d, a * s.L), s.n, -H)];
        ctx.beginPath(); ctx.moveTo(...q[0]); for (const x of q.slice(1)) ctx.lineTo(...x); ctx.fill(); ctx.restore();
      }
      if (opt.inner) opt.inner();
      // yarım ton gölgelendirme: ışık önden-yukarıdan; uzak uzuvlar daha koyu
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const s of segs) for (const q of s.pts) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }
      const us = [x0 * ca + y0 * sa, x1 * ca + y0 * sa, x0 * ca + y1 * sa, x1 * ca + y1 * sa], vs = [-x0 * sa + y0 * ca, -x1 * sa + y0 * ca, -x0 * sa + y1 * ca, -x1 * sa + y1 * ca];
      ctx.globalAlpha = inkA; ctx.fillStyle = C.ink; ctx.beginPath();
      for (let i = Math.floor(Math.min(...us) / g); i <= Math.ceil(Math.max(...us) / g); i++) for (let j = Math.floor(Math.min(...vs) / g); j <= Math.ceil(Math.max(...vs) / g); j++) {
        const x = i * g * ca - j * g * sa, y = i * g * sa + j * g * ca;
        for (const s of segs) {
          const rx = x - s.P[0], ry = y - s.P[1], t = (rx * s.d[0] + ry * s.d[1]) / s.L; if (t < s.t0 || t > s.t1) continue;
          const u = (rx * s.n[0] + ry * s.n[1]) / H, fr = prof(s.k, t, 1, s.m), bk = prof(s.k, t, 0, s.m); if (u > fr || u < -bk) continue;
          const reg = (s.reg || []).find(r => t >= r[0] && t < r[1]); if (reg && reg[2] === C.ink) break;
          const back = (fr - u) / (fr + bk); let sh = (s.base ?? .06) + .5 * back ** 1.6 + (opt.far ? .38 : 0) + (s.shade ? s.shade(t) : 0);
          if (reg) sh *= .75;
          const r = g * .52 * Math.sqrt(Math.min(1, Math.max(0, sh))); if (r > .35) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
          break;
        }
      }
      ctx.fill();
      if (opt.lines) opt.lines();
      ctx.restore(); ctx.globalAlpha = 1;
    }
    const curve = (s, a, b, ua, ub, bend) => { const pt = (t, u) => add(add(s.P, s.d, t * s.L), s.n, u * H), p0 = pt(a, ua), p2 = pt(b, ub), c = pt((a + b) / 2, (ua + ub) / 2 + bend); ctx.moveTo(...p0); ctx.quadraticCurveTo(...c, ...p2); };
    function leg(L, far) {
      const K = add(hip, L.th, LEN.th * H), A = add(K, L.sh, LEN.sh * H);
      const th = seg('th', hip, K, H, m), sh = seg('sh', K, A, H, m);
      th.reg = [[-1, .36, C.ink]]; // şort
      const sp = shoePts(A, L.foot, H), shoe = smooth(sp);
      // kalça (şort) yalnız yakın bacakla çizilir: leğen + arkada kalça kası tek bir dış çizgiyle; uzak uyluğun üstünü örter,
      // gövde (tişört) bunun üstüne biner. Böylece bacak dönerken ne kopma ne de basamak görünür.
      const up = dirA(Math.PI - P.lean), bk = [-Math.cos(P.lean), Math.sin(P.lean)], pel = far ? null : new Path2D();
      if (pel) {
        const c1 = add(add(hip, up, H * .018), bk, H * .008), c2 = add(add(hip, bk, H * .036), up, -H * .004);
        pel.ellipse(c1[0], c1[1], H * .074 * (.94 + .08 * m), H * .066, -P.lean, 0, TAU);
        pel.moveTo(c2[0] + H * .052, c2[1]); pel.ellipse(c2[0], c2[1], H * .052 * (.95 + .1 * m), H * .056, -P.lean, 0, TAU);
      }
      group([th, sh], { far, extra: pel, inner: () => { if (!pel) return; ctx.save(); ctx.translate(ox, oy); ctx.globalAlpha = inkA; ctx.fillStyle = C.ink; ctx.fill(pel); ctx.restore(); }, lines: () => { if (m < .15) return; ctx.globalAlpha = inkA * Math.min(1, m * 1.3); ctx.strokeStyle = C.ink; ctx.lineWidth = lw * .7; ctx.beginPath(); curve(th, .4, .88, .03, .012, .012); curve(sh, .08, .5, -.024, -.012, -.01); ctx.stroke(); } });
      // ayakkabı: kırmızı kalıp + mürekkep çizgi + taban
      ctx.save(); ctx.globalAlpha = colA; ctx.fillStyle = C.red; ctx.translate(ox, oy); ctx.fill(shoe); ctx.restore();
      ctx.globalAlpha = inkA; ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(shoe);
      if (far) { ctx.globalAlpha = .3 * inkA; ctx.fillStyle = C.ink; ctx.fill(shoe); ctx.globalAlpha = inkA; }
      ctx.lineWidth = lw * 1.8; ctx.beginPath(); ctx.moveTo(...sp[2]); ctx.lineTo(...sp[3]); ctx.stroke(); ctx.globalAlpha = 1;
      return { K, A, toe: sp[4], thMid: add(add(hip, L.th, LEN.th * H * .5), th.n, .05 * H) };
    }
    function arm(a, far) {
      const E = add(S, a.ua, LEN.ua * H), Wr = add(E, a.fa, LEN.fa * H);
      const ua = seg('ua', S, E, H, m), fa = seg('fa', E, Wr, H, m);
      ua.reg = [[-1, .22, C.sea]];
      const fist = new Path2D(); fist.arc(...add(Wr, a.fa, H * .018), H * .024, 0, TAU);
      group([ua, fa], { far, extra: fist });
    }
    // çizim sırası: uzak kol, uzak bacak, yakın bacak + kalça, gövde+baş, yakın kol
    arm(P.aL, true); leg(P.L, true); const nl = leg(P.R, false);
    // gövde, boyun, baş
    const tr = seg('tr', hip, S, H, m, true, .1); tr.reg = [[-1, .2, C.ink], [.2, 2, C.sea]]; tr.shade = t => t > .2 ? -.04 : 0;
    const headTilt = (8 + 14 * P.fat) * D2R, nb = add(S, rot(tr.d, 0), H * .07), hc = add(add(nb, rot([0, -1], headTilt), H * .075), [1, 0], H * .018);
    // 5.5 boyun başın alt kenarında biter (önce başın içine 0,03 H uzanıyor, gölge noktaları çenenin üstüne çıkıyordu)
    const hv = [nb[0] - hc[0], nb[1] - hc[1]], hl = Math.hypot(...hv) || 1, nkEnd = add(hc, [hv[0] / hl, hv[1] / hl], H * .052);
    const nk = seg('nk', add(S, tr.d, H * .03), nkEnd, H, m, true);
    const head = new Path2D(); head.ellipse(hc[0], hc[1], H * .057, H * .066, headTilt * .6, 0, TAU);
    const nose = new Path2D(); nose.ellipse(...add(hc, rot([1, .15], headTilt), H * .056), H * .012, H * .01, 0, 0, TAU);
    const hp = new Path2D(); hp.addPath(head); hp.addPath(nose);
    group([tr, nk], { extra: hp, inner: () => {
      // saç (mürekkep, üst ve arka) + kırmızı saç bandı; baş koordinatı: x öne, y yukarı (boy oranı)
      const hd = rot([0, -1], headTilt), hr = rot([1, 0], headTilt), Q = (x, y) => add(add(hc, hr, x * H), hd, y * H);
      const poly = (pts, col, a) => { ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(...Q(...pts[0])); for (const q of pts.slice(1)) ctx.lineTo(...Q(...q)); ctx.closePath(); ctx.fill(); };
      ctx.save(); ctx.clip(head); ctx.translate(ox, oy);
      poly([[.07, .03], [.03, .09], [-.09, .09], [-.09, -.07], [-.04, -.05], [-.025, -.012], [-.005, .012]], C.ink, inkA * .9);
      poly([[.075, .02], [.075, .036], [-.095, .062], [-.095, .044]], C.red, colA);
      ctx.restore();
      ctx.globalAlpha = inkA; ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(...Q(.03, .004), H * .0058, 0, TAU); ctx.fill();
      ctx.strokeStyle = C.ink; ctx.lineWidth = lw * .7; ctx.beginPath(); ctx.moveTo(...Q(.036, -.032)); ctx.lineTo(...Q(.05, -.03)); ctx.stroke();
      ctx.fillStyle = C.paper; ctx.beginPath(); ctx.arc(...Q(-.012, -.008), H * .012, 0, TAU); ctx.fill(); ctx.lineWidth = lw * .8; ctx.stroke();
    } });
    arm(P.aR, false);
    // kalp (röntgen gibi en üstte): göğüste, nabız hızıyla atar; nabız kayması büyükse atım düzensizleşir
    const hb = add(add(hip, tr.d, LEN.tr * H * .74), tr.n, .042 * H), bpm = look.bpm || 150, beatPh = (tSec * bpm / 60) % 1, jit = (look.drift || 0) > .05 ? .18 * Math.sin(tSec * 7.3) : 0;
    const pulse = 1 + .28 * Math.exp(-(((beatPh + jit) % 1 + 1) % 1) * 9), hs = H * .02 * pulse; // jit eksiyken mod eksi çıkıp kalp şişiyordu
    ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(hb[0], hb[1] + hs * .9);
    ctx.bezierCurveTo(hb[0] - hs * 1.6, hb[1] - hs * .2, hb[0] - hs * .7, hb[1] - hs * 1.3, hb[0], hb[1] - hs * .5);
    ctx.bezierCurveTo(hb[0] + hs * .7, hb[1] - hs * 1.3, hb[0] + hs * 1.6, hb[1] - hs * .2, hb[0], hb[1] + hs * .9); ctx.fill();
    ctx.strokeStyle = C.paper; ctx.lineWidth = lw * 2.2; ctx.stroke(); ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = lw * .7; ctx.stroke();
    // etiketler: işaret çizgileri figürle birlikte hareket eder
    if (labels && labels.length) {
      const anc = { head: hc, heart: hb, thigh: nl.thMid, shoe: nl.toe }, lx = W * .69, n = labels.length;
      labels.forEach((l, i) => {
        const p = anc[l.a]; if (!p) return; const ly = Hc * (.12 + .74 * i / Math.max(1, n - 1));
        ctx.globalAlpha = .9; ctx.strokeStyle = C.ink; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(lx - 10, ly); ctx.lineTo(lx - 3, ly); ctx.stroke();
        ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(...p, 2.2, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = C.mute; ctx.font = '500 10px "IBM Plex Mono", monospace'; ctx.fillText(l.k, lx, ly - 3);
        ctx.fillStyle = C.red; ctx.font = '600 12px "IBM Plex Mono", monospace'; ctx.fillText(l.v, lx, ly + 11);
      });
    }
    if (grain) { ctx.globalAlpha = 1; for (let y = 0; y < Hc; y += 160) for (let x = 0; x < W; x += 160) ctx.drawImage(grain, x, y); }
  }

  // Canvas'a bağla: görünürken ~60 fps, gizliyken durur. Dokununca ağır çekim.
  let cur = null;
  function mount(cv, look, labels) {
    if (cur) cur.stop = true;
    const me = { stop: false }, ctx = cv.getContext('2d'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let C = colors(); grain = grainTex(C);
    let W = 0, Hc = 0, dpr = 1;
    const size = () => { const w = cv.clientWidth; if (!w) return false; dpr = Math.min(2.5, devicePixelRatio || 1); W = w; Hc = Math.round(Math.min(340, w * .9)); cv.style.height = Hc + 'px'; cv.width = Math.round(W * dpr); cv.height = Math.round(Hc * dpr); return true; };
    let ph = .18, last = performance.now(), slow = 1, tS = 0;
    const cyc = (look.cad || 165) / 120; // döngü/sn: kadans (adım/dk) ÷ 2 ÷ 60
    cv.onclick = () => { slow = slow === 1 ? .25 : 1; };
    // 5.8 ekran dışındayken (kaydırılmış) çizme
    let inView = typeof IntersectionObserver !== 'function'; if (!inView) new IntersectionObserver(e => { inView = e[e.length - 1].isIntersecting; }).observe(cv);
    const frame = now => {
      if (me.stop || !cv.isConnected) return;
      if (document.hidden || cv.offsetParent === null || !inView) { last = now; return setTimeout(() => requestAnimationFrame(frame), 400); }
      if (cv.clientWidth !== W && !size()) return requestAnimationFrame(frame);
      const dt = Math.min(.05, (now - last) / 1000); last = now; ph += dt * cyc * slow; tS += dt * slow;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw(ctx, W, Hc, ph, look, C, labels, tS);
      if (slow < 1) { ctx.fillStyle = C.mute; ctx.font = '600 10px "IBM Plex Mono", monospace'; ctx.fillText('AĞIR ÇEKİM ×0,25', 10, 16); }
      if (!reduce) requestAnimationFrame(frame);
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { size(); C = colors(); requestAnimationFrame(frame); });
    cur = me; return me;
  }
  root.RUNNER = { mount, draw, pose, colors };
})(this);

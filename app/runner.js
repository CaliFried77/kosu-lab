// Koşucu figürü: lamba ışığında koşan parametrik bir koşucu. Hareketi aşağıdaki biyomekanik koşu motorundan gelir.
// Görünüşü, temposu ve kadansı koşucu profilinden (COACH.profile → look) gelir; burada veri hesaplanmaz, yalnız çizilir.
(function (root) {
  const TAU = Math.PI * 2, D2R = Math.PI / 180;
  // kesit profilleri: [t, ön, arka] yarı kalınlık (boy oranı)
  const PR = {
    th: [[0, .052, .06], [.18, .06, .056], [.5, .055, .042], [.82, .04, .032], [1, .031, .03]],
    sh: [[0, .03, .031], [.22, .03, .045], [.45, .026, .037], [.78, .019, .021], [1, .017, .019]],
    tr: [[0, .056, .062], [.12, .053, .064], [.34, .05, .05], [.54, .054, .05], [.74, .061, .058], [.9, .059, .062], [1, .054, .056], [1.1, .03, .04]],
    ua: [[0, .026, .027], [.3, .025, .023], [.75, .019, .018], [1, .017, .016]],
    fa: [[0, .018, .018], [.35, .02, .018], [1, .014, .014]],
    nk: [[0, .028, .032], [1, .025, .027]]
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
    let pts = F.concat(B.reverse());
    // hepsi aynı dönüş yönünde (elipslerle aynı): birleşik yol doldurulurken üst üste binen yerler boş kalmasın (boyun başın içinden, kalçada beyaz çizgi görünüyordu)
    let ar = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; ar += a[0] * b[1] - b[0] * a[1]; }
    if (ar < 0) pts = pts.reverse();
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

  // ---- Hareket motoru (Kerem'in Antigravity prototipinden, 18 Ara) ----
  // Basan ayak yerde kaymaz: ayak yere sabit, bacak ters kinematikle (iki kemikli IK) ona uzanır; kalça yay-kütle gibi
  // basışta çöker, uçuşta balistik yükselir; salınan bacak eklem açılarının Hermite eğrisiyle temasa yumuşakça bağlanır.
  // Girdi yalnız tempo ve kadans (gerçek koşulardan). Temas süresi, salınım, basış tipi bu ikisinden türeyen yaklaşık
  // ifadelerdir: yalnız hareketi biçimlendirir, ekranda ölçüm diye gösterilmez.
  const AN = { thigh: .436, shank: .438, ankleH: .078, heelBack: .05, ballFwd: .142, toeLen: .068, sole: .192, torso: .525, ua: .302, fa: .254, hand: .088, hipY: .952, h: 1.78 };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  const herm = (p0, m0, p1, m1, u) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1; };
  function chain(k, t) {
    if (t <= k[0].t) return k[0].v; const z = k[k.length - 1]; if (t >= z.t) return z.v;
    for (let i = 0; i < k.length - 1; i++) { const a = k[i], b = k[i + 1]; if (t <= b.t) { const dt = b.t - a.t; return herm(a.v, a.m * dt, b.v, b.m * dt, (t - a.t) / dt); } }
    return z.v;
  }
  // look → hareket ölçüleri. Hız = adım boyu × kadans (ikisi de adım verisi olan son koşuların ortancası), fat = yorgunluk (form)
  // sn: duruş/salınım genliği için hız ölçeği. Prototip 2,1–7,8 m/sn (koşudan depara) aralığını eşit böler; 6:00/km
  // çevresinde 2 kat dikleştirildi ki 6:00 ile 5:00 arasındaki fark gözle seçilsin (6:00'da görünüş değişmez).
  function metrics(look) {
    const cad = clamp(look.cad || 165, 138, 230), v = clamp(look.v || (look.stride || 1) * cad / 60, 1.96, 8.7), fat = clamp(look.fat || 0, 0, 1);
    const stepDur = 60 / cad, cycDur = 120 / cad, sn = clamp(.12 + ((v - 2.1) / 5.7 - .12) * 2, 0, 1), dCad = cad - clamp(166 + sn * 46, 164, 218);
    const gct = clamp((.04 + .66 / (v + .55)) * Math.pow(176 / cad, .28), .092, Math.min(stepDur * .86, .78 / v)), flight = Math.max(.018, stepDur - gct);
    const over = clamp((-dCad - 7) / 26, 0, 1);
    return {
      cad, v, fat, sn, over, gct, stepLen: v * stepDur, cycFreq: cad / 120, beta: gct / cycDur,
      rise: .125 * 9.81 * flight * flight,
      drop: clamp(lerp(.056, .032, sn) * lerp(1.16, .88, clamp((cad - 148) / 64, 0, 1)) + over * .02, .026, .074),
      strike: clamp(-.48 + sn * 1.42 - over * .9 + clamp(dCad / 42, -.35, .35), -1, 1),
      lean: clamp(lerp(4.4, 10.4, Math.pow(sn, .92)) - over * 2, 2.2, 11.5) + 5 * fat // yorgunken gövde öne düşer
    };
  }
  function ik(hip, ank, L1, L2) {
    const dx = ank.x - hip.x, dy = ank.y - hip.y, raw = Math.hypot(dx, dy), mx = (L1 + L2) * .9965, d = clamp(raw, Math.abs(L1 - L2) + .05, mx);
    const a = raw > mx && raw > 1e-6 ? { x: hip.x + dx * mx / raw, y: hip.y + dy * mx / raw } : ank;
    const tw = Math.atan2(a.y - hip.y, a.x - hip.x) + Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const knee = { x: hip.x + Math.cos(tw) * L1, y: hip.y + Math.sin(tw) * L1 };
    return { knee, ankle: a, hipRad: Math.atan2(knee.x - hip.x, -(knee.y - hip.y)), kneeRad: Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)) };
  }
  function stanceFoot(xb, fa, tf, py) {
    const c = Math.cos(fa), s = Math.sin(fa); let heel, ball, ankle;
    if (fa > 0) { heel = { x: xb - AN.sole, y: py }; ankle = { x: heel.x + AN.heelBack * c - AN.ankleH * s, y: heel.y + AN.heelBack * s + AN.ankleH * c }; ball = { x: heel.x + AN.sole * c, y: heel.y + AN.sole * s }; }
    else { ball = { x: xb, y: py }; ankle = { x: ball.x - AN.ballFwd * c - AN.ankleH * s, y: ball.y - AN.ballFwd * s + AN.ankleH * c }; heel = { x: ball.x - AN.sole * c, y: ball.y - AN.sole * s }; }
    const ta = fa < 0 ? Math.max(fa + tf, -.04) : fa;
    return { ankle, heel, ball, toe: { x: ball.x + AN.toeLen * Math.cos(ta), y: Math.max(0, ball.y + AN.toeLen * Math.sin(ta)) }, fa, ta };
  }
  function swingFoot(ankle, fa, relax) {
    const c = Math.cos(fa), s = Math.sin(fa), ta = fa + relax;
    const heel = { x: ankle.x - AN.heelBack * c + AN.ankleH * s, y: ankle.y - AN.heelBack * s - AN.ankleH * c }, ball = { x: ankle.x + AN.ballFwd * c + AN.ankleH * s, y: ankle.y + AN.ballFwd * s - AN.ankleH * c };
    return { ankle, heel, ball, toe: { x: ball.x + AN.toeLen * Math.cos(ta), y: ball.y + AN.toeLen * Math.sin(ta) }, fa, ta };
  }
  function footAng(u, m) {
    const ic = (m.strike < 0 ? lerp(2.5, 19.5, -m.strike) + m.over * 7.5 : lerp(2.5, -11.5, m.strike)) * D2R, to = -lerp(42, 58, m.sn) * D2R;
    if (m.strike > .3) { const mh = -lerp(1.5, 5.5, (m.strike - .3) / .7) * D2R; return u < .34 ? lerp(ic, mh, sstep(0, .34, u)) : lerp(mh, to, Math.pow(sstep(.34, 1, u), 1.32)); }
    const fs = m.strike < -.22 ? .18 : .09, hr = lerp(.46, .34, m.sn);
    return u < fs ? lerp(ic, 0, sstep(0, fs, u)) : u < hr ? 0 : lerp(0, to, Math.pow(sstep(0, 1, (u - hr) / (1 - hr)), 1.35));
  }
  function pelvisAt(ph, m) {
    const sp = (ph * 2) % 1, fs = clamp(m.beta * 2, .3, .88), ff = 1 - fs, yE = AN.hipY - lerp(.025, .021, m.sn) + m.over * .012, vE = 4 * m.rise / ff, sMid = .46 * fs;
    const y = sp < sMid ? herm(yE, -vE * sMid, yE - m.drop, 0, sp / sMid) : sp < fs ? herm(yE - m.drop, 0, yE, vE * (fs - sMid), (sp - sMid) / (fs - sMid)) : yE + 4 * m.rise * ((sp - fs) / ff) * (1 - (sp - fs) / ff);
    return { x: -lerp(.005, .012, m.sn * .6 + m.over * .6) * Math.sin(TAU * (sp - sMid)), y, shift: lerp(.014, .026, m.sn) * Math.cos(TAU * (ph + .05)), sp, sMid };
  }
  // Poz: faz ph (0–1, sağ ayak yere değdiğinde 0) için tüm eklemler, metre, yer y = 0. Sağ = yakın taraf.
  function evalPose(phIn, m) {
    const ph = ((phIn % 1) + 1) % 1, beta = m.beta, pc = pelvisAt(ph, m), pelvis = { x: pc.x, y: pc.y };
    const span = m.v * m.gct, xIC = clamp(span * clamp(lerp(.37, .36, m.sn) + m.over * .11, .3, .48) + .052 + m.over * .085, .18, .44), peelY = lerp(.022, .032, m.sn);
    const stanceAt = (u, side) => {
      const p = pelvisAt(side > 0 ? u * beta : (u * beta + .5) % 1, m), hip = { x: p.x + p.shift * side, y: p.y }, fa = footAng(u, m);
      const f = stanceFoot(xIC - span * u, fa, fa < 0 ? -fa * .9 : 0, u > .82 ? Math.pow(sstep(.82, 1, u), 1.4) * peelY : 0), s = ik(hip, f.ankle, AN.thigh, AN.shank);
      const dx = s.ankle.x - f.ankle.x, dy = s.ankle.y - f.ankle.y, mv = q => ({ x: q.x + dx, y: Math.max(0, q.y + dy) });
      return Object.assign({ hip, knee: s.knee, hipRad: s.hipRad, kneeRad: s.kneeRad }, f, Math.abs(dx) > 1e-5 || Math.abs(dy) > 1e-5 ? { ankle: s.ankle, heel: mv(f.heel), ball: mv(f.ball), toe: mv(f.toe) } : {});
    };
    const e = .015, IC = stanceAt(0, 1), IC2 = stanceAt(e, 1), TO = stanceAt(1, 1), TO2 = stanceAt(1 - e, 1), k = (1 - beta) / beta;
    const dHipTO = clamp((TO.hipRad - TO2.hipRad) / e * k, -1.8, -.05), dKneeTO = clamp((TO.kneeRad - TO2.kneeRad) / e * k, .25, 3.2);
    const dHipIC = clamp((IC2.hipRad - IC.hipRad) / e * k, -2.6, -.55), dKneeIC = clamp((IC2.kneeRad - IC.kneeRad) / e * k, -2.8, .2);
    const ext = TO.hipRad - lerp(2.2, 5.2, m.sn) * D2R, wF = lerp(.68, .72, m.sn), flex = (lerp(35, 72, Math.pow(m.sn, .9)) + m.over * 6) * D2R * (1 - .1 * m.fat);
    const hipK = [{ t: 0, v: TO.hipRad, m: dHipTO * .55 }, { t: .08, v: ext, m: 0 }, { t: .38, v: lerp(ext, flex, .44), m: (flex - ext) / (wF - .08) * 1.32 }, { t: wF, v: flex, m: 0 }, { t: 1, v: IC.hipRad, m: Math.min(dHipIC * .78, -.95) }];
    const kneeK = [{ t: 0, v: TO.kneeRad, m: Math.max(dKneeTO * .65, 1.4) }, { t: lerp(.36, .33, m.sn), v: (lerp(90, 140, Math.pow(m.sn, .72)) - m.over * 18) * D2R * (1 - .12 * m.fat), m: 0 },
      { t: wF, v: (lerp(56, 70, m.sn) - m.over * 22) * D2R, m: -lerp(1.65, 2.35, m.sn) }, { t: 1, v: IC.kneeRad, m: Math.min(dKneeIC * .65, -1.1) }];
    const leg = (lp, hj, side) => {
      if (lp < beta) return Object.assign({ stance: true }, stanceAt(lp / beta, side));
      const w = (lp - beta) / (1 - beta), hipRad = chain(hipK, w); let kneeRad = clamp(chain(kneeK, w), .14, 2.52);
      const tw = -Math.PI / 2 + hipRad, sw = tw - kneeRad, knee = { x: hj.x + Math.cos(tw) * AN.thigh, y: hj.y + Math.sin(tw) * AN.thigh };
      let ankle = { x: knee.x + Math.cos(sw) * AN.shank, y: knee.y + Math.sin(sw) * AN.shank };
      const nf = sw + Math.PI / 2, toA = footAng(1, m), icA = footAng(0, m), cock = (lerp(5, 13, m.sn) - m.over * 4) * D2R, trail = -lerp(12, 18, m.sn) * D2R;
      const fa = w < .14 ? lerp(toA, nf + trail, sstep(0, .14, w)) : w < .42 ? lerp(nf + trail, nf + cock, sstep(.14, .42, w)) : w < .78 ? nf + cock : lerp(nf + cock, icA, sstep(.78, 1, w));
      const relax = w < .16 ? lerp(TO.ta - toA, .035, sstep(0, .16, w)) : w > .88 ? lerp(.035, IC.ta - icA, sstep(.88, 1, w)) : .035;
      let f = swingFoot(ankle, fa, relax);
      const g = sstep(.02, .1, w) * (1 - sstep(.9, .98, w)), lo = Math.min(f.heel.y, f.ball.y, f.toe.y);
      if (g > .001 && lo < .008) { const s = ik(hj, { x: ankle.x, y: ankle.y + (.008 - lo) * g }, AN.thigh, AN.shank); knee.x = s.knee.x; knee.y = s.knee.y; ankle = s.ankle; kneeRad = s.kneeRad; f = swingFoot(ankle, fa, relax); }
      return Object.assign({ stance: false, hip: hj, knee, hipRad, kneeRad }, f);
    };
    const R = leg(ph, { x: pc.x + pc.shift, y: pc.y }, 1), L = leg((ph + .5) % 1, { x: pc.x - pc.shift, y: pc.y }, -1);
    const osc = .02 * Math.cos(TAU * (pc.sp - pc.sMid)), lean = m.lean * D2R + osc;
    const sc = { x: pelvis.x + Math.sin(lean) * AN.torso, y: pelvis.y + Math.cos(lean) * AN.torso - lerp(.006, .011, m.sn) * Math.cos(TAU * (pc.sp - pc.sMid - .08)) };
    const ssh = -lerp(.016, .032, m.sn) * Math.cos(TAU * (ph + .05)), armA = 1 - .3 * m.fat;
    const arm = (lp, sh) => {
      const c = TAU * (lp - lerp(.36, .31, m.sn)), vel = -Math.sin(c), s = clamp(Math.cos(c) + .08 * Math.sin(2 * c), -1.05, 1.05);
      const ua = -Math.PI / 2 + (s >= 0 ? s * lerp(18, 48, Math.pow(m.sn, .92)) : s * lerp(30, 58, Math.pow(m.sn, .9))) * armA * D2R;
      const elbow = { x: sh.x + Math.cos(ua) * AN.ua, y: sh.y + Math.sin(ua) * AN.ua };
      const fl = s >= 0 ? lerp(86, lerp(74, 64, m.sn), clamp(s, 0, 1)) : lerp(86, lerp(98, 114, m.sn), clamp(-s, 0, 1)), fa = ua + (180 - fl) * D2R;
      const fs = s >= 0 ? lerp(.96, .85, clamp(s, 0, 1)) : lerp(.96, 1, clamp(-s, 0, 1)), wrist = { x: elbow.x + Math.cos(fa) * AN.fa * fs, y: elbow.y + Math.sin(fa) * AN.fa * fs };
      const ha = fa + .06 - vel * .09;
      return { shoulder: sh, elbow, wrist, hand: { x: wrist.x + Math.cos(ha) * AN.hand, y: wrist.y + Math.sin(ha) * AN.hand } };
    };
    return { pelvis, sc, lean, R, L, aR: arm(ph, { x: sc.x + ssh, y: sc.y }), aL: arm((ph + .5) % 1, { x: sc.x - ssh, y: sc.y }), com: { x: pelvis.x + Math.sin(lean) * .08, y: pelvis.y + .06 }, flight: !R.stance && !L.stance };
  }
  const MC = new WeakMap(), met = look => { let m = MC.get(look); if (!m) MC.set(look, m = metrics(look)); return m; };
  const pose = (ph, look) => evalPose(ph, met(look));

  function colors() {
    const cs = getComputedStyle(document.body), g = (k, d) => cs.getPropertyValue(k).trim() || d, b = document.body.classList;
    return { ink: g('--ink', '#16212A'), mute: g('--ink-2', '#53626C'), bg: g('--paper-0', '#EDF0EF'), hr: g('--hr', '#C03C06'), hale: g('--hale', '#F0A24A'), cek: g('--cek', '#7A3F00'),
      gece: b.contains('t-dark') || (!b.contains('t-light') && matchMedia('(prefers-color-scheme: dark)').matches) };
  }
  const MT = { ten: '#B97F5A', sac: '#1A1310', ust: '#D3CFC7', sort: '#262C36', ayak: '#E2552E', taban: '#F1EBE1' }; // sahnedeki koşucunun giysileri; veri rengi değil
  const alp = (c, a) => { const v = /^#[0-9a-f]{6}$/i.test(c) ? c : '#888888'; return 'rgba(' + [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16)).join() + ',' + a + ')'; };
  // ara tuvaller: parçalar önce düz renkle buraya çizilir, ışık ve gölge parçanın kendi biçiminden çıkar
  const BUF = {};
  function buf(n, w, h, cw = w, ch = h) { const c = BUF[n] ||= document.createElement('canvas'); w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.imageSmoothingQuality = 'high'; x.clearRect(0, 0, cw, ch); return x; }
  // ayakkabı: motorun topuk, tarak ve parmak noktalarından (taban motorun tabanıyla aynı çizgide: basan ayak yerde kaymaz)
  function shoe(L, S, u) {
    const a = S(L.ankle), h = S(L.heel), b = S(L.ball), t = S(L.toe), q = (p, d, s, n, k) => [p[0] + d[0] * s * u + n[0] * k * u, p[1] + d[1] * s * u + n[1] * k * u];
    const sl = Math.hypot(b[0] - h[0], b[1] - h[1]) || 1, sd = [(b[0] - h[0]) / sl, (b[1] - h[1]) / sl], sn = [sd[1], -sd[0]];
    const tl = Math.hypot(t[0] - b[0], t[1] - b[1]) || 1, td = [(t[0] - b[0]) / tl, (t[1] - b[1]) / tl], tn = [td[1], -td[0]];
    const heelTop = q(h, sd, -.03, sn, .09), heelBot = q(h, sd, -.022, sn, 0), arch = [h[0] + sd[0] * sl * .48 + sn[0] * .006 * u, h[1] + sd[1] * sl * .48 + sn[1] * .006 * u];
    const toeBot = q(t, td, .026, tn, .008), toeTop = q(t, td, .006, tn, .058), vamp = q(b, sd, -.03, sn, .085), instep = q(a, sd, .04, sn, .03), collar = q(a, sd, -.042, sn, .034);
    const p = new Path2D(); p.moveTo(...collar); p.quadraticCurveTo(...heelTop, ...heelBot); p.quadraticCurveTo(...arch, ...b); p.lineTo(...toeBot);
    p.quadraticCurveTo(toeTop[0] + td[0] * .024 * u, toeTop[1] + td[1] * .024 * u, ...toeTop); p.quadraticCurveTo(...vamp, ...instep); p.closePath();
    const sole = new Path2D(), lift = .006 * u; sole.moveTo(heelBot[0] + sn[0] * lift, heelBot[1] + sn[1] * lift); sole.quadraticCurveTo(arch[0] + sn[0] * lift, arch[1] + sn[1] * lift, b[0] + sn[0] * lift, b[1] + sn[1] * lift); sole.lineTo(toeBot[0] + tn[0] * lift, toeBot[1] + tn[1] * lift);
    return { p, sole, toe: toeBot };
  }

  // Tek kare. tSec: geçen süre (ağır çekimde yavaşlar); yer çizgileri koşu hızıyla akar.
  function draw(ctx, W, Hc, ph, look, C, labels, tSec) {
    const H = Hc * .77, gy = Hc * .87, cx = W * .33, u = H / AN.h, m = look.mus ?? .5, fade = look.fade || 0, M = met(look), P = evalPose(ph, M);
    const S = p => [cx + p.x * u, gy - p.y * u], hale = C.hale || C.red || '#FFC27A', gece = C.gece !== false;
    ctx.clearRect(0, 0, W, Hc);
    // lambanın havadaki ve yerdeki ışığı
    const isik = (x, y, r, sy, a) => { ctx.save(); ctx.translate(x, y); ctx.scale(1, sy); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, alp(hale, a)); g.addColorStop(.35, alp(hale, a * .5)); g.addColorStop(1, alp(hale, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.restore(); };
    isik(cx + H * .08, Hc * .47, Hc * .47, 1, gece ? .24 : .3); isik(cx, gy + 2, Math.min(cx, H * .6), .16, gece ? .42 : .4);
    // yer: çizgiler koşu hızında akar; basan ayak da aynı hızda geri gider, böylece yerde kaymaz
    const off = ((look.dist ?? (tSec || 0) * M.v) * u) % 46, yer = ctx.createLinearGradient(0, 0, W * .68, 0); // dist: hız değişince yer sıçramasın
    yer.addColorStop(0, alp(C.ink, 0)); yer.addColorStop(.2, alp(C.ink, .5)); yer.addColorStop(.75, alp(C.ink, .5)); yer.addColorStop(1, alp(C.ink, 0));
    ctx.strokeStyle = yer; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W * .68, gy); ctx.stroke();
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); for (let x = W * .7 - off; x > -30; x -= 46) { ctx.moveTo(x, gy + H * .075); ctx.lineTo(x + 20, gy + H * .075); } ctx.stroke(); ctx.lineCap = 'butt';
    const hip = S(P.pelvis), Sh = S(P.sc);

    const k = ctx.getTransform().a || 1, bw = W * .68 * k, bh = Hc * k, fig = buf('fig', bw, bh), lw = Math.max(1, H * .006);
    // Bir parça: düz renk → biçimin yumuşatılmış hâli kaydırılıp çıkarılır, kalan kenar arkada gölge, önde lamba ışığı olur.
    // Yumuşatma küçültüp büyütmeyle yapılır: her karede bulanıklık süzgeci çalıştırmak telefonu yorar.
    function parca(ciz, pts, far, golge) {
      // yalnız parçanın kapladığı alan işlenir
      const mg = H * .1, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), X = Math.max(0, Math.floor((Math.min(...xs) - mg) * k)), Y = Math.max(0, Math.floor((Math.min(...ys) - mg) * k)), w = Math.ceil(Math.min(bw, (Math.max(...xs) + mg) * k) - X), h = Math.ceil(Math.min(bh, (Math.max(...ys) + mg) * k) - Y);
      if (w < 2 || h < 2) return;
      const a = buf('a', bw, bh, w, h); a.setTransform(k, 0, 0, k, -X, -Y); a.lineJoin = 'round'; ciz(a);
      const q = Math.max(3, H * k * .02), sw = Math.ceil(w / q), sh = Math.ceil(h / q), s = buf('s', bw / q + 2, bh / q + 2, sw, sh); s.drawImage(a.canvas, 0, 0, w, h, 0, 0, sw, sh);
      const kenar = (col, dx, dy, al) => { const b = buf('b', bw, bh, w, h); b.fillStyle = col; b.fillRect(0, 0, w, h); b.globalCompositeOperation = 'destination-out'; b.drawImage(s.canvas, 0, 0, sw, sh, dx * H * k, dy * H * k, w, h); a.globalAlpha = al; a.drawImage(b.canvas, 0, 0, w, h, 0, 0, w, h); };
      a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-atop';
      kenar(gece ? '#040812' : '#1C2A36', .03, -.012, gece ? .92 : .62); kenar(gece ? '#FFD39A' : '#FFF4E2', -.013, .011, gece ? .8 : .75);
      if (far) { a.globalAlpha = gece ? .5 : .34; a.fillStyle = gece ? '#060B16' : '#33424E'; a.fillRect(0, 0, w, h); }
      if (golge) { s.globalCompositeOperation = 'source-in'; s.fillStyle = '#04070E'; s.fillRect(0, 0, sw, sh); fig.globalCompositeOperation = 'source-atop'; fig.globalAlpha = .5; fig.drawImage(s.canvas, 0, 0, sw, sh, X - .016 * H * k, Y + .016 * H * k, w, h); fig.globalCompositeOperation = 'source-over'; fig.globalAlpha = 1; }
      fig.drawImage(a.canvas, 0, 0, w, h, X, Y, w, h);
    }
    // segmentlerin düz rengi: ten, üstüne giysi bölgeleri [t0, t1, renk]
    function boya(x, segs, extra, son) {
      const p = new Path2D(); for (const s of segs) p.addPath(s.path); if (extra) p.addPath(extra);
      x.fillStyle = MT.ten; x.fill(p);
      for (const s of segs) for (const [a, b, col] of s.reg || []) {
        x.save(); x.clip(s.path); x.fillStyle = col;
        const q = [add(add(s.P, s.d, a * s.L), s.n, H), add(add(s.P, s.d, b * s.L), s.n, H), add(add(s.P, s.d, b * s.L), s.n, -H), add(add(s.P, s.d, a * s.L), s.n, -H)];
        x.beginPath(); x.moveTo(...q[0]); for (const y of q.slice(1)) x.lineTo(...y); x.fill(); x.restore();
      }
      if (son) son(x, p);
    }
    const curve = (x, s, a, b, ua, ub, bend) => { const pt = (t, v) => add(add(s.P, s.d, t * s.L), s.n, v * H), p0 = pt(a, ua), p2 = pt(b, ub), c = pt((a + b) / 2, (ua + ub) / 2 + bend); x.moveTo(...p0); x.quadraticCurveTo(...c, ...p2); };
    function leg(L, far) {
      const Hp = S(L.hip), K = S(L.knee), A = S(L.ankle);
      const th = seg('th', Hp, K, H, m, false, .02), sh = seg('sh', K, A, H, m); // uyluğun üst ucu kalça eklemini aşmaz (gövdenin arkasında tümsek çıkarmasın); kalçayı aşağıdaki eğriler kapatır
      th.reg = [[-1, .42, MT.sort]];
      const sp = shoe(L, S, u), lines = x => { if (m < .15) return; x.globalAlpha = .2 * Math.min(1, m * 1.3); x.strokeStyle = MT.sac; x.lineWidth = lw * 1.2; x.lineCap = 'round'; x.beginPath(); curve(x, th, .5, .88, .024, .012, .01); curve(x, sh, .08, .5, -.024, -.012, -.01); x.stroke(); x.globalAlpha = 1; };
      // yakın bacak gövdeyle tek parça çizilir (aşağıda): kalça, gövdenin altı ile uyluğun üstünün birleşimi; uyluk dönünce kalça kası da onunla döner
      if (far) { const st = seatOf(th, Hp); parca(x => boya(x, [th, sh], st, x => { x.fillStyle = MT.sort; x.fill(st); lines(x); }), [Hp, ...th.pts, ...sh.pts], far); }
      const drawShoe = () => parca(x => { x.fillStyle = MT.ayak; x.fill(sp.p); x.strokeStyle = MT.taban; x.lineWidth = H * .012; x.lineCap = 'round'; x.stroke(sp.sole); }, [A, S(L.heel), S(L.ball), S(L.toe)], far);
      if (far) drawShoe();
      return { th, sh, lines, drawShoe, toe: sp.toe, thMid: add(add(Hp, th.d, th.L * .5), th.n, .05 * H) };
    }
    function arm(a, far) {
      const Sa = S(a.shoulder), E = S(a.elbow), Wr = S(a.wrist), Hd = S(a.hand);
      const ua = seg('ua', Sa, E, H, m), fa = seg('fa', E, Wr, H, m);
      ua.reg = [[-1, .4, MT.ust]];
      const fist = new Path2D(); fist.ellipse((Wr[0] + Hd[0]) / 2, (Wr[1] + Hd[1]) / 2, H * .029, H * .0195, Math.atan2(Hd[1] - Wr[1], Hd[0] - Wr[0]), 0, TAU);
      parca(x => boya(x, [ua, fa], fist), [...ua.pts, ...fa.pts], far, !far);
    }
    // gövde, boyun, baş
    const tr = seg('tr', hip, Sh, H, m, true, 0); tr.reg = [[-1, .16, MT.sort], [.16, 2, MT.ust]];
    // kalça: gövdenin altıyla uyluğun arasını arkada (kalça kası) ve önde (kasık) birer yumuşak eğri kapatır.
    // Eğri iki ucunda gövdenin ve uyluğun kenarına teğet: uyluk öne gidince kalça kası gerilip aşağı döner, geriye gidince toplanır; ayrı top ya da basamak çıkmaz.
    const edge = (s, t, front) => add(add(s.P, s.d, t * s.L), s.n, (front ? 1 : -1) * prof(s.k, t, front, s.m) * H);
    const hull = (th, hp0, front, tT, tH, k, out) => {
      const a = edge(tr, tT, front), b = edge(th, tH, front), sg = front ? 1 : -1;
      const c1 = add(add(a, tr.d, -k * H), tr.n, sg * out * H), c2 = add(add(b, th.d, -k * H), th.n, sg * out * H), q = [hp0];
      for (let i = 0; i <= 16; i++) { const t = i / 16, w = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3]; q.push([w[0] * a[0] + w[1] * c1[0] + w[2] * c2[0] + w[3] * b[0], w[0] * a[1] + w[1] * c1[1] + w[2] * c2[1] + w[3] * b[1]]); }
      let ar = 0; for (let i = 0; i < q.length; i++) { const u0 = q[i], u1 = q[(i + 1) % q.length]; ar += u0[0] * u1[1] - u1[0] * u0[1]; }
      if (ar < 0) q.reverse(); const h = new Path2D(); h.moveTo(...q[0]); for (const x of q.slice(1)) h.lineTo(...x); h.closePath(); return h;
    };
    const seatOf = (th, hp0) => { const p = new Path2D(); p.addPath(hull(th, hp0, false, .18, .32, .05, .014 + .006 * m)); p.addPath(hull(th, hp0, true, .14, .28, .04, 0)); p.moveTo(hp0[0] + H * .05, hp0[1]); p.arc(hp0[0], hp0[1], H * .05, 0, TAU); return p; };
    // çizim sırası: uzak kol, uzak bacak (kendi kalçasıyla), yakın bacak + gövde + baş (tek parça), yakın ayakkabı, yakın kol
    arm(P.aL, true); leg(P.L, true); const nl = leg(P.R, false);
    const seat = seatOf(nl.th, S(P.R.hip));
    const fat = look.fat || 0, headTilt = (8 + 14 * fat) * D2R, nb = add(Sh, rot(tr.d, 0), H * .045), hc = add(add(nb, rot([0, -1], headTilt), H * .07), [1, 0], H * .02);
    // 5.5 boyun başın alt kenarında biter (önce başın içine 0,03 H uzanıyor, gölge noktaları çenenin üstüne çıkıyordu)
    const hv = [nb[0] - hc[0], nb[1] - hc[1]], hl = Math.hypot(...hv) || 1, nkEnd = add(hc, [hv[0] / hl, hv[1] / hl], H * .052);
    const nk = seg('nk', add(Sh, tr.d, H * .03), nkEnd, H, m, true);
    const head = new Path2D(); head.ellipse(hc[0], hc[1], H * .057, H * .066, headTilt * .6, 0, TAU);
    const nose = new Path2D(); nose.ellipse(...add(hc, rot([1, .2], headTilt), H * .053), H * .0115, H * .0085, .5, 0, TAU);
    const hp = new Path2D(); hp.addPath(head); hp.addPath(nose); hp.addPath(seat);
    parca(x => boya(x, [tr, nk, nl.th, nl.sh], hp, x => {
      x.fillStyle = MT.sort; x.fill(seat); nl.lines(x);
      // tişörtün alt kenarı kalçaya oturur; baş koordinatı: x öne, y yukarı (boy oranı)
      x.save(); x.clip(tr.path); x.fillStyle = MT.ust; x.beginPath(); x.moveTo(...edge(tr, .14, true)); x.quadraticCurveTo(...add(hip, tr.d, tr.L * .1), ...edge(tr, .13, false)); x.lineTo(...edge(tr, .6, false)); x.lineTo(...edge(tr, .6, true)); x.fill(); x.restore();
      x.fillStyle = MT.ten; x.fill(nk.path); x.fill(head); x.fill(nose);
      const hd = rot([0, -1], headTilt), hr = rot([1, 0], headTilt), Q = (a, b) => add(add(hc, hr, a * H), hd, b * H);
      x.fillStyle = MT.sac; x.beginPath(); x.moveTo(...Q(.05, .036)); x.bezierCurveTo(...Q(.046, .078), ...Q(-.012, .088), ...Q(-.044, .06)); x.bezierCurveTo(...Q(-.074, .034), ...Q(-.066, -.02), ...Q(-.046, -.05)); x.quadraticCurveTo(...Q(-.03, -.046), ...Q(-.026, -.018)); x.lineTo(...Q(-.008, .004)); x.quadraticCurveTo(...Q(0, .03), ...Q(.05, .036)); x.fill();
      x.fillStyle = MT.ten; x.beginPath(); x.ellipse(...Q(-.014, -.006), H * .0095, H * .014, headTilt, 0, TAU); x.fill(); // kulak
    }), [hc, ...tr.pts, ...nl.th.pts, ...nl.sh.pts]);
    nl.drawShoe();
    arm(P.aR, false);
    // kalp (röntgen gibi en üstte, nabız rengi): göğüste, nabız hızıyla atar; nabız kayması büyükse atım düzensizleşir
    const hb = add(add(hip, tr.d, tr.L * .74), tr.n, .042 * H), bpm = look.bpm || 150, beatPh = (look.beat ?? (tSec || 0) * bpm / 60) % 1, jit = (look.drift || 0) > .05 ? .18 * Math.sin((tSec || 0) * 7.3) : 0;
    const pulse = 1 + .28 * Math.exp(-(((beatPh + jit) % 1 + 1) % 1) * 9), hs = H * .02 * pulse; // jit eksiyken mod eksi çıkıp kalp şişiyordu
    // figür ve ıslak yerdeki yansıması
    const yh = Math.ceil((Hc - gy) * k), yan = buf('b', bw, bh, bw, yh); yan.translate(0, gy * k + 1); yan.scale(1, -1); yan.drawImage(fig.canvas, 0, 0); yan.setTransform(1, 0, 0, 1, 0, 0); yan.globalCompositeOperation = 'destination-in';
    const son = yan.createLinearGradient(0, 0, 0, yh); son.addColorStop(0, 'rgba(0,0,0,.42)'); son.addColorStop(1, 'rgba(0,0,0,0)'); yan.fillStyle = son; yan.fillRect(0, 0, bw, yh);
    ctx.globalAlpha = 1 - .5 * fade; ctx.drawImage(yan.canvas, 0, 0, bw, yh, 0, gy, bw / k, yh / k); ctx.drawImage(fig.canvas, 0, 0, bw / k, bh / k); ctx.globalAlpha = 1;
    { const r = H * .085 * pulse, g = ctx.createRadialGradient(...hb, 0, ...hb, r), hrC = C.hr || C.red; g.addColorStop(0, alp(hrC, .75)); g.addColorStop(.4, alp(hrC, .28)); g.addColorStop(1, alp(hrC, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(...hb, r, 0, TAU); ctx.fill(); }
    ctx.fillStyle = C.hr || C.red; ctx.beginPath(); ctx.moveTo(hb[0], hb[1] + hs * .9);
    ctx.bezierCurveTo(hb[0] - hs * 1.6, hb[1] - hs * .2, hb[0] - hs * .7, hb[1] - hs * 1.3, hb[0], hb[1] - hs * .5);
    ctx.bezierCurveTo(hb[0] + hs * .7, hb[1] - hs * 1.3, hb[0] + hs * 1.6, hb[1] - hs * .2, hb[0], hb[1] + hs * .9); ctx.fill();
    // etiketler: işaret çizgileri figürle birlikte hareket eder
    if (labels && labels.length) {
      const anc = { head: hc, heart: hb, thigh: nl.thMid, shoe: nl.toe }, lx = W * .69, n = labels.length;
      labels.forEach((l, i) => {
        const p = anc[l.a]; if (!p) return; const ly = Hc * (.13 + .72 * i / Math.max(1, n - 1));
        const g = ctx.createLinearGradient(p[0], 0, lx, 0); g.addColorStop(0, alp(C.ink, .7)); g.addColorStop(1, alp(C.ink, .22)); ctx.strokeStyle = g; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(lx - 14, ly); ctx.lineTo(lx - 5, ly); ctx.stroke();
        if (l.a !== 'heart') { ctx.fillStyle = alp(hale, .4); ctx.beginPath(); ctx.arc(...p, 5, 0, TAU); ctx.fill(); ctx.fillStyle = gece ? C.cek || C.ink : hale; ctx.beginPath(); ctx.arc(...p, 2, 0, TAU); ctx.fill(); }
        ctx.fillStyle = C.mute; ctx.font = '400 13px Mona, sans-serif'; ctx.fillText(l.k, lx, ly - 3);
        ctx.fillStyle = C.ink; ctx.font = '560 16px Mona, sans-serif'; ctx.fillText(l.v, lx, ly + 15);
      });
    }
  }

  // Canvas'a bağla: görünürken ~60 fps, gizliyken durur. Dokununca ağır çekim.
  let cur = null;
  // Sayısal görünüş alanları: seçim değişince bunlar hedefe yumuşakça kayar (figür hızlanır/yavaşlar, kadansı değişir).
  const EASE = ['v', 'cad', 'stride', 'bpm', 'fat', 'mus', 'fade', 'drift'];
  const target = l => ({ ...l, v: met(l).v });
  const contact = P => { for (const s of ['R', 'L']) for (const k of ['heel', 'ball']) if (P[s] && P[s][k].y < 1e-6) return { k: s + k, x: P[s][k].x }; return null; };
  function mount(cv, look, labels) {
    // Aynı tuvalde çalışan figür varsa yeniden kurma: yalnız hedefi değiştir.
    if (cur && !cur.stop && cur.cv === cv && cv.isConnected) { cur.to = target(look); cur.labels = labels; cur.recolor(); cur.kick(); return cur; }
    if (cur) cur.stop = true;
    const me = { stop: false, cv, to: target(look), labels }, ctx = cv.getContext('2d'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let C = colors();
    let W = 0, Hc = 0, dpr = 1, net = 2, yavas = 0;
    const size = () => { const w = cv.clientWidth; if (!w) return false; dpr = Math.min(net, devicePixelRatio || 1); W = w; Hc = Math.round(Math.min(340, w * .9)); cv.style.height = Hc + 'px'; cv.width = Math.round(W * dpr); cv.height = Math.round(Hc * dpr); return true; };
    let ph = .18, last = performance.now(), slow = 1, tS = 0, dist = 0, beat = 0, L = { ...me.to }, foot = null;
    cv.onclick = () => { slow = slow === 1 ? .25 : 1; };
    // 5.8 ekran dışındayken (kaydırılmış) çizme
    let inView = typeof IntersectionObserver !== 'function'; if (!inView) new IntersectionObserver(e => { inView = e[e.length - 1].isIntersecting; }).observe(cv);
    const frame = now => {
      if (me.stop || !cv.isConnected) return;
      if (document.hidden || cv.offsetParent === null || !inView) { last = now; return setTimeout(() => requestAnimationFrame(frame), 400); }
      if (cv.clientWidth !== W && !size()) return requestAnimationFrame(frame);
      const ara = now - last, dt = Math.min(.05, ara / 1000) * slow; last = now;
      yavas = ara > 24 && ara < 200 ? yavas + 1 : Math.max(0, yavas - 2); if (yavas > 45 && net > 1.3) { net = 1.3; W = 0; } // telefon yetişemiyorsa çözünürlük düşer, koşu akıcı kalır
      if (reduce) L = { ...me.to };
      else { const k = 1 - Math.exp(-dt / .45); L = { ...me.to }; for (const f of EASE) if (typeof me.to[f] === 'number' && typeof me.L[f] === 'number') L[f] = me.L[f] + (me.to[f] - me.L[f]) * k; }
      me.L = L;
      const M = met(L); // döngü/sn: kadans (adım/dk) ÷ 2 ÷ 60
      ph += dt * M.cycFreq; tS += dt; beat += dt * (L.bpm || 150) / 60;
      // Yer, basan ayağa bağlı akar: hız değişirken de ayak yerde kaymaz. Uçuşta hızla akar.
      const c = contact(pose(ph, L));
      if (c && foot && c.k === foot.k) dist = foot.at - c.x; else dist += dt * M.v;
      foot = c && { k: c.k, at: c.x + dist };
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw(ctx, W, Hc, ph, { ...L, dist, beat }, C, me.labels, tS);
      if (slow < 1) { ctx.fillStyle = C.mute; ctx.font = '400 13px Mona, sans-serif'; ctx.fillText('Ağır çekim', 10, 18); }
      if (!reduce) requestAnimationFrame(frame);
    };
    me.L = L; me.kick = () => { if (reduce) requestAnimationFrame(frame); }; me.recolor = () => { C = colors(); }; // tema değişmiş olabilir
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { size(); C = colors(); requestAnimationFrame(frame); });
    cur = me; return me;
  }
  root.RUNNER = { mount, draw, pose, metrics, colors };
})(this);

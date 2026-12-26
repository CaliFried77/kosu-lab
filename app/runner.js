// Koşucu figürü: lamba ışığında koşan parametrik bir koşucu. Hareketi aşağıdaki biyomekanik koşu motorundan gelir.
// Görünüşü, temposu ve kadansı koşucu profilinden (COACH.profile → look) gelir; burada veri hesaplanmaz, yalnız çizilir.
(function (root) {
  const TAU = Math.PI * 2, D2R = Math.PI / 180;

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
      const ua = -Math.PI / 2 + (lerp(-16, -8, m.sn) + s * lerp(19, 46, Math.pow(m.sn, .9)) * armA) * D2R; // rahat koşuda dirsek gövdenin önüne geçmez, el bel ile göğüs altı arasında gider
      const elbow = { x: sh.x + Math.cos(ua) * AN.ua, y: sh.y + Math.sin(ua) * AN.ua };
      const fl = s >= 0 ? lerp(88, lerp(82, 66, m.sn), clamp(s, 0, 1)) : lerp(88, lerp(95, 112, m.sn), clamp(-s, 0, 1)), fa = ua + (180 - fl) * D2R;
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
    return { ink: g('--ink', '#16212A'), mute: g('--ink-2', '#53626C'), hr: g('--hr', '#C03C06'), hale: g('--hale', '#F0A24A'), cek: g('--cek', '#7A3F00'),
      gece: b.contains('t-dark') || (!b.contains('t-light') && matchMedia('(prefers-color-scheme: dark)').matches) };
  }
  const alp = (c, a) => { const v = /^#[0-9a-f]{6}$/i.test(c) ? c : '#888888'; return 'rgba(' + [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16)).join() + ',' + a + ')'; };

  // ---- Üç boyutlu gövde (medya/kosucu-er.bin erkek, kosucu-ka.bin kadın) ----
  // Motorun pozu 21 kemiğe çevrilir, köşeleri ekran kartı taşır. Tişört ve şortun kıvrımları önceden hesaplanmış 8 evreden gelir.
  // Eksenler: x ileri, y uzak taraf (sol), z yukarı, metre.
  const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], x: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], n: a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
  const X = [1, 0, 0], Z = [0, 0, 1], fr = (d, f) => { d = V.n(d); f = V.n(V.add(f, d, -V.dot(f, d))); return [V.x(f, d), f, d]; }; // kemik çerçevesi: yan, ön, boy
  const mv = (m, v) => [V.dot(m[0], v), V.dot(m[1], v), V.dot(m[2], v)], mm = (a, b) => a.map(r => [0, 1, 2].map(j => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]));
  const RY = a => { const c = Math.cos(a), s = Math.sin(a); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; }, RZ = a => { const c = Math.cos(a), s = Math.sin(a); return [[c, -s, 0], [s, c, 0], [0, 0, 1]]; }, RX = a => { const c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, -s], [0, s, c]]; };
  const rotF = (P, F) => [0, 1, 2].map(i => [0, 1, 2].map(j => P[0][i] * F[0][j] + P[1][i] * F[1][j] + P[2][i] * F[2][j])); // dinlenme çerçevesi → pozdaki çerçeve
  function restF(J) {
    const F = {}, g = fr(Z, X); for (const b of ['pelvis', 'bel', 'gogus', 'boyun', 'bas']) F[b] = g;
    for (const q of 'RL') { const S = '.' + q, ua = V.n(V.sub(J['elb' + q], J['sho' + q])), fa = V.n(V.sub(J['wri' + q], J['elb' + q]));
      F['but' + S] = fr(V.sub(J['knee' + q], J['hip' + q]), X); F['baldir' + S] = fr(V.sub(J['ank' + q], J['knee' + q]), X); F['ayak' + S] = F['parmak' + S] = F['omuz' + S] = g;
      F['ukol' + S] = fr(ua, fa); F['okol' + S] = F['el' + S] = fr(fa, V.sub(fa.map(x => x * V.dot(ua, fa)), ua)); }
    return F;
  }
  function bones(P, J, F) {
    const M = {}, lift = J.ankR[2] - AN.ankleH, p2 = (q, y) => [q.x, y, q.y + lift], put = (b, h, R, h0) => { M[b] = { R, t: V.sub(h, mv(R, h0)) }; }, f = (b, p) => V.add(mv(M[b].R, p), M[b].t), len = (a, b) => Math.hypot(...V.sub(J[a], J[b]));
    const as = Math.asin, yaw = as(clamp((P.R.hip.x - P.L.hip.x) / Math.abs(J.hipR[1] - J.hipL[1]), -.5, .5)) * .9, ys = as(clamp((P.aR.shoulder.x - P.aL.shoulder.x) / Math.abs(J.shoR[1] - J.shoL[1]), -.6, .6)) * 1.6, ln = P.lean;
    put('pelvis', p2(P.pelvis, 0), mm(RZ(yaw), RY(ln * .35 + .1)), J.pel); put('bel', f('pelvis', J.bel), mm(RZ((yaw + ys) / 2), RY(ln * .7 + .02)), J.bel);
    put('gogus', f('bel', J.gog), mm(RZ(ys), RY(ln * 1.15)), J.gog); put('boyun', f('gogus', J.boy), mm(RZ(ys * .35), RY(ln * .9 + .06)), J.boy); put('bas', f('boyun', J.bas), RY(ln * .35 - .02), J.bas);
    for (const q of 'RL') {
      const S = '.' + q, sg = q === 'R' ? -1 : 1, L = P[q], A = P['a' + q], hip = f('pelvis', J['hip' + q]), an = p2(L.ankle, sg * .045), d = V.sub(an, hip), l1 = len('knee' + q, 'hip' + q), l2 = len('ank' + q, 'knee' + q), D = Math.min(Math.hypot(...d), (l1 + l2) * .9995), u = V.n(d);
      const a = (l1 * l1 + D * D - l2 * l2) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), kd = V.add(V.n([L.knee.x - L.hip.x, 0, L.knee.y - L.hip.y]), [0, sg * .06, 0]); let side = V.n(V.add(kd, u, -V.dot(kd, u))); if (side[0] < 0 && h < .05) side = side.map(x => -x);
      const kn = V.add(V.add(hip, u, a), side, h);
      put('but' + S, hip, rotF(fr(V.sub(kn, hip), side), F['but' + S]), J['hip' + q]); put('baldir' + S, kn, rotF(fr(V.sub(an, kn), h > .02 ? side : X), F['baldir' + S]), J['knee' + q]);
      put('ayak' + S, an, mm(RZ(sg * .06), RY(-L.fa)), J['ank' + q]); put('parmak' + S, f('ayak' + S, J['ball' + q]), mm(RZ(sg * .06), RY(-L.ta)), J['ball' + q]);
      put('omuz' + S, f('gogus', J['cla' + q]), mm(mm(RZ(ys * 1.15), RX(-sg * .1)), RY(ln * 1.15)), J['cla' + q]);
      const sh = f('omuz' + S, J['sho' + q]), u0 = V.n([A.elbow.x - A.shoulder.x, 0, A.elbow.y - A.shoulder.y]), ud = V.n(V.add(u0, [0, sg * .20, 0])), el = V.add(sh, ud, len('elb' + q, 'sho' + q)), w2 = V.n([A.wrist.x - A.elbow.x, 0, A.wrist.y - A.elbow.y]);
      const fd = V.n(V.add(w2, [0, -sg * .36 * (.35 + .65 * clamp((w2[0] + .2) / 1.2, 0, 1)) * (1 - 1.25 * clamp(-u0[0] / .45, 0, 1)), 0])), wr = V.add(el, fd, len('wri' + q, 'elb' + q)), Fo = rotF(fr(fd, V.sub(fd.map(x => x * V.dot(ud, fd)), ud)), F['okol' + S]);
      put('ukol' + S, sh, rotF(fr(ud, fd), F['ukol' + S]), J['sho' + q]); put('okol' + S, el, Fo, J['elb' + q]); put('el' + S, wr, Fo, J['wri' + q]);
    }
    return M;
  }
  function quat(m) {
    const t = m[0][0] + m[1][1] + m[2][2]; let q;
    if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m[2][1] - m[1][2]) / s, (m[0][2] - m[2][0]) / s, (m[1][0] - m[0][1]) / s, s / 4]; }
    else { const i = m[0][0] > m[1][1] && m[0][0] > m[2][2] ? 0 : m[1][1] > m[2][2] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = Math.sqrt(1 + m[i][i] - m[j][j] - m[k][k]) * 2; q = [0, 0, 0, (m[k][j] - m[j][k]) / s]; q[i] = s / 4; q[j] = (m[j][i] + m[i][j]) / s; q[k] = (m[k][i] + m[i][k]) / s; }
    return q;
  }
  const VS = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 m; layout(location=3) in vec4 bi; layout(location=4) in vec4 bw; layout(location=5) in vec2 a; layout(location=6) in vec3 c;
uniform mat4 VP; uniform vec4 Q[42]; uniform vec3 lo, sz; uniform vec4 k, kuy; uniform int c0; uniform float ay; uniform sampler2D dT, nT;
out vec3 wp, wn, rp, col; out float ao; flat out int mt;
vec3 ks(sampler2D t, int i, float e) { return texelFetch(t, ivec2(i & 1023, (i >> 10) + int(e) * int(k.w)), 0).xyz; }
void main() {
  vec3 r = lo + p * sz, N = n; rp = r; r += m * k.x; mt = int(a.x * 255. / 20. + .5);
  if (mt == 1 && kuy.x < 0.) { // at kuyruğu adımla sallanır
    vec3 v = r - vec3(kuy.x, 0., kuy.y); float t = clamp((.01 - v.x) * 50., 0., 1.) * clamp((.03 - v.z) * 33., 0., 1.) * clamp(length(v) * 4.5, 0., 1.2), s = sin(t * kuy.z), c = cos(t * kuy.z);
    v.yz = vec2(c * v.y - s * v.z, s * v.y + c * v.z); s = sin(t * kuy.w); c = cos(t * kuy.w); v.xz = vec2(c * v.x + s * v.z, c * v.z - s * v.x); r = v + vec3(kuy.x, 0., kuy.y); }
  if (gl_VertexID >= c0) { int i = gl_VertexID - c0; float e = floor(k.z), f = k.z - e, e2 = mod(e + 1., float(textureSize(dT, 0).y) / k.w); r += mix(ks(dT, i, e), ks(dT, i, e2), f) * k.y; N = mix(ks(nT, i, e), ks(nT, i, e2), f); }
  ivec4 b = ivec4(bi); vec4 q0 = Q[b.x * 2], q = q0 * bw.x, d = Q[b.x * 2 + 1] * bw.x;
  for (int j = 1; j < 4; j++) { vec4 s = Q[b[j] * 2]; float w = dot(s, q0) < 0. ? -bw[j] : bw[j]; q += s * w; d += Q[b[j] * 2 + 1] * w; }
  float L = length(q); q /= L; d /= L;
  wp = r + 2. * cross(q.xyz, cross(q.xyz, r) + q.w * r) + 2. * (q.w * d.xyz - d.w * q.xyz + cross(q.xyz, d.xyz));
  wn = N + 2. * cross(q.xyz, cross(q.xyz, N) + q.w * N); wp.z *= ay; wn.z *= ay;
  col = c; ao = a.y; gl_Position = VP * vec4(wp, 1.);
  if (mt > 5 && gl_Position.w > 2.) gl_Position.z += clamp((rp.z - .80) * 20., 0., 1.) * .095 / gl_Position.w; // şortun beli tişörtün 4,5 cm arkasında sayılır: etek hep üstte
}`;
  const GOLGE = `uniform highp sampler2DShadow sT; uniform mat4 LP;
float golge(vec3 w) { vec4 s = LP * vec4(w, 1.); vec3 q = s.xyz * .5 + .5; float o = 0.; for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) o += texture(sT, vec3(q.xy + vec2(i, j) * .0012, q.z - .0022)); return o / 9.; }`;
  const FS = `#version 300 es
precision highp float; ${GOLGE}
in vec3 wp, wn, rp, col; in float ao; flat in int mt; uniform vec3 eye, L, Lc, G, Yc, Rl, Rc, rk[5]; uniform float ay, ol[17]; uniform sampler2D lT; out vec4 o;
float h(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ns(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main() {
  vec3 N = normalize(wn), V = normalize(eye - wp), A = vec3(.5); if (dot(N, V) < 0. && mt > 4) N = -N;
  float sp = .25, gl = 22., wr = .0, y = abs(rp.y);
  if (mt == 0) { A = pow(col, vec3(2.2)) * vec3(1., .86, .78) * .95; wr = .28; sp = .35; gl = 26.; }
  else { A = pow(col, vec3(2.2));
    if (mt == 1) { // tel tel saç: erkekte tepeden, kadında lastikten yayılır, at kuyruğunda aşağı iner
      vec2 u = ol[15] < 0. ? vec2(rp.y, rp.z - ol[16]) : vec2(rp.y, rp.x - ol[15]); vec3 q = ol[15] < 0. && rp.x < ol[15] + .004 ? vec3(rp.xy * 170., rp.z * 9.) : vec3(normalize(u) * 26., ol[15] < 0. ? rp.x * 14. : rp.z * 14.);
      float t = ns(q) * .6 + ns(q * vec3(2.3, 2.3, 1.) + 7.) * .4; A *= mix(.62, 1.5, t); N = normalize(N + (t - .5) * .30 * vec3(0, 1, .3)); sp = .32; gl = 14.; }
    else if (mt == 2) { sp = 1.2; gl = 90.; }
    else if (mt == 3) { // örgü üst, yanda dalga, bağcık, kalın köpük taban
      float z = rp.z - ol[1], yc = y - ol[0], a = rp.x; vec3 ust = A; A *= .72 + .28 * step(.3, ns(rp * 330.));
      if (abs(z - .052 - .012 * sin((a + .05) * 24.)) < .0055 && a > -.05 && a < .12) A = rk[0];
      if (abs(yc) < .021 && a > .065 && a < .152) A = ust * (sin(a * 480.) > .2 ? .95 : .45);
      if (a - .35 * z < -.065) A = rk[0]; float tp = .030 + .012 * smoothstep(.05, -.04, a); A = mix(rk[1], A, smoothstep(tp - .0012, tp + .0012, z));
      if (abs(rp.z - .024) < .0024 && a < .02) A = rk[0]; if (rp.z < .0075) A = vec3(.05, .05, .055); }
    else if (mt == 4) { float d = ol[2] - rp.z; if (abs(d - .030) < .004 || abs(d - .046) < .004) A = rk[2]; wr = .15; }
    else if (mt == 5) { float tk = (y - ol[4]) * ol[6] + (rp.z - ol[5]) * ol[7]; // kol boyunca 0 omuz, 1 dirsek
      A *= 1. + .16 * (ns(rp * 26.) - .5); if (y > .215 && abs(tk - ol[8]) < .007 || abs(rp.z - ol[3] - .024) < .0014) A *= .62;
      if (dot(vec2(ol[12], ol[13]), rp.xz) > ol[14] && y < ol[9]) A = rk[3]; vec2 q = vec2((rp.y - .075) / .075, (ol[5] - .085 - rp.z) / .0375) + .5;
      if (rp.x > 0. && q == clamp(q, 0., 1.)) A = mix(A, rk[4], textureLod(lT, q, 0.).a); wr = .18; sp = .08; }
    else if (mt == 6) { if (abs(rp.z - ol[10] - .025) < .0014) A *= 2.; wr = .1; sp = .12; }
    else { wr = .08; sp = .16; } }
  if (!gl_FrontFacing && mt > 4) A *= .45;
  float nl = dot(N, L), s = golge(wp * vec3(1, 1, ay) + N * vec3(1, 1, ay) * .006), k = ao * ao * .5 + ao * .5;
  vec3 D = max(0., (nl + wr) / (1. + wr)) * s * Lc; if (mt == 0) D += vec3(.35, .09, .04) * Lc * s * max(0., .22 - abs(nl)) * 1.2;
  vec3 am = mix(Yc, G, N.z * .5 + .5) * k; float fr = pow(1. - max(0., dot(N, V)), 4.);
  vec3 c = A * (D + am) + sp * (pow(max(0., dot(N, normalize(L + V))), gl) * max(0., nl) * s * Lc * .35 + fr * am * .5) + Rc * pow(1. - max(0., dot(N, V)), 3.) * max(0., dot(N, Rl)) * k;
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
  float a = ay > 0. ? 1. : .30 * exp(wp.z * 2.4); o = vec4(c * a, a);
}`;
  const VG = `#version 300 es
layout(location=0) in vec2 g; uniform mat4 VP; out vec3 wp; void main() { wp = vec3(g * vec2(2.6, 1.5), 0.); gl_Position = VP * vec4(wp, 1.); }`;
  const FG = `#version 300 es
precision highp float; ${GOLGE}
in vec3 wp; uniform vec4 iz; uniform float dist, koyu; out vec4 o;
void main() {
  float f = smoothstep(1., .25, length(wp.xy * vec2(.42, .72))), x = wp.x + dist, w = fwidth(wp.y) * .7, u = fwidth(wp.x) * .7;
  float kn = max(smoothstep(.022 + w, .022, abs(wp.y + .62)), smoothstep(.022 + w, .022, abs(wp.y - .62))), t = abs(fract(x) - .5), ks = smoothstep(.16 + u, .16, t) * smoothstep(.014 + w, .014, abs(wp.y));
  float s = 1. - golge(wp), a = max(kn * .55, ks * .30) * f * iz.a, d = s * koyu * f;
  o = vec4(iz.rgb * a * (1. - d), a * (1. - d) + d);
}`;
  // matrisler sütun sıralı
  const mul4 = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const look4 = (e, t) => { const z = V.n(V.sub(e, t)), x = V.n(V.x(Z, z)), y = V.x(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]); };
  let MESH = null, GL = null; const GOVDE = {}; // kim → ayrıştırılmış gövde
  function parse(buf) {
    const hl = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), b = 4 + hl, o = h.o, at = (T, k, n) => new T(buf.slice(b + o[k], b + o[k] + n * T.BYTES_PER_ELEMENT));
    const p = at(Uint16Array, 'p', h.nv * 3), t = at(Uint16Array, 't', h.nt * 3), d = at(Int8Array, 'd', h.np * h.nc * 3), n = new Int8Array(h.nv * 4), W = 1024, R = Math.ceil(h.nc / W), dt = new Int8Array(W * R * h.np * 4), nt = new Int8Array(W * R * h.np * 4);
    const pos = new Float32Array(h.nv * 3); for (let i = 0; i < pos.length; i++) pos[i] = h.lo[i % 3] + p[i] / 65535 * h.sz[i % 3];
    const norm = (q, ilk) => { const N = new Float32Array(h.nv * 3); for (let i = 0; i < t.length; i += 3) { const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3; if (a < ilk) continue; const ux = q[b] - q[a], uy = q[b + 1] - q[a + 1], uz = q[b + 2] - q[a + 2], vx = q[c] - q[a], vy = q[c + 1] - q[a + 1], vz = q[c + 2] - q[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const j of [a, b, c]) { N[j] += x; N[j + 1] += y; N[j + 2] += z; } } return N; };
    const yaz = (N, i, A, j) => { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) A[j * 4 + k] = Math.round(N[i * 3 + k] / l * 127); };
    const N0 = norm(pos, 0); for (let i = 0; i < h.nv; i++) yaz(N0, i, n, i);
    // kumaşın her evresi: yer değiştirme ve ondan çıkan yüzey yönü
    for (let e = 0; e < h.np; e++) { const q = pos.slice(); for (let i = 0; i < h.nc; i++) for (let k = 0; k < 3; k++) { const v = d[(e * h.nc + i) * 3 + k]; q[(h.c0 + i) * 3 + k] += v / 127 * h.dr; dt[(e * R * W + i) * 4 + k] = v; } const N = norm(q, h.c0 * 3); for (let i = 0; i < h.nc; i++) yaz(N, h.c0 + i, nt, e * R * W + i); }
    return { h, p, t, n, W, R, dt, nt, m: at(Int8Array, 'm', h.nv * 3), bi: at(Uint8Array, 'bi', h.nv * 4), bw: at(Uint8Array, 'bw', h.nv * 4), a: at(Uint8Array, 'a', h.nv * 2), c: at(Uint8Array, 'c', h.nv * 3), J: h.J, F: restF(h.J) };
  }
  // kadin: Ayarlar'daki cinsiyet. İstenen gövde inene kadar eskisi koşar
  const load = kadin => { const k = kadin ? 'ka' : 'er'; load.son = k; return (GOVDE[k] ||= fetch('medya/kosucu-' + k + '.bin').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(parse).catch(e => { GOVDE[k] = null; console.warn('koşucu gövdesi', e); })).then(m => { if (m && load.son === k) MESH = m; }); };
  function gl3() {
    if (!MESH || GL === false) return null;
    if (GL && !GL.g.isContextLost()) return govde(GL);
    const cv = document.createElement('canvas'), g = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!g) { GL = false; return null; } // shortcut: WebGL2 yoksa figür çizilmez, etiketler kalır; böyle bir telefon çıkarsa hazır görüntü konur
    const prog = (v, f) => { const P = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); g.attachShader(P, x); } g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(P)); const u = {}, n = g.getProgramParameter(P, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = g.getActiveUniform(P, i).name; u[a.replace('[0]', '')] = g.getUniformLocation(P, a); } return { P, u }; };
    const vg = g.createVertexArray(); g.bindVertexArray(vg); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.bindVertexArray(null);
    const sT = tex(g, 1024, 1024); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE); const fb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, sT, 0); g.drawBuffers([g.NONE]); g.readBuffer(g.NONE); g.bindFramebuffer(g.FRAMEBUFFER, null);
    const yz = document.createElement('canvas'), x = yz.getContext('2d'); yz.width = 64; yz.height = 32; x.font = '800 25px Mona, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('K.A.U', 32, 17, 62); // göğüs baskısı
    const lT = g.createTexture(); g.bindTexture(g.TEXTURE_2D, lT); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, yz); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
    [sT, lT].forEach((t, i) => { g.activeTexture(g.TEXTURE2 + i); g.bindTexture(g.TEXTURE_2D, t); });
    return govde(GL = { cv, g, vg, fb, fig: prog(VS, FS), dep: prog(VS, '#version 300 es\nprecision highp float; void main() {}'), yer: prog(VG, FG) });
  }
  const tex = (g, w, h, d) => { const t = g.createTexture(), f = d ? g.NEAREST : g.LINEAR; g.bindTexture(g.TEXTURE_2D, t); if (d) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8_SNORM, w, h, 0, g.RGBA, g.BYTE, d); else g.texImage2D(g.TEXTURE_2D, 0, g.DEPTH_COMPONENT24, w, h, 0, g.DEPTH_COMPONENT, g.UNSIGNED_INT, null); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, f); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, f); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return t; };
  // Seçili gövdenin köşeleri ve kumaşı: gövde başına bir kez yüklenir, cinsiyet değişince yalnız bağlanır
  function govde(G) {
    const M = MESH, g = G.g; if (G.M === M) return G; g.activeTexture(g.TEXTURE0);
    if (!M.gl || M.gl.g !== g) {
      const va = g.createVertexArray(); g.bindVertexArray(va); const at = (i, d, n, ty, nm) => { g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, d, g.STATIC_DRAW); g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, ty, nm, 0, 0); };
      const uc = (d, T) => { const o = new T(d.length / 3 * 4); for (let i = 0, j = 0; i < d.length; i += 3, j += 4) { o[j] = d[i]; o[j + 1] = d[i + 1]; o[j + 2] = d[i + 2]; } return o; }; // 4 bayta hizala
      at(0, uc(M.p, Uint16Array), 4, g.UNSIGNED_SHORT, true); at(1, M.n, 4, g.BYTE, true); at(2, uc(M.m, Int8Array), 4, g.BYTE, true); at(3, M.bi, 4, g.UNSIGNED_BYTE, false); at(4, M.bw, 4, g.UNSIGNED_BYTE, true); at(5, M.a, 2, g.UNSIGNED_BYTE, true); at(6, uc(M.c, Uint8Array), 4, g.UNSIGNED_BYTE, true);
      g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, M.t, g.STATIC_DRAW); g.bindVertexArray(null);
      M.gl = { g, va, T: [M.dt, M.nt].map(d => tex(g, M.W, M.R * M.h.np, d)) };
    }
    M.gl.T.forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); });
    G.va = M.gl.va; G.M = M; return G;
  }
  const KAM = { yaw: -.42, d: 7, z: 1.25, bak: [.06, 0, .90], boy: 2.12 }; // önden üç çeyrek bakış: göğüs ve yüz görünür
  // w×h (gerçek piksel) boyunda figürü çizer; döner: dünya noktasını [0–1, 0–1] ekrana çeviren işlev
  function figure(w, h, M, ph, look, C) {
    const G = gl3(), e = [KAM.bak[0] + Math.sin(KAM.yaw) * -KAM.d, -Math.cos(KAM.yaw) * KAM.d, KAM.z], n = 1, f = 14, k = KAM.d / (KAM.boy / 2), VP = mul4(new Float32Array([k * h / w, 0, 0, 0, 0, k, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]), look4(e, KAM.bak));
    const pr = p => { const q = [0, 1, 3].map(r => VP[r] * p[0] + VP[4 + r] * p[1] + VP[8 + r] * p[2] + VP[12 + r]); return [q[0] / q[2] * .5 + .5, .5 - q[1] / q[2] * .5]; };
    if (!G) return { pr };
    const { g, cv } = G; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const Q = new Float32Array(168); MESH.h.B.forEach((b, i) => { const q = quat(M[b].R), t = M[b].t; Q.set(q, i * 8); Q.set([.5 * (t[0] * q[3] + t[1] * q[2] - t[2] * q[1]), .5 * (t[1] * q[3] + t[2] * q[0] - t[0] * q[2]), .5 * (t[2] * q[3] + t[0] * q[1] - t[1] * q[0]), -.5 * (t[0] * q[0] + t[1] * q[1] + t[2] * q[2])], i * 8 + 4); });
    const H = MESH.h, L = V.n(C.gece ? [.55, -.62, 1.05] : [.35, -.75, .95]), lt = [0, 0, .85], s = 1 / 1.25, LP = mul4(new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, -1 / 3, 0, 0, 0, -4 / 3, 1]), look4(V.add(lt, L, 4), lt));
    const ort = (P, vp, ay) => { g.useProgram(P.P); const u = P.u; g.uniformMatrix4fv(u.VP, false, vp); g.uniform4fv(u.Q, Q); g.uniform3fv(u.lo, H.lo); g.uniform3fv(u.sz, H.sz); g.uniform4f(u.k, ((look.mus ?? .5) - H.mm) * H.mr, H.dr, ((ph % 1) + 1) % 1 * H.np, MESH.R); g.uniform4f(u.kuy, H.ol[15], H.ol[16], .30 * Math.sin(TAU * ph - 1.1), .16 + .20 * Math.cos(2 * TAU * ph - 1.9)); g.uniform1i(u.c0, H.c0); g.uniform1f(u.ay, ay); g.uniform1i(u.dT, 0); g.uniform1i(u.nT, 1); }, ciz = () => { g.bindVertexArray(G.va); g.drawElements(g.TRIANGLES, H.nt * 3, g.UNSIGNED_SHORT, 0); };
    g.enable(g.DEPTH_TEST); g.disable(g.BLEND); g.depthMask(true);
    g.bindFramebuffer(g.FRAMEBUFFER, G.fb); g.viewport(0, 0, 1024, 1024); g.clear(g.DEPTH_BUFFER_BIT); ort(G.dep, LP, 1); ciz();
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    const boya = ay => { ort(G.fig, VP, ay); const u = G.fig.u; g.uniform1i(u.sT, 2); g.uniform1i(u.lT, 3); g.uniform3fv(u.rk, H.r.flat()); g.uniform1fv(u.ol, H.ol); g.uniformMatrix4fv(u.LP, false, LP); g.uniform3fv(u.eye, e); g.uniform3fv(u.L, [L[0], L[1], L[2] * ay]);
      g.uniform3fv(u.Lc, C.gece ? [2.05, 1.42, .88] : [1.75, 1.6, 1.38]); g.uniform3fv(u.G, C.gece ? [.20, .27, .40] : [.50, .58, .70]); g.uniform3fv(u.Yc, C.gece ? [.17, .13, .10] : [.34, .31, .28]); g.uniform3fv(u.Rl, V.n([-.8, .5, .35])); g.uniform3fv(u.Rc, C.gece ? [.45, .75, 1.1] : [.25, .28, .3]); ciz(); };
    if (C.gece) boya(-1); // ıslak yerdeki yansıma
    g.clear(g.DEPTH_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.useProgram(G.yer.P); const u = G.yer.u; g.uniformMatrix4fv(u.VP, false, VP); g.uniformMatrix4fv(u.LP, false, LP); g.uniform1i(u.sT, 2); g.uniform1f(u.dist, (look.dist || 0) % 100); g.uniform1f(u.koyu, C.gece ? .62 : .34); g.uniform4f(u.iz, ...[1, 3, 5].map(i => parseInt(C.ink.slice(i, i + 2), 16) / 255 || 0), C.gece ? .8 : .62); g.depthMask(false); g.bindVertexArray(G.vg); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.depthMask(true); g.disable(g.BLEND);
    boya(1); g.bindVertexArray(null); return { pr, cv };
  }

  // Tek kare. tSec: geçen süre (ağır çekimde yavaşlar); yer çizgileri koşu hızıyla akar.
  function draw(ctx, W, Hc, ph, look, C, labels, tSec) {
    const M = met(look), P = evalPose(ph, M), k = ctx.getTransform().a || 1, fw = W * .70;
    ctx.clearRect(0, 0, W, Hc); if (!MESH) return;
    const B = bones(P, MESH.J, MESH.F), at = (b, p) => V.add(mv(B[b].R, p), B[b].t), J = MESH.J, F = figure(Math.max(2, Math.round(fw * k)), Math.max(2, Math.round(Hc * k)), B, ph, { ...look, dist: look.dist ?? (tSec || 0) * M.v }, C), S = p => { const q = F.pr(p); return [q[0] * fw, q[1] * Hc]; };
    if (F.cv) { ctx.globalAlpha = 1 - .5 * (look.fade || 0); ctx.drawImage(F.cv, 0, 0, fw, Hc); ctx.globalAlpha = 1; }
    // kalp (röntgen gibi en üstte, nabız rengi): göğüste, nabız hızıyla atar; nabız kayması büyükse atım düzensizleşir
    const H = Hc * .8, hb = S(at('gogus', V.add(J.gog, [.115, .025, .10]))), bpm = look.bpm || 150, beatPh = (look.beat ?? (tSec || 0) * bpm / 60) % 1, jit = (look.drift || 0) > .05 ? .18 * Math.sin((tSec || 0) * 7.3) : 0;
    const pulse = 1 + .28 * Math.exp(-(((beatPh + jit) % 1 + 1) % 1) * 9), hs = H * .02 * pulse; // jit eksiyken mod eksi çıkıp kalp şişiyordu
    if (C.gece) { const r = H * .085 * pulse, g = ctx.createRadialGradient(...hb, 0, ...hb, r); g.addColorStop(0, alp(C.hr, .75)); g.addColorStop(.4, alp(C.hr, .28)); g.addColorStop(1, alp(C.hr, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(...hb, r, 0, TAU); ctx.fill(); }
    ctx.fillStyle = C.hr; ctx.beginPath(); ctx.moveTo(hb[0], hb[1] + hs * .9);
    ctx.bezierCurveTo(hb[0] - hs * 1.6, hb[1] - hs * .2, hb[0] - hs * .7, hb[1] - hs * 1.3, hb[0], hb[1] - hs * .5);
    ctx.bezierCurveTo(hb[0] + hs * .7, hb[1] - hs * 1.3, hb[0] + hs * 1.6, hb[1] - hs * .2, hb[0], hb[1] + hs * .9); ctx.fill();
    // etiketler: işaret çizgileri figürle birlikte hareket eder
    if (labels && labels.length) {
      const anc = { head: S(at('bas', V.add(J.bas, [.09, -.02, .12]))), heart: hb, thigh: S(at('but.R', V.add(J.hipR, V.sub(J.kneeR, J.hipR), .72))), shoe: S(at('parmak.R', V.add(J.ballR, [.05, 0, 0]))) }, lx = W * .69, n = labels.length;
      labels.forEach((l, i) => {
        const p = anc[l.a]; if (!p) return; const ly = Hc * (.13 + .72 * i / Math.max(1, n - 1));
        const g = ctx.createLinearGradient(p[0], 0, lx, 0); g.addColorStop(0, alp(C.ink, .7)); g.addColorStop(1, alp(C.ink, .22)); ctx.strokeStyle = g; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(lx - 14, ly); ctx.lineTo(lx - 5, ly); ctx.stroke();
        if (l.a !== 'heart') { ctx.fillStyle = C.gece ? C.cek : C.ink; ctx.beginPath(); ctx.arc(...p, 2, 0, TAU); ctx.fill(); }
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
    if (cur && !cur.stop && cur.cv === cv && cv.isConnected) { cur.to = target(look); cur.labels = labels; cur.recolor(); load(look.kadin).then(cur.kick); return cur; }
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
    Promise.all([load(me.to.kadin), document.fonts && document.fonts.ready]).then(() => { size(); C = colors(); requestAnimationFrame(frame); });
    cur = me; return me;
  }
  root.RUNNER = { mount, draw, pose, metrics, colors, load, parse: b => { load.son = null; MESH = parse(b); }, bones: (ph, look) => bones(pose(ph, look), MESH.J, MESH.F) };
})(this);

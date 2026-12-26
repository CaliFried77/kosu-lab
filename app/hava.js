// Sahnenin havası: yağmur, kar, sis, şimşek. Damlalar sahnenin kendi kamerasıyla üç boyutta düşer, koşucuyla aynı hızda geride kalır.
// Hava saatlik tahminden gelir (app.js); burada veri hesaplanmaz, yalnız çizilir.
(function (root) {
  const TAU = Math.PI * 2;
  // WMO hava kodu → çizim ölçüleri. bulut 0–1, yag ve kar 0–1 (şiddet), sis 0–1
  const YAG = { 51: .25, 53: .4, 55: .55, 56: .3, 57: .5, 61: .5, 63: .75, 65: 1, 66: .5, 67: .9, 80: .6, 81: .8, 82: 1, 95: .9, 96: 1, 99: 1 }, KAR = { 71: .4, 73: .7, 75: 1, 77: .35, 85: .6, 86: 1 };
  function kos(code) {
    if (!Number.isFinite(code)) return { yag: 0, kar: 0, sis: 0, bulut: 0, simsek: false };
    return { yag: YAG[code] || 0, kar: KAR[code] || 0, sis: code === 45 || code === 48 ? 1 : 0, bulut: code >= 3 ? 1 : code === 2 ? .5 : 0, simsek: code >= 95 };
  }
  // sahne fotoğraflarının kameraları (Blender'daki değerler); en: en/boy oranı; on: öndekilerin baş hizası (%), sis bunun üstünde yoğunlaşır
  // kisi: sahnedeki insanlar [x, y, boy (m), antrenörün önünden koşarak geçiyor mu]; yağmur bedenlerinin üstüne çizilmez
  const KAM = {
    kos: { yaw: -57, x: 4.19, y: -2.47, z: 1.9, fov: 71, sh: 0, en: 780 / 1720, lamba: 3.2, v: 2.77, on: 55, kisi: [[-.23, .92, 1.8], [.12, -.4, 1.68]] },
    an: { yaw: -40, x: 4.97, y: -5.3, z: 1.6, fov: 37, sh: .01, en: 780 / 1240, lamba: 13.28, v: 0, on: 48, kisi: [[-.08, 1.22, 1.78], [.4, .05, 1.8, 1], [-.45, -1.05, 1.68, 1]] } // duran kamera
  };
  const BEDEN = [[.925, .09, .085], [.7, .19, .19], [.5, .14, .13], [.24, .18, .27]], GECIS = 414 * 3 / 178; // baş, gövde, kalça, bacaklar: [yükseklik, yarı en, yarı boy] (boyun katı); koşucuların antrenörün önünden geçtiği saniye
  const KENAR = 1.55; // yolun bordürü (sahnede y, m): damla yalnız yolun üstüne düşer; çitin arkasına düşen, öndeki insanın gövdesinde bitiyor gibi görünüyordu
  const HIZ = 2.77, ARA = 8 * HIZ * 120 / 178; // sahnedeki koşu hızı (m/sn, koşucular −x yönüne gider) ve lambaların arası (m)
  // cv: sahnenin üstündeki tuval; al(): {hava, gece, kam, t (videonun saniyesi, duruyorsa null), acik (ekranda mı), ruzgar (km/sa)}
  function bag(cv, al, reduce) {
    const c = cv.getContext('2d'), D = [], halka = [], sicra = [], rnd = (a, b) => a + Math.random() * (b - a);
    const tane = document.createElement('canvas'); tane.width = tane.height = 32; { const x = tane.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }
    let W = 0, H = 0, run = false, son = 0, anahtar = '', sisler = null, parla = 0, sonraki = 0, tOnce = 0, agir = 0;
    const kur = (o, K) => { // damlaları yeniden dağıt
      const n = o.hava.kar ? 240 + 460 * o.hava.kar : o.hava.yag ? 110 + 430 * o.hava.yag : 0; D.length = 0; halka.length = sicra.length = 0;
      for (let i = 0; i < n; i++) D.push(yer({ s: rnd(0, TAU), r: rnd(.7, 1.3) }, K));
    }, sag = (f, K) => Math.min(f * K.T * K.en * 1.2, (KENAR - K.y - f * K.c) / -K.s), // f uzaklığında görüntünün ya da yolun sağ sınırı
    yer = (p, K) => { let U; do { p.f = 1.6 + 15 * Math.pow(Math.random(), .7); U = p.f * K.T * K.en * 1.2; p.u = rnd(-U, U); } while (p.u > sag(p.f, K)); p.z = rnd(0, tepe(p.f, K)); return p; },
    tepe = (f, K) => 1 + f * K.T * (1 + 2 * K.sh) + .3;
    const kamera = ad => { const k = KAM[ad], a = k.yaw * Math.PI / 180; return { ...k, T: Math.tan(k.fov * Math.PI / 360), c: Math.cos(a), s: Math.sin(a) }; };
    const X = (u, f, K) => (.5 + u / (f * 2 * K.T * K.en)) * W, Y = (z, f, K) => (.5 + K.sh - (z - K.z) / (f * 2 * K.T)) * H;
    function bedenler(o, K) { // insanların ekranda kapladığı yer
      const q = new Path2D();
      for (const [x, y, boy, gecen] of K.kisi) {
        const dx = x + (gecen ? HIZ * ((o.t || 0) - GECIS) : 0) - K.x, dy = y - K.y, u = dx * K.c - dy * K.s, f = dx * K.s + dy * K.c, b = boy / (f * 2 * K.T) * H; if (f < 1) continue;
        for (const [z, rx, ry] of BEDEN) { const X0 = X(u, f, K), Y0 = Y(z * boy, f, K); q.moveTo(X0 + rx * b, Y0); q.ellipse(X0, Y0, rx * b, ry * b, 0, 0, TAU); }
      }
      return q;
    }
    function pus(o) { // hava pusu: uzak kıyıyı örten sabit geçiş
      const h = o.hava, a = h.sis ? .5 : h.kar ? .42 : h.yag ? (o.gece ? .16 + .26 * h.yag : .08 + .16 * h.yag) : 0, r = o.gece ? (h.sis ? '46,56,66' : '24,34,44') : h.sis ? '214,220,223' : '170,180,187', g = x => 'rgba(' + r + ',' + (a * x).toFixed(3) + ')', K = KAM[o.kam], y = (.5 + K.sh) * 100;
      const D = h.sis ? [[K.on - 40, .3], [K.on - 16, .75], [K.on - 8, 1], [K.on, .24], [K.on + 24, .1]] : [[y - 48, 0], [y - 14, .5], [y, 1], [y + 9, .25], [y + 24, 0]]; // sis öndekilerin başından yukarıda kalır
      return a ? 'linear-gradient(180deg,' + D.map(([k, x]) => g(x) + ' ' + k + '%').join() + ')' : 'none';
    }
    function sisKur(gece) { // yavaş kayan sis kümeleri; saydamlık elle yazılır: tuval geçişinin nokta deseni büyütülünce ızgara gibi görünüyordu
      const w = 256, h = 64;
      return [0, 1].map(() => { const s = document.createElement('canvas'); s.width = w; s.height = h; const x = s.getContext('2d'), m = x.createImageData(w, h), B = Array.from({ length: 12 }, () => [rnd(0, w), rnd(20, 44), 2 / rnd(14, 32) ** 2]);
        for (let i = 0; i < w * h; i++) { const X = i % w, Y = i / w | 0; let t = 0; for (const [bx, by, k] of B) { let d = Math.abs(X - bx); d = Math.min(d, w - d); t += Math.exp(-(d * d + (Y - by) ** 2) * k); } m.data.set(gece ? [120, 138, 152] : [250, 252, 253], i * 4); m.data[i * 4 + 3] = 255 * (gece ? .18 : .34) * (1 - Math.exp(-.45 * t)) * Math.sin(Math.PI * Y / (h - 1)) ** 2; } // üst ve alt kenarda sıfırlanır, kesik çizgi kalmaz
        x.putImageData(m, 0, 0); return s; });
    }
    function kare(now) {
      if (!run) return; const o = al(), h = o.hava; if (!o.acik) { run = false; return; }
      const dt = Math.max(0, Math.min(.05, (now - son) / 1000)), K = kamera(o.kam); son = now; c.clearRect(0, 0, W, H); // sekme açılırken telefon meşgulse ilk karenin saati son'dan eski gelir; eksi süre çizimi hatayla durduruyordu
      agir = Math.max(0, agir + (dt > .026 ? 1 : -1)); if (agir > 40) { agir = 0; if (D.length > 200) D.length >>= 1; } // telefon yetişemiyorsa damla yarıya iner, 100'ün altına inmez
      const v = o.t == null ? 0 : K.v, w = Math.min(4.2, (o.ruzgar || 0) / 3.6 * .4), vz = h.kar ? -1.15 : -7.2, vx = v + w * (h.kar ? .5 : 1), du = vx * K.c, df = vx * K.s, gu = v * K.c * dt, gf = v * K.s * dt;
      if (h.sis && sisler) for (const [j, s] of sisler.entries()) { const hh = H * (.34 - .08 * j), ww = W * (2.6 - .7 * j), x = ((now / 1000 * (9 + 8 * j) + (o.t || 0) * 26) % ww + ww) % ww; for (let q = -x; q < W; q += ww) c.drawImage(s, q, H * K.on / 100 - hh, ww, hh); }
      // lamba ışığı: yanından geçen damla parlar
      const dist = (o.t || 0) * K.v, L = o.gece ? [0, 1, 2].map(i => { const lx = K.lamba - i * ARA + dist % ARA - K.x, ly = -.35 - K.y; return [lx * K.c - ly * K.s, lx * K.s + ly * K.c]; }) : [], isik = p => { let s = 0; for (const [u, f] of L) s += 1 / ((p.u - u) ** 2 + (p.f - f) ** 2 + (p.z - 6.7) ** 2 * .16 + .5); return Math.min(1, s); };
      const kova = new Map(), ekle = (k, p) => { let q = kova.get(k); if (!q) kova.set(k, q = new Path2D()); p(q); };
      for (const p of D) {
        p.s += dt * 1.7; const su = h.kar ? Math.sin(p.s) * .35 : 0; p.u += (du + su) * dt; p.f += df * dt; p.z += vz * p.r * dt;
        if (p.z < 0) { if (h.yag && p.f > 2.2 && p.f < 13 && halka.length < 80) halka.push({ u: p.u, f: p.f, a: 0 }); p.z += tepe(p.f, K); p.u = rnd(-p.f * K.T * K.en * 1.2, sag(p.f, K)); }
        if (p.f < 1.5 || Math.abs(p.u) > p.f * K.T * K.en * 1.2) yer(p, K);
        const x = X(p.u, p.f, K), y = Y(p.z, p.f, K), e = Math.round(isik(p) * 3), d = p.f < 3.2 ? 0 : p.f < 7 ? 1 : 2;
        if (h.kar) { const r = Math.max(1.1, .017 * p.r / (p.f * 2 * K.T) * H); c.globalAlpha = Math.min(1, ([.42, .85, .8][d] + .3 * e) * (o.gece ? .8 : 1)); c.drawImage(tane, x - r, y - r, 2 * r, 2 * r); }
        else { const s = .021, f2 = p.f - df * s, x2 = X(p.u - du * s, f2, K), y2 = Y(p.z - vz * p.r * s, f2, K); ekle(d * 4 + e, q => { q.moveTo(x, y); q.lineTo(x2, y2); }); }
      }
      c.globalAlpha = 1; const px = H / 860;
      for (const [k, q] of kova) {
        const d = k >> 2, e = (k & 3) / 3, renk = o.gece ? [Math.round(150 + 88 * e), Math.round(172 + 72 * e), Math.round(194 + 61 * e)] : [236, 243, 247];
        c.strokeStyle = 'rgba(' + renk + ',' + (o.gece ? [.10, .18, .15][d] + .55 * e : [.20, .34, .26][d]) + ')'; c.lineWidth = [1.7, 1.15, .8][d] * px; c.lineCap = 'round'; c.stroke(q);
      }
      if (h.yag) {
        // koşucunun bastığı yerden sıçrayan su
        if (o.kam === 'kos' && o.t != null) for (const [y, on] of [[.95, 0], [-.4, .65]]) { const a = Math.floor(o.t * HIZ / ARA * 16 + on), b = Math.floor(tOnce * HIZ / ARA * 16 + on); if (a !== b) for (let i = 0; i < 9; i++) { const dx = -.35 - K.x + rnd(-.12, .12), dy = y - K.y; sicra.push({ u: dx * K.c - dy * K.s, f: dx * K.s + dy * K.c, z: .02, vu: rnd(-1.5, .5), vz: rnd(.7, 1.9) }); } }
        const yas = [new Path2D(), new Path2D(), new Path2D()]; // halka büyüdükçe söner
        for (let i = halka.length; i--;) { const r = halka[i]; r.a += dt / .38; r.u += gu; r.f += gf; if (r.a >= 1 || r.f < 1.8) { halka.splice(i, 1); continue; } const rr = (.008 + .055 * r.a) / (r.f * 2 * K.T) * H, x = X(r.u, r.f, K), y = Y(0, r.f, K), q = yas[Math.floor(r.a * 3)]; q.moveTo(x + rr, y); q.ellipse(x, y, rr, rr * Math.min(.6, 1.15 * K.z / r.f), 0, 0, TAU); if (r.a < .33) { q.moveTo(x - rr * .3, y - rr * .5); q.lineTo(x - rr * .5, y - rr * 1.1); q.moveTo(x + rr * .3, y - rr * .5); q.lineTo(x + rr * .6, y - rr * 1.2); } }
        yas.forEach((q, i) => { c.strokeStyle = (o.gece ? 'rgba(206,218,232,' : 'rgba(255,255,255,') + (o.gece ? [.55, .30, .12] : [.8, .5, .22])[i] + ')'; c.lineWidth = .8 * px; c.stroke(q); });
      }
      if (h.yag || h.kar) { c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.fill(bedenler(o, K)); c.globalCompositeOperation = 'source-over'; } // sıçrayan su bundan sonra çizilir, ayakta görünür
      if (h.yag) {
        c.fillStyle = o.gece ? 'rgba(214,226,240,.7)' : 'rgba(255,255,255,.85)'; c.beginPath();
        for (let i = sicra.length; i--;) { const r = sicra[i]; r.vz -= 9.8 * dt; r.z += r.vz * dt; r.u += r.vu * dt + gu; r.f += gf; if (r.z < 0) { sicra.splice(i, 1); continue; } const x = X(r.u, r.f, K), y = Y(r.z, r.f, K); c.moveTo(x + px, y); c.arc(x, y, px, 0, TAU); }
        c.fill();
      }
      // uzak şimşek: seyrek ve yumuşak
      if (h.simsek) { if (!sonraki) sonraki = now + rnd(5000, 12000); if (now > sonraki) { parla = 1; sonraki = now + rnd(11000, 24000); } if (parla > 0) { const g = c.createLinearGradient(0, 0, 0, H * .7); g.addColorStop(0, 'rgba(190,208,240,' + (.30 * parla) + ')'); g.addColorStop(1, 'rgba(190,208,240,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H * .7); parla -= dt * 2.2; } }
      tOnce = o.t || 0; requestAnimationFrame(kare);
    }
    // hava, tema ya da görünürlük değişince çağrılır
    function yenile() {
      const o = al(), h = o.hava, k = [h.yag, h.kar, h.sis, h.simsek, o.gece, o.kam].join(); cv.hidden = !(h.yag || h.kar || h.sis); if (cv.hidden) { run = false; anahtar = k; return; }
      const w = cv.clientWidth, dpr = Math.min(1.5, root.devicePixelRatio || 1), nw = Math.round(w * dpr), nh = Math.round(nw / KAM[o.kam].en); if (!w) return;
      if (nw !== W || nh !== H) { W = cv.width = nw; H = cv.height = nh; }
      const bas = o.acik && !run; if (k !== anahtar || bas) { kur(o, kamera(o.kam)); agir = 0; } // sahneye her dönüşte damlalar tam sayıyla başlar
      if (k !== anahtar) { anahtar = k; cv.style.background = pus(o); sisler = h.sis ? sisKur(o.gece) : null; sonraki = 0; }
      if (reduce) return; // hareket azaltılmışsa yalnız pus
      if (bas) { run = true; son = performance.now(); requestAnimationFrame(kare); }
    }
    return { yenile, get calisiyor() { return run; } };
  }
  root.HAVA = { kos, bag };
})(this);

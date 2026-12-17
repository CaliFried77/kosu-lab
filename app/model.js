// Koşu bilimi: saf fonksiyonlar (tarayıcıda window.RM, Node'da module.exports). Veri kaynağından bağımsızdır.
(function (root) {
  const DIST = { Fastest400: 400, FastestHalfMile: 804.67, Fastest1k: 1000, Fastest1500: 1500, FastestMile: 1609.34, Fastest2k: 2000, Fastest3k: 3000, Fastest2Mile: 3218.69, Fastest5k: 5000, Fastest5Mile: 8046.72, Fastest10k: 10000, Fastest15k: 15000, Fastest10Mile: 16093.4, Fastest20k: 20000, FastestHalfMarathon: 21097.5, Fastest30k: 30000, FastestMarathon: 42195 };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  // ---- Daniels & Gilbert (1979) ----
  const vo2 = v => -4.60 + 0.182258 * v + 0.000104 * v * v; // v: m/dk → ml/kg/dk
  const pct = t => 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t); // t: dk → %VO2max
  const vdot = (d, s) => { const t = s / 60; return vo2(d / t) / pct(t); };
  const vAtVO2 = x => { const a = 0.000104, b = 0.182258, c = -4.60 - x; return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a) / 60; }; // m/s
  function danielsTime(V, d) { let lo = 60, hi = 60 * 900; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; vdot(d, m) > V ? lo = m : hi = m; } return (lo + hi) / 2; }

  // ---- regresyon ----
  function linreg(xs, ys) {
    const n = xs.length; if (n < 2) return null;
    const mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; }
    if (!sxx) return null;
    const b = sxy / sxx; return { a: my - b * mx, b, r2: syy ? (sxy * sxy) / (sxx * syy) : 0, n };
  }
  function linreg2(x1, x2, y) {
    const n = y.length; if (n < 8) return null;
    const m = f => f.reduce((a, b) => a + b) / n, m1 = m(x1), m2 = m(x2), my = m(y);
    let s11 = 0, s22 = 0, s12 = 0, s1y = 0, s2y = 0, syy = 0;
    for (let i = 0; i < n; i++) { const a = x1[i] - m1, b = x2[i] - m2, c = y[i] - my; s11 += a * a; s22 += b * b; s12 += a * b; s1y += a * c; s2y += b * c; syy += c * c; }
    const D = s11 * s22 - s12 * s12; if (!D) return null;
    const b = (s1y * s22 - s2y * s12) / D, c = (s2y * s11 - s1y * s12) / D;
    let sse = 0; for (let i = 0; i < n; i++) sse += (y[i] - (my + b * (x1[i] - m1) + c * (x2[i] - m2))) ** 2;
    return { a: my - b * m1 - c * m2, b, c, r2: syy ? 1 - sse / syy : 0, n };
  }
  // Birini-dışarıda-bırak çapraz doğrulama: ortalama mutlak hata
  function looMAE(xs, ys) {
    if (xs.length < 6) return null; let e = 0;
    for (let i = 0; i < xs.length; i++) { const r = linreg(xs.filter((_, j) => j !== i), ys.filter((_, j) => j !== i)); if (!r) return null; e += Math.abs(r.a + r.b * xs[i] - ys[i]); }
    return e / xs.length;
  }

  // ---- eşik ----
  // Kritik hız (Monod & Scherrer 1965; Jones ve ark. 2019): D = CS·t + D′, 2–30 dk eforlar
  function criticalSpeed(efforts) {
    const p = efforts.filter(e => e.s >= 120 && e.s <= 1800);
    if (p.length < 3) return null;
    const r = linreg(p.map(e => e.s), p.map(e => e.d));
    return r && r.b > 0 ? { cs: r.b, dprime: r.a, r2: r.r2, n: r.n } : null;
  }
  // Maksimal laktat dengesi (MLSS) kritik hızın biraz altındadır (~%93–97); %95 kullanılır
  const MLSS_FRAC = 0.95;
  // Friel saha testi mantığı: 30 dk+ sert eforda 10.–30. dakikaların ortalama nabzı ≈ LTHR
  function frielWindow(time, hr) {
    if (!time || !hr || time.length !== hr.length || time[time.length - 1] < 1800) return null;
    const w = hr.filter((h, i) => time[i] >= 600 && time[i] < 1800 && h > 60);
    return w.length >= 10 ? w.reduce((a, b) => a + b) / w.length : null;
  }

  // ---- bölgeler ----
  const FRIEL = [['Z1 Toparlanma', 0, 0.85], ['Z2 Aerobik', 0.85, 0.90], ['Z3 Tempo', 0.90, 0.95], ['Z4 Eşik altı', 0.95, 1.0], ['Z5a Eşik üstü', 1.0, 1.03], ['Z5b Aerobik kapasite', 1.03, 1.07], ['Z5c Anaerobik', 1.07, 1.25]];
  const hrZones = lthr => FRIEL.map(([n, lo, hi]) => ({ name: n, lo: Math.round(lthr * lo), hi: Math.round(lthr * hi) - 1 }));
  const DANIELS = [['Kolay (E)', 0.59, 0.74], ['Maraton (M)', 0.75, 0.84], ['Eşik (T)', 0.83, 0.88], ['İnterval (I)', 0.95, 1.0], ['Tekrar (R)', 1.05, 1.10]];
  const paceZones = V => DANIELS.map(([n, lo, hi]) => ({ name: n, slow: vAtVO2(V * lo), fast: vAtVO2(V * hi) }));

  // ---- antrenman yükü ----
  // Banister TRIMP: dakika × HRr × a·e^(b·HRr)
  function trimp(min, hr, rest, max, male = true) {
    const r = clamp((hr - rest) / (max - rest), 0, 1.1);
    return min * r * (male ? 0.64 * Math.exp(1.92 * r) : 0.86 * Math.exp(1.67 * r));
  }
  // Fitness (CTL, 42 gün) / yorgunluk (ATL, 7 gün) / form (TSB) — Banister impuls-yanıt, Coggan sabitleri
  function loadSeries(daily) { // daily: [{t, load}] gün gün, boşluksuz
    let ctl = 0, atl = 0; const k1 = 1 - Math.exp(-1 / 42), k2 = 1 - Math.exp(-1 / 7);
    return daily.map(d => { const tsb = ctl - atl; ctl += (d.load - ctl) * k1; atl += (d.load - atl) * k2; return { t: d.t, ctl, atl, tsb }; });
  }

  // ---- yarış tahmini ----
  // Kişisel dayanıklılık eğimi: yarış benzeri eforlarda VDOT ~ ln(mesafe). Sıfır = Daniels'ın varsaydığı ideal.
  function enduranceSlope(pts) { // pts: [{d, v}]
    const ds = pts.map(p => p.d); if (pts.length < 2 || Math.max(...ds) / Math.min(...ds) < 1.8) return null;
    const r = linreg(pts.map(p => Math.log(p.d / 5000)), pts.map(p => p.v));
    return r ? clamp(r.b, -4, 0) : null;
  }
  const predictTime = (V, dV, slope, d) => danielsTime(V + (slope || 0) * Math.log(d / dV), d);

  // ---- 0–99 stat ölçekleri (ham değer her zaman yanında gösterilir) ----
  const lin = (x, x0, x1) => x == null || !isFinite(x) ? null : Math.round(clamp((x - x0) / (x1 - x0), 0, 1) * 99);
  const SCALE = {
    aero: [20, 70],      // VDOT
    thr: [0.70, 0.95],   // MLSS hızı / vVO2max
    endLong: [5, 25],    // son 8 haftanın en uzun koşusu, km
    endSlope: [-4, 0],   // VDOT kaybı / ln(mesafe)
    speed: [2.083, 5.208], // 5K hızı, m/s (40:00 → 16:00)
    econ: [1.8, 4.2],    // 0,85·LTHR nabzında hız, m/s
    fit: [0, 55]         // CTL (günlük yük, eşikte 1 saat = 100; ham TRIMP'te 110'du)
  };

  // ---- rüzgâr ----
  const wind2m = (u10, z0 = 0.1) => u10 * Math.log(2 / z0) / Math.log(10 / z0);
  const rho = T => 101325 / (287.05 * (T + 273.15));
  const CR = 3.8, CDA = 0.24, ETA = 0.25;
  function cost(v, head, mass, T) { const rel = v + head, F = 0.5 * rho(T) * CDA * rel * Math.abs(rel); return CR + F / (mass * ETA); }
  function speedUnderWind(v, head, mass, T) { const P = v * cost(v, 0, mass, T); let lo = 0.3, hi = v * 2; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; m * cost(m, head, mass, T) > P ? hi = m : lo = m; } return (lo + hi) / 2; }
  function effortEquivalent(v, head, mass, T) { const P = v * cost(v, head, mass, T); let lo = 0.3, hi = v * 3; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; m * cost(m, 0, mass, T) > P ? hi = m : lo = m; } return (lo + hi) / 2; }
  function decode(str) {
    const pts = []; let i = 0, lat = 0, lng = 0;
    while (i < str.length) { for (const k of [0, 1]) { let r = 0, s = 0, b; do { b = str.charCodeAt(i++) - 63; r |= (b & 31) << s; s += 5; } while (b >= 32); const d = r & 1 ? ~(r >> 1) : r >> 1; k ? lng += d : lat += d; } pts.push([lat / 1e5, lng / 1e5]); }
    return pts;
  }
  const RE = 6371000, rad = x => x * Math.PI / 180;
  function segments(pts) {
    const out = [];
    for (let i = 1; i < pts.length; i++) {
      const [a1, o1] = pts[i - 1].map(rad), [a2, o2] = pts[i].map(rad);
      const len = Math.hypot((o2 - o1) * Math.cos((a1 + a2) / 2), a2 - a1) * RE; if (len < 1) continue;
      const brg = (Math.atan2(Math.sin(o2 - o1) * Math.cos(a2), Math.cos(a1) * Math.sin(a2) - Math.sin(a1) * Math.cos(a2) * Math.cos(o2 - o1)) * 180 / Math.PI + 360) % 360;
      out.push({ a: pts[i - 1], b: pts[i], len, brg });
    }
    return out;
  }
  function windRoute(segs, { windFrom, u10, T, pace, mass, z0 }) {
    const W = wind2m(u10, z0), v = 1000 / pace; let t0 = 0, t = 0, hd = 0, tot = 0;
    const res = segs.map(s => { const head = W * Math.cos(rad(windFrom - s.brg)), v2 = speedUnderWind(v, head, mass, T); t0 += s.len / v; t += s.len / v2; tot += s.len; if (head > 0.3) hd += s.len; return { ...s, head, dt: s.len / v2 - s.len / v }; });
    return { segs: res, still: t0, windy: t, delta: t - t0, headShare: tot ? hd / tot : 0, dist: tot, w2: W };
  }


  // ---- koşu içi analiz (Strava akışları) ----
  const COMPASS_EN = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
  const compassDeg = c => { const i = COMPASS_EN.indexOf(String(c || '').toUpperCase()); return i < 0 ? null : i * 22.5; };
  // Her örneğin ağırlığı: bir sonraki örneğe kadar geçen süre (çözünürlük düşürülmüş akışta örnekler eşit aralıklı değil)
  // her noktanın süresi; saat duraklatınca akışta kalan boşluk (dakikalar) önceki noktaya yazılmasın diye ≤ 30 sn
  const weights = time => time.map((t, i) => i + 1 < time.length ? clamp(time[i + 1] - t, 0, 30) : 0);
  function zoneTime(time, hr, lthr) {
    const z = hrZones(lthr), w = weights(time), out = z.map(() => 0);
    hr.forEach((h, i) => { if (!(h > 40)) return; let k = z.findIndex(q => h <= q.hi + 0.5); if (k < 0) k = z.length - 1; out[k] += w[i]; });
    return out;
  }
  // Aerobik ayrışma (Friel Pa:HR): ısınma (ilk 10 dk) sonrası ilk yarı ile ikinci yarının hız/nabız oranı farkı
  function decoupling(time, v, hr) {
    const w = weights(time), idx = time.map((t, i) => i).filter(i => time[i] >= 600 && hr[i] > 40 && v[i] > 0.5);
    if (idx.length < 20 || time[idx[idx.length - 1]] - time[idx[0]] < 1200) return null;
    const mid = (time[idx[0]] + time[idx[idx.length - 1]]) / 2, h = [[0, 0, 0], [0, 0, 0]];
    for (const i of idx) { const k = time[i] < mid ? 0 : 1; h[k][0] += v[i] * w[i]; h[k][1] += hr[i] * w[i]; h[k][2] += w[i]; }
    const v1 = h[0][0] / h[0][2], v2 = h[1][0] / h[1][2], hr1 = h[0][1] / h[0][2], hr2 = h[1][1] / h[1][2];
    return { pahr: ((v1 / hr1) - (v2 / hr2)) / (v1 / hr1), v1, v2, hr1, hr2, steady: Math.abs(v2 / v1 - 1) < 0.05 };
  }
  // Kilometre bölümleri: zaman sınırları mesafe akışından doğrusal ara değerlemeyle bulunur
  function kmSplits(s) {
    const { time, distance: d } = s; if (!time || !d || d.length < 2) return [];
    const w = weights(time), out = [], tot = d[d.length - 1];
    const tAt = x => { let i = d.findIndex(y => y >= x); if (i <= 0) return i === 0 ? time[0] : time[time.length - 1]; return time[i - 1] + (time[i] - time[i - 1]) * (x - d[i - 1]) / ((d[i] - d[i - 1]) || 1); };
    for (let k = 0; k * 1000 < tot - 150; k++) {
      const a = k * 1000, b = Math.min(tot, a + 1000), ta = tAt(a), tb = tAt(b), m = (arr, f) => { let x = 0, n = 0; d.forEach((y, i) => { if (y >= a && y < b && arr && arr[i] > f) { x += arr[i] * w[i]; n += w[i]; } }); return n ? x / n : null; };
      const alt = s.altitude ? d.map((y, i) => [y, s.altitude[i]]).filter(p => p[0] >= a && p[0] <= b) : [];
      out.push({ km: k + 1, len: b - a, dt: tb - ta, pace: (tb - ta) / (b - a) * 1000, hr: m(s.heart_rate, 40), cad: m(s.cadence, 100), dAlt: alt.length > 1 ? alt[alt.length - 1][1] - alt[0][1] : null });
    }
    return out;
  }
  // Tekrar (interval) tespiti: medyan hızın %15 üstünde ≥ 30 sn süren ve en az 3 kez tekrarlanan bölümler
  function reps(time, v) {
    const sorted = v.filter(x => x > 0.5).sort((a, b) => a - b), med = sorted[Math.floor(sorted.length / 2)] || 0;
    const out = []; let st = null;
    v.forEach((x, i) => { if (x > 1.15 * med) { if (st == null) st = i; } else if (st != null) { if (time[i] - time[st] >= 30) out.push([time[st], time[i]]); st = null; } });
    return out.length >= 3 ? out : [];
  }

  // Akıştan tür: hızlanarak biten (progresif) ya da tekrarlı (interval) koşu, değilse null. Koşu raporu ve kalıcı özet (DATA.decOf) aynı kuralı kullanır.
  function streamKind(s) {
    if (!s || !s.time || !s.velocity_smooth) return null;
    const full = kmSplits(s).filter(x => x.len >= 900);
    if (full.length >= 5) { const n = Math.max(2, Math.floor(full.length / 3)), p1 = full.slice(0, n).reduce((a, x) => a + x.pace, 0) / n, p2 = full.slice(-n).reduce((a, x) => a + x.pace, 0) / n; if (p2 <= 0.93 * p1) return { k: 'prog', prog: [p1, p2] }; }
    return reps(s.time, s.velocity_smooth).length ? { k: 'int' } : null;
  }

  // Koşu içi olaylar (akış verisinden, saf):
  //  - 'srg' hızlanma: 20 sn ortalama hız medyanın %15 üstünde ≥ 30 sn (koşuda en çok 2 kez; daha çoksa interval/fartlek sayılır, reps'e bırakılır)
  //  - 'hr' nabız sapması: tempo (yokuş düzeltmeli) değişmeden nabız kişisel beklentinin belirgin üstüne çıkıp sonra geri iniyor (dikkat dağılması, ani soğuk, stres...)
  // Beklenen nabız = a + b·hız(gecikmeli, τ 35 sn; HR kinetiği) + c·zaman (kalp kayması); b kişisel modelden (o.b), a ve c bu koşudan sağlam (aykırı ayıklamalı) uyumla.
  // Dönüş: {ev, dh, dv, hrC, mask}: dh/dv = temizlenmiş ortalama − akış ortalaması (nabız, hız); hrC sapma yerine beklenen nabızlı akış; mask[i] = hızlanma ya da toparlanma kuyruğu
  function events(time, v, hr, o = {}) {
    const n = time && time.length; if (!n || !v || !hr || n < 30 || time[n - 1] - time[0] < 900) return null;
    const w = weights(time), mv = v.filter(x => x > 1).sort((a, b) => a - b), med = mv[mv.length >> 1]; if (!med) return null;
    // yokuş düzeltmesi: %1 eğim ≈ %3,3 efor (yaklaşık GAP); eğim 50 m'lik pencereden
    const vE = v.map((x, i) => { if (!o.alt || !o.dist) return x; let j = i; while (j > 0 && o.dist[i] - o.dist[j] < 50) j--; const dd = o.dist[i] - o.dist[j], g = dd > 20 ? clamp((o.alt[i] - o.alt[j]) / dd * 100, -15, 15) : 0; return x * (1 + 0.033 * g); });
    const vL = []; vE.forEach((x, i) => { const dt = i ? Math.max(0, time[i] - time[i - 1]) : 0; vL.push(i ? vL[i - 1] + (1 - Math.exp(-dt / 35)) * (x - vL[i - 1]) : x); });
    const roll = (arr, W) => arr.map((_, i) => { let s = 0, k = 0; for (let j = i; j >= 0 && time[i] - time[j] < W; j--) if (arr[j] != null) { s += arr[j]; k++; } return k ? s / k : null; });
    const vS = roll(v, 20);
    // hızlanmalar
    const mask = new Array(n).fill(false), ev = []; let srg = [], st = null;
    vS.forEach((x, i) => { const on = x > 1.15 * med; if (on && st == null) st = i; if ((!on || i === n - 1) && st != null) { if (time[i] - time[st] >= 30) { let a = st; while (a > 0 && vS[a - 1] > 1.07 * med) a--; srg.push([a, i]); } st = null; } }); // başlangıç: hızlanmanın ilk anına (%7) kadar geri
    const srgT = srg.reduce((a, [i, j]) => a + time[j] - time[i], 0);
    if (srg.length > 2 || srgT > 0.25 * (time[n - 1] - time[0])) srg = [];
    // beklenen nabız uyumu (ısınma ilk 6 dk ve hızlanmalar dışında)
    const b = o.b > 0 ? o.b : 25, T = time.map(t => t / 3600), use = time.map((t, i) => t >= 360 && hr[i] > 40 && v[i] > 1 && !srg.some(([a, c]) => i >= a && t <= time[c] + 30)); // hızlanmadan sonra 30 sn (indeks değil; akış aralığı 1–6 sn)
    let a0 = 0, c0 = 0, sig = 3;
    for (let it = 0; it < 4; it++) {
      const ix = []; for (let i = 0; i < n; i++) if (use[i] && (it === 0 || Math.abs(hr[i] - (a0 + b * vL[i] + c0 * T[i])) <= Math.max(6, 2.5 * sig))) ix.push(i);
      if (ix.length < 20) return null;
      const L = linreg(ix.map(i => T[i]), ix.map(i => hr[i] - b * vL[i])); a0 = L.a; c0 = clamp(L.b, -5, 25);
      const rs = ix.map(i => Math.abs(hr[i] - (a0 + b * vL[i] + c0 * T[i]))).sort((x, y) => x - y); sig = Math.max(1.5, 1.4826 * rs[rs.length >> 1]);
    }
    const exp = vL.map((x, i) => a0 + b * x + c0 * T[i]), res = roll(hr.map((h, i) => h > 40 ? h - exp[i] : null), 30);
    // hızlanma kuyruğu: nabız beklentiye dönene kadar (en çok 3 dk)
    for (const [i, j] of srg) {
      let k = j; while (k + 1 < n && time[k + 1] - time[j] <= 180 && res[k + 1] != null && res[k + 1] > 2 * sig) k++;
      for (let q = i; q <= k; q++) mask[q] = true;
      let hm = 0; for (let q = i; q <= j; q++) hm = Math.max(hm, hr[q] || 0);
      const d = o.dist ? o.dist[j] - o.dist[i] : v.slice(i, j).reduce((x, y, q) => x + y * w[i + q], 0);
      ev.push({ k: 'srg', t0: time[i], t1: time[j], d: Math.round(d), v: d / Math.max(1, time[j] - time[i]), hm, at: o.dist ? o.dist[i] : null });
    }
    // duruşlar (trafik ışığı, bağcık...): hız < 1 m/s ya da saat duraklatmışsa akışta zaman boşluğu; ≥ 8 sn, ilk 1 dk ve son 30 sn hariç.
    // Duruş ve ardından 45 sn (uzun duruşta duruş süresi kadar, en çok 2 dk: nabız yeniden yükselirken) ortalama nabızdan çıkar; Strava'nın ortalama hızı zaten hareket süresinden.
    { let a = null; const stopAt = i => v[i] < 1 || (o.dist && time[i + 1] - time[i] > 15 && (o.dist[i + 1] - o.dist[i]) / (time[i + 1] - time[i]) < 0.7);
      for (let i = 0; i < n - 1; i++) { const on = stopAt(i); if (on && a == null) a = i; if ((!on || i === n - 2) && a != null) { const e = on ? i + 1 : i, t0 = time[a], t1 = time[e];
        if (t1 - t0 >= 8 && t0 >= 60 && t1 <= time[n - 1] - 30) { ev.push({ k: 'stop', t0, t1, at: o.dist ? o.dist[a] : null }); for (let q = a; q < n && time[q] <= t1 + clamp(t1 - t0, 45, 120); q++) mask[q] = true; } a = null; } } }
    // nabız sapmaları: eşik üstü (≥ max(6, 2,5σ)) çekirdek, 1σ'ya kadar genişlet; ≥ 45 sn, ≤ 20 dk, koşu bitmeden geri inmiş, tempo ±%6
    const hi = Math.max(6, 2.5 * sig), lo = sig, hrC = hr.slice();
    for (let i = 0; i < n; i++) {
      if (!(time[i] >= 360 && !mask[i] && res[i] != null && res[i] > hi)) continue;
      let s0 = i, s1 = i; while (s0 > 0 && !mask[s0 - 1] && res[s0 - 1] != null && res[s0 - 1] > lo) s0--; while (s1 + 1 < n && !mask[s1 + 1] && res[s1 + 1] != null && res[s1 + 1] > lo) s1++;
      i = s1; const dur = time[s1] - time[s0]; if (dur < 45 || dur > 1200 || s1 >= n - 2 || time[s0] < 300) continue;
      const mean = (arr, p, q) => { let x = 0, k = 0; for (let j = p; j <= q; j++) if (!mask[j] && arr[j] > 1) { x += arr[j] * w[j]; k += w[j]; } return k ? x / k : null; };
      let p0 = s0; while (p0 > 0 && time[s0] - time[p0 - 1] <= 180) p0--;
      const vin = mean(vE, s0, s1), vpre = mean(vE, p0, Math.max(p0, s0 - 1)); if (!vin || !vpre || Math.abs(vin / vpre - 1) > 0.06) continue;
      let pk = 0, ex = 0, ww = 0; for (let j = s0; j <= s1; j++) { if (hr[j] > 40) { const d = hr[j] - exp[j]; pk = Math.max(pk, d); ex += d * w[j]; ww += w[j]; hrC[j] = exp[j]; } }
      let jo = s0; while (jo < s1 && !(hr[jo] - exp[jo] >= 0.7 * pk)) jo++; const on = time[jo] - time[s0], dvp = vin / vpre - 1; // başlangıç hızı (sn) ve tempo değişimi: sebep tahmini için
      const pv = ev[ev.length - 1];
      if (pv && pv.k === 'hr' && time[s0] - pv.t1 <= 60) { const a = pv.t1 - pv.t0, c = time[s1] - time[s0]; pv.dh = (pv.dh * a + (ww ? ex / ww : 0) * c) / (a + c); pv.t1 = time[s1]; pv.pk = Math.max(pv.pk, pk); } // 1 dk'dan kısa arayla gelen parçalar tek olay
      else ev.push({ k: 'hr', t0: time[s0], t1: time[s1], dh: ww ? ex / ww : 0, pk, at: o.dist ? o.dist[s0] : null, on, dvp });
    }
    ev.sort((x, y) => x.t0 - y.t0);
    const avg = (arr, f) => { let x = 0, k = 0; for (let i = 0; i < n; i++) if (arr[i] > (arr === v ? 1 : 40) && f(i)) { x += arr[i] * w[i]; k += w[i]; } return k ? x / k : null; };
    const all = () => true, keep = i => !mask[i], cov = avg(time.map(() => 50), keep) && w.reduce((s, x, i) => s + (mask[i] ? 0 : x), 0) / (w.reduce((s, x) => s + x, 0) || 1);
    const h0 = avg(hr, all), hC = cov >= 0.6 ? avg(hrC, keep) : avg(hrC, all), v0 = avg(v, all), vC = cov >= 0.6 ? avg(v, keep) : v0;
    return { ev, dh: h0 && hC ? hC - h0 : 0, dv: v0 && vC ? vC - v0 : 0, hrC, mask, exp, sig };
  }

  const api = { DIST, clamp, vo2, pct, vdot, vAtVO2, danielsTime, linreg, linreg2, looMAE, criticalSpeed, MLSS_FRAC, frielWindow, hrZones, paceZones, trimp, loadSeries, enduranceSlope, predictTime, lin, SCALE, wind2m, rho, cost, speedUnderWind, effortEquivalent, decode, segments, windRoute, COMPASS_EN, compassDeg, zoneTime, decoupling, kmSplits, reps, streamKind, events };
  if (typeof module !== 'undefined') module.exports = api; else root.RM = api;
})(this);

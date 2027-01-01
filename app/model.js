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
    if (!(sxx > 1e-12)) return null;
    const b = sxy / sxx; return { a: my - b * mx, b, r2: syy ? (sxy * sxy) / (sxx * syy) : 0, n };
  }
  function linreg2(x1, x2, y) {
    const n = y.length; if (n < 8) return null;
    const m = f => f.reduce((a, b) => a + b) / n, m1 = m(x1), m2 = m(x2), my = m(y);
    let s11 = 0, s22 = 0, s12 = 0, s1y = 0, s2y = 0, syy = 0;
    for (let i = 0; i < n; i++) { const a = x1[i] - m1, b = x2[i] - m2, c = y[i] - my; s11 += a * a; s22 += b * b; s12 += a * b; s1y += a * c; s2y += b * c; syy += c * c; }
    const D = s11 * s22 - s12 * s12; if (!(D > 1e-9 * s11*s22)) return null;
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
    return r && r.b > 0 && r.a > 0 ? { cs: r.b, dprime: r.a, r2: r.r2, n: r.n } : null;
  }
  // Maksimal laktat dengesi (MLSS) kritik hızın biraz altındadır (~%93–97); %95 kullanılır
  const MLSS_FRAC = 0.95;
  // Friel saha testi mantığı: 30 dk+ sert eforda 10.–30. dakikaların ortalama nabzı ≈ LTHR
  function frielWindow(time, hr) {
    if (!time || !hr || time.length !== hr.length || time[time.length - 1] < 1800) return null;
    let sum = 0, covered = 0, samples = 0;
    for (let i = 0; i + 1 < time.length; i++) {
      const b = Math.min(1800, time[i+1]), a = Math.max(600, time[i]), dt = b - a;
      if (dt <= 0 || time[i+1] - time[i] > 120 || !Number.isFinite(hr[i]) || hr[i] <= 60) continue;
      covered += dt; sum += hr[i] * dt; samples++;
    }
    return samples >= 10 && covered >= 1080 && covered <= 1200 ? sum / covered : null;
  }

  // ---- bölgeler ----
  // 8.6 Kolay sınırı tek sabit: ortalama nabız < EASY_MAX · LTHR (Friel Z2 üst sınırı). Tür, yoğunluk dağılımı, plan ve Sakin Kalp bunu okur.
  const EASY_MAX = 0.90;
  const FRIEL = [['Z1 Toparlanma', 0, 0.85], ['Z2 Aerobik', 0.85, EASY_MAX], ['Z3 Tempo', EASY_MAX, 0.95], ['Z4 Eşik altı', 0.95, 1.0], ['Z5a Eşik üstü', 1.0, 1.03], ['Z5b Aerobik kapasite', 1.03, 1.07], ['Z5c Anaerobik', 1.07, 1.25]];
  // tam sayı nabız bölgeye ancak sınırın altındaysa girer: lo = sınırdan büyük ya da eşit ilk tam sayı, hi = üst sınırın altındaki son tam sayı
  const hrZones = lthr => FRIEL.map(([n, lo, hi]) => ({ name: n, lo: Math.ceil(lthr * lo - 1e-9), hi: Math.ceil(lthr * hi - 1e-9) - 1 }));
  // Bölge tabloları (Analiz, rapor): maksimum nabzın üstünde başlayan bölge yazılmaz, son bölge maksimumda biter. Bölge hesabı değişmez. pay: Friel'in yüzdeleri
  const zoneRows = (lthr, max) => { const z = hrZones(lthr), g = z.filter((x, i) => !i || x.lo <= max); return g.map((x, i) => { const son = i === z.length - 1, hi = son ? null : Math.min(x.hi, max || Infinity), q = FRIEL[i]; return { name: x.name, lo: x.lo, hi, say: !i ? '< ' + z[1].lo : hi == null ? x.lo + '+' : x.lo + '–' + hi, pay: !i ? '< %' + Math.round(q[2] * 100) : son ? '%' + Math.round(q[1] * 100) + '+' : '%' + Math.round(q[1] * 100) + '–' + (Math.round(q[2] * 100) - 1) }; }); };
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
    // kaydın başladığı gün kişi sıfırdan başlamıyor: ilk 28 günün ortalaması başlangıç sayılır, yoksa yeni kullanıcı haftalarca aşırı yorgun görünür
    let ctl = daily.slice(0, 28).reduce((s, d) => s + d.load, 0) / 28, atl = ctl; const k1 = 1 - Math.exp(-1 / 42), k2 = 1 - Math.exp(-1 / 7);
    return daily.map(d => { const tsb = ctl - atl; ctl += (d.load - ctl) * k1; atl += (d.load - atl) * k2; return { t: d.t, ctl, atl, tsb }; });
  }

  // ---- yarış tahmini ----
  // Kişisel dayanıklılık eğimi: yarış benzeri eforlarda VDOT ~ ln(mesafe). Sıfır = Daniels'ın varsaydığı ideal.
  // Dayanıklılık eğimi: ln(mesafe) başına VDOT değişimi. İki üç efordan çıkan ham eğim çok oynak (tek eforun VDOT'u ±1 oynar), bu yüzden çoğu koşucuda beklenen
  // eğimle (EGIM: Riegel üssü yaklaşık 1,08; Vickers ve Vertosick 2016'da yarı maratona kadar 1,07 tuttu, maratonda yavaş kalındı) birleştirilir: efor çoğaldıkça ve
  // mesafeler açıldıkça kişinin kendi verisi ağır basar. En yeni efora göre eskiyen eforun payı azalır (form haftada ~0,1 VDOT kayabilir). pts: [{d, v, t}]
  const EGIM = -1, EGIM_SD = 2;
  function enduranceSlope(pts) {
    const ds = pts.map(p => p.d); if (pts.length < 2 || Math.max(...ds) / Math.min(...ds) < 1.8) return null;
    const son = Math.max(...pts.map(p => p.t || 0)), P = pts.map(p => ({ x: Math.log(p.d / 5000), y: p.v, w: 1 / (1 + (0.1 * (p.t ? son - p.t : 0) / 6048e5) ** 2) }));
    const W = P.reduce((a, p) => a + p.w, 0), mx = P.reduce((a, p) => a + p.w * p.x, 0) / W, my = P.reduce((a, p) => a + p.w * p.y, 0) / W, on = 1 / EGIM_SD ** 2;
    return clamp((P.reduce((a, p) => a + p.w * (p.x - mx) * (p.y - my), 0) + EGIM * on) / (P.reduce((a, p) => a + p.w * (p.x - mx) ** 2, 0) + on), -4, 0);
  }
  const predictTime = (V, dV, slope, d) => danielsTime(V + (slope ?? EGIM) * Math.log(d / dV), d);

  // ---- 0–99 stat puanı (ham değer her zaman yanında gösterilir) ----
  // Hız statları: dünya düzeyinin yüzdesi, herkes için tek ölçek. Başlayan 0 almaz, seçkin koşucu 99'a takılmaz.
  const puan = x => x == null || !isFinite(x) ? null : Math.round(clamp(x, 0, 99));
  const kok = (x, ust) => 100 * Math.sqrt(Math.max(0, x) / ust); // antrenman miktarı: ilk kilometreler çok, sonrakiler az kazandırır (oyun tasarımı, ölçüm değil)
  const UST = { km: 35, ctl: 120 }; // dünya düzeyinde maratoncunun uzun koşusu (km) ve günlük ortalama yükü: yaklaşık
  // VDOT'u V (d mesafesinde) olan koşucunun tam bir saat taşıyabildiği hız, m/s
  function hourV(V, dV, slope) { let lo = 1000, hi = 30000; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; predictTime(V, dV, slope, m) < 3600 ? lo = m : hi = m; } return lo / 3600; }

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
    hr.forEach((h, i) => { if (!(h > 40)) return; let k = FRIEL.findIndex(q => h < q[2] * lthr); if (k < 0) k = z.length - 1; out[k] += w[i]; });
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
    const out=[], tot=d.at(-1), n=Math.ceil((tot-1e-6)/1000);
    if(!Number.isFinite(tot)||tot<=0||n>10000||time.length!==d.length)return [];
    for(let i=0;i<n;i++)out.push({km:i+1,len:Math.min(1000,tot-i*1000),dt:0,moving:0,h:0,hw:0,c:0,cw:0,dAlt:null});
    for(let i=1;i<time.length;i++){
      const x=d[i-1],y=d[i],dt=time[i]-time[i-1];
      if(!Number.isFinite(x+y+dt)||dt<0||y<x||x<0||y>tot)return [];
      if(y===x){const at=out[Math.min(n-1,Math.floor(x/1000))];if(at)at.dt+=dt;continue;}
      for(let k=Math.floor(x/1000);k<n&&k*1000<y;k++){
        const w=(Math.min(y,(k+1)*1000)-Math.max(x,k*1000))/(y-x);
        const b=out[k], span=dt*w;
        b.dt+=span;b.moving+=span;
        const hr=s.heart_rate?.[i-1],cad=s.cadence?.[i-1];
        if(hr>40){b.h+=span*hr;b.hw+=span}
        if(cad>100){b.c+=span*cad;b.cw+=span}
        if(Number.isFinite(s.altitude?.[i])&&Number.isFinite(s.altitude?.[i-1]))b.dAlt=(b.dAlt||0)+(s.altitude[i]-s.altitude[i-1])*w;
      }
    }
    return out.map(({h,hw,c,cw,...p})=>({...p,stop:p.dt-p.moving,pace:p.moving*1000/p.len,hr:hw?h/hw:null,cad:cw?c/cw:null}));







  }
  function pathSamples(points) {
    const d=[0];for(let i=1;i<points.length;i++)d.push(d.at(-1)+(segments([points[i-1],points[i]])[0]?.len||0));
    if(!d.at(-1))return [];
    let j=1;return Array.from({length:17},(_,i)=>{
      const x=i*d.at(-1)/16;while(j<d.length-1&&d[j]<x)j++;
      const s=(x-d[j-1])/(d[j]-d[j-1]||1);
      return points[j].map((v,k)=>points[j-1][k]+(v-points[j-1][k])*s);
    });
  }
  function samePath(a,b){
    if(a.length!==17||b.length!==17)return false;
    return [b,[...b].reverse()].some(arr=>{
      const gaps=a.map((p,i)=>segments([p,arr[i]])[0]?.len||0);
      return gaps[0]<150 && gaps.at(-1)<150 && gaps.filter(d=>d<=130).length>=14;
    });
  }
  function pieces(segs,unit) {
    if(!(unit>0))return [];
    let pos=0;const out=[];
    for(const s of segs){
      let rest=s.len;
      while(rest>1e-7){const i=Math.floor((pos+1e-7)/unit), len=Math.min(rest,(i+1)*unit-pos);
        out.push({...s,i,len,dt:s.dt*len/s.len});rest-=len;pos+=len;
      }
    }
    return out;
  }
  function scaledPath(pts,dist){
    const sg=segments(pts), n=sg.reduce((s,g)=>s+g.len,0);
    return sg.map(g=>({...g,len:n&&dist?g.len*dist/n:g.len}));
  }
  // Koşunun saniye saniye hızı ve biçimi (0 duruş, 1 yürüyüş, 2 koşu). Hız mesafeden, ±7 sn yumuşatılmış; saat duraklatınca kalan boşluk duruştur.
  // Yürüyüş: kadans < 140 adım/dk (Chase ve ark. 2023: yürüyüş ile koşuyu %91 doğrulukla ayırır); kadans yoksa hız < 1,9 m/s.
  function gait(s) {
    const { time: t, velocity_smooth: v, distance: d, cadence: c, heart_rate: h } = s, n = t.length, t0 = t[0], N = Math.min(4e4, Math.round(t[n - 1] - t0));
    const raw = new Array(N).fill(0), cad = new Array(N).fill(0), hr = h ? new Array(N).fill(0) : null;
    for (let i = 1; i < n; i++) {
      const dt = t[i] - t[i - 1]; if (!(dt > 0)) continue;
      const x = d && d[i] >= d[i - 1] ? (d[i] - d[i - 1]) / dt : dt > 30 && !d ? 0 : v[i - 1];
      for (let k = Math.round(t[i - 1] - t0); k < Math.min(N, Math.round(t[i] - t0)); k++) { raw[k] = x > 0 ? Math.min(x, 9) : 0; cad[k] = c && c[i - 1] || 0; if (hr) hr[k] = h[i - 1] > 40 ? h[i - 1] : 0; }
    }
    const sum = [0], sc = [0]; for (let k = 0; k < N; k++) { sum.push(sum[k] + raw[k]); sc.push(sc[k] + cad[k]); }
    const roll = (S, k, w) => { const a = Math.max(0, k - w), b = Math.min(N, k + w + 1); return (S[b] - S[a]) / (b - a); };
    const sp = raw.map((_, k) => roll(sum, k, 7)), hasC = c && c.filter(x => x > 0).length > n / 2;
    return { t0, N, raw, sp, hr, cad, at: k => sum[Math.min(N, Math.max(0, k))], g: sp.map((x, k) => x < 0.7 ? 0 : (hasC ? roll(sc, k, 4) < 140 : x < 1.9) ? 1 : 2) };
  }
  // Tekrar (interval) tespiti. Koşu hızları iki kümeye ayrılır (Otsu): hızlı küme yavaştan ≥ %15 hızlıysa ve en az 3 kez dönüşümlü geliyorsa tekrardır.
  // Koşular tek hızdaysa ama araları yürüyüşse yürüyüşler böler. 25 sn'den kısa kesinti tekrarı bölmez, 25 sn'den kısa hızlanma sayılmaz.
  // o.cap (kolay nabız sınırı) verilirse her tekrarda ya da 30 sn sonrasında nabız sınıra varmalı: yavaş koşuya giren yürüyüş molaları tekrar değildir (Kerem, 19 Ara).
  // Tekrarın sonunda nabız, aranın sonundakinden yüksek olmalı: inişli çıkışlı yolda hız yokuş aşağı artar ama nabız düşer, o tekrar değildir.
  // Dönüş null ya da { reps: [{t0, t1, dur, dist, v, hr, pk}], recs: [{t0, t1, dur, v, mode, vRun, lo, drop, d60}], fin, sum }.
  // recs[i] i. tekrardan sonraki ara; fin sondaki depar (tekrarlardan belirgin kısa ve hızlı); sum kalıcı özete (st.dec[id].iv) yazılan kısa hâli.
  function intervals(s, o = {}) {
    if (!s || !s.time || !s.velocity_smooth || s.time.length < 20 || s.time.at(-1) - s.time[0] < 480) return null;
    const G = gait(s), { N, sp, g, hr, at } = G, T = k => G.t0 + k;
    const hrAt = (a, b, f) => { let x = null; if (hr) for (let k = Math.max(0, a); k < Math.min(N, b); k++) if (hr[k] && (x == null || f(hr[k], x))) x = hr[k]; return x; };
    const find = on => {
      const out = []; let st = null;
      for (let k = 0; k <= N; k++) { const y = k < N && on(k); if (y && st == null) st = k; if (!y && st != null) { const p = out.at(-1); if (p && st - p[1] < 25) p[1] = k; else out.push([st, k]); st = null; } }
      return out.filter(([a, b]) => b - a >= 25).filter(([a, b]) => !(hr && o.cap > 0) || hrAt(a, b + 30, (x, y) => x > y) >= o.cap);
    };
    const mv = (a, b) => (at(b) - at(a)) / Math.max(1, b - a), med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
    // Otsu eşiği: 0,05 m/s'lik dilimler
    const H = new Array(180).fill(0); let n = 0, tot = 0; for (let k = 0; k < N; k++) if (g[k] === 2) { const i = Math.min(179, Math.floor(sp[k] / 0.05)); H[i]++; n++; tot += i; }
    let best = 0, th = 0, lo = 0, hi = 0; for (let i = 0, c = 0, m = 0; i < 179; i++) { c += H[i]; m += i * H[i]; if (!c || c === n) continue; const a = m / c, b = (tot - m) / (n - c), q = c * (n - c) * (b - a) ** 2; if (q > best) { best = q; th = (i + 1) * 0.05; lo = a; hi = b; } }
    // komşu aralardan da en az %12 hızlı olmayan bölüm (yokuş, dalgalanma) tekrar değildir
    const real = L => L.filter(([a, b], i) => { const p = L[i - 1], q = L[i + 1], x = p ? mv(p[1], a) : mv(Math.max(0, a - 120), a), y = q ? mv(b, q[0]) : b < N - 25 ? mv(b, Math.min(N, b + 120)) : x; return mv(a, b) >= 1.12 * Math.max(x, y); });
    const ok = L => L.length >= 3 || L.length === 2 && L.every(([a, b]) => b - a >= 100) && L[1][0] - L[0][1] <= 300 && Math.abs(Math.log((L[0][1] - L[0][0]) / (L[1][1] - L[1][0]))) < 0.3 && Math.abs(mv(...L[0]) / mv(...L[1]) - 1) < 0.08; // iki tekrar ancak ikizse sayılır
    let R = hi >= 1.15 * lo ? real(find(k => g[k] === 2 && sp[k] > th)) : [];
    if (!ok(R)) { R = real(find(k => g[k] === 2)); if (R.length < 3 || med(R.map(([a, b]) => b - a)) > 360) return null; }
    const half = (a, b) => { let x = 0, w = 0; for (let k = (a + b) >> 1; k < b; k++) if (hr[k]) { x += hr[k]; w++; } return w ? x / w : null; };
    if (hr) { const a = R.map(x => half(...x)).filter(Boolean), b = R.slice(1).map((x, i) => half(R[i][1], x[0])).filter(Boolean); if (a.length && b.length && med(a) < med(b) + 3) return null; }
    let fin = null; const L = R.at(-1), O = R.slice(0, -1);
    if (O.length >= 3 && L[1] - L[0] < 0.6 * med(O.map(([a, b]) => b - a)) && mv(...L) > 1.1 * med(O.map(x => mv(...x)))) { fin = L; R = O; }
    const seg = ([a, b]) => { let h = 0, w = 0; if (hr) for (let k = a; k < b; k++) if (hr[k]) { h += hr[k]; w++; } return { t0: T(a), t1: T(b), dur: b - a, dist: at(b) - at(a), v: mv(a, b), hr: w ? h / w : null, pk: hrAt(a, b + 15, (x, y) => x > y) }; };
    const reps = R.map(seg), recs = [...R.slice(1), ...(fin ? [fin] : [])].map(([b], i) => {
      const a = R[i][1], D = b - a, c = [0, 0, 0]; let x = 0, m = 0; for (let k = a; k < b; k++) { c[g[k]]++; if (g[k] === 2 && k >= a + 10 && k < b - 10) { x += sp[k]; m++; } }
      const lo = hrAt(a, b + 10, (p, q) => p < q), pk = reps[i].pk; // nabız gecikir: en düşük değer çoğu zaman yeni tekrarın ilk saniyelerinde
      return { t0: T(a), t1: T(b), dur: D, v: mv(a, b), mode: c[2] >= 0.75 * D ? 'run' : c[1] >= 0.6 * D ? 'walk' : c[0] >= 0.6 * D ? 'stop' : 'mix', vRun: m >= 15 ? x / m : null, lo, drop: pk && lo ? pk - lo : null, d60: D >= 60 && pk && hr[a + 59] ? pk - hr[a + 59] : null };
    });
    const avg = (L, f) => { const q = L.map(f).filter(x => x != null); return q.length ? q.reduce((x, y) => x + y, 0) / q.length : null; }, pace = L => L.reduce((x, r) => x + r.dur, 0) / L.reduce((x, r) => x + r.dist, 0) * 1000;
    // baştaki ve sondaki üçte bir: tempo ve ara nabzının antrenman boyunca nereye gittiği
    const ends = L => { const k = Math.max(1, Math.round(L.length / 3)); return [L.slice(0, k), L.slice(-k)]; }, [r1, r2] = ends(reps), [c1, c2] = ends(recs), md = new Set(recs.map(c => c.mode));
    return { reps, recs, fin: fin && seg(fin), sum: { n: reps.length, dur: med(reps.map(r => r.dur)), hiz: reps.reduce((x, r) => x + r.dur, 0), p: pace(reps), p1: pace(r1), p2: pace(r2), pk: avg(reps, r => r.pk), md: md.size === 1 ? recs[0].mode : 'mix',
      rd: med(recs.map(c => c.dur)), rd1: avg(c1, c => c.dur), rd2: avg(c2, c => c.dur), vr: avg(recs, c => c.vRun), lo: avg(recs, c => c.lo), min: hr ? Math.min(...recs.map(c => c.lo || 999)) : null, lo1: avg(c1, c => c.lo), lo2: avg(c2, c => c.lo), d60: avg(recs, c => c.d60) } };
  }

  // Yarım kalan tempo (Kerem, 29 Ara): sert tempoda yürümek zorunda kalınıp yeniden aynı tempoya dönülen koşu. İntervalden farkı: hızlı bölümler
  // birbirine eşit değildir (en uzunu en kısasının ≥ 1,3 katı; üç ve daha çok bölümde yarım kalabilecek sonuncusu sayılmaz), en uzunu ≥ 7 dakikadır, ara en çok 4 tanedir.
  // Yürümeden önce nabız eşiğe yakın olmalı (≥ %95 LTHR; o.cap = %90 LTHR): yavaş koşuya giren yürüyüş molası sayılmaz.
  // Dönüş null ya da { walk: false } (aralar duruş ya da dik yokuşta yürüyüş, ör. trafik ışığı: ne interval ne yarım kalan tempo) ya da
  // { n yürüyüş, walk sn, d1 ilk yürüyüşe kadar m, t1 sn, p1 o bölümün temposu, p0 ilk km temposu, h1 o bölümün nabzı, at, parts bölüm süreleri }.
  function broken(s, o = {}) {
    if (!s || !s.time || !s.velocity_smooth || !s.heart_rate || !(o.cap > 0) || s.time.length < 20) return null;
    const { N, sp, g, hr, at } = gait(s), run = sp.filter((x, k) => g[k] === 2).sort((x, y) => x - y); if (run.length < 600) return null;
    // koşarken yavaşlama (yokuş, rüzgâr, yorgunluk) bölümü bölmez: kısa ya da hafifse iki yanı birleşir; yalnız yürüyüş, duruş ve uzun yavaş koşu böler
    const top = run[Math.floor(run.length * 0.75)], th = 0.88 * top, P = []; let st = null;
    const same = (a, b) => { let r = 0; for (let k = a; k < b; k++) if (g[k] < 2) r++; return b - a < 25 || r < 20 && (b - a < 60 || (at(b) - at(a)) / (b - a) >= 0.8 * top); };
    for (let k = 0; k <= N; k++) { const y = k < N && g[k] === 2 && sp[k] > th; if (y && st == null) st = k; if (!y && st != null) { const p = P.at(-1); if (p && same(p[1], st)) p[1] = k; else P.push([st, k]); st = null; } }
    const R = P.filter(([a, b]) => b - a >= 60), D = R.map(([a, b]) => b - a), E = D.length > 2 ? D.slice(0, -1) : D;
    if (R.length < 2 || R.length > 5 || Math.max(...D) < 420 || Math.max(...E) < 1.3 * Math.min(...E)) return null;
    const G = R.slice(1).map(([b], i) => { const a = R[i][1], c = [0, 0]; for (let k = a; k < b; k++) if (g[k] < 2) c[g[k]]++; return c; });
    if (G.some(([a, b]) => a + b < 20)) return null; // arada koşmayı hiç bırakmamış: hız oyunu ya da yokuş
    const avg = (a, b) => { let x = 0, w = 0; for (let k = Math.max(0, a); k < b; k++) if (hr[k]) { x += hr[k]; w++; } return w ? x / w : 0; };
    if (R.slice(0, -1).some(([, b]) => avg(b - 45, b) < o.cap * 0.95 / 0.9)) return null;
    // dik yokuşu (≥ %5) yürüyerek çıkmak tempoyu taşıyamamak değildir
    const alt = k => s.altitude[Math.max(0, s.time.findIndex(t => t >= s.time[0] + k))], steep = i => { const a = R[i][1], b = R[i + 1][0]; return s.altitude && s.altitude.length === s.time.length && (alt(b) - alt(a)) / Math.max(1, at(b) - at(a)) >= 0.05; };
    const W = G.filter(([a, b], i) => b >= 20 && b > a && !steep(i)), [, b1] = R[0], d1 = at(b1); if (!W.length) return { walk: false };
    let k1 = 0; while (k1 < b1 && at(k1) < 1000) k1++;
    return { n: W.length, walk: W.reduce((x, c) => x + c[1], 0), d1, t1: b1, p1: b1 / d1 * 1000, p0: d1 >= 2000 ? k1 / at(k1) * 1000 : null, h1: avg(0, b1), at: s.time[0] + b1, parts: D };
  }
  // Ortalaması tek bir tempoyu anlatmayan koşu türleri: nabız–hız modeline, eşik kestirimine ve yarış eforlarına girmez
  const mixed = k => k === 'int' || k === 'brk';

  // Akıştan tür: yarım kalan tempo, tekrarlı (interval) ya da hızlanarak biten (progresif) koşu, değilse null. Koşu raporu ve kalıcı özet (DATA.decOf) aynı kuralı kullanır.
  function streamKind(s, o = {}) {
    if (!s || !s.time || !s.velocity_smooth) return null;
    const br = broken(s, o); if (br) return br.walk ? { k: 'brk', brk: br } : null;
    const iv = intervals(s, o); if (iv) return { k: 'int', iv };
    const full = kmSplits(s).filter(x => x.len >= 900);
    if (full.length >= 5) { const n = Math.max(2, Math.floor(full.length / 3)), p1 = full.slice(0, n).reduce((a, x) => a + x.pace, 0) / n, p2 = full.slice(-n).reduce((a, x) => a + x.pace, 0) / n; if (p2 <= 0.93 * p1) return { k: 'prog', prog: [p1, p2] }; }
    return null;
  }

  // Göğüs bandı teması koptuğunda nabız koşu temposunda olamayacak kadar düşük yazılır (ör. 68), temas gelince birkaç saniyede 80 atım sıçrar.
  // İz: tempo sabitken (±%15) 15 sn içinde ≥ 20 atım yükseliş. Bu iz varsa, tempoya göre beklenenden (koşunun üst çeyreği) 20+ atım düşük kalan
  // bölümler hatalıdır ve tempoya uygun nabızla doldurulur. İz yoksa dokunulmaz: yavaş ısınma, yürüyüş ve duruş sonrası düşük nabız gerçektir.
  function strapFault(time, v, hr, vL, b) {
    const n = time.length, vm = (p, q) => { let x = 0, k = 0; for (let i = 0; i < n; i++) if (time[i] >= p && time[i] <= q) { x += v[i]; k++; } return k ? x / k : 0; };
    let jump = false;
    for (let i = 0; i < n && !jump; i++) if (time[i] >= 60 && hr[i] > 40) for (let j = i + 1; j < n && time[j] - time[i] <= 15; j++) if (hr[j] - hr[i] >= 20) {
      const a = vm(time[i] - 45, time[i]), c = vm(time[j], time[j] + 45); jump = a > 1.5 && Math.abs(c / a - 1) <= 0.15; break;
    }
    if (!jump) return null;
    const u = hr.map((h, i) => h - b * vL[i]), good = u.filter((x, i) => time[i] >= 180 && hr[i] > 40 && v[i] > 1).sort((x, y) => x - y); if (good.length < 20) return null;
    const ref = good[Math.floor(good.length * 0.75)], bad = u.map((x, i) => time[i] >= 60 && hr[i] > 40 && v[i] > 1 && x < ref - 20), ev = [];
    const ok = good.filter(x => x >= ref - 20), a = ok[ok.length >> 1];
    for (let i = 0; i < n; i++) if (bad[i]) { const t1 = time[Math.min(n - 1, i + 1)], pv = ev[ev.length - 1]; if (pv && time[i] - pv.t1 <= 60) { pv.t1 = t1; pv.lo = Math.min(pv.lo, hr[i]); } else ev.push({ k: 'lo', t0: time[i], t1, lo: hr[i] }); }
    const e2 = ev.filter(e => e.t1 - e.t0 >= 15 && e.t1 > 180); // ilk 3 dakikada biten düşüklük ısınmadan ayırt edilemez
    return e2.length ? { hr: hr.map((h, i) => bad[i] && e2.some(e => time[i] >= e.t0 && time[i] <= e.t1) ? Math.round(a + b * vL[i]) : h), ev: e2 } : null;
  }

  // Koşu içi olaylar (akış verisinden, saf):
  //  - 'srg' hızlanma: 20 sn ortalama hız medyanın %15 üstünde ≥ 30 sn (koşuda en çok 2 kez; daha çoksa interval/fartlek sayılır, reps'e bırakılır)
  //  - 'lo' bant teması kopması: nabız olamayacak kadar düşük yazılmış (strapFault); düzeltilmiş nabız hrF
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
    const raw = hr, F = strapFault(time, v, hr, vL, o.b > 0 ? o.b : 25); if (F) hr = F.hr; // bant teması koptuysa kalan hesaplar düzeltilmiş nabızla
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
    if (F) ev.push(...F.ev.map(e => ({ ...e, at: o.dist ? o.dist[time.indexOf(e.t0)] : null })));
    ev.sort((x, y) => x.t0 - y.t0);
    const avg = (arr, f) => { let x = 0, k = 0; for (let i = 0; i < n; i++) if (arr[i] > (arr === v ? 1 : 40) && f(i)) { x += arr[i] * w[i]; k += w[i]; } return k ? x / k : null; };
    const all = () => true, keep = i => !mask[i], cov = avg(time.map(() => 50), keep) && w.reduce((s, x, i) => s + (mask[i] ? 0 : x), 0) / (w.reduce((s, x) => s + x, 0) || 1);
    const h0 = avg(raw, all), hC = cov >= 0.6 ? avg(hrC, keep) : avg(hrC, all), v0 = avg(v, all), vC = cov >= 0.6 ? avg(v, keep) : v0;
    return { ev, dh: h0 && hC ? hC - h0 : 0, dv: v0 && vC ? vC - v0 : 0, hrC, mask, exp, sig, hrF: F ? hr : null };
  }

  // 7.2 WMA yaş derecesi: Alan Jones 2025 yol koşusu tabloları (sürüm 2025-07-27, CC0; github.com/AlanLyttonJones/Age-Grade-Tables).
  // oc: açık kategori standart süresi (sn), f[mesafe][yaş − 5]: 5–100 yaş katsayısı. Yaş derecesi = oc ÷ katsayı ÷ süre.
  const WMA = Object.assign({"M":{"oc":{"FastestMile":227,"Fastest5k":769,"Fastest5Mile":1264,"Fastest10k":1584,"Fastest15k":2415,"Fastest10Mile":2595,"Fastest20k":3260,"FastestHalfMarathon":3451,"Fastest30k":4980,"FastestMarathon":7235},"f":{"FastestMile":[0.599,0.6502,0.6978,0.7418,0.7822,0.819,0.8522,0.8818,0.9078,0.9302,0.949,0.966,0.983,0.9958,1,1,1,1,1,1,1,1,1,1,1,0.9977,0.9913,0.9844,0.9774,0.9705,0.9636,0.9566,0.9497,0.9427,0.9358,0.9289,0.9219,0.915,0.908,0.9011,0.8942,0.8872,0.8803,0.8733,0.8664,0.8595,0.8525,0.8456,0.8386,0.8317,0.8248,0.8178,0.8109,0.8039,0.797,0.7901,0.7831,0.7762,0.7692,0.7623,0.7554,0.7484,0.7415,0.7345,0.7274,0.7196,0.7111,0.7019,0.692,0.6814,0.6701,0.6581,0.6454,0.632,0.6179,0.6031,0.5876,0.5714,0.5545,0.5369,0.5186,0.4997,0.48,0.4596,0.4385,0.4168,0.3943,0.3711,0.3473,0.3227,0.2974,0.2715,0.2448,0.2175,0.1894,0.1607],"Fastest5k":[0.608,0.6664,0.72,0.7688,0.8128,0.852,0.8864,0.916,0.9408,0.9608,0.976,0.9864,0.9944,0.9995,1,1,1,1,1,1,1,1,1,1,1,0.9999,0.9988,0.9965,0.993,0.9883,0.9824,0.9755,0.9685,0.9615,0.9545,0.9475,0.9405,0.9335,0.9265,0.9195,0.9125,0.9055,0.8985,0.8915,0.8845,0.8775,0.8705,0.8635,0.8565,0.8495,0.8425,0.8355,0.8285,0.8215,0.8145,0.8075,0.8005,0.7935,0.7865,0.7795,0.7725,0.7655,0.7585,0.7514,0.7436,0.7353,0.7264,0.7169,0.7068,0.696,0.6847,0.6728,0.6603,0.6472,0.6334,0.6191,0.6042,0.5887,0.5726,0.5558,0.5385,0.5206,0.5021,0.483,0.4632,0.4429,0.422,0.4005,0.3784,0.3556,0.3323,0.3084,0.2839,0.2588,0.233,0.2067],"Fastest5Mile":[0.5389,0.5987,0.6543,0.7056,0.7527,0.7956,0.8342,0.8685,0.8986,0.9244,0.946,0.9633,0.9772,0.9873,0.9933,0.9978,1,1,1,1,1,1,1,1,1,1,0.9993,0.9979,0.9955,0.9924,0.9882,0.9833,0.9779,0.9719,0.9655,0.9586,0.9512,0.9439,0.9365,0.9292,0.9218,0.9145,0.9071,0.8998,0.8925,0.8851,0.8778,0.8704,0.8631,0.8557,0.8484,0.8411,0.8337,0.8264,0.819,0.8117,0.8043,0.797,0.7897,0.7823,0.775,0.7676,0.7603,0.7529,0.7453,0.7376,0.7294,0.7206,0.7111,0.701,0.6903,0.6788,0.6668,0.6541,0.6407,0.6267,0.612,0.5967,0.5808,0.5642,0.5469,0.529,0.5105,0.4913,0.4714,0.4509,0.4298,0.4081,0.3856,0.3625,0.3388,0.3144,0.2894,0.2637,0.2374,0.2104],"Fastest10k":[0.5073,0.5678,0.6243,0.6768,0.7253,0.7698,0.8103,0.8468,0.8793,0.9078,0.9323,0.9528,0.9693,0.9818,0.9903,0.9968,1,1,1,1,1,1,1,1,1,1,0.9996,0.9985,0.9967,0.9942,0.9909,0.9869,0.9822,0.9767,0.9705,0.9636,0.9561,0.9486,0.9411,0.9336,0.9261,0.9186,0.9111,0.9036,0.8961,0.8886,0.8811,0.8736,0.8661,0.8586,0.8511,0.8436,0.8361,0.8286,0.8211,0.8136,0.8061,0.7986,0.7911,0.7836,0.7761,0.7686,0.7611,0.7536,0.7461,0.7386,0.7308,0.7223,0.7131,0.7033,0.6928,0.6816,0.6697,0.6572,0.644,0.6301,0.6156,0.6004,0.5845,0.568,0.5508,0.5329,0.5143,0.4951,0.4752,0.4546,0.4334,0.4115,0.3889,0.3657,0.3418,0.3172,0.2919,0.266,0.2394,0.2121],"Fastest15k":[0.4828,0.5507,0.6138,0.6719,0.725,0.7733,0.8165,0.8548,0.8882,0.9167,0.9401,0.9587,0.9724,0.9835,0.9929,0.9985,1,1,1,1,1,1,1,1,1,1,0.9998,0.9991,0.9975,0.9952,0.9919,0.9879,0.9831,0.9775,0.971,0.9637,0.956,0.9484,0.9408,0.9331,0.9254,0.9178,0.9102,0.9025,0.8949,0.8872,0.8795,0.8719,0.8643,0.8566,0.8489,0.8413,0.8337,0.826,0.8183,0.8107,0.803,0.7954,0.7877,0.7801,0.7724,0.7647,0.7571,0.7495,0.7418,0.7341,0.7262,0.7175,0.7082,0.6981,0.6875,0.6761,0.6641,0.6513,0.6379,0.6238,0.6091,0.5937,0.5775,0.5608,0.5433,0.5251,0.5063,0.4868,0.4667,0.4458,0.4243,0.4021,0.3792,0.3557,0.3315,0.3066,0.281,0.2547,0.2278,0.2002],"Fastest10Mile":[0.4785,0.5478,0.612,0.6711,0.725,0.7739,0.8176,0.8562,0.8898,0.9182,0.9415,0.9597,0.9729,0.9838,0.9933,0.9988,1,1,1,1,1,1,1,1,1,1,0.9999,0.9992,0.9977,0.9953,0.9921,0.9881,0.9833,0.9776,0.9711,0.9637,0.956,0.9484,0.9407,0.933,0.9253,0.9176,0.91,0.9023,0.8946,0.8869,0.8793,0.8716,0.8639,0.8562,0.8486,0.8409,0.8332,0.8255,0.8178,0.8102,0.8025,0.7948,0.7871,0.7795,0.7718,0.7641,0.7564,0.7488,0.7411,0.7334,0.7254,0.7167,0.7073,0.6972,0.6866,0.6752,0.6631,0.6503,0.6369,0.6227,0.608,0.5925,0.5763,0.5595,0.542,0.5238,0.5049,0.4854,0.4652,0.4443,0.4228,0.4005,0.3776,0.354,0.3297,0.3047,0.2791,0.2527,0.2258,0.1981],"Fastest20k":[0.4653,0.5386,0.6064,0.6684,0.7248,0.7757,0.821,0.8605,0.8945,0.9229,0.9457,0.9628,0.9746,0.9848,0.9947,0.9998,1,1,1,1,1,1,1,1,1,1,1,0.9995,0.9981,0.9959,0.9927,0.9887,0.9838,0.978,0.9713,0.9638,0.956,0.9483,0.9405,0.9328,0.925,0.9172,0.9095,0.9017,0.894,0.8862,0.8784,0.8707,0.8629,0.8552,0.8474,0.8396,0.8319,0.8241,0.8164,0.8086,0.8008,0.7931,0.7853,0.7776,0.7698,0.762,0.7543,0.7465,0.7388,0.731,0.7229,0.7141,0.7047,0.6945,0.6837,0.6722,0.66,0.6472,0.6336,0.6193,0.6045,0.5889,0.5726,0.5557,0.538,0.5196,0.5007,0.481,0.4606,0.4396,0.4179,0.3954,0.3724,0.3486,0.3242,0.299,0.2732,0.2467,0.2195,0.1917],"FastestHalfMarathon":[0.4621,0.5364,0.605,0.6678,0.7248,0.7762,0.8218,0.8616,0.8957,0.9241,0.9467,0.9636,0.975,0.985,0.995,1,1,1,1,1,1,1,1,1,1,1,1,0.9996,0.9982,0.996,0.9928,0.9888,0.9839,0.9781,0.9714,0.9638,0.956,0.9483,0.9405,0.9327,0.9249,0.9171,0.9094,0.9016,0.8938,0.886,0.8782,0.8705,0.8627,0.8549,0.8471,0.8393,0.8316,0.8238,0.816,0.8082,0.8004,0.7927,0.7849,0.7771,0.7693,0.7615,0.7538,0.746,0.7382,0.7304,0.7223,0.7135,0.704,0.6938,0.683,0.6715,0.6593,0.6464,0.6328,0.6185,0.6036,0.588,0.5717,0.5547,0.537,0.5186,0.4996,0.4799,0.4595,0.4384,0.4167,0.3942,0.3711,0.3473,0.3228,0.2976,0.2718,0.2452,0.218,0.1901],"Fastest30k":[0.4516,0.522,0.5873,0.6475,0.7027,0.7528,0.7978,0.8377,0.8725,0.9023,0.9269,0.9465,0.9623,0.9764,0.9884,0.9959,0.999,1,1,1,1,1,1,1,1,1,1,0.9998,0.9991,0.998,0.9965,0.9944,0.991,0.9859,0.9791,0.9712,0.9632,0.9552,0.9472,0.9392,0.9312,0.9232,0.9152,0.9072,0.8992,0.8912,0.8832,0.8753,0.8673,0.8593,0.8513,0.8433,0.8353,0.8273,0.8193,0.8113,0.8033,0.7953,0.7873,0.7793,0.7713,0.7633,0.7554,0.7474,0.7394,0.7314,0.7232,0.7145,0.7052,0.6951,0.6844,0.6729,0.6608,0.648,0.6345,0.6202,0.6054,0.5898,0.5735,0.5565,0.5389,0.5205,0.5015,0.4817,0.4613,0.4402,0.4184,0.3959,0.3727,0.3488,0.3243,0.299,0.2731,0.2464,0.2191,0.191],"FastestMarathon":[0.4414,0.508,0.5702,0.6279,0.6812,0.7301,0.7745,0.8145,0.85,0.8811,0.9078,0.93,0.95,0.968,0.982,0.992,0.998,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0.9999,0.9979,0.9934,0.9865,0.9783,0.9701,0.9619,0.9537,0.9455,0.9373,0.9291,0.9209,0.9127,0.9045,0.8963,0.8881,0.8799,0.8717,0.8635,0.8553,0.8471,0.8389,0.8307,0.8225,0.8143,0.8061,0.7979,0.7897,0.7815,0.7733,0.7651,0.7569,0.7487,0.7405,0.7323,0.7241,0.7155,0.7063,0.6963,0.6857,0.6743,0.6623,0.6495,0.6361,0.6219,0.6071,0.5915,0.5753,0.5583,0.5407,0.5223,0.5033,0.4835,0.4631,0.4419,0.4201,0.3975,0.3743,0.3503,0.3257,0.3003,0.2743,0.2475,0.2201,0.1919]}},"F":{"oc":{"FastestMile":253,"Fastest5k":834,"Fastest5Mile":1375,"Fastest10k":1726,"Fastest15k":2629,"Fastest10Mile":2832,"Fastest20k":3557,"FastestHalfMarathon":3772,"Fastest30k":5450,"FastestMarathon":7796},"f":{"FastestMile":[0.722,0.7513,0.7792,0.8057,0.8308,0.8545,0.8768,0.8977,0.9172,0.9353,0.952,0.968,0.984,0.996,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0.9938,0.9911,0.9878,0.984,0.9797,0.9748,0.9695,0.9636,0.9573,0.9504,0.943,0.9351,0.9266,0.9177,0.9082,0.8985,0.8888,0.8791,0.8694,0.8597,0.85,0.8403,0.8306,0.8209,0.8111,0.8014,0.7917,0.782,0.7723,0.7626,0.7529,0.7432,0.7335,0.7238,0.714,0.7043,0.6946,0.6849,0.6752,0.6655,0.6558,0.6461,0.6364,0.6267,0.6168,0.6062,0.5946,0.5821,0.5686,0.5542,0.5388,0.5225,0.5053,0.4871,0.468,0.448,0.427,0.4051,0.3822,0.3584,0.3336,0.3079,0.2813,0.2537,0.2252,0.1958],"Fastest5k":[0.6903,0.7222,0.7527,0.7816,0.8091,0.8351,0.8596,0.8827,0.9042,0.9243,0.9433,0.9622,0.9811,0.9953,1,1,1,1,1,1,1,1,0.9997,0.999,0.9977,0.9959,0.9936,0.9908,0.9875,0.9836,0.9793,0.9744,0.9691,0.9632,0.9568,0.9499,0.9425,0.9346,0.9262,0.9172,0.9078,0.898,0.8883,0.8786,0.8689,0.8592,0.8495,0.8398,0.8301,0.8204,0.8107,0.8009,0.7912,0.7815,0.7718,0.7621,0.7524,0.7427,0.733,0.7233,0.7136,0.7038,0.6941,0.6844,0.6747,0.665,0.6553,0.6456,0.6359,0.6262,0.6165,0.6067,0.597,0.5868,0.5758,0.564,0.5515,0.5382,0.5242,0.5094,0.4938,0.4775,0.4604,0.4426,0.424,0.4046,0.3845,0.3636,0.3419,0.3195,0.2964,0.2725,0.2478,0.2223,0.1961,0.1692],"Fastest5Mile":[0.6867,0.7195,0.7507,0.7801,0.8078,0.8339,0.8581,0.8807,0.9016,0.9207,0.9383,0.9552,0.9721,0.9862,0.9945,0.9986,1,1,1,1,1,1,0.9999,0.9995,0.9987,0.9973,0.9955,0.9933,0.9906,0.9874,0.9837,0.9795,0.975,0.9699,0.9644,0.9584,0.952,0.9451,0.9377,0.9298,0.9215,0.9128,0.9038,0.8945,0.8848,0.875,0.8652,0.8552,0.8454,0.8356,0.8257,0.8158,0.8059,0.7961,0.7862,0.7763,0.7665,0.7566,0.7467,0.7369,0.727,0.7171,0.7072,0.6974,0.6875,0.6776,0.6678,0.6579,0.6481,0.6382,0.6283,0.6182,0.6075,0.5962,0.5841,0.5712,0.5576,0.5432,0.5281,0.5122,0.4955,0.4781,0.4599,0.441,0.4213,0.4008,0.3796,0.3576,0.3349,0.3114,0.2871,0.2621,0.2363,0.2098,0.1825,0.1544],"Fastest10k":[0.685,0.7183,0.7498,0.7794,0.8072,0.8333,0.8574,0.8798,0.9004,0.9191,0.936,0.952,0.968,0.982,0.992,0.998,1,1,1,1,1,1,1,0.9998,0.9991,0.998,0.9964,0.9944,0.992,0.9891,0.9857,0.9819,0.9777,0.973,0.9679,0.9623,0.9563,0.9499,0.9429,0.9356,0.9278,0.9195,0.9109,0.9017,0.8921,0.8822,0.8723,0.8623,0.8524,0.8425,0.8325,0.8226,0.8126,0.8027,0.7928,0.7828,0.7729,0.7629,0.753,0.7431,0.7331,0.7232,0.7132,0.7033,0.6934,0.6834,0.6735,0.6635,0.6536,0.6437,0.6337,0.6234,0.6123,0.6005,0.5879,0.5745,0.5604,0.5455,0.5299,0.5135,0.4963,0.4784,0.4597,0.4403,0.4201,0.3991,0.3774,0.3549,0.3317,0.3077,0.2829,0.2574,0.2311,0.2041,0.1763,0.1477],"Fastest15k":[0.6432,0.6798,0.7144,0.7471,0.7779,0.8068,0.8337,0.8586,0.8817,0.9028,0.9219,0.9401,0.9582,0.9744,0.9866,0.9947,0.9989,1,1,1,1,1,1,0.9998,0.9991,0.9979,0.9963,0.9942,0.9917,0.9887,0.9853,0.9814,0.977,0.9721,0.9669,0.9611,0.9549,0.9482,0.9411,0.9335,0.9254,0.9169,0.908,0.8985,0.8886,0.8785,0.8683,0.8581,0.8479,0.8378,0.8276,0.8175,0.8073,0.7972,0.787,0.7768,0.7667,0.7565,0.7463,0.7362,0.726,0.7159,0.7057,0.6955,0.6854,0.6752,0.665,0.6549,0.6447,0.6346,0.6244,0.6139,0.6026,0.5906,0.5777,0.5641,0.5497,0.5345,0.5186,0.5019,0.4843,0.466,0.4469,0.427,0.4064,0.385,0.3627,0.3397,0.316,0.2915,0.2661,0.24,0.2131,0.1854,0.1569,0.1277],"Fastest10Mile":[0.6359,0.6731,0.7083,0.7415,0.7728,0.8022,0.8295,0.8549,0.8784,0.8999,0.9194,0.938,0.9565,0.9731,0.9856,0.9942,0.9987,1,1,1,1,1,1,0.9998,0.9991,0.9979,0.9963,0.9942,0.9917,0.9887,0.9852,0.9813,0.9769,0.972,0.9667,0.9609,0.9546,0.9479,0.9407,0.9331,0.925,0.9164,0.9075,0.8979,0.888,0.8778,0.8676,0.8574,0.8472,0.837,0.8268,0.8166,0.8064,0.7962,0.786,0.7758,0.7656,0.7554,0.7452,0.735,0.7248,0.7146,0.7043,0.6942,0.684,0.6738,0.6636,0.6534,0.6431,0.633,0.6227,0.6122,0.601,0.5888,0.576,0.5623,0.5478,0.5326,0.5166,0.4999,0.4822,0.4639,0.4447,0.4247,0.404,0.3825,0.3602,0.3371,0.3133,0.2886,0.2631,0.2369,0.2099,0.1821,0.1535,0.1242],"Fastest20k":[0.6135,0.6525,0.6894,0.7243,0.7572,0.788,0.8168,0.8436,0.8684,0.8912,0.9119,0.9316,0.9513,0.969,0.9827,0.9924,0.9981,1,1,1,1,1,1,0.9998,0.9991,0.9979,0.9962,0.9941,0.9915,0.9885,0.985,0.981,0.9765,0.9715,0.9661,0.9603,0.9539,0.947,0.9397,0.932,0.9237,0.915,0.9059,0.8962,0.8861,0.8758,0.8654,0.8552,0.8448,0.8345,0.8241,0.8139,0.8035,0.7932,0.7829,0.7726,0.7622,0.7519,0.7416,0.7313,0.7209,0.7107,0.7003,0.69,0.6797,0.6694,0.659,0.6487,0.6384,0.6281,0.6177,0.6072,0.5958,0.5835,0.5705,0.5568,0.5421,0.5267,0.5106,0.4936,0.4758,0.4572,0.4379,0.4176,0.3967,0.375,0.3523,0.329,0.3049,0.2799,0.2541,0.2276,0.2003,0.1721,0.1432,0.1134],"FastestHalfMarathon":[0.608,0.6474,0.6847,0.72,0.7533,0.7845,0.8137,0.8408,0.8659,0.889,0.91,0.93,0.95,0.968,0.982,0.992,0.998,1,1,1,1,1,1,0.9998,0.9991,0.9979,0.9962,0.9941,0.9915,0.9884,0.9849,0.9809,0.9764,0.9714,0.966,0.9601,0.9537,0.9468,0.9395,0.9317,0.9234,0.9147,0.9055,0.8958,0.8856,0.8753,0.8649,0.8546,0.8442,0.8339,0.8235,0.8132,0.8028,0.7925,0.7821,0.7718,0.7614,0.7511,0.7407,0.7304,0.72,0.7097,0.6993,0.689,0.6786,0.6683,0.6579,0.6476,0.6372,0.6269,0.6165,0.6059,0.5945,0.5822,0.5692,0.5554,0.5407,0.5253,0.5091,0.4921,0.4742,0.4556,0.4362,0.4159,0.3949,0.3731,0.3504,0.327,0.3028,0.2778,0.2519,0.2253,0.1979,0.1696,0.1406,0.1108],"Fastest30k":[0.5737,0.6169,0.6575,0.6955,0.731,0.7638,0.7941,0.8218,0.8469,0.8695,0.8894,0.9081,0.9268,0.9445,0.9602,0.9734,0.9832,0.9899,0.9943,0.9975,0.9994,1,1,0.9998,0.9992,0.9981,0.9966,0.9947,0.9924,0.9896,0.9864,0.9828,0.9788,0.9743,0.9694,0.9641,0.9584,0.9522,0.9456,0.9386,0.9311,0.9233,0.915,0.9063,0.8971,0.8877,0.8781,0.8683,0.8583,0.8481,0.8377,0.8272,0.8165,0.8058,0.7951,0.7843,0.7736,0.7629,0.7522,0.7415,0.7308,0.7201,0.7094,0.6986,0.6879,0.6772,0.6665,0.6558,0.6451,0.6342,0.6228,0.611,0.5984,0.5848,0.5706,0.5556,0.5396,0.523,0.5055,0.4873,0.4682,0.4483,0.4277,0.4062,0.384,0.3609,0.337,0.3124,0.2869,0.2607,0.2336,0.2057,0.1771,0.1476,0.1173,0.0863],"FastestMarathon":[0.5405,0.5874,0.6311,0.6718,0.7093,0.7438,0.7751,0.8034,0.8285,0.8506,0.8695,0.8869,0.9043,0.9217,0.9391,0.9553,0.9689,0.9801,0.9888,0.995,0.9988,1,1,0.9998,0.9992,0.9983,0.997,0.9953,0.9932,0.9907,0.9879,0.9847,0.9811,0.9771,0.9727,0.968,0.9629,0.9574,0.9515,0.9453,0.9386,0.9316,0.9242,0.9165,0.9083,0.8998,0.8909,0.8816,0.872,0.8619,0.8515,0.8407,0.8297,0.8186,0.8076,0.7965,0.7854,0.7744,0.7633,0.7523,0.7412,0.7301,0.7191,0.708,0.697,0.6859,0.6748,0.6638,0.6527,0.6413,0.629,0.6159,0.6021,0.5874,0.572,0.5557,0.5386,0.5208,0.5021,0.4827,0.4624,0.4413,0.4195,0.3968,0.3734,0.3491,0.324,0.2982,0.2715,0.2441,0.2158,0.1867,0.1569,0.1262,0.0948,0.0625]}}}, { ver: '2025-07-27' });
  function ageGrade(k, sec, age, female) {
    const T = WMA[female ? 'F' : 'M']; if (!T.oc[k] || !(sec > 0) || !(age >= 5 && age <= 100)) return null;
    return T.oc[k] / T.f[k][clamp(Math.round(age), 5, 100) - 5] / sec * 100;
  }
  // Sınıf bantları: S+ … B WMA'nın resmi basamakları (90/80/70/60), C–F aynı 10 puanlık adımın K.A.U uzatması
  const BANDS = [[90, 'S+'], [80, 'S'], [70, 'A'], [60, 'B'], [50, 'C'], [40, 'D'], [30, 'E'], [-1, 'F']];
  const gradeOf = p => p == null ? null : BANDS.find(b => p >= b[0])[1];
  // 7.3 FRIEND (Kaminsky ve ark. 2015, koşu bandı VO2max, ml/kg/dk) yüzdelikleri 10/25/50/75/90. Yalnız ikincil kaynakla doğrulanabilen
  // 20–29 ve 30–39 yaş grupları; diğer yaşlarda sınıf verilmez. VDOT laboratuvar ölçümü değil: sonuç "yaklaşık".
  const FRIEND = { M: { 20: [32.1, 40.1, 48.0, 55.2, 61.8], 30: [30.2, 35.9, 42.4, 49.2, 56.5] }, F: { 20: [23.9, 30.5, 37.6, 44.7, 51.3], 30: [20.9, 25.3, 30.2, 36.1, 41.4] } };
  const FP = [10, 25, 50, 75, 90];
  function friendPct(v, age, female) {
    const row = friendRow(age, female); if (!row || !(v > 0)) return null;
    if (v <= row[0]) return { p: 10 * v / row[0], lo: true }; if (v >= row[4]) return { p: 90, hi: true };
    for (let i = 1; i < 5; i++) if (v <= row[i]) return { p: FP[i - 1] + (v - row[i - 1]) / (row[i] - row[i - 1]) * (FP[i] - FP[i - 1]) };
  }
  const FBANDS = [[90, 'S'], [75, 'A'], [50, 'B'], [25, 'C'], [10, 'D'], [-1, 'E']], friendGrade = q => !q ? null : FBANDS.find(b => q.p >= b[0])[1];
  // Grupların ortası 25 ve 35 yaştır, arası orantıyla: grup sınırında (29 → 30) harf bir yılbaşında bir basamak atlıyordu
  const friendRow = (age, female) => { if (!(age >= 20 && age < 40)) return undefined; const T = FRIEND[female ? 'F' : 'M'], w = clamp((age - 25) / 10, 0, 1); return T[20].map((x, i) => x + w * (T[30][i] - x)); }; // FP yüzdeliklerinin VO2max'ı: D, C, B, A, S'nin başladığı yer
  // Verimlilik derecesinin ölçütü: yaş ve cinsiyetine göre dünya düzeyindeki koşucunun, nabız aralığının FAIR_X kadarını kullanırken hızı (m/s).
  // VO2max'ı WMA 10K standart süresinden (Daniels). Nabız payı → oksijen payı: %HRR = 1,5 + 1,03 × %VO2R (Swain 1998, koşu bandı, 50 kişi, r 0,99); dinlenirken VO2 3,5.
  // %75: birinci laktat eşiğinin ortalama yeri (165 amatör koşucuda aralığın %73 ± 6,5'i, Nuuttila 2025) ve çoğu koşunun geçtiği nabız.
  const FAIR_X = 0.75;
  function fairStd(age, female) {
    const T = WMA[female ? 'F' : 'M'], k = 'Fastest10k'; if (!(age >= 5 && age <= 100)) return null;
    const V = vdot(DIST[k], T.oc[k] / T.f[k][Math.round(age) - 5]); return vAtVO2(3.5 + (FAIR_X - 0.015) / 1.03 * (V - 3.5));
  }

  // Stat puanlarının ölçütü: yaş ve cinsiyetten bağımsız tek dünya düzeyi (WMA açık erkek). Oyundaki gibi herkes aynı ölçekte (Kerem, 1 Oca 2027); yaşı ve cinsiyeti harf dereceleri hesaba katar.
  // Bir saat taşınabilen dünya düzeyi hız; f: yaş katsayısı (Eşik puanında yok, harfinde var)
  const hourStd = (T, f) => hourV(vdot(20000, T.oc.Fastest20k / f), 20000, 0), hourStdAt = (age, female) => { const T = WMA[female ? 'F' : 'M']; return age >= 5 && age <= 100 ? hourStd(T, T.f.Fastest20k[Math.round(age) - 5]) : null; };
  const STD = (t => ({ t5: t.Fastest5k, t10: t.Fastest10k, tM: t.FastestMarathon, vHour: hourStd(WMA.M, 1), vFair: fairStd(28, false) }))(WMA.M.oc);

  // ---- Aynı yolu kaç kez koştuysan o kadar ölçüm ----
  // GPS mesafesi saniyelik noktaların arasının toplamıdır: aynı 2 km her koşuda ±7 m kadar başka çıkar. Aynı bölümden geçen koşuların ölçtüğü uzunlukların ortancası bu oynamayı azaltır.
  // Çizgileri ortalamak yerine uzunluklar karşılaştırılır: ortalama çizgi köşeleri keser ve mesafeyi kısaltır, ortanca uzunluk genel ölçüyü kaydırmaz.
  // iz: koşunun ~20 m'de bir noktası, yazı olarak (1e-5 derece, dm, sn; cizgi/decode ile aynı sayı biçimi)
  const sayiYaz = d => { let v = d < 0 ? ~(d << 1) : d << 1, r = ''; while (v >= 32) { r += String.fromCharCode((32 | v & 31) + 63); v >>= 5; } return r + String.fromCharCode(v + 63); };
  function izYaz(s) {
    const P = s.location, D = s.distance, T = s.time, n = P ? P.length : 0; if (n < 60 || !D || D.length !== n || (T[n - 1] - T[0]) / n > 3) return ''; // seyrek kayıtta bölüm uzunluğu ölçülemez
    let o = '', e = [0, 0, 0, 0], son = -1; const yaz = i => { const q = [Math.round(P[i][0] * 1e5), Math.round(P[i][1] * 1e5), Math.round((D[i] - D[0]) * 10), Math.round(T[i] - T[0])]; q.forEach((x, k) => o += sayiYaz(x - e[k])); e = q; son = i; };
    for (let i = 0; i < n; i++) if (son < 0 || i === n - 1 || D[i] - D[son] >= 20 || T[i] - T[son] >= 15) yaz(i);
    return o;
  }
  function izOku(str) { const e = [0, 0, 0, 0], P = [], D = [], T = []; let i = 0;
    while (i < str.length) { for (let k = 0; k < 4; k++) { let b, s = 0, r = 0; do { b = str.charCodeAt(i++) - 63; r |= (b & 31) << s; s += 5; } while (b >= 32); e[k] += r & 1 ? ~(r >> 1) : r >> 1; } P.push([e[0] / 1e5, e[1] / 1e5]); D.push(e[2] / 10); T.push(e[3]); }
    return { P, D, T }; }
  const IZ_R = 12, IZ_C = 20, IZ_AD = 10, IZ_W = 6, IZ_EN = 20, IZ_MIN = 3, IZ_KM = 6371008.8 * Math.PI / 180; // yana uzaklık, kare, durak aralığı (m), bölüm ±6 durak, en çok koşu, en az geçiş
  const izBant = p => Math.round(p[0]), izXY = (p, b) => [p[1] * IZ_KM * Math.cos(b * Math.PI / 180), p[0] * IZ_KM], izKare = (x, y) => Math.floor(x / IZ_C) * 1e7 + Math.floor(y / IZ_C);
  // tracks: [[kimlik, izOku(...)]]. Dönen dizin bütün koşuların parçalarını 20 m'lik karelerde, koşu koşu tutar
  function rotaAg(tracks) {
    const B = new Map(); tracks.forEach(([id, z]) => { if (!z.P.length) return; const b = izBant(z.P[0]); let G = B.get(b); if (!G) B.set(b, G = new Map()); let q = izXY(z.P[0], b);
      for (let i = 1; i < z.P.length; i++) { const w = izXY(z.P[i], b), dx = w[0] - q[0], dy = w[1] - q[1], l = Math.hypot(dx, dy), du = z.D[i] - z.D[i - 1];
        if (l > 0 && du < 100) { const k = Math.ceil(l / 10); for (let j = 0; j < k; j++) { const x = q[0] + dx * j / k, y = q[1] + dy * j / k, c = izKare(x + dx / k / 2, y + dy / k / 2); let g = G.get(c), h; if (!g) G.set(c, g = new Map()); if (!(h = g.get(id))) g.set(id, h = []); h.push([id, x, y, dx / k, dy / k, z.D[i - 1] + du * j / k, du / k, l / k]); } }
        q = w; } });
    return B;
  }
  // Koşunun düzeltmesi: k[i] = ilk i×100 metrede eklenecek desimetre; pay: düzeltilen bölümün payı. Yeterli geçiş yoksa null
  function rotaOlc(id, z, B) {
    const P = z.P, D = z.D, n = P.length, b = n && izBant(P[0]), G = n && B.get(b), S = [], X = [], say = new Map(), gor = new Set(); if (!G) return null;
    for (let i = 1, k = 0, a = izXY(P[0], b); i < n; i++) { const c = izXY(P[i], b); while (D[i] > D[i - 1] && k * IZ_AD <= D[i]) { const t = (k * IZ_AD - D[i - 1]) / (D[i] - D[i - 1]); S.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]); k++; } a = c; }
    const m = S.length; if (m < 2 * IZ_W + 2) return null;
    // yolu en çok paylaşan 20 koşu baştan seçilir: hep aynı yolda yüzlerce koşu olunca hesap telefonu dondurmasın
    for (const p of S) { const c = izKare(p[0], p[1]); if (gor.has(c)) continue; gor.add(c); for (const q of (G.get(c) || new Map()).keys()) if (q !== id) say.set(q, (say.get(q) || 0) + 1); }
    const ok = [...say].sort((x, y) => y[1] - x[1]).slice(0, IZ_EN).map(x => x[0]);
    // her durakta koşu yönüne dik doğruyu kesen geçişler: hangi koşu, hangi yönde, kendi yolunun kaçıncı metresinde
    for (let i = 0; i < m; i++) { const p = S[i], u = S[Math.max(0, i - 1)], w = S[Math.min(m - 1, i + 1)], o = new Map(); X.push(o); let ux = w[0] - u[0], uy = w[1] - u[1]; const l = Math.hypot(ux, uy); if (l < IZ_AD / 2) continue; ux /= l; uy /= l;
      for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) { const g = G.get(izKare(p[0] + x * IZ_C, p[1] + y * IZ_C)); if (g) for (const r of ok) for (const q of g.get(r) || []) { const c = q[3] * ux + q[4] * uy; if (!(Math.abs(c) > 0.64 * q[7])) continue; // 50 dereceden çok ayrılan yol başka yoldur
        const t = ((p[0] - q[1]) * ux + (p[1] - q[2]) * uy) / c; if (t < 0 || t >= 1 || Math.hypot(q[1] + t * q[3] - p[0], q[2] + t * q[4] - p[1]) > IZ_R) continue; if (!o.has(r)) o.set(r, []); o.get(r).push([c > 0 ? 1 : -1, q[5] + t * q[6]]); } } }
    const L = 2 * IZ_W * IZ_AD, top = new Array(m).fill(0), kac = new Array(m).fill(0);
    for (let i = IZ_W; i < m - IZ_W; i++) { const v = new Set(), oy = [1]; // bölümün iki ucundan ve ortasından aynı yönde geçen koşular; pistte her tur ayrı oydur
      for (const [r, a] of X[i - IZ_W]) for (const [s, u] of a) for (const [s2, u2] of X[i + IZ_W].get(r) || []) { if (s !== s2) continue; const o = (u2 - u) * s / L; if (!(o > 0.8 && o < 1.25) || !(X[i].get(r) || []).some(q => q[0] === s && (q[1] - u) * (u2 - q[1]) > 0)) continue; v.add(r + (s > 0 ? '+' : '-')); oy.push(o); }
      if (v.size < IZ_MIN) continue; const a = oy.sort((x, y) => x - y), h = a.length >> 1, o = a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2; for (let j = i - IZ_W; j < i + IZ_W; j++) { top[j] += o; kac[j]++; } }
    if (!kac.some(x => x)) return null; const k = [0]; let ek = 0; for (let j = 0; j < m; j++) { if (kac[j]) ek += IZ_AD * (top[j] / kac[j] - 1); if ((j + 1) * IZ_AD % 100 === 0) k.push(Math.round(ek * 10)); } if (m % 10) k.push(Math.round(k.at(-1) + (ek * 10 - k.at(-1)) / (m % 10 / 10)));
    return { k, pay: kac.filter(x => x).length / m };
  }
  // Düzeltmeyi bir mesafe dizisine uygular; her kayıtta (ekranda açılan koşu, iz, rekor) aynı sonuç çıkar
  const rotaEk = (k, d) => { const x = Math.min(k.length - 1, d / 100), i = Math.min(k.length - 2, Math.floor(x)); return (k[i] + (k[i + 1] - k[i]) * (x - i)) / 10; };
  const rotaKoy = (D, k) => k ? D.map(d => d + rotaEk(k, d - D[0])) : D;
  const rotaHiz = (V, D, k) => V.map((v, i) => { const d = D[i] - D[0], a = Math.max(0, d - 50), b = Math.min((k.length - 1) * 100, d + 50); return b > a ? v * (1 + (rotaEk(k, b) - rotaEk(k, a)) / (b - a)) : v; });

  const api = { izYaz, izOku, rotaAg, rotaOlc, rotaKoy, rotaHiz, broken, mixed, pathSamples,samePath,pieces,scaledPath,EASY_MAX, WMA, ageGrade, BANDS, gradeOf, FRIEND, FBANDS, friendRow, friendPct, friendGrade, FAIR_X, fairStd, DIST, clamp, vo2, pct, vdot, vAtVO2, danielsTime, linreg, linreg2, looMAE, intervals, criticalSpeed, MLSS_FRAC, frielWindow, hrZones, zoneRows, paceZones, trimp, loadSeries, enduranceSlope, predictTime, puan, kok, UST, hourV, hourStdAt, STD, wind2m, rho, cost, ETA, speedUnderWind, effortEquivalent, decode, segments, windRoute, COMPASS_EN, compassDeg, zoneTime, decoupling, kmSplits, streamKind, strapFault, events };
  if (typeof module !== 'undefined') module.exports = api; else root.RM = api;
})(this);

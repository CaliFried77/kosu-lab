// Sentetik sağlık verisi testi: dinlenik nabzı, uykusu ve bunların koşu nabzına etkisi BİLİNEN koşucular üretilir;
// coach.wellness bu etkileri geri buluyor mu, etkisi olmayan koşucuda yalancı "anlamlı" sonuç az mı?
// Çalıştır: node test/well.js   (kaynak: KOSU_SRC ya da ../app)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js'), RM = global.RM;
const DAY = 864e5;
let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, gauss = s => { let u = 0; for (let i = 0; i < 12; i++) u += rnd(); return (u - 6) * s; };
const ymd = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const NOW = new Date(2026, 11, 10, 23, 0).getTime();

// fx: {m1, m2}: ertesi / ikinci sabah nabız artışı (atım / 100 TRIMP); sl: uyku 1 saat azalınca koşu nabzı artışı; rh: sabah nabzı 1 atım
// yüksekken koşu nabzı artışı; night: koşu gecesi uyku farkı (saat). İsteğe bağlı: late: koşu 1 saat geç bitince o gecenin uyku farkı (saat, 21:00'e göre);
// sr: 1 saat az uyuyunca dinlenik nabız artışı; we: hafta sonu fazla uyku (saat); sd: uykunun gecelik oynaması (saat)
function athlete(s, fx) {
  seed = s; const L = 172, M = 192, rest = 50, V = 45, vT = RM.vAtVO2(0.88 * V), vE = RM.vAtVO2(0.68 * V), hrAt = v => 0.80 * L + (v - vE) / (vT - vE) * 0.20 * L;
  const runs = [], perf = {}, days = [], extra = new Map(), ran = new Set();
  const day0 = new Date(NOW); day0.setHours(0, 0, 0, 0);
  // önce koşu günleri ve yükleri
  const plan = []; for (let d = 365; d > 0; d -= 2 + Math.floor(rnd() * 4)) plan.push(d);
  const trimp = new Map();
  for (const d of plan) { const v = rnd() < 0.35 ? vT * (0.97 + rnd() * 0.03) : vE * (0.95 + rnd() * 0.1), dist = 6000 + rnd() * 9000; trimp.set(d, { v, dist, h: fx.late != null ? 17.5 + rnd() * 5.5 : 21.5 }); ran.add(d); }
  // sabahlar (gün d = d gün önce; o günün sabahı d'nin önceki gecesinden sonra)
  const rh = new Map(), sl = new Map();
  for (let d = 365; d >= 0; d--) {
    const t = day0.getTime() - d * DAY + 8 * 36e5;
    let r = rest + gauss(1.5), z = 7 + gauss(fx.sd || 0.7) + (ran.has(d + 1) ? fx.night : 0) + (fx.we && [0, 6].includes(new Date(t).getDay()) ? fx.we : 0);
    if (fx.late && trimp.has(d + 1)) { const p = trimp.get(d + 1); z += fx.late * (p.h + p.dist / p.v / 3600 - 21); }
    r -= (fx.sr || 0) * (z - 7);
    for (const [k, j] of [[d + 1, 'm1'], [d + 2, 'm2']]) if (trimp.has(k)) { const p = trimp.get(k), tr = RM.trimp(p.dist / p.v / 60, hrAt(p.v), rest, M, true); r += fx[j] * tr / 100; }
    rh.set(d, r); sl.set(d, z); days.push({ d: ymd(t), rhr: Math.round(r), sl: Math.round(z * 100) / 100 });
  }
  let id = 1;
  for (const d of plan) {
    const { v, dist, h } = trimp.get(d), t = day0.getTime() - d * DAY + h * 36e5, time = Math.round(dist / v);
    const hr = hrAt(v) - fx.sl * (sl.get(d) - 7) + fx.rh * (rh.get(d) - rest) + gauss(2);
    const r = { id: String(id++), t, dist, time, v, name: 'Run', sport: 'Run', wx: null }; runs.push(r); perf[r.id] = { hr, mx: Math.min(M, hr + 6), be: {}, v: 2 };
  }
  return { D: { runs, perf, lt: {} }, H: { days }, rest };
}
const fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
// 1) etkili koşucu
{
  const { D, H, rest } = athlete(7, { m1: 4, m2: 1.5, sl: 2.5, rh: 0.8, night: -0.5 });
  const A = C.analyze(D, { rest, max: 192 }, NOW), W = C.wellness(H, A, NOW);
  const P = W.resp, hard = P.hard.j[1].m, Lh = P.hard.L, exp1 = 4 * Lh * A.lu / 100; // etki ham TRIMP başına; uygulama yükü eşikte 1 saat = 100 ölçeğinde (A.lu)
  console.log({ rest: W.rest, base: +W.rhr.base.toFixed(1), resp: { n: P.n, rt: P.rt, hard1: +hard.toFixed(2), exp1: +exp1.toFixed(2), hard2: +P.hard.j[2].m.toFixed(2), slope: +(P.fit.b * 100 / A.lu).toFixed(2) }, perf: { sleep: [+W.perf.sleep.b.toFixed(2), W.perf.sleep.sig], rhr: [+W.perf.rhr.b.toFixed(2), W.perf.rhr.sig] }, night: +W.night.d.toFixed(2) });
  chk('dinlenik nabız normali ±1', Math.abs(W.rhr.base - 50 - 0.0) < 1.5, W.rhr.base);
  chk('ertesi sabah artışı ±%35', Math.abs(hard / exp1 - 1) < 0.35, hard.toFixed(2) + ' / ' + exp1.toFixed(2));
  chk('yük eğimi 4/100 TRIMP ±1,2', Math.abs(P.fit.b * 100 / A.lu - 4) < 1.2, (P.fit.b * 100 / A.lu).toFixed(2));
  chk('toparlanma süresi 2–3 sabah', P.rt >= 2 && P.rt <= 3, P.rt);
  chk('uyku etkisi −2,5 ±1,2 ve anlamlı', Math.abs(W.perf.sleep.b + 2.5) < 1.2 && W.perf.sleep.sig, W.perf.sleep.b.toFixed(2));
  chk('sabah nabzı etkisi 0,8 ±0,4 ve anlamlı', Math.abs(W.perf.rhr.b - 0.8) < 0.4 && W.perf.rhr.sig, W.perf.rhr.b.toFixed(2));
  chk('koşu gecesi −0,5 sa ±0,25', Math.abs(W.night.d + 0.5) < 0.25 && Math.abs(W.night.d) > W.night.ci, W.night.d.toFixed(2));
  A.rec = W; const tp = C.topics(A, null, null, {}).map(x => x.k); chk('antrenör konularında uyku etkisi var', tp.includes('Uyku etkisi'), tp.join(','));
}
// 2) etkisiz koşucular: yalancı anlamlılık oranı (%95 aralık → beklenen ~%5)
{
  let fp = 0, n = 0, rt1 = 0, fp2 = 0, n2 = 0;
  for (let s = 20; s < 50; s++) {
    const { D, H, rest } = athlete(s, { m1: 0, m2: 0, sl: 0, rh: 0, night: 0 });
    const A = C.analyze(D, { rest, max: 192 }, NOW), W = C.wellness(H, A, NOW);
    for (const c of [W.perf.sleep, W.perf.rhr]) { n++; if (c.sig) fp++; }
    for (const c of [W.perf.sleep3, W.dose]) { n2++; if (c.sig) fp2++; }
    if (Math.abs(W.night.d) > W.night.ci) fp++, n++; else n++;
    if (W.resp.rt === 1) rt1++;
  }
  for (let s = 60; s < 90; s++) { const { D, H, rest } = athlete(s, { m1: 0, m2: 0, sl: 0, rh: 0, night: 0, late: 0 }), W = C.wellness(H, C.analyze(D, { rest, max: 192 }, NOW), NOW); n2 += 3; fp2 += W.late.sig + W.late.sigL + W.sleep.week.sig; }
  console.log({ yalanciAnlamli: fp + '/' + n, uykuYalanci: fp2 + '/' + n2, rtBir: rt1 + '/30' });
  chk('yeni uyku analizlerinde yalancı anlamlılık ≤ %9', fp2 / n2 <= 0.09, fp2 + '/' + n2);
  chk('yalancı anlamlılık ≤ %10', fp / n <= 0.1, fp + '/' + n);
  chk('etkisizde toparlanma süresi çoğunlukla 1', rt1 >= 25, rt1 + '/30');
}
// 2b) uyku analizleri: geç biten koşu, uykunun dinlenik nabza etkisi, hafta sonu, düzen
{
  const { D, H, rest } = athlete(9, { m1: 2, m2: 0.5, sl: 0, rh: 0, night: 0, late: -0.3, sr: 1.2, we: 1, sd: 0.8 });
  const A = C.analyze(D, { rest, max: 192 }, NOW), W = C.wellness(H, A, NOW), E = W.late, Q = W.dose, G = W.sleep;
  console.log({ late: [+E.b.toFixed(1), +E.ci.toFixed(1)], yuk: [+E.bL.toFixed(1), E.sigL], bins: E.bins.map(b => b.n + ':' + (b.m == null ? '–' : b.m.toFixed(0))).join(' '), dose: [+Q.b.toFixed(2), Q.n, Q.sig], hs: +G.week.d.toFixed(2), sd: +G.reg.sd.toFixed(0) });
  chk('geç bitiş −18 dk/saat ±8 ve anlamlı', Math.abs(E.b + 18) < 8 && E.sig, E.b);
  chk('yüke bağlı etki yok (yalancı değil)', !E.sigL, E.bL);
  chk('uyku → dinlenik nabız −1,2 atım/saat ±0,4 ve anlamlı', Math.abs(Q.b + 1.2) < 0.4 && Q.sig, Q.b);
  chk('kısa gecelerin ertesinde nabız uzunlardan yüksek', Q.bins[0].m > Q.bins[3].m);
  chk('hafta sonu +1 saat ±0,45 ve anlamlı', Math.abs(G.week.d - 1) < 0.45 && G.week.sig, G.week.d);
  const s60 = H.days.slice(-60).map(x => x.sl), m = s60.reduce((a, b) => a + b) / 60; chk('oynama = 60 gecenin SD\'si', Math.abs(G.reg.sd - 60 * Math.sqrt(s60.reduce((a, v) => a + (v - m) ** 2, 0) / 59)) < 0.01, G.reg.sd);
  chk('takvim: 56 gece, pazartesiyle başlar, bugün içinde', G.grid.length === 56 && new Date(G.grid[0].t).getDay() === 1 && G.grid.some(x => x.k === C.lday(NOW) && x.v != null));
  A.rec = W; const tp = C.topics(A, null, null, {}).map(x => x.k); chk('antrenör konularında geç koşu ve uyku–nabız var, koşu gecesi ayrıca yok', tp.includes('Geç koşu') && tp.includes('Uyku ve nabız') && !tp.includes('Koşu gecesi'), tp.join(','));
}
// uyku borcu: günlük formül, modelin saatlik diferansiyel denklemini izliyor mu? (Ramakrishnan 2016: uyanık (1 − B)/7g, uykuda (−2 − B)/7g, alt sınır −0,11)
{
  const sl = Array.from({ length: 120 }, () => Math.max(3, Math.min(10, 6.8 + gauss(1.1)))), days = sl.map((x, i) => ({ d: ymd(NOW - (119 - i) * DAY), sl: x })), B = C.wellness({ days }, null, NOW).sleep.debt;
  let b = (8 - sl.slice(0, 14).reduce((a, x) => a + x) / 14) / 8, mx = 0; const K = 8 / (1 - Math.exp(-1 / 7)), dt = 1 / 240, last = [];
  for (const x of sl) { for (let h = 0; h < 24; h += 0.1) b = Math.max(-0.11, b + ((h < 24 - x ? 1 : -2) - b) / 7 * dt); last.push(b * K); }
  B.series.forEach((q, i) => mx = Math.max(mx, Math.abs(q.v - last[last.length - B.series.length + i]))); // gün içi sıra (önce uyanık, sonra uyku) sabit bir kayma yapar
  const kay = B.series.reduce((s, q, i) => s + q.v - last[last.length - B.series.length + i], 0) / B.series.length, art = Math.max(...B.series.map((q, i) => Math.abs(q.v - last[last.length - B.series.length + i] - kay)));
  console.log({ borc: +B.now.toFixed(1), kayma: +kay.toFixed(2), artik: +art.toFixed(2), enCok: +mx.toFixed(2) });
  chk('borç modeli izliyor: sabit kayma dışında ≤ 1 saat', art < 1, art);
  const sabit = h => C.wellness({ days: sl.map((_, i) => ({ d: ymd(NOW - (119 - i) * DAY), sl: h })) }, null, NOW).sleep.debt;
  chk('hep 7 saat: 7,5 saat borç, düşük sınırı', Math.abs(sabit(7).now - 7.51) < 0.01 && sabit(7).st === 0, sabit(7).now);
  chk('hep 6 saat: 15 saat borç', Math.abs(sabit(6).now - 15.02) < 0.01 && sabit(6).st === 1, sabit(6).now);
  chk('hep 8 saat: borç yok; 10 saat: alt sınır', Math.abs(sabit(8).now) < 1e-9 && Math.abs(sabit(10).now + 6.61) < 0.01, sabit(10).now);
  const b5 = sabit(5); chk('her gece 8 saatle söylenen gecede sınırın altına iner', b5.now * Math.exp(-b5.nights / 7) <= b5.ok && b5.now * Math.exp(-(b5.nights - 1) / 7) > b5.ok, b5.nights);
  const bos = C.wellness({ days: days.filter((_, i) => i !== 110) }, null, NOW).sleep.debt; chk('ölçülmeyen gecede borç aynı kalır', bos.series.at(-10).v === bos.series.at(-11).v);
}
// 3) uç durumlar: boş, tek gün, yalnız uyku
chk('boş veri null', C.wellness(null) === null && C.wellness({ days: [] }) === null);
{ const W = C.wellness({ days: [{ d: ymd(NOW), sl: 7.2 }] }, null, NOW); chk('yalnız uyku çalışır', W && W.sleep && W.sleep.h === 7.2 && !W.rhr); }
{ const W = C.wellness({ days: [{ d: ymd(NOW - DAY), rhr: 70 }] }, null, NOW); chk('tek sabah: normal yok, uyarı yok', W && W.rhr.base == null && W.level === 0); }
{ const W = C.wellness({ days: [{ d: ymd(NOW - DAY), rhr: 50 }, { d: ymd(NOW), rhr: 70, gi: [[9, 70]] }] }, null, NOW); chk('bugünün şu ana kadarki dinlenik nabzı gösterilir, geçmişe yazılmaz', W.rhr.now === 70 && W.rhr.live.v === 70 && W.rhr.n === 1 && W.rest === 50, JSON.stringify(W.rhr)); }
// uyumadan gün değişmez: uyanıklık uygulamanın kullanımından, uykunun başı uyku süresinden
{
  const G = ymd(NOW), sa = (h, d = G) => new Date(d + 'T00:00:00+03:00').getTime() + h * 36e5, K = C.lday(sa(12)), yol = (...u) => u.reduce((m, [h, sl]) => { const g = C.awake(m, sa(h), sl); C.setLate(g.late); return g; }, {}), gun = h => C.lday(sa(h)) - K;
  yol([-0.5], [2], [4.5]); chk('04:30 hâlâ uyanık: önceki gün sürer, 05:00 koşusu da ona sayılır', gun(4.5) === -1 && gun(5) === -1 && gun(3) === -1, [gun(4.5), gun(5)].join()); chk('günün başı sonraki güne kaymaz', C.lday(C.ldayT(K)) === K && C.lday(C.dayStart(C.ldayT(K)) + 12 * 36e5) === K && C.dayStart(sa(4.5)) === sa(-24), C.ldayT(K));
  { const days = [...Array(20)].map((_, i) => ({ d: ymd(sa(12) - (20 - i) * DAY), rhr: 50 })); days[19].rhr = 53; const W = C.wellness({ days: [...days, { d: G, rhr: 66 }] }, null, sa(4.5)); chk('uyanıkken biten günün son değeri bugünün değeridir, gece yarısından sonraki ölçüm kullanılmaz', W.rhr.now === 53 && !W.rhr.live && C.lday(W.rhr.t) === C.lday(sa(4.5)), JSON.stringify(W.rhr.now));
    yol([-0.5], [1]); const M = C.wellness({ days: [...days, { d: G, rhr: 66 }] }, null, sa(8)); chk('sabah saat henüz eşitlenmediyse uykudan önceki ölçüm bugünün değeri olmaz', gun(8) === 0 && M.rhr.now === 53 && !M.rhr.live && C.lday(M.rhr.t) === K - 1, M.rhr.now); }
  yol([-0.5], [2], [4.5], [9]); chk('uzun boşluktan sonra yeni gün; 04:30 öncesi önceki günde kalır', gun(9) === 0 && gun(4.4) === -1 && gun(4.6) === 0, [gun(9), gun(4.4), gun(4.6)].join());
  yol([-0.5], [2], [4.5], [7.2], [7.21, 2.2]); chk('uyku kaydı gelince uykunun başı süreden bulunur', gun(7.21) === 0 && gun(5.1) === 0 && gun(4.9) === -1, [gun(7.21), gun(5.1), gun(4.9)].join());
  yol([-1], [1.5], [4.2], [6.5], [9], [11.9], [12.1]); chk('en geç 12:00: gün takılı kalmaz', gun(12.1) === 0, gun(12.1));
  yol([-2], [3.8], [4.1]); chk('gece uyuyup erken kalkan: 04:00 değişmez', gun(4.1) === 0, gun(4.1)); yol([-2], [1], [3.9], [4.1, 5]); chk('uykusu kayıtlı olan için gün uzamaz', gun(4.1) === 0, gun(4.1)); yol([4.5]); chk('ilk kullanımda 04:00 kuralı', gun(4.5) === 0 && gun(3.9) === -1);
  C.setLate();
}
// 4) gün içindeki dinlenik nabız: ara değer gün sonundan ortalama 6 atım yüksek (0–12). Aynı saatlerin geçmişinden gün sonu tahmini doğru mu,
// normal günde yalancı uyarı az mı, gerçekten yüksek gün yakalanıyor mu? (nw: günün saati; up: gerçek yükselme)
{
  const at = NOW - 8 * 36e5; // 15:00
  const gun = (s, up, o = {}) => { seed = s; const days = []; for (let d = 80; d >= 0; d--) { const son = Math.round(50 + gauss(2.5) + (d ? 0 : up)), ara = son + Math.max(0, Math.round(6 + gauss(2.5))); const x = { d: ymd(at - d * DAY), rhr: d ? son : ara, sl: 7.5 }; if (d <= (o.gi ?? 30)) x.gi = [[9, ara + 2], [15 + rnd(), ara]]; if (o.hrv && d) x.hrv = Math.round(60 + gauss(8)); if (o.hrv && !d) x.hrv = o.hrv; x.son = son; days.push(x); } return { h: C.wellness({ days }, null, at).rhr, son: days[80].son, W: C.wellness({ days }, null, at) }; };
  let yal = 0, yak = 0, ham = 0, hata = 0; const N = 200;
  for (let s = 1; s <= N; s++) { const a = gun(s, 0), b = gun(s, 12); yal += a.h.up; yak += b.h.up; ham += a.h.now - a.h.base >= 5; hata += a.h.live.est - a.son; }
  console.log({ gunIci: { yalanci: yal / N, yakalanan: yak / N, hamDegerleYalanci: ham / N, tahminHatasi: +(hata / N).toFixed(2) } });
  chk('gün sonu tahmini yansız (±0,6 atım)', Math.abs(hata / N) < 0.6, hata / N); chk('normal günde yalancı uyarı ≤ %10 (1,5 SD sınırının kendi oranı %6,7; ham değerle ' + Math.round(ham / N * 100) + ')', yal / N <= 0.1 && ham / N > 0.4, yal / N);
  chk('12 atım yüksek gün ≥ %90 yakalanır', yak / N >= 0.9, yak / N);
  const y = gun(3, 4, { gi: 3 }), z = gun(3, 4, { gi: 3, hrv: 50 }), t = gun(3, 4, { gi: 3, hrv: 62 });
  chk('bir haftadan az okuma: tahmin yok, yüksek ara değer tek başına uyarı değil', y.h.live.est == null && y.h.d >= y.h.thr1 && !y.h.up && y.W.level === 0, JSON.stringify(y.h.live));
  chk('HRV de normal aralığın altındaysa iki gösterge birden', z.h.up && z.W.hrv.both && z.W.level === 2, z.W.flags.join('|')); chk('HRV normalse uyarı yok', !t.h.up && t.W.level === 0, t.W.flags.join('|'));
}
// 5) işaretin olası sebebi: sert koşunun ertesi günü beklenen kadar yükselme → koşu; beklenenin çok üstü ya da HRV koşudan önce düşük → tek sebep koşu değil;
// kısa gece → uyku; yakında sert koşu ve kısa gece yoksa → başka sebep
{
  const { D, H, rest } = athlete(7, { m1: 6, m2: 1, sl: 0, rh: 0, night: 0 }), at = NOW + 60 * 36e5; // bugünün (12 Aralık, takvimde sonrası) kesin değeri yok: aşağıda yazılır
  const son = D.runs[D.runs.length - 1], kos = (gunOnce, yuk) => ({ ...D, runs: [...D.runs.filter(r => r.t < at - 6 * DAY), ...(gunOnce ? [{ ...son, id: 'x', t: at - gunOnce * DAY, v: 3.6, dist: 10000, time: 2778 }] : [])], perf: { ...D.perf, x: { hr: 174, mx: 186, be: {}, v: 2 } } });
  const bak = (gunOnce, r, o = {}) => { const days = []; for (let d = 200; d >= 0; d--) { const g = ymd(at - d * DAY), e = H.days.find(x => x.d === g); days.push({ d: g, rhr: d ? (d > 6 && e ? e.rhr : 50 + d % 2 + (o.up || 0)) : r, sl: o.s && o.s[d] || (d ? 7.5 : o.sl || 7.5), ...(o.hrv ? { hrv: o.hrv[d] ?? 58 + d * 7 % 9 } : {}), ...(d && d < 40 ? { gi: [[11, e && d > 6 ? e.rhr : 50 + d % 2]] } : d ? {} : { gi: [[11, r]] }) }); } const K = kos(gunOnce); if (o.run) Object.assign(K.runs[K.runs.length - 1], o.run); if (o.cok) K.runs.splice(-1, 0, ...o.cok.map(q => ({ ...son, id: 'c' + q, t: at - q * DAY, v: 2.6, dist: 14000, time: 5385 }))); const A = C.analyze(K, { rest, max: 192 }, at), W = C.wellness({ days }, A, at); return { W, c: W.cause, say: C.causeSay(W) }; };
  const a = bak(1, 57), b = bak(1, 72), c = bak(0, 60), d = bak(0, 60, { sl: 4.8 }), e = bak(1, 57, { hrv: { 0: 48, 1: 47 } }), f = bak(1, 51);
  console.log({ sebep: [a, b, c, d, e].map(x => x.c && x.c.k + ' ' + x.say) });
  // etkenler: kısa geceler, yük artışı, uzun ağır koşu, soğuk yağmurlu koşu; yalnız veri varsa söylenir, en çok ikisi
  const kis = { hrv: { 0: 48, 1: 47 }, s: { 3: 4.7, 2: 3.38 } }, g1 = bak(1, 57, kis), g2 = bak(0, 60, { s: { 0: 5.5, 1: 5.6, 3: 5.4 } }), g3 = bak(0, 50, { up: 7 }), g4 = bak(0, 50, { up: 7, s: { 1: 4, 2: 4.5 } }), g5 = bak(1, 72, { cok: [3, 5, 6, 8, 10, 12] }), g6 = bak(2, 72, { run: { time: 6000, dist: 20000, v: 3.33 } }), g7 = bak(2, 72, { run: { wx: { temperature: 6, precip: 1.2 } } }), g8 = bak(2, 72, { run: { wx: { temperature: 16, precip: 1.2 } } });
  console.log({ etken: [g1, g2, g3, g4, g5, g6, g7].map(x => x.c && x.c.k + ' [' + x.c.f.map(y => y.k) + '] ' + x.say) });
  const et = x => x.c ? x.c.f.map(y => y.k).join() : '-';
  chk('iki çok kısa gece günleriyle söylenir', et(g1) === 'nights' && /Son beş gecede 2 kez 5 saatten az uyudun \(\S+ 4 sa 42 dk, \S+ 3 sa 23 dk\)/.test(g1.say) && !/dün gece/.test(g1.say), g1.say); chk('son gece de kısa: üç gece birlikte', g2.c.k === 'sleep' && /3 kez 6 saatten az/.test(g2.say), g2.say);
  chk('haftalık yükselme, etken yoksa sebep uydurulmaz', g3.W.rhr.trend === 1 && g3.c.k === 'week' && g3.say === '', g3.say); chk('haftalık yükselmede kısa geceler söylenir', g4.c.k === 'week' && et(g4) === 'nights', g4.say);
  chk('ani yük artışı', /load/.test(et(g5)), et(g5)); chk('uzun ve ağır koşu', et(g6) === 'long', et(g6)); chk('soğuk ve yağmurlu koşu, kanıtı zayıf diye', et(g7) === 'cold' && /kanıtı zayıf/.test(g7.say), g7.say); chk('ılık yağmur etken sayılmaz', et(g8) === '', et(g8));
  { C.setLate({ [C.lday(at)]: at + 1 }); const u = bak(1, 57, { hrv: { 0: 48, 1: 47 } }); C.setLate(); chk('uyumadan uzayan günde bugünün koşusu bu sabahki düşüşün sebebi sayılmaz', u.c && u.c.k === 'none', JSON.stringify(u.c)); }
  chk('etken yoksa liste boş', [a, b, c, d, e].every(x => et(x) === ''), [a, b, c, d, e].map(et).join('|'));
  chk('beklenen kadar yükselme: koşu', a.c && a.c.k === 'run' && /Dünkü sert koşudan/.test(a.say), JSON.stringify(a.c)); chk('beklenenin çok üstü: koşu tek sebep değil', b.c && b.c.k === 'part' && !b.c.pre, JSON.stringify(b.c));
  chk('yakında sert koşu yok: başka sebep', c.c && c.c.k === 'none', JSON.stringify(c.c)); chk('kısa gece: uyku', d.c && d.c.k === 'sleep', JSON.stringify(d.c));
  chk('HRV koşudan önce de düşük: koşu tek sebep değil', e.c && e.c.k === 'part' && e.c.pre, JSON.stringify(e.c)); chk('işaret yoksa sebep yok', !f.c && f.say === '', JSON.stringify(f.c));
}
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('well tamam');

// Koşu içi olay testi (RM.events): bilinen olaylar eklenmiş sentetik akışlar.
// Tempo sabitken nabız sapması bulunuyor mu, hızlanma ölçülüyor mu; olaysız koşuda, yokuşta, intervalde yanlış alarm var mı?
// Çalıştır: node test/events.js   (kaynak: KOSU_SRC ya da ../app)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
const RM = require(SRC + '/model.js');
let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, gauss = s => { let u = 0; for (let i = 0; i < 12; i++) u += rnd(); return (u - 6) * s; };
// 6 sn aralıklı akış (uygulama ~600 nokta çeker); gerçek nabız = 60 + B·hız (τ 35 sn gecikmeli, yokuş düzeltmeli) + kayma + olay; ölçüm gürültüsü göğüs bandı düzeyinde
function run(s, o = {}) {
  seed = s; const dt = 6, N = Math.round((o.min || 60) * 60 / dt), B = o.B || 38, v0 = o.v0 || 2.6;
  const time = [], v = [], hr = [], alt = [], dist = []; let vl = v0, d = 0, h = 0, slow = 0;
  for (let i = 0; i < N; i++) {
    const t = i * dt; slow += gauss(0.004) - slow * 0.02;
    let vt = v0 * (1 + slow); if (o.stop && t >= o.stop[0] && t < o.stop[0] + o.stop[1]) vt = 0; if (o.surge && t >= o.surge[0] && t < o.surge[0] + o.surge[1]) vt = o.surge[2];
    const [on, per] = o.rp || [90, 240]; // tekrar süresi ve periyodu (sn)
    if (o.reps && t > 600 && t < 600 + o.reps * per && (t - 600) % per < on) vt = v0 * (o.rf || 1.35);
    const g = o.hill && t >= o.hill[0] && t < o.hill[0] + o.hill[1] ? o.hill[2] : 0; d += vt * dt; h += vt * dt * g / 100;
    vl += (1 - Math.exp(-dt / 35)) * (vt * (1 + 0.033 * g) - vl);
    let x = 60 + B * vl + 6 * t / 3600 - 25 * Math.exp(-t / 90);
    if (o.ev && t >= o.ev[0] && t < o.ev[0] + o.ev[1]) x += o.ev[2] * Math.min(1, (t - o.ev[0]) / 30);
    if (o.ev && t >= o.ev[0] + o.ev[1]) x += o.ev[2] * Math.exp(-(t - o.ev[0] - o.ev[1]) / 40);
    if (o.pause && o.stop && t >= o.stop[0] && t < o.stop[0] + o.stop[1]) continue; // saat duraklatınca akışta boşluk
    time.push(t); v.push(vt ? Math.max(0, vt + gauss(0.2)) : 0); hr.push(Math.round(x + gauss(1.2))); alt.push(h); dist.push(d);
  }
  return { time, v, hr, alt, dist };
}
if (require.main !== module) return module.exports = { run }; // test/boot.js aynı akış üretecini kullanır
const fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
const E = (s, b = 30) => RM.events(s.time, s.v, s.hr, { b, dist: s.dist, alt: s.alt });
// 1) olaysız koşular: yanlış alarm (model eğimi 30, gerçek 38: kişisel eğim tam bilinmese de)
{ let fa = 0; for (let k = 0; k < 40; k++) { const r = E(run(100 + k)); fa += r.ev.length; } console.log({ yanlisAlarm: fa + '/40' }); chk('olaysız koşuda yanlış alarm ≤ 2/40', fa <= 2, fa); }
// 2) nabız sapması: 25. dk'da 4 dk +12 atım, tempo aynı
{ let hit = 0, dh = 0; for (let k = 0; k < 20; k++) { const r = E(run(200 + k, { ev: [1500, 240, 12] })), e = r.ev.find(x => x.k === 'hr'); if (e && e.t0 < 1600 && e.t1 > 1650 && r.ev.length === 1) hit++; dh += r.dh; }
  console.log({ sapmaBulundu: hit + '/20', ortalamaDuzeltme: +(dh / 20).toFixed(2) }); chk('nabız sapması ≥ 18/20 bulunuyor', hit >= 18, hit); chk('ortalama nabız düzeltmesi ~ −1 atım', dh / 20 < -0.5 && dh / 20 > -2, (dh / 20).toFixed(2)); }
// 3) hızlanma: 40. dk'da 200 sn 4,0 m/s (800 m), temiz ortalama nabız hızlanmasız koşuya ±1,5
{ let ok = 0, dd = [], er = []; for (let k = 0; k < 20; k++) { const s = run(300 + k, { surge: [2400, 200, 4.0] }), r = E(s), base = run(300 + k), h0 = base.hr.reduce((a, x) => a + x, 0) / base.hr.length, h1 = s.hr.reduce((a, x) => a + x, 0) / s.hr.length;
    const e = r.ev.filter(x => x.k === 'srg'); if (e.length === 1 && !r.ev.some(x => x.k === 'hr')) { ok++; dd.push(e[0].d); } er.push(h1 + r.dh - h0); }
  console.log({ hizlanmaBulundu: ok + '/20', mesafe: dd.length ? Math.round(dd.reduce((a, x) => a + x) / dd.length) : null, temizNabizHatasi: +(er.reduce((a, x) => a + x) / er.length).toFixed(2) });
  chk('hızlanma 20/20 bulunuyor, nabız olayı sayılmıyor', ok === 20, ok); chk('hızlanma mesafesi 800 ±150', dd.every(x => Math.abs(x - 800) < 150), dd.join(',')); chk('temiz nabız ±1,5', er.every(x => Math.abs(x) < 1.5), er.map(x => x.toFixed(1)).join(',')); }
// 4) yokuş: 3 dk %4 eğim, tempo aynı → yükseklik verisiyle olay yok
{ let fa = 0; for (let k = 0; k < 20; k++) fa += E(run(400 + k, { hill: [1800, 180, 4] })).ev.length; console.log({ yokusAlarm: fa + '/20' }); chk('yokuşta yanlış alarm ≤ 1/20', fa <= 1, fa); }
// 5) interval: 6 tekrar → hızlanma sayılmaz (reps'e bırakılır)
{ let n = 0; for (let k = 0; k < 10; k++) n += E(run(500 + k, { reps: 6 })).ev.filter(x => x.k === 'srg').length; chk('intervalde hızlanma işaretlenmez', n === 0, n); }
// 5b) duruş: 20. dk'da 40 sn (trafik ışığı); hız sıfır ya da saat duraklatmış (akışta boşluk) → tek duruş, nabız olayı yok
{ let ok = 0; for (let k = 0; k < 20; k++) { const r = E(run(700 + k, { stop: [1200, 40], pause: k % 2 === 1 })), st = r.ev.filter(x => x.k === 'stop'); if (st.length === 1 && Math.abs(st[0].t0 - 1200) <= 14 && !r.ev.some(x => x.k !== 'stop')) ok++; }
  console.log({ durusBulundu: ok + '/20' }); chk('duruş 20/20 bulunuyor, başka olay yok', ok === 20, ok); }
// 5c) uzun duruş (2 dk): nabız yeniden yükselene kadar maske duruş süresi kadar uzar (2.13; eskiden her duruşta 45 sn)
{ const s = run(750, { stop: [1200, 120] }), r = E(s), st = r.ev.find(x => x.k === 'stop'), i = st ? s.time.findIndex(t => t >= st.t1 + 100) : -1;
  chk('2.13 uzun duruştan 100 sn sonra hâlâ maskeli', st && i > 0 && r.mask[i], st && JSON.stringify(st)); }
// 6) hesaplara giriş: temizlenmiş nabız modele ve yoruma, gerçek nabız yüke
{ global.RM = RM; const C = require(SRC + '/coach.js'), NOW = Date.UTC(2026, 11, 10), runs = [], perf = {};
  for (let k = 0; k < 30; k++) { const v = 2.4 + (k % 6) * 0.15, r = { id: 'r' + k, t: NOW - (30 - k) * 3 * 864e5, dist: v * 3600, time: 3600, v, name: 'Run', sport: 'Run' }; runs.push(r); perf[r.id] = { hr: 60 + 38 * v + 4, mx: 185, be: {}, v: 2 }; }
  const s = run(600, { ev: [1500, 240, 12], surge: [2400, 200, 4.0] }), last = runs[runs.length - 1], dc = require(SRC + '/data.js');
  const D0 = { runs, perf, lt: {} }, A0 = C.analyze(D0, { rest: 50, max: 190 }, NOW);
  const q = RM.events(s.time, s.v, s.hr, { b: A0.reg.b, dist: s.dist, alt: s.alt });
  const D1 = { runs, perf, lt: {}, dec: { [last.id]: { dh: q.dh, dv: q.dv, e: q.ev } } }, A1 = C.analyze(D1, { rest: 50, max: 190 }, NOW);
  chk('temiz nabız modele girer', Math.abs(A1.perf[last.id].hr - (perf[last.id].hr + q.dh)) < 1e-9 && A1.perf[last.id].hr0 === perf[last.id].hr);
  chk('yük gerçek nabızla', Math.abs(A1.L.atl - A0.L.atl) < 1e-9, A1.L.atl + ' / ' + A0.L.atl);
  const rep = C.runReport(last, { time: s.time, velocity_smooth: s.v, heart_rate: s.hr, distance: s.dist, altitude: s.alt }, A1), ks = rep.items.map(x => x.k);
  console.log(rep.items.filter(x => ['Olay', 'Hızlanma', 'Temiz'].includes(x.k)).map(x => x.k + ': ' + x.t).join('\n'));
  const tz = A => (C.runReport(last, { time: s.time, velocity_smooth: s.v, heart_rate: s.hr, distance: s.dist, altitude: s.alt }, A).items.find(x => x.k === 'Temiz') || {}).t || '';
  chk('"modeline girmedi" yalnız gerçekten ayıklanınca (1.1)', /girmedi/.test(tz(A1)) && !/girmedi/.test(tz(A0)), tz(A0));
  // 2.13 8 dk süren +10 atım: irkilme diye anlatılmaz (eski kural başlangıç ani diye irkilme diyordu)
  { const s8 = run(601, { ev: [1500, 480, 10] }), it = C.runReport(last, { time: s8.time, velocity_smooth: s8.v, heart_rate: s8.hr, distance: s8.dist, altitude: s8.alt }, A1).items.find(x => x.k === 'Olay');
    chk('2.13 uzun sapma irkilme diye anlatılmaz', it && /irkilme için fazla uzun/.test(it.t) && !/stres anına benziyor/.test(it.t), it && it.t); console.log('8 dk sapma: ' + (it && it.t)); }
  chk('raporda olay ve hızlanma', ks.includes('Olay') && ks.includes('Hızlanma') && rep.ev.length === 2, ks.join(','));
}
// 7) bant teması kopması: tempo sabitken 6 dk donuk düşük nabız, sonra saniyeler içinde sıçrama → düzeltilir; normal koşu, interval, duruş ve yürüyüşte alarm yok
{ const avg = a => a.reduce((x, y) => x + y, 0) / a.length; let hit = 0, er = [], fa = 0;
  const lo = (s, t0, t1, x) => ({ ...s, hr: s.hr.map((h, i) => s.time[i] >= t0 && s.time[i] < t1 ? x : h) }), nLo = s => (E(s) || { ev: [] }).ev.filter(x => x.k === 'lo').length;
  for (let k = 0; k < 20; k++) { const s = run(800 + k), r = E(lo(s, 420, 1200, 117)), e = r.ev.find(x => x.k === 'lo'); if (e && Math.abs(e.t0 - 420) < 30 && Math.abs(e.t1 - 1200) < 30) hit++; if (r.hrF) er.push(Math.abs(avg(r.hrF) - avg(s.hr))); }
  for (let k = 0; k < 20; k++) fa += nLo(run(820 + k)) + nLo(run(840 + k, { reps: 6 })) + nLo(run(860 + k, { stop: [1200, 120] })) + nLo(run(880 + k, { surge: [2400, 200, 4.0] })) + nLo(run(900 + k, { reps: 4, rp: [240, 480], rf: 0.55 }));
  console.log({ bantBulundu: hit + '/20', ortHata: +Math.max(...er).toFixed(1), yanlisAlarm: fa + '/100' });
  chk('bant kopması 20/20', hit === 20, hit); chk('düzeltilmiş ortalama gerçeğe ±2 atım', er.length === 20 && Math.max(...er) < 2, Math.max(...er).toFixed(1)); chk('bant yanlış alarmı 0', fa === 0, fa);
  // uçtan uca: dec → yük ve model düzeltilmiş nabızla, rapor "Bant" der
  const C = require(SRC + '/coach.js'), DT = require(SRC + "/data.js").DATA, NOW = Date.UTC(2026, 11, 10), s = run(800), b = lo(s, 420, 1200, 117), st = x => ({ time: x.time, velocity_smooth: x.v, heart_rate: x.hr, distance: x.dist, altitude: x.alt });
  const runs = [], perf = {}; for (let k = 0; k < 30; k++) { const v = 2.4 + (k % 6) * 0.1, r = { id: 'r' + k, t: NOW - (30 - k) * 3 * 864e5, dist: v * 3600, time: 3600, v, name: 'Run', sport: 'Run' }; runs.push(r); perf[r.id] = { hr: 64 + 38 * v, mx: 185, be: {}, v: 2 }; }
  const last = runs[29]; Object.assign(last, { v: 2.6, dist: 2.6 * 3600 });
  const an = x => C.analyze({ runs, perf: { ...perf, [last.id]: { ...perf[last.id], hr: avg(x.hr) } }, lt: {}, dec: { [last.id]: DT.decOf(RM, st(x), last, 38, 160) } }, { rest: 50, max: 190 }, NOW);
  const G = an(s), B = an(b), L = A => A.loadOf(last);
  chk('bant: yük gerçeğe %3 yakın', Math.abs(L(B) / L(G) - 1) < 0.03, L(B) + ' / ' + L(G)); chk('bant: ortalama nabız düzeltilir', Math.abs(B.perf[last.id].hr - G.perf[last.id].hr) < 2 && B.perf[last.id].hrBad < B.perf[last.id].hr0 - 5);
  chk('bant: rapor söyler', C.runReport(last, st(b), B).items.some(x => x.k === 'Bant') && !C.runReport(last, st(s), G).items.some(x => x.k === 'Bant'));
  chk('algo 4 yalnız sıçrama varsa yeniden işlenir', (() => { const d = DT.decOf(RM, st(b), last, 38, 160), o = DT.decOf(RM, st(s), last, 38, 160); const old = (q, hs) => ({ ...q, algo: 4, hs }); return DT.decCur(d) && DT.decCur(old(o, o.hs)) && !DT.decCur(old(o, o.hs.map((h, i) => i > 12 && i < 40 ? 117 : h))); })());
  // tekrarlı koşunun yükü 30 sn'lik dizi üzerinden ortalamadan yüksek; dakika dakika dağılım toplamı 1
  const q = run(950, { reps: 8, rf: 1.5 }), Q = an(q), h = Q.perf[last.id].hr0 || Q.perf[last.id].hr, avgLoad = RM.trimp(60, h, Q.rest, Q.hrmax, Q.male) / Q.lu;
  chk('tekrarlı koşuda dizi yükü > ortalama yükü', L(Q) > avgLoad, L(Q) + ' / ' + avgLoad); const M = C.timeMix({ ...Q, recent: [last] }); chk('dakika dakika dağılım (dizi koşuların yarısından azsa gösterilmez)', !C.timeMix(Q) && M && M.n === 1 && Math.abs(M.mix[0] + M.mix[1] + M.mix[2] - 1) < 1e-9);
  // tahmin aralığı: en az 3 sınama, en uzun sınananın 1,5 katına kadar
  const bt = [[5000, 0.03], [5000, -0.05], [10000, 0.04]].map(([d, err]) => ({ d, err })), R = C.predRange(bt, 10000, 3000);
  chk('tahmin aralığı', R && Math.abs(R.s - Math.sqrt(0.005 / 3)) < 1e-9 && R.lo < 3000 && R.hi > 3000 && !C.predRange(bt.slice(1), 5000, 1500) && !C.predRange(bt, 42195, 14000)); }
chk('kısa akış null', RM.events([0, 1], [2, 2], [150, 150]) === null);
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('events tamam');

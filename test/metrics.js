// Aşama 2: aynı büyüklük her ekranda aynı sayı. Sentetik geçmişle tek kaynaktan okunan değerlerin tutarlılığı.
// Çalıştır: node test/metrics.js   (kaynak: KOSU_SRC ya da ../app)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js'), { run } = require('./events.js');
const DAY = 864e5, NOW = new Date(2026, 11, 10, 19, 0).getTime(), fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
// nabız = 60 + 36·hız + 0,5·(sıcaklık − 15) + küçük gürültü; sıcaklık mevsimle 5–28 °C
function hist(wx = true) {
  const runs = [], perf = {};
  for (let d = 300, k = 0; d > 0; d -= 3, k++) {
    const v = 2.4 + (k % 7) * 0.12, t = new Date(NOW - d * DAY).setHours(21, 0, 0, 0), T = 16.5 + 11.5 * Math.cos((d - 150) / 365 * 2 * Math.PI);
    const r = { id: 'r' + k, t, dist: v * 2700, time: 2700, v, name: 'Run', sport: 'Run', wx: wx ? { temperature: T } : null }; runs.push(r);
    perf[r.id] = { hr: 60 + 36 * v + 0.5 * (T - 15) + ((k * 7) % 5 - 2) * 0.6, mx: 190, be: {} };
  }
  return { runs, perf, lt: {} };
}
const S = { rest: 50, max: 192, lthr: 182, wkN: 3 }, F = v => C.fmtPace(1000 / v);
for (const wx of [true, false]) {
  const A = C.analyze(hist(wx), S, NOW), E = C.easyZone(A), H = C.hrTrend(A), tag = wx ? 'sıcaklıklı' : 'sıcaklıksız';
  chk('2.1 ' + tag + ': kolay tempo modelden', E && E.src === 'model', E && E.src);
  chk('2.1 ' + tag + ': Tref ' + (wx ? 'var' : 'yok'), wx ? A.Tref != null : A.Tref === null, A.Tref);
  // Model beklentisi ve öneriler aynı Friel Z2'yi kullanır (Kerem 23 Ara); Verimlilik statı nabız aralığını (Kerem 26 Ara)
  const z2 = RM.hrZones(A.lthr)[1], vF = C.vAtHr(A, (z2.lo + z2.hi) / 2), vFlo = C.vAtHr(A, z2.lo);
  chk('2.1 ' + tag + ': kolay tavanı = Z2 üstü (dağılımla aynı sınır)', E.hi === z2.hi && z2.hi < RM.EASY_MAX * A.lthr + 0.5 && C.easyHi(A) === E.hi, E.hi + ' ' + z2.hi + ' ' + A.hrmax);
  chk('2.1 ' + tag + ': Model beklentisi Z2 temposu = Friel Z2 ortası', H && Math.abs(H.zones[0].v - vF) < 1e-9, H && H.zones[0].v + ' ' + vF);
  chk('2.1 ' + tag + ': kolay tempo = Friel Z2 alt ucu', Math.abs(A.vEasy - vFlo) < 1e-9, A.vEasy + ' ' + vFlo);
  chk('2.1 ' + tag + ': Verimlilik = nabız aralığının %75\'i, puan ve derece aynı hızdan', A.hrFair === 50 + 0.75 * 142 && Math.abs(A.vFair - C.vAtHr(A, A.hrFair)) < 1e-9 && C.fairEf(A).v === A.vFair && A.stats.find(s => s.key === 'eco').raw.startsWith(Math.round(A.hrFair) + ' nabızda ' + F(A.vFair)), A.hrFair + ' ' + A.vFair);
  const ses = C.weekPlan(A).ses.find(s => s.k === 'easy'), m = ses && ses.text.match(/yaklaşık (\d+:\d\d)–(\d+:\d\d)\/km/);
  chk('2.1 ' + tag + ': haftalık plan aralığı aynı ve küçükten büyüğe', m && m[1] === F(E.vHi) && m[2] === F(E.vLo) && m[1] < m[2], ses && ses.text);
  console.log(tag + ': kolay ' + F(E.v) + ' (' + F(E.vHi) + '–' + F(E.vLo) + '), Tref ' + A.Tref);
}
// 2.2 en uzun koşu: stat ve hazırlık kartı penceresini yazar, değerler kendi pencerelerinden
{ const A = C.analyze(hist(), S, NOW), R = C.readiness(A), W = C.WIN, raw = A.stats.find(s => s.key === 'end').raw;
  const mx = d => Math.max(...A.runs.filter(r => r.t > NOW - d * DAY).map(r => r.dist)) / 1000;
  chk('2.2 Dayanıklılık etiketi pencereyi yazar', raw.includes('son ' + W.recent / 7 + ' haftada'), raw);
  chk('2.2 A.longest = son ' + W.recent + ' günün en uzunu', Math.abs(A.longest - mx(W.recent)) < 1e-9);
  const top3 = A.runs.filter(r => r.t > NOW - W.ready * DAY).map(r => r.dist / 1000).sort((a, b) => b - a).slice(0, 3);
  chk('2.2 hazırlık uzun koşusu = son ' + W.ready + ' günün en uzun 3 koşusu ort.', Math.abs(R.lg - top3.reduce((a, b) => a + b) / 3) < 1e-9); }
// 2.3 tek koşunun VDOT karşılığı ile bugünkü 5K tahmini ayrı adla; Sürat statı "en iyi 5K"
{ const D = hist(false); D.runs.slice(-6).forEach((r, i) => { D.perf[r.id].be = { Fastest5k: 1500 + i * 10 }; });
  const s = run(41, { min: 25, v0: 3.3 }), x = { id: 'x', t: NOW - 36e5, dist: s.dist[s.dist.length - 1], time: s.time[s.time.length - 1], name: 'Run', sport: 'Run' }; x.v = x.dist / x.time;
  D.runs.push(x); D.perf.x = { hr: s.hr.reduce((a, b) => a + b) / s.hr.length, mx: Math.max(...s.hr), be: {} };
  const A = C.analyze(D, S, NOW), rep = C.runReport(x, { time: s.time, velocity_smooth: s.v, heart_rate: s.hr, distance: s.dist, altitude: s.alt }, A);
  const txt = JSON.stringify(rep), it = (txt.match(/Bu koşu tek başına VDOT[^"]*/) || [''])[0];
  chk('2.3 koşu raporu: tek koşu karşılığı ve bugünkü tahmin ayrı', /tek başına VDOT/.test(it) && it.includes('bugünkü 5K tahminin ' + C.fmtT(A.pred(5000))), it || txt.slice(0, 200));
  chk('2.3 Sürat statı "en iyi 5K"', A.stats.find(q => q.key === 'spd').raw.startsWith('en iyi 5K'), A.stats.find(q => q.key === 'spd').raw);
  console.log(it); }
// 2.4 yoğunluk: Antrenör ve Karakter aynı tanımdan (COACH.mixOf), sınıf metni gerçek payı söyler
{ const A = C.analyze(hist(), S, NOW), P = C.profile(A, {}), W = C.WIN;
  const m8 = C.mixOf(A.runs.filter(r => r.t > NOW - W.recent * DAY), A.hrOf, A.lthr), m12 = C.mixOf(A.runs.filter(r => r.t > NOW - W.prof * DAY), A.hrOf, A.lthr);
  chk('2.4 easyShare = mixOf(son ' + W.recent + ' gün) kolay payı', Math.abs(A.easyShare - m8[0]) < 1e-12);
  chk('2.4 profil karışımı = mixOf(son ' + W.prof + ' gün)', P.mix.every((x, i) => Math.abs(x - m12[i]) < 1e-12));
  const pE = Math.round(m12[0] * 100); chk('2.4 sınıf metni kolay payını yazar', P.cls.why.includes('%' + pE) && P.cls.why.includes('%' + (100 - pE)), P.cls.why);
  console.log(P.cls.name + ': ' + P.cls.why); }
// 2.5 sayılar pencereyle: sıcaklık gözlemi modelin penceresini ve koşu sayısını yazar
{ const A = C.analyze(hist(), S, NOW), I = JSON.stringify(C.insights(A, null)), m = I.match(/son (\d+) günün hava kaydı olan (\d+) koşusu/);
  chk('2.5 model penceresi COACH.WIN.model', A.poolWin === C.WIN.model, A.poolWin);
  chk('2.5 sıcaklık gözlemi pencere ve sayı yazar', m && +m[1] === A.poolWin && +m[2] === A.regT.n, m && m[0]); }
// 2.6 yük, sıklık ve yıllık verimlilik: sayılar pencerenin ucuna ve kaydın başladığı güne takılmaz
{ const gun = (n, y) => { const D = { runs: [], perf: {}, lt: {} }; for (let i = n; i > 0; i--) { const id = 'g' + i; D.runs.push({ id, t: new Date(NOW - i * DAY).setHours(18, 0, 0, 0), dist: 6000, time: 2400, v: 2.5, name: 'Run', sport: 'Run' }); D.perf[id] = { hr: 150, mx: 180, be: {} }; } return D; };
  const A = C.analyze(gun(42), S, NOW); chk('2.6 hep aynı yükle koşan yeni kullanıcı aşırı yorgun görünmez', A.L.tsb > -8 && Math.abs(A.L.atl / A.L.ctl - 1) < 0.2, JSON.stringify([A.L.ctl, A.L.atl, A.L.tsb]));
  const D = gun(56), P = C.analyze(D, S, NOW).perWeek; for (const r of [...D.runs]) if (+r.id.slice(1) % 7 === 0) { D.runs.push({ ...r, id: r.id + 'b', t: r.t + 2700e3, dist: 300, time: 120 }); D.perf[r.id + 'b'] = { hr: 140, mx: 150, be: {} }; } D.runs.sort((a, b) => a.t - b.t);
  chk('2.6 bölünmüş kayıt haftalık koşu sayısını artırmaz', C.analyze(D, S, NOW).perWeek === P && Math.abs(P - 7) < 0.3, P + ' ' + C.analyze(D, S, NOW).perWeek);
  chk('2.6 üç haftadır koşanın sıklığı koştuğu haftalara bölünür', Math.abs(C.analyze(gun(21), S, NOW).perWeek - 7) < 0.4, C.analyze(gun(21), S, NOW).perWeek);
  const son = [0, 6, 12, 17, 23].map(h => { const N = new Date(NOW).setHours(h); return !!C.analyze(hist(), S, N).regT; }); chk('2.6 sıcaklık modeli bir koşuyla açılıp kapanmaz', son.every(Boolean), son.join());
  for (const wx of [true, false]) { const B = C.analyze(hist(wx), S, NOW), e = C.fairEf(B); chk('2.6 yıllık verimlilik farkı aynı yöntemin iki ucundan', e.rows.length > 1 && Math.abs(e.d - (e.rows.at(-1).v / e.rows[0].v - 1)) < 1e-12); } }
// 2.8 kadans tek kaynaktan: Karakter (profile) ve gözlem aynı sayı
{ const D = hist(false); D.runs.forEach((r, i) => { r.cad = 160 + (i % 9) + (i > D.runs.length - 21 ? 8 : 0); }); const A = C.analyze(D, S, NOW), P = C.profile(A, {}), CD = C.cadence(A);
  const I = JSON.stringify(C.insights(A, null)), m = I.match(/Dakikadaki adım sayın (\d+) iken (\d+) oldu/);
  chk('2.8 Karakter kadansı = cadence().now', P.cad === CD.now, P.cad + ' ' + CD.now);
  chk('2.8 gözlemdeki değer aynı', m && +m[2] === Math.round(CD.now) && +m[1] === Math.round(CD.prev), m && m[0]); }
// 2.9 yük oranı cümlede adıyla: akut/kronik yük oranı (ATL/CTL)
{ const D = hist(false); for (let d = 1; d <= 6; d++) { const id = 'h' + d, v = 3; D.runs.push({ id, t: new Date(NOW - d * DAY).setHours(20, 0, 0, 0), dist: v * 5400, time: 5400, v, name: 'Run', sport: 'Run' }); D.perf[id] = { hr: 170, mx: 185, be: {} }; }
  const A = C.analyze(D, S, NOW), r = A.L.atl / A.L.ctl, I = JSON.stringify(C.insights(A, null)), L = C.limits(A).why.join(' ');
  // ACWR yerine 14 günlük pencere (Gemini denetimi, 20 Ara): gözlem ve kısıt aynı iki sayıyı söyler
  const K = C.load14(A), m1 = I.match(/Son 14 günde (\d+) km koştun; ondan önceki altı haftada iki haftalık en yüksek toplamın (\d+) km/), m2 = L.match(/son 14 günde (\d+) km koştun, ondan önceki altı haftada iki haftalık en yüksek toplamın (\d+) km/);
  chk('2.9 senaryo: 14 günde sıçrama', K.spike, JSON.stringify(K));
  chk('2.9 gözlem ve kısıt aynı sayılar', m1 && m2 && m1[1] === m2[1] && m1[2] === m2[2] && +m1[1] === Math.round(K.kNow), I.slice(0, 200) + ' | ' + L); }
// 2.10 rekor gözlemi "form" demez (Form = yük dengesi); hangi ölçüye dayandığını söyler
{ const D = hist(false), r = D.runs.find(x => x.t > NOW - 33 * DAY); D.perf[r.id].be = { Fastest5k: 1400 }; D.runs.filter(x => x.t < NOW - 200 * DAY).slice(0, 3).forEach(x => { D.perf[x.id].be = { Fastest5k: 1450 }; });
  const I = JSON.stringify(C.insights(C.analyze(D, S, NOW), null)), m = I.match(/5K rekorun son 60 gün[^"]*/);
  chk('2.10 60 günlük rekor gözlemi ölçüsünü söyler', m && /yarış eforların/.test(m[0]) && !/Formun/.test(m[0]), m ? m[0] : I.slice(0, 160)); }
// 2.12 koşu raporu: bölge payı bölge kartıyla aynı yuvarlama, tempo ortalaması koşunun ortalaması, kısa son parça açıklanır, maks. nabız kaynağı
{ const D = hist(false), s = run(42, { min: 47 }), x = { id: 'x', t: NOW - 36e5, dist: s.dist[s.dist.length - 1], time: s.time[s.time.length - 1], name: 'Run', sport: 'Run' }; x.v = x.dist / x.time;
  const n = s.v.length; for (let i = Math.floor(n * 0.97); i < n; i++) s.v[i] *= 1.4; let d = 0; s.dist = s.v.map((v, i) => (d += v * (i ? s.time[i] - s.time[i - 1] : 0))); x.dist = d; x.v = d / x.time;
  D.runs.push(x); D.perf.x = { hr: s.hr.reduce((a, b) => a + b) / n, mx: Math.max(...s.hr), be: {} };
  const A = C.analyze(D, S, NOW), rep = C.runReport(x, { time: s.time, velocity_smooth: s.v, heart_rate: s.hr, distance: s.dist, altitude: s.alt }, A), T = rep.items.map(i => i.text || i.t || JSON.stringify(i)).join(' | ');
  const zp = rep.zt.map(t => Math.round(t / rep.zt.reduce((a, b) => a + b) * 100)), bz = T.match(/Sürenin %(\d+) kadarı kolay bölgede|kolay bölgede %(\d+)/);
  chk('2.12 bölge payı = bölge kartı (Z1+Z2 yuvarlanmış)', bz && +(bz[1] || bz[2]) === zp[0] + zp[1], (bz && bz[0]) + ' kart ' + zp);
  const tp = T.match(/tam kilometrelerin (\d+:\d\d)–(\d+:\d\d) arasında kaldı \(koşunun ortalaması (\d+:\d\d)\)/);
  chk('2.12 tempo cümlesi aralık + koşu ortalaması', tp && tp[3] === C.fmtPace(x.time / x.dist * 1000) && tp[1] <= tp[2], tp ? tp[0] : T.slice(0, 300));
  const km = T.match(/Sondaki \d+ m'lik parça [^|]*sayılmadı/); chk('2.12 hızlı son parça açıklanır', !!km, T.match(/En hızlı[^|]*/));
  console.log([bz && bz[0], tp && tp[0], km && km[0]].join(' / '));
  chk('2.12 maks. nabız tarihi', A.hrmaxAt != null && D.perf[A.runs.find(r => r.t === A.hrmaxAt).id].mx === A.hrmaxAuto); }
// 2.14 tempo grafiklerinde hızlı yukarıda: tempoyu (F) eksen etiketi yapan her chart() çağrısı flip: true taşır (koşu grafiği kendi çiziminde aynı yön)
{ const src = require('fs').readFileSync(SRC + '/app.js', 'utf8'), calls = src.split('\n').filter(l => /\bchart\('/.test(l) && /yf: v => F\(/.test(l));
  chk('2.14 tempo grafiği var', calls.length > 0); chk('2.14 tempo grafiklerinde flip', calls.every(l => /flip: true/.test(l)), calls.filter(l => !/flip: true/.test(l)).join(' / ').slice(0, 160));
  chk('2.14 koşu grafiğinde hızlı tempo üstte (YP: p0 en hızlı, T üst kenar)', /YP = p => T \+ \(Math\.min\(p1, Math\.max\(p0, p\)\) - p0\)/.test(src)); }
if (fails.length) { console.error('HATA:\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('metrics tamam');

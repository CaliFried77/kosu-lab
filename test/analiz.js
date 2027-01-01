// Koşu sayfasının ölçüleri (app/inceleme.js): rekor sırası, seçilen bölüm, koşu gücü, verimlilik, kadans, koşudan koşuya. Çalıştır: node test/analiz.js
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const I = require(SRC + '/inceleme.js'), C = require(SRC + '/coach.js'), { run } = require('./events.js');
const DAY = 864e5, NOW = new Date(2026, 11, 10, 20).getTime(), fails = [], chk = (n, ok, i) => { if (!ok) fails.push(n + ' ' + JSON.stringify(i ?? '').slice(0, 300)); }, yak = (a, b, e) => Math.abs(a - b) <= e;
// rekor sırası: eşit süre aynı sıra, sonradan geçilen rekor "o gün rekordu"
{ const R = [1500, 1400, 1450, 1400, 1380, 1600].map((s, i) => ({ id: 'r' + i, t: NOW - (10 - i) * DAY, s })), P = Object.fromEntries(R.map(x => [x.id, { be: { Fastest5k: x.s, Fastest400: 90 } }])), f = i => I.rekorlar(R, P, R[i]).find(x => x.k === 'Fastest5k');
  chk('sıralar', [0, 1, 2, 3, 4, 5].map(i => f(i).sira).join() === '5,2,4,2,1,6', [0, 1, 2, 3, 4, 5].map(i => f(i).sira)); chk('o gün rekor', f(1).o && !f(3).o && f(4).o && !f(0).o); chk('rekora fark', f(2).fark === 70 && f(2).en.id === 'r4');
  chk('öne çıkan 400 m değil', I.onde(I.rekorlar(R, P, R[4])).k === 'Fastest5k'); chk('eforu olmayan koşu', I.rekorlar(R, {}, R[0]).length === 0); }
chk('bütün mesafelerin adı var', Object.keys(RM.DIST).every(k => I.AD[k] && !/undefined/.test(I.senin(k)))); chk('iyelik', I.senin('Fastest5k') === "5K'n" && I.senin('FastestMile') === '1 milin' && I.senin('FastestHalfMarathon') === 'yarı maratonun' && I.senin('Fastest400') === '400 metren');
// bölüm: her tam kilometre, kilometre tablosuyla aynı; parçalar bütünü verir; duruş süreye girer, tempoya girmez
{ const q = run(3, { min: 40, v0: 2.8 }), s = { time: q.time, distance: q.dist.map(x => x - q.dist[0]), velocity_smooth: q.v, heart_rate: q.hr, altitude: q.alt };
  for (const k of RM.kmSplits(s).filter(k => k.len === 1000)) { const b = I.bolum(s, (k.km - 1) * 1000, k.km * 1000, 'km'); chk('km ' + k.km, yak(b.pace, k.pace, 0.01) && yak(b.hr, k.hr, 0.01) && yak(b.dist, 1000, 0.01), [b, k]); }
  const T = s.time.at(-1), a = I.bolum(s, 0, 700, 'dk'), b = I.bolum(s, 700, T, 'dk'), t = I.bolum(s, 0, T, 'dk'); chk('dakika parçaları', yak(a.dist + b.dist, t.dist, 0.01) && yak(a.sure + b.sure, T, 0.01) && yak(a.sure, 700, 0.01), [a, b]);
  const d = { time: [0, 100, 200, 300], distance: [0, 300, 300, 600] }, z = I.bolum(d, 0, 600, 'km'); chk('duruş', z.sure === 300 && yak(z.pace, 200 / 0.6, 0.01), z); chk('ters aralık', I.bolum(d, 5, 5, 'km') === null); }
// güç: düzde hız ve kiloyla orantılı, yokuşta artar, inişte azalır; eğim Minetti'nin ölçtüğü uç değerleri tutar; saatin gücü varsa o
{ const s = e => { const n = 900; return { time: Array.from({ length: n }, (_, i) => i), distance: Array.from({ length: n }, (_, i) => i * 3), velocity_smooth: Array(n).fill(3), altitude: Array.from({ length: n }, (_, i) => i * 3 * e) }; }, w = e => I.guc(s(e), 70).ort;
  chk('düz yol 70 kg 3 m/sn', yak(w(0), 203, 5), w(0)); chk('yokuş', w(0.05) > 1.25 * w(0) && w(-0.05) < 0.85 * w(0), [w(0.05), w(-0.05)]);
  const c = i => (I.watt(3, i, 70) - I.watt(3, 0, 70)) / (70 * 3 * RM.ETA) + 3.6; chk('Minetti −%20: 1,73 ± 0,36', yak(c(-0.2), 1.73, 0.36), c(-0.2));
  chk('titreyen yükselti yokuş sayılmaz', yak(I.guc({ ...s(0), altitude: s(0).altitude.map((_, i) => i % 2) }, 70).ort, w(0), 6)); const o = I.guc({ ...s(0), watts: Array(900).fill(250) }, 70); chk('saatin ölçtüğü güç', o.olculen && yak(o.ort, 250, 0.1), o.ort);
  chk('kilosuz tahmin yok', I.guc(s(0), null) === null && I.guc({}, 70) === null); }
// verimlilik ve kadans: kolay ve sert koşu aynı değeri verir; 8 atım düşen nabız daha verimli; kadans tempoya göre
{ const runs = [], perf = {}; for (let k = 40; k > 0; k--) { const v = 2.5 + (k % 6) * 0.12, r = { id: 'h' + k, t: NOW - k * 3 * DAY, dist: v * 2700, time: 2700, v, cad: 150 + 9 * v + (k % 3 - 1), sport: 'Run' }; runs.push(r); perf[r.id] = { hr: 60 + 36 * v + (k % 2 ? 1 : -1), mx: 190, be: {} }; }
  const koy = (id, v, hr, cad) => { runs.push({ id, t: NOW - 36e5, dist: v * 2700, time: 2700, v, cad, sport: 'Run' }); perf[id] = { hr, mx: 180, be: {} }; const A = C.analyze({ runs, perf, lt: {}, dec: {} }, { rest: 50, max: 195, lthr: 180, by: '1995' }, NOW), r = runs.pop(); return [A, r]; };
  const [A1, r1] = koy('a', 2.5, 150, 172.5), [A2, r2] = koy('b', 3.0, 168, 177), [A3, r3] = koy('c', 2.7, 149.2, 186), e1 = I.verim(A1, r1), e2 = I.verim(A2, r2), e3 = I.verim(A3, r3);
  chk('kolay ve sert aynı', yak(e1.v, e2.v, 0.03), [e1, e2]); chk('düşük nabız en verimli', e3.en && e3.v > e1.v + 0.15 && !e1.en, e3); chk('kadans olağan', !I.kadans(A1, r1).fark && !I.kadans(A2, r2).fark, [I.kadans(A1, r1), I.kadans(A2, r2)]); chk('kadans sık', I.kadans(A3, r3).fark && I.kadans(A3, r3).d > 8);
  chk('interval koşusunda verim yok', I.verim({ ...A1, dec: { a: { k: 'int' } } }, r1) === null); const q = I.seri(A1, r1, 'cad'); chk('seri', q.rows.length === 20 && q.rows.at(-1).x === r1.t && q.rows.every((p, i) => !i || p.x > q.rows[i - 1].x) && q.n === 10, q.rows.length);
  // antrenörün sözleri, iki düzende de
  perf.h20.be = { Fastest5k: 1300 }; for (let k = 21; k < 28; k++) perf['h' + k].be = { Fastest5k: 1700 + k, Fastest1k: 300 };
  const [B] = koy('c', 2.7, 149.2, 186); B.perf.c.be = { Fastest5k: 1500, Fastest1k: 280 }; for (const ekip of ['', '1']) { B.prefs = { ...B.prefs, ekip }; B.perf.c.be.Fastest1k = 320; const rep = C.runReport(r3, {}, B, { kg: 70 }), t = rep.items.map(x => x.t).join(' | '); chk('sözler ' + ekip, /en hızlı 2\. 5K'n/i.test(t) && /186/.test(t) && rep.items.some(x => x.k === 'Verim') && !/undefined|NaN|null|\{/.test(t), t);
    B.perf.c.be.Fastest1k = 280; B.perf.c.be.Fastest5k = 1290; const t2 = C.runReport(r3, {}, B, {}).items.find(x => x.k === 'Rekor').t; chk('iki rekor birlikte ' + ekip, /5K/.test(t2) && /1K/.test(t2) && /Aynı koşuda/.test(t2), t2); B.perf.c.be.Fastest5k = 1500; } }
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); } console.log('analiz tamam');

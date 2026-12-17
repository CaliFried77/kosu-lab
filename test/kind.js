// Akıştan koşu türü testi (1.3): 3 × 8 dk eşik tekrarı içeren koşu ortalama nabzı yüzünden "Kolay/Tempo" sayılmamalı;
// tür kalıcı özete (DATA.decOf → st.dec[id].k) yazılır, classify bunu kullanır, ertesi gün sert antrenman önerilmez.
// Çalıştır: node test/kind.js   (kaynak: KOSU_SRC ya da ../app)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js'), { DATA } = require(SRC + '/data.js'), { run } = require('./events.js'), RM = global.RM;
const DAY = 864e5, NOW = new Date(2026, 11, 10, 19, 0).getTime(), fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
function athlete(s) {
  const runs = [], perf = {};
  for (let k = 0; k < 30; k++) { const v = 2.4 + (k % 6) * 0.15, r = { id: 'r' + k, t: NOW - DAY - (30 - k) * 3 * DAY, dist: v * 3000, time: 3000, v, name: 'Run', sport: 'Run' }; runs.push(r); perf[r.id] = { hr: 60 + 38 * v + 4, mx: 188, be: {} }; }
  const last = { id: 'x', t: NOW - DAY + 36e5, dist: s.dist[s.dist.length - 1], time: s.time[s.time.length - 1], name: 'Run', sport: 'Run' }; last.v = last.dist / last.time;
  runs.push(last); perf.x = { hr: mean(s.hr), mx: Math.max(...s.hr), be: {} };
  return { runs, perf, lt: {} };
}
const strm = s => ({ time: s.time, velocity_smooth: s.v, heart_rate: s.hr, distance: s.dist, altitude: s.alt });
// 10 dk ısınma, 3 × 8 dk eşik (2 dk ara), soğuma: 58 dk; ortalama nabız eşiğin %90'ı → eski kural "Kolay" diyordu
const S = run(31, { min: 58, v0: 2.45, reps: 3, rp: [480, 600], rf: 1.25 }), D = athlete(S), A0 = C.analyze(D, { rest: 50, max: 192 }, NOW);
const q = DATA.decOf(RM, strm(S), D.runs[D.runs.length - 1], A0.reg.b), A1 = C.analyze({ ...D, dec: { x: q } }, { rest: 50, max: 192 }, NOW);
const c0 = C.classify(D.runs[D.runs.length - 1], A0), c1 = C.classify(D.runs[D.runs.length - 1], A1), w0 = C.coach(A0), w1 = C.coach(A1);
console.log({ ortNabizEsigin: +(c0.f).toFixed(2), akistanTur: q.k, once: c0.name + ' → ertesi gün ' + w0.type, sonra: c1.name + ' → ertesi gün ' + w1.type });
chk('decOf türü interval buluyor', q.k === 'int', q.k);
chk('classify akıştan türü kullanıyor', c1.k === 'int', c1.k);
chk('ertesi gün sert antrenman yok', !['thr', 'int', 'spd', 'long'].includes(w1.kind), w1.kind);
chk('koşu raporu da interval diyor', C.runReport(D.runs[D.runs.length - 1], strm(S), A1).kind.k === 'int');
// olaysız sabit koşu: tür yok, ortalama nabızdan gelen tür kalır
{ const s = run(32, { min: 50 }), q2 = DATA.decOf(RM, strm(s), { time: 3000 }, 38); chk('sabit koşuda akış türü yok', q2.k === null, q2.k); }
// progresif: tempo her km biraz artıyor
{ const s = run(33, { min: 50 }); const n = s.v.length; s.v = s.v.map((x, i) => x * (0.9 + 0.25 * i / n)); let d = 0; s.dist = s.v.map((x, i) => (d += x * (i ? s.time[i] - s.time[i - 1] : 0)));
  const k = RM.streamKind(strm(s)); chk('progresif bulunuyor', k && k.k === 'prog', k && k.k); }
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('kind tamam');

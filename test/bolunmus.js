// Bölünmüş koşu ve yürüme molalı koşu (Kerem, 19 Ara): arkadaşla yavaş koşu (araya yürüyüşler) + 5 dk sonra açılan 280 m'lik eve koşu.
// Antrenör iki kaydı tek antrenman saymalı, kısa parçayı "son koşu" diye yorumlamamalı; yürüyüş molaları interval sayılmamalı.
// Çalıştır: TZ=Europe/Istanbul node test/bolunmus.js   (kaynak: KOSU_SRC ya da ../app)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js');
const DAY = 864e5, NOW = new Date(2026, 11, 19, 22, 45).getTime(), fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
const S = { rest: 50, max: 192, lthr: 182 };
function data(extra) {
  const runs = [], perf = {};
  for (let d = 90, k = 0; d > 3; d -= 3, k++) { const v = 2.6 + (k % 5) * 0.05, t = new Date(NOW - d * DAY).setHours(21, 0, 0, 0), r = { id: 'h' + k, t, dist: v * 2700, time: 2700, v, name: 'Run', sport: 'Run' }; runs.push(r); perf[r.id] = { hr: 60 + 36 * v, mx: 180, be: {} }; }
  for (const [id, h, m, s, km, sec, hr] of extra) { const t = new Date(2026, 11, 19, h, m, s).getTime(), r = { id, t, dist: km * 1000, time: sec, v: km * 1000 / sec, name: 'Run', sport: 'Run' }; runs.push(r); perf[id] = { hr, mx: hr + 7, be: {} }; }
  runs.sort((a, b) => a.t - b.t); return { runs, perf, dec: {}, lt: {} };
}
const MAIN = ['ana', 21, 31, 32, 7.546, 3403, 148], HOME = ['eve', 22, 33, 55, 0.284, 55, 177];
const A = C.analyze(data([MAIN, HOME]), S, NOW), A1 = C.analyze(data([MAIN]), S, NOW);

// 1 iki kayıt tek antrenman
chk('kısa kayıt ana kaydın parçası', A.part.eve === 'ana' && !A.part.ana, JSON.stringify(A.part));
chk('son koşu ana kayıt', C.lastRun(A).id === 'ana');
const ss = C.session(A, A.runs.at(-1)); chk('toplam mesafe', Math.abs(ss.dist - 7830) < 1 && ss.runs.length === 2, ss.dist);
const w = C.coach(A); chk('Koşu tamam toplamı söyler', w.kind === 'done' && /^7,8 km /.test(w.text) && /İki kaydı tek antrenman saydım/.test(w.text) && !/tempo|eşik/i.test(w.text.split('.')[0]), w.text);
chk('kısa sert parça bugünü sert gün yapmaz', C.lastHard(A, Infinity) !== C.lday(NOW), C.lastHard(A, Infinity));
const P = C.weekPlan(A), P1 = C.weekPlan(A1);
chk('parça ayrı seans kapatmaz', P.ses.filter(s => s.done).length === P1.ses.filter(s => s.done).length, P.ses.map(s => s.k + ':' + (s.done && s.done.id)).join(' '));
chk('parçanın km\'si haftaya sayılır', Math.abs(P.doneKm - P1.doneKm - 0.284) < 1e-6, P.doneKm + ' ' + P1.doneKm);
// 2 not: kolay önerilen gün ana kayıt kolaydı → uyum iyi; 55 sn'lik parçadan model sapması yok
const n = C.note(A, A, { mem: { adv: [{ d: C.dayStart(NOW), kind: 'easy', type: 'Kolay koşu', e2: 160 }] } }), u = n.topics.find(t => t.k === 'Uyum'), son = n.topics.find(t => t.k === 'Son koşu');
chk('uyum ana kayda bakar', u && u.tone === 'good' && /148/.test(u.obs), u && u.obs);
chk('son koşu ana kayıttan', !son || !/60 atım|177/.test(son.obs), son && son.obs);
// 3 parçanın sayfası: tür cümlesi antrenmanın parçası olduğunu söyler, plan uyumu yazmaz
const rep = C.runReport(A.runs.find(r => r.id === 'eve'), {}, A);
chk('parça sayfası', rep.part && rep.part.id === 'ana' && rep.part.after && /aynı antrenmanın parçası; aralarında 6 dakika var.*toplam 7,8 km/.test(rep.items.find(i => i.k === 'Tür').t), rep.items[0] && rep.items[0].t);
const rv = C.runReview(A.runs.find(r => r.id === 'eve'), {}, rep, A, { adv: [{ d: C.dayStart(NOW), kind: 'easy', type: 'Kolay koşu' }] });
chk('parçada plan uyumu yok', !rv.plan, JSON.stringify(rv.plan));
// 4 iki ayrı koşu (aralarında 3 saat) birleşmez
const A2 = C.analyze(data([['sabah', 9, 0, 0, 6, 2100, 150], ['aksam', 21, 0, 0, 5, 1800, 152]]), S, NOW);
chk('saatler arası koşular ayrı', !Object.keys(A2.part).length, JSON.stringify(A2.part));

// 5 yürüme molalı yavaş koşu interval değil; gerçek interval hâlâ interval
const strm = segs => { const time = [], v = [], hr = []; let t = 0; for (const [sec, sp, h] of segs) for (let i = 0; i < sec; i += 5) { time.push(t); v.push(sp + 0.15 * Math.sin(t * 1.7) + 0.2 * Math.sin(t * 0.02)); hr.push(h); t += 5; } return { time, v, hr }; };
const walk = strm([[600, 2.4, 152], [120, 1.4, 120], [480, 2.4, 156], [150, 1.4, 118], [300, 2.35, 150], [160, 1.3, 118], [540, 2.4, 158], [180, 1.4, 120], [600, 2.4, 160], [120, 1.4, 125], [300, 2.4, 158], [60, 4, 183]]);
const cap = RM.hrZones(S.lthr)[1].hi;
chk('nabız şartı olmadan eski kural yürüme molalı koşuyu tekrar sanıyordu', RM.reps(walk.time, walk.v).length >= 3, RM.reps(walk.time, walk.v).length);
chk('yürüme molalı koşu interval değil', RM.reps(walk.time, walk.v, { hr: walk.hr, cap }).length === 0, RM.reps(walk.time, walk.v, { hr: walk.hr, cap }).length);
const segI = [[600, 2.5, 140]]; for (let i = 0; i < 5; i++) segI.push([180, 3.9, cap + 8], [120, 2.2, 145]); segI.push([600, 2.5, 140]);
const iv = strm(segI);
chk('gerçek interval nabız şartıyla da bulunur', RM.reps(iv.time, iv.v, { hr: iv.hr, cap }).length === 5, RM.reps(iv.time, iv.v, { hr: iv.hr, cap }).length);
chk('streamKind nabız şartını kullanır', !RM.streamKind({ time: walk.time, velocity_smooth: walk.v, heart_rate: walk.hr }, { cap }) && RM.streamKind({ time: iv.time, velocity_smooth: iv.v, heart_rate: iv.hr }, { cap }).k === 'int');

console.log('koşu tamam:', w.text);
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('bölünmüş koşu tamam');

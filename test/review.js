// 5.4 Koşu incelemesi (COACH.runReview): sentetik interval akışında tekrar tablosu, plana uyum, nabız kayması,
// benzer koşular, bölge grubu uyaranı ve sonraki koşu. Çalıştır: node test/review.js   (kaynak: KOSU_SRC ya da ../app)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js'), { run } = require('./events.js');
const DAY = 864e5, NOW = new Date(2026, 11, 10, 20, 0).getTime(), fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
const runs = [], perf = {};
for (let k = 0; k < 40; k++) { const v = 2.5 + (k % 5) * 0.1, r = { id: 'h' + k, t: NOW - (k + 2) * 3 * DAY, dist: v * 2700, time: 2700, v, name: 'Run', sport: 'Run' }; runs.push(r); perf[r.id] = { hr: 60 + 36 * v + (k < 3 ? 0 : 3), mx: 185, be: {} }; }
// interval: 6 × 90 sn, periyot 240 sn
const s0 = run(7, { min: 45, reps: 6, rp: [90, 240], rf: 1.4, v0: 2.6 }), s = { time: s0.time, velocity_smooth: s0.v, heart_rate: s0.hr, distance: s0.dist, altitude: s0.alt };
const r = { id: 'x', t: NOW - 3600e3, dist: s0.dist[s0.dist.length - 1], time: s0.time[s0.time.length - 1], name: 'Run', sport: 'Run' }; r.v = r.dist / r.time;
runs.push(r); perf.x = { hr: s0.hr.reduce((a, b) => a + b, 0) / s0.hr.length, mx: Math.max(...s0.hr), be: {} };
const A = C.analyze({ runs, perf, lt: {}, dec: {} }, { rest: 50, max: 192, lthr: 182 }, NOW), rep = C.runReport(r, s, A);
const V = C.runReview(r, s, rep, A, { adv: [{ d: C.dayStart(r.t), kind: 'easy', type: 'Kolay koşu' }], next: { type: 'Kolay koşu', text: '40 dk.' } });
console.log({ tur: rep.kind.k, tekrar: V.iv && V.iv.reps.map((x, i) => x.dur + 's ' + Math.round(x.hr) + (V.iv.recs[i] ? ' ara ' + V.iv.recs[i].dur + ' −' + V.iv.recs[i].drop : '')), plan: V.plan, benzer: V.similar && V.similar.rows.length, uyaran: V.gain && V.gain.min.map(Math.round) });
chk('5.4a 6 tekrar bulundu, her biri ~90 sn', V.iv && V.iv.reps.length === 6 && V.iv.reps.every(x => Math.abs(x.dur - 90) <= 12), V.iv && V.iv.reps.map(x => x.dur).join());
chk('5.4a tekrar temposu koşunun ortalamasından hızlı, aralarda nabız düşüyor', V.iv && V.iv.reps.every(x => x.v > r.dist / r.time) && V.iv.recs.length === 5 && V.iv.recs.every(x => x.drop > 0));
chk('5.4b kolay önerilen günde interval → uymadı', V.plan && V.plan.ok === false && /kolay/.test(V.plan.said) && /interval/i.test(V.plan.did), JSON.stringify(V.plan));
chk('5.4c intervalde nabız kayması, km verimi ve benzer koşu yok', !V.drift && !V.km.length && !V.similar);
chk('5.4e bölge grubu süreleri toplamı ≈ koşu süresi', V.gain && Math.abs(V.gain.min.reduce((a, b) => a + b, 0) * 60 - r.time) < 120, V.gain && V.gain.min.join());
chk('5.4f sonraki koşu geçiyor', V.next && V.next.type === 'Kolay koşu');
// benzer koşular: yalnız ölçülmüş nabız, tempo düzeltmesi modelin eğimiyle
const easy = { id: 'e', t: NOW - 1800e3, dist: 7000, time: 7000 / 2.7, v: 2.7, name: 'Run', sport: 'Run' }; runs.push(easy); perf.e = { hr: 60 + 36 * 2.7, mx: 170, be: {} };
const A2 = C.analyze({ runs, perf, lt: {}, dec: {} }, { rest: 50, max: 192, lthr: 182 }, NOW), V2 = C.runReview(easy, {}, C.runReport(easy, {}, A2), A2, {});
chk('5.4d benzer koşular bulundu, son satır bu koşu', V2.similar && V2.similar.rows.length >= 3 && V2.similar.rows[V2.similar.rows.length - 1].id === 'e', JSON.stringify(V2.similar && V2.similar.rows.map(x => x.id)));
chk('5.4d düzeltilmiş nabız: ilk benzer koşudan bu yana düştü (eski koşular 3 atım yüksekti)', V2.similar && V2.similar.d < -1, V2.similar && V2.similar.d);
// seyrek akış (≈23 sn), sabit koşu + dalgalı hızlı bitiş: tekrar tablosu çıkmamalı (koşu tekrarlı sınıflanmadı)
const T3 = [], V3 = [], H3 = [], D3 = []; for (let i = 0; i < 120; i++) { const f = i >= 100, x = f ? (i % 3 === 2 ? 2.9 : 3.6) : 2.6 + (i % 3) * 0.05; T3.push(i * 23); V3.push(x); H3.push(f ? 185 : 166); D3.push(i ? D3[i - 1] + x * 23 : 0); }
const s3 = { time: T3, velocity_smooth: V3, heart_rate: H3, distance: D3 }, r3 = { id: 'p', t: NOW - 900e3, dist: D3[119], time: T3[119], name: 'Run', sport: 'Run' }; r3.v = r3.dist / r3.time;
const rep3 = C.runReport(r3, s3, A), V4 = C.runReview(r3, s3, rep3, A, {});
chk('5.4a seyrek akışta dalgalı hızlı bitiş interval sayılmaz', rep3.kind.k !== 'int' && !V4.iv, rep3.kind.k);
// asıl uyaran: tabanda 20, tempoda 31, aerobik tavanda 8 dk. Katların dakikası dengedeki payına göre tartılır → tempo ve eşik; akış yoksa saklanan özetten okunur
const uy = kt => C.runReview(r3, {}, { kind: { k: 'easy' } }, { ...A, dec: { p: { kt } } }, {}).gain, G = uy([20, 31, 8, 0]);
chk('5.4e asıl uyaran payına göre en çok çalışan kat', G && G.main === 1 && uy([60, 3, 0, 0]).main === 0 && uy([25, 6, 12, 2]).main === 2 && uy([25, 1, 1, 4]).main === 3, G && G.main);
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('review tamam');

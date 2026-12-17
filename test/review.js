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
console.log({ tur: rep.kind.k, tekrar: V.reps && V.reps.map(x => Math.round(x.dur) + 's ' + Math.round(x.pace) + ' ' + Math.round(x.hr) + (x.rec ? ' ara ' + x.rec.dur + ' −' + Math.round(x.rec.drop) : '')), plan: V.plan, kayma: V.drift && V.drift.pct.toFixed(1), benzer: V.similar && V.similar.rows.length, uyaran: V.gain && V.gain.min.map(Math.round) });
chk('5.4a 6 tekrar bulundu, her biri ~90 sn', V.reps && V.reps.length === 6 && V.reps.every(x => Math.abs(x.dur - 90) <= 12), V.reps && V.reps.map(x => x.dur).join());
chk('5.4a tekrar temposu koşunun ortalamasından hızlı, aralarda nabız düşüyor', V.reps && V.reps.every(x => x.pace < r.time / r.dist * 1000) && V.reps.slice(0, -1).every(x => x.rec && x.rec.drop > 0));
chk('5.4b kolay önerilen günde interval → uymadı', V.plan && V.plan.ok === false && /kolay/.test(V.plan.said) && /interval/i.test(V.plan.did), JSON.stringify(V.plan));
chk('5.4c nabız kayması ve km verimi', V.drift && V.drift.km.length >= 5 && isFinite(V.drift.pct), JSON.stringify(V.drift && V.drift.pct));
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
chk('5.4a seyrek akışta hızlı bitiş: RM.reps dalgayı tekrar sanıyor ama koşu tekrarlı değilse tablo yok', RM.reps(T3, V3).length >= 3 && rep3.kind.k !== 'int' && !V4.reps, rep3.kind.k + ' ' + (V4.reps && V4.reps.length));
// asıl uyaran: eşikte 31 dk, anaerobikte 13 dk → eşik (2 dk eşiğini geçen anaerobik süre tek başına baskın sayılmaz)
const G = C.runReview(r3, {}, { kind: { k: 'easy' }, zt: [60, 60, 0, 1200, 660, 700, 80] }, A, {}).gain;
chk('5.4e asıl uyaran en çok süre geçen yoğun grup', G && G.main === 1, G && G.main);
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('review tamam');

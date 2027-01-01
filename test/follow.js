// Takip testi: antrenör bir koşudan sonra öneri verir (COACH.follow), sonraki uygun koşuda sonucuna bakar (COACH.fuSay).
// Çalıştır: node test/follow.js   (kaynak: KOSU_SRC ya da ../app)
const KY = require('./kayma-kaydi.cjs');
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js');
const DAY = 864e5, NOW = new Date(2026, 11, 10, 19, 0).getTime(), fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
const S = { rest: 50, max: 192, lthr: 182 };
// 40 günlük düzenli geçmiş (her 3 günde 45 dk) + istenen koşular: [gün önce, km, saniye, nabız, dec]
function data(extra) {
  const runs = [], perf = {}, dec = {};
  for (let d = 90, k = 0; d > 12; d -= 3, k++) { const v = 2.6 + (k % 5) * 0.05, t = new Date(NOW - d * DAY).setHours(21, 0, 0, 0), r = { id: 'h' + k, t, dist: v * 2700, time: 2700, v, name: 'Run', sport: 'Run' }; runs.push(r); perf[r.id] = { hr: 60 + 36 * v, mx: 180, be: {} }; }
  extra.forEach(([d, km, sec, hr, q], i) => { const t = new Date(NOW - d * DAY).setHours(21, 0, 0, 0), r = { id: 'x' + i, t, dist: km * 1000, time: sec, v: km * 1000 / sec, name: 'Run', sport: 'Run' }; runs.push(r); perf[r.id] = { hr, mx: hr + 15, be: {} }; if (q) dec[r.id] = { m: 1, algo: 2, k: null, c: 0.02, e: [], dh: 0, dv: 0, s: 0, p: null, h: 0, l: 0, ...q, ...(q.p != null ? { ky: KY(q.p) } : {}) }; });
  runs.sort((a, b) => a.t - b.t); return { runs, perf, dec, lt: {} };
}
const A = (ex, at = NOW) => C.analyze(data(ex), S, at);
const day = d => C.dayStart(new Date(NOW - d * DAY).setHours(21, 0, 0, 0));
const say = (a, fu) => C.fuSay(a, fu, a.runs.at(-1));

// 1 hızlı başlangıç: öneri doğar, sonraki benzer koşuda eşit tempo → olumlu sonuç
{ const a1 = A([[2, 8, 2900, 150, { h: 0.07 }]]), f1 = C.follow(a1, [], []);
  chk('fade öneri doğar', f1.length === 1 && f1[0].k === 'fade' && f1[0].b === 0.07, JSON.stringify(f1));
  const t1 = say(a1, f1); chk('fade öneri metni', t1 && t1.k === 'Takip' && /ikinci yarıyı ilk yarıdan %7 yavaş/.test(t1.obs) && /ilk iki kilometreyi/.test(t1.act), t1 && t1.obs);
  const a2 = A([[4, 8, 2900, 150, { h: 0.07 }], [1, 8.2, 2950, 148, { h: -0.01 }]]), f2 = C.follow(a2, C.follow(A([[4, 8, 2900, 150, { h: 0.07 }]], NOW - 3 * DAY), [], []), []);
  chk('fade sonucu evet', f2[0].res && f2[0].res.ok === 'yes', JSON.stringify(f2));
  const t2 = say(a2, f2); chk('fade sonuç metni', t2 && t2.tone === 'good' && /^Geçen sefer ilk yarıyı sakin başla demiştim\. Bu koşuda ikinci yarın ilk yarıdan %1 hızlıydı/.test(t2.obs) && t2.s > 0.85, t2 && t2.obs);
  chk('aynı girdiyle tekrar çağrı sonucu değiştirmez', JSON.stringify(C.follow(a2, f2, [])) === JSON.stringify(f2));
  // yine hızlı başladıysa: sonuç hayır ve aynı koşudan yeni madde
  const a3 = A([[4, 8, 2900, 150, { h: 0.07 }], [1, 8, 2950, 150, { h: 0.08 }]]), f3 = C.follow(a3, C.follow(A([[4, 8, 2900, 150, { h: 0.07 }]], NOW - 3 * DAY), [], []), []);
  chk('fade sonucu hayır + yeni madde', f3[0].res.ok === 'no' && f3.length === 2 && f3[1].id === a3.runs.at(-1).id, JSON.stringify(f3));
  const t3 = say(a3, f3); chk('fade hayır metni', t3 && t3.tone === 'warn' && /ikinci yarı %8 yavaştı \(geçen sefer %7 yavaş\)/.test(t3.obs), t3 && t3.obs);
  // kısa koşu (mesafenin %60'ından az) sınama sayılmaz
  const a4 = A([[4, 8, 2900, 150, { h: 0.07 }], [1, 4, 1450, 150, { h: 0.0 }]]), f4 = C.follow(a4, C.follow(A([[4, 8, 2900, 150, { h: 0.07 }]], NOW - 3 * DAY), [], []), []);
  chk('kısa koşu fade sınaması değil', !f4[0].res, JSON.stringify(f4));
  // interval sınama sayılmaz
  const a5 = A([[4, 8, 2900, 150, { h: 0.07 }], [1, 8, 2900, 150, { h: 0.0, k: 'int' }]]), f5 = C.follow(a5, C.follow(A([[4, 8, 2900, 150, { h: 0.07 }]], NOW - 3 * DAY), [], []), []);
  chk('interval fade sınaması değil', !f5[0].res, JSON.stringify(f5)); }
// 2 nabız kayması: ≥ 40 dk sabit koşuda %6 → öneri; sonraki uzun koşuda %2 → evet, %6,5 → "daha iyi"
{ const a1 = A([[5, 10, 3900, 150, { s: 1, p: 0.06 }]], NOW - 4 * DAY), f1 = C.follow(a1, [], []);
  chk('drift öneri doğar', f1.length === 1 && f1[0].k === 'drift', JSON.stringify(f1));
  const a2 = A([[5, 10, 3900, 150, { s: 1, p: 0.06 }], [1, 10, 3950, 148, { s: 1, p: 0.02 }]]), f2 = C.follow(a2, f1, []);
  chk('drift sonucu evet', f2[0].res && f2[0].res.ok === 'yes', JSON.stringify(f2));
  const t2 = say(a2, f2); chk('drift metni', /^Geçen sefer uzun koşuyu biraz yavaş koş demiştim\. Bu koşuda nabız kayması %2 \(geçen sefer %6\)\./.test(t2.obs), t2.obs);
  const a3 = A([[5, 10, 3900, 150, { s: 1, p: 0.09 }], [1, 10, 3950, 148, { s: 1, p: 0.065 }]]), f3 = C.follow(a3, C.follow(A([[5, 10, 3900, 150, { s: 1, p: 0.09 }]], NOW - 4 * DAY), [], []), []);
  chk('drift daha iyi', f3[0].res.ok === 'better', JSON.stringify(f3[0].res)); }
// 3 kolay/uzun gün sınırın üstünde: yalnız o güne kolay ya da uzun önerildiyse; "maraton temposunda bitir" önerisinde sayılmaz
{ const adv = [{ d: day(3), at: day(3) + 3600e3, kind: 'long', type: 'Uzun koşu', text: '10 km uzun koşu, nabız 157 altında.', e2: 157 }]; // eski, düşük sınırla verilmiş öneri: bugünkü sınır (163) geçerli
  const a1 = A([[3, 10, 3800, 170, { l: -0.2 }]], NOW - 2 * DAY), f1 = C.follow(a1, [], adv);
  chk('hot öneri doğar', f1.length === 1 && f1[0].k === 'hot' && f1[0].cap === 163, JSON.stringify(f1));
  const t1 = say(a1, f1); chk('hot metni', t1 && /^Dün uzun koşu demiştim; son kilometrede hızlanmışsın, nabız ortalaman 170 oldu, sınır 163 atımdı\./.test(t1.obs), t1 && t1.obs);
  const adv2 = adv.concat({ d: day(1), at: day(1) + 3600e3, kind: 'easy', type: 'Kolay koşu', text: '6 km kolay.', e2: 163 });
  const a2 = A([[3, 10, 3800, 170, { l: -0.2 }], [1, 6, 2500, 152, { l: -0.01 }]]), f2 = C.follow(a2, f1, adv2);
  chk('hot sonucu evet', f2[0].res && f2[0].res.ok === 'yes', JSON.stringify(f2));
  const adv3 = [{ ...adv[0], text: '10 km uzun koşu; son 2 km\'yi maraton temposunda (5:40/km) bitirebilirsin.' }];
  chk('maraton bitişi önerisinde hot yok', !C.follow(a1, [], adv3).some(x => x.k === 'hot'));
  chk('öneri kaydı yoksa hot yok', !C.follow(a1, [], []).some(x => x.k === 'hot')); }
// 4 süre: 35 günde uygun koşu gelmezse madde düşer (sonuç yok, yeni koşuda yeniden doğabilir); 7 günden eski koşudan madde doğmaz
{ const a = A([[10, 8, 2900, 150, { h: 0.07 }]]);
  chk('7 günden eski koşudan öneri yok', !C.follow(a, [], []).length);
  const it = [{ k: 'fade', id: 'old', t: NOW - 70 * DAY, b: 0.07, dist: 8000, time: 2900 }];
  chk('60 gün geçen madde silinir', !C.follow(A([]), it, []).length); }
// 5 not: takip varken aynı koşunun Uyum konusu tekrar edilmez
{ const adv = [{ d: day(1), at: day(1) + 3600e3, kind: 'long', type: 'Uzun koşu', text: '10 km uzun koşu, nabız 163 altında.', e2: 163 }];
  const a = A([[1, 10, 3800, 170, { l: -0.2 }]]), fu = C.follow(a, [], adv), n = C.note(a, a, { mem: { adv, fu } });
  const ks = n.topics.map(t => t.k);
  chk('notta Takip var, Uyum yok', ks.includes('Takip') && !ks.includes('Uyum'), ks.join(','));
  console.log('not:', n.paras.join(' | ')); }

// 6 bugünkü öneri açık takip maddesini hatırlatır (yalnız uyan seans türünde)
{ const a = A([]), it = { k: 'drift', id: 'q', t: NOW - 3 * DAY, b: 0.07, dist: 10000, time: 4000 };
  const w = C.coach({ ...a, fu: [it] }), w0 = C.coach(a);
  chk('hatırlatma yalnız uzun koşuda', w.kind === 'long' ? /nabzın ikinci yarıda %7 kaymıştı/.test(w.text) : w.text === w0.text, w.kind + ': ' + w.text);
  const w2 = C.coach({ ...a, fu: [{ ...it, res: { id: 'z', t: NOW, ok: 'yes' } }] }); chk('sonuçlanmış madde hatırlatılmaz', !/kaymıştı/.test(w2.text)); }
console.log(fails.length ? 'BAŞARISIZ:\n- ' + fails.join('\n- ') : 'takip: tüm kontroller geçti');
process.exit(fails.length ? 1 : 0);

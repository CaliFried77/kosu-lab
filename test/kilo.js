// Kilo analizi (COACH.weight): bilinen gidiş ve km ilişkisi geri bulunuyor mu, sabit kiloda yalancı sonuç az mı?   Çalıştır: node test/kilo.js
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js'), assert = require('assert');
const DAY = 864e5, NOW = new Date(2026, 11, 29, 12).getTime();
let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, g = s => { let u = 0; for (let i = 0; i < 12; i++) u += rnd(); return (u - 6) * s; };
const seri = (f, step = 4, n = 360, sd = 0.5) => { const o = []; for (let d = n; d >= 0; d -= step) o.push({ x: NOW - d * DAY, y: f(d) + g(sd) }); return o; };
const kosu = km => { const runs = []; for (let d = 390; d >= 0; d -= 3) runs.push({ t: NOW - d * DAY, dist: km(d) * 3000 / 7 }); return { runs, pred: () => 1462 }; }; // km(d): haftalık km
const dalga = d => 15 + 10 * Math.sin(d / 40);

const say = (f, ok) => { let k = 0; for (let i = 0; i < 100; i++) if (ok(C.weight(seri(f, 4, 360, 0.25), null, null, NOW))) k++; return k; }; let w;
const guc = { yavas: say(d => 75 + 0.4 * Math.min(d, 60) / 7, q => q.dir === -1 && !q.fast), hizli: say(d => 75 + 1.2 * Math.min(d, 30) / 7, q => q.fast), artis: say(d => 75 - 0.5 * Math.min(d, 40) / 7, q => q.dir === 1) };
console.log('100 denemede bulunan gidiş', guc); assert(guc.yavas >= 80 && guc.hizli >= 80 && guc.artis >= 80, 'gerçek gidiş kaçıyor');
assert.strictEqual(C.weight(seri(() => 75, 12), null, null, NOW).rate, undefined, 'seyrek ölçümde gidiş söylenmez');
assert.strictEqual(C.weight([], null, null, NOW), null); assert(C.weight([{ x: NOW, y: 75 }], null, null, NOW), 'tek ölçüm');
assert.strictEqual(C.weight(seri(() => 74.7), kosu(dalga), -2.6, NOW).s5, 30, '5K etkisi'); assert(!C.weight(seri(() => 75), kosu(dalga), 0.5, NOW).s5, '1 kg altında etki yazılmaz');
// kilo değişimi km'ye bağlı koşucu: haftada (15 − km) × 0,03 kg
const bagli = []; { let y = 76; for (let d = 360; d >= 0; d--) { y += (15 - dalga(d)) * 0.03 / 7 * 2; if (d % 4 === 0) bagli.push({ x: NOW - d * DAY, y: y + g(0.4) }); } }
w = C.weight(bagli, kosu(dalga), null, NOW); assert(w.rel.sig && w.rel.dn > w.rel.up, 'km ilişkisi bulunmalı');
// birkaç günlük sıçrama: bulunur, geri inişi hızlı kilo kaybı sayılmaz
w = C.weight(seri(d => 74.7 + (d <= 20 ? Math.max(0, 2.2 - (20 - d) * 0.14) : 0), 4, 360, 0.25), null, null, NOW); assert(w.jump && w.jump.d > 1.5 && w.jump.back > 0.5 && !w.fast, 'sıçrama ' + JSON.stringify(w.jump));
let fj = 0; for (let i = 0; i < 200; i++) if (C.weight(seri(() => 75), null, null, NOW).jump) fj++; assert(fj <= 16, 'yalancı sıçrama ' + fj);
let fd = 0, fr = 0; for (let i = 0; i < 200; i++) { const q = C.weight(seri(() => 75), kosu(dalga), null, NOW); if (q.dir) fd++; if (q.rel && q.rel.sig) fr++; }
console.log({ yalanciGidis: fd + '/200', yalanciIliski: fr + '/200', yalanciSicrama: fj + '/200' }); assert(fd <= 16 && fr <= 16, 'yalancı sonuç çok');
// sebep sorusu: belirgin değişimde sorar, cevap 28 gün geçerli, hızlı kayıpta ve hastalıkta hafta kolaya döner
{ const runs = [], perf = {}; for (let i = 1; i < 60; i++) { const id = 'r' + i, long = i % 4 === 0, v = 2.5 + (i % 9) * 0.05, dist = long ? 8800 : 6000; runs.push({ id, t: NOW - i * 2 * DAY, dist, time: dist / v, v, sport: 'Run', name: 'Koşu' }); perf[id] = { hr: 145 + (i % 9), mx: 196, be: {} }; }
  const D = C.lday(NOW), S = f => seri(f, 4, 360, 0.2);
  const run = (f, J = {}) => { const A = C.analyze({ runs, perf, dec: {}, lt: {} }, { rest: 55, max: 197, lthr: 180, wkN: 4, journal: J }, NOW); A.kg = f && C.weight(S(f), A, null, NOW); return A; };
  const hizli = d => 75 + 1.2 * Math.min(d, 30) / 7, yavas = d => 75 + 0.6 * Math.min(d, 60) / 7, artis = d => 75 - 0.7 * Math.min(d, 40) / 7, sert = A => C.weekPlan(A).ses.some(s => ['thr', 'int', 'spd', 'long'].includes(s.k) && !s.done);
  assert.strictEqual(C.kgAsk(run(null)), null); assert.strictEqual(C.kgAsk(run(() => 75)), null, 'sabit kiloda soru yok');
  let q = C.kgAsk(run(hizli)); assert(q && q.f === 'dn' && !q.say && /kg düştü\. Sence sebebi ne\?$/.test(q.q), JSON.stringify(q)); assert(C.kgAsk(run(yavas)), 'yavaş ama belirgin düşüş sorulur'); assert.strictEqual(C.kgAsk(run(artis)).f, 'up');
  assert(sert(run(hizli)), 'cevap yokken plan değişmez');
  const cv = (f, k, v, gun = 0) => run(f, { ['kilo' + (D - gun)]: { [k]: v } });
  for (const v of ['app', 'unk', 'ill']) { const A = cv(hizli, 'dn', v), w = C.coach(A); assert(!sert(A) && C.limits(A).why.some(x => /kilo/.test(x)), v + ' haftayı kolaylaştırmalı'); assert(!['thr', 'int', 'spd', 'long'].includes(w.kind), v + ' ' + w.kind); assert(/yalnız kolay koşu/.test(C.kgAsk(A).an[1]), v); }
  for (const v of ['diet', 'move']) { const A = cv(hizli, 'dn', v); assert(sert(A) && !C.limits(A).why.length && !/yalnız kolay/.test(C.kgAsk(A).say), v + ': isteyerek verilen kilo sert koşuyu kaldırmaz'); }
  assert(sert(cv(hizli, 'dn', 'scale')) && sert(cv(yavas, 'dn', 'diet')) && sert(cv(artis, 'up', 'eat')), 'tartı farkı, güvenli hız ve artış planı değiştirmez');
  assert(!sert(cv(yavas, 'dn', 'ill', 6)) && sert(cv(yavas, 'dn', 'ill', 7)), 'hastalık cevabı bir hafta geçerli');
  assert.strictEqual(C.kgAsk(cv(yavas, 'dn', 'diet', 20)).a, 'diet'); assert(!C.kgAsk(cv(yavas, 'dn', 'diet', 28)).a, 'dört hafta sonra yeniden sorulur'); assert(!C.kgAsk(cv(yavas, 'up', 'eat')).a, 'artış cevabı düşüşü açıklamaz');
  const all = [[hizli, 'dn'], [yavas, 'dn'], [artis, 'up'], [d => 75 + (d < 8 ? 2.4 : 0), 'up'], [d => 75 - (d < 8 ? 2.4 : 0), 'dn']]; let y = 0;
  for (const [f, k] of all) for (const [v] of C.kgAsk(run(f)).opts) { const x = C.kgAsk(cv(f, k, v)); assert(x.an.every(t => t && !/undefined|NaN|null/.test(t)), v + ' ' + x.an); if (process.env.V) console.log('-', x.q, '|', x.opts.find(o => o[0] === v)[1], '|', x.say); y++; }
  let bos = 0; for (let i = 0; i < 200; i++) { const A = run(null); A.kg = C.weight(seri(() => 75), null, null, NOW); if (C.kgAsk(A)) bos++; } console.log({ metin: y, yersizSoru: bos + '/200' }); assert(bos <= 6, 'yersiz soru ' + bos); }
console.log('Kilo testi geçti');

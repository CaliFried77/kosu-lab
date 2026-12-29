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
console.log('Kilo testi geçti');

// Saklanan öneri ile gerçek koşu. Çalıştırma: node test/advcheck.js
const assert = require('node:assert/strict');
const SRC = process.env.KOSU_SRC || require('node:path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js');
const C = require(SRC + '/coach.js');
const DAY = 864e5, now = Date.parse('2026-12-19T03:30:00+03:00');
const row = (age, fields = {}) => {
  const at = now - age * DAY - 6 * 36e5;
  return { d: C.dayStart(at), at, kind: 'easy', hrLo: 149, hrHi: 157, vLo: 2, vHi: 2.5, src: 'model', ...fields };
};
const run = (age, hr, pace, fields = {}) => ({ t: now - age * DAY - 36e5, time: pace * 5, dist: 5000, v: 1000 / pace, hr, ...fields });
function check(rows, data) {
  const perf = {};
  const runs = data.map(({ hr, hr0, ...r }, id) => {
    perf[id] = { hr, hr0 };
    return { ...r, id };
  }).sort((a, b) => a.t - b.t);
  return C.advCheck({ now, runs, perf }, rows);
}
const adv = [row(3), row(2, { kind: 'long' }), row(1), row(0)];
const recorded = [run(3, 149, 430), run(2, 157, 460), run(1, 158, 300)];
const saved = JSON.stringify({ adv, recorded });
// Gösterilen uçlar 500 ve 400 sn/km. Orta 450. Hatalar +20 ve −10, üst sınırı aşan koşu dışarıda.
const summary = check(adv, recorded);
assert.deepEqual(summary, { n: 3, inHr: 2, above: 1, paceErr: { n: 2, bias: 5, mae: 15 } });
assert.equal(JSON.stringify({ adv, recorded }), saved);
assert.equal(check([row(3)], [recorded[0]]).paceErr.bias, 20);
assert.equal(check([row(2)], [recorded[1]]).paceErr.bias, -10);
assert.equal(check([row(1)], [recorded[2]]).paceErr.n, 0);
assert.equal(check([row(1)], [run(1, 148, 420)]).above, 0);
assert.equal(check([row(1)], [run(1, 148, 420)]).paceErr.n, 0);

// Öneri 21.30, koşu 02.30. Aynı spor gününde, önceki takvim gününde başlayan öneri geçerli.
const r = run(0, 152, 450), a = row(0);
assert.equal(check([a], [r]).inHr, 1);
assert.equal(check([{ ...a, at: r.t + 1 }], [r]).n, 0);
assert.equal(check([{ d: a.d, at: a.at, kind: 'easy', e2: 157 }], [r]).n, 0);
assert.equal(check([{ ...a, hrLo: undefined }], [r]).n, 0);
assert.equal(check([row(1)], [r]).n, 0);
assert.equal(check([a, { ...a, at: a.at + 1, hrHi: 151 }], [r]).above, 1);
assert.equal(check([a, { ...a, at: r.t + 1, hrHi: 151 }], [r]).inHr, 1);
assert.equal(check([a, { d: a.d, at: a.at + 1, kind: 'rest' }], [r]).n, 0);
assert.equal(check([a], [r, { ...r, t: r.t + 1000 }]).n, 1);
assert.equal(check([a], [{ ...r, time: 899 }]).n, 0);
assert.equal(check([a], [{ ...r, time: 900 }]).n, 1);
assert.equal(check([a], [{ ...r, hr: null }]).n, 0);
assert.equal(check([row(179), row(180)], [run(179, 152, 450), run(180, 152, 450)]).n, 1);
assert.equal(check([a], [{ ...r, t: now + 1 }]).n, 0);
// Ham ortalama ile ham hız, tahmini nabız ve ayıklanmış hızın önüne geçer.
assert.equal(check([a], [{ ...r, hr0: 160 }]).above, 1);
assert.equal(check([a], [{ ...r, hr0: 152, hr: 160, v0: 2.5 }]).paceErr.bias, 50);
const noSpeed = check([{ ...a, vLo: null, vHi: null, src: null }], [r]);
assert.deepEqual(noSpeed, { n: 1, inHr: 1, above: 0, paceErr: { n: 0, bias: null, mae: null } });
const z1 = RM.hrZones(180)[0], rec = { ...a, kind: 'rec', hrLo: z1.lo, hrHi: z1.hi };
assert.equal(check([rec], [{ ...r, hr: z1.hi }]).inHr, 1);
assert.equal(check([rec], [{ ...r, hr: z1.hi + 1 }]).above, 1);
console.log('Öneri günleri, nabız sınırları, eski kayıtlar ve tempo hatası geçti.');

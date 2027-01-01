// Önerinin ve sonucun kendi koşullarını kullan. Çalıştırma: node test/takipkosul.js
const KY = require('./kayma-kaydi.cjs');
const assert = require('node:assert/strict');
const SRC = process.env.KOSU_SRC || require('node:path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js');
const C = require(SRC + '/coach.js');
const DAY = 864e5, now = Date.parse('2026-12-19T22:00:00+03:00');
const settings = { rest: 50, max: 192, lthr: 182 };
function pair(first, next, kind = 'drift', value = 0.02) {
  const D = { runs: [], perf: {}, dec: {}, lt: {} }, adv = [];
  for (const [i, cx] of [first, next].entries()) {
    const id = 'k' + i, t = now - (i ? 1 : 5) * DAY;
    D.runs.push({ id, t, time: 3900, dist: 10000, v: 10000 / 3900, sport: 'Run', name: 'Koşu',
      wx: cx && { temperature: cx.T, wind_speed: cx.w }, elev: cx?.el });
    D.perf[id] = { hr: kind === 'hot' && !i ? 168 : 150, mx: 185, be: {} };
    D.dec[id] = { s: kind === 'drift' ? 1 : 0, ky: KY(kind === 'drift' ? i ? value : 0.06 : 0), h: kind === 'fade' ? (i ? value : 0.07) : 0, e: [] };
    if (kind === 'hot') adv.push({ d: C.dayStart(t), at: t - 1000, kind: 'easy', e2: 161 });
  }
  const start = C.analyze(D, settings, now - 4 * DAY), A = C.analyze(D, settings, now);
  const pending = C.follow(start, [], adv);
  assert.equal(pending[0].k, kind);
  const saved = JSON.stringify(pending), fu = C.follow(A, pending, adv);
  assert.equal(JSON.stringify(pending), saved);
  assert.deepEqual(C.follow(A, pending, adv), fu);
  assert.deepEqual(C.follow(A, fu, adv), fu);
  const say = rows => C.fuSay(A, rows, A.runs.at(-1));
  const text = say(fu);
  assert.doesNotMatch([text.obs, text.why, text.act].join(' '), /NaN|undefined|±0,0|@|\d\s*\/\s*\d|(?:^|[.!?] )(?:Galiba|Bence) /);
  return { A, fu, pending, say, text };
}

// A ve E. İlk koşunun koşulları sonraki hava güncellemesinden etkilenmez.
const cool = pair({ T: 25, w: 0, el: 60 }, { T: 10, w: 0, el: 60 });
assert.deepEqual(cool.fu[0].cx, { T: 25, w: 0, el: 60 });
assert.deepEqual(cool.fu[0].res.cx, { T: 10, w: 0, el: 60 });
assert.equal(cool.fu[0].res.ok, 'yes');
assert.match(cool.text.obs, /15 derece daha serin/);
assert.equal(cool.text.tone, 'info');
assert.doesNotMatch(cool.text.why, /uzatabiliriz/);
cool.A.runs.at(-1).wx.temperature = 25;
assert.deepEqual(cool.say(cool.fu), cool.text);

// B ve D. Eşit koşullarda ve eski kayıtlarda metin noktasına kadar korunur.
const original = { k: 'Takip', fk: 'drift', s: 0.88, tone: 'good', conf: 0.9,
  obs: 'Geçen sefer uzun koşuyu biraz yavaş koş demiştim. Bu koşuda nabız kayması %2 (geçen sefer %6).', page: 'geçen seferki önerim tuttu; nabız kayması %2 (geçen sefer %6).',
  why: 'Bu süre artık seni zorlamıyor. Bir sonraki uzun koşuyu biraz uzatabiliriz.', act: null, id: 'k1' };
assert.deepEqual(pair({ T: 18 }, { T: 18 }).text, original);
const old = JSON.parse(JSON.stringify(cool.pending));
delete old[0].cx;
assert.deepEqual(cool.say(C.follow(cool.A, old)), original);
const closed = JSON.parse(JSON.stringify(cool.fu));
delete closed[0].res.cx;
assert.deepEqual(cool.say(closed), original);
const missing = pair(null, { T: 23, w: 8, el: 300 });
assert.deepEqual(missing.fu[0].cx, { T: null, w: null, el: null });
assert.deepEqual(missing.text, original);

// C. Akışta m/s, karşılaştırmada ve cümlede km/sa.
const wind = pair({ w: 1 }, { w: 1 + 20 / 3.6 }, 'fade', 0.08);
assert.equal(wind.fu[0].res.ok, 'no');
assert.match(wind.text.obs, /rüzgâr.*20 km\/sa/iu);
assert.equal(wind.text.tone, 'info');
assert.equal(pair({ w: 1 }, { w: 1 + 15 / 3.6 }, 'fade', 0.08).text.tone, 'info');
assert.equal(pair({ w: 1 }, { w: 1 + 14.99 / 3.6 }, 'fade', 0.08).text.tone, 'warn');
assert.equal(pair({ T: 8 }, { T: 0 }).text.tone, 'info');
assert.deepEqual(pair({ T: 7.99 }, { T: 0 }).text, original);
assert.deepEqual(pair({ el: 78 }, { el: 39 }).text, original);
assert.deepEqual(pair({ el: 101 }, { el: 60 }).text, original);
assert.match(pair({ el: 80 }, { el: 40 }).text.obs, /tırmanış/);
assert.equal(pair({ el: 40 }, { el: 0 }, 'hot').text.tone, 'info');
// Kaymanın %6'dan %5'e inmesi bir puanlık değişim. Yavaşlamanın %7'den %4'e inmesi üç puan.
assert.equal(pair({ T: 21, w: 0 }, { T: 12, w: 6 }, 'drift', 0.05).fu[0].res.ok, 'no');
const mixed = pair({ T: 21, w: 0 }, { T: 12, w: 6 }, 'fade', 0.04);
assert.equal(mixed.fu[0].res.ok, 'better');
assert.match(mixed.text.obs, /serin.*rüzgâr/);
assert.equal(mixed.text.tone, 'info');
console.log('Takip koşulları, eski kayıtlar, eşik değerleri ve tekrarlanabilirlik geçti.');

// Verimlilik derecesi (COACH.fairEf): aynı motora sahip, kalpleri farklı iki koşucu aynı dereceyi almalı; kolay ya da sert koşmak dereceyi değiştirmemeli.
// Çalıştır: node test/verim.js   (kaynak: KOSU_SRC ya da ../app)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js'), RM = global.RM;
const DAY = 864e5, NOW = Date.UTC(2026, 11, 10);
let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, gauss = s => (rnd() + rnd() + rnd() - 1.5) * s * 1.41;

// V: VO2max. Nabız payı = 0,015 + 1,03 × oksijen payı (Swain). ease: son 6 ayda koşular bu kadar (m/s) yavaşlar, form aynı kalır.
function runner({ V, rest, max, ease = 0 }) {
  seed = 5; const runs = [], perf = {}; let id = 1;
  for (let d = 730; d > 0; d -= 2 + Math.floor(rnd() * 3)) {
    const v = RM.vAtVO2(V * (0.55 + rnd() * 0.28)) - (d < 180 ? ease : 0), hr = rest + (max - rest) * (0.015 + 1.03 * (RM.vo2(v * 60) - 3.5) / (V - 3.5)) + gauss(2);
    const r = { id: String(id++), t: NOW - d * DAY, dist: v * 2400, time: 2400, v, wx: null };
    runs.push(r); perf[r.id] = { hr, mx: hr + 8, be: {} };
  }
  return { runs, perf, lt: {} };
}
const fails = [], chk = (n, ok, i) => { if (!ok) fails.push(n + (i != null ? ' (' + i + ')' : '')); };
const go = (p, by = 1996, female = false) => { const D = runner(p), S = { rest: p.rest, max: p.max, lthr: p.rest + 0.88 * (p.max - p.rest), by, female }, A = C.analyze(D, S, NOW), last = D.runs.slice(-20);
  return { A, f: C.fairEf(A), ma: last.reduce((s, r) => s + r.v * 60 / D.perf[r.id].hr, 0) / last.length }; };

const a = go({ V: 48, rest: 60, max: 200 }), b = go({ V: 48, rest: 42, max: 172 }); // küçük ve hızlı kalp, büyük ve yavaş kalp
console.log('metre/atım', a.ma.toFixed(2), b.ma.toFixed(2), '| derece', a.f.p.toFixed(1) + ' ' + a.f.g, b.f.p.toFixed(1) + ' ' + b.f.g);
chk('metre/atım iki kalpte belirgin farklı', b.ma / a.ma > 1.1, b.ma / a.ma);
chk('derece iki kalpte aynı (±1 puan)', Math.abs(a.f.p - b.f.p) < 1 && a.f.g === b.f.g, a.f.p + ' ' + b.f.p);
const want = RM.vAtVO2(3.5 + (0.75 - 0.015) / 1.03 * 44.5) / RM.fairStd(30, false) * 100;
chk('derece bilinen motordan hesaplanana eşit (±1 puan)', Math.abs(a.f.p - want) < 1, a.f.p + ' ' + want);
chk('daha iyi motor daha yüksek derece', go({ V: 60, rest: 60, max: 200 }).f.p > a.f.p + 10);

const e = go({ V: 48, rest: 60, max: 200, ease: 0.6 });
console.log('son 6 ay kolay koşulursa: metre/atım', e.ma.toFixed(2), '| yıllık değişim %' + (e.f.d * 100).toFixed(1), '| derece', e.f.p.toFixed(1));
chk('koşular kolaylaşınca metre/atım düşer', e.ma < a.ma * 0.97, e.ma / a.ma);
chk('koşular kolaylaşınca aynı nabızdaki hız değişmez (±%2)', Math.abs(e.f.d) < 0.02 && Math.abs(e.f.p - a.f.p) < 1, e.f.d);

const sk = x => x.A.stats.find(s => s.key === 'eco').score;
chk('stat puanı da iki kalpte aynı (±1)', Math.abs(sk(a) - sk(b)) <= 1, sk(a) + ' ' + sk(b));
const n = go({ V: 48, rest: 60, max: 200 }, null).f;
chk('doğum yılı yokken harf yok, hız var', n && n.g == null && n.p == null && n.v > 2, JSON.stringify(n && [n.g, n.p]));
chk('aynı hız: kadında ve ileri yaşta derece daha yüksek', go({ V: 48, rest: 60, max: 200 }, 1996, true).f.p > a.f.p + 3 && go({ V: 48, rest: 60, max: 200 }, 1961).f.p > a.f.p + 3);
chk('30 yaş erkek ölçütü dünya düzeyi (3:05–3:25/km)', 1000 / RM.fairStd(30, false) > 185 && 1000 / RM.fairStd(30, false) < 205, 1000 / RM.fairStd(30, false));
chk('ay sonu satırı biten ayın içinde (adı bir ay kaymıyor)', C.hrTrend(a.A).rows.slice(0, -1).every((r, i) => new Date(r.t).getMonth() === i), C.hrTrend(a.A).rows.map(r => new Date(r.t).getMonth()).join());
{ const D = runner({ V: 48, rest: 60, max: 200 }); D.perf = {}; chk('nabız yokken null, hata yok', C.fairEf(C.analyze(D, { rest: 60, max: 200, by: 1996 }, NOW)) === null); }
console.log(fails.length ? 'BAŞARISIZ: ' + fails.join('; ') : 'verim: tüm kontroller geçti');
process.exit(fails.length ? 1 : 0);

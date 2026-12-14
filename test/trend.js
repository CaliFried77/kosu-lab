// Model beklentisi eğilimi (COACH.hrTrend) sentetik testi: aynı tempodaki nabzı yılda bilinen kadar düşen (ya da sabit kalan)
// ve sıcaklığa bilinen kadar duyarlı koşucular. Model aylık değişimi bulmalı, mevsim (sıcaklık) etkisini form sanmamalı.
// Çalıştır: node test/trend.js   (kaynak: KOSU_SRC ya da ../app)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js'), RM = global.RM;
const DAY = 864e5, NOW = Date.UTC(2026, 11, 10);
let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, gauss = s => (rnd() + rnd() + rnd() - 1.5) * s * 1.41;

function runner({ drop, kT, s }) { // drop: bir yılda aynı tempoda nabız düşüşü (atım); kT: atım/°C
  seed = s; const runs = [], perf = {}; let id = 1;
  for (let d = 730; d > 0; d -= 2 + Math.floor(rnd() * 3)) {
    const t = NOW - d * DAY, T = 15 + 10 * Math.sin((new Date(t).getUTCMonth() - 3) / 12 * 2 * Math.PI), v = 2.4 + rnd() * 1.4;
    const hr = 100 + 20 * v + kT * (T - 15) - drop * (730 - d) / 365 + gauss(2);
    const r = { id: String(id++), t, dist: v * 2400, time: 2400, v, wx: { temperature: T } };
    runs.push(r); perf[r.id] = { hr, mx: hr + 8, be: {} };
  }
  return { runs, perf, lt: {} };
}
const fails = [], chk = (n, ok) => { if (!ok) fails.push(n); };
for (const p of [{ drop: 8, kT: 0.5, s: 3 }, { drop: 0, kT: 0.6, s: 7 }, { drop: -5, kT: 0.4, s: 11 }]) {
  const A = C.analyze(runner(p), { lthr: 175, max: 195, rest: 55 }, NOW), H = C.hrTrend(A);
  const rows = H.rows.filter(r => r.hr[0] != null), z2 = rows.map(r => r.hr[0]), ch = z2[z2.length - 1] - z2[0];
  const months = (rows[rows.length - 1].t - rows[0].t) / (365.25 / 12 * DAY), want = -p.drop * months / 12;
  // doğrusal eğilimden sapma: mevsim etkisi sızarsa büyür
  const n = z2.length, xs = z2.map((_, i) => i), f = RM.linreg(xs, z2), wig = Math.max(...z2.map((y, i) => Math.abs(y - f.a - f.b * i)));
  console.log(JSON.stringify({ drop: p.drop, zones: H.zones.map(z => z.name + ' ' + Math.round(z.mid) + ' @' + C.fmtPace(1000 / z.v)), Tref: H.Tref, z2: z2.map(x => +x.toFixed(1)), change: +ch.toFixed(1), want: +want.toFixed(1), wiggle: +wig.toFixed(1) }));
  chk('drop ' + p.drop + ': 12 ay satırı', H.rows.length === 12 && rows.length === 12);
  chk('drop ' + p.drop + ': Z2/Z3/Z4', H.zones.length === 3 && H.zones.map(z => z.name).join() === 'Z2,Z3,Z4');
  chk('drop ' + p.drop + ': değişim ±2 atım', Math.abs(ch - want) <= 2);
  chk('drop ' + p.drop + ': mevsim sızmıyor (≤2 atım; sıcaklıksız modelde 3,6)', wig <= 2);
  chk('drop ' + p.drop + ': bugün = bölge ortası', H.zones.every((z, k) => Math.abs(H.rows[11].hr[k] - z.mid) < 0.01));
  // yorum ve antrenör konusu: yön doğru, metinde bozuk sayı yok
  const txt = H.zones.map((_, k) => C.hrTrendSay(A, k).text.join(' ')).join(' '), TT = C.trendTopic(A), tp = C.topics(A, null, null, {}).find(t => t.k === 'Model beklentisi');
  console.log('  ana bölge', H.zones[H.main].name, '| konu:', TT ? TT.tone + ' · ' + TT.obs : 'yok');
  chk('drop ' + p.drop + ': yorum metni temiz', !/NaN|undefined|null|Infinity/.test(txt) && txt.length > 80);
  chk('drop ' + p.drop + ': antrenör konusu yönü', p.drop >= 6 ? TT && TT.tone === 'good' : p.drop === 0 ? !TT : !TT || TT.tone === 'warn');
  chk('drop ' + p.drop + ': konu notta ve gözlemde', !TT || (tp && C.insights(A, null).some(i => i.k === 'Model beklentisi')));
}
// veri azken: boş satırlar null, hata yok
{ const D = runner({ drop: 0, kT: 0, s: 5 }); D.runs = D.runs.slice(-12); const A = C.analyze(D, { lthr: 175, max: 195, rest: 55 }, NOW), H = C.hrTrend(A);
  chk('az veri: eski aylar boş', H && H.rows[0].hr.every(x => x == null) && H.rows[11].hr.every(x => x != null)); }
console.log(fails.length ? 'BAŞARISIZ: ' + fails.join('; ') : 'hrTrend: tüm kontroller geçti');
process.exit(fails.length ? 1 : 0);

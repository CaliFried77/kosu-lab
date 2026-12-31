// Koşu sayfasındaki "Diğer bulgular": yeni düzende her bulgu konunun antrenöründen, eski düzende hiçbir şey değişmez. Bir de toplu(): bir çizimde bir kez hesaplanan plan, tek tek hesaplananla aynı.
// Çalıştır: TZ=Europe/Istanbul node test/bulgu.js   (kaynak: KOSU_SRC ya da ../app; YAZ=1: sözleri yazar)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app'); global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js'), { NOT } = require(SRC + '/ekip/not.js');
const DAY = 864e5, NOW = new Date(2026, 11, 10, 21, 0).getTime(), fails = [], chk = (n, ok, i) => { if (!ok) fails.push(n + ' ' + JSON.stringify(i ?? '').slice(0, 300)); };
const runs = [], perf = {}; for (let k = 0; k < 60; k++) { const v = 2.4 + (k % 6) * 0.2, r = { id: 'h' + k, t: NOW - 3 * 36e5 - k * 3 * DAY, dist: v * 2700, time: 2700, v, name: 'Run', sport: 'Run', wx: { temperature: 12 + k % 9 } }; runs.push(r); perf[r.id] = { hr: 68 + 35 * v + (k % 3 - 1), mx: 195, be: {} }; }
const akis = (r, h) => { const s = { time: [], distance: [], velocity_smooth: [], heart_rate: [] }; for (let t = 0; t < r.time; t += 3) { s.time.push(t); s.distance.push(t * r.v); s.velocity_smooth.push(r.v); s.heart_rate.push(h(t / r.time)); } return s; };
const kur = (S, now = NOW) => C.analyze({ runs, perf, lt: {}, dec: {} }, { rest: 50, max: 200, lthr: 188, wkN: 3, ...S }, now), KIM = { 'Bölge': ['gece'], 'Olay': ['gece'], 'Bant': ['gece'], 'Öncesi': ['uyku', 'gece'], 'Yük': ['yuk'], 'Rüzgâr': ['hoca'], 'Sıcaklık': ['hoca'] };
const geceler = [{ sl: 7.5, rdev: 0 }, { sl: 7.5 }, { rdev: 0 }, { sl: 4.8 }, { sl: 4.8, rdev: 6 }, { sl: 7.5, rdev: 6 }], nabizlar = [() => 150, () => 176, x => x < 0.5 ? 150 : 193, () => 190, x => x < 0.9 ? 150 : 176], ruzgarlar = [40, -40, 6, 0], sicaklik = [30, 1, 12], gor = new Set();
for (let n = 0; n < 360; n++) {
  const r = { ...runs[n % 12], wx: { temperature: sicaklik[n % 3] } }, w = { ...geceler[n % 6] }, s = akis(r, nabizlar[n % 5]), ctx = { wind: { delta: ruzgarlar[n % 4], kmh: 19, dirTr: 'kuzeyden' } }, Y = kur({ ekip: '1' }), E = kur({ ekip: '' }); Y.rec = E.rec = { at: () => w };
  const y = C.runReport(r, s, Y, ctx).items, e = C.runReport(r, s, E, ctx).items;
  chk('aynı bulgular, aynı sıra', y.map(x => x.k).join() === e.map(x => x.k).join()); chk('eski düzende antrenör adı yok', e.every(x => x.kim === undefined && x.kt === undefined));
  for (const x of y) { if (!KIM[x.k]) { chk('Atalanta\'nın bulgusu', !x.kim && !x.kt, x); continue; } chk('bulgunun antrenörü ' + x.k, KIM[x.k].includes(x.kim) && x.kt && x.kt !== x.t, x); chk('söz eksiksiz', !/undefined|null|NaN|\{|  | \.|\.\.|\[object/.test(x.kt), x.kt); gor.add(x.kim + '|' + x.k + '|' + x.kt); }
  const o = y.find(x => x.k === 'Öncesi'); chk('uykusuz gece Hypnos\'un, yalnız nabız Maat\'ın', !o || o.kim === (w.sl != null && (w.sl < 6 || !(w.rdev >= 4)) ? 'uyku' : 'gece'), [w, o]);
}
chk('her konu denendi', Object.keys(KIM).filter(k => !['Olay', 'Bant'].includes(k)).every(k => [...gor].some(x => x.split('|')[1] === k)), [...gor].length);
for (const [kim, re] of [['gece', /^kosu\./], ['uyku', /^kosu\./], ['yuk', /^kosu\./], ['hoca', /^(hava|kosu\.(ruzgar|sicak|soguk))/]]) for (const h in NOT[kim]) if (re.test(h)) for (const m of NOT[kim][h].flat()) { chk('söz uzunluğu ' + h, m.length <= 170, m); chk('teknik söz ' + h, !/model|puan|algoritma|sistem|ölçüm|hesapla|—|;|!/i.test(m), m); }
// toplu
for (const ekip of ['1', '']) for (const g of [0, 1, 2, 3, 4, 5, 6]) { const A = kur({ ekip }, NOW + g * DAY), tek = JSON.stringify([C.coach(A), C.calendar(A, C.weekPlan(A))]), top = C.toplu(() => { C.weekPlan(A); return JSON.stringify([C.coach(A), C.calendar(A, C.weekPlan(A))]); }); chk('toplu hesap aynı', tek === top, [ekip, g]);
  C.toplu(() => { const a = C.weekPlan(A); chk('bir kez hesaplanır', C.weekPlan(A) === a); A.prefs = { ...A.prefs, wkN: 5 }; chk('tercih değişince yeniden hesaplanır', C.weekPlan(A) !== a); }); }
if (process.env.YAZ) console.log([...gor].sort().join('\n'));
console.log(gor.size + ' söz'); if (fails.length) { console.error('KALDI (' + fails.length + '):\n  ' + [...new Set(fails)].slice(0, 30).join('\n  ')); process.exit(1); } console.log('bulgu tamam');

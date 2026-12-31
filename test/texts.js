// Aşama 3: metin denetimi. Metin üreten fonksiyonları (antrenör önerisi, not, gözlemler, koşu raporu, statlar, sınıf, haftalık plan,
// toparlanma) sentetik senaryolarla çalıştırır; çıkan bütün cümlelerde yasak kalıpları arar.
// Çalıştır: node test/texts.js   (TEXT_DUMP=dosya → bütün cümleler o dosyaya yazılır; okuyarak denetlemek için)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js'), { run } = require('./events.js');
const DAY = 864e5, fails = [], out = [];
const BASE = new Date(2026, 11, 10, 19, 0).getTime();
// koşucu: her 3 günde bir 45 dk; sıcaklık mevsimle; son koşunun türü ve saati senaryoya göre
function hist(now, o = {}) {
  const runs = [], perf = {};
  for (let d = o.from || 300, k = 0; d >= (o.last || 2); d -= o.every || 3, k++) {
    const v = 2.4 + (k % 7) * 0.12, t = new Date(now - d * DAY).setHours(21, 0, 0, 0), T = 16.5 + 11.5 * Math.cos((d - 150) / 365 * 2 * Math.PI);
    const r = { id: 'r' + k, t, dist: v * 2700, time: 2700, v, name: 'Run', sport: 'Run', cad: 170 + (k % 5), wx: { temperature: T, wind_speed: 3, wind_direction: 'N' } }; runs.push(r);
    perf[r.id] = { hr: 60 + 36 * v + 0.5 * (T - 15) + ((k * 7) % 5 - 2) * 0.6 + (o.up && d < 60 ? o.up : 0), mx: 186, be: k % 11 === 0 ? { Fastest5k: 1500 - k } : {} };
  }
  (o.add || []).forEach((x, i) => { const id = 'a' + i; runs.push({ id, name: 'Run', sport: 'Run', cad: 172, wx: { temperature: 12 }, ...x, v: x.dist / x.time }); perf[id] = { hr: x.hr, mx: x.hr + 12, be: x.be || {} }; });
  return { runs, perf, lt: {} };
}
const S = { rest: 50, max: 192, lthr: 182, wkN: 2 };
const strm = s => ({ time: s.time, velocity_smooth: s.v, heart_rate: s.hr, distance: s.dist, altitude: s.alt });
const add = (tag, x) => { if (x == null) return; if (Array.isArray(x)) return x.forEach(y => add(tag, y)); if (typeof x === 'object') return Object.values(x).forEach(y => add(tag, y)); if (typeof x === 'string' && /[a-zçğıöşü]/i.test(x) && x.length > 3) out.push(tag + ' | ' + x); };
const SC = [
  ['normal', BASE, {}],
  ['gece 01:00, akşam koştu', new Date(2026, 11, 11, 1, 0).getTime(), { last: 1, add: [{ t: new Date(2026, 11, 10, 22, 0).getTime(), dist: 6000, time: 2200, hr: 158 }] }],
  ['bugün koştu', BASE + 3 * 36e5, { add: [{ t: BASE - 36e5, dist: 5100, time: 1500, hr: 186 }] }],
  ['yük sıçraması', BASE, { add: [1, 2, 3, 4, 5].map(d => ({ t: BASE - d * DAY, dist: 15000, time: 5400, hr: 170 })) }],
  ['uzun ara 20 gün', BASE, { last: 20 }],
  ['nabız yükseliyor', BASE, { up: 6 }],
  ['seyrek (haftada 1)', BASE, { every: 7 }],
];
for (const [tag, now, o] of SC) {
  const D = hist(now, o), A = C.analyze(D, S, now), A30 = C.analyze(D, S, now - 30 * DAY);
  const w = C.coach(A); add(tag + ' öneri', [w.type, w.text, w.why]); if (w.tomorrow) add(tag + ' yarın', [w.tomorrow.type, w.tomorrow.text, w.tomorrow.why]); add(tag + ' not', C.note(A, A30, { mem: {} }).paras); add(tag + ' gözlem', C.insights(A, A30));
  add(tag + ' stat', A.stats.map(s => [s.raw, s.how])); add(tag + ' sınıf', C.profile(A, {}).cls); add(tag + ' plan', C.weekPlan(A).ses.map(s => s.text));
}
// koşu raporları: kolay, interval, yarış, progresif, olaylı (sapma + hızlanma + duruş)
{ const now = BASE, D = hist(now), A = C.analyze(D, S, now);
  const R = [['kolay', run(51, { min: 45 })], ['interval', run(52, { min: 58, v0: 2.45, reps: 3, rp: [480, 600], rf: 1.25 })], ['yarış', run(53, { min: 25, v0: 3.3 })],
    ['olaylı', run(54, { min: 50, ev: [1500, 240, 12], surge: [2400, 200, 4.0], stop: [900, 60] })]];
  const pg = run(55, { min: 50 }); pg.v = pg.v.map((x, i) => x * (0.9 + 0.25 * i / pg.v.length)); let dd = 0; pg.dist = pg.v.map((x, i) => (dd += x * (i ? pg.time[i] - pg.time[i - 1] : 0))); R.push(['progresif', pg]);
  for (const [k, s] of R) { const x = { id: 'x' + k, t: now - 36e5, dist: s.dist[s.dist.length - 1], time: s.time[s.time.length - 1], name: 'Run', sport: 'Run', wx: { temperature: 14 } }; x.v = x.dist / x.time;
    const D2 = { ...D, runs: [...D.runs, x], perf: { ...D.perf, [x.id]: { hr: s.hr.reduce((a, b) => a + b) / s.hr.length, mx: Math.max(...s.hr), be: {} } } }, A2 = C.analyze(D2, S, now), rep = C.runReport(x, strm(s), A2);
    add('rapor ' + k, rep.items.map(i => i.t)); add('rapor ' + k + ' notu', C.runNote(rep, x)); }
}
// toparlanma: 14 gün dinlenik nabız ve uyku, son gün nabız düşük, uyku kısa
{ const now = BASE, A = C.analyze(hist(now), S, now), d = k => new Date(now - k * DAY).toLocaleDateString('sv-SE');
  const H = { at: now, days: Array.from({ length: 70 }, (_, k) => ({ d: d(69 - k), rhr: k === 69 ? 47 : 52 + (k % 3), sl: k > 63 ? 5.6 : 7.2, ss: 70 })) };
  add('toparlanma', C.wellness(H, A)); { const w = C.coach({ ...A, rec: C.wellness(H, A) }); add('toparlanma öneri', [w.type, w.text, w.why]); } }
// hafta değerlendirmesi: pazartesi–çarşamba var, perşembe yok
{ for (const [d, h, every] of [[14, 9, 3], [15, 9, 7], [16, 9, 2], [17, 9, 3]]) { const now = new Date(2026, 11, d, h, 0).getTime(), A = C.analyze(hist(now, { every }), S, now), w = C.weekReview(A);
    if ((d <= 16) !== !!w) fails.push('hafta değerlendirmesi günü yanlış: ' + d + ' Aralık'); if (w) add('hafta ' + d, [w.obs, w.why, w.act]); } }
// stat değişimi: uzun koşu 8 haftadan eskiyince puanın neden düştüğü söylenir
{ const now = BASE, D = hist(now, { add: [{ t: now - 58 * DAY, dist: 18000, time: 7000, hr: 150 }] }), A = C.analyze(D, S, now), A30 = C.analyze(D, S, now - 30 * DAY), w = C.statWhy(A, A30);
  if (!w || !/artık hesaba girmiyor|eskidi/.test(w.obs)) fails.push('stat değişimi sebebi çıkmadı: ' + (w && w.obs)); else add('stat', [w.obs, w.why, w.act]); }
// his: efor puanı ve sebep, kolay ve sert koşuda
{ const now = BASE, D = hist(now), last = D.runs.at(-1);
  for (const [e, why, hr] of [[8, '', 140], [8, 'sleep', 140], [9, 'wind', 180], [3, '', 180], [3, '', 140]]) { const P = { ...D.perf, [last.id]: { ...D.perf[last.id], hr } };
    const A = C.analyze({ ...D, perf: P }, { ...S, journal: { ['run' + last.id]: { effort: String(e), ...(why ? { reason: why } : {}) } } }, now), t = C.note(A, A, {}).topics.find(x => x.k === 'His');
    if (t) add('his ' + e + ' ' + (why || 'sebepsiz'), [t.obs, t.why, t.act]); else fails.push('his konusu çıkmadı: ' + e + ' ' + why + ' ' + hr); } }
// takip (önerinin sonucu ve yeni öneri): her tür ve sonuç
{ const now = BASE, A = C.analyze(hist(now), S, now), last = A.runs.at(-1);
  for (const k of ['fade', 'drift', 'hot']) for (const ok of [null, 'yes', 'better', 'no']) {
    const it = { k, id: 'z', t: last.t - 5 * DAY, b: k === 'fade' ? 0.07 : k === 'drift' ? 0.08 : -0.12, hr: 170, cap: 157, type: 'long', dist: 8000, time: 3000 };
    const fu = ok ? [{ ...it, res: { id: last.id, t: last.t, v: k === 'hot' ? -0.1 : 0.03, hr: 160, cap: 157, ok } }] : [{ ...it, id: last.id, t: last.t }];
    const t = C.fuSay(A, fu, last); add('takip ' + k + ' ' + (ok || 'yeni'), [t.obs, t.why, t.act]); } }
if (process.env.TEXT_DUMP) require('fs').writeFileSync(process.env.TEXT_DUMP, out.join('\n') + '\n');
// yasak kalıplar (Aşama 3 listesi ve metin kuralları)
const BAD = [[/(eşik|tempo|toparlanma|eforu|interval) koşu\b/i, 'isim tamlamasında "koşusu" olmalı'], [/dinlen var/, '"dinlen var"'], [/(toparlanma|kolay|uzun|eşik|tempo) var\./i, '"Yarın X var." (koşusu / dinlenme günü)'],
  [/%0 (art|azal|düş|yüksel)/, '"%0 arttı"'], [/[-−–]%0(,0)?\b/, '"−%0"'], [/[-−+]0 sn/, '"±0 sn"'], [/±0,0/, '"±0,0"'], [/\b\d+k\b/, 'küçük harf "5k"'],
  [/NaN|undefined|null|Infinity/, 'NaN/undefined'], [/(^|[\s(:])-\d/, '11.5 sayıda ASCII eksi (− olmalı)'], [/Bugün koştun/, '11.5 BUGÜN başlığı altında "Bugün koştun"'], [/dengen iyi: koşu sürenin %[67]\d\b/, '11.5 %80 hedefken %60–75 "iyi"'], [/ +[.,;]/, 'noktalama öncesi boşluk'], [/\.\./, 'çift nokta'], [/\bInterval/, 'cümle başında "İnterval"'], [/fitness/i, '"fitness" (kondisyon)'], [/\b1 × [^.]*aralarda/, 'tek tekrarda "aralarda"'], [/temponun [^.]*yavaşladı/, '"temponun … yavaşladı"']];
for (const l of out) {
  for (const [re, why] of BAD) if (re.test(l)) fails.push(why + ': ' + l);
  for (const m of l.matchAll(/(\d+):(\d\d)–(\d+):(\d\d)/g)) if (+m[1] * 60 + +m[2] > +m[3] * 60 + +m[4]) fails.push('aralık büyükten küçüğe: ' + l);
}
// 3: eski ad 'Sabah nabzı' kaynakta kalmasın; rota seçeneği kısa ('kez koştun' seçicide kesiliyordu)
for (const f of ['app.js', 'coach.js', 'index.html']) { const src = require('fs').readFileSync(require('path').join(__dirname, '../app', f), 'utf8'); if (/[Ss]abah nabz/.test(src)) fails.push(f + ': "Sabah nabzı" kaldı (Dinlenik nabız)'); if (f === 'app.js') for (const [re, why] of [[/ kez koştun, en son/, 'rota seçeneği uzun'], [/ortalama mutlak hata/, 'okuyana bir şey söylemeyen istatistik terimi'], [/'Şu an uyumların tam\.'/, 'ara kartında "uyumların tam" iki kez'], [/ tane 45 dakikalık/, '"4 tane 45 dakikalık"'], [/\(k\.dt >= 0 \? '\+' : '−'\)/, 'rüzgâr tablosunda "−0 sn"'], [/ctlLoad: 'Intervals yük', atlLoad: 'Intervals yük'|atlLoad: 'Intervals yük'/, '"Gelen veri"de iki kez "Intervals yük"'], [/<\/span><span>VDOT ' \+ num\(A\.V\.v/, 'VDOT yokken "VDOT 0,0"']]) if (re.test(src)) fails.push(why); }
// aynı ekranda (aynı senaryo + bölüm) tekrar eden cümle
const seen = new Map(); for (const l of out) { const [tag, txt] = l.split(' | '); for (const s of txt.split(/(?<=\.) /)) { if (s.length < 25) continue; const k = tag + '|' + s; if (seen.has(k) && seen.get(k) !== txt) fails.push('tekrar: ' + tag + ' | ' + s); seen.set(k, txt); } }
console.log(out.length + ' metin parçası denetlendi');
if (fails.length) { console.error('HATA (' + fails.length + '):\n  ' + [...new Set(fails)].join('\n  ')); process.exit(1); }
console.log('texts tamam');

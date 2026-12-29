// Haftalık takvim kabul testleri (Görev 4 / Antrenör Aşama 4): calendar() ve calSay().
// Çalıştır: TZ=Europe/Istanbul node test/takvim.js   (kaynak: KOSU_SRC ya da ../app)
process.env.TZ = 'Europe/Istanbul';
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js');
const C = require(SRC + '/coach.js');

const DAY = 864e5, LT = 182, QK = ['thr', 'int', 'spd'], HARD = ['thr', 'int', 'spd', 'long'];
const MON = Date.parse('2026-12-07T00:00:00+03:00'); // pazartesi
const S2 = { rest: 50, max: 192, lthr: LT, wkN: 2 };
const fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };

let seq = 0;
function addRun(D, t, km, hrFrac, timeSec) {
  const id = 't' + (++seq), dist = km * 1000;
  const time = timeSec || Math.round(dist / (hrFrac >= 0.95 ? 3.33 : 2.18));
  const v = dist / time, hr = hrFrac * LT, be = {};
  if (dist >= 5000 && hrFrac >= 0.95) be.Fastest5k = Math.round(5000 / v);
  if (dist >= 10000) be.Fastest10k = Math.round(10000 / v);
  D.runs.push({ id, t, dist, time, v, name: 'Run', sport: 'Run' });
  D.perf[id] = { hr, mx: Math.min(192, Math.round(hr + 8)), be };
  return D.runs[D.runs.length - 1];
}

// Ortak geçmiş: 8 hafta boyunca çarşamba 19:00 sert koşu (6 km, %98 LTHR) ve cumartesi 09:00 uzun koşu (10 km, %85 LTHR)
function baseHist(weeks = 8) {
  const D = { runs: [], perf: {}, lt: {}, dec: {} };
  for (let w = weeks; w >= 1; w--) {
    const m = MON - w * 7 * DAY;
    addRun(D, m + 2 * DAY + 19 * 36e5, 6, 0.98, 1800);  // çarşamba 19:00 sert (30 dk)
    addRun(D, m + 5 * DAY + 9 * 36e5, 10, 0.85, 4600);  // cumartesi 09:00 uzun (~77 dk)
  }
  return D;
}
const atDay = (dow, h) => MON + dow * DAY + h * 36e5;
const findQ = cal => cal.days.find(x => QK.includes(x.k));
const findL = cal => cal.days.find(x => x.k === 'long');

// A: Pazartesi 10:00 → kalite çarşamba 19, uzun cumartesi 9. habit.longDow === 5, hardDow === 2.
{
  const D = baseHist(), now = atDay(0, 10), A = C.analyze(D, S2, now), WP = C.weekPlan(A), cal = C.calendar(A, WP);
  const q = findQ(cal), l = findL(cal);
  chk('A habit.longDow === 5 ve hardDow === 2', cal.habit.longDow === 5 && cal.habit.hardDow === 2, JSON.stringify(cal.habit));
  chk('A kalite çarşamba 19:00', q && q.dow === 2 && q.at === 19, JSON.stringify(q));
  chk('A uzun cumartesi 09:00', l && l.dow === 5 && l.at === 9, JSON.stringify(l));
  chk('A skip boş', cal.skip.length === 0, JSON.stringify(cal.skip));
}

// B: Perşembe 10:00, bu hafta koşu yok → kalite perşembe, uzun cumartesi (fark 2).
{
  const D = baseHist(), now = atDay(3, 10), A = C.analyze(D, S2, now), WP = C.weekPlan(A), cal = C.calendar(A, WP);
  const q = findQ(cal), l = findL(cal);
  chk('B kalite perşembe, uzun cumartesi (fark 2)', q && l && q.dow === 3 && l.dow === 5 && l.dow - q.dow === 2, JSON.stringify([q, l]));
}

// B2: Haftada 3 koşan, son kalite pazartesi → aynı haftanın ikinci kalitesi en erken perşembe.
{
  const D = baseHist();
  addRun(D, atDay(0, 19), 6, 0.98, 1800); // pazartesi kalite
  const now = atDay(1, 10), A = C.analyze(D, { ...S2, wkN: 3 }, now);
  // Haftalık planda pazartesiden sonra bir açık kalite seansı varken en erken perşembe (72 saat) olmalı
  const WP0 = C.weekPlan(A);
  const WP = { ...WP0, ses: [...WP0.ses, { k: 'thr', name: 'Eşik', km: 6, text: '6 km eşik.', done: null, opt: false }] };
  const cal = C.calendar(A, WP), q = findQ(cal);
  chk('B2 haftada 3 koşan, pzt kalite → ikinci kalite en erken perşembe', q && q.dow >= 3, JSON.stringify({ q, skip: cal.skip }));
  // Ayrıca wkN: 5 ile doğal iki kalite seanslı planda da aynı 72 saat kuralı
  const D5 = { runs: [], perf: {}, lt: {}, dec: {} };
  for (let w = 8; w >= 1; w--) {
    const m = MON - w * 7 * DAY;
    addRun(D5, m + 0 * DAY + 19 * 36e5, 8, 0.85, 3400);
    addRun(D5, m + 2 * DAY + 19 * 36e5, 8, 0.98, 2400);
    addRun(D5, m + 4 * DAY + 19 * 36e5, 8, 0.85, 3400);
    addRun(D5, m + 5 * DAY + 9 * 36e5, 12, 0.85, 5000);
  }
  addRun(D5, atDay(0, 19), 8, 0.98, 2400);
  const A5 = C.analyze(D5, { ...S2, wkN: 5 }, now), WP5 = C.weekPlan(A5), cal5 = C.calendar(A5, WP5), q5 = findQ(cal5);
  chk('B2 wkN 5 doğal ikinci kalite en erken perşembe', q5 && q5.dow >= 3, JSON.stringify(q5));
}

// C: Cuma 10:00, bu hafta koşu yok → iki oturum ve aralarında ≥ 2 gün; cuma kalite ve pazar uzun.
{
  const D = baseHist(), now = atDay(4, 10), A = C.analyze(D, S2, now), WP = C.weekPlan(A), cal = C.calendar(A, WP);
  const q = findQ(cal), l = findL(cal);
  chk('C cuma kalite ve pazar uzun (fark ≥ 2, kalite düşürülmez)', q && l && q.dow === 4 && l.dow === 6 && l.dow - q.dow >= 2 && cal.skip.length === 0, JSON.stringify({ q, l, skip: cal.skip }));
}

// D: Cumartesi 10:00, bu hafta koşu yok → uzun cumartesi ya da pazar, kalite skip'te; telafi yok.
{
  const D = baseHist(), now = atDay(5, 10), A = C.analyze(D, S2, now), WP = C.weekPlan(A), cal = C.calendar(A, WP);
  const q = findQ(cal), l = findL(cal);
  chk('D uzun cumartesi/pazar, kalite skip', l && (l.dow === 5 || l.dow === 6) && !q && cal.skip.some(x => QK.includes(x.k)), JSON.stringify({ l, skip: cal.skip }));
}

// E: Önceki pazar 20:00'de sert koşu, şimdi pazartesi 10:00 → pazartesiye sert oturum konmaz.
{
  const D = baseHist();
  addRun(D, MON - DAY + 20 * 36e5, 6, 0.98, 1800); // önceki pazar 20:00 sert
  const now = atDay(0, 10), A = C.analyze(D, S2, now), WP = C.weekPlan(A), cal = C.calendar(A, WP);
  const monRow = cal.days[0];
  chk('E pazar sert → pazartesi sert oturum yok', monRow && monRow.dow === 0 && !HARD.includes(monRow.k), JSON.stringify(monRow));
  // Alışık sert günü pazartesi olsa bile pazartesi/salı sert oturum konmamalı
  const D2 = { runs: [], perf: {}, lt: {}, dec: {} };
  for (let w = 8; w >= 1; w--) {
    const m = MON - w * 7 * DAY;
    addRun(D2, m + 19 * 36e5, 6, 0.98, 1800);            // pazartesi sert alışkanlığı
    addRun(D2, m + 4 * DAY + 9 * 36e5, 10, 0.85, 4600);  // cuma uzun alışkanlığı
  }
  addRun(D2, MON - DAY + 20 * 36e5, 6, 0.98, 1800);      // önceki pazar 20:00 sert
  const A2 = C.analyze(D2, S2, now), WP2 = C.weekPlan(A2), cal2 = C.calendar(A2, WP2);
  chk('E alışkanlık pazartesi olsa da önceki pazar sert → pazartesi sert yok', !HARD.includes(cal2.days[0].k) && !QK.includes(cal2.days[1].k), JSON.stringify(cal2.days.slice(0, 3)));
}

// F: Bugün koşu yapılmış → bugün si === null.
{
  const D = baseHist();
  addRun(D, atDay(0, 8), 5, 0.84, 2200); // bugün pazartesi 08:00 kolay koşu
  const now = atDay(0, 10), A = C.analyze(D, S2, now), WP = C.weekPlan(A), cal = C.calendar(A, WP);
  chk('F bugün koşu yapılmış → bugün si === null', cal.days[0].dow === 0 && cal.days[0].si === null, JSON.stringify(cal.days[0]));
}

// G: opt.wx ile cumartesi yağış %90, pazar %10, perşembe 10:00 → uzun pazara kayar, why yağışı söyler; kalite ile fark ≥ 2 korunur.
{
  const D = baseHist(), now = atDay(3, 10), A = C.analyze(D, S2, now), WP = C.weekPlan(A);
  const wx = [
    { t: atDay(3, 14), kmh: 10, gust: 15, temp: 14, feel: 14, rain: 10 },
    { t: atDay(4, 14), kmh: 10, gust: 15, temp: 14, feel: 14, rain: 10 },
    { t: atDay(5, 9),  kmh: 12, gust: 18, temp: 12, feel: 11, rain: 90 }, // cumartesi 09:00 yağış %90
    { t: atDay(6, 14), kmh: 10, gust: 14, temp: 14, feel: 14, rain: 10 }, // pazar yağış %10
  ];
  const cal = C.calendar(A, WP, { wx }), q = findQ(cal), l = findL(cal);
  chk('G yağışta uzun pazara kayar', l && l.dow === 6, JSON.stringify(l));
  chk('G why yağışı söyler', l && /yağmur|yağış/i.test(l.why) && /90/.test(l.why), l && l.why);
  chk('G kalite ile fark ≥ 2 korunur', q && l && Math.abs(l.dow - q.dow) >= 2, JSON.stringify([q, l]));
}

// H: wkN: 4 koşucusu (pzt kolay, çar eşik, cum kolay, paz uzun, 8 hafta) → ardışık sert yok; güne en çok 1 oturum.
{
  const D = { runs: [], perf: {}, lt: {}, dec: {} };
  for (let w = 8; w >= 1; w--) {
    const m = MON - w * 7 * DAY;
    addRun(D, m + 0 * DAY + 19 * 36e5, 6, 0.85, 2700);
    addRun(D, m + 2 * DAY + 19 * 36e5, 7, 0.96, 2100);
    addRun(D, m + 4 * DAY + 19 * 36e5, 6, 0.85, 2700);
    addRun(D, m + 6 * DAY + 10 * 36e5, 12, 0.85, 5500);
  }
  const S4 = { ...S2, wkN: 4 };
  for (let dow = 0; dow < 7; dow++) {
    const now = atDay(dow, 10), A = C.analyze(D, S4, now), WP = C.weekPlan(A), cal = C.calendar(A, WP);
    const placed = cal.days.filter(x => x.si != null);
    const dSet = new Set(cal.days.map(x => x.d));
    chk('H dow ' + dow + ': güne en çok bir oturum', dSet.size === cal.days.length && new Set(placed.map(x => x.si)).size === placed.length);
    const hards = placed.filter(x => HARD.includes(x.k));
    for (let i = 0; i < hards.length; i++) for (let j = i + 1; j < hards.length; j++) {
      chk('H dow ' + dow + ': sert oturumlar ardışık değil', Math.abs(hards[i].d - hards[j].d) >= 2, JSON.stringify(hards));
    }
  }
}

// I: Alışkanlık yok (3 koşu) → varsayılan günler (çarşamba kalite, pazar uzun, saat 18).
{
  const D = { runs: [], perf: {}, lt: {}, dec: {} };
  // 3 koşu (< 6 → alışkanlık yok), ara < 10 gün ve 14 günlük yük sıçraması yok (kNow 12 km, kBase 10 km)
  addRun(D, MON - 18 * DAY + 11 * 36e5, 10, 0.86, 4000);
  addRun(D, MON - 10 * DAY + 11 * 36e5, 6, 0.86, 2500);
  addRun(D, MON - 2 * DAY + 11 * 36e5, 6, 0.86, 2500);
  const now = atDay(0, 10), A = C.analyze(D, S2, now), WP = C.weekPlan(A), cal = C.calendar(A, WP);
  const q = findQ(cal), l = findL(cal);
  chk('I alışkanlık yok → varsayılan longDow 6, hardDow 2, saat 18', cal.habit.n === 3 && cal.habit.longDow === 6 && cal.habit.hardDow === 2 && cal.habit.hour.every(h => h === 18), JSON.stringify(cal.habit));
  chk('I kalite çarşamba (2), uzun pazar (6), saat 18', q && q.dow === 2 && q.at === 18 && l && l.dow === 6 && l.at === 18, JSON.stringify({ ses: WP.ses.map(x => x.k), q, l }));
}

// J: Saf işlev: aynı girdiyle iki çağrı aynı sonucu verir, A ve WP değişmez.
{
  const D = baseHist(), now = atDay(0, 10), A = C.analyze(D, S2, now), WP = C.weekPlan(A);
  const a0 = JSON.stringify(A), wp0 = JSON.stringify(WP);
  const c1 = C.calendar(A, WP), c2 = C.calendar(A, WP);
  chk('J aynı girdi → aynı sonuç', JSON.stringify(c1) === JSON.stringify(c2));
  chk('J A ve WP değişmedi', JSON.stringify(A) === a0 && JSON.stringify(WP) === wp0);
}

// K: calSay metninde nokta ondalık yok ("6.5"), "/" yok; dinlenme ve oturum metinleri doğru.
{
  const D = baseHist(), now = atDay(0, 10), A = C.analyze(D, S2, now);
  const WP0 = C.weekPlan(A);
  const WP = { ...WP0, ses: WP0.ses.map(s => QK.includes(s.k) ? { ...s, k: 'thr', name: 'Eşik', km: 6.5 } : { ...s, km: 10.5 }) };
  const cal = C.calendar(A, WP);
  for (const row of cal.days) {
    const say = C.calSay(cal, row.d);
    chk('K calSay nokta ondalık yok (' + row.dow + ')', !/\d\.\d/.test(say), say);
    chk('K calSay "/" yok (' + row.dow + ')', !/\//.test(say), say);
    chk('K calSay bozuk metin yok (' + row.dow + ')', say.length > 0 && !/NaN|undefined|null|Infinity/.test(say), say);
  }
  const restSay = C.calSay(cal, cal.days[1].d);
  const wedSay = C.calSay(cal, cal.days[2].d);
  chk('K yarın dinlenme cümlesi', restSay === 'Yarın dinlenme günü.', restSay);
  chk('K ondalık virgüllü eşik cümlesi', /19:00 civarı 6,5 km eşik antrenmanı var\.$/.test(wedSay), wedSay);
}

// Ek denetimler: isteğe bağlı (opt) oturum yerleştirilmez; 04:00 gün sınırı; soğuk hava metninde Unicode eksi (−)
{
  const D = baseHist(), now = atDay(0, 10), A = C.analyze(D, S2, now), WP0 = C.weekPlan(A);
  const WPopt = { ...WP0, ses: [...WP0.ses, { k: 'easy', name: 'Kolay', km: 4, text: 'İsteğe bağlı.', done: null, opt: true }] };
  const calOpt = C.calendar(A, WPopt);
  chk('Ek opt oturum yerleştirilmez ve skip\'e girmez', !calOpt.days.some(x => x.si === 2) && !calOpt.skip.some(x => x.si === 2));

  // Salı 01:30 hâlâ pazartesi antrenman günüdür (04:00 sınırı)
  const nightNow = atDay(1, 1) + 30 * 60e3, An = C.analyze(D, S2, nightNow), calN = C.calendar(An, C.weekPlan(An));
  chk('Ek 01:30 antrenman günü pazartesi (dow 0, 7 gün)', calN.days.length === 7 && calN.days[0].dow === 0, JSON.stringify(calN.days[0]));

  // Soğuk + rüzgârda uzun koşu kayar ve why metninde ASCII eksi yerine Unicode eksi (ya da temiz metin) bulunur
  const A3 = C.analyze(D, S2, atDay(3, 10)), WP3 = C.weekPlan(A3);
  const wxCold = [
    { t: atDay(5, 9), kmh: 10, gust: 48, temp: -4, feel: -7, rain: 10 },
    { t: atDay(6, 14), kmh: 8, gust: 12, temp: 8, feel: 8, rain: 10 },
  ];
  const calC = C.calendar(A3, WP3, { wx: wxCold }), lC = findL(calC);
  chk('Ek hamle + soğuk havada uzun pazara kayar ve ASCII eksi yok', lC && lC.dow === 6 && !/(^|[\s(:])-\d/.test(lC.why), lC && lC.why);
}

// Ara uzayınca alışık gün beklenmez (Kerem, 29 Ara): çarşamba sert koşan, haftada 3 hedefli koşucu cumadan beri koşmadıysa salı dinlenme değildir
{ const D = { runs: [], perf: {}, dec: {}, lt: {} }; for (let w = 8; w >= 1; w--) { const m = MON - w * 7 * DAY; addRun(D, m + 2 * DAY + 22 * 36e5, 7.5, 0.98); addRun(D, m + 4 * DAY + 22 * 36e5, 7.5, 0.85); if (w > 1) addRun(D, m + 6 * DAY + 22 * 36e5, 10.7, 0.85); }
  const gun = (d, n) => { const A = C.analyze(D, { ...S2, wkN: n }, MON + d * DAY + 20 * 36e5); return { w: C.coach(A), k: C.calendar(A, C.weekPlan(A)) }; }, sali = gun(1, 3), pzt = gun(0, 3);
  chk('4 gün aradan sonra salı koşu var', sali.w.kind !== 'rest' && /üzerinden 4 gün geçti/.test(sali.w.why), sali.w.type + ' ' + sali.w.why);
  chk('uzun koşu pazarda kalır', sali.k.days.some(x => x.k === 'long' && x.dow === 6)); chk('pazartesi, salının koşusunu önceden söyler', pzt.k.days.some(x => x.si != null && x.dow <= 1));
  chk('haftada 2 koşanda 4 gün olağan aralıktır', gun(1, 2).w.kind === 'rest' && /2 koşuyu, aralarında boş gün/.test(gun(1, 2).w.why), gun(1, 2).w.why); }

if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('takvim tamam');

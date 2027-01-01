// Antrenör kuralları testi (Aşama 1): sentetik koşu geçmişiyle coach() önerileri.
// Çalıştır: node test/coach.js   (kaynak: KOSU_SRC ya da ../app)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js');
const DAY = 864e5, NOW = new Date(2026, 11, 10, 19, 0).getTime(), fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
const HARD = ['thr', 'int', 'spd', 'long'];
// günler: bugünden kaç gün önce koşuldu (hepsi 45 dk kolay, 21:00)
function hist(days) {
  const runs = [], perf = {};
  days.forEach((d, k) => { const v = 2.5 + (k % 5) * 0.1, t = new Date(NOW - d * DAY).setHours(21, 0, 0, 0), r = { id: 'r' + k, t, dist: v * 2700, time: 2700, v, name: 'Run', sport: 'Run' }; runs.push(r); perf[r.id] = { hr: 60 + 36 * v, mx: 190, be: {} }; });
  return { runs, perf, lt: {} };
}
const regular = []; for (let d = 120; d > 40; d -= 3) regular.push(d);
const w = (days, at = NOW) => C.coach(C.analyze(hist(days), { rest: 50, max: 192, lthr: 182 }, at));
// 1.4 uzun aradan dönüş
{ const a = w([...regular, 1]); console.log('30+ gün ara + 1 kolay koşu, ertesi gün:', a.type, '|', a.why);
  chk('1.4 30 gün ara + 1 koşu → ertesi gün kalite/uzun yok', !HARD.includes(a.kind), a.kind);
  const b = w([...regular, 9, 5]); chk('1.4 30 gün ara + 2 koşu (son 5 gün önce) → hâlâ kolay', !HARD.includes(b.kind), b.kind);
  const c = w([...regular, 16, 13, 10, 7, 4]); console.log('30+ gün ara, dönüşün 16. günü:', c.type);
  chk('1.4 dönüşten 2 hafta sonra kural kalkar', c.kind !== 'easy' || !/aradan sonra/.test(c.why), c.why);
  // 10–14 gün ara → ilk koşu kolay; 15–28 → ilk 3 koşu; 7 gün ara haftada 2 koşan için olağan (Gemini denetimi kural 9, 20 Ara)
  const r12 = []; for (let d = 60; d > 11; d -= 3) r12.push(d);
  const e0 = w(r12); chk('1.4 12 gün ara → ilk koşu kolay', !HARD.includes(e0.kind) && /ilk koşuyu kolay/.test(e0.why), e0.type + ' ' + e0.why);
  const e1 = w([...r12, 1]); chk('1.4 11 gün ara + 1 koşu → kural kalkar', !/aradan sonra/.test(e1.why), e1.why);
  const r20 = []; for (let d = 62; d > 19; d -= 3) r20.push(d);
  const e = w([...r20, 3, 2]); chk('1.4 17 gün ara + 2 koşu → kolay', !HARD.includes(e.kind) && /3\. koşun/.test(e.why), e.type + ' ' + e.why);
  const f = w([...r20, 5, 4, 3]); chk('1.4 17 gün ara + 3 koşu → kural kalkar', !/aradan sonra/.test(f.why), f.why);
  const r7 = []; for (let d = 60; d > 7; d -= 3) r7.push(d);
  const e7 = w([...r7, 1]); chk('1.4 8 gün ara olağan, kural yok', !/aradan sonra/.test(e7.why), e7.why);
  const g = w(regular.map(d => d - 39)); chk('1.4 düzenli koşucuda kural yok', !/aradan sonra/.test(g.why), g.why); }
// 1.5 tavsiyeye uyum: tavsiye günü ile koşu günü (04:00 sınırı) doğru eşleşsin; nabızsız koşuda uyum yorumu yok
{ const at = (dAgo, h) => new Date(NOW - dAgo * DAY).setHours(h, 0, 0, 0);
  const uyum = (runT, advDay, hr = 150, now = NOW) => { const D = hist(regular.map(d => d - 39)); const r = { id: 'x', t: runT, dist: 7000, time: 2700, v: 7000 / 2700, name: 'Run', sport: 'Run' }; D.runs.push(r); if (hr) D.perf.x = { hr, mx: 170, be: {} };
    const A = C.analyze(D, { rest: 50, max: 192, lthr: 182 }, now), n = C.note(A, A, { mem: { adv: [{ d: C.dayStart(advDay), kind: 'easy', type: 'Kolay koşu', e2: 160 }] } });
    const u = n.topics.find(t => t.k === 'Uyum'); return u ? u.obs : ''; };
  const a = uyum(at(1, 21), at(1, 12)); chk('1.5 dün tavsiye, dün koşu → "Dün"', /^Dün kolay/.test(a), a);
  const b = uyum(at(0, 18), at(0, 9)); chk('1.5 bugün tavsiye, bugün koşu → "Bugün"', /^Bugün kolay/.test(b), b);
  const c = uyum(new Date(NOW).setHours(1, 30, 0, 0), at(1, 12)); chk('1.5 gece 01:30 koşusu önceki güne sayılır → "Dün"', /^Dün kolay/.test(c), c);
  const d = uyum(at(1, 21), at(1, 12), 0); chk('1.5 nabızsız koşuda uyum yorumu yok', d === '', d);
  console.log('uyum:', [a, b, c].join(' | ')); }
// 1.13 aynı gece yapılan kısa sert koşu "son sert koşu" sayılmalı (yük eşiği uzun kolay koşuya göre)
{ const D = hist(regular.map(d => d - 39)); D.runs.forEach(r => { r.time = 3600; r.dist = r.v * 3600; }); // uzun kolay koşular: yükü büyük
  const r = { id: 'h', t: new Date(NOW - DAY).setHours(23, 30, 0, 0), dist: 5100, time: 1500, v: 3.4, name: 'Run', sport: 'Run' }; D.runs.push(r); D.perf.h = { hr: 182, mx: 190, be: {} };
  const now = new Date(NOW).setHours(1, 1, 0, 0), A = C.analyze(D, { rest: 50, max: 192, lthr: 182 }, now), cut = Math.max(...[...A.byDay.values()]) * 0.9; // eşik: en büyük günlük yükün %90'ı, kısa koşu altında kalır
  const kh = C.lastHard(A, cut, now); console.log('01:01 son sert gün farkı:', kh == null ? null : C.lday(now) - kh, '| koşu yükü', Math.round(A.byDay.get(C.lday(r.t))), 'eşik', Math.round(cut));
  chk('1.13 gece 23:30 yarış eforu 01:01 itibarıyla "bugün" sert', kh === C.lday(now), kh); }
// 1.14 küçük hesaplar
{ const RM = global.RM;
  chk('1.14 uyku 6,999 sa → "7 sa" (6 sa 60 dk değil)', C.hm(6.999) === '7 sa', C.hm(6.999));
  chk('1.14 looMAE aynı hızlarda çökmez', RM.looMAE([3, 3, 3, 3, 3, 3, 3.1], [150, 151, 149, 150, 152, 150, 155]) === null);
  const time = [0, 10, 20, 620, 630, 640], zt = RM.zoneTime(time, [150, 150, 150, 150, 150, 150], 180), tot = zt.reduce((a, b) => a + b, 0);
  chk('1.14 10 dk duraklatma bölge süresine yazılmaz', tot <= 80, tot);
  const s = require('./events.js').run(5, { surge: [1200, 120, 4.2] }), E = RM.events(s.time, s.v, s.hr, { b: 38, dist: s.dist, alt: s.alt }); chk('1.14 hızlanma sonrası 30 sn maskeli kalır, olay bulunur', E && E.ev.some(e => e.k === 'srg')); }
// 1.11 haftalık plan: seçilen koşu sayısı kadar oturum, km toplamı hedefe eşit; hedef son 4 haftadan ≤ %10 (en az 10 km)
{ const D = hist([27, 24, 20, 17, 13, 10, 6, 3].map(d => d + 3)); // son 4 haftada 8 koşu × ~7 km
  const ALT = D.runs.map(r => r.dist / 1000).sort((a, b) => a - b)[Math.floor((D.runs.length - 1) / 4)];
  for (const n of [1, 2, 3, 5]) { const A = C.analyze(D, { rest: 50, max: 192, lthr: 182, wkN: n }, NOW), P = C.weekPlan(A), sum = P.ses.reduce((a, s) => a + s.km, 0);
    if (n === 2) console.log('2 koşu planı:', P.km + ' km, son 4 hafta ort. ' + P.k4.toFixed(1), '|', P.ses.map(s => s.name + ' ' + s.km).join(', '));
    chk('1.11 ' + n + ' koşu ayarında ' + n + ' oturum (yüke sığmayan çıkar, sayısı az)', P.ses.length === n - (P.az || 0) && P.n === P.ses.length && (n < 4 || P.az > 0 && P.ses.length >= 2 && P.ses.some(s => s.k === 'thr')), P.ses.length + ' ' + P.az);
    chk('1.11 ' + n + ' koşu: oturum km toplamı = hedef ±1', Math.abs(sum - P.km) <= 1, sum + ' / ' + P.km);
    // 2.x hedef son 4 hafta +%10'u ancak kolay koşular evden çıkmaya değer en kısa uzunluktayken (koşucunun alt çeyreği) aşar, o zaman da yük uyarısının (odaK) altında kalır; hiçbir oturum L30'un %110'unu geçmez
    chk('1.11 ' + n + ' koşu: hedef ≤ son 4 hafta +%10, aşıyorsa kolaylar en kısada', P.targetKm <= Math.max(10, P.k4 * 1.1) + 0.1 || P.targetKm <= P.odaK + 0.1 && P.ses.every(s => !['easy', 'rec'].includes(s.k) || s.km <= ALT + 0.05), P.targetKm + ' / ' + P.k4 + ' ' + P.ses.map(s => s.k + s.km));
    chk('1.11 ' + n + ' koşu: oturum ≤ L30 × 1,1', !P.L30 || P.ses.every(s => s.km <= P.L30 * 1.1 + 0.05), P.L30 + ' ' + P.ses.map(s => s.km));
    chk('1.11 ' + n + ' koşu: metinde sayı bozuk değil', P.ses.every(s => !/NaN|undefined|null/.test(s.text)), P.ses.map(s => s.text).join(' ')); }
  const A = C.analyze(D, { rest: 50, max: 192, lthr: 182 }, NOW); chk('1.11 varsayılan 2 koşu', A.wkN === 2, A.wkN);
  const R = C.racePlan(A, 10000, NOW + 12 * 7 * DAY); console.log('10K planı ilk hafta:', R.weeks[0].km + ' km, ' + R.weeks[0].runs + ' koşu (son 4 hafta ort. ' + C.weekPlan(A).k4.toFixed(1) + ')');
  chk('1.11 yarış planı 1. hafta ≤ son 4 hafta +%10', R.weeks[0].km <= Math.round(Math.max(8, C.weekPlan(A).k4 * 1.1)), R.weeks[0].km);
  chk('1.11 yarış planı seçilen koşu sayısıyla', R.weeks.every(w => w.runs === 2));
  chk('1.11 Sıklık notu seçilen sayıyı aşmıyor', !C.insights(A, null).some(i => i.k === 'Sıklık' && /3 koşu/.test(i.t))); }
// 1.12 aynı ekranda çelişen öneri yok: kısıt (ör. son 7 günün yükü alışık olduğunun > 1,3 katı) varken hiçbir kartta kalite/uzun yok
{ const days = []; for (let d = 90; d > 10; d -= 4) days.push(d); days.push(8, 7, 6, 5, 4, 3, 2); // yedi gün üst üste koşu: yük bu hafta içinde normale dönmez
  const D = hist(days), A = C.analyze(D, { rest: 50, max: 192, lthr: 182 }, NOW), L = C.limits(A), w = C.coach(A), P = C.weekPlan(A), R = C.racePlan(A, 10000, NOW + 10 * 7 * DAY), n = C.note(A, A, { mem: {} });
  console.log('kısıt:', L.why.join('; '), '| bugün:', w.type, '| plan:', P.ses.map(s => s.name).join(', '), '| yarış 1. hafta:', R.weeks[0].key);
  chk('1.12 kısıt bulundu', !L.hard && L.why.length > 0, JSON.stringify(L));
  chk('1.12 Bugün kartında kalite/uzun yok', !['thr', 'int', 'spd', 'long'].includes(w.kind), w.kind);
  chk('1.12 haftalık planın kalan oturumlarında kalite/uzun yok', P.ses.every(s => s.done || ['easy', 'rec'].includes(s.k)), P.ses.map(s => s.k + (s.done ? '✓' : '')).join());
  chk('1.12 yarış planı 1. hafta kalite yok', /yalnız kolay/.test(R.weeks[0].key), R.weeks[0].key);
  chk('1.12 antrenör notu kalite/uzun önermiyor', !/eşik|uzun koşu var|interval/i.test(n.paras.join(' ')), n.paras.join(' | '));
  const A2 = C.analyze(hist(regular.map(d => d - 39)), { rest: 50, max: 192, lthr: 182 }, NOW); chk('1.12 düzenli koşucuda kısıt yok', C.limits(A2).hard, C.limits(A2).why.join('; ')); }
// Yük penceresi gün sınırında değişir: 14 gün önceki koşunun saati gelince akşam birden uzun koşu çıkmaz; hafta içinde normale dönecek yük uzun koşuyu silmez, bekletir
{ const t0 = new Date(2026, 11, 27, 12).getTime(), at = (d, h, km) => ({ d, h, km }), R = []; // 27 Aralık pazar
  for (let d = 80; d > 16; d -= 5) R.push(at(d, 21, 6)); R.push(at(14, 22.5, 10.7), at(11, 23, 5), at(8, 21, 7.5), at(4, 22, 7.5), at(2, 23, 7.5));
  const runs = [], perf = {}; R.forEach((q, i) => { const id = 's' + i, v = 2.6; runs.push({ id, t: new Date(2026, 11, 27 - q.d).getTime() + q.h * 36e5, dist: q.km * 1000, time: q.km * 1000 / v, v, name: 'Run', sport: 'Run', wx: null }); perf[id] = { hr: 160, mx: 170, be: {} }; });
  const G = t => { const A = C.analyze({ runs, perf, lt: {} }, { rest: 50, max: 200, lthr: 188, wkN: 3 }, t); return { A, w: C.coach(A), P: C.weekPlan(A) }; };
  const cmt = G(t0 - DAY), sab = G(t0 - 7 * 36e5), gece = G(t0 + 11.4 * 36e5);
  chk('yük penceresi senaryosu: cumartesi yük yüksek, pazar değil', C.load14(cmt.A).spike && !C.load14(sab.A).spike, JSON.stringify([C.load14(cmt.A), C.load14(sab.A)]));
  chk('pazar önerisi sabah ve gece aynı', sab.w.kind === gece.w.kind && sab.w.text === gece.w.text, sab.w.text + ' / ' + gece.w.text);
  chk('cumartesi, pazar günkü koşuyu önceden söyler', sab.w.kind === 'long' && cmt.w.kind === 'rest' && /Yarın/.test(cmt.w.text), cmt.w.text + ' / ' + sab.w.text); }
// 1.12 (Aşama 3'te bulundu): bugün kartı uzun koşu derse km'si Bu hafta planındaki uzun oturumla aynı (önce 12 km / 5 km)
{ let hit = null;
  for (let s = 0; s < 14 && !hit; s++) for (let gap = 2; gap < 7 && !hit; gap++) { const days = regular.map(d => d - 40).filter(d => d >= gap); const A = C.analyze(hist(days), { rest: 50, max: 192, lthr: 182 }, NOW + s * DAY), c = C.coach(A); /* 8.4: uzun koşu hafta sonu, gün de kaydırılır */ if (c.kind === 'long') hit = { c, P: C.weekPlan(A) }; }
  chk('1.12 uzun koşu senaryosu bulundu', !!hit);
  if (hit) { const L = hit.P.ses.find(x => x.k === 'long'); chk('1.12 bugün uzun km = haftalık plan uzun km', L && new RegExp('^' + L.km + ' km uzun').test(hit.c.text), hit.c.text + ' | plan ' + (L && L.km)); } }
// 5.3 14 günlük simülasyon: not her gün uygulamadaki gibi kurulur (konuşulan konular hafızaya), koşular 2–3 günde bir; ikinci gün 5K rekoru
{ const mem = {}, days = [], D = hist(regular.map(d => d - 39)); let id = 900;
  for (let day = 0; day < 14; day++) {
    const at = NOW + day * DAY;
    if (day % 3 === 1 || day % 5 === 0) { const t = new Date(at).setHours(7, 0, 0, 0), v = day === 1 ? 3.6 : 2.6, r = { id: 'n' + (++id), t, dist: day === 1 ? 5200 : 7000, time: day === 1 ? 5200 / 3.6 : 7000 / 2.6, v, name: 'Run', sport: 'Run' };
      D.runs.push(r); D.perf[r.id] = { hr: day === 1 ? 182 : 150, mx: 190, be: day === 1 ? { Fastest5k: 5000 / 3.6 } : {} }; }
    const A = C.analyze(D, { rest: 50, max: 192, lthr: 182 }, at), n = C.note(A, A, { mem });
    const d0 = C.dayStart(at); if (mem.day !== d0) { mem.said = [...(mem.said || []).filter(x => at - x.t < 7 * DAY), ...n.said.map(k => ({ k, t: at }))]; mem.day = d0; }
    days.push({ main: n.main && n.main.k, txt: n.paras.join(' ') }); }
  const mains = days.map(d => d.main), distinct = new Set(days.map(d => d.txt)).size, rek = mains.filter(k => k === 'Rekor').length;
  console.log('14 gün ana konu:', mains.join(', '), '| farklı not:', distinct);
  chk('5.3 art arda iki gün aynı not yok', days.every((d, i) => !i || d.txt !== days[i - 1].txt), mains.join());
  chk('5.3 en az 4 farklı ana konu', new Set(mains).size >= 4, mains.join());
  const run = Math.max(...mains.map((k, i) => { let n = 0; while (mains[i + n] === 'Rekor') n++; return n; }));
  chk('5.3 rekor art arda en çok 3 gün, toplam en çok 5 gün başta', run <= 3 && rek <= 5, run + '/' + rek); }
{
  const src = require('fs').readFileSync(require('path').join(SRC, 'coach.js'), 'utf8');
  chk('5.3 Yoğunluk (iyi) filtreyi geçer (0,3 ≥ 0,28)', /T\('Yoğunluk', 0\.3, 'good'/.test(src) && /filter\(t => t\.s >= 0\.28\)/.test(src)); }
// 8.3 haftalık hedef: düşük hacimde +%10 (taban yalnız son 4 haftada koşu yokken), hafta içi koşulan km hedeften düşülür, yarış planı ilk haftası aynı
{ const S = { rest: 50, max: 192, lthr: 182, wkN: 2 }, mkD = list => { const runs = [], perf = {}; list.forEach(([t, km, f], k) => { const r = { id: 'w' + k, t, dist: km * 1000, time: km * 400, v: 2.5, name: 'Run', sport: 'Run' }; runs.push(r); perf[r.id] = { hr: f * 182, mx: 185, be: {} }; }); return { runs, perf, lt: {} }; };
  const at = new Date(2026, 11, 10, 19).getTime(), ws = C.weekStart(at), wk = i => ws - i * 7 * DAY + 2 * DAY + 20 * 36e5; // geçmiş haftaların çarşambası 20:00
  const P6 = C.weekPlan(C.analyze(mkD([1, 2, 3, 4].map(i => [wk(i), 6, 0.8])), S, at)); console.log('8.3 6 km/hafta geçmiş → plan', P6.km, 'km (önce 10)');
  // 2.x haftada 1 × 6 km koşana 2 koşulu plan: uzun koşu alışık 6 km'nin %5 fazlası, ikinci koşu kalite seansının asgarisi (Frandsen 2025: risk tek seans sıçramasında)
  chk('8.3 6 km/hafta geçmişe uzun 6,3 km, oturumlar ≤ 6,6 km', Math.max(...P6.ses.map(s => s.km)) === 6.3 && P6.ses.every(s => s.km <= 6.6), P6.ses.map(s => s.k + s.km).join(' '));
  const R6 = C.racePlan(C.analyze(mkD([1, 2, 3, 4].map(i => [wk(i), 6, 0.8])), S, at), 10000, at + 10 * 7 * DAY); chk('8.3 yarış planı ilk haftası da 7 km', R6 && R6.weeks[0].km === P6.km, R6 && R6.weeks[0].km);
  chk('8.3 son 4 haftada koşu yoksa taban 10 km', C.weekPlan(C.analyze(mkD([[wk(6), 6, 0.8]]), S, at)).km === 10);
  const hist10 = [1, 2, 3, 4].flatMap(i => [[wk(i), 5, 0.8], [wk(i) + 3 * DAY, 6, 0.8]]); // 11 km/hafta → hedef 12
  const P12 = C.weekPlan(C.analyze(mkD(hist10.concat([[ws + 20 * 36e5, 12, 0.8]])), S, at)), rest = P12.ses.filter(x => !x.done);
  chk('8.3 haftada 12 km koşulmuşsa kalan oturumlar isteğe bağlı (önce 10 + 12 km)', P12.ses.some(x => x.done) && rest.every(x => x.opt), JSON.stringify(P12.ses.map(x => [x.k, x.km, !!x.done, x.opt])));
  const P4 = C.weekPlan(C.analyze(mkD(hist10.concat([[ws + 20 * 36e5, 4, 0.8]])), S, at)), r4 = P4.ses.filter(x => !x.done && !x.opt).reduce((a, x) => a + x.km, 0);
  chk('8.3 4 km koşulmuşsa kalan seanslar planlanan payını aşmaz (≤ hedef − 4 km; hedef ≤ son 4 haftanın ortancası + 2,5 km)', (P4.deload || P4.targetKm <= P4.k4 + 2.55) && r4 <= P4.targetKm - 4 + 0.05 && r4 >= 4, P4.targetKm + ' ' + P4.k4 + ' ' + r4); }
// 8.4 4 haftalık simülasyon: salı ve cumartesi koşan, kartı izleyen koşucu. Salı kalite, cumartesi uzun; plan ve kart aynı sırada;
// "son kalite N gün önce" gerçek gün sayısı
{ const S = { rest: 50, max: 192, lthr: 182, wkN: 2 }, D = { runs: [], perf: {}, lt: {} }; let k = 0;
  const run = (t, km, f, min) => { const r = { id: 's' + k++, t, dist: km * 1000, time: min * 60, v: km * 1000 / (min * 60), name: 'Run', sport: 'Run' }; D.runs.push(r); D.perf[r.id] = { hr: f * 182, mx: 185, be: {} }; return r; };
  const day = (i, h) => new Date(2026, 8, 7 + i, h).getTime(); // 7 Eylül 2026 pazartesi
  for (let w = 0; w < 8; w++) { run(day(w * 7 + 1, 21), 7, 0.8, 45); run(day(w * 7 + 5, 21), 10, 0.8, 65); }
  const log = []; let lastQ = null;
  for (let d = 56; d < 84; d++) { const dow = new Date(day(d, 12)).getDay(); if (dow !== 2 && dow !== 6) continue;
    const at = day(d, 19), A = C.analyze(D, S, at), c = C.coach(A), P = C.weekPlan(A); log.push([['', '', 'Sal', '', '', '', 'Cmt'][dow], c.kind, c.why.match(/Son kalite antrenmanın (\d+) gün/) ? +RegExp.$1 : null]);
    if (dow === 2) chk('8.4 salı kalite (' + new Date(at).toLocaleDateString('tr-TR') + ')', ['thr', 'int', 'spd'].includes(c.kind), c.kind + ' ' + c.why);
    // hafifletme haftasında salı fazla koşulduysa kalan kısa oturuma "uzun" denmez
    if (dow === 6) chk('8.4 cumartesi uzun (' + new Date(at).toLocaleDateString('tr-TR') + ')', c.kind === 'long' || P.deload && c.kind === 'easy', c.kind + ' ' + c.why);
    const sq = c.why.match(/Son kalite antrenmanın (\d+) gün/); if (sq && lastQ) chk('8.4 "son kalite N gün" gerçek', +sq[1] === Math.round((C.dayStart(at) - C.dayStart(lastQ)) / DAY), sq[1]);
    chk('10 eşik temposu tahmini yokken kartta "null/km" yok', !/null|undefined|NaN/.test(c.text + c.why), c.text);
    const next = P.ses.find(x => !x.done && !x.opt); chk('8.4 kart ve plan aynı oturum', next && (next.k === c.kind || (c.kind === 'long' && P.ses.some(x => x.k === 'long' && !x.done))), (next && next.k) + ' / ' + c.kind);
    if (c.kind === 'long') run(day(d, 21), (P.ses.find(x => x.k === 'long') || { km: 10 }).km, 0.8, 75); else if (['thr', 'int', 'spd'].includes(c.kind)) lastQ = run(day(d, 21), 9, 0.93, 50).t; else run(day(d, 21), 6, 0.8, 40); }
  console.log('8.4 simülasyon:', log.map(x => x.join(' ')).join(' | ')); }
// 8.6 "Kolay" tek tanım: LTHR 175'te nabız 157 tür, yoğunluk ve Z2'de aynı (önce Kolay / orta / Z2 içinde); 186'da 167 de
for (const [lt, h] of [[175, 157], [186, 167], [180, 162]]) {
  const r = { id: 'e', t: NOW - DAY, dist: 8000, time: 2900, v: 2.76 }, A = { lthr: lt, hrOf: () => h, runs: [r], perf: { e: { hr: h } }, dec: {} };
  const easyK = ['easy', 'rec'].includes(C.classify(r, A).k), easyMix = C.mixOf([r], () => h, lt)[0] === 1, z2 = RM.hrZones(lt)[1], inZ2 = h >= z2.lo && h <= z2.hi;
  chk('8.6 LTHR ' + lt + ' nabız ' + h + ': tür, yoğunluk ve Z2 aynı', easyK === easyMix && easyMix === inZ2, [easyK, easyMix, inZ2, z2.hi].join()); }
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('coach tamam');

// Antrenör incelemesi (22 Ara): ağrı, hastalık, kuvvet önerisi, yarış öncesi azaltma, uzun koşunun korunması, uyum ve kaçırılan koşu.
// Çalıştır: node test/saglik.js
process.env.TZ = 'Europe/Istanbul';
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js');
const D = 864e5, base = Date.parse('2026-12-22T19:00:00+03:00'), now = base + D, k = C.lday(now), S = { wkN: 2, lthr: 180, rest: 56, max: 198 }, fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
// haftada iki koşu (çarşamba 4,5 km, cumartesi 5,5 km), son koşu cumartesi; bugün çarşamba, planın koşu günü
function data(vol = 10) {
  const perf = {}, runs = Array.from({ length: 40 }, (_, i) => {
    const id = 'a' + i, dist = vol * 1000 * (i % 2 ? 0.45 : 0.55), pace = 360 + (i % 5) * 4, time = Math.round(dist * pace / 1000);
    perf[id] = { hr: 150, mx: 185, be: {} };
    return { t: base - (Math.floor(i / 2) * 7 + (i % 2 ? 6 : 3)) * D - 2 * 36e5, id, dist, v: dist / time, time, sport: 'Run', name: 'Koşu' };
  }); return { perf, runs, dec: {}, lt: {} };
}
const run = (j, o = {}) => { const A = C.analyze(o.D || data(), { ...S, journal: j, ...o.s }, o.at || now); A.adv = o.adv || []; return A; };
const day = (i, v) => ({ ['day' + (k - i)]: v });
// Ağrı
{ const w3 = C.coach(run(day(0, { pain: '3' })));
  chk('ağrı 3 → dinlenme ve hekim önerisi', w3.kind === 'rest' && /hekim|fizyoterapist/.test(w3.why), w3.type + ' ' + w3.why);
  const w2 = C.coach(run(day(0, { pain: '2' })));
  chk('ağrı 2 → en fazla 20 dk kolay', w2.kind === 'easy' && w2.cap <= 20 && /ağrı/.test(w2.why), JSON.stringify([w2.kind, w2.cap, w2.why]));
  chk('ağrı 2 → haftanın kalan sert ve uzun oturumu yok', C.weekPlan(run(day(0, { pain: '2' }))).ses.every(s => s.done || !['thr', 'int', 'spd', 'long'].includes(s.k)));
  const wc = C.coach(run(day(1, { pain: '2' })));
  chk('dün ağrı 2, bugün giriş yok → temkinli ve soru', wc.cut && /Dün ağrı yazmıştın/.test(wc.why), wc.why);
  const w0 = C.coach(run({ ...day(1, { pain: '2' }), ...day(0, { pain: '0' }) }));
  chk('bugün "Yok" → plana dönüş', !w0.cut && !/ağrı/.test(w0.why), w0.why);
  const w1 = C.coach(run(day(0, { pain: '1' })));
  chk('ağrı 1 → plan aynı, uyarı cümlesi', !w1.cut && /sızı/.test(w1.why), w1.why);
  const wd = C.coach(run({ ...day(0, { pain: '3' }), ...day(1, { pain: '2' }), ...day(3, { pain: '2' }) }));
  chk('bir haftada 3 gün ağrı → hekim cümlesi gün sayısıyla', /3 gün yazdın/.test(wd.why), wd.why); }
// Hastalık
{ const wd = C.coach(run(day(0, { ill: 'down' })));
  chk('boyun altı → dinlenme', wd.kind === 'rest' && /boyun/.test(wd.why), wd.why);
  const wu = C.coach(run(day(0, { ill: 'up' })));
  chk('boyun üstü → en fazla 30 dk kolay', wu.kind === 'easy' && wu.cap <= 30, JSON.stringify([wu.kind, wu.cap]));
  const sick = { ...day(1, { ill: 'down' }), ...day(2, { ill: 'down' }), ...day(3, { ill: 'down' }) };
  const p1 = C.coach(run(sick));
  chk('3 gün hastalıktan sonraki 1. gün kolay', p1.cut && /Hastalıktan sonraki 1\. gün/.test(p1.why) && /bugünle birlikte 3 gün/.test(p1.why), p1.why);
  const sick2 = { ...day(4, { ill: 'down' }), ...day(5, { ill: 'down' }), ...day(6, { ill: 'down' }) };
  chk('hastalıktan 4 gün sonra plan normal', !/Hastalıktan/.test(C.coach(run(sick2)).why));
  chk('hastalık girişi limits\'e girer', C.limits(run(day(0, { ill: 'up' }))).why.some(x => /soğuk algınlığı/.test(x))); }
// Dinlenik nabız sıçramasında hastalık sorusu
{ const A = run({}); A.rec = { level: 1, flags: ['dinlenik nabzın normalinden 8 atım yüksek'], good: [], rhr: { fresh: true, d: 8, thr1: 5 } };
  const w = C.coach(A); chk('nabız sıçraması → hastalık sorusu', /ateş var mı/.test(w.why) && w.ask === 'ill', w.why);
  const B = run(day(0, { ill: 'no' })); B.rec = A.rec; chk('hastalık "Yok" girilmişse soru yok', !/ateş var mı/.test(C.coach(B).why)); }
// Kuvvet: bir hafta boyunca, uygun dinlenme günlerinde, en çok 2 kez, art arda değil, sert/uzun koşunun ertesinde değil
{ const Dt = data(), adv = [], hits = [];
  for (let i = -1; i <= 5; i++) { const at = now + i * D, A = run({}, { D: Dt, at, adv }); const w = C.coach(A); adv.push({ d: C.dayStart(at), kind: w.kind, type: w.type, text: w.text }); if (w.str) hits.push(C.lday(at)); }
  chk('kuvvet en az 1, en çok 2 kez', hits.length >= 1 && hits.length <= 2, hits.length);
  chk('kuvvet art arda değil', hits.every((h, i) => !i || h - hits[i - 1] > 1), hits.join());
  chk('kuvvet hasta günde yok', !C.coach(run(day(0, { ill: 'down' }))).str); }
// Yarış öncesi azaltma: 5K pazar (27 Ara), bugün çarşamba
{ const s = { goalD: 5000, goalT: '2026-12-27' }, A = run({}, { s }), P = C.weekPlan(A), cal = C.calendar(A, P), race = C.lday(Date.parse('2026-12-27T09:00:00+03:00'));
  chk('azaltma haftası: uzun koşu yok, 5K temposu var', !P.ses.some(x => x.k === 'long') && P.ses.some(x => x.k === 'spd'), P.ses.map(x => x.k).join());
  chk('azaltma: en çok 3 tekrar', P.ses.every(x => !x.dose || x.dose.count <= 3));
  chk('takvim: yarış günü ve son 2 günde sert seans yok', cal.days.every(d => d.d !== race || d.si == null) && cal.days.every(d => !(d.k && ['thr', 'int', 'spd', 'long'].includes(d.k) && race - d.d <= 2)), cal.days.map(d => d.dow + ':' + d.k).join());
  const R = C.coach(run({}, { s: { goalD: 5000, goalT: '2026-12-23' } }));
  chk('yarış günü kartı', R.type === 'Yarış günü' && /ısın/.test(R.text) && !R.str, R.type + ' ' + R.text); }
// Uzun koşu: sert koşu planlanandan uzun geçince kalan uzun, alışık olunan uzunun altına inmez
{ const Dl = data(16), ws = C.weekStart(now); Dl.runs.push({ id: 'q', t: ws + 20 * 36e5, dist: 8000, time: 2400, v: 8000 / 2400, sport: 'Run', name: 'Koşu' }); Dl.perf.q = { hr: 176, mx: 186, be: {} };
  const A = run({}, { D: Dl }), P = C.weekPlan(A), L = P.ses.find(x => !x.done && !x.opt);
  chk('kalan uzun koşu L30 kadar ve adı Uzun', L && L.k === 'long' && L.km >= Math.min(8.8, P.L30) - 0.05, JSON.stringify(P.ses.map(x => [x.k, x.km, !!x.done])) + ' L30 ' + P.L30); }
// Uyum: kolay önerilen günde nabız kolay sınırının üstünde ama %90 LTHR'nin altında → "tam istediğim" denmez
{ const Du = data(), id = 'u'; Du.runs.push({ id, t: now - 20 * 36e5, dist: 7000, time: 2600, v: 7000 / 2600, sport: 'Run', name: 'Koşu' }); Du.perf[id] = { hr: 165, mx: 175, be: {} };
  const A = run({}, { D: Du }), e2 = C.easyHi(A), adv = [{ d: C.dayStart(now - D), kind: 'easy', type: 'Kolay koşu', e2 }];
  const n = C.note(A, A, { mem: { adv } }); chk('kolay sınırı ' + e2 + ', nabız 165 → uyum uyarısı', e2 < 165 && n.topics.some(t => t.k === 'Uyum' && t.tone === 'warn'), n.topics.filter(t => t.k === 'Uyum').map(t => t.obs).join()); }
// Kaçırılan koşu: üst üste günlerde yalnız ilkinde, bugünkü oturuma göre söylenir; yarının taslağında söylenmez
{ const row = (d, kind) => ({ d: C.dayStart(d), at: d, kind, type: kind === 'rest' ? 'Dinlenme günü' : 'Eşik antrenmanı', text: '' }), A = run({}), wy = (A, adv) => C.coach({ ...A, adv }).why;
  chk('kaçırılan koşu söylenir', /^Dünkü eşik antrenmanı olmadı\. Telafi/.test(wy(A, [row(now - D, 'thr')])), wy(A, [row(now - D, 'thr')]));
  const k0 = C.coach(A).kind; chk('aynı tür bugüne alındı', /olmadı, bugüne aldım/.test(wy(A, [row(now - D, k0)])), k0);
  chk('ikinci gün tekrarlanmaz', !/olmadı/.test(wy(A, [row(now - 2 * D, 'thr'), row(now - D, 'thr')])));
  const M = run({}, { at: now - 2 * D }); chk('pazartesi yeni haftaya eklenmez', /yeni haftaya eklemiyorum/.test(wy(M, [row(now - 3 * D, 'long')])), wy(M, [row(now - 3 * D, 'long')]));
  chk('yarının taslağında yok', !/olmadı/.test(C.forecast({ ...A, adv: [row(now, 'thr')] }, now + D).why)); }
// Haftalık hedef sayısı değişince geçen hafta eski hedefiyle değerlendirilir
{ const wk = C.lday(C.weekStart(now) - 6.5 * D), A = run({}, { s: { wkN: 3, weekGoals: { [wk]: 2 } } }), W = C.weekReview(A), W3 = C.weekReview(run({}, { s: { wkN: 3 } }));
  chk('hafta değerlendirmesi o haftanın sayısıyla', /Geçen hafta 2 koşu/.test(W.obs) && /Geçen hafta 3 koşu/.test(W3.obs), W.obs + ' | ' + W3.obs); }
// Takvim: boş gün varken art arda koşu günü yok (Kerem 22 Ara); 3 koşu pazartesiden
{ const A = run({}, { s: { wkN: 3 }, at: now - 2 * D }), cal = C.calendar(A, C.weekPlan(A)), ds = cal.days.filter(d => d.si != null).map(d => d.d);
  chk('3 koşu, 7 gün: art arda gün yok', ds.length === 3 && ds.every((d, i) => !i || d - ds[i - 1] > 1), cal.days.map(d => d.dow + ':' + d.k).join()); }
// Takvimin boş gününde (salı): yorgun yazana koşu verilmez, süre yazana kısa kolay koşu gelir
{ const j = v => ({ ['day' + (k - 1)]: v }), T = C.coach(run(j({ state: 'tired' }), { at: base })), M = C.coach(run(j({ minutes: '25' }), { at: base })), N = C.coach(run({}, { at: base }));
  chk('boş gün: dinlenme ve sıradaki koşu', N.kind === 'rest' && /Yarın .* km .* var\./.test(N.text), N.text);
  chk('boş günde yorgun → dinlenme', T.kind === 'rest' && /yorgun/.test(T.why), T.kind + ' ' + T.why);
  chk('boş günde 25 dakika → kısa kolay koşu', M.kind === 'easy' && M.cap === 25, JSON.stringify(M)); }
// Kolay günler art arda hızlı geçince uyarı sayıyı ve başlangıç temposunu söyler; uzun koşuda da sınır aşımı söylenir
{ const Dh = data(); Dh.runs.forEach((r, i) => { Dh.perf[r.id].hr = i < 10 ? 170 : 145 + i % 9; r.v = i < 10 ? 3 : 2.5 + (i % 9) * 0.05; });
  const A0 = run({}, { D: Dh, at: base - 2 * D }), adv = Dh.runs.map(r => ({ d: C.dayStart(r.t), at: r.t - 36e5, kind: 'easy', type: 'Kolay koşu', e2: 158 })), u = a => C.note({ ...A0, adv: a }, A0, { mem: { adv: a } }).topics.find(t => ['Uyum', 'Takip'].includes(t.k));
  const x = u(adv); chk('hızlı kolay günler sayılır', x && /Son 5 kolay günün 5 tanesinde/.test(x.obs) && /10 dakika sonra/.test(x.act), JSON.stringify(x));
  const y = u([{ ...adv[0], kind: 'long', type: 'Uzun koşu' }]); chk('uzun koşuda sınır aşımı', !y || y.tone !== 'good', JSON.stringify(y)); }
// Yarışa üç hafta kala kalite yarışa özgü
{ const A = run({}, { s: { goalD: 5000, goalT: '2027-01-08' }, D: data(24) }); chk('yarışa hazırlık: 5K temposu', C.qualKind(A).k === 'spd' && C.weekPlan(A).ses.some(s => s.k === 'spd'), C.weekPlan(A).ses.map(s => s.k + s.km).join()); }
// Çok az koşan: haftada tek koşu 1–2 km'ye bölünmez
{ const Dz = { runs: [4, 25].map((g, i) => ({ id: 'z' + i, t: now - g * D, dist: 3400, time: 1300, v: 3400 / 1300, sport: 'Run', name: 'Koşu' })), perf: { z0: { hr: 150, be: {} }, z1: { hr: 150, be: {} } }, dec: {}, lt: {} }, P = C.weekPlan(run({}, { D: Dz }));
  chk('tek koşu en az 3 km', P.ses.length === 1 && P.ses[0].km >= 3, P.ses.map(x => x.k + x.km).join()); }
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('saglik tamam');

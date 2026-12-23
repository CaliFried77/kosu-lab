// Antrenörün sohbeti ve bildirimleri: soru, cevap, hafızayla kıyas, telefon mesajları, arka plan taslağı
process.env.TZ = 'Europe/Istanbul';
global.RM = require('../app/model.js'); const C = require('../app/coach.js');
const D = 864e5, now = Date.parse('2026-12-23T18:00:00+03:00'), fails = [], chk = (n, ok, x) => { if (!ok) fails.push(n + (x !== undefined ? ': ' + x : '')); }; // çarşamba
const data = (skip, hr0) => { const runs = [], perf = {}; for (let i = skip; i < 60; i++) { const id = 'r' + i, long = i % 4 === 0, v = 2.5 + (i % 9) * 0.05; runs.push({ id, t: now - i * 2 * D - 36e5, dist: long ? 8800 : 6000, time: (long ? 8800 : 6000) / v, v, sport: 'Run', name: 'Koşu' }); perf[id] = { hr: i === skip && hr0 || 145 + (i % 9), mx: 196, be: {} }; } return { runs, perf, dec: {}, lt: {} }; };
const run = (journal = {}, o = {}) => C.analyze(o.D || data(1, o.hr), { rest: 55, max: 197, lthr: 180, wkN: 3, journal, ...(o.s || {}) }, o.at || now);
const row = (t, kind) => ({ d: C.dayStart(t), at: C.dayStart(t) + 8 * 36e5, kind, type: 'Koşu', text: 'x', e2: 161 }), day = C.lday(now);

// 1. koşudan sonra: soru, cevap, karşılığı
{ const at = now - D, A = run({}, { at }), q = C.ask(A), id = q && q.key, say = (e, o) => C.ask(run({ [id]: { effort: e, chat: 1 } }, { at, ...o })),
    hot = easy => C.ask({ ...run({ [id]: { effort: 3, chat: 1 } }, { at, hr: 166 }), adv: easy ? [{ ...row(A.runs.at(-1).t, 'easy'), at: A.runs.at(-1).t - 36e5 }] : [] }).say;
  chk('koşudan ertesi gün sorar', q && /^Dünkü [\d,]+ km sana nasıl geldi\?$/.test(q.q) && q.f === 'effort' && !q.say && q.opts.length === 4, JSON.stringify(q));
  const all = [3, 5, 7, 9].map(e => say(e).say); chk('dört cevaba dört ayrı söz', new Set(all).size === 4 && all.every(x => x.length > 30), all.join(' | '));
  chk('çok zordu: iki gün hafif, plan da öyle', /İki gün boyunca/.test(all[3]) && C.contextOf(run({ [id]: { effort: 9, chat: 1 } }, { at })).soft);
  chk('kolay günde nabız yüksekse söyler', /166 olmuş/.test(hot(true)) && /Sert bir koşu/.test(hot(false)), hot(true));
  chk('sert koşuda sert günün sözü', /Sert/.test(say(7, { hr: 178 }).say), say(7, { hr: 178 }).say);
  chk('efor koşu sayfasından yazılmışsa sormaz', C.ask(run({ [id]: { effort: 6 } }, { at })) === null);
  const B = run({ [id]: { effort: 8, chat: 1 } }, { at }), K = run({ [id]: { effort: 8 } }, { at }), his = A => C.topics(A, A, null, {}).some(t => t.k === 'His');
  chk('sohbette cevaplanan his notta yinelenmez', !his(B) && his(K)); }
{ const A = run({}, { D: data(2), at: now }); chk('üç gün önceki koşu sorulmaz, plan yoksa soru yok', C.ask(A) === null, JSON.stringify(C.ask(A))); }

// 2. kaçan koşu
{ const A = J => ({ ...run(J, { D: data(2) }), adv: [row(now - D, 'int')] }), key = 'day' + day, q = C.ask(A({}));
  chk('kaçan koşuyu sorar', q && q.f === 'miss' && q.key === key && q.q === 'Dün interval antrenmanı olmadı. Ne oldu?', JSON.stringify(q));
  const all = ['time', 'tired', 'mood', 'ill'].map(v => C.ask(A({ [key]: { miss: v } })).say); chk('dört sebebe dört söz', new Set(all).size === 4, all.join(' | '));
  const J = { [key]: { miss: 'time' }, ['day' + (day - 5)]: { miss: 'time' }, ['day' + (day - 12)]: { miss: 'time' } }; chk('üçüncü vakitsizlikte kısa koşu önerir', /üçüncü kez.*20 dakika/.test(C.ask(A(J)).say), C.ask(A(J)).say); }

// 3. hafıza: aynı konu baştan anlatılmaz, ne değiştiği söylenir; değişmediyse iki hafta susar
{ const Dh = data(1); Dh.runs.forEach((r, i) => { Dh.perf[r.id].hr = i % 2 ? 150 : 172; r.v = i % 2 ? 2.6 : 3.1; r.time = r.dist / r.v; });
  const at = now + D, A = run({}, { D: Dh, at }), es = A.easyShare, t = (v, d) => C.note(A, A, { mem: { said: [{ k: 'Yoğunluk', t: at - d * D, v }] } }).topics.find(x => x.k === 'Yoğunluk'), first = C.note(A, A, { mem: {} }).topics.find(x => x.k === 'Yoğunluk');
  chk('ilk kez: açıklamalı', first && first.why && !/geçen konuştuğumuzda/.test(first.obs), JSON.stringify(first));
  const up = t(es - 0.12, 8), same = t(es, 8), old = t(es, 20); chk('arttıysa söyler', up && /toparlanıyor: geçen konuştuğumuzda %\d+ idi, şimdi %\d+/.test(up.obs) && !up.why, JSON.stringify(up));
  chk('değişmediyse iki hafta susar', !same && old && /henüz yol alamadık/.test(old.obs), JSON.stringify([same, old]));
  chk('not konunun sayısını döner', C.note(A, A, { mem: {} }).vals.Yoğunluk === es || !C.note(A, A, { mem: {} }).said.includes('Yoğunluk')); }

// 4. telefon mesajları
const T = x => new Date(x.at), hh = x => T(x).getHours() + T(x).getMinutes() / 60, show = L => L.map(x => T(x).toLocaleString('tr-TR') + ' ' + x.title + ' | ' + x.body).join('\n  ');
{ const at = now - 2 * D, A = run({}, { at }), L = C.pings(A, { name: 'Deniz' }), P = C.weekPlan(A), cal = C.calendar(A, P), sess = cal.days.filter(d => d.si != null); // pazartesi
  const runs = L.filter(x => / var$/.test(x.title));
  chk('her planlı koşuya bir mesaj', runs.length === sess.length && sess.length >= 2, sess.length + ' koşu\n  ' + show(L));
  chk('koşudan iki saat önce', runs.every((x, i) => Math.abs(hh(x) - Math.min(21.5, Math.max(8, sess[i].at - 2))) < 0.01), show(runs) + sess.map(d => d.at));
  chk('ilk koşudan sonrası koşulup koşulmadığını bilmez', !/işlemedim/.test(runs[0].body) && runs.slice(1).every(x => /işlemedim; koştuysan/.test(x.body)), show(runs));
  chk('ertesi gün sorar, dinlenme gününe boş mesaj yok', L.filter(x => /nasıl geçti\?$/.test(x.title)).length >= 1 && !L.some(x => /dinlen/i.test(x.title)), show(L));
  chk('uzun sessizlik', L.some(x => /haberleşmedik/.test(x.title) && /^Deniz, /.test(x.body)));
  chk('hepsi ileride, sıralı, gece yarısı yok', L.every((x, i) => x.at > at && (!i || x.at >= L[i - 1].at) && hh(x) >= 8 && hh(x) <= 21.5), show(L));
  chk('günde en çok bir mesaj', new Set(L.map(x => C.lday(x.at))).size === L.length, show(L));
  chk('metin temiz', !/undefined|NaN|null|\[object/.test(show(L)), show(L));
  const F = C.pings(A, { hm: '19:30' }); chk('sabit saat', F.length && F.every(x => hh(x) === 19.5), show(F));
  chk('eşitleme eskiyse ilk mesaj da temkinli', /işlemedim/.test(C.pings(A, { stale: true }).find(x => / var$/.test(x.title)).body));
  const S = C.pings(run({ ['day' + (day - 2)]: { ill: 'down' } }, { at, D: data(2) })); chk('hastayken koşu hatırlatması yok, ertesi gün nasılsın', S[0].title === 'Bugün nasılsın?' && C.lday(S[0].at) === day - 1, show(S));
  const G = C.pings(run({}, { at, s: { goalD: 5000, goalT: '2026-12-26' } })), g = G.find(x => x.title === 'Bugün yarış günün'); chk('yarış sabahı ve bir gün öncesi', g && C.lday(g.at) === day + 3 && hh(g) === 8 && G.some(x => x.title === 'Yarın yarış var' && C.lday(x.at) === day + 2), show(G)); }
{ const Dm = data(1); Dm.runs.forEach(r => { r.t = C.dayStart(r.t) + 7 * 36e5; }); const L = C.pings(run({}, { D: Dm, at: now - 2 * D })), m = L.filter(x => / var$/.test(x.title)); // sabah 07:00 koşan
  chk('sabah koşana akşamdan', m.length && m.every(x => /^Yarın sabah/.test(x.title) && hh(x) === 20), show(L)); }
{ const L = C.pings(run({}, { at: now + 2 * D })), w = L.find(x => x.title === 'Yeni hafta başladı') || L.find(x => T(x).getDay() === 1); chk('pazartesi haftanın planı ya da o günün koşusu', !!w, show(L)); }

// 5. arka plan taslağı (KosuJob.java okur)
{ const R = C.runPings(run({}, { at: now - 2 * D })), ds = Object.keys(R.days); chk('gelecek haftanın sonuna kadar günler', ds.length === 14 && ds[0] === '2026-12-21' && ds.every(d => ['easy', 'long', 'hard', 'rest'].includes(R.days[d])), JSON.stringify(R.days));
  chk('her tür için başlık ve gövde', ['easy', 'easyHot', 'long', 'longHot', 'hard', 'rest', 'other'].every(k => R.t[k] && R.t[k].length === 2 && /\{km\}/.test(R.t[k][0])) && R.cap === 161, JSON.stringify(R)); }
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('sohbet tamam');

// ChatGPT'nin ikinci incelemesindeki (873082e) bulgular. Çalıştır: node test/inceleme2.js
process.env.TZ = 'Europe/Istanbul';
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = global.COACH = require(SRC + '/coach.js');
const D = 864e5, now = Date.parse('2026-12-21T19:00:00+03:00'), S = { wkN: 2, lthr: 180, rest: 56, max: 198 }, fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
// haftada iki gece koşusu, haftalık 'vol' km
function data(vol) {
  const perf = {}, runs = Array.from({ length: 52 }, (_, i) => {
    const id = 'a' + i, dist = vol * 1000 * (i % 2 ? 0.45 : 0.55), pace = [360, 352, 368, 355, 364, 350, 370][i % 7], time = Math.round(dist * pace / 1000);
    perf[id] = { hr: Math.round(167 + 35 * (1000 / pace - 1000 / 360)), mx: 190, be: {} };
    return { t: now - (i === 0 ? 3 : Math.floor(i / 2) * 7 + (i % 2 ? 6 : 3)) * D + 4 * 36e5, id, dist, v: dist / time, time, sport: 'Run', name: 'Gece' };
  }); return { perf, runs, dec: {}, lt: {} };
}
// 1 yorgun + 15 dk: plan kartı ve PDF'deki bugünkü satır günlük kararla aynı tür ve metni söyler
{ const s = { ...S, journal: { ['day' + C.lday(now)]: { state: 'tired', minutes: '15' } } }, A = C.analyze(data(9), s, now), w = C.coach(A), P = C.weekPlan(A), V = C.planView(P, w);
  chk('kısaltma var', w.cut && w.ses >= 0, JSON.stringify(w));
  chk('bugünkü satır kolay', V[w.ses].k === 'easy' && V[w.ses].name === 'Kolay' && /^Bugün kısa tutuyoruz: en fazla 15 dk/.test(V[w.ses].text), JSON.stringify(V[w.ses]));
  chk('haftalık taslak değişmez', P.ses[w.ses].k !== 'easy' || P.ses[w.ses].text !== V[w.ses].text);
  const B = C.analyze(data(9), { ...S, journal: { ['day' + C.lday(now - D)]: { state: 'tired', minutes: '15' } } }, now);
  chk('ertesi gün sınır kalkar', !C.coach(B).cut); }
// 2 planlanandan uzun ilk koşudan sonra kalan "uzun" seans kısa kalırsa adı Kolay olur
for (const [km, cov] of [[15, 10], [16, 11], [18, 12]]) {
  const d = data(km); d.runs.unshift({ id: 'x', t: now - 12 * 36e5, v: 1000 / 360, dist: cov * 1000, time: cov * 360, sport: 'Run', name: 'Ek' }); d.perf.x = { hr: 174, mx: 190, be: {} };
  const p = C.weekPlan(C.analyze(d, S, now + 4 * D)), open = p.ses.find(s => !s.done && !s.opt);
  chk('kısa kalan uzun yeniden adlanır ' + km, !open || open.k !== 'long' || open.km >= km * 0.45, open && open.text);
}
// 3 stat açıklaması: farklı mesafe → "aynı mesafe" demez; aynı mesafe → iki süreyi söyler
{ const d = data(10); Object.assign(d.runs[11], { dist: 10000, time: 3600, v: 10000 / 3600 }); d.perf.a11.be = { Fastest10k: 3600 };
  Object.assign(d.runs[0], { dist: 5000, time: 1500, v: 5000 / 1500 }); d.perf.a0.be = { Fastest5k: 1500 }; d.perf.a0.hr = 181;
  const w = C.statWhy(C.analyze(d, S, now), C.analyze(d, S, now - 30 * D));
  chk('farklı mesafe açıklaması', w && !/aynı mesafe/.test(w.why) && /5K, 25:00/.test(w.why) && /10K, 1:00:00/.test(w.why), w && w.why);
  const e = data(10); Object.assign(e.runs[11], { dist: 10000, time: 3600, v: 10000 / 3600 }); e.perf.a11.be = { Fastest10k: 3600 };
  Object.assign(e.runs[0], { dist: 10000, time: 3240, v: 10000 / 3240 }); e.perf.a0.be = { Fastest10k: 3240 }; e.perf.a0.hr = 181;
  const w2 = C.statWhy(C.analyze(e, S, now), C.analyze(e, S, now - 30 * D));
  chk('aynı mesafe açıklaması', w2 && /aynı mesafede önceki en iyin 1:00:00, bu koşu 54:00/.test(w2.why), w2 && w2.why); }
// 4 takip: süresi geçmiş madde sonraki koşuyla kapanmaz; farklı türde koşu sınama sayılmaz
{ const e = data(10); Object.assign(e.runs[0], { dist: 5000, time: 1800, v: 5000 / 1800 }); e.perf.a0.hr = 142; e.dec.a0 = { s: 1, h: 0.008, e: [] };
  const a = C.analyze(e, S, now);
  for (const [days, want] of [[12, true], [34, true], [36, false], [38, false]]) {
    const old = { k: 'fade', id: 'old', t: e.runs[0].t - days * D, b: 0.077, time: 1638, dist: 4500 };
    chk('takip penceresi ' + days + '. gün', !!C.follow(a, [old], []).find(x => x.id === 'old').res === want);
  }
  const t = data(10); t.runs[0].sport = 'TrailRun'; Object.assign(t.runs[0], { dist: 5000, time: 1800, v: 5000 / 1800 }); t.dec.a0 = { s: 1, h: 0.008, e: [] };
  const b = C.analyze(t, S, now), src = t.runs.find(r => r.id === 'a2');
  const it = { k: 'fade', id: src.id, t: src.t, b: 0.077, time: 1638, dist: 4500 };
  chk('patika koşusu yol önerisini kapatmaz', !C.follow(b, [it], []).find(x => x.id === src.id).res); }
// 5 not, bugünkü planı değiştiren etkenle başlar (yalnız o gün)
{ const s = { ...S, journal: { ['day' + C.lday(now)]: { state: 'tired', minutes: '15' } } }, A = C.analyze(data(9), s, now), n = C.note(A, A, { mem: {} });
  chk('not yorgunlukla başlar', /^Bugün yorgun hissettiğini söyledin\. Bu yüzden .*en fazla 15 dakikalık rahat bir koşu/.test(n.paras[0]), n.paras[0]);
  chk('not kısa: iki paragraf', n.paras.length === 2, n.paras.length);
  const B = C.analyze(data(9), S, now), n0 = C.note(B, B, { mem: {} });
  chk('etken yoksa eski düzen', !/yorgun/.test(n0.paras[0]), n0.paras[0]);
  const at = now + D, dw = data(9); dw.runs[0].t = at - 2 * D + 4 * 36e5; /* salı: planın koşu günü */ const W = C.analyze(dw, { ...S, journal: { runa0: { effort: '9', reason: 'wind' } } }, at), nw = C.note(W, W, { mem: {} });
  chk('efor sebebi önce, ipucu sonra', /^İki gün önceki koşunu 10 üzerinden 9 zorlukta buldun.*Bu yüzden .*Rüzgârda/.test(nw.paras[0]), nw.paras[0]); }
console.log(fails.length ? 'BAŞARISIZ:\n- ' + fails.join('\n- ') : 'inceleme2: tüm kontroller geçti');
process.exit(fails.length ? 1 : 0);

// Yeni günde yeni söz: koşunun yorumu ve cevabın öğüdü o günde kalır, ağrı ve hastalık uyarısı uykuyla silinmez (Kerem, 30 Ara).   Çalıştır: TZ=Europe/Istanbul node test/ekipgun.js
const path = require('path'), SRC = process.env.KOSU_SRC || path.join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js');
const DAY = 864e5, HR = 36e5, fails = [], chk = (n, ok, i) => { if (!ok) fails.push(n + (i != null ? ' (' + (typeof i === 'string' ? i : JSON.stringify(i)) + ')' : '')); };
const G0 = Date.parse('2026-12-30T00:00:00+03:00'), at = (h, d = 0) => G0 + d * DAY + h * HR;
const BRK = { algo: 6, k: 'brk', brk: { n: 2, d1: 3840, p1: 312, p0: 300, h1: 176, t1: 1200, walk: 200 } };
// t: koşunun başı; dec: özeti; hr: nabzı; J: günlük. Uygulama mem'i açılışlar boyunca taşır (app.js coachNote).
function kur(t, { dec, hr = 172, v = 3.2, ekip = 1, gun = 0, H } = {}) { // gun: geçmişin sonu (gün); H: saat verisi
  const runs = [], perf = {}, J = {}, mem = { adv: [], said: [], judged: [], fu: [] };
  for (let k = 40; k > 0; k--) { const vv = 2.4 + (k % 6) * 0.15, r = { id: 'h' + k, t: G0 + (gun - k * 3 + 1) * DAY + 19 * HR, dist: vv * 2700, time: 2700, v: vv, name: 'Run', sport: 'Run' }; runs.push(r); perf[r.id] = { hr: 68 + 35 * vv, mx: 195, be: {} }; }
  runs.push({ id: 'x', t, dist: v * 2400, time: 2400, v, name: 'Run', sport: 'Run' }); perf.x = { hr, mx: 190, be: {} };
  const ac = now => { const an = z => { const A = C.analyze({ runs: runs.filter(r => r.t <= now), perf, lt: {}, dec: dec ? { x: dec } : {} }, { rest: 50, max: 200, lthr: 188, wkN: 3, ekip, journal: JSON.parse(JSON.stringify(J)) }, z); A.adv = mem.adv; A.ekg = []; if (H) A.rec = C.wellness({ ...H, days: H.days.filter(x => x.d <= new Date(z).toLocaleDateString('sv-SE')) }, A, z); return A; }, A = an(now), n = C.note(A, an(now - 30 * DAY), { mem, slot: 0 }), d0 = C.dayStart(now);
    if (mem.day !== d0) { mem.said = [...mem.said, ...n.said.map(k => ({ k, t: now }))]; mem.day = d0; } if (n.gor) mem.gor = n.gor; if (n.judged) mem.judged.push({ id: n.judged, d: d0 });
    return { A, n, q: C.ask(A), K: C.ekip(A), w: C.coach(A), hepsi: [n.paras, (C.ask(A) || {}).say, C.coach(A).why, C.coach(A).text, ekip ? C.ekip(A).satir.map(r => r.metin) : ''].flat().join(' ') }; };
  const cevap = (now, f, v) => { J.runx = { ...J.runx, [f]: v, ...(f === 'effort' && { chat: 1 }), ...(ekip && { gun: C.lday(now) }) }; };
  return { ac, cevap, J }; }
const YEMEK = /makarna|pilav|iyi ye\b|öğün|\btok\b/i, KOSU = n => n.topics.filter(t => t.id === 'x').map(t => t.k);
// ---- Kerem'in anlattığı akşam: tempo yarım kalır, sebep yazılır, uyunur ----
for (const [ad, basla, gece] of [['gece koşusu', at(22), [at(23.2), at(24.5)]], ['gece yarısını aşan koşu', at(23.6), [at(24.6), at(25.5)]], ['gece yarısından sonra başlayan koşu', at(24.4), [at(25.3), at(26)]]])
  for (const why of ['food', 'full', 'tired', 'sleep', 'pace', 'heat', 'stitch', 'unk']) { const X = kur(basla, { dec: BRK }), e = ad + ', ' + why, a = X.ac(gece[0]);
    chk(e + ': akşam koşu konuşulur ve sebep sorulur', KOSU(a.n).includes('Son koşu') && a.q.f === 'reason' && !a.q.a, a.n.lead); X.cevap(gece[0], 'reason', why);
    const b = X.ac(gece[0] + 6e4), c = X.ac(gece[1]); chk(e + ': cevabın karşılığı uyuyana kadar durur', b.q.say && c.q.say && c.q.say === b.q.say, [b.q.say, c.q.say]);
    if (why === 'food') chk(e + ': az yiyene gece yemek saydırılmaz', /uyu|dinlen|dert etme/.test(c.q.say) && !/makarna|pilav/.test(c.q.say), c.q.say);
    C.setLate({ [C.lday(at(12, 1))]: at(8, 1) }); const u = X.ac(at(5, 1)); chk(e + ': uyumadan sabaha kadar uyanık kalana gün değişmez', u.q && u.q.say === b.q.say); C.setLate({});
    for (const [g, now] of [['ertesi sabah', at(9, 1)], ['ertesi akşam', at(20, 1)], ['iki gün sonra', at(9, 2)]]) { const s = X.ac(now); chk(e + ', ' + g + ': soru ve cevabı kapanır', !(s.q && s.q.key === 'runx'), s.q); chk(e + ', ' + g + ': not koşuyu yeniden anlatmaz', !KOSU(s.n).length && !/koşunda|koşuna/.test(s.n.lead), s.n.lead); chk(e + ', ' + g + ': dünün öğüdü yok', !YEMEK.test(s.hepsi) && !s.hepsi.includes(b.q.say), s.hepsi); chk(e + ', ' + g + ': notta söz var', s.n.lead.length > 10); } }
// ---- Uygulama akşam açılmadıysa: sabah bir kez söylenir, öğütsüz; sabah verilen cevabın karşılığı o gün durur ----
{ const X = kur(at(22), { dec: BRK }), a = X.ac(at(9, 1)); chk('akşam açılmadıysa sabah koşu bir kez konuşulur', KOSU(a.n).includes('Son koşu') && !YEMEK.test(a.n.paras.join(' ')), a.n.paras); chk('sabah sebep sorulur', a.q.f === 'reason' && !a.q.a);
  X.cevap(at(9, 1), 'reason', 'tired'); chk('sabah verilen cevabın karşılığı akşam da durur', !!X.ac(at(20, 1)).q.say); const c = X.ac(at(9, 2)); chk('bir sonraki gün kapanır', !c.q && !KOSU(c.n).length, c.n.lead); }
// ---- Tok karnına koşmak ve yan sancısı: düğme, karşılık, tekrar, plan (Kerem, 30 Ara) ----
{ const X = kur(at(22), { dec: BRK }), q = X.ac(at(23)).q; chk('yeni düzende sekiz seçenek', q.opts.length === 8 && q.opts.some(o => o[0] === 'full') && q.opts.some(o => o[0] === 'stitch'), q.opts.map(o => o[1]));
  const bos = X.ac(at(9, 1)).w; X.cevap(at(23), 'reason', 'stitch'); const a = X.ac(at(23.2)), b = X.ac(at(9, 1)); chk('yan sancısı cevabında doktor sözü, sebep uydurulmaz', /doktor/.test(a.q.say) && /acile/.test(a.q.say) && !/diyafram/i.test(a.q.say), a.q.say); chk('yan sancısı ağrı sayılmaz, plan değişmez', !C.contextOf(b.A).pain && !C.contextOf(b.A).soft && b.w.kind === bos.kind && b.w.km === bos.km, [bos.kind, b.w.kind]);
  for (const f of ['full', 'stitch', 'food']) { const Y = kur(at(22), { dec: BRK }); Y.J.runh1 = { reason: f }; Y.J.runh2 = { reason: f }; Y.J.runh3 = { reason: 'heat' }; Y.ac(at(23)); Y.cevap(at(23), 'reason', f); chk(f + ': üçüncü kez yazılınca Eir fark eder', /3 kez/.test(Y.ac(at(23.1)).q.say), Y.ac(at(23.1)).q.say); }
  { const Y = kur(at(22), { dec: BRK }); for (let i = 0; i < 6; i++) { Y.cevap(at(23), 'reason', 'full'); chk('tok karnına: az ye denmez', !/daha az ye|az yemeyi/.test(Y.ac(at(23.1)).q.say)); } }
  { const Z = kur(at(22), { dec: BRK, ekip: 0 }); chk('eski düzende altı seçenek', Z.ac(at(23)).q.opts.length === 6); } }
// ---- Gece geç biten koşu: 22:00 ile 04:00 arası bittiyse o gece uykuya uygun söz, sabah eski hâli (Kerem, 30 Ara) ----
{ const AY = require(SRC + '/ekip/ayar.js'), { SOZ } = require(SRC + '/ekip/soz.js'), { NOT } = require(SRC + '/ekip/not.js'), GECE = [...SOZ.hoca.bitti.gece, ...NOT.hoca['ogut.gece']], AKSAM = /bu akşam|akşamı (sakin|uzatma)|akşam senin|günün geri kalan|bugünün kalanı|gün içinde|bir şeyler ye|pilav|makarna/i, M = 36e5 / 60, n = { gec: 0, erken: 0, metin: 0 };
  chk('gece sözleri uykuyu anar', SOZ.hoca.bitti.gece.every(x => /uyku|uyu|yat|gece/i.test(x)), SOZ.hoca.bitti.gece); chk('gece sözleri kendi süzgecine takılmaz', !GECE.concat(NOT.beden['neden.yemek.gece']).some(x => AY.gecDegil.test(x)));
  for (let k = 0; k < +(process.env.GUN || 14); k++) for (const [ad, bit, gec] of [['21:59', 22 * HR - M, false], ['22:00', 22 * HR, true], ['00:30', 24.5 * HR, true], ['03:59', 28 * HR - M, true]]) {
    const son = at(0, k) + bit, H = { days: Array.from({ length: 90 }, (_, i) => ({ d: new Date(at(12, k - i)).toLocaleDateString('sv-SE'), sl: 7.3 - (i * 7 + k * 5) % 9 * 0.3, rhr: 50 + (i * 5 + k) % 4, hrv: 60 + (i * 3 + k * 7) % 11 })) }, X = kur(son - 2400e3, { hr: 158, v: 2.6, gun: k, H, ...(k % 3 === 0 && { dec: BRK, hr: 172, v: 3.2 }) });
    if (k % 5 === 1) X.J['day' + C.lday(son)] = { state: 'tired' };
    const a = X.ac(son + 6e4), e = ad + ', ' + k + '. gün', tek = t => GECE.some(g => t.includes(g)); n.metin++;
    if (gec) { chk(e + ': akşam ya da günün kalanı anlatılmaz', !AKSAM.test(a.hepsi + a.K.metin), (a.hepsi + ' ' + a.K.metin).match(AKSAM)?.input); if (a.K.kayit.a.some(x => x.startsWith('hoca:bitti.gece'))) n.gec++; else chk(e + ': yalnız özel durumda başka başlık', a.K.kayit.a.some(x => /^hoca:bitti\.(yarim|yaris|uzadi|fazla|dinlenmedi)/.test(x)), a.K.kayit.a); }
    else { n.erken++; chk(e + ': 22:00\'den önce olağan söz', !tek(a.K.metin + a.hepsi) && !C.ekipGirdi(a.A).gec, a.K.metin); }
    const s = X.ac(at(9, k + 1)); chk(e + ': sabah gece sözü kalmaz', !tek(s.K.metin + s.hepsi) && !NOT.beden['neden.yemek.gece'].some(z => s.hepsi.includes(z)) && !C.ekipGirdi(s.A).gec && s.K.karar !== 'bitti', s.K.metin);
    if (k % 3 === 0) { X.cevap(son + 2 * 6e4, 'reason', 'food'); const c = X.ac(son + 3 * 6e4); chk(e + ': az yemiş', gec ? NOT.beden['neden.yemek.gece'].some(z => c.q.say.includes(z)) && !AKSAM.test(c.q.say) : /pilav|makarna|öğününü/.test(c.q.say), c.q.say); }
    else for (const ef of [3, 5, 9]) { X.cevap(son + 2 * 6e4, 'effort', ef); const c = X.ac(son + 3 * 6e4); if (gec) chk(e + ': efor ' + ef + ' cevabı', !AKSAM.test(c.q.say), c.q.say); } }
  chk('gece başlığı gerçekten söylendi', n.gec > n.erken * 1.5, n);
  // uyanık kalana gün değişmez, gece sözü de sürer; plan ve karar bitiş saatinden etkilenmez
  const X = kur(at(23.8) , { hr: 158, v: 2.6 }), Y = kur(at(20), { hr: 158, v: 2.6 }); C.setLate({ [C.lday(at(12, 1))]: at(8, 1) }); chk('04:00\'ten sonra hâlâ uyanık: gece sözü sürer', X.ac(at(4.5, 1)).K.kayit.a.some(x => x.startsWith('hoca:bitti.gece'))); C.setLate({});
  const z = A => { const P = C.weekPlan(A); return JSON.stringify([P.ses, P.ekip.karar, P.ekip.adim, P.ekip.net], (k, v) => k === 't' ? 0 : v); }; X.ac(at(25)); chk('plan ve puan aynı', z(X.ac(at(25)).A) === z(Y.ac(at(25)).A)); }
// ---- Efor cevabı: dört seçenek ----
for (const ef of [3, 5, 7, 9]) { const X = kur(at(22), { hr: 158, v: 2.6 }); X.ac(at(23)); X.cevap(at(23), 'effort', ef); const b = X.ac(at(23.5)), c = X.ac(at(9, 1)); chk('efor ' + ef + ': cevap akşam görünür, sabah kapanır', b.q.say && !c.q && !KOSU(c.n).length, [b.q, c.q, c.n.lead]);
  if (ef === 9) chk('çok zor koşunun yumuşaması sabah da sürer', c.A && C.contextOf(c.A).soft && c.w.kind !== 'thr'); }
// ---- Koşu sayfasından yazılan sebep (gun yok): öğüdü o akşam, ertesi gün yok ----
{ const X = kur(at(20), { hr: 178, v: 3.3 }); X.J.runx = { effort: '9', reason: 'food' }; const a = X.ac(at(21)); chk('koşu sayfasındaki sebebin öğüdü akşam notta', /makarna/.test(a.n.paras.join(' ')), a.n.paras); const b = X.ac(at(9, 1)); chk('sabah notta yok', !YEMEK.test(b.hepsi) && !KOSU(b.n).length, b.hepsi); }
// ---- Ağrı ve hastalık gün değişince silinmez ----
for (const [ad, j, f] of [['ağrı', { pain: '2' }, /ağrı/i], ['ateşli hastalık', { ill: 'down' }, /hasta|iyi(leş| değil)|belirti|ateş/i]]) { const X = kur(at(20), { hr: 158, v: 2.6 }); X.J['day' + C.lday(at(20))] = j; X.ac(at(21)); const b = X.ac(at(9, 1)), e = b.K.satir.find(r => r.kim === 'beden'); chk(ad + ' yazan sabah da sorulur', f.test(e.metin) && !['thr', 'int', 'spd', 'long'].includes(b.w.kind), e.metin); }
// ---- Eski düzen aynı kalır ----
{ const X = kur(at(22), { dec: BRK, ekip: 0 }); X.ac(at(23)); X.cevap(at(23), 'reason', 'food'); const b = X.ac(at(9, 1)); chk('eski düzende davranış değişmedi', b.q && b.q.say && KOSU(b.n).includes('Son koşu')); }
if (fails.length) { console.error('KALDI (' + fails.length + '):\n  ' + [...new Set(fails)].slice(0, 25).join('\n  ')); process.exit(1); }
console.log('ekipgun tamam');

// Öneri dışı koşu testi: antrenör, o günün önerisiyle gerçekte koşulanı karşılaştırır (COACH.offPlan), sapmanın o gün iyi mi kötü mü olduğunu söyler.
// Çalıştır: TZ=Europe/Istanbul node test/sapma.js   (kaynak: KOSU_SRC ya da ../app)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js');
const DAY = 864e5, NOW = new Date(2026, 11, 25, 23, 0).getTime(), S = { rest: 50, max: 200, lthr: 188 }; // kolay sınırı 169
const fails = []; let n = 0; const chk = (ad, ok, info) => { n++; if (!ok) fails.push(ad + (info ? ' (' + info + ')' : '')); };
const at = (d, h = 21) => new Date(NOW - d * DAY).setHours(h, 0, 0, 0), ID = 'son';
// 90 gün boyunca 3 günde bir kolay 6 km, her dördüncüsü 8 km; son koşu (bugün) istenen mesafe, nabız ve tempoda. ek: [gün önce, km, nabız, sn/km, saat]
function A(km, hr, o = {}) {
  const runs = [], perf = {}, dec = {}, add = (id, d, k, h, p, saat) => { runs.push({ id, t: at(d, saat), dist: k * 1000, time: k * p, v: 1000 / p, name: 'Run', sport: 'Run' }); perf[id] = { hr: h, mx: h + 12, be: {} }; dec[id] = { h: 0, s: 1, p: 0.02, l: 0 }; };
  for (let d = 90, k = 0; d >= (o.son || 3); d -= 3, k++) add('g' + k, d, k % 4 ? 6 : 8, 150, 400);
  (o.ek || []).forEach(([d, k, h, p, saat], i) => add('e' + i, d, k, h, p, saat)); add(ID, o.gun || 0, km, hr, o.p || 400);
  Object.assign(dec[ID], o.dec); runs.sort((a, b) => a.t - b.t);
  const a = C.analyze({ runs, perf, dec, lt: {} }, S, o.now || NOW); a.prefs = { journal: o.gunluk || {} }; return a;
}
const adv = (o, d = 0) => [{ d: C.dayStart(at(d)), at: at(d, 9), kind: 'easy', type: 'Kolay koşu', text: '5 km kolay koş.', e2: 169, km: 5, ...o }];
const off = (a, p) => C.offPlan(a, a.runs.find(r => r.id === ID), p, 'Bugün'), yaz = x => x && [x.what, x.tone, x.obs, x.why, x.act].join(' | ');

// 1 bildirilen durum: 5 km önerildi, 7,5 km kolay nabızla koşuldu; yakında zor bir gün ve sıçrama yok → iyi
{ const x = off(A(7.5, 150), adv()); chk('5 → 7,5 km görülür ve iyi sayılır', x && x.what === 'more' && x.tone === 'good' && /^Bugün 5 km kolay koşu demiştim; sen 7,5 km koştun\.$/.test(x.obs) && /kolay bölgede/.test(x.why), yaz(x));
  chk('pay içindeki fark söylenmez', !off(A(5.8, 150), adv()) && !off(A(4.4, 150), adv())); chk('öneri yoksa susar', !off(A(7.5, 150), []) && !off(A(7.5, 150), adv({}, 1))); }
// 2 aynı fazlalık, zararlı olduğu günler
{ const w = (ad, re, o, km = 7.5, hr = 150, p = adv()) => { const x = off(A(km, hr, o), p); chk(ad, x && x.what === 'more' && x.tone === 'warn' && re.test(x.why), yaz(x)); return x; };
  w('dün sert koşulmuştu', /bir gün önce sert koşmuştun/i, { ek: [[1, 7, 184, 300]] }); w('son 30 günün en uzunundan %10 fazla', /en uzunundan \(8 km\) %25 uzundu/, {}, 10);
  w('toparlanma için kısaltılmıştı', /toparlanman için kısa tutmuştum/, {}, 7.5, 150, adv({ body: true })); w('zor gelmiş', /10 üzerinden 8 zorluk/, { gunluk: { ['run' + ID]: { effort: 8 } } });
  const y = w('14 günlük toplam sıçradı', /son 14 günün toplamı/i, { ek: [[1, 7, 150, 400], [2, 7, 150, 400], [4, 7, 150, 400], [5, 7, 150, 400]] }); chk('yük konusu bir daha açılmaz', y && y.load);
  const z = w('hem uzun hem hızlı', /sert bir güne döner/, {}, 7.5, 176); chk('sonraki kolay koşuda ne isteneceği söylenir', z && /nabız 169'u geçince yavaşla/.test(z.act), yaz(z)); }
// 3 gün içinde iki koşu toplanır; süreyle verilen öneri süreyle karşılaştırılır
{ const x = off(A(4, 150, { ek: [[0, 4, 150, 400, 10]] }), adv()); chk('iki koşu toplanır', x && x.what === 'more' && /gün içinde toplam 8 km/.test(x.obs), yaz(x));
  const y = off(A(6, 150), adv({ km: null, min: 20, text: 'En fazla 20 dk.' })); chk('en fazla 20 dakika', y && y.what === 'more' && /en fazla 20 dakika demiştim; sen 40 dakika koştun/.test(y.obs), yaz(y));
  chk('süre sınırının altı sapma değil', !off(A(2.5, 150), adv({ km: null, min: 20 }))); }
// 4 kısa kesmek
{ const x = off(A(3, 150), adv()), y = off(A(3, 150, { gunluk: { ['day' + C.lday(at(0))]: { pain: 3 } } }), adv());
  chk('kolay günde kısa kesmek sorun değil', x && x.what === 'less' && x.tone === 'info', yaz(x)); chk('iyi hissetmeyince kısa kesmek doğru', y && y.tone === 'good', yaz(y)); }
// 5 dinlenme günü ve kolay günde sert koşu
{ const r = adv({ kind: 'rest', type: 'Dinlenme', text: 'Bugün dinlen.', km: null }), x = off(A(5, 150), r), y = off(A(5, 150, { ek: [[1, 7, 184, 300]] }), r);
  chk('dinlenme gününde koşu', x && x.what === 'rest' && x.tone === 'info' && /dinlenme günüydü; sen 5 km koştun/.test(x.obs), yaz(x)); chk('sert günün ertesinde uyarı', y && y.tone === 'warn', yaz(y));
  const z = off(A(5, 186, { p: 290 }), adv()), q = off(A(5, 186, { p: 290, ek: [[2, 7, 184, 300]] }), adv());
  chk('kolay günde sert koşu', z && z.what === 'hard' && z.tone === 'info', yaz(z)); chk('iki gün önce de sertse uyarı', q && q.what === 'hard' && q.tone === 'warn' && /yalnız 2 gün/.test(q.why), yaz(q)); }
// 6 not ve koşu sayfası: konu, önceki günlerde "Uyum" konuşulmuş olsa da söylenir
{ const a = A(7.5, 150, { gun: 1 }), p = adv({}, 1), nt = C.note(a, a, { mem: { adv: p, said: [2, 3, 4].map(i => ({ t: at(i), k: 'Uyum' })) } });
  chk('günün notunda geçer', /^Dün 5 km kolay koşu demiştim; sen 7,5 km koştun\./.test(nt.paras[0]), nt.paras.join(' / ')); }
// 7 önümüzdeki günlerin önerisi, uygulama açılmayan günler için saklanır
{ const u = C.upcoming(A(5, 150)); chk('gelecek günler', u.length >= 5 && u.every(x => x.d > C.dayStart(NOW) && x.kind && x.type) && u.some(x => x.km > 0), JSON.stringify(u).slice(0, 300)); }
console.log(fails.length ? 'BAŞARISIZ\n- ' + fails.join('\n- ') : 'öneri dışı koşu tamam (' + n + ' sınama)'); process.exit(fails.length ? 1 : 0);

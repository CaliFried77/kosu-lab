// Antrenör ekibi: puanlar, karar kuralları ve sözler (coach.js gerekmez).   Çalıştır: TZ=Europe/Istanbul node test/ekip.js
const path = require('path'), SRC = process.env.KOSU_SRC || path.join(__dirname, '../app');
const H = require(SRC + '/ekip/hoca.js'), SOZ = require(SRC + '/ekip/soz.js'), AY = require(SRC + '/ekip/ayar.js');
const fails = [], chk = (n, ok, i) => { if (!ok) fails.push(n + (i != null ? ' (' + (typeof i === 'string' ? i : JSON.stringify(i)) + ')' : '')); };
const puan = (K, kim) => K.raporlar.filter(r => r.kim === kim).sort((a, b) => a.yon - b.yon || b.hoca - a.hoca)[0];
// ---- 1. Ana antrenör, elle yazılmış girdiyle (A nesnesi gerekmez) ----
const U = (h, o = {}) => ({ h, avg7: 7.2, avg60: 7.3, son5: [7.2, 7.4, 7.1, 7.3, h], ...o }), HR = o => ({ bugun: true, z: 0.1, low7: false, drop: null, both: false, iyi: false, now: 58, base: 58, r7: 58, n7: 7, ...o }), NB = o => ({ up: false, d: 0, thr1: 5, trend: 0, d7: 0, thr7: 2, taze: true, tahminsiz: false, ...o });
const G = o => ({ gun: 100, uyku: U(7.3), gece: { hrv: HR(), nabiz: NB(), sebep: null }, etki: {}, yuk: { asiri: false, form: 0, tek: null, sicrama: false, km14: 36, taban14: 38, donus: null }, beden: { dur: null, temkin: null, his: null, kilo: null, yazdi: false }, gelisim: { r2: 0.8, n: 30, sapma: [0, 1] }, gecmis: [], once: null, ...o });
const AD = ['aynı', 'nabza göre', 'kısalt', 'ertele', 'dinlen'];
const T = [ // ad, girdi, seans, beklenen adım, beklenen net
  ['sakin gün', {}, 'thr', 0, 0],
  ['bir gece 5 saat', { uyku: U(5) }, 'thr', 2, 4.3],
  ['bir gece 5 saat, HRV yüksek: hafifler, silinmez', { uyku: U(5), gece: { hrv: HR({ iyi: true, z: 1.5 }), nabiz: NB(), sebep: null } }, 'thr', 1, 2.3],
  ['bir gece 5 saat, kolay koşu günü', { uyku: U(5) }, 'easy', 1, 2.6],
  ['bir gece 2 saat', { uyku: U(2) }, 'thr', 3, 7],
  ['HRV bu sabah −1,4 SD: tek sabah planı değiştirmez', { gece: { hrv: HR({ z: -1.4 }), nabiz: NB(), sebep: 'none' } }, 'thr', 0, 2.4],
  ['sınırın 10 dakika altı: saatin hata payı, uyarı yok', { uyku: U(6.15) }, 'thr', 0, 0],
  ['5,8 saate alışmış: haftalık söz çıkar, plan değişmez', { uyku: U(5.8, { avg7: 5.8, avg60: 5.9, son5: [5.8, 5.9, 5.7, 5.8, 5.8] }) }, 'thr', 0, 0],
  ['HRV bu sabah −3 SD: tek gece en çok kısaltır', { gece: { hrv: HR({ z: -3, drop: 'deep' }), nabiz: NB(), sebep: 'none' } }, 'thr', 2, 5.5],
  ['HRV iki gecedir −1,5 SD', { gece: { hrv: HR({ z: -1.5, drop: 'two' }), nabiz: NB(), sebep: 'none' } }, 'thr', 3, 6],
  ['dinlenik nabız +7', { gece: { hrv: HR(), nabiz: NB({ up: true, d: 7 }), sebep: 'none' } }, 'thr', 1, 3.8],
  ['dinlenik nabız +7, HRV de alt sınırın altında', { gece: { hrv: HR({ z: -0.6, both: true }), nabiz: NB({ up: true, d: 7 }), sebep: 'none' } }, 'thr', 2, 5.8],
  ['HRV çok düştü ve nabız yüksek: fren', { gece: { hrv: HR({ z: -2.2, drop: 'deep', both: true }), nabiz: NB({ up: true, d: 8 }), sebep: 'none' } }, 'easy', 4, null],
  ['HRV düşük ama sebebi sert koşu: yarısı', { gece: { hrv: HR({ z: -1.5 }), nabiz: NB(), sebep: 'run' } }, 'thr', 0, 1.2],
  ['5 saat uyku + sebebi uyku olan HRV düşüşü: tek hikâye', { uyku: U(5), gece: { hrv: HR({ z: -1.5 }), nabiz: NB(), sebep: 'sleep' } }, 'thr', 2, 5.8],
  ['HRV bir haftadır düşük: güne değil haftaya', { gece: { hrv: HR({ low7: true, r7: 52 }), nabiz: NB(), sebep: 'week' } }, 'thr', 0, 0],
  ['14 günlük km sıçraması: yalnız nabza göre', { yuk: { ...G().yuk, sicrama: true, km14: 60 } }, 'thr', 1, 3],
  ['tek koşu 30 günün en uzununu %40 aştı', { yuk: { ...G().yuk, tek: { oran: 0.4, km: 14, L30: 10, gun: 2 } } }, 'thr', 2, 5],
  ['tek koşu 30 günün en uzununun iki katından fazla', { yuk: { ...G().yuk, tek: { oran: 1.2, km: 22, L30: 10, gun: 2 } } }, 'thr', 3, 7],
  ['form −30: fren', { yuk: { ...G().yuk, asiri: true, form: -30 } }, 'easy', 4, null],
  ['yorgunum, veriler iyi', { beden: { ...G().beden, his: 'yorgun', yazdi: true } }, 'thr', 3, 6],
  ['yorgunum, HRV yüksek: söz ölçümden önce gelir', { beden: { ...G().beden, his: 'yorgun', yazdi: true }, gece: { hrv: HR({ iyi: true, z: 1.5 }), nabiz: NB(), sebep: null } }, 'thr', 3, 6],
  ['hastayım: fren', { beden: { ...G().beden, dur: 'hasta', yazdi: true } }, 'easy', 4, null],
  ['son iki koşuda nabız +6', { gelisim: { r2: 0.8, n: 30, sapma: [6, 6] } }, 'thr', 2, 5],
  ['yokuşlu koşuda nabız +6 yorgunluk sayılmaz', { gelisim: { r2: 0.8, n: 30, sapma: [0], etken: 'yol her zamankinden yokuşluydu' } }, 'thr', 0, 0],
  ['nabız +6 iken yüksek HRV hafifletmez', { gelisim: { r2: 0.8, n: 30, sapma: [6, 6] }, gece: { hrv: HR({ iyi: true, z: 1.5 }), nabiz: NB(), sebep: null } }, 'thr', 2, 5],
  ['yorgun + 5 saat uyku: iki ayrı sebep', { uyku: U(5), beden: { ...G().beden, his: 'yorgun', yazdi: true } }, 'thr', 4, 8.2],
  ['hiç veri yok', { uyku: null, gece: null, yuk: null, beden: null, gelisim: null }, 'thr', 0, 0],
];
for (const [ad, o, seans, adim, net] of T) { const K = H.karar(G(o), seans); chk('kural: ' + ad, K.adim === adim && (net == null || Math.abs(K.net - net) < 0.051), AD[K.adim] + ' ' + K.net + ', beklenen ' + AD[adim] + ' ' + net); }
{ const h = H.hafta(G({ gece: { hrv: HR({ low7: true, r7: 52 }), nabiz: NB(), sebep: 'week' } })); chk('haftalık HRV düşüklüğü haftayı hafifletir', h.length === 1 && h[0].sinyal === 'hrv7'); for (const s of ['easy', 'thr', null]) chk('haftalık karar seansın türüne bağlı değil: ' + s, H.karar(G({ gece: { hrv: HR({ low7: true, r7: 52 }), nabiz: NB(), sebep: 'week' } }), s).raporlar.some(r => r.haftalik)); }
{ const K = H.karar(G({ uyku: U(8, { avg7: 7.4 }), gece: { hrv: HR({ iyi: true, z: 1.5 }), nabiz: NB(), sebep: null } }), 'thr'); chk('iyi gün: fazladan küçük öneri', K.arti && K.adim === 0); chk('uyarı varken fazladan öneri yok', !H.karar(G({ uyku: U(6), gece: { hrv: HR({ iyi: true, z: 1.5 }), nabiz: NB(), sebep: null } }), 'thr').arti); }
{ const g = G({ uyku: U(5) }), k = z => H.karar({ ...g, gece: { hrv: HR(), nabiz: NB({ up: true, d: z, tahminsiz: true }), sebep: 'none' }, once: { adim: 2, net: 5 } }, 'thr'); chk('gün içi: küçük oynama kararı değiştirmez', k(5).adim === 2 && k(5).net === 5, k(5)); chk('gün içi: yeni bilgi değiştirir', H.karar({ ...g, beden: { ...g.beden, his: 'yorgun' }, once: { adim: 2, net: 4.3 } }, 'thr').adim === 4); }
chk('kişisel etki puanı artırır', puan(H.karar(G({ uyku: U(5), etki: { uyku: { n: 60, sig: true, stable: true, b: -2 } } }), 'thr'), 'uyku').hoca > puan(H.karar(G({ uyku: U(5) }), 'thr'), 'uyku').hoca);
// ---- 2. Sözler: hepsi eksiksiz dolar, yasak kalıp yok, Kheiron en çok bir ad anar ----
const D = { l: '8,4', u: '9,2', ne: 'hava sıcaktı', h: '5 saat', n: '7 saat 15 dakika', a: '6 saat', k: 3, v: 52, b: 58, r: 54, d: 7, t: 38, gun: 'dünkü', km: '10,5', y: 40, g: 12, i: 2, o: 1, need: 3, m: 6, ad: 'eşik antrenmanı', adi: 'eşik antrenmanını', hi: 143, yarin: 'uzun koşu', rn: 52, p: 8, f: '4,2', s: '6 saat', ay: 'aralık', hedef: 900, kalan: 7, c: 168, tarih: '3 Mayıs 2026', cap: 25, neden: 'dün gece az uyuduğun için', olay: 'dün gece az uyudun', kim: 'Maat', iyi: 'iyi toparlandığını', yoksa: 'koşuyu kısaltacaktım', gunde: 'pazar günü', asil: 'uzun koşu' }, hepsi = [];
for (const kim in SOZ.SOZ) for (const s in SOZ.SOZ[kim]) for (const b in SOZ.SOZ[kim][s]) for (const x of SOZ.SOZ[kim][s][b]) { let m; try { m = SOZ.doldur(x, D); } catch (e) { fails.push(e.message); continue; } hepsi.push([kim, s + '.' + b, m]); }
for (const [kim, s, m] of hepsi) { chk('söz biçimi ' + kim + ' ' + s, /^[A-ZÇĞİÖŞÜ0-9]/.test(m) && /[.?]$/.test(m) && !/undefined|null|NaN|\{|\}|  |—|–|!/.test(m), m); const ad = Object.values(AY.ad).filter(a => m.includes(a)); if (kim === 'hoca') chk('Kheiron en çok bir ad anar', ad.length <= 1 && !ad.includes('Kheiron'), m); }
// antrenör gibi konuşur: teknik terim yok; Kheiron'un kararı ve bakışı birlikte en çok üç, ötekiler en çok iki cümle; Kheiron ölçülen sayıyı söylemez
const cumle = m => m.split(/(?<=\D[.?])\s+/).length, TEKNIK = /model|veri(?=[ .,]|si|ler|n[ie]n)|puan|algoritma|sistem|ölçüm|hesapla|—/i, SAYILI = /\{(h|a|v|b|r|m|t)\}/i;
for (const [kim, s, m] of hepsi) { chk('teknik terim ' + kim + ' ' + s, !TEKNIK.test(m), m); chk('uzunluk ' + kim + ' ' + s, cumle(m) <= (/^(hafifletti|bak)/.test(s) ? 1 : 2) && m.length <= 170, cumle(m) + ' cümle, ' + m.length + ' harf: ' + m); }
for (const k in SOZ.SOZ.hoca) for (const b in SOZ.SOZ.hoca[k]) for (const x of SOZ.SOZ.hoca[k][b]) chk('Kheiron ölçülen sayıyı söylemez ' + k, !SAYILI.test(x), x);
for (const x of [...Object.values(SOZ.CUNKU), ...Object.values(SOZ.OLAY)]) chk('sebep kısa ve sayısız', !/[\d{]/.test(x), x);
chk('aynı söz iki kez yazılmamış', new Set(hepsi.map(x => x[2])).size === hepsi.length);
for (const [k, v] of Object.entries(SOZ.CUNKU)) { const [kim, s] = k.split('.'); chk('sebep karşılığı ' + k, SOZ.SOZ[kim][s] && SOZ.OLAY[k] && SOZ.doldur(v, D) && SOZ.doldur(SOZ.OLAY[k], D)); }
// Değeri ek taşıyan yer tutucular: 'saniyede', 'yarına' gibi bir değerden sonra onu tamamlayan bir fiil gelir ("tahminim 52 dakikada." olmaz). Yeni söyleyiş eklenince burada kalır
{ const { NOT } = require(SRC + '/ekip/not.js'), EKLI = [[NOT.hoca['model.tahmin'][0], 't', '48 dakika 12 saniyede'], [NOT.hoca['bildirim.kosu'].slice(1, 2), 'hiyi', "158'i"], ...['ertele', 'erteleKolay'].flatMap(s => Object.values(SOZ.SOZ.hoca[s]).map(L => [L, 'gun', 'yarına']))];
  const FIIL = /^ (biraz )?\p{L}*([ıiuüae]rs[ıi]n|ebileceğini|aldım|kaldı|koydum|kaydırdım|geçince|geçtiği|geçerse)(?=[ .,])/u;
  for (const [L, k, v] of EKLI) for (const x of L.flat()) { const i = x.indexOf('{' + k + '}'), son = x.slice(i + k.length + 2); chk('ekli değerin sözü tamamlanır {' + k + '}', i >= 0 && (FIIL.test(son) || /yine kaydı, bu kez $/.test(x.slice(0, i))), SOZ.doldur(x, { ad: 'eşik antrenmanı', adi: 'eşik antrenmanını', olay: 'bacakların yorgun', neden: 'bacakların yorgun olduğu için', [k]: v })); }
}
// Gün içinde söz değişmez: sabah söylenen hâlâ geçerliyse akşam da o durur
{ const g = { gun: 20, gecmis: [{ k: 20, a: ['yuk:hafif.ilk.4'], s: {} }] }; chk('gün içinde aynı söz durur', SOZ.sec('yuk', 'hafif', 'ilk', { k: 12 }, g).key === 'yuk:hafif.ilk.4' && SOZ.sec('yuk', 'hafif', 'ilk', { k: 12 }, { ...g, gun: 21 }).key !== 'yuk:hafif.ilk.4'); }
// Aynı günün kaydı: koşu bitince sabahki karar kalır, akşam söylenen sözler eklenir
{ const L = [{ k: 9, h: 'plan', a: ['hoca:plan.ilk.1'] }], B = H.isle(L, { k: 9, h: 'bitti', a: ['hoca:bitti.ilk.3', 'hoca:plan.ilk.1'] }), C = H.isle(L, { k: 9, h: 'ertele', a: [] });
  chk('akşam kaydı sabahkine eklenir', B.length === 1 && B[0].h === 'plan' && B[0].a.join() === 'hoca:plan.ilk.1,hoca:bitti.ilk.3' && L[0].a.length === 1); chk('gün içi karar değişince kayıt yenilenir', C.length === 1 && C[0].h === 'ertele'); }
// Koşuyla ilgisi olmayan iş ve sebepsiz yemek önerisi söylenmez (Kerem, 30 Ara): yemek yalnız Eir'in sorduğu sebepte, hastalıkta, yorgunlukta ve kilo kaybında geçer
{ const L = []; for (const M of [SOZ.SOZ, require(SRC + '/ekip/not.js').NOT]) for (const k in M) for (const h in M[k]) for (const t of [Object.values(M[k][h])].flat(4)) L.push([k, h, t]);
  const is = L.filter(x => /yıka|çorap|kıyafet|şarj|ev işi/i.test(x[2])), yemek = L.filter(x => x[0] === 'hoca' && /öğün|protein|karbonhidrat|\bye\b|yemeğini|yemekte|yemek ve/.test(x[2])); chk('söz listesi okundu', L.length > 2900, L.length); const gogus = L.filter(x => x[0] === 'beden' && /göğ(sün|üs ağrı)/i.test(x[2]) && !/göğsüne inerse/.test(x[2])); chk('göğüs ağrısı acile, geçmeyen yan sancısı doktora', gogus.length >= 15 && gogus.every(x => /acile git/.test(x[2]) && x[2].length <= 170) && L.filter(x => /^neden\.sanci/.test(x[1])).every(x => /doktora görün/.test(x[2])), gogus.find(x => !/acile git/.test(x[2]) || x[2].length > 170)); chk('ev işi sözü yok', !is.length, is[0]); chk('Kheiron sebepsiz yemek önermez', !yemek.length, yemek[0]); }
console.log(hepsi.length + ' söz, ' + T.length + ' kural günü');
if (fails.length) { console.error('KALDI (' + fails.length + '):\n  ' + [...new Set(fails)].join('\n  ')); process.exit(1); }
console.log('ekip tamam');

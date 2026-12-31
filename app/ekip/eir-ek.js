(function (root) {
// Yer tutucuları ham bilgiden üretir. Türkçe ekler tek yerde: node ekler.js → kendini denetler.
const GUN = ['pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi', 'pazar'];
const buyuk = s => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1), son = s => [...s.toLocaleLowerCase('tr')].reverse().find(c => 'aeıioöuü'.includes(c)), ince = s => 'eiöü'.includes(son(s)), unlu = s => 'aeıioöuü'.includes(s.at(-1));
const e = s => s + (unlu(s) ? 'y' : '') + (ince(s) ? 'e' : 'a');               // perşembeye
const ler = s => s + (ince(s) ? 'ler' : 'lar');                               // çarşambalar
const da = s => s + (ince(s) ? ' de' : ' da');                                // perşembe de
// Saatin okunuşuna göre: 18:00'de, 19:00'da, 21:15'te, 18:30'da
const BIR = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'], ON = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli'];
const oku = n => n === 0 ? 'sıfır' : BIR[n % 10] || ON[n / 10 | 0];
const saatSoz = t => { const [h, m] = t.split(':').map(Number); return oku(m || h); };
const saatte = t => { const o = saatSoz(t); return t + "'" + ('fstkçşhp'.includes(o.at(-1)) ? 't' : 'd') + (ince(o) ? 'e' : 'a'); };
const saatki = t => saatte(t) + 'ki';
const say = n => ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi'][n] ?? String(n);
const SI = ['', 'biri', 'ikisi', 'üçü', 'dördü', 'beşi', 'altısı', 'yedisi', 'sekizi', 'dokuzu', 'onu'], si = n => SI[n] + 'n' + ({ e: 'i', i: 'i', a: 'ı', ı: 'ı', o: 'u', u: 'u', ö: 'ü', ü: 'ü' })[son(SI[n])], sinde = n => SI[n] + 'n' + (ince(SI[n]) ? 'de' : 'da'); // dördünü, dördünde
// Bakılıp olağan çıkan değerler: ["nabız", "uyku"] → "nabzında ve uykunda", "nabzına ve uykuna"
const BAK = { nabiz: ['nabzında', 'nabzına'], uyku: ['uykunda', 'uykuna'], yuk: ['yükünde', 'yüküne'], kosu: ['son koşunda', 'son koşuna'], hrv: ['HRV değerinde', 'HRV değerine'] };
const bakilan = a => ({ bakilande: liste(a.map(x => BAK[x][0])), bakilane: liste(a.map(x => BAK[x][1])) });
const liste = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ve ' + a.at(-1);
const km = k => String(Math.round(k * 10) / 10).replace('.', ',');
// Koşu adları: yalın, "koşun", "koşunu", "koşuna", "koşunun"
const TUR = { easy: 'kolay koşu', long: 'uzun koşu', thr: 'sert koşu', int: 'sert koşu', spd: 'sert koşu', rec: 'kolay koşu' };
const AD = kind => { const a = TUR[kind] || 'koşu'; return { ad: a, adin: a + 'n', adini: a + 'nu', adine: a + 'na', adinin: a + 'nun', adinle: a + 'nla' }; };
function doldur({ gun, yeni, yarin, tur = 'easy', oteki = 'long', otekiYeni, saat, kmDeg, ...ek }) {
  const g = {}, G = gun == null ? null : GUN[gun], Y = yarin ? 'yarın' : yeni == null ? null : GUN[yeni], a = AD(tur); let o = AD(oteki); if (o.ad === a.ad) o = { ad: 'öteki koşu', adin: 'öteki koşun', adini: 'öteki koşunu', adine: 'öteki koşuna', adinin: 'öteki koşunun', adinle: 'öteki koşunla' }; // iki koşunun adı aynıysa karışmasın
 
  if (G) Object.assign(g, { gun: G, gunler: ler(G), gunleri: ler(G) + (ince(G) ? 'i' : 'ı'), gunMi: G + (ince(G) ? ' mi' : ' mı') });
  if (Y) Object.assign(g, { yeni: Y, yeniye: yarin ? 'yarına' : e(Y), yeniDa: da(Y), yeniGun: yarin ? Y : Y + ' günü', yeniler: yarin ? ler(GUN[yeni]) : ler(Y) });
  if (yeni != null) g.yeniyi = (yarin ? GUN[yeni] : Y) + ' gününü', g.yenileri = ler(GUN[yeni]) + (ince(GUN[yeni]) ? 'i' : 'ı');
  Object.assign(g, { ad: a.ad, adin: a.adin, adini: a.adini, adine: a.adine, adinin: a.adinin, otekin: o.adin, otekini: o.adini, otekine: o.adine, otekinin: o.adinin, otekinle: o.adinle });
  if (otekiYeni != null) { const O = GUN[otekiYeni]; Object.assign(g, { otekiYeniye: e(O), otekiYenileri: ler(O) + (ince(O) ? 'i' : 'ı') }); }
  if (saat) Object.assign(g, { saat: saatki(saat), saatte: saatte(saat), saatteydi: saatte(saat) + (ince(saatSoz(saat)) ? 'ydi' : 'ydı'), saatDuz: saat });
  if (kmDeg) Object.assign(g, { km: km(kmDeg), kosu: km(kmDeg) + ' km ' + a.ad, kosun: km(kmDeg) + ' km ' + a.adin, kosuna: km(kmDeg) + ' km ' + a.adine });
  Object.assign(g, ek);
  if (ek.nSay) g.nSi = si(ek.nSay); if (ek.kSay) g.kSi = sinde(ek.kSay); Object.assign(g, bakilan(ek.bak || ['nabiz', 'uyku', 'yuk']));
  return s => s.replace(/\{([A-Za-z0-9ığüşöç]+)\}/g, (t, k) => { const kk = k.charAt(0).toLowerCase() + k.slice(1), v = g[kk]; if (v == null) throw Error('yok: ' + t + ' | ' + s); return k === kk ? String(v) : buyuk(String(v)); });
}
const api = { bakilan, si, sinde, GUN, doldur, saatte, saatki, say, liste, km, AD, buyuk, e, ler, da };
if (typeof module !== 'undefined') module.exports = api; else root.EKIP.eirEk = api;
})(this);

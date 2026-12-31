// Günlük beslenme kartı: o günün planına göre yemeğin hangi yana ağırlaşacağı, sözü ve çizilecek dört yiyecek. Saf; girdiyi coach.js besinGun kurar.
// Dayanak: sert koşunun yakıtı karbonhidrat, 90 dakikadan kısa işte olağan öğün yeter (PMC6628334); koşudan 24 saat sonra protein ihtiyacı yüksek ölçüldü (sekiz antrenmanlı erkek, PubMed 30779631; PMC12152099).
// Gece: yatmadan bir saatten az önce yiyenlerde gece uyanma daha sıktı (124 bin kişilik anket; sebep göstermez, öğünün büyüklüğü bilinmiyor, PMC9092657), 21 sporcuda yatmadan 30 dakika önceki 40 g protein uykuyu bozmadı (PMC12427086). Bu yüzden gece yemek yasaklanmaz, küçük tutulur.
// Zone 2 gününde karbonhidrat azaltmanın performansa katkısı dokuz çalışmada çıkmadı (PMC8127206), bu yüzden kolay gün "dengeli" der. Hastalıkta ve hızlı kilo kaybında yön verilmemesi bizim temkinli seçimimiz.
(function (root) {
  const E = root.EKIP, SOZ = E ? E.besinSoz : require('./besin-soz.js'), { hafizaGun } = E ? E.ayar : require('./ayar.js');
  const KIM = 'beden', IS = 'Beslenme'; // kartı konuşan antrenör; yalnız burada değişir
  const SABAH = 10; // koşu bu saatten önce başlıyorsa öncesindeki öğün bir gün öncedendir (bizim seçimimiz)
  const GECE = 22; // bu saatten gün dönene (04:00) kadar öğün önerilmez; koşu bu saatten sonra bittiyse ertesi gün yerine konur. Uygulama yatış saatini bilmez, sınır bizim seçimimiz. Gece çalışıp gündüz uyuyana uymaz
  const BASLIK = { karb: 'Bugün karbonhidrat ağırlıklı', protein: 'Bugün protein ağırlıklı', ikisi: 'Bugün protein ve karbonhidrat', yeter: 'Bugün yeterince ye', dengeli: 'Bugün dengeli beslen', gece: 'Bu saatte hafif bir şey yeter', acGece: 'Aç yatma, hafif bir şey ye', uyku: 'Şimdi uyku zamanı' };
  // yiyecek: [ekran okuyucudaki adı, en ve boy (kart eninin binde kaçı), sözde nasıl geçtiği]. Sıra çizim sırasıdır
  const YEMEK = { corba: ['mercimek çorbası', 231, 174, /çorba|mercimek/i], pilav: ['pilav', 246, 147, /pilav/i], but: ['tavuk butu', 226, 137, /tavuk/i], biftek: ['biftek', 209, 157, /(^|[ ,])et(e|i|le)?(?=[ ,.]|$)/i], ekmek: ['ekmek', 231, 170, /ekme/i], salata: ['salata', 222, 182, /salata(?!lık)|sebze|domates|marul/i],
    yumurta: ['yumurta', 181, 177, /yumurta/i], balik: ['ızgara balık', 285, 151, /balı/i], muz: ['muz', 195, 190, /\bmuz/i], nohut: ['bir kâse nohut', 239, 188, /nohu/i], makarna: ['makarna', 248, 147, /makarna/i], elma: ['elma', 132, 159, /elma/i] };
  const KARB = ['pilav', 'ekmek', 'muz', 'makarna'], PRO = ['but', 'biftek', 'yumurta', 'balik'], BITKI = ['nohut', 'corba'], MEYVE = ['elma', 'muz'];
  // Her çizim dört yuvadan kurulur; sözde geçen yiyecek yuvasını önce doldurur, boş yuva güne göre döner. Protein çizilen her kartta nohut ya da mercimek de vardır
  const CORBA = ['corba'], YUVA = { karb: [KARB, KARB, KARB, [...KARB, 'elma']], protein: [BITKI, PRO, PRO, PRO], ikisi: [BITKI, PRO, KARB, KARB], yeter: [CORBA, ['ekmek', 'pilav', 'makarna'], MEYVE, ['yumurta', 'nohut', 'salata']], dengeli: [['balik', 'nohut', 'yumurta', 'but'], ['corba', 'ekmek', 'pilav', 'makarna'], ['salata'], MEYVE] };
  const HAFIF = ['ekmek', 'muz', 'elma']; // gece en çok bir iki küçük şey çizilir
  // g: {gece: saat GECE'yi geçti, bittiGec: bugünkü koşu GECE'den sonra bitti, dunGec: dünkü sert ya da uzun koşu GECE'den sonra bitti, beden: 'hasta'|'kilo'|'az'|null, bitti: 'sert'|'uzun'|'kolay'|'baska'|null, bugun: 'sert'|'uzun'|'kolay'|null, saat, yarin: 'sert'|'uzun'|null, yarinSaat, dun: 'sert'|'uzun'|null}; ilk tutan geçerli
  function gunTuru(g) {
    const v = (tur, ...havuz) => ({ tur, havuz }), zor = x => x === 'sert' || x === 'uzun';
    if (g.gece) return g.beden ? v('gece', 'gece.beden') : g.bittiGec ? v('gece', 'gece.kosu', 'gece.bos', 'gece') : g.bugun ? v('gece', 'gece') : v('gece', 'gece.bos', 'gece');
    if (g.beden) return v('yeter', 'yeter.' + g.beden, 'yeter');
    if (zor(g.bitti)) return v('ikisi', 'bitti.' + g.bitti);
    if (!g.bitti && zor(g.bugun)) return g.saat != null && g.saat < SABAH ? v('ikisi', 'sabah') : v('karb', 'karb.' + g.bugun);
    if (zor(g.yarin) && g.yarinSaat != null && g.yarinSaat < SABAH) return v('karb', 'yarin.' + g.yarin);
    if (zor(g.dun) && g.dunGec) return v('ikisi', 'dungece');
    if (zor(g.dun)) return v('protein', 'protein.' + g.dun);
    return v('dengeli', ...(g.bitti === 'baska' ? [] : g.bitti || g.bugun ? ['dengeli.kolay'] : g.bos ? ['dengeli.bos'] : []), 'dengeli');
  }
  const doldur = (s, g) => { const kos = g.yaris ? 'yarışın' : (g.bugun || g.yarin) === 'uzun' ? 'uzun koşun' : 'sert koşun'; return s.replace('{ne}', kos).replace('{kos}', kos); };
  const acilis = s => s.split(' ')[0];
  // hafizaGun gündür söylenmemiş söz; hepsi söylendiyse en eskisi. Gün içinde durum değişmedikçe söz değişmez. gecmis: [{k: gün, a: anahtar}]
  function soz(havuz, gun, gecmis) {
    const L = havuz.flatMap((h, o) => SOZ[h].map((s, i) => ({ s, o, key: h + '.' + i }))), bu = gecmis.filter(q => q.k === gun).map(q => q.a), ayni = L.find(x => bu.includes(x.key)); if (ayni) return ayni;
    const son = key => Math.max(-1, ...gecmis.filter(q => q.a === key && q.k < gun && q.k >= gun - hafizaGun).map(q => q.k)), n = L.length, off = (gun * 7) % n;
    const bul = a => { const i = a.lastIndexOf('.'); return (SOZ[a.slice(0, i)] || [])[+a.slice(i + 1)]; }, dun = gecmis.filter(q => q.k >= gun - 1).map(q => bul(q.a)).filter(Boolean).map(acilis);
    const S = L.map((x, i) => ({ ...x, son: son(x.key), i: (i - off + n) % n })).sort((a, b) => a.son - b.son || a.o - b.o || a.i - b.i); // önce o güne özel sözler, sonra ortak olanlar
    return S.find(x => x.son === S[0].son && !dun.includes(acilis(x.s))) || S[0];
  }
  function ciz(tur, metin, gun) {
    const an = Object.keys(YEMEK).filter(k => YEMEK[k][3].test(metin)); if (tur === 'gece') { const L = an.length ? an : [0, 1].map(i => HAFIF[(gun + i) % 3]); return Object.keys(YEMEK).filter(k => L.includes(k)); }
    const Y = YUVA[tur].map(y => ({ y, k: null })), al = new Set(), bosYuva = () => Y.filter(x => !x.k).sort((a, b) => [BITKI, CORBA].includes(a.y) - [BITKI, CORBA].includes(b.y))[0]; // bitkisel yuva en son verilir
    for (const k of an) { const b = Y.find(x => !x.k && x.y.includes(k)) || bosYuva(); if (b) { b.k = k; al.add(k); } }
    if (/meyve/i.test(metin) && !MEYVE.some(k => al.has(k))) { const b = Y.find(x => !x.k && x.y === MEYVE) || bosYuva(); if (b) { b.k = MEYVE[gun % 2]; al.add(b.k); } }
    Y.forEach((x, i) => { if (x.k) return; const c = x.y.filter(k => !al.has(k)), d = c.length ? c : Object.keys(YEMEK).filter(k => !al.has(k)); x.k = d[(gun + i) % d.length]; al.add(x.k); });
    return Object.keys(YEMEK).filter(k => al.has(k));
  }
  // çizimin yerleşimi: [yiyecek, en %, en/boy]; dördü sığmazsa hep birlikte küçülür ki araları açık kalsın
  const dizi = L => { const s = Math.min(1, 910 / L.reduce((t, k) => t + YEMEK[k][1], 0)); return L.map(k => [k, Math.round(YEMEK[k][1] * s) / 10, YEMEK[k][1] + '/' + YEMEK[k][2]]); };
  const oku = L => { const a = L.map(k => YEMEK[k][0]); return a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' ve ' + a.at(-1); }; // ekran okuyucu
  function besin(g, gun, gecmis = []) {
    const { tur, havuz } = gunTuru(g), x = soz(havuz, gun, gecmis), metin = doldur(x.s, g);
    return { tur, baslik: BASLIK[{ 'gece.beden': 'acGece', 'gece.kosu': 'uyku' }[havuz[0]] || tur], metin, key: x.key, yemek: ciz(tur, metin, gun), acik: tur !== 'dengeli' && !['gece', 'gece.bos'].includes(havuz[0]) };
  }
  // kaydı saklanan listeye işler: aynı söz bir kez, hafizaGun günden eskisi silinir
  const isle = (L, gun, key) => [...L.filter(q => q.k >= gun - hafizaGun && !(q.k === gun && q.a === key)), { k: gun, a: key }];
  const api = { KIM, IS, SABAH, GECE, BASLIK, YEMEK, YUVA, SOZ, gunTuru, besin, ciz, dizi, oku, isle };
  if (typeof module !== 'undefined') module.exports = api; else E.besin = api;
})(this);

// Hangi saat, hangi yoldan (SAAT.L), ve Health Connect kaydından koşu ve gün (SAAT.kosu, SAAT.gunler). Saf hesap ve metin, ekranı kurulum.js çizer.
// yol sırası öneri sırasıdır. 'icu': Intervals.icu hesabı, 'hc': telefonun Health Connect'i, 'dosya': dışa aktarılmış dosya.
// gel: [koşu, nabız, harita, uyku, dinlenik nabız, HRV]; 1 gelir, 0 gelmez, 2 bilinmiyor. Kaynak: markaların ve Intervals.icu'nun kendi açıklamaları (1 Ocak 2027'de okundu).
// dene: gerçek saatle denendi mi. Yeni bir marka denenince burası ve README'deki tablo değişir (test/kurulum.js ikisini karşılaştırır).
(function (root) {
  'use strict';
  const L = [
    { k: 'huawei', ad: 'Huawei', uyg: 'Huawei Health', yol: ['icu', 'dosya'], dene: 1, gel: [1, 1, 1, 1, 1, 0], not: 'Geçmişinin en çok son bir yılı gelir. Gece HRV\'ni Huawei paylaşmıyor, istersen sabahları kendin yazarsın.' },
    { k: 'garmin', ad: 'Garmin', uyg: 'Garmin Connect', yol: ['icu', 'hc', 'dosya'], dene: 0, gel: [1, 1, 1, 1, 1, 1], hc: [1, 1, 0, 1, 2, 2], not: 'Garmin\'in yeni kuralları yüzünden Intervals.icu, Garmin koşularını başka uygulamalara vermeyi bırakabilir. Koşuların gelmezse Health Connect\'e ya da dosyaya geçersin, telefondaki koşuların silinmez.', dos: 'Garmin Connect\'in internet sitesinde koşunu aç, dişli simgesine bas ve özgün dosyayı dışa aktar. Bütün geçmişini istersen Garmin hesabının veri yönetimi sayfasından arşivini isteyebilirsin.' },
    { k: 'samsung', ad: 'Samsung', uyg: 'Samsung Health', yol: ['hc', 'dosya'], dene: 0, gel: [1, 1, 0, 1, 0, 0], not: 'Samsung, koşunun haritasını Health Connect\'e göndermiyor. Haritası da gelsin istersen koşularını dosyadan ekleyebilirsin.', dos: 'Samsung Health\'in ayarlarında "Kişisel verileri indir"e bas. Dosyalarım uygulamasında İndirilenler › Samsung Health içindeki klasörü sıkıştır, çıkan ZIP dosyasını burada seç. Haritaların ve eski koşuların böyle gelir.' },
    { k: 'fitbit', ad: 'Fitbit, Pixel Watch', uyg: 'Google Health', yol: ['hc', 'dosya'], dene: 0, gel: [1, 1, 1, 1, 1, 1] },
    { k: 'amazfit', ad: 'Amazfit', uyg: 'Zepp', yol: ['icu', 'dosya'], dene: 0, gel: [1, 1, 1, 1, 1, 1], not: 'HRV\'nin gelmesi için Intervals.icu\'daki Amazfit kutusunda HRV\'yi ayrıca işaretle.' },
    { k: 'polar', ad: 'Polar', uyg: 'Polar Flow', yol: ['icu', 'dosya'], dene: 0, gel: [1, 1, 1, 1, 2, 0] },
    { k: 'suunto', ad: 'Suunto', uyg: 'Suunto', yol: ['icu', 'dosya'], dene: 0, gel: [1, 1, 1, 1, 1, 2], not: 'Uykunun gelmesi için Intervals.icu\'daki Suunto kutusunda uykuyu ayrıca seç.' },
    { k: 'coros', ad: 'COROS', uyg: 'COROS', yol: ['icu', 'dosya'], dene: 0, gel: [1, 1, 1, 1, 1, 2] },
    { k: 'xiaomi', ad: 'Xiaomi, Redmi', uyg: 'Mi Fitness', yol: ['hc', 'dosya'], dene: 0, gel: [2, 2, 2, 2, 2, 2], not: 'Mi Fitness\'ın koşularını paylaşıp paylaşmadığını doğrulayamadık. Health Connect\'i dene, koşu gelmezse dosyadan ekle.' },
    { k: 'wahoo', ad: 'Wahoo', uyg: 'Wahoo', yol: ['icu', 'dosya'], dene: 0, gel: [1, 1, 1, 0, 0, 0] },
    { k: 'strava', ad: 'Koşularım Strava\'da', uyg: 'Strava', yol: ['dosya', 'strava'], dene: 1, genis: 1, gel: [1, 1, 1, 0, 0, 0], dos: 'Strava\'nın internet sitesinde Ayarlar › Hesabım sayfasını aç ve hesabının arşivini iste. Birkaç saat içinde e-postana bir ZIP gelir. Açmadan burada seç, bütün koşuların birden eklenir.', not: 'Bu arşiv yalnız o güne kadarki koşularını getirir. Yeni koşularının ve uykunun kendiliğinden gelmesi için sonra saatinin markasını da bağla.' },
    { k: 'baska', ad: 'Başka bir saat ya da yalnız telefon', uyg: '', yol: ['dosya', 'icu', 'hc'], dene: 0, genis: 1, gel: [2, 2, 2, 2, 2, 2], not: 'Saatinin ya da koşu uygulamanın ayarlarında Intervals.icu, Health Connect ya da FIT, TCX, GPX olarak dışa aktarma seçeneği varsa K.A.U ile çalışır. Apple Watch yalnız iPhone ile çalıştığı için bağlanamaz.' },
  ];
  const AD = ['Koşu', 'Nabız', 'Harita', 'Uyku', 'Dinlenik nabız', 'HRV'], bul = k => L.find(x => x.k === k);
  // Intervals.icu'daki koşunun 'source' alanından marka: ayarlardaki sözler ona göre yazılır
  const kaynaktan = s => ({ HUAWEI: 'huawei', GARMIN_CONNECT: 'garmin', ZEPP: 'amazfit', AMAZFIT: 'amazfit', POLAR: 'polar', SUUNTO: 'suunto', COROS: 'coros', WAHOO: 'wahoo' })[s] || null;

  /* ---- Health Connect (SaglikPlugin) ---- */
  // Örnekleri saniyelik sıraya dizer: iki ölçüm arası en çok `ara` saniyeyse doğru üzerinden doldurulur, daha uzunu boş kalır
  function diz(n, P, ara) { const o = new Array(n).fill(null); let a = null; for (const [t, v] of P) { const i = Math.round(t); if (i < 0 || i >= n || !Number.isFinite(v)) continue; o[i] = v; if (a && i - a[0] <= ara) for (let q = a[0] + 1; q < i; q++) o[q] = a[1] + (v - a[1]) * (q - a[0]) / (i - a[0]); a = [i, v]; } return o; }
  const SAYI = x => typeof x === 'number' && Number.isFinite(x);
  // s: {id, bas, bit (ms), tur (33 koşu, 34 koşu bandı), ad}, a: {hr: [[ms, atım]], hiz: [[ms, m/sn]], kad: [[ms, adım/dk]], mes: [[ms, ms, m]], rota: [[ms, enlem, boylam, yükselti]]}. Dönen: DOSYA'nın koşu biçimi ya da null
  function kosu(s, a) {
    const n = Math.round((s.bit - s.bas) / 1000) + 1; if (!(n >= 60 && n <= 12 * 3600)) return null; const sn = L => (L || []).filter(x => x.every(SAYI)).map(([t, ...v]) => [(t - s.bas) / 1000, ...v]).sort((x, y) => x[0] - y[0]);
    let mes = (a.mes || []).filter(x => x.every(SAYI) && x[1] > x[0] && x[2] >= 0).map(([x, y, m]) => [(x - s.bas) / 1000, (y - s.bas) / 1000, m]).sort((x, y) => x[0] - y[0]).filter((x, i, L) => !i || x.join() !== L[i - 1].join());
    const but = mes.find(x => x[1] - x[0] > 0.9 * n), par = mes.filter(x => x[1] - x[0] <= 0.9 * n); if (but) mes = par.length > n / 120 && Math.abs(par.reduce((t, x) => t + x[2], 0) / but[2] - 1) < 0.05 ? par : [but]; // hem toplamı hem parçaları yazan uygulamada mesafe iki kez sayılmaz
    const top = mes.reduce((t, x) => t + x[2], 0), hiz = sn(a.hiz), rota = sn(a.rota && a.rota.map(p => [p[0], p[1], p[2]])), yuk = sn((a.rota || []).filter(p => SAYI(p[3])).map(p => [p[0], p[3]]));
    const V = hiz.length > n / 60 ? diz(n, hiz, 90).map(v => v ?? 0) : null, T = Array.from({ length: n }, (_, i) => i); let D = null;
    if (mes.length > n / 120) { const P = [[0, 0]]; let t = 0; for (const [x, y, m] of mes) { if (x > P[P.length - 1][0]) P.push([x, t]); P.push([Math.max(y, P[P.length - 1][0]), t += m]); } D = diz(n, P, Infinity); let y = 0; D = D.map(d => y = Math.max(y, d ?? y)); } // parça parça mesafe
    else if (V) { let m = 0; D = V.map(v => m += v); if (top > 0 && m > 0) D = D.map(d => d * top / m); } // tek toplam ve saniyelik hız
    else if (rota.length < n / 60 && top > 0) D = T.map(t => t * top / (n - 1)); // yalnız toplam: tempo koşu boyunca aynı sayılır
    const akis = [{ type: 'time', data: T }], ekle = (type, data, data2) => { if (data.some(x => x != null)) akis.push({ type, data, data2 }); }, la = diz(n, rota.map(p => [p[0], p[1]]), 30), lo = diz(n, rota.map(p => [p[0], p[2]]), 30);
    if (!D) { if (rota.length < 20) return null; let m = 0, o = null; D = la.map((x, i) => { if (x == null) return null; if (o) m += root.DOSYA.uzak(o[0], o[1], x, lo[i]); o = [x, lo[i]]; return m; }); }
    ekle('distance', D); if (V) ekle('velocity_smooth', V); ekle('heartrate', diz(n, sn(a.hr).filter(x => x[1] > 30 && x[1] < 240), 120)); ekle('cadence', diz(n, sn(a.kad), 60)); ekle('latlng', la, lo); if (yuk.length > 20) ekle('altitude', diz(n, yuk, 60));
    return { t: s.bas, ad: s.ad || '', sport: 'Run', mesafe: top > 0 ? top : null, sure: null, akis };
  }
  // ham: {uyku: [{bas, bit, evre: [[ms, ms, tip]]}], rhr: [[ms, atım]], hrv: [[ms, ms]]} → uygulamanın günleri. Dolu alan değişmez; Health Connect'ten gelmiş gün (sc: 1) gün içinde tazelenir
  const UYANIK = new Set([1, 3, 7]); // uyanık, yatak dışında, yatakta uyanık
  function gunler(days, ham) {
    const gun = t => new Date(t).toLocaleDateString('sv-SE'), G = {}, al = d => G[d] ||= {}, U = {};
    for (const u of ham.uyku || []) { if (!(u.bit > u.bas)) continue; const d = gun(u.bit), E = (u.evre || []).filter(e => !UYANIK.has(e[2]) && e[1] > e[0]); (U[d] ||= []).push(...(E.length ? E.map(e => [e[0], e[1]]) : [[u.bas, u.bit]])); }
    for (const d in U) { let son = 0, s = 0; for (const [a, b] of U[d].sort((x, y) => x[0] - y[0])) { if (b > son) { s += b - Math.max(a, son); son = b; } } const h = s / 36e5; if (h >= 1 && h <= 16) al(d).sl = h; } // iki uygulama aynı geceyi yazdıysa bir kez sayılır
    for (const [t, v] of ham.rhr || []) if (v > 25 && v < 130) { const g = al(gun(t)); if (!(g.rt > t)) { g.rt = t; g.rhr = v; } }
    for (const [t, v] of ham.hrv || []) if (v > 4 && v < 300 && new Date(t).getHours() < 12) (al(gun(t)).h ||= []).push(v);
    const m = new Map((days || []).map(x => [x.d, x])); let n = 0;
    for (const d in G) { const g = G[d], y = {}, e = m.get(d) || { d }; if (g.sl) y.sl = g.sl; if (g.rhr) y.rhr = Math.round(g.rhr); if (g.h) y.hrv = Math.round(g.h.reduce((a, x) => a + x, 0) / g.h.length);
      const o = { ...e }; let f = 0; for (const k in y) if ((e[k] == null || e.sc && !(k === 'hrv' && e.hm)) && e[k] !== y[k]) { o[k] = y[k]; f = 1; } if (f) { if (Object.keys(e).length === 1) o.sc = 1; m.set(d, o); n++; } }
    return { days: [...m.values()].sort((a, b) => a.d < b.d ? -1 : 1), n };
  }
  root.SAAT = { L, AD, bul, kaynaktan, kosu, gunler };
  if (typeof module !== 'undefined') module.exports = root.SAAT;
})(typeof window !== 'undefined' ? window : globalThis);

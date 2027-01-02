// Alt antrenörlerin ortak araçları. Saf.
(function (root) {
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), r1 = x => Math.round(x * 10) / 10;
  const sayi = x => String(r1(x)).replace('.', ',');
  // konuşurken çeyrek saate yuvarlanır: 5 saat, 5 saat 15 dakika, 5 buçuk saat
  const saat = h => { const c = Math.round(h * 4), s = Math.floor(c / 4), q = c % 4; return !s ? c * 15 + ' dakika' : q === 2 ? s + ' buçuk saat' : s + ' saat' + (q ? ' ' + q * 15 + ' dakika' : ''); };
  // rapor: sinyal soz.js'teki söz başlığıdır; yon −1 uyarı, 0 sakin, 1 iyi haber; d sözün yer tutucuları; bag verilirse söz bağlamı odur; olc: 1 birim artışı düzelme sayılan ölçüm
  const rapor = (kim, o) => { const r = { kim, sinyal: 'yok', yon: 0, onem: 0, guven: 1, kapsam: 'gun', kok: kim, yumusar: false, fren: null, kisa: '', bag: null, olc: null, d: {}, ...o }; r.onem = r1(r.onem); return r; };
  // Söz ya da karar hesabı hata verirse uygulama durmaz: güvenli söz gösterilir, hata burada birikir. kaydet: app.js telefona yazar (kl.cm.hata), testler listeyi boş ister
  const hatalar = [], guvenli = { hoca: 'Bugünün planı bu kartta yazıyor. Kendini iyi hissetmiyorsan dinlen.', alt: 'Bugün söyleyecek yeni bir şeyim yok.' };
  function hata(yer, e) { const m = String(e && e.message || e); if (hatalar.some(h => h.yer === yer && h.m === m)) return; hatalar.push({ t: Date.now(), yer, m }); if (hatalar.length > 50) hatalar.shift(); console.error('ekip', yer, e); if (api.kaydet) api.kaydet({ t: Date.now(), yer, m }); }
  // Aynı ekranda iki cümle aynı şeyi mi söylüyor: kısa olanın sözcüklerinin çoğu ötekinde de varsa evet (Kerem, 2 Ocak 2027: benzer cümle iki kez görünmesin). Kök yerine sözcüğün ilk beş harfi yeter
  const DUR = new Set('bir bu da de ve ile için ama çok daha o ne her en gibi sen ben ki ise kadar olur oldu var yok değil bunu sana senin seni bana beni bugün'.split(' ')), kok = s => new Set(s.toLocaleLowerCase('tr').replace(/['’][a-zçğıöşüâîû]*/g, '').split(/[^a-zçğıöşüâîû]+/).filter(w => w.length > 1 && !DUR.has(w)).map(w => w.slice(0, 5)));
  const cumle = t => String(t || '').split(/(?<=[.?!]) /).filter(Boolean), benzer = (a, b, esik = 0.6) => { const x = kok(a), y = kok(b), o = [...x].filter(w => y.has(w)).length; return o >= 3 && o / Math.min(x.size, y.size) >= esik; };
  const tekrarsiz = (t, L) => { const B = L.flatMap(cumle); return cumle(t).filter(c => !B.some(b => benzer(c, b))).join(' '); }; // t'nin, L'de zaten söylenenlere benzemeyen cümleleri
  const api = { benzer, cumle, tekrarsiz, clamp, r1, sayi, saat, rapor, hata, hatalar, guvenli };
  if (typeof module !== 'undefined') module.exports = api; else (root.EKIP = root.EKIP || {}).ortak = api;
})(this);

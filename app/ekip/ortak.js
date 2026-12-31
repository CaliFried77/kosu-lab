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
  const api = { clamp, r1, sayi, saat, rapor, hata, hatalar, guvenli };
  if (typeof module !== 'undefined') module.exports = api; else (root.EKIP = root.EKIP || {}).ortak = api;
})(this);

// Koşu saatindeki havanın kademesi: 0 yok, 1 haber, 2 dikkat, 3 tehlike (plan 8c'nin tablosu, dayanaklar E20 ile E27).
// slots: data.js wxForecast. Pencerede tahmin yoksa ya da yağış miktarı gelmediyse null döner: bilinmeyen hava için söz söylenmez.
(function (root) {
  const HR = 36e5, SIRA = ['firtina', 'donanyagmur', 'sicak', 'soguk', 'ruzgar', 'kirli', 'buz', 'yagmur', 'kar', 'sis'];
  function tur(s) { // tek saatin türleri
    const c = s.code, f = Number.isFinite(s.feel) ? s.feel : s.temp, o = {}, koy = (t, k) => { if (k > (o[t] || 0)) o[t] = k; };
    if (c >= 95) koy('firtina', 3); if ([56, 57, 66, 67].includes(c)) koy('donanyagmur', 3);
    if (s.mm > 7.6 || [65, 82].includes(c)) koy('yagmur', 2); else if (s.rain >= 60 && (s.mm > 2.5 || [63, 81].includes(c))) koy('yagmur', 1);
    if ([73, 75, 86].includes(c)) koy('kar', 2); else if ([71, 77, 85].includes(c)) koy('kar', 1);
    if (s.temp <= 0 && s.p12 > 0) koy('buz', 2);
    if (s.temp <= -20 || f <= -27) koy('soguk', 3); else if (f <= -10) koy('soguk', 1);
    if (f >= 35) koy('sicak', 3); else if (f >= 28) koy('sicak', 2);
    if (s.kmh >= 62) koy('ruzgar', 3); else if (s.gust >= 50) koy('ruzgar', 2);
    if (s.aqi > 100) koy('kirli', 3); else if (s.aqi > 80) koy('kirli', 2); else if (s.aqi > 60) koy('kirli', 1);
    if ([45, 48].includes(c) && s.gunduz === 0) koy('sis', 1);
    return o;
  }
  // t0 başlangıç, t1 beklenen bitiş. Dönen: {k en yüksek kademe, tur en önemli tür, hepsi, feel, karanlik}
  function kademe(slots, t0, t1) {
    const adim = s => s.coarse ? 1.5 * HR : HR / 2, L = (slots || []).filter(s => s.t + adim(s) > t0 && s.t - adim(s) < t1); if (!L.length || L.some(s => !Number.isFinite(s.mm))) return null;
    const o = {}, kat = (s, f = () => true) => { const x = tur(s); for (const t in x) if (f(t)) o[t] = Math.max(o[t] || 0, x[t]); }; for (const s of L) kat(s);
    for (const s of slots) if (s.t >= t0 - HR - 6e4 && s.t <= t1 + HR + 6e4) kat(s, t => t === 'firtina'); // gök gürültüsünde bir saat önce ve sonra da
    const T = SIRA.filter(t => o[t]).sort((a, b) => o[b] - o[a] || SIRA.indexOf(a) - SIRA.indexOf(b)), F = L.map(s => Number.isFinite(s.feel) ? s.feel : s.temp);
    return { k: T.length ? o[T[0]] : 0, tur: T[0] || null, hepsi: o, enSicak: Math.max(...F), enSoguk: Math.min(...F), hamle: Math.max(0, ...L.map(s => s.gust || 0)), karanlik: L.some(s => s.gunduz === 0) };
  }
  const api = { kademe, tur };
  if (typeof module !== 'undefined') module.exports = api; else root.EKIP.havaKademe = api;
})(this);

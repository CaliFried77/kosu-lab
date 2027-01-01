// Antrenman piramidi: koşuların her saniyesi dört kattan birine yazılır, eski koşuların payı zamanla azalır. Saf fonksiyonlar.
// Kişi P: {lthr, hrmax, vEsik (m/sn, VDOT'un %88'i), vMax (%100'ü), vKolay (eşik nabzının %90'ına denk gelen hız)}. Hızlar bilinmiyorsa yalnız nabza bakılır, o zaman en üst kat yazılmaz.
(function (root) {
  const DAY = 864e5, KAT = ['Aerobik taban', 'Tempo ve eşik', 'Aerobik tavan', 'Anaerobik tavan'];
  const PAY = [0.76, 0.15, 0.07, 0.02];        // dengeli piramidin süre payları: 76/15/9 (Filipas 2022, Qin 2025, Haugen 2022); 9'un 7 + 2 bölünmesi kendi seçimimiz
  const DAR = [0.68, 0.05, 0.03, 0.005], GENIS = [0.95, 0.25, 0.20, 0.06]; // bu payın altı az, üstü çok. Taban ve tempo sınırı çalışmalardaki grupların uçları, üst ikisi kendi seçimimiz
  const TAVAN = [150, 60, 30, 10];             // bir koşunun bir kata yazabileceği en çok dakika (kendi seçimimiz)
  const HIZLI = 57, YAVAS = 365, A = 0.7, KOSU = 8, GUN = 28;    // kalan pay = 0,7·e^(−gün/57) + 0,3·e^(−gün/365); Coyle 1984'ün 14, 21, 56 ve 84. gün ölçümlerine uyar
  const kalan = d => A * Math.exp(-d / HIZLI) + (1 - A) * Math.exp(-d / YAVAS);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  // Koşunun saniyelerini katlara dağıtır → [dk, dk, dk, dk]. s: {time, distance, heart_rate?, altitude?, cadence?}
  function katlar(s, P) {
    const t = s.time, h = s.heart_rate, hiz = !!(s.distance && P.vEsik > 0 && P.vMax > 0 && P.vKolay > 0), d = s.distance || t.map(() => 0), mesafe = !!s.distance, al = s.altitude, c = s.cadence, n = t.length, t0 = t[0], N = Math.min(4e4, Math.round(t[n - 1] - t0));
    const D = new Float64Array(N + 1), H = new Float64Array(N + 1), Y = new Float64Array(N + 1), C = new Float64Array(N + 1).fill(-1), bos = new Uint8Array(N + 1);
    for (let i = 1; i < n; i++) { const a = Math.round(t[i - 1] - t0), b = Math.round(t[i] - t0); for (let k = a; k <= Math.min(b, N); k++) { const q = b > a ? (k - a) / (b - a) : 0;
      D[k] = d[i - 1] + (d[i] - d[i - 1]) * q; H[k] = h && h[i - 1] > 40 ? h[i - 1] : 0; Y[k] = al ? al[i - 1] + (al[i] - al[i - 1]) * q : 0; if (c) C[k] = c[i - 1]; if (b - a > 30) bos[k] = 1; } }
    const ort = (X, k, w) => { const a = Math.max(0, k - w), b = Math.min(N, k + w); return (X[b] - X[a]) / Math.max(1, b - a); };
    const YS = new Float64Array(N + 1); { let q = 0; const w = 15, S = [0]; for (let k = 0; k <= N; k++) S.push(S[k] + Y[k]); for (let k = 0; k <= N; k++) { const a = Math.max(0, k - w), b = Math.min(N + 1, k + w + 1); YS[k] = (S[b] - S[a]) / (b - a); } }
    const vCS = P.vEsik / 0.95, v4 = 1.05 * P.vMax, h2 = 0.90 * P.lthr, h3 = Math.max(1.02 * P.lthr, 0.95 * P.hrmax), sV = new Uint8Array(N), sH = new Uint8Array(N), L = new Uint8Array(N);
    for (let k = 0; k < N; k++) {
      const v = ort(D, k, 5), g = clamp(ort(YS, k, 15) / Math.max(0.8, ort(D, k, 15)), -0.15, 0.15), cad = C[k];
      if (bos[k] || mesafe && (v < 0.7 || v > 9)) { sV[k] = 0; continue; }
      const yuru = cad >= 0 ? cad < 140 : mesafe && v < 1.9, e = v * (1 + 3.3 * g);
      sV[k] = yuru ? 9 : !hiz ? H[k] ? 1 : 0 : e >= v4 ? 4 : e >= vCS ? 3 : e >= P.vKolay ? 2 : 1; // 9: yürüyüş
      sH[k] = !H[k] ? 0 : H[k] >= h3 ? 3 : H[k] >= h2 ? 2 : 1;
    }
    for (let k = 0; k < N; k++) { const v = sV[k], q = sH[k];
      if (!v) continue;
      if (v === 9) { L[k] = q && H[k] >= 0.65 * P.lthr ? 1 : 0; continue; }          // tempolu yürüyüş yalnız nabız yeterince yüksekse tabana yazar
      if (v >= 3) { L[k] = v; continue; }                                              // eşiğin üstünde hız konuşur: nabız geriden gelir
      if (!hiz) { L[k] = q; continue; }                                                  // hız bilinmiyor: yalnız nabız
      if (!q) { L[k] = v; continue; }                                                   // nabız yoksa hız
      if (k < 300 && v < q) { L[k] = v; continue; }
      let sert = 0; for (let j = Math.max(0, k - 90); j < k; j += 10) if (sV[j] >= 3 && sV[j] !== 9) { sert = 1; break; }
      L[k] = sert ? v : Math.min(q, v + 1);                                             // tekrar arası ya da hızlanma sonrası 90 sn nabız hâlâ yüksektir, sayılmaz
    }
    const kisa = (kat, en) => { for (let k = 0; k < N;) { if (L[k] !== kat) { k++; continue; } let j = k; while (j < N && L[j] === kat) j++; if (j - k < en) { const y = Math.min(kat - 1, k && L[k - 1] || 1); for (let i = k; i < j; i++) L[i] = y; } k = j; } };
    kisa(4, 12); kisa(3, 20);                                                           // GPS sıçraması kat sayılmaz: kısa parça önceki kata yazılır
    if (h) for (let k = 0; k < N;) { if (L[k] !== 3) { k++; continue; } let j = k; while (j < N && L[j] >= 3) j++; let ok = j - k < 60; for (let i = k; !ok && i < Math.min(N, j + 60); i++) if (H[i] >= h2) ok = true; if (!ok) for (let i = k; i < j; i++) if (L[i] === 3) L[i] = 2; k = j; } // nabız hiç yükselmediyse (iniş, GPS) eşik üstü değildir
    const m = [0, 0, 0, 0]; for (let k = 0; k < N; k++) if (L[k]) m[L[k] - 1]++;
    return m.map(x => Math.round(x / 6) / 10);
  }
  // Akışı henüz okunmamış koşu: 30 sn'lik nabız dizisinden yaklaşık dağıtım (en üst kat nabızdan görülmez)
  function kabaca(hs, P) { const m = [0, 0, 0, 0], h3 = Math.max(1.02 * P.lthr, 0.95 * P.hrmax); for (const x of hs) if (x > 40) m[x >= h3 ? 2 : x >= 0.9 * P.lthr ? 1 : 0] += .5; return m; }
  // kosular: [{t (ms), m: katlar()}], eskiden yeniye → piramidin bugünkü hâli
  function piramit(kosular, now) {
    const R = kosular.filter(r => r.t <= now); if (!R.length) return null;
    const gun = Math.max(28, (now - R[0].t) / DAY), S = [0, 0, 0, 0], pay1 = HIZLI * (1 - Math.exp(-gun / HIZLI)), pay2 = YAVAS * (1 - Math.exp(-gun / YAVAS)); // kayıt kısaysa eksik geçmiş cezalandırılmaz
    for (const r of R) { const d = (now - r.t) / DAY, w = 7 * (A * Math.exp(-d / HIZLI) / pay1 + (1 - A) * Math.exp(-d / YAVAS) / pay2); r.m.forEach((x, k) => S[k] += Math.min(x, TAVAN[k]) * w); }
    const T = S.reduce((a, b) => a + b, 0); if (!(T > 0)) return null;
    const pay = S.map(x => x / T), q = pay.map((x, k) => x / PAY[k]);
    const et = pay.map((x, k) => x < DAR[k] ? -1 : x > GENIS[k] ? 1 : 0);
    return { dk: S, T, pay, q, en: q.map(x => clamp(Math.sqrt(x), 0.35, 1.7)), boy: clamp(Math.sqrt(T / 300), 0.55, 1.15), et, n: R.length, gun: Math.floor((now - R[0].t) / DAY), hazir: R.length >= KOSU && (now - R[0].t) / DAY >= GUN };
  }
  // koşunun puanı: taban dakikası 1, üst katlarınki dengedeki payı kadar değerli. Ekranda sayı görünmez, küçük üçgenin doluluğudur; 38: dengeli 50 dakikalık koşunun kat başına puanı
  const puan = m => m.map((x, k) => Math.min(x, TAVAN[k]) * PAY[0] / PAY[k]);
  // koşulmayan günlerin götürdüğü pay (0–1); olağan aralık kadar gün eksiltme olarak söylenmez
  const araKayip = (gun, olagan = 7) => gun <= olagan ? 0 : 1 - kalan(gun) / kalan(olagan);
  const dolu = m => puan(m).map(x => Math.min(1, x / 38));
  // Her kat büyürse ve küçük kalırsa ne olur: [büyürse, küçük kalırsa], iyisi ve bedeliyle. Kimseye seslenmez, kartta ve raporda aynı yazı kullanılır.
  // Tempo: ağırlığı burada olan koşucular da 10K'yı %3,6 kısalttı, kolay ağırlıklılar %5 (Muñoz 2014); sinir sisteminin dinlenmesi eşikte ve üstünde aynı kadar gecikir (Seiler 2007).
  // Taban: kılcal damarlar sakin ve uzun koşuyla çoğalır, mitokondri ise yükle (Mølmen 2024). Tepe: kısa sprintler yarı hacimle 5K'yı ve VO2max'ı iyileştirdi (Gunnarsson 2012).
  const ETKI = [
    ['Uzun koşmak kolaylaşır, kaslardaki kılcal damarlar çoğalır ve koşulardan çabuk toparlanılır. Yalnız bu kat büyürse hız bir yerden sonra artmayabilir.', 'Az zaman harcanır ama uzun koşunun sonu ağırlaşır, sert günlerden sonra toparlanma da uzar.'],
    ['Yarışa yakın bir hız daha uzun taşınır, az zamanda çok iş çıkar. Bedeli yorgunluktur: toparlanma interval kadar uzayabilir, kolay günler dinlendirmez olur ve sert günlere yorgun çıkılır.', 'Bacaklar dinç kalır. 10K ile yarı maraton arasındaki yarış temposu ise uzun süre taşınamayabilir.'],
    ['VO2max ve 5K hızı çabuk yükselir. Her sert koşu uzun dinlenme ister; taban dar kalırsa bu hız uzun sürdürülemez.', 'Bu kattan gelen yorgunluk az olur. VO2max\'ı en çok yükselten dakikalar eksik kaldığı için 5K hızı yavaş gelişebilir.'],
    ['Bitiriş hızı artar, kısa sprintler 5K süresini de iyileştirebilir. Bacakları en çok zorlayan kat budur, sık çalışılırsa yorgunluk çabuk birikir.', 'Uzun mesafe koşucusunda bu kat zaten incedir, tek başına sorun sayılmaz. Yalnız son metrelerde hızlanmak zorlaşabilir.'],
  ];
  // Haftada kaç sert dakika kolaya dönse katlar olağan aralığa girer; toplam süre değişmez
  const cevir = G => G.et[0] >= 0 && !G.et.slice(1).some(x => x > 0) ? 0 : Math.round(Math.max(DAR[0] * G.T - G.dk[0], [1, 2, 3].reduce((a, k) => a + Math.max(0, G.dk[k] - GENIS[k] * G.T), 0)) / 5) * 5;
  const api = { ETKI, cevir, KAT, PAY, DAR, GENIS, TAVAN, KOSU, GUN, kalan, katlar, kabaca, piramit, puan, dolu, araKayip };
  if (typeof module !== 'undefined') module.exports = api; else root.PIRAMIT = api;
})(this);

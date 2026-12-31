// Hava haberi: haber ve dikkat kademesini koşudan önce Eir söyler, saati koşucu seçer. Dikkatte Kheiron sert koşuyu zorluğa göre yazar, sıcakta uzun koşuyu kısaltır.
// Seyrek konuşur, bilmediği havayı söylemez, "hava güzel" demez. Tehlike eir-hava.js'tedir; burada yalnız bildirimi hazırlanır.
(function (root) {
  const E = root.EKIP ? root.EKIP.eir : require('./eir.js'), { say: SAY } = root.EKIP ? root.EKIP.eirEk : require('./eir-ek.js'), { AY, SOZ, olay, olaylar, sorular, kosular } = E, HB = AY.haber, SERT = ['thr', 'int', 'spd'], DAY = 864e5; let C = null;
  E.kurunca(c => { C = c; });
  // tür: [haber, dikkat, tehlike] sözü; + iyi: aynı gün daha uygun saat varsa söylenen
  const Q = { yagmur: ['hava.yagmur', 'hava.yagmur.siddetli'], kar: ['hava.kar', 'hava.kar.yogun'], buz: [, 'hava.buz'], soguk: ['hava.soguk'], sicak: [, 'hava.sicak'], ruzgar: [, 'hava.ruzgar'], kirli: ['hava.kirli', 'hava.kirli.cok'], sis: ['hava.sis'] }, IYI = { 'hava.yagmur': 'hava.yagmur.saat', 'hava.sicak': 'hava.sicak.saat' }, HEPSI = Object.values(Q).flat().filter(Boolean).concat(Object.values(IYI));
  const kapali = X => X.S.dur || X.S.ara || (X.S.yol || []).includes(X.d) || (E.not(X, 'zemin') || {}).deger === 'bant';
  // Son 14 günde benzer sıcakta beş koşu: sıcağa alışmış
  const alisik = (X, w) => kosular(X.A).filter(r => X.d - C.lday(r.t) <= 14 && r.wx && r.wx.temperature >= w.enSicak - HB.alisma[1]).length >= HB.alisma[0];
  // Bu hava söylenecek mi; d: haberin verileceği gün
  function izin(X, w, d = X.d) {
    const L = X.E.olay.filter(o => o.ne === 'haber' && o.d < d && d - o.d < HB.donem), n7 = k => L.filter(o => o.k === k && d - o.d < 7).length, ayni = L.filter(o => o.tur === w.tur), son = ayni.length ? d - ayni.at(-1).d : 1e9;
    if (X.S.eirHava === 0 || kapali(X) || n7(w.k) >= HB.hafta[w.k - 1] || son < HB.ayni) return false; if (w.tur === 'soguk' && son < 14 || w.tur === 'sicak' && (alisik(X, w) || ayni.length >= 2 && son < 7)) return false;
    const y = w.tur === 'yagmur' && w.k === 1 && E.yagmurda(X); return !(y && y[0] >= y[1] * 0.8); // yağmurda koşana yağmur haber değildir
  }
  // Koşunun günündeki öteki saatler (07:00 ile 21:30): hepsi f'ye uyuyorsa true
  const gunBoyu = (X, d, km, f) => { let n = 0; for (let h = 7; h <= 21; h++) { if (d === X.d && h < X.h) continue; const w = E.havaBak(X, d, h, km); if (!w) return false; n++; if (!f(w)) return false; } return n > 0; };
  // b {at, km, w}: söylenecek söz ve yer tutucuları
  function sozu(X, b, d = X.d) {
    const { w } = b, q0 = w.k === 3 ? E.TEHLIKE[w.tur] : Q[w.tur][w.k - 1], h = IYI[q0] ? E.iyiSaat(X, b.km, b.at, d) : null;
    return { q: h != null ? IYI[q0] : q0, v: { saat: E.saatYazi(b.at), derece: E.derece(w.tur === 'soguk' ? w.enSoguk : w.enSicak), hamle: Math.round(w.hamle || 0), hd: d, km: b.km, ...(h != null && { iyiSaat: E.saatYazi(h), is: h }) }, w };
  }
  function haberSoru(X) {
    if (kapali(X) || sorular(X, /^hava\./, 1).length) return null; const b = E.havaBugun(X), w = b && b.w; if (!w || w.k < 1 || w.k > 2 || X.h > b.at || !izin(X, w)) return null; const s = sozu(X, b);
    return { q: s.q, tur: 'hava', hep: 1, v: { ...s.v, tur: w.tur, k: w.k } };
  }
  // ---- Karanlık ----
  // Güneş ufkun üstünde mi; yer: "enlem,boylam"
  function gunduz(t, yer) {
    const [en, boy] = String(yer).split(',').map(Number), D = new Date(t), g = (t - Date.UTC(D.getUTCFullYear(), 0, 1)) / DAY, r = Math.PI / 180, B = 2 * Math.PI * (g - 81) / 365, dek = 23.44 * r * Math.sin(2 * Math.PI * (284 + g + 1) / 365), eq = (9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B)) / 60;
    const H = 15 * r * (D.getUTCHours() + D.getUTCMinutes() / 60 + boy / 15 + eq - 12); return Math.sin(en * r) * Math.sin(dek) + Math.cos(en * r) * Math.cos(dek) * Math.cos(H) > -0.0145;
  }
  function karanlikSoru(X) {
    if (X.S.eirHava === 0 || kapali(X) || sorular(X, 'karanlik', HB.mevsim).length || !X.A.wxYer) return null; const b = E.havaBugun(X); if (!b || !b.w || b.w.k || !b.w.karanlik || X.h > b.at) return null;
    const S = kosular(X.A).slice(-20); return S.length >= 5 && S.filter(r => !gunduz(r.t + (r.time || 0) * 1e3, X.A.wxYer)).length < 3 ? { q: 'karanlik', tur: 'hava' } : null;
  }
  // ---- Tahmin düzeldi ----
  function duzeldiSoru(X) {
    const o = olaylar(X, 'tehlike', 1)[0] || X.E.olay.find(o => o.ne === 'neden' && o.n === 'hava' && o.d === X.d); if (!o || kapali(X) || sorular(X, 'hava.duzeldi', 1).length || !E.bugunVar(X.A) || !E.tasindi(X.A, X.d)) return null;
    const at = o.at ?? C.calendar(X.A, C.weekPlan(X.A)).habit.hour[C.dowOf(X.d)], w = E.havaBak(X, X.d, at, 6); return X.h < at - 0.5 && w && !w.k ? { q: 'hava.duzeldi', tur: 'hava', hep: 1 } : null;
  }
  const sehirSoru = X => X.A.wxUzak && !kapali(X) && X.S.eirHava !== 0 && !sorular(X, 'hava.sehir').length ? { q: 'hava.sehir', tur: 'hava', v: { sehir: X.A.wxUzak } } : null;
  // ---- Dikkatte plan ----
  function dikkat(X) {
    if (kapali(X) || olaylar(X, 'dikkat', 1).length || C.goalContext(X.A)?.left === 0) return; const b = E.havaBugun(X), w = b && b.w; if (!w || w.k !== 2) return; const kart = !X.E.kart || X.E.kart.d !== X.d;
    if (SERT.includes(b.k)) { olay(X, 'dikkat', { tur: w.tur }); const s = C.weekPlan(X.A).ses.find(s => !s.done && SERT.includes(s.k)), n = s && s.dose && s.dose.count; if (kart && n > 1) E.kartKoy(X, 'k.hava.nabiz', { n: SAY(n) }); return; }
    if (b.k !== 'long' || w.tur !== 'sicak' || alisik(X, w) || E.iyiSaat(X, b.km, b.at) != null) return;
    olay(X, 'dikkat', { tur: 'sicak', uzun: 1 }); const c = E.havaBugun(X); if (kart && c) E.kartKoy(X, 'k.hava.sicak.uzun', { km: String(c.km).replace('.', ',') });
  }
  E.ekle({
    soru: [[4.6, haberSoru], [4.62, duzeldiSoru], [28, karanlikSoru], [29, sehirSoru]],
    bak: [dikkat],
    gir: {
      ...Object.fromEntries(HEPSI.map(q => [q, (X, K) => { if (K.v.tur) olay(X, 'haber', { tur: K.v.tur, k: K.v.k }); if (q === 'hava.yagmur' && K.si < 2) olay(X, 'yagmurluk'); }])),
      'hava.saat.tamam': (X, K) => { if (K.v.is != null) E.saatYaz(X, K.v.is); }, 'hava.duzeldi.evet': (X, K) => { K.niyet = { ne: 'one' }; },
    },
    // hatırlatma istemeyene "hatırlatmanı kurdum" denmez
    sec: Object.fromEntries(Object.values(IYI).map(q => [q, (X, o, K) => { if (o.h === 'hava.saat.tamam' && (!(X.S.notif ?? 'auto') || E.etki(X.A).hatirlat === 'yok')) { E.saatYaz(X, K.v.is); return 'tesekkur'; } }])),
    soz: {
      'hava.yagmur': (X, v) => v.hd == null ? [2] : gunBoyu(X, v.hd, v.km, w => w.hepsi.yagmur) ? null : gunBoyu(X, v.hd, v.km, w => w.k > 0) ? [0, 2] : [2],
      'hava.sicak': (X, v) => v.hd != null && gunBoyu(X, v.hd, v.km, w => w.hepsi.sicak) ? null : [1, 2],
    },
    etki: [(x, A, d) => {
      const o = (A.prefs.eir && A.prefs.eir.olay || []).find(o => o.ne === 'dikkat' && o.d === d); if (!o) return; if (!o.uzun) { x.zorlukla = 1; return; }
      const h0 = x.hafta; x.hafta = (ses, y, kolay) => { for (const s of ses) if (!s.done && s.k === 'long') { s.km = Math.round(s.km * HB.sicakUzun * 10) / 10; s.text = y.uzun(s.km); } return h0 ? h0(ses, y, kolay) || 0 : 0; };
    }],
  });
  // coach.js pings: i gün sonraki koşunun hava bildirimi; hatırlatmanın yerine, koşudan üç saat önce. Ekranda zaten görüldüyse yok
  function havaBildirim(X, i, x, s, say) {
    const d = X.d + i; if (say.havasiz || kapali(X) || say.hava && i || !i && sorular(X, /^hava\./, 1).length) return null; const w = E.havaBak(X, d, x.at, s.km); if (!w || !w.k || w.k < 3 && !izin(X, w, d)) return null;
    const h = x.at < 4 ? x.at + 24 : x.at, an = Math.max(h - HB.once, i ? 7 : X.h + 0.25); if (an > h - 0.5) return null; const b = sozu(X, { at: x.at, km: s.km, w }, d); say.hava = 1; return { an, q: b.q, ...E.onSoz(X, b.q, b.v, i), yerine: 1 };
  }
  // KosuJob.java'ya: önümüzdeki koşular ve söylenebilecek her kademenin hazır cümlesi. Telefon yalnız seçer; {derece} ve {hamle} yerine yeni tahminin sayısını koyar.
  // L: kurulan bildirimler {id, at, k, hava}; olagan(): hava olmasaydı kurulacak liste (düzelirse yerine gelecek hatırlatma)
  function havaHazir(A, L, olagan) {
    const X = E.ctx(A); if (kapali(X) || E.serbest(X.S) || !A.wxYer || !A.wxYakin) return []; const P = C.weekPlan(A), dk = P.minutes || 6.5, ad = root.EKIP ? root.EKIP.ayar.ad.beden : require('./ayar.js').ad.beden, O = [];
    for (const y of C.calendar(A, P).days) {
      if (y.si == null || y.d === X.d && kosular(A).some(r => C.lday(r.t) === y.d)) continue; const km = P.ses[y.si].km, at = C.dayStart(C.ldayT(y.d)) + (y.at < 4 ? y.at + 24 : y.at) * 36e5; if (at < A.now) continue;
      const w = E.havaBak(X, y.d, y.at, km), t = {}, koy = (tur, k, q) => { if (!q || k < 3 && !izin(X, { tur, k, enSicak: 28 }, y.d)) return; t[tur + k] = [ad, E.onSoz(X, q, { saat: E.saatYazi(y.at), derece: '{derece}', hamle: '{hamle}' }, y.d - X.d).metin]; };
      for (const tur in Q) if (tur !== 'kirli') Q[tur].forEach((q, i) => koy(tur, i + 1, q)); for (const tur in E.TEHLIKE) if (tur !== 'kirli') koy(tur, 3, E.TEHLIKE[tur]);
      const G = L.filter(p => p.k === 'run' && C.lday(p.at) === y.d), hv = G.some(p => p.hava), eski = hv && olagan().find(p => p.k === 'run' && C.lday(p.at) === y.d && p.at < at);
      O.push({ at, bit: at + dk * km * 6e4, gun: C.dayStart(C.ldayT(y.d)), yer: A.wxYer, k: w && w.k ? w.tur + w.k : '', t, once: G.filter(p => p.at < at).map(p => p.id), hep: G.map(p => p.id), iyi: eski ? [eski.title, eski.body] : null });
    }
    return O;
  }
  const havaV = X => { const b = E.havaBugun(X); return b && b.w && b.w.k ? { ...sozu(X, b).v, tur: b.w.tur, k: b.w.k } : {}; };
  Object.assign(E, { havaBildirim, havaHazir, havaV, havaSozu: sozu, havaIzin: izin, gunduz });
  if (typeof module !== 'undefined') module.exports = E;
})(this);

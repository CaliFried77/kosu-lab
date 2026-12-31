// Hava: tehlikede haberi Eir verir, koşuyu Kheiron güvenli saate ya da güne alır. Hava yüzünden çıkmak istemeyene Eir hak verir;
// kaydırmak haftayı bozuyorsa Kheiron o havaya uygun bir yol önerir, bir kez. Tahmin eskiyse, eksikse ya da şehir uymuyorsa söz yoktur.
(function (root) {
  const E = root.EKIP ? root.EKIP.eir : require('./eir.js'), { kademe } = root.EKIP ? root.EKIP.havaKademe : require('./hava-kademe.js'), { AY, olay, olaylar, kosular } = E, HR = 36e5; let C = null;
  E.kurunca(c => { C = c; });
  const var_ = A => !!(A.wxFc && A.wxFc.length && A.wxYakin && A.now - A.wxAt < AY.tahminSa * HR);
  const an = (d, h) => C.dayStart(C.ldayT(d)) + (h < 4 ? h + 24 : h) * HR, iki = h => String(Math.floor(h) % 24).padStart(2, '0') + ':' + String(Math.round(h % 1 * 60)).padStart(2, '0');
  // d gününde h saatinde km'lik koşunun havası
  function bak(X, d, h, km) { if (!var_(X.A)) return null; const t0 = an(d, h), dk = (C.weekPlan(X.A).minutes || 6.5) * (km || 6); return kademe(X.A.wxFc, t0, t0 + dk * 6e4); }
  // Bugünün koşusu ve havası; koşulduysa ya da koşu yoksa null
  function bugun(X) {
    if (kosular(X.A).some(r => C.lday(r.t) === X.d)) return null; const P = C.weekPlan(X.A), y = C.calendar(X.A, P).days[0]; if (!y || y.d !== X.d || y.si == null) return null;
    const s = P.ses[y.si], w = bak(X, X.d, y.at, s.km); return { at: y.at, km: s.km, k: y.k, w };
  }
  // Tahmini kötü olan gün (o günün olağan saatinde)
  const kotu = (X, km) => { const H = C.calendar(X.A, C.weekPlan(X.A)).habit.hour; return d => (bak(X, d, H[C.dowOf(d)], km)?.k || 0) >= 1; };
  // Aynı gün güvenli saat: 07:00 ile 21:30 arası, aynı gün türünde koştuğu saatlerden en çok 1 saat uzakta, hiçbir kademeye girmeyen
  function iyiSaat(X, km, at, d = X.d) {
    const is = C.dowOf(d) < 5, S = kosular(X.A).filter(r => r.t > X.A.now - 84 * 864e5 && (C.dowOf(C.lday(r.t)) < 5) === is).map(r => C.hourOf(r)), L = [];
    for (let h = 7; h <= 21; h++) if ((d > X.d || h >= X.h + 0.5) && Math.abs(h - at) >= 1 && S.some(s => Math.abs(s - h) <= 1) && bak(X, d, h, km)?.k === 0) L.push(h);
    return L.sort((a, b) => Math.abs(a - at) - Math.abs(b - at))[0] ?? null;
  }
  const saatYaz = (X, sa, d = X.d) => { X.E.olay = X.E.olay.filter(o => !(o.ne === 'saat' && o.d === d)); olay(X, 'saat', { d, sa }); };
  const derece = n => (n < 0 ? 'eksi ' : '') + Math.abs(Math.round(n)) + ' derece';
  const SOZ = { firtina: 'hava.firtina', donanyagmur: 'hava.donanyagmur', soguk: 'hava.soguk.asiri', sicak: 'hava.sicak.asiri', ruzgar: 'hava.ruzgar.asiri', kirli: 'hava.kirli.asiri' };
  // Tehlikede koşu kendiliğinden kayar: önce bugünün güvenli bir saatine, yoksa başka güne
  function tehlike(X) {
    if (X.S.dur || X.S.ara || olaylar(X, 'tehlike', 1).length) return; const b = bugun(X); if (!b || !b.w || b.w.k < 3) return;
    olay(X, 'tehlike', { tur: b.w.tur, at: b.at, c: b.w.tur === 'soguk' ? b.w.enSoguk : b.w.enSicak }); const v = { saat: iki(b.at) }, h = iyiSaat(X, b.km, b.at);
    if (h != null) { saatYaz(X, h); const H = E.hesap(X); return E.kartKoy(X, 'k.hava.tehlike.saat', { ...(H && E.bilgiV(X, H)), ...v, iyiSaat: iki(h) }); }
    const r = E.kaydirQ(X, { kotu: kotu(X, b.km), q: 'k.hava.tehlike.gun', tekQ: 'k.hava.tehlike.gun', bosQ: 'k.hava.tehlike.yok' }); if (r) E.kartKoy(X, r.q === 'k.pazartesi' ? 'k.hava.tehlike.gun' : r.q, r.v);
  }
  // ---- "Hava kötü" diyene ----
  const ONER = { yagmur: [1, 'yagmur'], kar: [1, 'kar'], sicak: [2, 'sicak'], soguk: [1, 'soguk'], ruzgar: [2, 'ruzgar'] };
  const oneri = w => { const o = w && w.tur && ONER[w.tur]; return o && w.k === o[0] && !w.hepsi.buz && !w.hepsi.sis && !w.hepsi.kirli ? 'k.hava.oner.' + o[1] : null; };
  const uygunVar = X => { const b = bugun(X), H = E.hesap(X, { kotu: kotu(X, b && b.km) }); return !H || !!H.en; };
  // Koşu kısa sürse de koşulmuş sayılır (yarıda dönen, on dakika çıkan)
  const kisaSay = (X, km) => { X.E.olay = X.E.olay.filter(o => !(o.ne === 'kisasay' && o.d === X.d)); olay(X, 'kisasay', { km }); };
  function havaKart(X) {
    const b = bugun(X), w = b && b.w; E.neden(X, 'hava', X.d); const r = (o => E.kaydirQ(X, o))({ kotu: kotu(X, b && b.km), q: 'k.hava', bosQ: 'k.hava.yok' }); if (!r) return null;
    if (r.q !== 'k.hava.yok') return E.kartKoy(X, r.q, { ...r.v, ...(r.v.yd != null && { iyi: (bak(X, r.v.yd, C.calendar(X.A, C.weekPlan(X.A)).habit.hour[C.dowOf(r.v.yd)], b && b.km) || {}).k === 0 && !!w && w.k > 0 }) });
    const q = !E.engelli(X) && !(w && w.k === 3) && oneri(w); if (!q) return E.kartKoy(X, 'k.hava.yok', r.v);
    E.uygula(X, r.v.hs, { dus: 1 }, 1); return E.kartKoy(X, q, { ...r.v, dk: C.weekPlan(X.A).ekip?.cap || 25, oneri: 1 }); // cevap gelmezse 04:00'te düşer
  }
  const cik = (X, K) => { E.uygula(X, K.v.hs, null); X.E.olay = X.E.olay.filter(o => !(o.ne === 'neden' && o.d === X.d)); kisaSay(X, K.v.hs.km); if (K.q === 'k.hava.oner.sicak') { E.kolayKos(X, K.v.dk); X.E.olay.at(-1).yerine = 1; } };
  const bant = (X, K) => { E.uygula(X, K.v.hs, null); olay(X, 'bant'); };
  const onerSec = (X, o, K) => { if (o.n === 0) cik(X, K); else if (o.n === 1) bant(X, K); else E.uygula(X, K.v.hs, { dus: 1 }); };
  E.ekle({
    soru: [[4.5, X => { const o = olaylar(X, 'tehlike', 1)[0]; const w = o && bak(X, X.d, o.at, 6); return o && !o.tamam && !X.S.dur && !X.S.ara && !(w && w.k < 3) ? { q: SOZ[o.tur], tur: 'hava', gece: 1, kal: 1, hep: 1, v: { saat: iki(o.at), derece: derece(o.c) } } : null; }]],
    bak: [tehlike],
    etki: [(x, A, d) => { x.saat = Object.fromEntries((A.prefs.eir && A.prefs.eir.olay || []).filter(o => o.ne === 'saat').map(o => [o.d, o.sa])); }],
    yon: {
      'neden.hava': X => uygunVar(X) ? null : 'neden.hava.bozuk', 'neden.hava.liste': X => uygunVar(X) ? null : 'neden.hava.bozuk',
    },
    gir: Object.fromEntries(['neden.hava', 'neden.hava.bozuk', 'neden.hava.liste'].map(q => [q, (X, K) => { K.niyet = { ne: 'hava' }; }])),
    soz: {
      'neden.hava': X => { const H = E.hesap(X, { kotu: kotu(X) }); return H && H.uygun.filter(x => E.secilir(H, x)).length > 1 ? null : [2]; },
      'k.hava': (X, v) => v.iyi ? null : [0, 2], 'k.hava.tehlike.gun': (X, v) => v.kaydi ? [1] : null, 'k.hava.eksik': (X, v) => C.calendar(X.A, C.weekPlan(X.A)).days.some(x => x.si != null) && !v.tek ? [0] : [1],
      'k.hava.oner.yagmur': X => olaylar(X, 'yagmurluk', 1).length ? [1] : null,
    },
    sec: {
      'k.hava': (X, o, K) => { if (o.n === 1) bant(X, K); else { const d = K.v[['', '', 'dA', 'dB'][o.n]]; if (d != null) { E.uygula(X, K.v.hs, { yeni: d }); Object.assign(K.v, E.yerV(X, d)); } } },
      ...Object.fromEntries(['yagmur', 'kar', 'sicak', 'soguk', 'ruzgar'].map(t => ['k.hava.oner.' + t, onerSec])),
      ...Object.fromEntries(Object.values(SOZ).map(q => [q, X => { const o = olaylar(X, 'tehlike', 1)[0]; if (o) o.tamam = 1; }])), // görüldü: gün içinde yinelenmez
      'k.hava.yok': (X, o, K) => { if (o.n) bant(X, K); }, 'k.hava.tehlike.yok': (X, o, K) => { if (o.n) bant(X, K); }, 'k.hava.tehlike.gun': (X, o, K) => { if (o.n) bant(X, K); },
      'k.hava.tehlike.saat': (X, o, K) => { if (!o.n) return; X.E.olay = X.E.olay.filter(y => !(y.ne === 'saat' && y.d === X.d)); const b = bugun(X), r = E.kaydirQ(X, { kotu: kotu(X, b && b.km), q: 'k.hava', bosQ: 'k.hava.tehlike.yok' }); if (!r) return; Object.assign(K.v, r.v); return r.q; },
    },
  });
  E.NIYET.hava = havaKart;
  // Koşucunun sevmediğini söylediği hava; w takvimin hava dilimi
  const sevmez = (ne, w) => { if (!ne || !w) return false; const f = Number.isFinite(w.feel) ? w.feel : w.temp; return ne === 'yagmur' ? w.rain >= 40 : ne === 'ruzgar' ? w.kmh >= 20 : ne === 'soguk' ? f <= 3 : ne === 'sicak' ? f >= 24 : false; };
  Object.assign(E, { TEHLIKE: SOZ, sevmez, havaVar: var_, havaBak: bak, havaBugun: bugun, havaKotu: kotu, iyiSaat, saatYaz, kisaSay, derece, saatYazi: iki });
  if (typeof module !== 'undefined') module.exports = E;
})(this);

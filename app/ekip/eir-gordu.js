// Eir'in koşu kayıtlarından gördükleri. Hiçbiri sorulmaz; hepsi koşucunun kendi kayıtlarından sayılır, doğru olmayan ya da az veriye dayanan yazılmaz.
// GOR: [ad, G => [söz, sırası, bilgi, plan] | null]. Planı değiştirenler PLANLI içinde. Silinen not planı da bırakır.
(function (root) {
  const E = root.EKIP ? root.EKIP.eir : require('./eir.js'), { GUN, buyuk, liste, say } = root.EKIP ? root.EKIP.eirEk : require('./eir-ek.js'), { AY, olay, olaylar, kosular } = E, GR = AY.gordu, SERT = ['thr', 'int', 'spd']; let C = null;
  E.kurunca(c => { C = c; });
  const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const ort = a => a.reduce((s, x) => s + x, 0) / a.length, ortanca = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : 0; };
  const hata = a => { const m = ort(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, a.length - 1) / a.length); };
  const toplam = L => L.reduce((s, r) => s + r.dist, 0) / 1000, r1 = x => Math.round(x * 10) / 10, sayi = x => x >= 1000 ? Math.round(x).toLocaleString('tr-TR') : String(Math.round(x)), virgul = x => String(r1(x)).replace('.', ',');
  const gunu = r => new Date(C.ldayT(C.lday(r.t)) + 12 * 36e5), tarih = r => gunu(r).getDate() + ' ' + AYLAR[gunu(r).getMonth()] + ' ' + gunu(r).getFullYear(), sicaklik = r => r.wx && Number.isFinite(r.wx.temperature) ? r.wx.temperature : null;
  const tane = (k, n) => k === n ? 'hepsi' : k + ' tanesi';
  const sure = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), z = String(s % 60).padStart(2, '0'); return h ? h + ':' + String(m).padStart(2, '0') + ':' + z : m + ':' + z; };
  const fark = s => [Math.floor(s / 60) ? Math.floor(s / 60) + ' dakika' : '', Math.round(s % 60) ? Math.round(s % 60) + ' saniye' : ''].filter(Boolean).join(' ');

  // Ham bilgi, A başına bir kez
  function bilgi(A) {
    if (A._gor) return A._gor; const L = kosular(A), d = C.lday(A.now), son = g => L.filter(r => d - C.lday(r.t) < g), G = A._gor = { A, S: A.prefs, L, d, son, yil: son(365), ay3: son(90) };
    if (L.length < GR.enAz) { G.az = 1; return G; }
    G.med = ortanca(L.map(r => r.dist)); G.gunler = [...new Set(L.map(r => C.lday(r.t)))]; G.ara = G.gunler.slice(1).map((g, i) => g - G.gunler[i]); // koşu günleri arası
    // Her koşunun nabzı aynı tempoda beklenenden kaç atım ayrı (coach.js detraining), önceki koşu gününden bu yana geçen günle
    const DT = C.gapEff(A, A.now).DT, id = new Map(L.map(r => [r.id, r]));
    G.nabiz = (DT ? DT.pts : []).map(p => { const r = id.get(p.id); if (!r) return null; const k = C.lday(r.t), o = L.filter(x => C.lday(x.t) < k).at(-1); return o && !L.some(x => x.t < r.t && C.lday(x.t) === k) ? { d: p.d, ara: k - C.lday(o.t), agir: o.dist >= GR.uzunKat * G.med || (A.hrOf(o) || 0) >= GR.sertPay * A.lthr } : null; }).filter(Boolean);
    return G;
  }
  // Alışılan yol: koşuların en çok toplandığı bir kilometrelik aralık
  function yol(G) {
    if (G.yol !== undefined) return G.yol; const K = G.L.map(r => r.dist / 1000); let en = [0, 0]; for (let a = 1; a < 25; a += 0.1) { const n = K.filter(k => k >= a && k <= a + 1).length; if (n > en[1]) en = [a, n]; }
    const ic = r => r.dist / 1000 >= en[0] && r.dist / 1000 <= en[0] + 1; return G.yol = en[1] >= GR.yol.n && en[1] >= GR.yol.pay * K.length && G.ay3.filter(ic).length >= 3 ? { km: r1(ortanca(K.filter(k => k >= en[0] && k <= en[0] + 1))), n: en[1] } : null;
  }
  // Ölçülmüş etki: ortalama en az esik atım, belirsizliğinin iki katından büyük
  const etkili = (V, n, esik) => V.length >= n && ort(V) >= esik && ort(V) >= 2 * hata(V);
  const ayakAd = a => a.name.replace(/\s+/g, ' ').trim();
  function ayaklar(G) { // A.ayak: Strava'daki ayakkabılar {id, name, km, retired}
    if (G.ayak) return G.ayak; return G.ayak = (G.A.ayak || []).filter(a => a.km > 0 && a.name).map(a => { const R = G.L.filter(r => r.gear === a.id); return { ...a, R, son: R.length ? C.lday(R.at(-1).t) : null }; }).filter(a => a.R.length);
  }
  const giyilen = G => ayaklar(G).filter(a => !a.retired && G.d - a.son < 60).sort((a, b) => b.son - a.son), sinir = G => +G.S.shoeReminder || 600;
  const rekor = (G, k) => { const V = G.L.map(r => ({ r, s: G.A.perf[r.id] && G.A.perf[r.id].be && G.A.perf[r.id].be[k] })).filter(x => x.s > 0).sort((a, b) => a.s - b.s), e = V[0]; if (!e) return null; const y = gunu(e.r).getFullYear(), o = V.find(x => gunu(x.r).getFullYear() < y); return { ...e, y, onceki: o ? o.s - e.s : 0 }; };
  const rekorSoz = (k, ad) => G => { const e = rekor(G, k); return e && G.L.length >= GR.enAz ? e.onceki >= 5 ? ['def.g.rekor', 0, { mesafe: ad, sure: sure(e.s), tarih: tarih(e.r), fark: fark(e.onceki) }] : ['def.g.rekor', 1, { mesafe: ad, sure: sure(e.s), tarih: tarih(e.r) }] : null; };
  const eskiKayma = G => G.L.filter(r => r.dist >= GR.uzunKat * G.med && G.A.dec && G.A.dec[r.id] && !G.A.dec[r.id].k && Number.isFinite(G.A.dec[r.id].p));

  const GOR = [
    // ---- Planı değiştirenler
    ['ardi', G => { const V = G.nabiz.filter(p => p.ara === 1).map(p => p.d); return etkili(V, GR.ardi, GR.atim) ? ['def.g.ardi', 0, { n: Math.round(ort(V)) }, 1] : null; }],
    ['topar', G => { const V = G.nabiz.filter(p => p.agir && p.ara === 2).map(p => p.d); return V.length < GR.topar ? null : etkili(V, GR.topar, GR.atim) ? ['def.g.topar', 0, { n: Math.round(ort(V)) }, 1] : ort(V) + 2 * hata(V) < GR.atim ? ['def.g.topar', 1, { n: V.length }] : null; }],
    ['sicak', G => {
      const R = G.A.withHr.filter(r => sicaklik(r) != null), T = R.map(sicaklik).sort((a, b) => a - b), n = R.length; if (n < GR.sicak.n || T[Math.floor(n * 0.9)] - T[Math.floor(n * 0.1)] < GR.sicak.aralik) return null;
      const v = R.map(r => r.v), t = R.map(sicaklik), h = R.map(r => G.A.perf[r.id].hr), f = RM.linreg2(v, t, h); if (!f) return null; const c = RM.linreg(v, t), kt = c ? t.map((x, i) => x - c.a - c.b * v[i]) : t.map(x => x - ort(t)), se = Math.sqrt(h.reduce((s, y, i) => s + (y - f.a - f.b * v[i] - f.c * t[i]) ** 2, 0) / (n - 3) / kt.reduce((s, x) => s + x * x, 0)), on = 10 * f.c;
      return on >= GR.atim && f.c >= 2 * se ? ['def.g.sicak', 0, { n: Math.round(on) }, 1] : Math.abs(on) + 20 * se < GR.atim ? ['def.g.sicak', 1, {}] : null;
    }],
    ['kayma', G => { const V = eskiKayma(G), u = V.slice(-3), p = V.map(r => G.A.dec[r.id].p); return u.length === 3 && G.d - C.lday(u[0].t) < 120 && u.every(r => G.A.dec[r.id].p >= GR.kayma[1]) ? ['def.g.kayma', 0, {}, 1] : p.length >= 8 && ort(p) < GR.kayma[0] ? ['def.g.kayma', 1, { n: p.length }] : null; }],
    ['tur', G => { const y = yol(G); return y ? ['def.g.tur', 0, { n: y.n, uzunluk: virgul(y.km) }, 1] : null; }],
    // ---- Ayakkabı
    ['ayak', G => { const a = giyilen(G)[0]; if (!a) return null; const s = sinir(G), ayda = toplam(a.R.filter(r => G.d - C.lday(r.t) < 90)) / 3, k = s - a.km, ay = ayda > 5 ? Math.round(k / ayda) : 0, v = { ayakkabi: ayakAd(a), yol: sayi(a.km), sinir: sayi(s) }; return k <= 0 ? ['def.g.ayak', 2, v] : ay >= 1 && ay <= 24 ? ['def.g.ayak', 0, { ...v, ay }] : ['def.g.ayak', 1, { ...v, kalan: sayi(k) }]; }],
    ['ayakeski', G => { const E1 = ayaklar(G).filter(a => a.R.length >= 10 && a.km >= 100 && (a.retired || G.d - a.son > 120)).sort((a, b) => b.km - a.km); return !E1.length ? null : E1.length === 1 ? ['def.g.ayakeski', 0, { ayakkabi: ayakAd(E1[0]), yol: sayi(E1[0].km) }] : ['def.g.ayakeski', 1, { nSoz: say(E1.length), orta: sayi(ort(E1.map(a => a.km))), ayakkabi: ayakAd(E1[0]), yol: sayi(E1[0].km) }]; }],
    ['ayakiki', G => { const g = ayaklar(G).filter(a => a.R.filter(r => G.d - C.lday(r.t) < 90).length >= GR.ayakIki); return g.length >= 2 ? ['def.g.ayakiki', 0, {}] : null; }],
    // ---- Alışkanlık
    ['saat', G => { const n = G.ay3.length, s = G.ay3.map(r => C.hourOf(r)), g = s.filter(h => h >= 21 || h < 4).length, b = s.filter(h => h >= 4 && h < 9).length; return n < 10 || E.not({ E: G.S.eir || { not: [] } }, 'saat') ? null : g >= 0.8 * n ? ['def.g.saat', 0, { n, tanesine: tane(g, n) + 'ne' }] : b >= 0.8 * n ? ['def.g.saat', 1, { n, tanesine: tane(b, n) + 'ne' }] : null; }],
    ['gunler', G => { const y = gunSay(G), b = bosGunler(G), v = y && { gun1: GUN[y.a], gun2: GUN[y.b], bosGun: liste(b.map(w => GUN[w])) }; return !y ? null : !b.length ? ['def.g.gunler', 0, v] : bosMu(G, b) ? ['def.g.gunler', 2, v] : ['def.g.gunler', 1, v]; }],
    ['uzungun', G => { const U = G.yil.filter(r => r.dist >= GR.uzunKat * G.med), n = [0, 1, 2, 3, 4, 5, 6].map(w => U.filter(r => C.dowOf(C.lday(r.t)) === w).length), w = n.indexOf(Math.max(...n)); return U.length >= 8 && n[w] >= 0.4 * U.length ? ['def.g.uzungun', 0, { n: U.length, tanesi: tane(n[w], U.length), gun: w }] : null; }],
    ['aralik', G => { const V = G.ara.slice(-100), m = Math.round(ortanca(V)), k = G.gunler.filter((g, i) => i && G.d - g < 365 && g - G.gunler[i - 1] === 1).length; return V.length < 20 || m < 2 ? null : k ? ['def.g.aralik', k * 8 <= G.yil.length ? 0 : 1, { nSoz: say(m), k }] : ['def.g.aralik', 2, { nSoz: say(m) }]; }],
    ['seri', G => { const H = new Set(G.gunler.map(E.pzt)), p = E.pzt(G.d); let w = H.has(p) ? p : p - 7, n = 0; while (H.has(w)) { n++; w -= 7; } return n >= 8 ? ['def.g.seri', 0, { n }] : null; }],
    // ---- Bedenin
    ['donus', G => { const V = G.nabiz.filter(p => p.ara >= 7 && p.ara < 14).map(p => p.d); return V.length < 8 ? null : ort(V) + 2 * hata(V) < GR.atim ? ['def.g.donus', 0, { n: V.length }] : etkili(V, 8, GR.atim) ? ['def.g.donus', 1, { n: Math.round(ort(V)) }] : null; }],
    ['adim', G => { const o = G.L.filter(r => { const g = G.d - C.lday(r.t); return g >= 320 && g < 455; }).map(r => r.cad).filter(Boolean), s = G.ay3.map(r => r.cad).filter(Boolean); if (s.length < 8) return null; const b = Math.round(ortanca(s)); if (o.length < 8) return ['def.g.adim', 2, { b }]; const a = Math.round(ortanca(o)); return b - a >= 4 ? ['def.g.adim', 0, { a, b }] : Math.abs(b - a) < 4 ? ['def.g.adim', 1, { b }] : null; }],
    // ---- Hava ve yol
    ['yagmur', G => { const n = G.yil.filter(r => r.wx && (r.wx.precip >= 0.5 || /rain/i.test(r.wx.condition || ''))).length; return n >= 5 ? ['def.g.yagmur', 0, { n }] : null; }],
    ['uclar', G => { const R = G.L.filter(r => sicaklik(r) != null).sort((a, b) => sicaklik(a) - sicaklik(b)); if (R.length < 30) return null; const a = R[0], b = R.at(-1), y = x => String(Math.round(x)).replace('-', '−'); return sicaklik(b) - sicaklik(a) >= 20 ? ['def.g.uclar', 0, { a: y(sicaklik(a)), b: y(sicaklik(b)), tarih: tarih(a), tarih2: tarih(b) }] : null; }],
    ['duz', G => { const R = G.yil.filter(r => Number.isFinite(r.elev)); if (R.length < 20) return null; const m = ortanca(R.map(r => r.elev / (r.dist / 1000))); return m < 4 ? ['def.g.duz', 0, {}] : m >= 15 ? ['def.g.duz', 1, { n: Math.round(m) }] : null; }],
    // ---- Yılların toplamı
    ['toplam', G => ['def.g.toplam', 0, { tarih: tarih(G.L[0]), n: G.L.length, yol: sayi(toplam(G.L)), saatSay: sayi(G.L.reduce((s, r) => s + (r.time || 0), 0) / 3600) }]],
    ['buyil', G => { const n = new Date(G.A.now), y = n.getFullYear(), bu = new Date(y, 0, 1).getTime(), o0 = new Date(y - 1, 0, 1).getTime(), o1 = new Date(y - 1, n.getMonth(), n.getDate() + 1).getTime(); if (G.L[0].t > o0 + 14 * 864e5 || n.getMonth() < 2) return null; const a = toplam(G.L.filter(r => r.t >= bu)), b = toplam(G.L.filter(r => r.t >= o0 && r.t < o1)); return a > 50 && b > 50 ? ['def.g.buyil', a > b * 1.03 ? 0 : a < b * 0.97 ? 1 : 2, { yol: sayi(a), once: sayi(b) }] : null; }],
    ['yogun', G => { const M = new Map(); for (const r of G.L) { const g = gunu(r), k = g.getFullYear() * 12 + g.getMonth(); M.set(k, [...(M.get(k) || []), r]); } if (M.size < 6) return null; const [k, R] = [...M].sort((a, b) => toplam(b[1]) - toplam(a[1]))[0]; return ['def.g.yogun', 0, { ayAdi: AYLAR[k % 12] + ' ' + Math.floor(k / 12), n: R.length, yol: sayi(toplam(R)), son: sayi(toplam(G.son(28))) }]; }],
    ['enuzun', G => { const e = G.L.reduce((a, r) => r.dist > a.dist ? r : a), s = G.ay3.length ? Math.max(...G.ay3.map(r => r.dist)) : 0; return s && G.d - C.lday(e.t) >= 90 ? ['def.g.enuzun', 0, { uzunluk: virgul(e.dist / 1000), tarih: tarih(e), son: virgul(s / 1000) }] : ['def.g.enuzun', 1, { uzunluk: virgul(e.dist / 1000), tarih: tarih(e) }]; }],
    ['rekor5', rekorSoz('Fastest5k', '5 km')], ['rekor10', rekorSoz('Fastest10k', '10 km')], ['rekor21', rekorSoz('FastestHalfMarathon', 'Yarı maraton')],
    ['enara', G => { const m = Math.max(...G.ara), i = G.ara.indexOf(m), g = gunu({ t: C.ldayT(G.gunler[i]) + 12 * 36e5 }); return G.d - G.gunler[0] < 365 || m < 7 ? null : m <= 28 ? ['def.g.enara', 0, { n: m, ayAdi: AYLAR[g.getMonth()] + ' ' + g.getFullYear() }] : ['def.g.enara', 1, { n: m, ayAdi: AYLAR[g.getMonth()] + ' ' + g.getFullYear() }]; }],
  ];
  // En çok koşulan iki gün; son üç ayda hiç koşulmayan bir ya da iki gün (üç ve üstü alışkanlık değil, az koşmaktır)
  function gunSay(G) { if (G.gs !== undefined) return G.gs; if (G.ay3.length < 12) return G.gs = null; const say7 = L => [0, 1, 2, 3, 4, 5, 6].map(w => L.filter(r => C.dowOf(C.lday(r.t)) === w).length), y = say7(G.yil), [a, b, c] = [0, 1, 2, 3, 4, 5, 6].sort((p, q) => y[q] - y[p]); return G.gs = y[b] === y[c] || y[b] < 1.25 * G.yil.length / 7 ? null : { a, b, u: say7(G.ay3) }; }
  function bosGunler(G) { const y = gunSay(G), L = y ? [0, 1, 2, 3, 4, 5, 6].filter(w => !y.u[w]) : []; return L.length < 3 && !L.includes(y && y.a) && !L.includes(y && y.b) ? L : []; }
  // Takvim bu günleri gerçekten boş bırakıyor mu (bu hafta geçmişse gelecek hafta)
  function bosMu(G, W) { if (E.serbest(G.S)) return false; try { const D = [G.A, C.snapAt(G.A, C.ldayT(E.pzt(G.d) + 7) + 8 * 36e5)].flatMap(a => C.calendar(a, C.weekPlan(a)).days); return !D.some(y => y.si != null && W.includes(y.dow)); } catch (e) { return false; } }

  const gizli = (A, k) => ((A.prefs.eir || {}).olay || []).some(o => o.ne === 'sil' && o.k === 'g.' + k && C.lday(A.now) - o.d < AY.defter.silGun);
  const PLANLI = ['ardi', 'topar', 'sicak', 'kayma', 'tur'], bul = Object.fromEntries(GOR);
  function gor(A, k) { const G = bilgi(A); if (G.az || gizli(A, k)) return null; G.r = G.r || {}; if (!(k in G.r)) G.r[k] = bul[k](G); return G.r[k]; }
  // Defterin satırları: [ad, söz, sırası, bilgi, plan]
  const gordukleri = A => GOR.map(([k]) => [k, gor(A, k)]).filter(x => x[1]).map(([k, y]) => [k, ...y]);
  // Son dağıtımdan sonra: alışılan yola çok yakın kolay koşu o uzunlukta yazılır
  function yolaYaz(A, ses, text) { if (!gor(A, 'tur')) return; const { km } = yol(bilgi(A)); for (const s of ses) if (!s.done && !s.opt && s.tasi == null && s.k === 'easy' && s.km !== km && s.km >= km * (1 - GR.yol.yukari) && s.km <= km * (1 + GR.yol.asagi)) { s.km = km; s.text = text(km); } }
  E.ekle({
    etki: [(x, A) => {
      const P = PLANLI.filter(k => { const y = gor(A, k); return y && y[3]; }); if (P.includes('ardi')) x.ardi = 1; if (P.includes('topar')) x.topar = 1; if (P.includes('sicak')) x.sicakZor = 1;
      if (P.includes('kayma')) { const h0 = x.hafta, enc = r1(Math.max(...eskiKayma(bilgi(A)).slice(-3).map(r => r.dist)) / 1000); x.hafta = (ses, o, kolay) => { const n = h0 ? h0(ses, o, kolay) || 0 : 0; for (const s of ses) if (!s.done && s.k === 'long' && s.km > enc) { s.km = enc; s.text = o.uzun(enc); } return n; }; }
    }],
    // Ayakkabı sınırı geçince bir kez haber
    soru: [[5.5, X => { const G = bilgi(X.A), a = !G.az && !X.S.dur && !X.S.ara && giyilen(G)[0]; return a && G.d - a.son <= 1 && a.km >= sinir(G) && a.km < sinir(G) * 1.5 && !olaylar(X, 'ayaksinir').some(o => o.g === a.id) ? { q: 'ayak.sinir', tur: 'kosu', v: { ayakkabi: ayakAd(a), yol: sayi(a.km), g: a.id } } : null; }]],
    gir: { 'ayak.sinir': (X, K) => olay(X, 'ayaksinir', { g: K.v.g, gun: 1000 }) },
  });
  Object.assign(E, { gordukleri, yolaYaz });
  if (typeof module !== 'undefined') module.exports = E;
})(this);

// Koşu günü sohbeti: koşu saatinden iki saat sonra kayıt yoksa Eir sorar; gece koşana koşudan önce, en geç 21:30'da. 22:00'den sonra yeni sohbet açılmaz.
// Haftada iki sohbet, sonrası yalnız hatırlatma. Bildirim metinleri burada seçilir, telefona app.js kurar.
(function (root) {
  const E = root.EKIP ? root.EKIP.eir : require('./eir.js'), { AY, gun, olay, olaylar, sorular, sorali, kosular } = E, HR = 36e5, SERT = ['thr', 'int', 'spd']; let C = null;
  E.kurunca(c => { C = c; });
  const geceye = h => h < 4 ? h + 24 : h, SOHBET = /^gun\.(once|gecti)/, basHr = X => C.dayStart(X.A.now);
  const secili = X => olaylar(X, 'saat', 1).some(o => o.secili), sonra = X => olaylar(X, 'sonra', 1)[0] || null;
  // Planda koşu olan geçmiş günler (A.adv): koştu mu, soruya cevap verdi mi. En yenisi sonda
  function gunler(X, n = 28) {
    const M = new Map(); for (const a of X.A.adv || []) { const k = C.lday(a.d + 12 * HR); if (k < X.d && k >= X.d - n) M.set(k, !['rest', 'done'].includes(a.kind)); }
    return [...M].filter(([k, v]) => v && !C.eir.tasindi(X.A, k)).sort((a, b) => a[0] - b[0]).map(([k]) => ({ k, kostu: C.sozlu(X.A).runs.some(r => r.t <= X.A.now && C.lday(r.t) === k), cevap: X.E.soru.some(s => s.a >= 0 && (s.d === k || s.d === k + 1)) }));
  }
  // Üç koşu günü ne koşu ne cevap: bildirim kesilir; bir cevap ya da iki koşu yeniden açar
  function kesik(X) { let n = 0, k = false, ac = 0; for (const g of gunler(X)) { if (g.cevap) { n = 0; k = false; } else if (g.kostu) { if (k) { if (++ac >= 2) { k = false; n = 0; } } else n = 0; } else if (++n >= AY.kesGun) { k = true; ac = 0; } } return k; }
  const hepCikar = X => { const G = gunler(X, 60).slice(-AY.hepCikan[0]); return G.length === AY.hepCikan[0] && G.filter(g => g.kostu).length >= AY.hepCikan[1]; };
  const gecKayit = X => { const L = olaylar(X, 'kayit').slice(-4); return L.length === 4 && L.filter(o => o.gec).length >= 3; };
  // h: koşu saati. Sorunun saati ve türü
  const zaman = (h, once = AY.sormaSa) => h + once >= 22 ? { mod: 'once', an: Math.min(h - once, AY.enGec) } : { mod: 'gecti', an: h + once };
  const onceQ = k => SERT.includes(k) ? 'gun.once.sert' : k === 'long' ? 'gun.once.uzun' : 'gun.once.kolay', sozV = o => ({ kmDeg: o.km, km: String(Math.round(o.km * 10) / 10).replace('.', ','), tur: o.k, saat: E.saatYazi(o.at) });
  // Bugün hiç soru sorulmayacak hâl
  function engel(X) {
    const S = X.S, g = E.gunluk(X.A, X.J)['day' + X.d] || {}; if (S.dur || S.ara || S.eirTan && S.eirTan.d === X.d || +g.pain > 0 || ['up', 'down'].includes(g.ill) || g.belirsiz || g.state === 'stop' || C.goalContext(X.A)?.left === 0) return true;
    if (E.etki(X.A).yolda?.has(X.d) || olaylar(X, 'sorma', 7).length || olaylar(X, 'saatfarki', 1).length || sorular(X, SOHBET, 1).some(s => s.a != null) || sonra(X)) return true;
    return sorular(X, /^(hasta|agri|dur)\./, 1).some(s => s.a == null); // sabahki sağlık sorusu cevapsız duruyor
  }
  const sayHafta = (X, i = 0) => new Set(sorular(X, SOHBET, 7 - i).map(s => s.d).filter(d => d !== X.d + i)).size; // sohbet sayısı gündür: aynı akşam bildirim ve satır bir sayılır
  function aksamSoru(X) {
    if (X.h < 8 || X.h >= 22 || engel(X) || C.gecBitti(X.A)) return null; const b = E.havaBugun(X); if (!b || C.sozlu(X.A).runs.some(r => r.t <= X.A.now && C.lday(r.t) === X.d)) return null;
    const z = zaman(geceye(b.at)); if (X.h < z.an || sayHafta(X) >= AY.sohbet || z.mod === 'once' && hepCikar(X) || z.mod === 'gecti' && gecKayit(X)) return null;
    return { q: z.mod === 'once' ? onceQ(b.k) : 'gun.gecti', tur: 'gun', gece: 1, v: sozV(b) };
  }
  // Dün akşam "daha sonra" ya da "çıkacağım" dedi, kayıt yok
  function sabahSoru(X) {
    if (X.h >= 14) return null; const dn = X.d - 1; if (C.sozlu(X.A).runs.some(r => r.t <= X.A.now && [dn, X.d].includes(C.lday(r.t))) || olaylar(X, 'neden', 2).some(o => o.d === dn) || E.etki(X.A).yolda?.has(dn)) return null;
    const L = X.E.olay.filter(o => o.d === dn), so = L.some(o => o.ne === 'sonra'), ci = L.some(o => o.ne === 'cikacak'), m = C.missed(X.A); if (!so && !ci && !(m && gecKayit(X))) return null;
    return { q: 'gun.sabah.cikabildin', tur: 'neden', v: { hg: dn, gun: C.dowOf(dn), sonra: so ? 1 : 0 } };
  }
  const yorgunHafta = X => [0, 1, 2].every(i => X.E.olay.some(o => o.ne === 'neden' && o.n === 'yorgun' && X.d - o.d >= 7 * i && X.d - o.d < 7 * (i + 1)));

  // ---- Kheiron ----
  const birakQ = (X, K, r) => { Object.assign(K.v, r.v); if (r.q === 'k.gunluk.bekler') return r.q; return r.v && r.v.yd != null ? 'k.birak' : r.v && r.v.tek ? 'k.haftaya' : 'k.birak'; }; // "Bugün olmayacak": konu kapanır
  const bugunBirak = (X, K, o = {}) => { const r = E.kaydirQ(X, o); return r ? birakQ(X, K, r) : 'k.haftaya'; };
  function yorgunKart(X, K, d) {
    const n = X.E.olay.filter(o => o.ne === 'neden' && o.n === 'yorgun' && X.d - o.d < 14).length, H = E.hesap(X, { d }), r = E.kaydirQ(X, { d, enErken: Math.max(d, X.d) + (H && ![...SERT, 'long'].includes(H.k) ? 1 : 2), q: 'k.yorgun', tekQ: 'k.yorgun' });
    if (n >= 3 && !olaylar(X, 'yorgunhafta', 14).length) { olay(X, 'yorgunhafta'); return E.kartKoy(X, 'k.yorgun.hafta', {}); } return r && E.kartKoy(X, r.q, r.v);
  }
  const buhafta0 = E.NIYET.buhafta;
  Object.assign(E.NIYET, {
    buhafta: (X, K, d) => d < X.d ? null : K.neden === 'yorgun' ? yorgunKart(X, K, d) : buhafta0(X, K, d),
    gecsert: X => { const H = E.hesap(X), en = H && H.uygun.find(x => E.secilir(H, x)); return en && E.kartKoy(X, 'k.gec.sert', { ...E.bilgiV(X, H), ...E.yerV(X, en.d), yd: en.d, dk: C.weekPlan(X.A).ekip?.cap || 25 }); },
    tempo: X => { olay(X, 'tempo'); return E.kartKoy(X, 'k.tempo', {}); },
  });
  const nedenGir = ne => (X, K) => { K.neden = ne; E.neden(X, ne, E.hg(X, K), { hafta: 1 }); K.niyet = { ne: 'buhafta' }; };
  const saatSec = (X, o) => { const b = E.havaBugun(X) || { at: 18, k: 'easy' }, at = geceye(b.at), sa = Math.min(27, Math.max(X.h, 8) + [1, 2.5, 3.5][o.n]); return { sa, gec: SERT.includes(b.k) && sa >= at + 2 && sa >= 21 }; };
  E.ekle({
    soru: [
      [9, sabahSoru], [11, aksamSoru],
      [22, X => X.h < 14 && yorgunHafta(X) && sorali(X, 'yorgun.uzun') >= 56 ? { q: 'yorgun.uzun', tur: 'saglik' } : null],
      [23, X => kesik(X) && !olaylar(X, 'kesildi', 28).length ? { q: 'gun.bildirim.kes', tur: 'saglik' } : null],
    ],
    etki: [(x, A, d) => {
      const O = A.prefs.eir && A.prefs.eir.olay || []; if (O.some(o => o.ne === 'tempo' && o.d === d)) { x.zorlukla = 1; x.tekrar = 2; }
      const y = O.find(o => o.ne === 'yorgunhafta' && E.pzt(o.d) === E.pzt(d)); if (!y) return; const h0 = x.hafta;
      x.hafta = (ses, o, kolay) => { const n = h0 ? h0(ses, o, kolay) || 0 : 0; for (const s of ses) if (!s.done) { if (C.HARD.includes(s.k)) kolay(s); s.km = Math.max(3, Math.round(s.km * 8) / 10); s.text = o.kolay(s.km); } return n; };
    }],
    sec: {
      'gun.sonra': (X, o, K) => { const { sa, gec } = saatSec(X, o); olay(X, 'sonra', { sa }); E.saatYaz(X, sa); const H = gec && E.hesap(X); if (gec && H && H.uygun.some(x => E.secilir(H, x))) { K.niyet = { ne: 'gecsert' }; return 'gun.sonra.gec'; } return 'gun.sonra.tamam'; },
      'k.gec.sert': (X, o, K) => { if (o.n < 2) E.uygula(X, K.v.hs, { yeni: K.v.yd }); if (!o.n) E.kolayKos(X, K.v.dk); },
      'k.tempo': (X, o, K) => { if (o.n) { X.E.olay = X.E.olay.filter(y => !(y.ne === 'tempo' && y.d === X.d)); return bugunBirak(X, K); } },
      'k.yorgun': (X, o, K) => { const d = K.v[['', 'dA', 'dB'][o.n]]; if (d != null) { E.uygula(X, K.v.hs, { yeni: d }); Object.assign(K.v, E.yerV(X, d)); } },
    },
    gir: {
      'gun.cikacak': X => olay(X, 'cikacak'), 'gun.bildirim.kes': X => olay(X, 'kesildi'),
      'neden.yalniz': nedenGir('vakit'), 'neden.yorgun': nedenGir('yorgun'), 'neden.yalniz.kapan': nedenGir('yorgun'), 'neden.sorulmadan': (X, K) => { K.niyet = K.niyet || { ne: 'buhafta' }; },
      'dun.yalniz': (X, K) => { K.neden = 'vakit'; }, 'dun.yorgun': (X, K) => { K.neden = 'yorgun'; }, 'neden.agir.tempo': (X, K) => { K.niyet = { ne: 'tempo' }; },
    },
    yon: {
      'neden.yalniz': (X, K) => { if (!E.duzensiz(X)) return null; nedenGir('vakit')(X, K); return 'neden.sorulmadan'; }, 'neden.yorgun': (X, K) => { if (!E.duzensiz(X)) return null; nedenGir('yorgun')(X, K); return 'neden.sorulmadan'; },
      'dun.yalniz': X => E.duzensiz(X) ? 'neden.buhafta' : null,
    },
    veri: Object.fromEntries(['neden.yalniz', 'neden.yorgun', 'dun.yalniz'].map(q => [q, (X, K) => ({ gun: C.dowOf(E.hg(X, K)) })])),
    soz: {
      'gun.gecti': X => secili(X) ? [1, 2, 3, 4, 5, 6] : [0, 3, 4, 5, 6], 'gun.sabah.cikabildin': (X, v) => v.sonra ? null : [0], 'k.birak': (X, v) => v.yd != null ? [1] : [0, 2, 3],
      'neden.sorulmadan': X => E.havaBugun(X) ? null : [1],
    },
    dugme: Object.fromEntries(['gun.neden', 'gun.emin', 'sor.istemiyorum'].map(q => [q, (X, L, ek) => { const b = E.havaBugun(X); L = L.filter(o => o.h !== 'neden.agir' || b && SERT.includes(b.k)); return ek && ek.length && b && b.w && b.w.k >= 2 ? [...L.slice(0, -1), ek[0], L.at(-1)] : L; }])),
    bak: [
      // aynı koşu haftada en çok iki kez kayar; üçüncü akşam sorulmaz, Kheiron bırakır
      X => { const b = E.havaBugun(X); if (!b || X.S.dur || X.S.ara) return; const H = X.h >= zaman(geceye(b.at)).an && E.hesap(X); if (!H || X.E.olay.filter(o => o.ne === 'kez' && o.hf === H.mon && o.i0 === H.i0).length < 2 || olaylar(X, 'uckez', 1).length) return; olay(X, 'uckez'); const r = E.birak(X, H); E.kartKoy(X, H.oteki ? 'k.uc.kez' : 'k.haftaya', { ...E.bilgiV(X, H), ...r.v }); },
      // kayıt bitişten ne kadar sonra geldi: uygulama iki saat sonra açılmış ve koşuyu görmemişse geç gelmiştir
      X => { const r = kosular(X.A).at(-1); if (r && X.d - C.lday(r.t) <= 3 && !X.E.olay.some(o => o.ne === 'kayit' && o.r === r.id)) olay(X, 'kayit', { r: r.id, d: C.lday(r.t), gec: X.E.son != null && X.E.son > r.t + r.time * 1e3 + 2 * HR ? 1 : 0 }); X.E.son = Math.floor(X.A.now / 6e5) * 6e5; },
      // uygulama kapalıyken gösterilen soru da sayılır
      X => { for (const b of X.E.bil || []) if (b.at <= X.A.now && !X.E.soru.some(s => s.d === b.d && SOHBET.test(s.q)) && !X.A.runs.some(r => r.t <= b.at && C.lday(r.t) === b.d)) X.E.soru.push({ d: b.d, q: b.q, t: 'gun' }); X.E.bil = (X.E.bil || []).filter(b => b.at > X.A.now); },
    ],
  });

  // ---- Bildirimler ----
  // Bir durumun söylenecek sözü, kayda dokunmadan (kay: kaç söz sonrası)
  const onSoz = (X, q, v, kay = 0) => { const n = X.E.soz[q]; X.E.soz[q] = (n || 0) + kay; const K = { q, si: E.sozSec(X, q, v), v }; const m = E.metin(K); if (n == null) delete X.E.soz[q]; else X.E.soz[q] = n; return { si: K.si, metin: m }; };
  // coach.js pings: i gün sonraki planlı koşu (x takvim günü, s oturum). Dönen {an, q, si, metin, sor} ya da null (var olan hatırlatma kalır). say: bu listede kurulan soru sayısı
  function gunBildirim(A, i, x, s, say) {
    const X = E.ctx(A), hv = E.havaBildirim(X, i, x, s, say); if (hv) return hv; if (X.S.eirBil === 0 || kesik(X) || s.ek) return null; if (!i && (engel(X) || A.now >= basHr(X) + 22 * HR)) return sonra(X) ? { an: sonra(X).sa, sonra: 1 } : olaylar(X, 'cikacak', 1).length || sorular(X, SOHBET, 1).some(q => q.a != null) ? { sus: 1 } : null;
    const h = geceye(x.at), z = zaman(h), v = sozV({ at: x.at, km: s.km, k: s.k }), gececi = z.mod === 'once', dolu = say.n + sayHafta(X, i) >= AY.sohbet || gececi && hepCikar(X);
    if (dolu) { const q = gececi ? 'gun.hatirlat' : 'gun.hatirlat.gunduz'; const HT = (X.S.notif ?? 'auto') === 'auto' ? E.etki(A).hatirlat : null; return HT === 'yok' ? { sus: 1 } : { an: HT === 1 ? h - 1 : HT === 'sabah' ? h - 9 : h - 2, q, ...onSoz(X, q, v, i), yerine: 1 }; } if (!gececi && gecKayit(X)) return null;
    const q = gececi ? onceQ(s.k) : 'gun.gecti'; say.n++; return { an: z.an, q, ...onSoz(X, q, v, i), yerine: gececi ? 1 : 0, sor: 1 };
  }
  const EYLEM = q => E.SOZ[q].c.map(([y], n) => ({ id: String(n), title: y }));
  // Yarıda bırakılan ya da biten konuşmanın ardından Kheiron'un kartı: kapanınca ne diyecekse şimdiden hazırdır (kopya üstünde denenir)
  function kartBildirim(A) {
    const X = E.ctx(A), K = X.E.k; if (X.S.eirBil === 0 || !K || K.d !== X.d || K.yer !== 'p') return null; const son = Math.max(22, geceye((E.havaBugun(X) || { at: 0 }).at)); let k = null, bek = 2;
    if (K.bit) k = X.E.kart && X.E.kart.d === X.d && !X.E.kart.gor ? X.E.kart : null; else if (K.niyet) { const Y = E.ctx({ ...A, prefs: JSON.parse(JSON.stringify(A.prefs)) }); Y.E.k.yarim = 1; E.bitti(Y, Y.E.k); k = Y.E.kart; bek = AY.kapanDk; }
    if (!k || X.h + bek / 60 >= son) return null; const m = /^(.+?[.?!])(?: (.+))?$/s.exec(E.metin(k)); return { at: A.now + bek * 6e4, title: m[1].replace(/\.$/, ''), body: m[2] || '' };
  }
  const bilYaz = (A, L) => { E.ctx(A).E.bil = L; };
  const gunV = X => { const b = E.havaBugun(X); return b ? sozV(b) : {}; };
  Object.assign(E, { onSoz, gunV, aksamSoru, gunBildirim, kartBildirim, bilYaz, EYLEM, kesik, hepCikar, bugunBirak, birakQ, zaman, geceye });
  if (typeof module !== 'undefined') module.exports = E;
})(this);

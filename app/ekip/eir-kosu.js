// Eir: koşudan sonra "nasıl geldi", kaydı gelmeyen koşu ve "dünkü koşu neden olmadı". Cevap var olan alanlara yazılır (effort, reason, miss); plan onları okur.
(function (root) {
  const E = root.EKIP ? root.EKIP.eir : require('./eir.js'), { km: KM } = root.EKIP ? root.EKIP.eirEk : require('./eir-ek.js'), { AY, gun, yaz, olay, olaylar, sorular, sorali, kosular } = E, HR = 36e5; let C = null;
  E.kurunca(c => { C = c; });
  const SERT = ['thr', 'int', 'spd'];
  // d gününün koşusu: {k tür, km, sa olağan saat}; o gün koşu yoksa null. Geçmiş gün planın kaydından (A.adv), bugün takvimden okunur
  function planGun(X, d) {
    const A = X.A, a = C.advOn(A.adv, C.dayStart(C.ldayT(d)) + 23.9 * HR), hb = () => C.calendar(A).habit.hour[C.dowOf(d)];
    if (d > X.d || d === X.d && !(a && a.kind === 'done')) { const P = C.weekPlan(A), y = C.calendar(A, P).days.find(y => y.d === d && y.si != null); if (y) return { k: y.k, km: P.ses[y.si].km, sa: y.at, si: y.si }; if (!a || d > X.d) return null; }
    return a && !['rest', 'done'].includes(a.kind) ? { k: a.kind, km: a.km || Math.round((a.min || 30) / 6 * 10) / 10, sa: hb(), min: a.min || null } : null;
  }
  // ---- Söylenen ama kaydı gelmeyen koşu ----
  const kayitli = (A, d) => A.runs.some(r => r.t <= A.now && C.lday(r.t) === d);
  const sozlu = A => (A.prefs.eir && A.prefs.eir.olay || []).filter(o => o.ne === 'kostum' && !kayitli(A, o.d));
  // Kaydı yarıda kesilen ama sonuna kadar koşulan koşu: haftada yazıldığı kadar sayılır
  const tam = (A, r) => { const o = (A.prefs.eir && A.prefs.eir.olay || []).find(o => o.ne === 'tam' && o.r === r.id || o.ne === 'kisasay' && o.d === C.lday(r.t) && r.dist / 1000 < o.km); return o ? o.km : 0; };
  const hedefGun = K => K.v.hg; // sorunun sorduğu gün
  function kostum(X, K) {
    const d = hedefGun(K) ?? X.d; let o = X.E.olay.find(o => o.ne === 'kostum' && o.d === d); if (o) return o; const p = planGun(X, d) || { k: 'easy', km: 5, sa: 18 };
    X.E.olay = X.E.olay.filter(o => !(o.ne === 'neden' && o.d === d)); return olay(X, 'kostum', { d, k: p.k === 'rec' ? 'easy' : p.k, km: p.km, t: Math.min(X.A.now, C.dayStart(C.ldayT(d)) + (p.sa < 4 ? p.sa + 24 : p.sa) * HR), at: X.A.now });
  }
  // ---- Koşu sorusu ----
  const son = X => C.lastRun(X.A);
  function bilgi(X) { // son koşu ve sorulacak hâli
    const A = X.A, r = son(X); if (!r || r.t > A.now) return null; const k = C.lday(r.t), cd = X.d - k; if (cd > 1) return null;
    const S0 = C.session(A, r), J = S0.runs.map(x => X.J['run' + x.id] || {}), c = { r, ...C.classify(r, A) }, p = planGun(X, k), kms = S0.dist / 1000, L = kosular(A), on = L.filter(x => x.t < r.t), uz = x => C.session(A, x).dist / 1000;
    const ara = on.length ? k - C.lday(on.at(-1).t) : null, gec = r.t + r.time * 1e3 >= C.dayStart(r.t) + 22 * HR;
    return { r, k, cd, km: kms, p, c, on, uz, efor: J.some(x => +x.effort), yazdi: J.some(x => x.reason), brk: !!A.dec?.[r.id]?.brk, ilk: !on.length, aradan: ara > 7 && !(C.aralik(A) && ara <= C.aralik(A) * 1.5), sert: SERT.includes(p && p.k) && C.isQ(c) || C.isDoneQ(c, A), uzun: C.isL(c) || p && p.k === 'long' && kms >= 0.8 * p.km, dunGece: cd === 1 && gec };
  }
  function kosuSoru(X) {
    const b = bilgi(X); if (!b || b.efor || b.brk || b.yazdi || X.E.soru.some(s => s.q === 'yaris.bitti' && s.r === b.k) || sorular(X, /^(kosu\.|dur\.kosu|hasta\.ilkkosu|yarim\.)/, 1).length) return null; const v = { kosu: b.k }, on = q => ({ q, tur: 'kosu', v });
    if (olaylar(X, 'ondk').some(o => o.d === b.k)) return sorali(X, 'kosu.ondk') > b.cd ? on('kosu.ondk') : null;
    if (b.p && b.p.km && !b.p.min && b.km < b.p.km / 2 && !tam(X.A, b.r) && !sorular(X, 'kosu.yarim', 3).length) return on('kosu.yarim');
    if (sorular(X, 'kosu.yarim', 3).some(s => s.r === b.k && s.a != null)) return null;
    const q = b.ilk ? 'ilk' : b.aradan ? 'aradan' : b.p && b.p.km && !b.p.min && b.km >= b.p.km * (1 + AY.fazla[0]) && b.km >= b.p.km + AY.fazla[1] ? 'fazla' : b.on.length >= 8 && b.on.every(x => b.uz(x) < b.km) ? 'enuzun' : b.dunGece ? 'dun' : b.uzun ? 'uzun' : b.sert ? 'sert' : '';
    if (!b.uzun && !b.sert && !b.ilk && !b.aradan) { // kolay koşu sorusu seyrelir
      const S = [...new Map(sorular(X, /^kosu\.nasil/).map(s => [s.r, s])).values()].filter(s => s.r !== b.k), sus = S.length >= AY.seyrek[1] && S.slice(-AY.seyrek[1]).every(s => s.a == null && !+(X.J['run' + (kosular(X.A).find(r => C.lday(r.t) === s.r) || {}).id] || {}).effort);
      if (sus) return sorular(X, 'yarim.sessiz').length ? null : on('yarim.sessiz');
      const kolay = b.on.filter(x => !C.isL({ r: x, ...C.classify(x, X.A) }) && !C.isDoneQ({ r: x, ...C.classify(x, X.A) }, X.A)).map(x => ({ e: +(X.J['run' + x.id] || {}).effort || 0, k: C.lday(x.t) })), C5 = kolay.filter(x => x.e).slice(-AY.seyrek[0]);
      if (C5.length === AY.seyrek[0] && C5.every(x => x.e <= 5) && kolay.at(-1).e) return null;
    }
    return on('kosu.nasil' + (q && '.' + q));
  }
  const kosuNo = X => { const b = son(X); return b && b.id; };
  const reason = (X, ne) => { const id = kosuNo(X); if (id) X.J['run' + id] = { ...X.J['run' + id], reason: ne, chat: 1, gun: X.d }; };
  const SEBEP = { tired: 'yorgundun', full: 'tok karnına koşmuştun', food: 'az yemiştin', heat: 'hava sıcaktı', hill: 'yol yokuşluydu' };
  // Zor geçen son üç koşunun sebebi aynıysa Eir bunu bir kez söyler. Yan sancısında doktor sözü her cevapta kalsın diye söylenmez
  function ucuncu(X, ne) { if (!SEBEP[ne] || olaylar(X, 'soyle.ucuncu', AY.ucuncu[0]).length) return null; const L = kosular(X.A).filter(r => X.d - C.lday(r.t) < AY.ucuncu[0] && +(X.J['run' + r.id] || {}).effort >= 7).slice(-AY.ucuncu[1]); if (L.length < AY.ucuncu[1] || !L.every(r => X.J['run' + r.id].reason === ne)) return null; olay(X, 'soyle.ucuncu'); X.E.k.v.sebep = SEBEP[ne]; return 'kosu.neden.ucuncu'; }
  const NE = ['tired', 'food', 'full', 'stitch', null, 'unk'];
  const nasil = (X, o) => {
    const id = kosuNo(X), b = bilgi(X); if (!id) return; X.J['run' + id] = { ...X.J['run' + id], effort: String([3, 5, 7, 9][o.n]), chat: 1, gun: X.d };
    if (o.n === 2 && b && (b.sert || b.uzun || b.ilk || b.aradan) && o.h === 'kosu.neden') return 'kosu.zor.beklenen';
  };
  const NASIL = ['', '.dun', '.uzun', '.sert', '.enuzun', '.ilk', '.aradan', '.fazla'].map(x => 'kosu.nasil' + x);

  // ---- Dün olmayan koşu ----
  function dunSoru(X) {
    const m = C.missed(X.A); if (!m || E.rast(X, 'kaydir') || sorular(X, 'dun.neden', 7).length || X.E.olay.some(o => o.d === X.d - 1 && ['sonra', 'cikacak'].includes(o.ne))) return null; const d = X.d - 1;
    if (olaylar(X, 'neden', 2).some(o => o.d === d) || ['ill', 'pain', 'belirsiz'].some(k => ![undefined, '0', 'no'].includes(gun(X, d)[k]))) return null;
    return { q: 'dun.neden', tur: 'neden', v: { hg: d, gun: C.dowOf(d), tur: m.kind } };
  }
  // Kaçan ya da ertelenen koşunun sebebi; düzen soruları bunları sayar. d: koşunun günü
  function neden(X, ne, d = X.d, ek = {}) { const p = planGun(X, d); X.E.olay = X.E.olay.filter(o => !(o.ne === 'neden' && o.d === d)); return olay(X, 'neden', { d, n: ne, k: p ? p.k : 'easy', gun: 180, ...ek }); }
  const MISS = { 0: ['vakit', 'time'], 1: ['yorgun', 'tired'], 2: ['hasta', 'ill'], 3: ['usen', 'mood'] };
  const dunSec = (X, o, K) => { const d = hedefGun(K) ?? X.d - 1; if (MISS[o.n]) { neden(X, MISS[o.n][0], d); yaz(X, { miss: MISS[o.n][1] }); } else if (o.h === 'neden.gizli') neden(X, 'gizli', d); };

  E.ekle({
    soru: [
      [5, X => X.S.dur || X.S.ara ? null : kosuSoru(X)],
      [7, X => { const o = X.S.dur || X.S.ara || X.E.not.some(n => n.konu === 'saatsiz') ? null : sozlu(X.A).find(o => !o.say && X.A.now - o.at > AY.kayitSa * HR && X.d - o.d < 7 && !sorular(X, 'gun.kayit.esit').some(s => s.r === o.d)); return o ? { q: 'gun.kayit.esit', tur: 'kosu', v: { kosu: o.d } } : null; }],
      [10, X => X.S.dur || X.S.ara ? null : dunSoru(X)],
    ],
    sec: {
      ...Object.fromEntries(NASIL.map(q => [q, nasil])),
      'kosu.neden': (X, o) => { const ne = o.n < 50 ? NE[o.n] : ['heat', 'hill', 'uydum'][o.n - 50]; if (ne) { reason(X, ne); return ucuncu(X, ne) || undefined; } },
      'kosu.yarim': (X, o) => { const b = bilgi(X); if (o.n && b && b.p) olay(X, 'tam', { r: b.r.id, km: b.p.km }); },
      'kosu.yarim.neden': (X, o) => { const ne = [null, 'tired', 'stitch', null, 'unk'][o.n]; if (ne) reason(X, ne); },
      'gun.kostum': (X, o, K) => { kostum(X, K).e = [3, 5, 7, 9][o.n]; },
      'gun.kayit.esit': (X, o, K) => { const y = X.E.olay.find(y => y.ne === 'kostum' && y.d === K.v.kosu); if (!y) return; if (!o.n) { y.say = 'saatsiz'; X.E.not.push({ konu: 'saatsiz', deger: 1, d: X.d }); } else if (o.n === 1) y.say = 'saatte'; else X.E.olay = X.E.olay.filter(z => z !== y); },
      'dun.neden': dunSec, 'dun.neden.ek': dunSec,
    },
    gir: {
      'gun.kostum': (X, K) => { kostum(X, K); },
    },
    dugme: {
      'kosu.neden': (X, L, ek) => { const b = bilgi(X), e = b && C.etkenOf(X.A, b.r) || '', kolay = b ? b.on.slice(-12).filter(x => x.v > 0).map(x => x.v).sort((a, c) => a - c) : [], v = kolay[kolay.length >> 1]; const i = /sıcak/.test(e) ? 0 : /yokuş/.test(e) ? 1 : b && kolay.length >= 5 && !b.sert && Math.abs(b.r.v / v - 1) >= AY.uydum ? 2 : -1; return i < 0 ? L : [...L.slice(0, -1), ek[i], L.at(-1)]; },
    },
    soz: {
      'kosu.nasil': X => { const b = bilgi(X); return !b || b.cd ? [1, 2, 3, 4, 7] : b.p && Math.abs(b.km / b.p.km - 1) < 0.1 ? null : [0, 1, 2, 3, 4, 5, 7, 8]; },
      'kosu.nasil.sert': X => { const b = bilgi(X); return b && b.cd ? [0, 1, 3, 4] : null; },
      'kosu.nasil.fazla': X => { const b = bilgi(X); return b && b.cd ? [1] : null; },
      'kosu.nasil.uzun': X => { const b = bilgi(X); if (!b) return null; const L = b.on.filter(x => X.d - C.lday(x.t) < 56).map(b.uz), hf = b.on.filter(x => C.lday(x.t) >= b.k - C.dowOf(b.k)).map(b.uz); return [0, 2, 3, ...(hf.every(x => x < b.km) ? [1] : []), ...(b.km >= 0.95 * Math.max(0, ...L) ? [4] : [])]; },
      'gun.kostum.son': X => X.h >= 17 ? null : [0, 2, 3],
      'gun.kostum.zor': X => (hedefGun(X.E.k) ?? X.d) === X.d ? null : [0],
      'kosu.iyi': X => { const b = bilgi(X); return b && b.cd ? [0, 1, 2, 5, 6] : null; }, 'kosu.zor.beklenen': X => { const b = bilgi(X); return b && b.cd ? [0, 2, 3] : null; },
    },
    veri: {
      ...Object.fromEntries(NASIL.map(q => [q, X => { const b = bilgi(X); return b ? { kmDeg: b.km, tur: b.uzun ? 'long' : b.sert ? 'thr' : 'easy' } : {}; }])),
      'kosu.yarim': X => { const b = bilgi(X); return b ? { km: KM(b.km) } : {}; },
    },
    // Kayıt gelince söylenen koşunun zorluğu ona geçer ve söz silinir
    bak: [X => { for (const o of [...X.E.olay]) if (o.ne === 'kostum' && kayitli(X.A, o.d)) { const r = kosular(X.A).filter(r => C.lday(r.t) === o.d).at(-1); if (r && o.e && !+(X.J['run' + r.id] || {}).effort) X.J['run' + r.id] = { ...X.J['run' + r.id], effort: String(o.e), chat: 1, gun: X.d }; X.E.olay = X.E.olay.filter(y => y !== o); } }],
  });
  Object.assign(E, { planGun, sozlu, tam, kostum, neden, bilgi, hedefGun });
  if (typeof module !== 'undefined') module.exports = E;
})(this);

// Bir koşu o gün koşulmazsa haftada gerçekte ne değişir? Uygulamanın kendi takvimiyle, koşu her uygun güne tek tek konarak hesaplanır.
// Dönen günler en az zararlıdan başlar; b: neyi değiştirdiği, derece: 'bedava' | 'kucuk' | 'boz'. Karar burada verilmez.
(function (root) {
  const E0 = root.EKIP, { hata } = E0 ? E0.ortak : require('./ortak.js'), HR = 36e5, SERT = ['thr', 'int', 'spd'], HARD = [...SERT, 'long'];
  const AGIR = ['sayi', 'yabanci', 'uzunara', 'eksilir', 'biri'], pzt = (C, d) => d - C.dowOf(d);
  const dizi = cal => Object.fromEntries(cal.days.filter(x => x.si != null).map(x => [x.si, x.d]));
  // Bu hafta m'deki günlerde koşulmuş sayılınca gelecek hafta
  function sonraki(C, A, P, m, mon) {
    const v = C.dayStart(A.now), L = Object.entries(m).map(([i, d]) => ({ d, k: P.ses[i].k, km: P.ses[i].km || 5, t: C.dayStart(C.ldayT(d)) + 15 * HR }));
    const S = C.snapAt(C.ekli(C.sozlu(A), L), C.ldayT(mon + 7) + 8 * HR), P2 = C.weekPlan(S), c = C.calendar(S, P2).days, D = c.filter(x => x.si != null), ilk = k => (D.find(k) || {}).d ?? null;
    return { D, P: P2, S, n: D.length, ilk: ilk(() => true), sert: ilk(x => SERT.includes(x.k)), uzun: ilk(x => x.k === 'long') };
  }
  // o: {d: koşunun günü (yoksa bugün), enErken: sert ve uzun koşu için ilk gün, kotu: d => bool (havası uymayan gün), ref: haftanın ilk dizilimi {i0: gün}}
  function hesap(C, A, o = {}) {
    const today = C.lday(A.now), gun = o.d ?? today, P = C.weekPlan(A), cal = C.calendar(A, P), y = cal.days.find(x => x.d === gun && x.si != null); if (!y || pzt(C, gun) !== pzt(C, today)) return null;
    const mon = pzt(C, today), si = y.si, s = P.ses[si], n = A.wkN, dows = cal.habit.dows, m0 = dizi(cal), EY = C.eir.etki(A), kapali = d => !!(EY.kapali && EY.kapali(d, C.dowOf(d))) || EY.bos.includes(d);
    // ilk dizilim esas kalır: yarın her akşam yeniden bedava görünmesin
    const ref = {}; for (const i in m0) { const r = o.ref && o.ref[P.ses[i].i0]; ref[i] = r != null ? r : m0[i]; }
    const son = Math.max(-1, ...A.runs.filter(r => r.t <= A.now).map(r => C.lday(r.t))), sinir = (C.araEtki(A, A.now).rows.find(x => x.k === 'pv') || { z: [6] }).z[0], refN = sonraki(C, A, P, ref, mon), hard = HARD.includes(s.k);
    const aralar = (m, N) => { const z = [...(son < 0 ? [] : [son]), ...Object.values(m).sort((a, b) => a - b), ...(N.ilk != null ? [N.ilk] : [mon + 14])]; return Math.max(0, ...z.slice(1).map((q, i) => q - z[i])); }, yan = m => { const z = [son, ...Object.values(m).sort((a, b) => a - b)]; return z.slice(1).filter((q, i) => q - z[i] === 1).length; };
    const a0 = aralar(ref, refN), ilkSira = Object.keys(ref).length;
    function bak(m, d) {
      const b = [], N = sonraki(C, A, P, m, mon), a1 = aralar(m, N), oteki = Object.keys(m).filter(i => +i !== si && m[i] !== ref[i]);
      if (Object.keys(m).length < ilkSira) b.push('sayi'); if (oteki.some(i => !dows[C.dowOf(m[i])] && dows[C.dowOf(ref[i])])) b.push('yabanci'); if (d != null && !dows[C.dowOf(d)] && cal.habit.n >= 6) b.push('sor');
      if (EY.biri != null && oteki.some(i => C.dowOf(ref[i]) === EY.biri)) b.push('biri'); // biriyle koşulan gün yerinden oynamaz
      if (a1 > sinir && a1 > a0) b.push('uzunara'); if (yan(m) > yan(ref)) b.push('artarda');
      if (N.n < refN.n) b.push('eksilir'); else if (refN.sert != null && (N.sert ?? 1e9) > refN.sert || refN.uzun != null && (N.uzun ?? 1e9) > refN.uzun) b.push('kayar'); if (oteki.length) b.push('oteki');
      return { d, m, b, ara: a1, oteki: oteki.map(Number) };
    }
    const derece = x => x.b.some(q => AGIR.includes(q)) ? 'boz' : x.b.some(q => q !== 'sor') ? 'kucuk' : 'bedava', L = [];
    for (let d = today; d < mon + 7; d++) {
      if (d === gun || kapali(d) || o.kotu && o.kotu(d) || hard && o.enErken && d < o.enErken || d === today && (o.bugunYok || A.runs.some(r => r.t <= A.now && C.lday(r.t) === d))) continue;
      const c = C.calendar(A, P, { bos: [gun], zor: { si, d } }), m = dizi(c); if (m[si] !== d) continue; const x = bak(m, d); x.derece = derece(x); L.push(x);
    }
    L.sort((a, b) => a.b.filter(q => AGIR.includes(q)).length - b.b.filter(q => AGIR.includes(q)).length || a.b.length - b.b.length || a.d - b.d);
    // haftada bozmayan gün kalmadıysa pazartesi ya da salı: gelecek haftanın dizilimi hiç değişmeden sığmalı, koşucu o gün koşmuş olmalı
    if (!L.some(x => x.derece !== 'boz')) for (const d of [mon + 7, mon + 8]) {
      if (!dows[C.dowOf(d)] || o.kotu && o.kotu(d) || EY.kapali && EY.kapali(d, C.dowOf(d))) continue; const Z = [...refN.D.map(x => ({ d: x.d, k: x.k })), ...Object.keys(m0).filter(i => +i !== si).map(i => ({ d: m0[i], k: P.ses[i].k })), ...(son < 0 ? [] : [{ d: son, k: 'easy' }])];
      if (!Z.every(x => { const f = Math.abs(x.d - d), q = SERT.includes(s.k) && SERT.includes(x.k); return f && !(hard && HARD.includes(x.k) && f < (q ? 3 : 2)) && !(n <= 4 && f === 1 && (hard || HARD.includes(x.k))); })) continue;
      const on = Math.max(son, ...Object.keys(m0).filter(i => +i !== si).map(i => m0[i]), 0), ara = d - on; if (ara > sinir && refN.ilk != null && ara > refN.ilk - on) continue;
      L.push({ d, hafta: 1, b: ['tasindi'], derece: 'kucuk', m: m0, ara, oteki: [] }); break;
    }
    if (n >= 5 && !hard) for (const x of L) if (x.derece === 'boz') x.derece = 'kucuk'; // haftada 5 koşanda tek kolay koşunun kaçması haftayı bozmaz
    const oteki = P.ses.map((q, i) => ({ q, i })).filter(({ q, i }) => i !== si && !q.opt && !q.ek).sort((a, b) => !!a.q.done - !!b.q.done || HARD.includes(b.q.k) - HARD.includes(a.q.k) || (b.q.k === 'long') - (a.q.k === 'long'))[0];
    const uygun = L.filter(x => x.derece !== 'boz').sort((a, b) => a.b.filter(q => q !== 'sor').length - b.b.filter(q => q !== 'sor').length || a.b.length - b.b.length || a.d - b.d);
    return { gun, si, i0: s.i0, s, k: s.k, km: s.km, P, cal, dows, ref, m0, refN, mon, L, uygun, en: uygun[0] || null, derece: uygun[0] ? uygun[0].derece : n >= 5 && !hard ? 'kucuk' : 'boz', yarin: L.find(x => x.d === today + 1) || null, sinir, son, oteki: oteki ? { k: oteki.q.k, i: oteki.i, d: m0[oteki.i], yapildi: !!oteki.q.done } : null, refI: Object.fromEntries(Object.keys(ref).map(i => [P.ses[i].i0, ref[i]])) };
  }
  const api = { hesap, sonraki, HARD, SERT, pzt, dizi };
  if (typeof module !== 'undefined') module.exports = api; else E0.ertele = api;
})(this);

// Tanışma ve pazar sorusu. S.eirTan = {d, yol: 'hizli' | 'yavas', kalan: [sorulmayanlar 1-5], sonra: ilk sorulabilecek gün, eski: var olan kullanıcı, dk: durmadan koşabildiği dakika}.
// Cevaplar nota yazılır (S.eir.not): istek, hafta (degisken), engel, sev, sakat. Haftası değişenin boş günleri: konu 'pazar' {hf, gunler}.
(function (root) {
  const E = root.EKIP ? root.EKIP.eir : require('./eir.js'), { GUN, say: SAY, liste, buyuk } = root.EKIP ? root.EKIP.eirEk : require('./eir-ek.js'), { AY, olay, olaylar, sorular, sorali, kosular } = E, SERT = ['thr', 'int', 'spd'], T = AY.tanis; let C = null;
  E.kurunca(c => { C = c; });
  const notYaz = (X, konu, deger, ek = {}) => { X.E.not = X.E.not.filter(n => n.konu !== konu); X.E.not.push({ konu, deger, d: X.d, ...ek }); }, dn = (X, konu) => (E.not(X, konu) || {}).deger;
  // ---- Açılış ----
  function acilis(X) {
    const A = X.A, R = kosular(A); if (!R.length) return 'tanis.ac.bos'; if (!R.some(r => A.perf[r.id]?.hr > 0)) return 'tanis.ac.nabizsiz'; const h = r => r.wx || {};
    return R.some(r => h(r).temperature <= 5) && R.some(r => h(r).precip >= 0.5) ? 'tanis.ac.eski' : 'tanis.ac';
  }
  // Pencere kendiliğinden bir kez açılır; durdurmada, arada ve gece biten koşudan hemen sonra beklenir
  const tanisAc = A => { const X = E.ctx(A); return A.prefs.eirTan || X.S.dur || X.S.ara || C.gecBitti(A) || X.E.k && X.E.k.d === X.d && !X.E.k.bit && X.E.k.yol.length ? null : acilis(X); };
  const baslat = X => { X.S.eirTan = { d: X.d, yol: 'yavas', kalan: [1, 2, 3, 4, 5].filter(i => !(i === 1 && X.S.goalT)), sonra: X.d + T.aralik, ...((X.A.adv || []).length > 3 && { eski: 1 }) }; };
  const oldu = (X, i) => { const t = X.S.eirTan; if (t) t.kalan = (t.kalan || []).filter(k => k !== i); };
  const ISTEK = ['hiz', 'uzun', 'saglik', 'kafa', 'yaris'], ENGEL = ['vakit', 'yorgun', 'usen', 'agri', 'pek'], SEV = ['uzun', 'hizli', 'fartlek', 'fark'], DK = [10, 10, 20, 30];
  // Haftanın düzeni değişince eski düzenin günleri kalkar
  function haftaYaz(X, deger) {
    notYaz(X, 'hafta', deger); oldu(X, 2); if (deger !== 'degisken') X.E.not = X.E.not.filter(n => n.konu !== 'pazar');
    if (deger === 'gunluk') X.E.olay = X.E.olay.filter(o => !(o.ne === 'tasi' && o.yeni >= X.d || o.ne === 'bos' && o.d > X.d));
  }
  const cevap = {
    1: (X, n) => notYaz(X, 'istek', ISTEK[n]), 2: (X, n) => haftaYaz(X, ['ayni', 'degisken', 'degisken', 'gunluk'][n]), 3: (X, n) => { notYaz(X, 'engel', ENGEL[n]); if (ENGEL[n] === 'agri' && !dn(X, 'sakat')) notYaz(X, 'sakat', 'agri'); },
    4: (X, n) => notYaz(X, 'sev', SEV[n]), 5: (X, n) => notYaz(X, 'sakat', ['yok', 'gecti', 'suruyor'][n]),
  };
  const yaz = i => (X, o) => { cevap[i](X, o.n); oldu(X, i); }, hep = (L, f) => Object.fromEntries(L.map(q => [q, f])), AC = ['', '.nabizsiz', '.bos', '.eski'].map(a => 'tanis.ac' + a), IKI = ['hiz', 'uzun', 'saglik', 'kafa', 'yaris'].map(a => 'tanis.2.' + a), UC = ['tanis.3', 'tanis.3.degisen', 'tanis.3.gunluk'], DORT = ['', '.usen', '.agri', '.pek'].map(a => 'tanis.4' + a);
  const dkYaz = (X, o) => { if (X.S.eirTan) X.S.eirTan.dk = DK[o.n]; };

  // ---- Zamana yayılan sorular ----
  function yavasSoru(X) {
    const t = X.S.eirTan; if (!t || !t.kalan || !t.kalan.length || X.h >= 14 || X.d < t.sonra) return null; const i = t.kalan[0]; if (i === 4 && t.dk && X.d - t.d < 30) return null;
    if (i === 1 && X.S.goalT) { oldu(X, 1); return yavasSoru(X); } return { q: 'tanis.y' + i, tur: 'olagan', grup: 'tanis' };
  }
  const yGir = i => X => { oldu(X, i); X.S.eirTan.sonra = X.d + (i === 4 ? 2 : T.aralik); };

  // ---- Kheiron ----
  function ozet(X) {
    const P = C.weekPlan(X.A), D = C.calendar(X.A, P).days.filter(y => y.si != null && !P.ses[y.si].opt), kol = D.filter(y => !C.HARD.includes(y.k)).length, L = [...(kol ? [SAY(kol) + ' kolay koşu'] : []), ...D.filter(y => C.HARD.includes(y.k)).map(y => GUN[y.dow] + ' günü ' + (y.k === 'long' ? 'uzun' : 'sert') + ' bir koşu')];
    return L.length ? liste(L) + ' var' : null;
  }
  E.NIYET.tanis = (X, K) => {
    const t = X.S.eirTan || {}, cev = K.yol.length > 1; if (!kosular(X.A).length) return E.kartKoy(X, 'k.tanis.bos', {}); if (t.eski) return cev ? E.kartKoy(X, 'k.tanis.eski', {}) : null;
    if (dn(X, 'hafta') === 'degisken') return E.kartKoy(X, 'k.tanis.degisen', {}); if (dn(X, 'hafta') === 'gunluk') return E.kartKoy(X, 'k.tanis.gunluk', {}); const h = t.yol === 'hizli' && ozet(X); return E.kartKoy(X, h ? 'k.tanis.gecmis' : 'k.tanis.yavas', { haftaOzet: h });
  };
  const bitir = (X, K) => { K.niyet = { ne: 'tanis' }; };

  // ---- Pazar: gelecek haftanın boş günleri ----
  const degisken = X => dn(X, 'hafta') === 'degisken', hedef = X => E.pzt(X.d) + (C.dowOf(X.d) === 6 ? 7 : 0), haftaNot = (X, hf) => X.E.not.find(n => n.konu === 'pazar' && n.hf === hf);
  function pazarSoru(X) {
    const w = C.dowOf(X.d); if (!degisken(X) || haftaNot(X, hedef(X))) return null; if (w === 6 ? X.h < T.pazarSa : !(w === 0 && X.h < 14)) return null; if (sorular(X, 'pazar', 6).length >= 2) return null;
    if (w === 6) { const a = E.havaBugun(X) && E.aksamSoru(X); if (a && !sorular(X, a.q, 1).length) return null; } return { q: 'pazar', tur: 'pazar' };
  }
  const pazarYaz = (X, K, gunler) => { const hf = hedef(X); X.E.not = X.E.not.filter(n => !(n.konu === 'pazar' && (n.hf === hf || n.hf < hf - 7))); X.E.not.push({ konu: 'pazar', hf, gunler: [...gunler].sort((a, b) => a - b), d: X.d }); };
  E.NIYET.pazar = X => {
    const hf = hedef(X), A0 = C.sozlu(X.A), A = hf > X.d ? C.snapAt(A0, C.ldayT(hf) + 8 * 36e5) : A0, P = C.weekPlan(A), D = C.calendar(A, P).days.filter(y => y.si != null && y.d >= hf && y.d < hf + 7 && !P.ses[y.si].opt), n = P.ses.filter(s => !s.opt && !s.done).length, g = haftaNot(X, hf).gunler.length; if (!D.length) return null;
    const uz = D.find(y => y.k === 'long'); if (D.length < n && uz) return E.kartKoy(X, 'k.pazar.az', { n: SAY(g), az: SAY(D.length) }); const en = uz || D.reduce((a, y) => P.ses[y.si].km > P.ses[a.si].km ? y : a);
    if (D.length === 1 && !uz) return null; // tek koşuda "en uzunu" denmez, plan zaten görünür
    return E.kartKoy(X, 'k.pazar', { gunListe: liste(D.map(y => GUN[y.dow])), uzunGun: GUN[en.dow], uz: uz ? 1 : 0 });
  };
  const gunDug = (X, L, ek, K) => [...GUN.map((g, w) => ({ y: buyuk(g), n: 10 + w, on: (K.v.gs || []).includes(w) ? 1 : 0, w, ad: 'gs' })).filter(o => C.dowOf(X.d) === 6 || o.w >= C.dowOf(X.d)), ...((K.v.gs || []).length ? [{ y: 'Tamam', n: 0, h: 'pazar.tamam' }] : []), ...L.filter(o => o.n === 2 || o.n === 1 && haftaNot(X, hedef(X) - 7))];

  E.ekle({
    soru: [
      [4.2, X => dn(X, 'sakat') === 'suruyor' && !X.S.dur && !X.S.ara && X.h < 14 && E.not(X, 'sakat').d < X.d && !sorular(X, 'agri.eski').length ? { q: 'agri.eski', tur: 'saglik' } : null],
      [9.7, pazarSoru], [14, yavasSoru],
      [14.1, X => { const t = X.S.eirTan; return t && t.yol === 'hizli' && X.d > t.d && !sorular(X, 'tanis.siklik').length && X.d - t.d <= 7 ? { q: 'tanis.siklik', tur: 'olagan', grup: 'tanis' } : null; }],
    ],
    sus: [X => !X.S.eirTan || X.S.eirTan.d === X.d ? /^(hasta|agri|dur|hava)\./ : null], // tanışma günü ve pencere açılana kadar başka soru yok
    etki: [(x, A, d) => {
      const S = A.prefs, t = S.eirTan, N = S.eir && S.eir.not || [], s = N.find(n => n.konu === 'sakat'); if (s && s.deger === 'suruyor' && !(S.eir.soru || []).some(q => q.q === 'agri.eski' && q.a != null) && d < s.d + 7) x.sertten = Math.max(x.sertten, s.d + 7);
      if (t && t.dk && t.dk < 30 && A.runs.filter(r => r.t <= A.now).length < 4) x.tavan = Math.min(x.tavan || 1e9, t.dk);
      const P = N.filter(n => n.konu === 'pazar'); if (!P.length) return; const once = x.kapali; x.kapali = (g, w) => { const n = P.find(n => n.hf === E.pzt(g)); return !!n && !n.gunler.includes(w) || !!(once && once(g, w)); };
      const h0 = x.hafta; x.hafta = (ses, o, kolay) => { let n = h0 ? h0(ses, o, kolay) || 0 : 0; const y = P.find(n => n.hf === E.pzt(d)); if (y && !y.gunler.length) for (const s of ses.filter(s => !s.done)) { ses.splice(ses.indexOf(s), 1); n++; } return n; };
    }],
    sec: {
      ...hep(AC, (X, o) => { baslat(X); if (!o.n) { X.S.eirTan.yol = 'hizli'; if (X.S.goalT) return 'tanis.y2'; } else if (!kosular(X.A).length) return 'tanis.yavas.bos'; }),
      'tanis.1': yaz(1), ...hep(IKI, yaz(2)), ...hep(UC, (X, o) => { yaz(3)(X, o); if (!kosular(X.A).length) { oldu(X, 4); return 'tanis.4.bos'; } }), ...hep(DORT, yaz(4)), 'tanis.4.bos': dkYaz, 'tanis.5': yaz(5), 'tanis.yavas.bos': dkYaz,
      'tanis.y1': yaz(1), 'tanis.y2': (X, o, K) => { yaz(2)(X, o); if (/^tanis\.ac/.test(K.ilk)) return ['tanis.3', 'tanis.3.degisen', 'tanis.3.degisen', 'tanis.3.gunluk'][o.n]; }, 'tanis.y3': yaz(3), 'tanis.y4': yaz(4), 'tanis.y5': yaz(5),
      'pazar': (X, o, K) => { pazarYaz(X, K, o.n === 0 ? K.v.gs : o.n === 1 ? haftaNot(X, hedef(X) - 7).gunler : []); if (o.n < 2) K.niyet = { ne: 'pazar' }; },
    },
    gir: {
      ...hep(['tanis.son', 'tanis.son.sakat', 'tanis.yavas', 'tanis.yavas.bos.son'], bitir), 'tanis.birak': (X, K) => { const t = X.S.eirTan; if (t) { t.yol = 'yavas'; t.sonra = X.d + 2; } bitir(X, K); },
      ...Object.fromEntries([1, 3, 4, 5].map(i => ['tanis.y' + i, yGir(i)])), 'tanis.y2': (X, K) => { if (!/^tanis\.ac/.test(K.ilk)) yGir(2)(X); },
    },
    soz: { 'k.pazar': (X, v) => v.uz ? null : [1] },
    dugme: { 'pazar': gunDug },
    // seçim yapılmadan kapanan tanışma "Yavaş yavaş" sayılır; ortasında kapanan verilen cevaplarla sürer
    bitir: [(X, K) => { if (!/^tanis\.ac/.test(K.ilk)) return; if (!X.S.eirTan) baslat(X); else if (!K.niyet) { X.S.eirTan.yol = X.S.eirTan.kalan.length ? 'yavas' : X.S.eirTan.yol; X.S.eirTan.sonra = X.d + 2; if (E.NIYET.tanis(X, K)) K.kh = 1; } }],
  });
  // Boş defterdeki "Birkaç şey anlatayım": hızlı yol, açılış sözü olmadan
  function anlat(A) { const X = E.ctx(A); baslat(X); X.S.eirTan.yol = 'hizli'; E.basla(X, X.S.goalT ? 'tanis.y2' : 'tanis.1', { yer: 'p' }).ilk = 'tanis.ac'; }
  // Pazar 19:00 bildirimi: haftası değişene; i gün sonrası
  const pazarBildirim = (A, i) => { const X = E.ctx(A), d = X.d + i; if (!degisken(X) || X.S.eirBil === 0 || C.dowOf(d) !== 6 || haftaNot(X, E.pzt(d) + 7) || X.S.dur || X.S.ara) return null; const K = { q: 'pazar', si: E.sozSec({ ...X, E: { ...X.E, soz: { ...X.E.soz } } }, 'pazar', {}), v: {} }; return { sa: T.pazarSa, metin: E.metin(K), si: K.si, d }; };
  // Pencerede "Atla" yerine: "Sonra devam edelim"
  function birak(A) { const X = E.ctx(A), K = X.E.k; if (!K || K.bit) return; K.yol.push([K.q, -1, E.SOZ['ay.sonra'].s[0]]); if (!X.S.eirTan) baslat(X); E.gec(X, K, 'tanis.birak'); }
  Object.assign(E, { tanisAc, pazarBildirim, tanisBirak: birak, anlat, notYaz, haftaYaz });
  if (typeof module !== 'undefined') module.exports = E;
})(this);

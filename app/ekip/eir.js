// Eir'in sohbeti. Sorar, dinler, yazar; planı değiştirmez. Yazdıklarından planı ilgilendireni coach.js okur, kararı Kheiron kendi kartında söyler.
// Kayıt: S.eir = {not: defter, olay: günlük olaylar, soz: hangi söz sırada, soru: sorulanlar, k: bugünkü konuşma, kart: Kheiron'un kartı}; S.dur, S.durSon: sağlık durdurması.
// Her konu kendi dosyasında ekle() ile sorusunu, düğmesinin ne yazdığını ve koşulunu verir; sözler ve düğmeler eir-soz.js'tedir.
(function (root) {
  const E0 = root.EKIP, AY = (E0 ? E0.ayar : require('./ayar.js')).eir, { S: SOZ } = E0 ? E0.eirSoz : require('./eir-soz.js'), { doldur } = E0 ? E0.eirEk : require('./eir-ek.js'), { hata } = E0 ? E0.ortak : require('./ortak.js');
  const DAY = 864e5, HR = 36e5;
  let C = null; // coach.js'in işlevleri; dosya yüklenirken kur() ile gelir
  // soru: [sıra, X => {q, tur, v} | null]; sec[durum](X, düğme): düğmenin yazdığı; gir[durum](X): söz söylenirken yazılan; yon[durum](X): yerine geçen durum;
  // soz[durum](X): söylenebilecek sözlerin sırası; dugme[durum](X, liste): koşullu düğmeler; veri[durum](X): yer tutucular; kart: Kheiron'un kendiliğinden kartları; bitir: konuşma bitince
  const P = { soru: [], sec: {}, gir: {}, yon: {}, soz: {}, dugme: {}, veri: {}, kart: [], bitir: [], bak: [], etki: [], sus: [] };
  const ekle = m => { for (const k in m) Array.isArray(P[k]) ? P[k].push(...m[k]) : Object.assign(P[k], m[k]); P.soru.sort((a, b) => a[0] - b[0]); P.kart.sort((a, b) => a[0] - b[0]); };
  const BOS = () => ({ not: [], olay: [], soz: {}, soru: [], k: null, kart: null });

  // ---- Bağlam: d gün, h günün saati (gece yarısından sonrası 24 ve üstü) ----
  function ctx(A) { const S = A.prefs; const e = S.eir = S.eir || {}, b = BOS(); for (const k in b) if (e[k] === undefined) e[k] = b[k]; S.journal = S.journal || {}; return { A, S, E: S.eir, J: S.journal, d: C.lday(A.now), h: (A.now - C.dayStart(A.now)) / HR }; }
  const gun = (X, k = X.d) => X.J['day' + k] || {};
  function yaz(X, o, k = X.d) { const y = { ...gun(X, k), ...o }; for (const q in y) if (y[q] == null) delete y[q]; if (Object.keys(y).length) X.J['day' + k] = y; else delete X.J['day' + k]; }
  const olay = (X, ne, o = {}) => { const y = { ne, d: X.d, ...o }; X.E.olay.push(y); return y; }, olaylar = (X, ne, son = 1e9) => X.E.olay.filter(o => o.ne === ne && X.d - o.d < son);
  // sorulmuş sorular; ad düz ad ya da düzenli ifade
  const sorular = (X, ad, son = 1e9) => X.E.soru.filter(s => X.d - s.d < son && (typeof ad === 'string' ? s.q === ad : ad.test(s.q))), sorali = (X, ad) => { const s = sorular(X, ad).at(-1); return s ? X.d - s.d : 1e9; };
  const not = (X, konu, f = () => true) => X.E.not.filter(n => n.konu === konu && f(n)).at(-1) || null; // defterdeki son not
  const kosular = A => A.runs.filter(r => r.t <= A.now && !C.isPart(A, r));

  // ---- Söz: durumun sözleri karıştırılıp sırayla kullanılır, hepsi bitmeden yinelenmez, yeni turun ilki eskisinin sonuncusu olmaz ----
  const kar = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  function tur(ad, n, t) { let h = kar(ad + t); const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = (h >>> 8) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function sirada(ad, n, i) { const t = Math.floor(i / n), a = tur(ad, n, t); if (t && n > 1 && a[0] === sirada(ad, n, t * n - 1)) [a[0], a[1]] = [a[1], a[0]]; return a[i % n]; }
  const ACILIS = [/geçmiş olsun/i, /hoş geldin/i, /iyi oldu/i];
  const dolu = (s, v) => { try { return doldur(v)(s); } catch (e) { return null; } };
  function sozSec(X, q, v, K) {
    const L = SOZ[q].s, izin = P.soz[q] && P.soz[q](X, v), n = X.E.soz[q] || 0, dedi = (K && K.ac) || [];
    const uy = (i, acSerbest) => (!izin || izin.includes(i)) && dolu(L[i], v) != null && (acSerbest || !ACILIS.some((r, j) => dedi.includes(j) && r.test(L[i])));
    for (const serbest of [0, 1]) for (let j = 0; j < 2 * L.length; j++) { const i = sirada(q, L.length, n + j); if (uy(i, serbest)) { X.E.soz[q] = n + j + 1; if (K) K.ac = [...dedi, ...ACILIS.map((r, k) => r.test(L[i]) ? k : -1).filter(k => k >= 0)]; return i; } }
    hata('eir ' + q, 'söylenecek söz yok'); return 0;
  }
  const metin = K => (dolu(SOZ[K.q].s[K.si], K.v) || '') + (K.q === 'k.boz.defter' ? ' ' + K.v.devam : ''); // defterden hatırlatma, ardından neyi bozduğu
  // Durumun düğmeleri: {y yazı, h gittiği durum, n sırası}. {} içi dolmayan düğme (gün yoksa) çıkmaz
  function dugmeler(X, K) {
    const x = SOZ[K.q]; let L = (x.c || []).map(([y, h], n) => ({ y, h, n })); if (P.dugme[K.q]) L = P.dugme[K.q](X, L, (x.ek || []).map(([y, h], n) => ({ y, h, n: 50 + n })), K);
    return L.map(o => ({ ...o, y: dolu(o.y, K.v) })).filter(o => o.y != null);
  }

  // ---- Konuşma ----
  // Bir duruma geçer: koşulu başka duruma yolluyorsa oraya, sözünü seçer, yazacağını yazar
  function gec(X, K, q) {
    for (let i = 0; i < 9; i++) { const y = P.yon[q] && P.yon[q](X, K); if (!y || y === q) break; q = y; }
    K.v = { ...K.v, ...(P.veri[q] && P.veri[q](X, K)) }; K.q = q; K.si = sozSec(X, q, K.v, K); K.t = X.A.now; if (P.gir[q]) P.gir[q](X, K);
    if (!dugmeler(X, K).length) bitti(X, K);
    return K;
  }
  function bitti(X, K) { if (K.bit) return; K.bit = 1; for (const f of P.bitir) f(X, K); }
  // Konuşmadan önceki hâl: [Değiştir] deyince geri yüklenir
  const SAKLA = ['dur', 'durSon', 'ara', 'yol', 'eirSaat', 'eirTan', 'eirSus', 'wkN'], kopya = o => o === undefined ? null : JSON.parse(JSON.stringify(o));
  const once = X => ({ s: Object.fromEntries(SAKLA.map(k => [k, kopya(X.S[k])])), j: Object.fromEntries(['day' + X.d, 'day' + (X.d - 1), ...kosular(X.A).slice(-3).map(r => 'run' + r.id)].map(k => [k, kopya(X.J[k])])), olay: kopya(X.E.olay), not: kopya(X.E.not), kart: kopya(X.E.kart) });
  function geriAl(X, o) { for (const k in o.s) if (o.s[k] == null) delete X.S[k]; else X.S[k] = o.s[k]; for (const k in o.j) if (o.j[k] == null) delete X.J[k]; else X.J[k] = o.j[k]; X.E.olay = o.olay; X.E.not = o.not; X.E.kart = o.kart; }
  // yer: 's' Eir'in satırı, 'p' penceresi. tur: 'saglik' | 'kosu' | 'gun' | 'neden' | 'olagan' | 'dugme' (koşucunun kendi açtığı)
  function basla(X, q, { yer = 's', tur = 'dugme', v = {}, kal, konu, si } = {}) {
    const K = X.E.k = { d: X.d, yer, tur, ilk: q, konu: konu || q, v, yol: [], t: X.A.now, once: once(X), ...(kal && { kal: 1 }) };
    if (tur !== 'dugme' && !kal) X.E.soru.push({ d: X.d, q, t: tur, ...(konu && { kn: konu }), ...(v.kosu && { r: v.kosu }), ...(v.w != null && { w: v.w }) });
    gec(X, K, q); if (si != null && K.q === q && dolu(SOZ[q].s[si], K.v) != null) K.si = si; if (tur === 'olagan' && K.bit) X.E.soru.at(-1).a = -1; return K; // düğmesiz söz cevapsız sayılmaz. si: bildirimde görünen söz, pencerede de aynısı
  }
  // Haftalık tavan: koşu, ağrı ve hastalık soruları dışında bütün sorular; cevapsızlar da sayılır
  const TAVAN = ['gun', 'neden', 'olagan'], hafta7 = X => X.E.soru.filter(s => X.d - s.d < 7 && TAVAN.includes(s.t)).length;
  // Olağan sorular (düzen, tanışma, sert gün, bacak, hafta, uyku, tanıma) Ayarlar'daki sıklığa uyar: az | dengeli | sik
  const SIK = ['az', 'dengeli', 'sik'], sik = X => X.S.eirSik || 'dengeli';
  function olaganIzin(X, s) {
    const L = X.E.soru.filter(y => y.t === 'olagan'), sus = L.slice(-3), se = sik(X), yavas = sus.length === 3 && sus.every(y => y.a == null) && se !== 'az', konu = s.konu || s.q; // üç cevapsızdan sonra seyrelir, cevap gelince döner
    if ((X.S.eirSus || []).includes(konu) || X.E.soru.some(y => y.d === X.d) || se === 'az' && !['duzen', 'tanis'].includes(s.grup) || api.silindi && api.silindi(X, s.q)) return false;
    if (L.filter(y => X.d - y.d < 7).length >= AY.sik[yavas ? SIK[SIK.indexOf(se) - 1] : se] || se === 'dengeli' && L.some(y => y.d === X.d - 1)) return false;
    return !L.some(y => (y.kn || y.q) === konu && X.d - y.d < (se === 'az' && s.grup === 'duzen' ? 14 : y.a == null ? 7 : 1));
  }
  // Bugünün sorusu. Aynı anda tek soru durur; gece soru yok (koşu günü sorusu kendi saatine bakar)
  const gece = X => X.h >= AY.gece[0] || X.h < AY.gece[1] || !!C.gecBitti(X.A);
  function aday(X, sart = () => true) {
    const sus = P.sus.map(f => f(X)).filter(Boolean); // ara hâli ve cevapsız kalan ara sorusu: yalnız izinli sorular
    for (const [p, f] of P.soru) { let s = null; try { s = f(X); } catch (e) { hata('eir soru ' + p, e); } if (!s || sus.some(y => y === 'saglik' ? !['saglik', 'hava'].includes(s.tur) || /^gun\./.test(s.q) : !y.test(s.q)) || X.S.dur && s.tur !== 'saglik' || s.tur !== 'saglik' && AY.kapali.some(q => s.q.startsWith(q)) || s.tur !== 'saglik' && s.tur !== 'hava' && olaylar(X, 'sorma', 7).length || TAVAN.includes(s.tur) && hafta7(X) >= AY.tavan || s.tur === 'olagan' && !olaganIzin(X, s)) continue; s.p = p; if ((s.gece || !gece(X)) && sart(s)) return s; }
    return null;
  }
  // Eir'in satırında şimdi ne var? Sorulan soru kayda geçer; dönen v.yazildi ise app.js ayarları saklar
  function goster(A) {
    const X = ctx(A); let K = X.E.k; if (K && K.d !== X.d) K = X.E.k = null;
    const surer = K && !K.bit && K.yol.length; let yeni = false;
    if (!surer) { const s = aday(X, s => !K || (K.bit ? (['saglik', 'kosu', 'pazar'].includes(s.tur) || s.hep) && s.q !== K.ilk && !sorular(X, s.q, 1).length : s.q !== K.ilk && s.p < (K.p ?? 1e9))); if (s) { K = basla(X, s.q, s); K.p = s.p; yeni = true; } }
    if (!K || K.gizli || !K.yol.length && !K.bit && K.tur !== 'dugme' && !K.kal && gece(X) && !yeni) return null;
    // penceredeki konuşma bitince satırda o gün kısa bir söz durur
    if (K.bit && K.yer === 'p' && K.yol.length) { if (K.kon == null) { K.kon = sozSec(X, 'satir.konustuk', { kh: K.kh }); yeni = true; } return { q: null, metin: SOZ['satir.konustuk'].s[K.kon], sec: [], ben: null, degistir: false, bit: true, yeni }; }
    return { ...gorun(X, K), yeni };
  }
  const gorun = (X, K) => { const L = K.bit ? [] : dugmeler(X, K); return { q: K.q, ilk: K.ilk, yer: K.yer, tur: K.tur, metin: metin(K), sec: L.map(o => ({ y: o.y, n: o.n, ...(o.on != null && { on: o.on }) })), ben: K.yol.map(y => y[2]).at(-1) || null, adim: K.yol.length, bit: !!K.bit, baska: K.yer === 'p' && !X.S.dur && !X.S.ara && !/^durum\./.test(K.q) && !L.some(o => o.h === 'durum.liste') && ['gun', 'neden'].includes(K.tur),
    atla: !K.bit && !K.kal && !!L.length, degistir: !!K.yol.length && !!K.once, birdaha: !K.bit && !K.yol.length && K.tur === 'olagan' }; };
  // Düğmeye basıldı. q: ekrandaki durum; ekran eskiyse hiçbir şey yazılmaz
  function cevapla(A, q, n) {
    const X = ctx(A), K = X.E.k; if (!K || K.d !== X.d || K.bit || K.q !== q) return null; const o = dugmeler(X, K).find(o => o.n === n); if (!o) return null;
    if (o.on != null) { K.v[o.ad] = o.on ? K.v[o.ad].filter(x => x !== o.w) : [...(K.v[o.ad] || []), o.w]; return gorun(X, K); } // çoklu seçim: gün düğmesi yanar ya da söner
    K.yol.push([q, n, o.y]); const s = X.E.soru.filter(s => s.d === X.d && s.q === K.ilk).at(-1); if (s && s.a == null) s.a = n; if (K.tur === 'gun') K.yer = 'p';
    if (P.sec[q]) { const h = P.sec[q](X, o, K); if (typeof h === 'string') o.h = h; }
    if (o.h) gec(X, K, o.h); else bitti(X, K);
    return gorun(X, K);
  }
  // Defterde düzeltilen cevap: düğmenin yazdığı yazılır, söz söylenmez
  function isle(X, q, o, K) { const h = P.sec[q] && P.sec[q](X, o, K), y = typeof h === 'string' ? h : o.h; if (P.gir[y]) P.gir[y](X, K); }
  function atla(A) { const X = ctx(A), K = X.E.k; if (!K) return; K.atla = 1; bitti(X, K); if (!K.yol.length) K.gizli = 1; } // cevap yazılmaz, soru cevapsız sayılır
  // "Bunu bir daha sorma": konu Ayarlar'dan geri açılana kadar gelmez, cevap verilmiş sayılır
  function birdaha(A) { const X = ctx(A), K = X.E.k; if (!K || K.bit || K.tur !== 'olagan') return; const s = X.E.soru.filter(s => s.d === X.d && s.q === K.ilk).at(-1); if (s && s.a == null) s.a = -1; X.S.eirSus = [...new Set([...(X.S.eirSus || []), K.konu])]; K.yol.push([K.q, -1, SOZ['ay.birdaha'].s[0]]); gec(X, K, 'ay.birdaha.tamam'); }
  function degistir(A) { const X = ctx(A), K = X.E.k; if (!K || !K.once || K.d !== X.d) return; const { ilk, yer, tur, v, once: o, p, konu } = K; geriAl(X, o); X.E.k = null; const s = X.E.soru.filter(s => s.d === X.d && s.q === ilk).at(-1); if (s) delete s.a; const y = X.E.k = { d: X.d, yer, tur, ilk, konu, v, yol: [], t: A.now, once: o, p }; gec(X, y, ilk); }

  const simdi = A => { const X = ctx(A); return X.E.k ? gorun(X, X.E.k) : { q: null, metin: '', sec: [] }; };
  const kapandi = A => { const X = ctx(A), K = X.E.k; if (api.sorKapandi(X)) return; if (K && !K.bit) { if (K.yol.length) K.yarim = 1; else K.gizli = 1; bitti(X, K); } }; // pencere kapandı: söylenen kadarı geçerlidir
  const kapanis = A => { const E = ctx(A).E, K = E.k; return SOZ[K && K.bit && K.kh ? 'ay.karar' : 'ay.kapat'].s[0]; };

  // ---- Günlük kaydının planın okuduğu hâli. Yalnız sıkılaştırır: susmak "geçti" değildir, yarıda kalan cevap tedbirli tarafa yazılır ----
  function gunluk(A, J) {
    const d = C.lday(A.now), N = { ...J }, g = k => N['day' + k] || {}, koy = (k, o) => { N['day' + k] = { ...g(k), ...o }; }, son = f => { for (let k = d - 1; k >= d - AY.sessiz; k--) if (f(g(k))) return k; return null; };
    const kostu = k => A.runs.some(r => r.t <= A.now && C.lday(r.t) > k && C.lday(r.t) < d);
    for (let k = d - AY.sessiz; k <= d; k++) { const b = g(k).belirsiz; if (b === 'hasta' && !g(k).ill) koy(k, { ill: 'down' }); if (b === 'agri' && !+g(k).pain) koy(k, { pain: '2' }); if (b === 'belki' && !g(k).ill) koy(k, { ill: 'up' }); }
    // hastalık: ateş, öksürük ya da midede cevap ya da kayıtlı koşu gelene kadar koşu yok; burun ve boğazda bir hafta kısa ve kolay
    const p = son(x => x.ill && x.belirsiz !== 'belki'), bos = !g(d).ill;
    if (p != null && g(p).ill === 'down' && !kostu(p)) for (let k = p + 1; k < d; k++) koy(k, { ill: 'down' });
    if (p != null && g(p).ill === 'up' && bos && d - p <= AY.burunGun) for (let k = p + 1; k <= d; k++) if (!g(k).ill) koy(k, { ill: 'up' });
    // topallatan ağrı: iki sabah üst üste "Geçti" ya da kayıtlı koşu gelene kadar koşu yok
    const t = son(x => +x.pain >= 3); if (t != null && !kostu(t)) { let z = 0, h = false; for (let k = t + 1; k <= d; k++) { const v = g(k).pain; if (v == null) continue; if (+v) h = true; else z++; } if (!h && z < 2) for (let k = t + 1; k <= d; k++) if (k === d || g(k).pain == null) koy(k, { pain: '3' }); }
    return N;
  }
  // Ağrılı günler: sorulmadan geçen günde hafif ağrı sürüyor sayılır (en çok sorma aralığı kadar)
  function agriDizi(J, d) {
    const g = k => J['day' + k] || {}, O = []; let L = null, bas = null;
    for (let k = d - 60; k <= d; k++) if (+g(k).pain > 0) { let acik = L != null && k - L <= 7; for (let j = (L ?? k) + 1; acik && j < k; j++) if (g(j).pain != null) acik = false; if (L == null || !(acik || k - L <= 2)) { bas = k; O.push({ bas: k, son: k, yer: null, buyuk: 0 }); } const o = O.at(-1); o.son = L = k; if (g(k).painYer) o.yer = g(k).painYer; o.buyuk = Math.max(o.buyuk, +g(k).pain); if (g(k).painGece != null) o.gece = +g(k).painGece; }
    return O;
  }
  const donen = O => { const s = O.at(-1); if (!s) return 0; const Y = O.filter(o => o.son > s.son - AY.donen[0]); return Math.max(...Y.map(a => Y.filter(o => !o.yer || !a.yer || o.yer === a.yer).length)); };
  // Uzayan (karar 12), dönen (karar 15) ve büyük ağrıdan sonra sert ve uzun koşunun yeniden yazılabileceği ilk gün
  function agriBekle(A, J, B) {
    const d = C.lday(A.now), O = agriDizi(J, d), s = O.at(-1); if (!s || d - s.son > 28) return null;
    const g = k => J['day' + k] || {}, K = kosular(A).map(r => C.lday(r.t)).filter(k => k > s.son), uzun = s.son - s.bas + 1 > AY.uzunAgri, don = donen(O) >= AY.donen[1], buyuk = O.filter(o => o.son >= d - 28 && o.buyuk >= 2).at(-1);
    let f = 0; if (uzun || don) f = s.son + (don ? AY.donen[2] : B.agri) + 1;
    if (don && d >= s.son + AY.donen[2] && !gecti(g, s.son + AY.donen[2], d)) { const k = [...Array(d - s.son).keys()].map(i => s.son + 1 + i).find(k => String(g(k).pain) === '0'); if (!(k != null && K.some(x => x >= k))) f = Math.max(f, d + 1); } // yedinci sabah "Geçti" denmeden sayaç bitmez
    if (uzun || don || buyuk === s) f = Math.max(f, K.length ? K[0] + 2 : d + 1); // dinlenen bacak ağrımayabilir: önce ağrısız bir kolay koşu
    return f > d ? { from: f, uzun, donen: don } : null;
  }
  const gecti = (g, a, b) => { for (let k = a; k <= b; k++) if (String(g(k).pain) === '0') return true; return false; };

  // ---- Planı ilgilendiren kayıtlar: coach.js haftayı kurarken okur ----
  function etki(A) { const S = A.prefs, x = { dur: S.dur || null, durSon: S.durSon || null, yok: !!S.dur, bos: [], sertten: 0, tercih: {} }; if (A.eirEk) A.eirEk(x); for (const f of P.etki) f(x, A, C.lday(A.now)); return x; }
  // Haftanın oturumlarını düzenler; kaldırılan sayısını döner
  function hafta(A, ses, o) {
    ses.forEach((s, i) => { s.i0 = i; }); const x = etki(A); let n = 0; const kolay = s => Object.assign(s, { was: s.k, k: 'easy', name: 'Kolay', text: o.kolay(s.km) }), acik = () => ses.filter(s => !s.done);
    if (x.yok) for (const s of acik()) { ses.splice(ses.indexOf(s), 1); n++; }
    if (x.durSon) for (const s of acik()) { if (s.k !== 'easy') kolay(s); if (x.durSon.kalan > 1 && o.dakika) { s.km = Math.min(s.km, Math.round(AY.durDk / o.dakika * 10) / 10); s.text = o.kolay(s.km); } }
    if (x.hafta) n += x.hafta(ses, o, kolay) || 0;
    return n;
  }
  // d: gün, w: haftanın günü, s: oturum
  const konur = (x, d, w, s) => !(x.durSon && d <= x.durSon.d) && !x.bos.includes(d) && !(s.s.tasi !== d && x.kapali && x.kapali(d, w)) && !(['long', 'thr', 'int', 'spd'].includes(s.k) && (d < x.sertten || x.sertYok && x.sertYok(d))) && !(s.s.tasi != null && d !== s.s.tasi);

  // ---- Kheiron'un kartı: Eir'in konuşması bittikten sonraki karar. Eir'in penceresinde Kheiron konuşmaz ----
  function kartKoy(X, q, v = {}, o = {}) { const K = { d: X.d, v, yol: [], t: X.A.now, ...o }; kartGec(X, K, q); return X.E.kart = K; }
  function kartGec(X, K, q) { for (let i = 0; i < 5; i++) { const y = P.yon[q] && P.yon[q](X, K); if (!y || y === q) break; q = y; } K.v = { ...K.v, ...(P.veri[q] && P.veri[q](X, K)) }; K.q = q; K.si = sozSec(X, q, K.v); if (P.gir[q]) P.gir[q](X, K); if (!dugmeler(X, K).length) K.bit = 1; }
  function kart(A) {
    const X = ctx(A), acik = X.E.k && X.E.k.d === X.d && !X.E.k.bit && X.E.k.yol.length; let K = X.E.kart; if (K && K.d !== X.d) K = X.E.kart = null;
    if (acik) return null; // Eir'le konuşma sürüyor
    for (const [, f] of P.kart) { let s = null; try { s = f(X, K); } catch (e) { hata('eir kart', e); } if (s) { if (!K || s.hep && K.q === s.q && K.bit || K.q !== s.q && !(K.yol || []).some(y => y[0] === s.q)) K = kartKoy(X, s.q, s.v, s); break; } }
    if (!K) return null; const L = K.bit ? [] : dugmeler(X, K);
    return { q: K.q, metin: metin(K), sec: L.map(o => ({ y: o.y, n: o.n })), ben: K.yol.map(y => y[2]).at(-1) || null, bit: !!K.bit };
  }
  function kartSec(A, q, n) {
    const X = ctx(A), K = X.E.kart; if (!K || K.d !== X.d || K.bit || K.q !== q) return null; const o = dugmeler(X, K).find(o => o.n === n); if (!o) return null;
    K.yol.push([q, n, o.y]); if (P.sec[q]) { const h = P.sec[q](X, o, K); if (typeof h === 'string') o.h = h; } if (o.h) { if (SOZ[o.h].k === 'E') { K.bit = 1; basla(X, o.h); } else kartGec(X, K, o.h); } else K.bit = 1; return kart(A);
  }

  // Yedek denetimi: kayıt beklenen biçimde mi (data.js checkImport)
  function gecerli(S) {
    const obj = x => x && typeof x === 'object' && !Array.isArray(x), say = Number.isFinite, dizi = (L, f) => Array.isArray(L) && L.every(f), yok = x => x == null;
    const e = S.eir, konus = K => yok(K) || obj(K) && say(K.d) && !!SOZ[K.q] && SOZ[K.q].s[K.si] != null && obj(K.v) && dizi(K.yol, y => Array.isArray(y) && !!SOZ[y[0]]);
    return (yok(e) || obj(e) && dizi(e.not || [], n => obj(n) && typeof n.konu === 'string' && say(n.d)) && dizi(e.olay || [], o => obj(o) && typeof o.ne === 'string' && say(o.d)) && dizi(e.soru || [], s => obj(s) && typeof s.q === 'string' && say(s.d)) && (yok(e.soz) || obj(e.soz) && Object.values(e.soz).every(say)) && konus(e.k) && konus(e.kart)) &&
      (yok(S.dur) || obj(S.dur) && say(S.dur.d) && DURUM.includes(S.dur.ne)) && (yok(S.durSon) || obj(S.durSon) && say(S.durSon.d) && say(S.durSon.kalan)) && (yok(S.ara) || obj(S.ara) && say(S.ara.d)) && (yok(S.yol) || dizi(S.yol, say)) && (yok(S.eirSus) || dizi(S.eirSus, x => typeof x === 'string')) && (yok(S.eirTan) || obj(S.eirTan) && say(S.eirTan.d)) && (yok(S.eirSaat) || say(S.eirSaat)) && (yok(S.eirSik) || SIK.includes(S.eirSik)) && ['eirBil', 'eirHava'].every(k => yok(S[k]) || [0, 1].includes(S[k])) && (yok(S.eirSik) || ['az', 'dengeli', 'sik'].includes(S.eirSik)) &&
      Object.values(S.journal || {}).every(q => !obj(q) || (yok(q.belirsiz) || ['hasta', 'agri', 'belki'].includes(q.belirsiz)) && (yok(q.painYer) || YER.includes(q.painYer)) && (yok(q.painGece) || [0, 1].includes(+q.painGece)));
  }
  const DURUM = ['belirti', 'dinlenirken', 'nefes', 'doktor', 'artan'], YER = ['ayak', 'kaval', 'diz', 'kalca', 'baska'];
  // Her açılışta bir kez: yarıda bırakılan konuşma kapanır, eskiyen kayıt silinir. Bir şey yazdıysa true
  function bakim(A) {
    const X = ctx(A), eski = JSON.stringify([X.S.dur, X.S.durSon, X.S.ara, X.E, X.J]), K = X.E.k;
    if (K && !K.bit && K.yol.length && (K.d !== X.d || A.now - K.t > AY.kapanDk * 6e4)) { K.yarim = 1; bitti(X, K); }
    for (const f of P.bak) try { f(X); } catch (e) { hata('eir bakım', e); }
    X.E.olay = X.E.olay.filter(o => X.d - o.d < (o.gun || 90)).slice(-400); X.E.soru = X.E.soru.filter(s => X.d - s.d < 200).slice(-400);
    return JSON.stringify([X.S.dur, X.S.durSon, X.S.ara, X.E, X.J]) !== eski;
  }
  const api = { kur: c => { C = c; for (const f of KUR) f(c); return api; }, ekle, ctx, gun, yaz, olay, olaylar, sorular, sorali, not, kosular, sozSec, gece, basla, gec, bitti, goster, simdi, kapandi, kapanis, cevapla, isle, atla, birdaha, sik, degistir, gunluk, agriDizi, agriBekle, donen, etki, hafta, konur, kartKoy, kart, kartSec, gecerli, bakim, SOZ, YER, AY, metin, dugmeler, dolu };
  const KUR = []; api.kurunca = f => KUR.push(f);
  if (typeof module !== 'undefined') module.exports = api; else E0.eir = api;
})(this);

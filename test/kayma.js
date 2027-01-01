// Nabız kayması ve antrenman piramidi: uydurma koşularla hesap, kayıt, geç gelen hava, eski kaydın yenilenmesi ve sözler.
// Çalıştır: node test/kayma.js
process.env.TZ = 'Europe/Istanbul';
const A = require('assert'), RM = global.RM = require('../app/model.js'), K = require('../app/kayma.js'), P = require('../app/piramit.js'), T = require('../app/tebesir.js'), C = require('../app/coach.js'), { kos, gecmis, KISI, ruzgar } = require('./akis-kosucu.cjs');
const DM = require('../app/data.js'), { DATA } = DM; DM.RM = RM; global.localStorage = { getItem: () => null, setItem() {} };
const DAY = 864e5, yakin = (a, b, e, m) => A(Math.abs(a - b) <= e, (m || '') + ' ' + a + ' ≠ ' + b), oku = (s, w, p) => K.coz(K.ozet(s), w, { b: 20, ...p });
// --- kayma: bilinen sebepler geri bulunuyor mu ---
const duz = [[3600, 2.8]], ruz = { u10: 8, from: 270, T: 15 }, durgun = { u10: 0, from: 0, T: 15 }; // gidiş doğuya; batı rüzgârı gidişte arkada, dönüşte karşıda
{ const k = oku(kos(duz, { git: 1 }), durgun); yakin(k.artis, 0, .2); yakin(k.kalan, 0, .2, 'eşit koşuda kayma yok'); A.equal(K.seviye(k), 0); }
{ const k = oku(kos(duz, { git: 1, w: ruz }), ruz); A(k.ruzgar > 3); yakin(k.kalan, 0, .4, 'bütün artış rüzgârdan'); }
{ const k = oku(kos(duz, { git: 1, w: ruz, kay: 8 }), ruz); yakin(k.kalan, 8 * .5 * 50 / 60, .5, 'yorgunluk rüzgârdan ayrılır'); }
{ const k = oku(kos([[1800, 2.7], [1800, 2.9]], { git: 1 }), null); A.equal(k.ruzgar, null, 'hava yoksa rüzgâra sayı verilmez'); yakin(k.tempo, 3.3, .3); yakin(k.kalan, 0, .3, 'hızlanma kayma sayılmaz'); }
{ const k = oku(kos(duz, { tirman: .015 }), null); A(k.yokus > 2); yakin(k.kalan, 0, .4, 'yokuş kayma sayılmaz'); }
{ A.equal(K.ozet(kos([[1800, 2.8]])), null, '40 dakikadan kısa'); A.deepEqual(K.ozet(kos([[1800, 2.5], [1800, 3.3]])), { x: 1 }, 'iki yarının temposu çok farklı'); A.equal(K.coz({ x: 1 }, null), null); A.equal(K.coz(null), null); }
{ const s = kos(duz); A(K.ozet({ ...s, location: undefined, altitude: undefined, cadence: undefined }).h1 > 0, 'konumsuz, yükseltisiz, adımsız kayıt'); A.equal(K.ozet({ ...s, heart_rate: undefined }), null); A.equal(K.ozet({ ...s, distance: undefined }), null, 'mesafesiz kayıt ölçülmez');
  const sey = Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.filter((_, i) => i % 7 === 0)])); yakin(oku(sey, null).artis, oku(s, null).artis, .2, 'seyrek kayıt');
  const bos = { ...s, location: s.location.map((p, i) => i < 50 ? null : p) }; A(K.ozet(bos).h1 > 0, 'başta konum yok'); }
{ const s = kos(duz, { git: 1, kay: 8 }), ky = K.ozet(s), w = { u10: 0, from: 0, T: 30 }, yok = K.coz(ky, w, { b: 20 }), var_ = K.coz(ky, w, { b: 20, c: .2 }); A.equal(yok.sicak, null, 'kişisel katsayı yoksa sıcağa sayı verilmez'); yakin(var_.sicak, 3, 1e-9); A(var_.p < yok.p); A.equal(K.coz(ky, { ...w, T: 5 }, { c: .2 }).sicak, 0, 'soğuk artı yazmaz'); }
A(K.denkHiz(2.8, 5, 70, 15) - 2.8 > 5 * (2.8 - K.denkHiz(2.8, -5, 70, 15)), 'arka rüzgâr aldığını geri vermez'); yakin(K.carpan([]), 1, 1e-9); A(K.carpan(Array.from({ length: 60 }, (_, i) => ({ x: i % 2 ? 2 : -2, y: 0 }))) <= .25, 'yolları kuytu olanda çarpan iner'); A.equal(K.carpan(Array.from({ length: 60 }, (_, i) => ({ x: 2, y: -2 }))), .25, 'rüzgârın etkisi sıfıra inmez');
A.equal(K.sicakKat([{ T: 10, y: 1 }]), null); yakin(K.sicakKat(Array.from({ length: 40 }, (_, i) => ({ T: i % 25, y: 1 + .2 * (i % 25) + (i % 3 - 1) }))).c, .2, .05);
// --- piramit ---
{ const m = P.katlar(kos([[3600, 2.7]]), KISI); yakin(m[0], 60, 1, 'kolay koşu tabana'); A(m[1] + m[2] + m[3] < .5); }
{ const m = P.katlar(kos([[600, 2.7], [1500, 3.5], [600, 2.7]]), KISI); yakin(m[1], 25, 3, 'tempo'); A(m[2] + m[3] < .5); }
{ const q = [[900, 2.7]]; for (let i = 0; i < 5; i++) q.push([180, 4.0], [150, 2.2]); const m = P.katlar(kos(q), KISI); yakin(m[2], 15, 1.5, '5×3 dk aerobik tavana'); A(m[3] < .5); A(m[1] < 4, 'aralardaki yüksek nabız tempoya yazılmaz'); }
{ const q = [[900, 2.7]]; for (let i = 0; i < 8; i++) q.push([30, 5.0], [90, 1.3, 100]); yakin(P.katlar(kos(q), KISI)[3], 4, 1, '8×30 sn anaerobik tavana'); }
{ const s = kos([[1800, 2.7]]); for (let i = 900; i < 1800; i++) s.distance[i] += 30; const m = P.katlar(s, KISI); A(m[2] + m[3] === 0, 'tek GPS sıçraması kat sayılmaz'); }
{ const s = kos([[1800, 3.4]]); delete s.heart_rate; yakin(P.katlar(s, KISI)[1], 30, 1, 'nabızsız koşuda hız konuşur'); }
{ const s = kos([[1800, 2.7]]); delete s.distance; yakin(P.katlar(s, KISI)[0], 30, 1, 'mesafesiz (bant) kayıtta nabız'); const s2 = kos([[600, 2.7], [1200, 3.5]]); yakin(P.katlar(s2, { lthr: 172, hrmax: 190, vEsik: null, vMax: null, vKolay: null })[1], 20, 3, 'eşik hızı bilinmiyorsa nabız'); }
{ const s = kos([[1800, 1.5, 110]]); s.heart_rate = s.heart_rate.map(() => 95); A(P.katlar(s, KISI).every(x => x === 0), 'yavaş yürüyüş puan yazmaz'); s.heart_rate = s.heart_rate.map(() => 125); yakin(P.katlar(s, KISI)[0], 30, 1); }
{ const now = Date.UTC(2027, 0, 1), hep = (m, son = 1) => Array.from({ length: 60 }, (_, i) => ({ t: now - (son + (59 - i) * 3) * DAY, m }));
  const d = P.piramit(hep([76, 15, 7, 2]), now); A(d.et.every(x => x === 0)); d.en.forEach(x => yakin(x, 1, 1e-6)); yakin(d.T, 100 * 7 / 3, 20, 'haftalık dakika');
  const t = P.piramit(hep([10, 60, 0, 0]), now); A.equal(t.et[1], 1); A.equal(t.et[0], -1); A(t.en[1] > 1.5 && t.en[0] < .6);
  const a = P.piramit(hep([76, 15, 7, 2], 31), now); A(a.T < .78 * d.T && a.T > .6 * d.T, 'ara küçültür'); a.en.forEach(x => yakin(x, 1, 1e-6, 'ara şekli bozmaz'));
  const tek = P.piramit([...hep([76, 15, 7, 2]), { t: now, m: [0, 300, 0, 0] }], now), sinir = P.piramit([...hep([76, 15, 7, 2]), { t: now, m: [0, 60, 0, 0] }], now); yakin(tek.pay[1], sinir.pay[1], 1e-9, 'tek koşu bir katı şişiremez');
  A.equal(P.piramit([], now), null); for (const [n, hz] of [[1, false], [7, false], [8, true]]) A.equal(P.piramit(Array.from({ length: n }, (_, i) => ({ t: now - (30 - i) * DAY, m: [30, 0, 0, 0] })), now).hazir, hz, n + ' koşu');
  [[14, .953, .05], [21, .93, .05], [56, .84, .03], [84, .818, .03]].forEach(([g, v]) => yakin(1 - (62.1 - 43.3) / 62.1 * (1 - P.kalan(g)), v, .02, 'Coyle 1984, gün ' + g)); }
{ const o = { cx: 100, y0: 200, B: 200, H: 190 }, en = l => l.filter(q => q.alan).map(q => q.alan.at(-1)[0] - q.alan[0][0]), d = en(T.ucgen({ ...o, en: [1, 1, 1, 1] }).liste), t = en(T.ucgen({ ...o, en: [.8, 1.6, .6, .7] }).liste);
  A.equal(d[0], 200); A(d.every((x, k) => !k || x < d[k - 1])); A(t[1] > t[0] && t[1] > d[1] && t[0] < d[0], 'fazla çalışan kat taşar'); A.equal(T.kucuk({ ...o, dolu: [1, 0, .5, 0] }).filter(q => q.alan).length, 2, 'boş kat taranmaz'); }
// --- uçtan uca: akış → kayıt → analiz ---
const NOW = Date.UTC(2026, 11, 20, 12), S = { rest: 50, max: 192, lthr: 172 }, G = gecmis(NOW), st = { runs: G.runs, perf: G.perf, lt: {}, dec: {} }, an = (x = {}) => C.analyze({ runs: st.runs, perf: st.perf, lt: {}, dec: st.dec, ...x }, S, NOW);
(async () => {
  const A0 = an(), P0 = C.kisi(A0); A(P0.vKolay < P0.vEsik && P0.vEsik < P0.vMax, JSON.stringify(P0));
  // eski kayıtlar: algo 8, ayrıntı yok; tur başına en çok 15, sınır azalınca yeniden okuma durur, yeni koşu yine okunur
  for (const r of st.runs) st.dec[r.id] = { m: 1, algo: 8, k: null, c: .02, e: [], dh: 0, dv: 0, s: 1, p: .09, h: 0, l: 0 };
  A.equal(C.profile(an()).drift, null, 'eski hesabın sonucu artık okunmaz'); A.equal(C.profile(an()).decN, 0, 'eski kayıt ölçülmüş sayılmaz'); A.equal(C.piramit(an()).tamam, false);
  let istek = 0; const src = { streams: async id => { istek++; return G.akis[id]; } }, oku1 = s => DATA.syncDec(s, st, A0.reg.b, 155, null, P0), eski = Date.now; Date.now = () => NOW;
  delete st.dec[st.runs.at(-1).id]; A.equal(await oku1({ ...src, budget: { remaining: [20, 900] } }), 1, 'sınır azken yalnız yeni koşu okunur');
  A.equal(await oku1(src), 15); let tur = 1; while (await oku1(src)) tur++; A.equal(istek, st.runs.length, 'her koşu bir kez okunur'); A(tur >= st.runs.length / 15 - 1); A.equal(await oku1(src), 0); Date.now = eski;
  const A1 = an(), q = A1.dec[st.runs.at(-1).id]; A(q.s === 1 && Math.abs(q.p) < .04, JSON.stringify(q)); A(!('p' in st.dec[st.runs.at(-1).id]), 'kayma oranı kayda yazılmaz'); A(C.profile(A1).drift.n > 10);
  { const s = kos([[1800, 2.5]]), q0 = DATA.decOf(RM, { time: s.time, velocity_smooth: s.velocity_smooth }, { time: 1800 }, 20, 155, P0); A(q0.kt === null && DATA.decCur(q0, P0), 'nabzı da mesafesi de olmayan kayıt her turda yeniden istenmez'); const q1 = DATA.decOf(RM, s, { time: 1800 }, 20, 155, { ...P0, vEsik: null, vMax: null, vKolay: null }); A(DATA.decCur(q1, { ...P0, vEsik: null }) && !DATA.decCur(q1, P0), 'eşik hızı sonradan bulununca katlar yenilenir'); }
  // eşik değişince yalnız piramidin katları eskir
  const d0 = st.dec[st.runs.at(-1).id]; A(DATA.decCur(d0, P0) && DATA.decCur(d0, { ...P0, lthr: P0.lthr + 5 }) && !DATA.decCur(d0, { ...P0, lthr: P0.lthr + 8 }) && !DATA.decCur(d0, { ...P0, vEsik: P0.vEsik * 1.07 }));
  // sıcağın payı kişinin koşularından öğrenilir; hava sonradan gelirse akış istenmeden sonuç değişir
  A(A1.kay.c > .05, 'sıcak katsayısı ' + A1.kay.c); const kopya = JSON.stringify(st.dec), L = C.analyze({ runs: st.runs.map(r => ({ ...r, wx: null })), perf: st.perf, lt: {}, dec: st.dec }, S, NOW); A.equal(L.kay.c, null); A.equal(JSON.stringify(st.dec), kopya, 'kayıt değişmez');
  const sicakK = st.runs.filter(r => r.wx.temperature > 21 && A1.dec[r.id].s).at(-1); A(A1.dec[sicakK.id].p < L.dec[sicakK.id].p, 'sıcağın payı ayrılınca kayma küçülür');
  // koşu sayfası ve kayıt aynı sonucu verir; akış alınamazsa kayıttan okunur
  const r = st.runs.at(-1), rep = C.runReport(r, G.akis[r.id], A1), yok = C.runReport(r, {}, A1); yakin(rep.dec.p, q.p, 1e-9); yakin(yok.dec.p, q.p, 1e-9); A(rep.items.some(i => i.k === 'Kayma')); A.equal(rep.items.some(i => i.k === 'Ayrışma'), false);
  const V = C.runReview(r, G.akis[r.id], rep, A1); A(V.drift.h1 > 0); const so = st.runs.find(x => x.wx.temperature < 8), rs = C.runReport(so, G.akis[so.id], A1); A.equal(C.runReview(so, G.akis[so.id], rs, A1).gain.main, 0, 'serin günün kolay koşusu tabana');
  // piramit
  const Z = C.piramit(A1); A(Z.hazir && Z.tamam && Z.kaba === 0, JSON.stringify(Z)); const Z2 = (t => { const g = gecmis(NOW, t), d = {}; for (const r of g.runs) d[r.id] = DATA.decOf(RM, g.akis[r.id], r, 20, 155, P0); const X = C.analyze({ ...g, dec: d }, S, NOW); return [C.piramit(X), X]; }); const [zT, aT] = Z2('tempocu'), [zA, aA] = Z2('az'); A(zT.en[1] > Z.en[1], 'tempocunun ikinci katı daha geniş'); A.equal(zA.et[0], -1); A.equal(zA.et[1], 1);
  const say = (X, z) => C.piramitSay({ ...X, prefs: { ekip: 1 } }, z).join(' '); A.match(say(aA, zA), /tempo katı|tempo katının/i); A.match(C.piramitSay(aA, zA)[0], /Haftada az koşanda/);
  // her durumun sözü dolu, sayıların yeri boş kalmıyor; "yerinde" hâl olarak geçmiyor
  const E = { ...A1, prefs: { ekip: 1 } }; let n = 0;
  for (const et of [[-1, 1, 0, 0], [-1, 0, 1, 0], [-1, 0, 0, 0], [1, -1, -1, -1], [0, 1, 0, 0], [0, 0, 0, 1], [0, -1, 0, 0], [0, 0, 0, 0], [0, 0, -1, -1]]) for (const T of [100, 300]) for (let g = 0; g < 7; g++) for (const X of [{ ...E, now: NOW + g * DAY }, { ...A1, now: NOW + g * DAY }]) { const t = C.piramitSay(X, { ...Z, et, T }).join(' '); A(t.length > 15 && !/[{}]|undefined|NaN|yerinde/.test(t), t); n++; }
  // yorum iyisini de bedelini de söyler; öneri toplam süreyi artırmadan dengeye götürür
  { const G = { ...Z, et: [-1, 1, -1, 0], T: 100, dk: [50, 46, 3, 1] }, L = C.piramitSay({ ...E, now: NOW }, G), m = P.cevir(G); A(L.length >= 5, L.join(' | ')); A.equal(m, 20); A(L.at(-1).includes(m + ' '), L.at(-1)); A.equal(P.cevir({ ...Z, et: [0, 0, 0, 0] }), 0); A(P.ETKI.length === 4 && P.ETKI.flat().every(x => x.length > 60)); }
  for (const [nn, gun, okunuyor] of [[3, 10], [9, 10], [20, 90], [20, 90, true], [0, 0, true]]) for (const X of [E, A1]) { const t = C.piramitSay(X, { hazir: nn >= 8 && gun >= 28, tamam: false, okunuyor, n: nn, gun }).join(' '); A(t.length > 10 && !/[{}]|undefined|NaN|-\d/.test(t), t); }
  const taban = { h1: 150, artis: 0, tempo: 0, yokus: 0, ruzgar: 0, ruzgarHam: 0, sicak: 0, T: 18, kalan: 0, p: 0 };
  for (const p of [-.02, .01, .04, .07]) for (const ek of [{}, { tempo: 5 }, { yokus: 4 }, { ruzgar: 4 }, { sicak: 4, T: 27 }, { sicak: null, T: 30 }, { tempo: -5 }, { tempo: 4, ruzgar: 4, sicak: 4, T: 29 }, { ruzgar: null, sicak: null, T: null }]) for (let g = 0; g < 6; g++) for (const pr of [{ ekip: 1 }, {}]) {
    const X = { ...A1, now: NOW + g * DAY, prefs: pr }, t = C.kaymaSay({ ...taban, ...ek, p, kalan: p * 150 }, pr.ekip ? (k, d, i) => C.N(X, 'gelisim', 'uzun.kosu.' + k, d, i) : (k, d, i) => C.KAYMA_SOZ[k][i ?? 0].replace(/\{(\w+)\}/g, (_, q) => d[q])); A(t.length > 20 && !/[{}]|undefined|NaN|yerinde|null/.test(t), t); n++; if (ek.T >= 28 && p >= .03) A.match(t, /serin/); }
  A.match(C.kaymaSay({ ...taban, artis: 8, tempo: 2, sicak: 2.5, T: 24, kalan: 3.5, p: .023 }, (k, d, i) => k + (d.liste ? '(' + d.liste + ')' : '') + (i ?? '')), /sebep\(hızlanmanın ve sıcağın\)4 iyi2/, 'küçük sebepler birleşince de söylenir');
  // eski hesapla açılmış takip maddesi yeni sayıyla kıyaslanmaz
  A.deepEqual(C.follow(A1, [{ k: 'drift', id: st.runs.at(-3).id, t: st.runs.at(-3).t, b: .08, time: 3000, dist: 8000 }], []).filter(x => x.k === 'drift'), []);
  console.log(n + ' söz, ' + st.runs.length + ' koşu: kayma ve piramit tamam');
})().catch(e => { console.error(e); process.exit(1); });

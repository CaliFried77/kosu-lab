// Eir, bütün parçalar açıkken: değişik koşucular haftalarca yaşatılır, her gün kurallar denetlenir.
// Varsayılan kısa koşar. Uzun hâli: TOHUM=40 HAFTA=26 node test/eir-yasam.js; tek kişi ayrıntılı: YAZ=1 KIM=uslu2 TOHUM=1
const { C, kosucu, chk, bitir, SRC, DAY, H } = require('./eir-kosucu.cjs'), E = C.eir, ORTAK = require(SRC + '/ekip/ortak.js'), HOCA = require(SRC + '/ekip/hoca.js'), HARD = ['thr', 'int', 'spd', 'long'];
const TOHUM = +process.env.TOHUM || 1, HAFTA = +process.env.HAFTA || 2, YAZ = !!process.env.YAZ, err = console.error; console.error = (a, ...b) => { if (a !== 'ekip') err(a, ...b); };
const IYI = { temp: 14, feel: 14, rain: 5, mm: 0, kar: 0, code: 1, kmh: 8, gust: 14, gunduz: 1, nem: 50, aqi: 25, p12: 0 };
const KISI = { uslu2: { n: 2, w: '..e...l', km: { e: 6, q: 6, l: 9 } }, uslu3: { n: 3 }, uslu5: { n: 5 }, rast2: { n: 2, tip: 'rast' }, rast3: { n: 3, tip: 'rast' }, rast5: { n: 5, tip: 'rast' }, sessiz3: { n: 3, tip: 'sessiz' }, sessiz2: { n: 2, tip: 'sessiz' }, usen3: { n: 3, tip: 'usen' }, gece4: { n: 4, saat: 23 }, sabah3: { n: 3, saat: 7 }, tembel4: { n: 4, tip: 'usen', sik: 'sik' }, defter3: { n: 3, tip: 'rast', defter: 1 }, tek1: { n: 1, w: '......e' } };
const TEHLIKE = /Göğ|bayılma|Evet, dinlenirken/;
function yasa(ad, tohum) {
  const p = KISI[ad]; let s = tohum * 7919 + ad.length * 31 + p.n; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, sec = L => L[Math.floor(rnd() * L.length)], tip = p.tip || 'uslu', kim = ad + '/' + tohum;
  const x = kosucu({ n: p.n, w: p.w, km: p.km, saat: p.saat ?? 18, tan: 1, S: { eirSik: p.sik || sec(['az', 'dengeli', 'sik']), wkN: p.n } }), sag = [], sor = [], SAY = { soru: 0, olagan: {}, gun: [], hata: 0, bos: 0, km: 0 };
  for (const r of x.runs) x.S.journal['run' + r.id] = { effort: '3' }; let hv = {}, dilim = 3;
  const kural = (k, ok, i) => { if (!ok) SAY.hata++; chk(k + ' [' + kim + ']', ok, i); };
  const temiz = (m, i) => kural('söz', typeof m === 'string' && m.length > 1 && !/undefined|null|NaN|\{|\}/.test(m), [m, i]);
  const saglik = g => { sag.push({ d: new Date(x.an(g, 12)).toLocaleDateString('sv-SE'), rhr: Math.round(54 + (rnd() + rnd() - 1) * 3 + (rnd() < 0.05 ? 7 : 0)), sl: Math.round((7.2 + (rnd() + rnd() - 1) * 1.2 - (rnd() < 0.08 ? 2 : 0)) * 100) / 100, hrv: Math.round(58 * Math.exp((rnd() + rnd() - 1) * 0.15 - (rnd() < 0.05 ? 0.3 : 0))) }); };
  for (let g = -90; g < 0; g++) saglik(g); x.cm.adv = []; x.cm.ekg = []; x.cm.wxYer = '40.65,29.27';
  const A = (g, h) => { const a = x.A(g, h); a.rec = C.wellness({ days: sag }, a, x.an(g, h)); a.wxFc = hv.L; a.wxAt = hv.at; a.wxYakin = true; a.saatDilimi = dilim; return a; };
  const cevap = (v, g, h) => { // bir düğme seçer; null: cevaplamaz
    if (tip === 'sessiz' || rnd() < 0.08) return null; const L = v.sec; if (tip === 'rast') { const M = L.filter(o => !TEHLIKE.test(o.y) || rnd() < 0.15); return sec(M.length ? M : L); }
    if (tip === 'usen' && L.some(o => /Üşeniyorum/.test(o.y)) && rnd() < 0.6) return L.find(o => /Üşeniyorum/.test(o.y)); const iyi = L.find(o => /^(Hayır$|Geçti|İyi|Dinç|Rahattı|Normal|Tamam|Evet, çıkacağım|Böyle kalsın|Dengeli|Yavaş yavaş|Hafif oldular)/.test(o.y)); return iyi && rnd() < 0.8 ? iyi : sec(L.filter(o => !TEHLIKE.test(o.y)));
  };
  const konus = (a, v, g, h, ne) => { let n = 0; const ilk = v && v.ilk; while (v && !v.bit && v.sec.length && n < 12) { temiz(v.metin, v.q); v.sec.forEach(o => temiz(o.y, v.q)); kural('düğme çift', new Set(v.sec.map(o => o.y)).size === v.sec.length, [v.q, v.sec.map(o => o.y)]); const o = cevap(v, g, h); if (!o) break; if (YAZ) console.log('   ', ne, v.q, '|', v.metin, '→', o.y); if (o.on == null || rnd() < 0.7) n++; v = E.cevapla(a, v.q, o.n); kural('cevap boş', !!v, o.y); } if (v && v.metin) temiz(v.metin, v.q); if (YAZ && v && v.bit) console.log('   ', ne, v.q, '|', v.metin); kural('konuşma uzadı', n < 12, [ilk, v && v.q]); if (E.ctx(a).E.k && !E.ctx(a).E.k.bit && E.ctx(a).E.k.yol.length && rnd() < 0.5) E.kapandi(a); };
  const bak = (g, h) => { // uygulama açılır
    let a = A(g, h); E.bakim(a); a = A(g, h); const say0 = a.prefs.eir ? a.prefs.eir.soru.length : 0; if (g === 0 && h > 7) { const q = E.tanisAc(a); if (q) { E.basla(E.ctx(a), q, { yer: 'p' }); konus(a, E.simdi(a), g, h, 'Eir P'); E.kapandi(a); a = A(g, h); } }
    const v = E.goster(a); if (v && v.metin) temiz(v.metin, v.q); const yeni = v && v.yeni && v.q;
    if (yeni) { SAY.soru++; const t = E.ctx(a).E.k.tur; sor.push({ g, h, q: v.q, t }); if (t === 'olagan') SAY.olagan[g] = (SAY.olagan[g] || 0) + 1; kural('gece soru', !(h >= 22 || h < 4) || ['hava'].includes(t) || p.saat >= 21 || /^(pazar)/.test(v.q), [g, h, v.q, t]); }
    if (v && !v.gizli) konus(a, v, g, h, 'Eir'); a = A(g, h); const k = E.kart(a); if (k) { temiz(k.metin, k.q); if (YAZ) console.log('    KART', k.q, '|', k.metin); let u = k, n = 0; while (u && u.sec.length && !u.bit && n++ < 6) { const o = tip === 'sessiz' ? null : /Doktora göründüm/.test(u.sec[0].y) ? (rnd() < 0.3 ? u.sec[0] : null) : sec(u.sec); if (!o) break; if (YAZ) console.log('    KART →', o.y); u = E.kartSec(a, u.q, o.n); if (u) temiz(u.metin, u.q); a = A(g, h); } }
    if (tip !== 'sessiz' && rnd() < 0.06) { a = A(g, h); E.sorAc(a); const w = E.simdi(a); kural('sor sayısı', w.sec.length >= 4 && w.sec.length <= 7, w.sec.map(o => o.y)); konus(a, w, g, h, 'SOR'); E.kapandi(a); }
    if (p.defter && rnd() < 0.1) { a = A(g, h); const D = E.defter(a); if (D.length) { const n = sec(D); if (rnd() < 0.5) { const r = E.defterSil(a, n.id); if (r && rnd() < 0.3) r.geri(); } else { const d = E.defterDuzelt(a, n.id); if (d && d.sec) E.defterSec(a, n.id, sec(d.sec)[1]); else if (d && d.ac) { E.basla(E.ctx(a), d.ac, { yer: 'p' }); konus(a, E.simdi(a), g, h, 'DÜZELT'); E.kapandi(a); } } } if (rnd() < 0.03) E.bastan(a); }
    a = A(g, h); for (const n of E.defter(a)) temiz(n.metin, n.id);
    return A(g, h);
  };
  const denet = (a, g, h) => { // plan kuralları
    const P = C.weekPlan(a), cal = C.calendar(a, P), S = a.prefs, e = S.eir || {}, w = C.coach(a); temiz(w.text || 'x', 'coach'); if (w.hoca) temiz(w.hoca, 'hoca'); const G = cal.days.filter(d => d.si != null);
    if (S.dur) { kural('durdurmada koşu', ['rest', 'done'].includes(w.kind) && !G.length, [g, h, S.dur, w.kind, G.length]); return w; } if (S.ara) { kural('arada koşu', ['rest', 'done'].includes(w.kind), [g, h, w.kind]); return w; }
    const mm = /(?:önümüzde|haftada|planı) (\d) koşu/.exec(w.hoca || ''); if (mm && E.etki(a).kapali) kural('söylenen koşu sayısı', +mm[1] <= G.length, [g, w.hoca, G.length]);
    const J = (S.journal || {})['day' + x.gun(g)] || {}; if (+J.pain >= 3 || J.ill === 'down') kural('hasta ya da topalken koşu', ['rest', 'done'].includes(w.kind), [g, h, J, w.kind]);
    for (const n of e.not || []) if (n.konu === 'gun' && n.bas <= a.d0) 0; const kap = E.etki(a); if (kap.kapali) for (const d of G) if (kap.kapali(d.d, d.dow)) { const s = P.ses[d.si]; kural('kapalı güne koşu', s && (s.tasi === d.d || e.olay.some(o => o.yeni === d.d || o.d === d.d)), [g, d.d - x.gun(0), d.k]); }
    const ys = new Set(G.map(d => d.d)); kural('gün başına bir koşu', ys.size === G.length); for (const s of P.ses) if (!s.opt) { temiz(s.text || 'x', 'oturum'); kural('km', s.km == null || s.km > 0 && s.km < 45, [g, s.km, s]); }
    const B = C.pings(a, { eir: true }); const gun = {}; for (const b of B) { temiz(b.title, 'bildirim ' + (b.eir ? b.eir.q : b.k)); temiz(b.body, 'bildirim ' + (b.eir ? b.eir.q : b.k)); const D = C.lday(b.at); gun[D] = (gun[D] || 0) + 1; } kural('günde ikiden çok bildirim', E.saatKay(a) || Object.values(gun).every(n => n <= 2), [g, B.map(b => [new Date(b.at).toISOString(), b.k, b.eir && b.eir.q])]);
    const HZ = E.havaHazir(a, B.map((b, i) => ({ id: i, at: b.at, k: b.k, hava: b.eir && /^hava/.test(b.eir.q) })), () => C.pings(a, { eir: true, havasiz: true })); for (const z of HZ) for (const m of Object.values(z.t)) kural('hazır söz', m[1] && !/undefined|\{(?!derece|hamle)/.test(m[1]), m);
    return w;
  };
  for (let g = 0; g < HAFTA * 7; g++) {
    saglik(g); if (g % 1 === 0) { const kotu = rnd() < 0.25 ? sec([{ rain: 85, mm: 3.5 }, { rain: 95, mm: 9 }, { code: 95 }, { feel: 30, temp: 30 }, { feel: 36, temp: 34 }, { gust: 56 }, { temp: -2, feel: -5, p12: 3 }, { code: 73 }, { aqi: 90 }, { kmh: 65, gust: 90 }]) : {}, ara = rnd() < 0.5; hv = { at: x.an(g, 7), L: Array.from({ length: 60 }, (_, i) => ({ ...IYI, gunduz: i % 24 > 6 && i % 24 < 19 ? 1 : 0, ...(i < 24 && (!ara || i > 14) ? kotu : {}), t: x.an(g, 0) + i * H })) }; }
    if (rnd() < 0.004) dilim = dilim === 3 ? sec([8, -5]) : 3; if (tip === 'rast' && rnd() < 0.01) x.S.eirSik = sec(['az', 'dengeli', 'sik']);
    if (YAZ) console.log('— gün', g, 'PSÇPCCP'[g % 7]); let a = bak(g, 8.5), w = denet(a, g, 8.5); x.cm.adv.push({ d: C.dayStart(x.an(g, 12)), at: x.an(g, 8.5), kind: w.kind, type: w.type, text: w.text, km: w.km ?? null, min: w.min ?? null, ...(C.easyZone(a) && { vLo: C.easyZone(a).vLo, vHi: C.easyZone(a).vHi, hrHi: C.easyZone(a).hi }) }); const kk = C.ekip(a); if (kk && kk.kayit) x.cm.ekg = HOCA.isle(x.cm.ekg, kk.kayit); if (YAZ) console.log('  plan', w.kind, w.km, '|', (w.hoca || '').slice(0, 160));
    if (tip === 'rast' && rnd() < 0.05) E.bugunKos(A(g, 9)); if (rnd() < 0.3) bak(g, 13);
    a = A(g, 17); w = C.coach(a); const cik = { uslu: 0.93, rast: 0.6, sessiz: 0.65, usen: 0.5 }[tip], sa = Math.min(23.4, Math.max(5, (p.saat ?? 18) + (rnd() - 0.5) * 2)); let kos = !['rest', 'done'].includes(w.kind) && rnd() < cik; if (tip === 'rast' && w.kind === 'rest' && !x.S.dur && rnd() < 0.05) kos = true;
    if (p.saat >= 21 || rnd() < 0.3) bak(g, Math.min(21, sa - 0.6) > 9 ? Math.min(21, sa - 0.6) : 9.2);
    if (kos) { const k = HARD.includes(w.kind) ? w.kind : 'easy', r = x.ekle(x.an(g, sa), k, Math.max(2, (w.km || 5) * (0.92 + rnd() * 0.16))); r.wx = { temperature: 14, precip: 0 }; if (rnd() < 0.5) r.gear = rnd() < 0.03 ? 'g' + g : 'g1'; SAY.km += r.dist / 1000; }
    if (YAZ && kos) console.log('  KOŞTU'); if (rnd() < 0.75) { a = bak(g, Math.min(23.6, kos ? sa + 1.5 : 20.5)); denet(a, g, 20.5); const ka = C.ekip(a); if (ka && ka.kayit) x.cm.ekg = HOCA.isle(x.cm.ekg, ka.kayit); if (YAZ) console.log('  akşam', (ka.metin || '').slice(0, 200)); }
    const J = JSON.stringify(x.S); kural('yedek denetimi', E.gecerli(JSON.parse(J)), g); const Y = JSON.parse(J); for (const k in x.S) delete x.S[k]; Object.assign(x.S, Y); // kapanıp açılmış gibi
    if (g === HAFTA * 7 - 1) kural('kayıt büyümez', JSON.stringify(x.S.eir).length < 90000, JSON.stringify(x.S.eir).length);
  }
  const hf = {}; for (const q of sor) if (['gun', 'neden', 'olagan'].includes(q.t)) for (let i = 0; i < 7; i++) hf[q.g + i] = (hf[q.g + i] || 0) + 1; kural('haftalık tavan', Math.max(0, ...Object.values(hf)) <= E.AY.tavan, hf); kural('günde bir olağan', Object.values(SAY.olagan).every(n => n <= 1), SAY.olagan);
  return { kim, soru: SAY.soru, hafta: +(SAY.soru / HAFTA).toFixed(1), km: Math.round(SAY.km / HAFTA), ilk: sor.filter(q => q.g < 1).map(q => q.q), hata: SAY.hata, dur: !!x.S.dur, sayac: sor.reduce((o, q) => (o[q.q] = (o[q.q] || 0) + 1, o), {}) };
}
const L = []; for (const ad of (process.env.KIM || Object.keys(KISI).join()).split(',')) for (let t = +process.env.ILK || 1; t < (+process.env.ILK || 1) + TOHUM; t++) { try { L.push(yasa(ad, t)); } catch (e) { chk('çöktü [' + ad + '/' + t + '] ' + String(e.stack).split('\n').slice(0, 4).join(' < '), false); } }
// kapatılan sorular hiç çıkmaz, sağlık soruları kapanmaz, kalanı yaşar
{ const K = (process.env.KAPA || 'tani.,uyku,gun.,kosu.nasil,hava.,agri').split(','); E.AY.kapali.push(...K); try { const y = yasa('uslu3', 1), q = Object.keys(y.sayac); chk('kapalı soru çıkmaz ' + q, !q.some(x => K.some(k => x.startsWith(k)) && !/^(agri|hava)/.test(x)) && q.length > 0); } catch (e) { chk('kapalı soruyla çöktü ' + e.stack, false); } E.AY.kapali.length = 0; }
for (const h of ORTAK.hatalar) chk('yutulan hata ' + h.yer + ': ' + h.m, false);
if (process.env.OZET) for (const y of L) console.log(y.kim.padEnd(12), 'haftada soru', y.hafta, 'km', y.km, 'ilk gün', y.ilk.join(' '), y.dur ? 'DURDU' : '', process.env.OZET > 1 ? JSON.stringify(y.sayac) : '');
bitir('eir-yasam');

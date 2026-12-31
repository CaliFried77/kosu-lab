// Eir 5, Eir'e sor: hazır sorular, cevap o anki planla aynı, koşu yasakken sor.durdu, satırdaki soru korunur
const { C, kosucu, chk, bitir } = require('./eir-kosucu.cjs'), E = C.eir;
const kur = (S = {}, o = {}) => kosucu({ n: 3, saat: 18, tr: 1, S: { eirSik: 'az', ...S }, ...o });
const ac = (x, g, s = 9) => { const A = x.A(g, s); E.bakim(A); E.goster(A); E.sorAc(A); return E.simdi(A); }, bas = (x, g, y, s = 9) => { const A = x.A(g, s), v = E.simdi(A), o = v.sec.find(q => q.y === y); if (!o) { chk('düğme yok ' + y, false, v.sec.map(q => q.y)); return v; } return E.cevapla(A, v.q, o.n); }, kapa = (x, g, s = 9) => E.kapandi(x.A(g, s)), G = ['pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi', 'pazar'];
{ // her gün 4 ile 6 soru, sonunda "Aradığım soru yok"; her düğme bir cevaba gider ve cevap takvimle aynı
  for (const n of [1, 2, 3, 4, 5]) for (let g = 0; g < 7; g++) { const x = kosucu({ n: Math.max(2, n), saat: 18, tr: 1, S: { wkN: n, eirSik: 'az' } }), v = ac(x, g), L = v.sec.map(s => s.y); chk('soru sayısı', L.length >= 5 && L.length <= 7 && L.at(-1) === 'Aradığım soru yok', [n, g, L]); chk('hep', ['Biraz ağrım var, koşayım mı?', 'Hastayken koşabilir miyim?', 'Benim hakkımda ne biliyorsun?'].every(y => L.includes(y)), L);
    const p = x.plan(g, 9), bos = p.kind === 'rest'; chk('bugün boş mu', !(L.includes('Bugün neden koşu yok?') && !bos) && !(L.includes('Bugün hiç koşasım yok') && bos), [n, g, p.kind, L]);
    for (const y of L) { const x = kosucu({ n: Math.max(2, n), saat: 18, tr: 1, S: { wkN: n, eirSik: 'az' } }); ac(x, g); const r = bas(x, g, y); chk('cevap ' + y, r && r.metin && !/undefined|\{/.test(r.metin), r); if (/sıradaki koşun/i.test(r.metin)) { const d = p.cal.days.find(q => q.si != null && q.d > x.gun(g)); if (d) chk('sıradaki', r.metin.includes(d.d === x.gun(g + 1) ? 'yarın' : G[d.dow] + ' günü'), [r.metin, d.dow, g]); } } }
}
{ // ağrı: kayıt, yer, dinlenirken; kapanış dereceye göre
  const x = kur(), a = (g, ...d) => { ac(x, g); let v = bas(x, g, 'Biraz ağrım var, koşayım mı?'); for (const y of d) v = bas(x, g, y); return v; }; let v = a(2, 'Hafif'); chk('yer sorulur', v.q === 'agri.yer', v.q); chk('ağrı yazıldı', x.S.journal['day' + x.gun(2)].pain === '1'); v = bas(x, 2, 'Diz'); v = bas(x, 2, 'Hayır'); chk('hafif', v.q === 'sor.agri.hafif', v.q);
  const y = kur(); ac(y, 2); bas(y, 2, 'Biraz ağrım var, koşayım mı?'); bas(y, 2, 'Göğsümde'); chk('acil', y.S.dur && y.S.dur.ne === 'belirti'); const L = ac(y, 3).sec.map(s => s.y); chk('durdurmada', !L.includes('Bugün hiç koşasım yok') && !L.includes('Yarınki koşuyu bugün yapabilir miyim?'), L); for (const s of ['Bugün neden koşu yok?', 'Hastayken koşabilir miyim?']) { ac(y, 3); chk('durdu ' + s, bas(y, 3, s).q === 'sor.durdu'); }
  const z = kur(); ac(z, 2); bas(z, 2, 'Biraz ağrım var, koşayım mı?'); bas(z, 2, 'Topallatıyor'); chk('topal koşmaz', z.plan(2, 10).kind === 'rest'); z.S.journal['day' + z.gun(2)].painYer = 'diz'; z.S.journal['day' + z.gun(2)].painGece = 0; ac(z, 2); chk('topalken durdu', bas(z, 2, 'Bugün neden koşu yok?').q === 'sor.durdu');
}
{ // hastalık; merak eden
  const x = kur(); ac(x, 2); bas(x, 2, 'Hastayken koşabilir miyim?'); bas(x, 2, 'Ateş, öksürük ya da kas ağrısı'); chk('hasta yazıldı', x.S.journal['day' + x.gun(2)].ill === 'down' && x.plan(2, 10).kind === 'rest'); const y = kur(); ac(y, 2); bas(y, 2, 'Hastayken koşabilir miyim?'); bas(y, 2, 'Yalnız merak ettim'); chk('merak yazmaz', !(y.S.journal['day' + y.gun(2)] || {}).ill);
}
{ // satırdaki soru korunur; cevap alınca da
  const x = kur(); x.gunlukYaz(1, { pain: '1', painYer: 'diz', painGece: 0 }); let A = x.A(2, 9); E.bakim(A); const q = E.goster(A).q; chk('sabah sorusu', /^agri\.sabah/.test(q), q); E.sorAc(A); chk('pencere', E.simdi(A).q === 'sor.ac'); E.kapandi(A); chk('geri geldi', E.simdi(A).q === q, E.simdi(A).q); E.sorAc(A); bas(x, 2, 'Benim hakkımda ne biliyorsun?'); E.sorAc(x.A(2, 9)); kapa(x, 2); chk('iki kez sorunca da', E.simdi(x.A(2, 9)).q === q, E.simdi(x.A(2, 9)).q);
}
{ // koşasım yok: sebep sorusu ve Kheiron'un kartı; öne alma Kheiron'a gider
  const g = [0, 1, 2, 3, 4, 5, 6].find(g => ac(kur(), g).sec.some(s => s.y === 'Bugün hiç koşasım yok')), x = kur(); ac(x, g); let v = bas(x, g, 'Bugün hiç koşasım yok'); chk('sebepler', v.sec.some(s => s.y === 'Yorgunum') && v.sec.some(s => s.y === 'Üşeniyorum'), v.sec.map(s => s.y)); v = bas(x, g, 'Yorgunum'); chk('sürer', !!v.metin);
  const y = kur(), h = [0, 1, 2, 3, 4, 5].find(g => ac(kur(), g).sec.some(s => /^Yarınki koşuyu/.test(s.y))); if (h != null) { ac(y, h); bas(y, h, 'Yarınki koşuyu bugün yapabilir miyim?'); kapa(y, h); chk('Kheiron cevaplar', y.S.eir.kart && /^k\.bugun/.test(y.S.eir.kart.q), y.S.eir.kart); } else chk('öne alma hiç çıkmadı', false);
}
{ // kapalı gün; nabız yüksek; kaçan koşu
  const x = kur(); E.ctx(x.A(0, 9)).E.not.push({ konu: 'gun', w: 2, deger: 'kapali', bas: x.gun(0), kaynak: 'bos', d: x.gun(0) - 9 }); const v = ac(x, 0); chk('kapalı gün', v.sec.some(s => s.y === 'Çarşamba neden boş?'), v.sec.map(s => s.y)); chk('kapalı söz', /[Çç]arşambaları/.test(bas(x, 0, 'Çarşamba neden boş?').metin));
  const y = kur(); y.cm.adv = [{ d: C.dayStart(y.an(2, 12)), at: y.an(2, 9), kind: 'easy', km: 5 }]; chk('kaçtı', ac(y, 3).sec.some(s => s.y === 'Kaçırdığım koşuyu telafi edeyim mi?')); const z = kur({}, {}); z.cm.rec = { rhr: { base: 54, sd: 2, now: 62, d: 8, thr1: 5, thr7: 2, up: true, fresh: true, trend: 0, series: [] } }; chk('nabız', ac(z, 2).sec.some(s => s.y === 'Nabzım bu sabah neden yüksek?')); ac(z, 2); bas(z, 2, 'Nabzım bu sabah neden yüksek?'); bas(z, 2, 'Yorgunum'); chk('yorgun', z.S.journal['day' + z.gun(2)].state === 'tired');
}
bitir('eir-5');

// Eir'in koşu kayıtlarından gördükleri: her not koşucunun verisiyle tutar, etkisi olmayanda çıkmaz, plana dokunanlar planı gerçekten değiştirir, silinince bırakır
const { C, kosucu, chk, bitir, H, DAY, BAS } = require('./eir-kosucu.cjs'), E = C.eir;
let sd = 11; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, gur = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.7;
// 60 hafta geçmiş; nabız = 60 + 32 * hız + gürültü + ek(koşu, önceki koşudan bu yana gün, önceki koşu)
function kos({ w = 'e.e.e.l', ek = () => 0, sic = () => 14, km = { e: 6.2, l: 12 }, yay = 0.3, cad, elev, serbest, hafta = 60, saat = 19, atla = () => 0 } = {}) {
  const x = kosucu({ n: 4, saat }), r0 = []; for (const i in x.perf) delete x.perf[i]; x.runs.length = 0; let o = null; x.dec = {};
  for (let g = -hafta * 7; g < 0; g++) { const k = w[((g % 7) + 7) % 7]; if (k === '.' || atla(g)) continue; const r = x.ekle(BAS + g * DAY + saat * H, 'easy', (km[k] || 6) + yay * gur()), v = 2.45 + 0.35 * rnd(); r.v = v; r.time = r.dist / v; r.wx = { temperature: sic(g) + 2 * gur(), precip: 0 }; if (cad) r.cad = cad(g); if (elev != null) r.elev = elev * r.dist / 1000; x.perf[r.id] = { hr: 60 + 32 * v + 1.5 * gur() + ek(r, o ? g - o.g : 9, o, g), mx: 190, be: {} }; o = { g, k }; }
  return x;
}
const D = (x, g = 0) => { const a = x.A(g, 9); Object.assign(a, x.ust); return { a, L: E.defter(a), n: id => E.defter(a).find(y => y.id === 'g.' + id) }; };
{ // az koşu: not yok
  const x = kos({ hafta: 4 }); chk('az koşu', !D(x).L.length, D(x).L);
}
{ // etkisi olmayan otuz koşucu: planı değiştiren ölçüm notu ("nabzın yükseliyor") çıkmaz; her cümle dolu
  let y = 0; for (let i = 0; i < 30; i++) { const x = kos({ w: i % 2 ? 'ee.e.l.' : 'e.e.e.l', sic: g => 15 + 12 * Math.sin(g / 58), cad: () => 170 + gur(), elev: 2 }), d = D(x); for (const k of ['ardi', 'topar', 'sicak']) if (d.n(k) && d.n(k).plan) y++; for (const n of d.L) chk('dolu', !/undefined|NaN|null|\{/.test(n.metin) && n.metin.length < 200, n.metin); chk('kaynak', d.L.every(n => n.sor === 'def.dokun.kayit' && E.defterDokun(d.a, n.id))); }
  chk('yanlış alarm', y <= 2, y);
}
{ // arka arkaya gün, uzun koşudan sonrası, sıcak: her biri bulunur, etkiye geçer, silinince bırakır, geri alınca döner
  for (const [k, o, f] of [['ardi', { w: 'ee.e.l.', ek: (r, a) => a === 1 ? 5 : 0 }, 'ardi'], ['topar', { w: 'e.e.l.e', ek: (r, a, p) => p && p.k === 'l' && a === 2 ? 5 : 0 }, 'topar'], ['sicak', { sic: g => 15 + 12 * Math.sin(g / 58), ek: (r) => 0.5 * (r.wx.temperature - 15) }, 'sicakZor']]) {
    const x = kos(o), d = D(x), n = d.n(k); chk(k, n && n.plan, d.L.map(y => y.metin)); if (!n) continue; chk(k + ' etki', E.etki(d.a)[f]); const s = E.defterSil(d.a, 'g.' + k); chk(k + ' silindi', !D(x).n(k) && !E.etki(D(x).a)[f] && /Kheiron/.test(s.metin), s); s.geri(); chk(k + ' geri', !!D(x).n(k) && !!E.etki(D(x).a)[f]);
  }
}
{ // alışılan yol: yakın kolay koşu o uzunlukta yazılır, uzağı değişmez
  const ses = () => [{ k: 'easy', km: 5.7 }, { k: 'easy', km: 6.6 }, { k: 'easy', km: 6.0 }, { k: 'easy', km: 4 }, { k: 'long', km: 6.5 }, { k: 'easy', km: 6.5, done: 1 }], x = kos({ yay: 0.1 }), d = D(x), S = ses(); chk('yol notu', d.n('tur') && /6,[123] km/.test(d.n('tur').metin), d.n('tur')); E.yolaYaz(d.a, S, k => 'T' + k); const t = +/koşularını Kheiron tam (\d+,\d)/.exec(d.n('tur').metin)[1].replace(',', '.'); chk('yazılır', S[1].km === t && S[2].km === t && S[1].text === 'T' + t && S[0].km === 5.7 && S[3].km === 4 && S[4].km === 6.5 && S[5].km === 6.5, S);
}
{ // uzun koşunun sonunda yükselen nabız: uzun koşu uzamaz
  const kur = p => { const x = kos({ w: 'e.e.e.l' }); const a = x.A(0, 9), U = a.runs.filter(r => r.dist > 10000); a.dec = Object.fromEntries(U.map(r => [r.id, { p, h: p, k: null }])); return { a, enc: Math.max(...U.slice(-3).map(r => r.dist)) / 1000 }; };
  const k = kur(0.07), i = kur(0.01), H1 = (y, km) => { const ses = [{ k: 'long', km }]; E.hafta(y.a, ses, { kolay: k => k, uzun: k => 'U' + k }); return ses[0].km; }; chk('kayma notu', E.defter(k.a).some(n => n.id === 'g.kayma' && n.plan) && E.defter(i.a).some(n => n.id === 'g.kayma' && !n.plan)); chk('uzamaz', H1(k, 15) <= k.enc + 0.1 && H1(k, 9) === 9 && H1(i, 15) === 15, [H1(k, 15), H1(i, 15)]);
}
{ // son üç ayda hiç koşulmayan gün: "Kheiron da oraya koşu yazmıyor" yalnız takvim gerçekten boş bırakıyorsa söylenir, serbest günlerde hiç söylenmez
  const x = kos({ w: 'ee.eeel', atla: g => { const w = ((g % 7) + 7) % 7; return ![1, 6].includes(w) && (g + 7000) % 3 > 0; } }), d = D(x), n = d.n('gunler'); chk('boş gün', n && /çarşamba hiç koşmamışsın/.test(n.metin), n); chk('doğru söyler', /yazmıyor/.test(n.metin) === ![x.plan(0, 9), x.plan(7, 9)].some(p => p.cal.days.some(y => y.dow === 2 && y.si != null)), n); E.haftaYaz(E.ctx(x.A(0, 7)), 'gunluk'); chk('serbestte yok', !/yazmıyor/.test(D(x).n('gunler').metin));
}
{ // ayakkabı: kalan yol, sınırı geçen, eskiyen, yalnız bir kez haber; ayakkabısı yazılmamış koşucuda hiçbiri yok
  const x = kos(); chk('ayakkabısız', !D(x).L.some(n => /^g\.ayak/.test(n.id))); const N = x.runs.length; x.runs.forEach((r, i) => { r.gear = i < N / 2 ? 'a' : 'b'; }); const y = km => { x.ust = { ayak: [{ id: 'a', name: 'Eski Bir', km: 720, retired: true }, { id: 'b', name: 'Yeni İki', km }] }; return D(x); };
  chk('kalan', /Yeni İki ile 300 km/.test(y(300).n('ayak').metin) && /ay sonra/.test(y(300).n('ayak').metin), y(300).n('ayak')); chk('geçti', /sınırın 600 km'ydi/.test(y(650).n('ayak').metin)); chk('eski', /Eski Bir seni 720 km/.test(y(300).n('ayakeski').metin), y(300).n('ayakeski')); x.S.shoeReminder = 400; chk('Ayarlar sınırı', /400 km/.test(y(300).n('ayak').metin)); delete x.S.shoeReminder;
  x.S.journal['run' + x.runs.at(-1).id] = { effort: '3' }; const sor = (g, s) => { const a = Object.assign(x.A(g, s), y(650) && x.ust); E.bakim(a); return E.goster(a); }; let k = 0; for (let g = 0; g < 12; g++) { if (g % 2) { const r = x.ekle(x.an(g, 19), 'easy', 6); r.gear = 'b'; x.S.journal['run' + r.id] = { effort: '3' }; } for (const s of [9, 12, 21]) { const v = sor(g, s); if (v && v.yeni && v.q === 'ayak.sinir') k++; } } chk('bir kez haber', k === 1, k);
}
{ // eski düzende hiçbir etkisi yok
  const x = kosucu({ n: 3, eski: 1 }), a = x.plan(0, 9); chk('eski düzen', !x.S.eir && !a.a._gor);
}
bitir('eir-8');

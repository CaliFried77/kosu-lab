// Eir 3b: sıklık ayarı, "Bunu bir daha sorma", üç cevapsızdan sonra seyrelme. Sınama sorusu: her gün hazır duran bir olağan soru
const { C, kosucu, chk, bitir } = require('./eir-kosucu.cjs'), E = C.eir; let ac = 0;
E.ekle({ soru: [[30, X => ac && X.h < 14 ? { q: ['duzen.gun', 'hafta', 'bacak', 'tani.yer'][X.d % 4], tur: 'olagan', grup: X.d % 4 ? 'gunluk' : 'duzen', v: { gun: 2 } } : null]] });
// 28 gün boyunca olağan sorular; koşu günleri kendi sorusunu getirir
const say = (o, cevap = 0, f = () => {}) => { ac = 1; const x = kosucu({ n: 3, saat: 17, S: o }), L = []; for (let g = 0; g < 35; g++) { if ([0, 2, 6].includes(g % 7)) x.ekle(x.an(g, 17), 'easy', 5); f(x, g); let v = x.ac(g, 9).v, n = 0; if (v && v.yeni && v.q) { L.push([g, v.q, v.tur]); if (cevap && v.sec.length) x.ac(g, 9, v.sec[0].n); } for (const s of [10, 12]) { const y = x.ac(g, s).v; if (y && y.yeni && y.q) { L.push([g, y.q, y.tur]); n++; } } } ac = 0; return { x, L, o: L.filter(q => q[2] === 'olagan') }; };
const enCok = L => Math.max(0, ...Array.from({ length: 29 }, (_, g) => L.filter(q => q[0] >= g && q[0] < g + 7).length));
{
  const az = say({ eirSik: 'az' }, 1), de = say({}, 1), si = say({ eirSik: 'sik' }, 1); chk('az', enCok(az.o) === 1 && az.o.every(q => q[1] === 'duzen.gun'), az.o); chk('dengeli', enCok(de.o) === 2, de.o); chk('dengeli arada gün', de.o.every((q, i) => !i || q[0] - de.o[i - 1][0] >= 2), de.o); chk('sık', enCok(si.o) >= 3 && enCok(si.o) <= 4, si.o);
  for (const [ad, z] of [['az', az], ['dengeli', de], ['sık', si]]) { chk('aynı gün iki soru yok ' + ad, z.o.every(q => z.L.filter(y => y[0] === q[0]).length === 1), z.L); } const K = z => z.L.filter(q => q[2] === 'kosu').length; chk('koşu soruları her kademede aynı', K(az) === K(si) && K(az) > 3, [K(az), K(de), K(si)]);
  const a2 = say({ eirSik: 'az' }, 0, (x, g) => { if (g === 3) x.gunlukYaz(g, { ill: 'down' }); }); chk('azda hastalık sorulur', a2.L.some(q => /^hasta/.test(q[1]))); const s0 = say({ eirSik: 'sik' }, 0), d0 = say({}, 0); chk('sık seyrelir', enCok(s0.o.slice(3)) <= 2, s0.o); chk('dengeli seyrelir', enCok(d0.o.slice(3)) <= 1, d0.o); chk('ayar değişmez', s0.x.S.eirSik === 'sik' && !d0.x.S.eirSik);
}
{ // bir daha sorma: cevap sayılır, konu gelmez, geri açılınca gelir; ağrı ve hastalıkta yok
  ac = 1; const x = kosucu({ n: 3, saat: 17 }); let g = 0, v; for (; g < 9; g++) { v = x.ac(g, 9).v; if (v && v.tur === 'olagan') break; } chk('düğme var', v.birdaha); const a = x.A(g, 9), konu = v.q; E.birdaha(a); const w = E.simdi(a); chk('söz', w.q === 'ay.birdaha.tamam' && !w.sec.length); chk('kayıt', x.S.eirSus.join() === konu && x.S.eir.soru.at(-1).a === -1, x.S.eirSus); for (let i = g + 1; i < g + 40; i++) chk('gelmez', (x.ac(i, 9).v || {}).q !== konu); chk('yedek', E.gecerli(x.S)); delete x.S.eirSus; let geri = 0; for (let i = g + 40; i < g + 80; i++) if ((x.ac(i, 9).v || {}).q === konu) geri = 1; chk('geri açılınca', geri);
  const y = kosucu({ n: 3, saat: 17 }); y.gunlukYaz(0, { pain: '1' }); chk('ağrıda yok', y.ac(1, 9).v.birdaha === false); ac = 0; chk('bozuk sıklık', !E.gecerli({ eirSik: 'cok' }) && E.gecerli({ eirSik: 'sik' }));
}
bitir('eir-3b');

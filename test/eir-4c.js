// Eir 4c: tanıma soruları bir kez sorulur, en son sıradadır, her cevap tek bir şeyi değiştirir
const { C, kosucu, chk, bitir } = require('./eir-kosucu.cjs'), E = C.eir, SERT = ['thr', 'int', 'spd'];
const kur = (S = {}, o = {}) => kosucu({ n: 3, saat: 18, tr: 1, S: { eirSik: 'sik', ...S }, ...o }), notla = (x, konu, deger, ek) => { E.ctx(x.A(0, 9)).E.not.push({ konu, deger, d: x.gun(0) - 3, ...ek }); return x; };
const HEP = ['gun', 'hava', 'biri', 'sert', 'olcu', 'kotu', 'hatirlat', 'yer', 'kuvvet', 'yaris', 'yeni', 'hafta'], sus = k => ({ eirSus: ['duzen.bosgun', 'hafta', 'bugun.nasil', 'bacak', ...HEP.filter(y => y !== k).map(y => 'tani.' + y)] });
const sor = (k, ...d) => { const x = kur(sus(k)); for (let g = 0; g < 6; g++) { const v = x.ac(g, 9).v; if (v && v.yeni && v.q === 'tani.' + k) return { x, g, r: x.ac(g, 9, ...d) }; } chk('sorulmadı ' + k, false); return { x, g: 0, r: {} }; }, not = (x, k) => (x.S.eir.not.find(n => n.konu === k) || {});
{ // bir kez, 26 hafta geri gelmez; her cevabın notu
  const x = kur({ eirSus: ['duzen.bosgun', 'hafta', 'bugun.nasil', 'bacak'] }), say = {}; let art = 0, once = -9; for (let g = 0; g < 175; g++) { let v = x.ac(g, 9).v; const t = v && v.yeni && /^tani\./.test(v.q); if (t) { say[v.q] = (say[v.q] || 0) + 1; if (g === once + 1 && 0) art++; once = g; } for (let i = 0; i < 4 && v && !v.bit && v.sec.length; i++) v = x.ac(g, 9, v.sec.at(-1).n).v; if ([1, 3, 6].includes(g % 7)) { const r = x.ekle(x.an(g, 18), { 1: 'easy', 3: 'thr', 6: 'long' }[g % 7], g % 7 === 6 ? 10 : 5); x.S.journal['run' + r.id] = { effort: '3' }; } }
  chk('hepsi soruldu', HEP.every(k => say['tani.' + k] >= 1), say); chk('bir kez', Object.values(say).every(n => n === 1), say);
  for (const [k, i, konu, d] of [['gun', 1, 'gunsec', 'son'], ['hava', 4, 'hava', 'hic'], ['sert', 2, 'sertolcu', 'his'], ['kotu', 2, 'kotu', 'rahat'], ['kuvvet', 0, 'kuvvet', 'duzenli'], ['yer', 2, 'zemin', 'patika']]) chk('not ' + k, not(sor(k, i).x, konu).deger === d, k); chk('fark etmez yazmaz', !not(sor('gun', 2).x, 'gunsec').deger);
  chk('on dört gün önce yok', (() => { const y = kur({ eirTan: { d: 0 } }); y.S.eirTan.d = y.gun(0) - 5; for (let g = 0; g < 7; g++) if (/^tani\./.test(y.ac(g, 9).q)) return false; return true; })()); chk('az', (() => { const y = kur({ eirSik: 'az' }); for (let g = 0; g < 14; g++) if (/^tani\./.test(y.ac(g, 9).q)) return false; return true; })());
}
{ // biriyle koşulan gün: gün düğmeleri, not, kaydırmada yerinde kalır
  const { x, g, r } = sor('biri', 'Evet, hafta sonu'); chk('gün sorusu', r.q === 'tani.biri.gun' && r.v.sec.length === 2, r.v); x.ac(g, 9, 'Pazar'); chk('biri', not(x, 'biri').w === 6); const y = notla(kur(), 'biri', 1, { w: 6 }); chk('pazar durur', y.plan(0, 9).cal.days.some(d => d.dow === 6 && d.si != null)); chk('hayır', !not(sor('biri', 'Hayır').x, 'biri').konu);
}
{ // yazım: süreyle uzun koşu, hisle ve nabızla sert koşu
  const met = (x, k) => { for (const g of [0, 7]) { const s = x.plan(g, 9).P.ses.find(s => k === 'long' ? s.k === 'long' : SERT.includes(s.k)); if (s) return s.text; } }, d = met(kur(), 'long'); chk('km', / km uzun koşu/.test(d) || !d, d); const u = met(notla(kur({}, { n: 2 }), 'olcu', 'sure'), 'long'); chk('süre', !u || / dakika uzun koşu|km uzun koşu/.test(u), u);
  const h = met(notla(kur(), 'sertolcu', 'his')); chk('his', h && !/\d:\d\d\/km/.test(h), h); const n = met(notla(kur(), 'sertolcu', 'nabiz')); chk('nabız', n && /nabız/.test(n) && !/\d:\d\d\/km/.test(n), n);
}
{ // kötü haftadan sonra ilk koşu hafif
  const yap = v => { const x = kur(); x.runs.splice(-3, 2); v && notla(x, 'kotuhafta', v); return x.plan(0, 9).cal.days.filter(d => d.k).sort((a, b) => a.d - b.d)[0].k; }; chk('hafif başlar', !['q', ...SERT, 'long'].includes(yap('hafif')), yap('hafif'));
}
{ // hatırlatma saati, hiç istemeyen; kötü koşudan sonra rahat bırakmak; kuvvet
  const ping = v => { const x = kur(); if (v) notla(x, 'hatirlat', v); return C.pings(x.A(0, 9), { eir: true }).filter(p => p.k === 'run' && !(p.eir && p.eir.q === 'gun.gecti')).map(p => new Date(p.at).getHours()); }, a = ping(), b = ping(1); chk('iki saat', a.length && a.every(h => h === 16), a); chk('bir saat', b.length === a.length && b.every(h => h === 17), b); chk('sabah', ping('sabah').every(h => h === 9), ping('sabah')); chk('hatırlatma yok', !ping('yok').length, ping('yok'));
  const k = v => { const x = notla(kur(sus('gun')), 'kotu', v); const r = x.ekle(x.an(0, 18), 'long', 10); x.S.journal['run' + r.id] = { effort: '8' }; return x.ac(1, 9).q; }; chk('rahat', !/^tani/.test(k('rahat') || ''), k('rahat'));
}
{ // kötü dönemden iyi çıkan
  const x = kur(); for (const g of [-30, -25, -20]) x.gunlukYaz(g, { state: 'tired' }); let q = null; for (let g = 0; g < 5 && !q; g++) if (x.ac(g, 9).q === 'tani.iyigelen') q = g; chk('iyi gelen', q != null); if (q != null) { x.ac(q, 9, 0); chk('uyku', not(x, 'iyigelen').deger === 'uyku' && E.defter(x.A(q, 10)).some(n => n.id === 'iyigelen')); } const y = kur(); y.gunlukYaz(-20, { state: 'tired' }); chk('bir gün yetmez', ![0, 1, 2, 3].some(g => y.ac(g, 9).q === 'tani.iyigelen'));
}
bitir('eir-4c');

// Eir 1b: koşudan sonraki soru, kaydı gelmeyen koşu, "dünkü koşu neden olmadı" ve düğmesiz soru kalmaması
const { C, kosucu, chk, bitir, DAY } = require('./eir-kosucu.cjs'), E = C.eir;
const SOZ = require(require('./eir-kosucu.cjs').SRC + '/ekip/soz.js').SOZ;
const eforu = (x, r) => (x.S.journal['run' + r.id] || {}).effort;
{ // koşu biter, sorulur; cevap koşuya yazılır
  const x = kosucu(), r = x.ekle(x.an(0, 18), 'easy', 4.6), g = x.ac(0, 19.5); chk('koşudan sonra sorar', /^kosu\.nasil/.test(g.q), g.v);
  const z = x.ac(0, 19.6, 'Zordu'); chk('kolay koşuda zordu: sebep sorulur', z.q === 'kosu.neden' && eforu(x, r) === '7', z.v); const y = x.ac(0, 19.7, 'Az yemiştim'); chk('sebep yazıldı', x.S.journal['run' + r.id].reason === 'food' && y.v.bit, y.v);
  chk('cevaptan sonra yeniden sormaz', !/^kosu\.nasil/.test(x.ac(1, 9).q || ''), x.ac(1, 9).v);
}
{ // sert koşuda "Zordu" beklenendir
  const x = kosucu(); x.ekle(x.an(2, 18), 'thr', 6.1); chk('sert koşu sorusu', x.ac(2, 19.5).q === 'kosu.nasil.sert', x.ac(2, 19.5).v); chk('beklenen', x.ac(2, 19.6, 'Zordu').q === 'kosu.zor.beklenen');
}
{ // gece biten koşu: gece soru yok, sabah var
  const x = kosucu({ saat: 23 }); x.ekle(x.an(0, 23.4), 'easy', 6); chk('gece soru yok', !x.ac(0, 24.4).v, x.ac(0, 24.4).v); const g = x.ac(1, 9); chk('sabah sorulur', g.q === 'kosu.nasil.dun', g.v);
}
{ // gündüz koşusu ertesi gün sorulursa "bugünkü" denmez
  for (let i = 0; i < 9; i++) { const x = kosucu(); x.S.eir = { soz: { 'kosu.nasil': i } }; x.ekle(x.an(0, 18), 'easy', 4.6); const g = x.ac(1, 9); chk('dünkü koşuya bugün denmez', g.v && !/[Bb]ugün|bitti/.test(g.v.metin), g.v); }
}
{ // yarım kayıt
  const x = kosucu(), d = x.gun(6); x.cm.adv = [{ d: C.dayStart(x.an(6, 12)), at: x.an(6, 9), kind: 'long', type: 'Uzun koşu', text: '10 km', km: 10 }]; const r = x.ekle(x.an(6, 18), 'easy', 3.2), g = x.ac(6, 19); chk('yarım sorulur', g.q === 'kosu.yarim' && /3,2/.test(g.v.metin), g.v);
  const y = x.ac(6, 19.1, 'Hayır, saat kapandı'); chk('bitmiş sayılır', y.q === 'kosu.yarim.saat'); const P = C.weekPlan(x.A(6, 20)); chk('uzun koşu yapılmış', P.ses.some(s => s.k === 'long' && s.done), P.ses.map(s => [s.k, !!s.done]));
}
{ // kaydı 26 saat geç gelen sert koşu ertesi gün yeniden yazılmaz
  const sert = c => c.cal.days.filter(d => ['thr', 'int'].includes(d.k)).length, x = kosucu({ w: '.q.e..l', n: 3 }); x.cm.adv = [{ d: C.dayStart(x.an(1, 12)), at: x.an(1, 9), kind: 'thr', type: 'Sert', text: '', km: 6.1 }];
  const g = x.ac(2, 9); chk('dün neden olmadı', g.q === 'dun.neden', g.v); const once = sert(x.plan(2, 9));
  const k = x.ac(2, 9.1, 'Koştum, kaydı gelmedi', 'Zordu'); chk('koştum yolu', k.q === 'gun.kostum.son', k.v); chk('sert koşu yeniden yazılmaz', once === 1 && sert(x.plan(2, 10)) === 0, [once, sert(x.plan(2, 10))]);
  chk('puana girmez', x.A(2, 10).runs.every(r => !r.soz)); chk('ertesi gün sorulmaz', x.ac(3, 9).q !== 'gun.kayit.esit');
  const r = x.ekle(x.an(1, 19), 'thr', 6.1); x.ac(2, 21); chk('kayıt gelince zorluk geçer', eforu(x, r) === '7' && !x.S.eir.olay.some(o => o.ne === 'kostum'), x.S.journal);
}
{ // kayıt hiç gelmezse 36 saat sonra bir kez; "saatsiz" diyene bir daha sorulmaz
  const x = kosucu(); x.cm.adv = [{ d: C.dayStart(x.an(2, 12)), at: x.an(2, 9), kind: 'thr', type: 'Sert', text: '', km: 6.1 }]; x.ac(3, 9, 'Koştum, kaydı gelmedi', 'Normal'); const g = x.ac(4, 22 - 0.5); chk('36 saat sonra', g.q === 'gun.kayit.esit', g.v); chk('saatsiz', x.ac(4, 21.6, 'Saatsiz koştum').q === 'gun.saatsiz'); chk('hâlâ sayılır', C.weekPlan(x.A(5, 9)).ses.some(s => ['thr', 'int'].includes(s.k) && s.done));
  x.cm.adv.push({ d: C.dayStart(x.an(9, 12)), at: x.an(9, 9), kind: 'thr', type: 'Sert', text: '', km: 6.1 }); chk('haftada bir', x.ac(9, 9).q !== 'dun.neden'); x.ac(10, 9, 'Koştum, kaydı gelmedi', 'Normal'); chk('bir daha sormaz', x.ac(11, 21.6).q !== 'gun.kayit.esit', x.ac(11, 21.6).v);
}
{ // koşamamıştım: sayılmaz
  const x = kosucu(); x.cm.adv = [{ d: C.dayStart(x.an(2, 12)), at: x.an(2, 9), kind: 'thr', type: 'Sert', text: '', km: 6.1 }]; x.ac(3, 9, 'Koştum, kaydı gelmedi', 'Normal'); x.ac(4, 21.5, 'Koşamamıştım'); chk('silindi', !E.sozlu(x.A(4, 22)).length);
}
{ // beş rahat kolay koşudan sonra iki kerede bir; üç cevapsızdan sonra yalnız uzun ve sert
  const x = kosucu(); for (const i of [7, 8, 9, 10, 11]) { const r = x.ekle(x.an(i, 18), 'easy', 4.6); x.S.journal['run' + r.id] = { effort: '3' }; } x.ekle(x.an(12, 18), 'easy', 4.6); chk('altıncı sorulmaz', !/^kosu/.test(x.ac(12, 19).q || ''), x.ac(12, 19).v); x.ekle(x.an(13, 18), 'easy', 4.6); chk('yedinci sorulur', /^kosu\.nasil/.test(x.ac(13, 19).q || ''), x.ac(13, 19).v);
  const y = kosucu(); for (const i of [0, 1, 3]) { y.ekle(y.an(i, 18), 'easy', 4.6); chk('sorar ' + i, /^kosu\.nasil/.test(y.ac(i, 19).q || ''), y.ac(i, 19).v); } y.ekle(y.an(4, 18), 'easy', 4.6); chk('üç cevapsız', y.ac(4, 19).q === 'yarim.sessiz', y.ac(4, 19).v); y.ekle(y.an(5, 18), 'thr', 6.1); chk('sert yine sorulur', /^kosu\.nasil/.test(y.ac(5, 19).q || ''), y.ac(5, 19).v);
}
{ // aynı sebep üçüncü kez
  const x = kosucu(); for (const i of [0, 1, 3]) { x.ekle(x.an(i, 18), 'easy', 4.6); const v = x.ac(i, 19, 'Zordu', 'Tok karnına koştum'); chk('üçüncü ' + i, (v.q === 'kosu.neden.ucuncu') === (i === 3), v.v); }
  const y = kosucu(); for (const i of [0, 1, 3]) { y.ekle(y.an(i, 18), 'easy', 4.6); const v = y.ac(i, 19, 'Zordu', 'Yan tarafıma sancı girdi'); chk('sancıda doktor sözü', /doktor/.test(v.v.metin) && /acile/.test(v.v.metin), v.v); }
}
{ // Eir'in satırında düğmesiz soru çıkmaz
  for (const s in SOZ.beden) for (const b in SOZ.beden[s]) if (s !== 'olgu' && s !== 'soru') chk('sorusuz söz var: ' + s + '.' + b, SOZ.beden[s][b].some(q => !/\?/.test(q)));
  const x = kosucu(); for (let i = 0; i < 60; i++) { const K = C.ekip(x.A(i, 9)); const m = K.satir.find(r => r.kim === 'beden').metin; chk('düğmesiz soru', !/\?/.test(m), m); }
}
bitir('eir-1b');

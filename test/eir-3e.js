// Eir 3e: defterdeki notlar: söz, düzeltme, silme, geri alma, baştan tanıma, yirmi not sınırı
const { C, kosucu, chk, bitir } = require('./eir-kosucu.cjs'), E = C.eir;
const kur = N => { const x = kosucu({ n: 3, saat: 17 }), a = x.A(0, 9), X = E.ctx(a); X.E.not.push(...N.map(n => ({ d: X.d - 10, ...n }))); return { x, a, X, L: () => E.defter(x.A(0, 9)).filter(n => !n.id.startsWith('g.')) }; }, m = (N, ...r) => kur(N).L().map(n => n.metin);
{ // her not kendi cümlesi, en yenisi üstte; sözü olmayan bilgi görünmez
  const { L, a, X } = kur([{ konu: 'istek', deger: 'kafa' }, { konu: 'engel', deger: 'yorgun' }, { konu: 'sakat', deger: 'gecti' }, { konu: 'sakat2', deger: 1 }, { konu: 'gun', deger: 'kapali', w: 2, bas: 1, d: C.lday(Date.now()) * 0 + 1 }, { konu: 'rast', ad: 'x', bit: 1e9 }, { konu: 'saatsiz', deger: 1 }, { konu: 'saatsiz', deger: 1 }]); X.E.not[0].d = X.d; const l = L();
  chk('sıra ve sayı', l.length === 4 && l[0].id === 'istek' && l.at(-1).id === 'gun2', l.map(n => n.id)); chk('tarih', /^Bunu \d+ \S+'(ta|da|te|de) söylemiştin/.test(E.defterDokun(a, 'istek')), E.defterDokun(a, 'istek'));
}
{ // Kheiron'la ilgili cümle yalnız doğruysa durur; kapalı güne koşulduysa "koşu yok" denmez
  const { x, X, L } = kur([]); X.E.not.push({ konu: 'gun', deger: 'kapali', w: 5, d: X.d, bas: X.d }); chk('koşu yok', /O günden beri/.test(L()[0].metin), L()); x.ekle(x.an(5, 17), 'easy', 5); chk('koşunca cümle düşer', E.defter(x.A(6, 9))[0].metin === 'Cumartesiler sana uymuyormuş, bunu sen söyledin.', E.defter(x.A(6, 9))[0]);
  chk('yorgun gün', /yorgun oluyorsun/.test(m([{ konu: 'gun', deger: 'kapali', w: 2, neden: 'yorgun' }])[0])); chk('boş gün', /hiç koşmamıştın/.test(m([{ konu: 'gun', deger: 'kapali', w: 2, kaynak: 'bos' }])[0])); chk('yalnız bu hafta görünmez', !m([{ konu: 'gun', deger: 'kapali', w: 2, bas: 1, son: 1e6 }]).length);
  const k = kur([{ konu: 'gun', deger: 'kapali', w: 2, kaynak: 'kendi' }, { konu: 'yer', k: 'q', w: 3 }]).L(); chk('Kheiron kendi aldı', k.length === 1 && /sert koşunu perşembeye aldı/.test(k[0].metin) && k[0].sor === null, k); chk('sert yoksa', /Sert koşular bu yüzden planında/.test(m([{ konu: 'istek', deger: 'hiz' }])[0]));
}
{ // düzeltme: aynı sorunun düğmeleri; yeni cevap eskisinin yerine geçer. Gün "Uyuyor" deyince açılır
  const { a, X, L } = kur([{ konu: 'istek', deger: 'kafa' }, { konu: 'gun', deger: 'kapali', w: 2, bas: 1 }]), d = E.defterDuzelt(a, 'istek'); chk('düğmeler', d.sec.length === 5 && d.sec[0][0] === 'Hızlanmak', d); E.defterSec(a, 'istek', 1); chk('yeni cevap', X.E.not.filter(n => n.konu === 'istek').length === 1 && L().find(n => n.id === 'istek').metin.startsWith('Daha uzun') && L()[0].d === X.d);
  chk('gün sorusu', /Çarşambalar artık sana uyuyor mu/.test(E.defterDuzelt(a, 'gun2').metin)); E.defterSec(a, 'gun2', 1); chk('hâlâ kapalı', !!E.kapali(X, 2)); E.defterSec(a, 'gun2', 0); chk('açıldı', !E.kapali(X, 2) && L().length === 1); chk('çok adımlı pencerede', E.defterDuzelt(kur([{ konu: 'biri', w: 6 }]).a, 'biri').ac === 'tani.biri');
}
{ // silme: not planı da etkilemez, on iki hafta sorulmaz, sayfa kapanana kadar geri gelir
  const { a, X, L } = kur([{ konu: 'hafta', deger: 'degisken' }, { konu: 'sev', deger: 'uzun' }, { konu: 'gun', deger: 'kapali', w: 2, bas: 1 }]), r = E.defterSil(a, 'hafta'); chk('sil sözü', /Kheiron da/.test(r.metin) && L().length === 2 && !E.duzensiz(X)); chk('sorulmaz', E.silindi(X, 'tanis.y2') && !E.silindi(X, 'tanis.y1')); r.geri(); chk('geri', L().length === 3 && !E.silindi(E.ctx(a), 'tanis.y2') && E.duzensiz(E.ctx(a)));
  E.defterSil(a, 'gun2'); chk('gün açılır, sorulmaz', !E.kapali(E.ctx(a), 2) && E.rast(E.ctx(a), 'gun2')); X.S.eirTan = { d: X.d - 60, yol: 'yavas', kalan: [2], sonra: 0 }; X.E.olay.push({ ne: 'sil', d: X.d, k: 'hafta' }); E.goster(a); chk('silinen konu sorulmaz', !(X.E.k && X.E.k.q === 'tanis.y2'));
}
{ // ağrı dönemi ve üşenme sözü kayıttan; yağmur sözü beş fırsattan sonra
  const { x, a, X, L } = kur([]); for (const g of [40, 39, 37]) X.J['day' + (X.d - g)] = { pain: '2' }; for (let i = 0; i < 5; i++) X.E.olay.push({ ne: 'usenson', d: X.d - i - 1, s: i ? 'gerekyok' : 'hakli', gun: 400 }); const l = L(); chk('ağrı', l.some(n => n.id === 'agri' && /3 gün ağrın oldu/.test(n.metin)), l); chk('üşenme', l.some(n => n.metin.includes('çıktığın beş koşunun dördünde')), l); E.defterSil(a, 'agri'); chk('ağrı sözü gizlenir, kayıt durur', !L().some(n => n.id === 'agri') && X.J['day' + (X.d - 40)].pain === '2');
  X.E.not.push({ konu: 'hava', deger: 'hic', d: X.d }); chk('fırsat yok', !L().some(n => n.id === 'hava')); x.runs.slice(-6).forEach(r => { r.wx = { precip: 1, temperature: 9 }; }); chk('yağmurda bile', L().some(n => /Yağmurda bile/.test(n.metin)), L());
}
{ // yirmi birinci not gelince planı değiştirmeyen en eskisi çıkar; baştan tanıma; yedek
  const { x, a, X } = kur([{ konu: 'gun', deger: 'kapali', w: 2, bas: 1, d: 1 }, { konu: 'istek', deger: 'kafa', d: 2 }]); for (let i = 0; i < 19; i++) X.E.not.push({ konu: 'saatsiz', deger: 1, d: X.d }); E.bakim(a); chk('istek çıktı, kapalı gün durdu', !E.not(X, 'istek') && !!E.kapali(X, 2) && X.E.not.length === 20, X.E.not.length); chk('yedek', E.gecerli(x.S));
  X.J['day' + (X.d - 3)] = { pain: '1' }; X.E.soru.push({ d: 1, q: 'tanis.y1', t: 'olagan' }); E.bastan(a); chk('baştan', !X.E.not.length && !X.S.eirTan && !!E.tanisAc(x.A(0, 9)) && X.J['day' + (X.d - 3)].pain === '1' && !X.E.soru.some(s => /^tani/.test(s.q))); E.anlat(a); chk('boş defterden', E.simdi(a).q === 'tanis.1' && X.S.eirTan.yol === 'hizli');
}
bitir('eir-3e');

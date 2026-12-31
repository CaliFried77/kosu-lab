// Eir 2a: koşuyu kaydırmak, gün kapatmak, "Bugün koşabilirim" ve Kheiron'un karar kartı
const { C, kosucu, chk, bitir } = require('./eir-kosucu.cjs'), E = C.eir, SERT = ['thr', 'int', 'spd', 'long'];
const ad = c => c.cal.days.filter(d => d.si != null).map(d => d.dow + d.k), ses = c => c.cal.days.filter(d => d.si != null);
// d gününün "Bu gün olmuyor" düğmesi, Eir'in penceresinde
const olmuyor = (x, g, d, ...dug) => { const a = x.A(g, 9), X = E.ctx(a); E.basla(X, 'plan.olmuyor', { yer: 'p', v: { hg: x.gun(d) } }); for (const y of dug) { const K = X.E.k, o = E.dugmeler(X, K).find(o => o.y === y); if (!o) throw Error('düğme yok ' + y + ' ' + JSON.stringify(E.dugmeler(X, K))); E.cevapla(a, K.q, o.n); } return X.E.k; };
{ // yalnız bu hafta: koşu kayar, düzen değişmez, Eir konuşurken Kheiron susar
  const x = kosucu({ n: 3 }), p0 = x.plan(0, 9), c0 = ses(p0).find(d => d.dow === 2); chk('çarşamba koşu var', !!c0, ad(p0)); const a = x.A(0, 9), X = E.ctx(a); E.basla(X, 'plan.olmuyor', { yer: 'p', v: { hg: x.gun(2) } });
  chk('Eir sorar', /[Çç]arşamba/.test(E.simdi(a).metin), E.simdi(a)); E.cevapla(a, 'plan.olmuyor', 0); chk('kapanış', X.E.k.q === 'neden.buhafta' && X.E.k.bit); const k = x.kart(0, 9), p1 = x.plan(0, 9); chk('Kheiron kartı', /^k\.(engel|tekgun|hickosmadi)/.test(k.q), k.v);
  chk('çarşamba boş', !ses(p1).some(d => d.dow === 2), ad(p1)); chk('koşu eksilmedi', ses(p1).length === ses(p0).length, [ad(p0), ad(p1)]); chk('gelecek hafta aynı', x.plan(7, 9).cal.days.some(d => d.dow === 2 && d.si != null), ad(x.plan(7, 9)));
  if (k.v.sec.some(s => /olsun$/.test(s.y))) { const s = k.v.sec.find(s => /olsun$/.test(s.y)), z = x.kart(0, 9, s.y); chk('gün seçimi', z.q === 'k.alindi' && ses(x.plan(0, 9)).some(d => d.k === c0.k && C.eir.SOZ && s.y.toLowerCase().includes(['pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi', 'pazar'][d.dow])), [z.v, ad(x.plan(0, 9))]); }
}
{ // bu hafta olmasın: koşu düşer, km dağıtılmaz, plan bitmez
  const x = kosucu({ n: 3 }), km0 = x.plan(0, 9).P.ses.map(s => s.km); olmuyor(x, 0, 2, 'Yalnız bu hafta'); let k = x.kart(0, 9); for (let i = 0; i < 3 && k.v && k.v.sec.length; i++) k = x.kart(0, 9, k.v.sec.at(-1).n);
  const p = x.plan(0, 9); chk('koşu düştü', p.kalan === 2 && !p.cal.days.some(d => d.k === 'thr'), ad(p)); chk('km dağıtılmadı', p.P.ses.every(s => km0.some(k => k >= s.km - 0.01)), p.P.ses.map(s => s.km));
}
{ // genelde böyle: o güne bir daha koşu konmaz; aynı hafta ikinci gün kapatılmaz; geri açılır
  for (const n of [2, 3, 4]) {
    const x = kosucu({ n }), once = ses(x.plan(0, 9)).length; const K = olmuyor(x, 0, 2, 'Çarşambalar genelde böyle'); chk('genel ' + n, K.q === 'neden.genel', K.q); const k = x.kart(0, 9); chk('kapandı kartı ' + n, /^k\.(kapandi|baska\.kalici|sayi)$/.test(k.q), k.v);
    let bozuk = 0, az = 99; for (let h = 0; h < 5; h++) { const p = x.plan(h * 7, 9); if (ses(p).some(d => d.dow === 2)) bozuk++; if (h) az = Math.min(az, ses(p).length); for (const d of ses(p)) x.ekle(x.an(h * 7 + d.dow, 18), d.k, p.P.ses[d.si].km); } chk('çarşamba koşu yok ' + n, !bozuk, bozuk); chk('koşu sayısı durur ' + n, az >= once, [az, once]);
    const K2 = olmuyor(x, 1, 6, 'Pazarlar genelde böyle'); chk('ikinci gün sorulur ' + n, ['duzen.ikinci', 'duzen.uc.hep'].includes(K2.q), K2.q); chk('en az iki gün açık', E.acikSay(E.ctx(x.A(1)), -1) >= 2);
    E.gunAc(E.ctx(x.A(35)), 2); chk('geri açıldı', !E.kapali(E.ctx(x.A(35)), 2));
  }
}
{ // "bu aralar": iki hafta kapalı, sonra kendiliğinden açılır
  const x = kosucu({ n: 3 }); olmuyor(x, 0, 2, 'Çarşambalar genelde böyle'); olmuyor(x, 1, 6, 'Pazarlar genelde böyle', 'Bu aralar böyle'); chk('iki hafta', x.kart(1, 9).q === 'k.ikihafta', x.kart(1, 9).v); const X = E.ctx(x.A(1)); chk('pazar kapalı', !!E.kapali(X, 6, x.gun(13)) && !E.kapali(X, 6, x.gun(20)));
}
{ // koşu sayısı: Kheiron sorar, onaysız değişmez
  const x = kosucu({ n: 3 }); olmuyor(x, 0, 2, 'Çarşambalar genelde böyle'); olmuyor(x, 1, 6, 'Pazarlar genelde böyle', 'Hep böyle'); const k = x.kart(1, 9); chk('sayı sorusu', k.q === 'k.sayi.dar' && k.v.sec[0].y === 'İkiye inelim' && +x.S.wkN === 3, k.v); x.kart(1, 9, 'İkiye inelim'); chk('sayı indi', +x.S.wkN === 2 && ses(x.plan(7, 9)).length === 2, ad(x.plan(7, 9)));
}
{ // haftanın sonunda kaçan koşu pazartesi ya da salıya yalnız gelecek hafta aynen duruyorsa geçer
  let tas = 0; for (const w of ['e.q...l', '.q.e..l', 'e..q..l', 'eq...l.', 'ee.q..l']) { const n = w.replace(/\./g, '').length, x = kosucu({ n, w }); for (const d of [3, 4, 5]) if (w[d] !== '.') x.ekle(x.an(d, 18), { e: 'easy', q: 'thr', l: 'long' }[w[d]], 5); const p = x.plan(6, 9), d0 = p.cal.days[0]; if (d0.si == null) continue; const g0 = ses(x.plan(7, 9)).map(d => d.dow + d.k); olmuyor(x, 6, 6, 'Yalnız bu hafta'); const k = x.kart(6, 9); if (k.q !== 'k.pazartesi') { chk('kayacak yer yoksa bırakır', /^k\.(engel\.sigmaz|haftaya)$/.test(k.q), k.v); continue; } tas++;
    const g = x.plan(7, 9), t = x.S.eir.olay.find(o => o.ne === 'tasi'), G = ses(g).filter(d => !(d.d === t.yeni)).map(d => d.dow + d.k); chk('gelecek hafta aynı ' + w, G.join() === g0.filter(q => +q[0] !== C.dowOf?.(t.yeni)).join() || G.length === g0.length, [g0, G]); chk('taşınan koşu yerinde ' + w, ses(g).some(d => d.d === t.yeni), ad(g));
    const r = x.ekle(x.an(t.yeni - x.gun(0), 18), t.k, t.km); const s = x.plan(t.yeni - x.gun(0) + 1, 9); chk('haftanın sayısını kapatmaz ' + w, ses(s).length === g0.length, [g0, ad(s)]); } console.log('  taşınan', tas);
}
{ // hep çıkılmayan gün kaçıran koşucuda ilk dizilimle karşılaştırılır
  const x = kosucu({ n: 3 }), H = E.hesap(E.ctx(x.A(2, 19))); chk('hesap var', H && H.L.length >= 0 && ['bedava', 'kucuk', 'boz'].includes(H.derece), H && H.derece); chk('bugüne konmaz', H.L.every(z => z.d > x.gun(2)));
  chk('kapalı güne konmaz', (() => { E.gunKapat(E.ctx(x.A(2, 19)), 3); return E.hesap(E.ctx(x.A(2, 19))).L.every(z => (z.d - x.gun(0)) % 7 !== 3); })());
}
{ // "Bugün koşabilirim": her boş günde basan koşucu koşu kaybetmez, iki sert koşu art arda gelmez
  for (const n of [2, 3, 4, 5]) { const say = bas => { const x = kosucu({ n }); let k = 0, sert = 0, yan = 0, son = -9, al = 0; for (let g = 0; g < 42; g++) { const a = x.A(g, 9); if (bas && E.bugunVar(a)) { const q = E.bugunKos(a); (say.q = say.q || {})[q.q] = (say.q[q.q] || 0) + 1; if (q.q === 'k.bugun') al++; else if (/olmaz|dun/.test(q.q) && g % 2) { x.kart(g, 9, 'Vazgeçtim'); } } const p = x.plan(g, 9); if (p.kind === 'rest' || p.kind === 'done') continue; const h = SERT.includes(p.kind); x.ekle(x.an(g, 18), p.kind, p.c.km || (p.c.cap ? p.c.cap / 6.5 : 5)); k++; if (h) { sert++; if (g - son === 1) yan++; son = g; } } return { k, sert, yan, al }; };
    const b = say(0), t = say(1); chk('koşu kaybı yok ' + n, t.k >= b.k - 1 && t.sert >= b.sert - 1, [b, t]); chk('art arda sert yok ' + n, t.yan <= b.yan, [b, t]); if (n !== 4) chk('en az bir kez alındı ' + n, t.al > 0, [t, say.q]); }
  // haftada 4 koşanın boş günleri hep koşudan sonradır, ona düğme bu düzende "almam" der
  const x = kosucu({ n: 3 }); chk('ağrıda görünmez', (() => { const g = [0, 1, 2, 3, 4, 5].find(g => E.bugunVar(x.A(g, 9))); if (g == null) return false; x.gunlukYaz(g, { pain: '1' }); return !E.bugunVar(x.A(g, 9)); })());
}
{ // kolay koşu planı yerinden oynatmaz
  const x = kosucu({ n: 3 }), a = x.A(3, 9), X = E.ctx(a); x.ekle(x.an(0, 18), 'easy', 4.6); x.ekle(x.an(2, 18), 'thr', 6.1); const p = ses(x.plan(4, 9)).length; E.kolayKos(E.ctx(x.A(4, 9)), 20); const c = x.plan(4, 9).c; chk('yirmi dakika', c.kind === 'easy' && /20 dakika/.test(c.text), c); x.ekle(x.an(4, 18), 'easy', 3); chk('plan yerinde', ses(x.plan(5, 9)).length === p, ad(x.plan(5, 9)));
}
{ // her sözün yer tutucuları dolar: bütün düğmeler, bütün günler, bütün hafta düzenleri
  for (const n of [1, 2, 3, 4, 5]) for (let g = 0; g < 7; g++) for (const b of [0, 1]) { const x = kosucu({ n, ...(n === 1 && { w: '......l' }) }); const p = x.plan(g, 9); for (const d of ses(p)) { const y = kosucu({ n, ...(n === 1 && { w: '......l' }) }); const a = y.A(g, 9), X = E.ctx(a); E.basla(X, 'plan.olmuyor', { yer: 'p', v: { hg: d.d } }); E.cevapla(a, 'plan.olmuyor', b); const k = E.kart(a); for (let i = 0; i < 4; i++) { const z = E.kart(a); if (!z) break; chk('kart sözü boş ' + z.q, z.metin.length > 5 && !/[{}]|undefined|null/.test(z.metin + z.sec.map(s => s.y)), z); if (!z.sec.length) break; E.kartSec(a, z.q, z.sec.at(-1).n); } C.weekPlan(a); } }
}
chk('yedek', E.gecerli(kosucu().S)); bitir('eir-2a');

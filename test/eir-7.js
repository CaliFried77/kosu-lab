// Günü günden güne değişen koşucu: koşu güne bağlanmaz, bugün koşulabiliyorsa sıradaki koşu bugündür; hiçbir söz ileri bir günü adıyla anmaz, kaçan gün sorulmaz
const { C, kosucu, chk, bitir } = require('./eir-kosucu.cjs'), E = C.eir, HARD = ['thr', 'int', 'spd', 'long'], SERT = HARD.slice(0, 3);
const GUN = /(pazartesi|salı|çarşamba|perşembe|cuma|cumartesi|pazar)(ye|ya|a|yı|e)?( günü| gününe)?\b/i, ILERI = /yarın (?!yine|da |yeniden|akşam|sabah yeniden|öyle|istersen|bak)|civarı .* var/i;
const kur = (o = {}) => { const x = kosucu({ n: 3, ...o }); E.haftaYaz(E.ctx(x.A(0, 7)), 'gunluk'); return x; };
const gecmis = s => /günkü|önce|geçen|sert koştun|uzun koştun|koştuğun|geldi\.|geldi,|boş, acelen|^Bugün /.test(s), say = L => L.flatMap(s => String(s || '').split(/(?<=[.?!])\s+/)).filter(s => GUN.test(s) && !gecmis(s));
{ // tanışma ve yavaş yol
  const x = kosucu({ n: 3, saat: 17, tan: 1 }), a = x.A(0, 9); E.basla(E.ctx(a), E.tanisAc(a), { yer: 'p' }); let v = E.simdi(a); for (const y of ['Şimdi sor', 'Kafamı dinlemek', 'Günden güne değişiyor', 'Vakit', 'Fark etmez', 'Hayır']) v = E.cevapla(a, v.q, v.sec.find(o => o.y === y).n);
  chk('not', E.serbest(x.S) && v.q === 'tanis.son', v); chk('Kheiron', E.kart(x.A(0, 9)).q === 'k.tanis.gunluk'); chk('defter', E.defter(x.A(1, 9)).some(n => /günlere bağlamıyoruz/.test(n.metin)), E.defter(x.A(1, 9)));
}
{ // Ayarlar'dan geri dönüş: plan ilk hâline döner; pazar notu ve ileri kaydırma kalkar
  const x = kosucu({ n: 3 }), h = () => JSON.stringify(x.plan(1).cal.days), h0 = h(); const X = E.ctx(x.A(1, 7)); X.E.not.push({ konu: 'pazar', hf: X.d - 1, gunler: [2], d: X.d }); E.haftaYaz(X, 'gunluk'); chk('pazar kalkar', !x.S.eir.not.some(n => n.konu === 'pazar')); chk('değişir', h() !== h0); E.haftaYaz(E.ctx(x.A(1, 7)), 'ayni'); chk('geri döner', h() === h0);
}
for (const [n, tip] of [[1, 'arada'], [2, 'haftasonu'], [3, 'hep'], [3, 'hic'], [4, 'arada'], [5, 'hep']]) { // altı hafta: her saatte bütün sözler okunur
  const x = kur({ n, ...(n === 1 && { w: '......l' }) }); let son = -9, sertSon = -9, K1, r0 = 7 + n; const rnd = () => (r0 = r0 * 16807 % 2147483647) / 2147483647, yaz = (nerede, L) => { const k = say(L); chk('gün adı: ' + nerede, !k.length, k); for (const s of L) if (ILERI.test(s || '')) chk('ileri gün: ' + nerede, false, s); };
  for (let g = 0; g < 42; g++) {
    const p = x.plan(g, 9), d0 = p.cal.days[0]; chk('serbest', p.cal.serbest); if (p.P.ses.some(s => !s.done && !s.opt) && g - son > 1 && !p.a.runs.some(r => C.lday(r.t) === x.gun(g)) && p.kind === 'rest' && !p.P.lim.wait && !p.P.lim.hard && g - sertSon > 2) chk('sıradaki bugün', false, [n, tip, g, p.c.text]);
    if (SERT.includes(p.kind)) chk('sert arası 72 saat', g - sertSon >= 3, [n, tip, g, sertSon, K1]);
    yaz('Bugün', [p.c.text, p.c.why]); yaz('plan', p.cal.days.map(d => d.why)); yaz('Kheiron', [C.ekip(p.a) && C.ekip(p.a).metin]);
    for (const s of [9, 13, 21, 21.9]) { const { v } = x.ac(g, s); if (v) { chk('koşu günü sorusu yok', !/^(gun|dun)\./.test(v.q), v.q); yaz('Eir', [v.metin]); } const k = E.kart(x.A(g, s)); if (k) yaz('kart', [k.metin]); }
    const B = C.pings(x.A(g, 9), { hm: 'auto', eir: true }); yaz('bildirim', B.map(b => b.title + '. ' + b.body)); chk('gün sorusu bildirimi yok', !B.some(b => b.eir && /^(gun|pazar)/.test(b.eir.q)), B.filter(b => b.eir)); chk('günlük hatırlatma yok', B.filter(b => b.k === 'run' && b.at < x.an(g + 7, 0)).length <= 1, B.length);
    const U = C.upcoming(x.A(g, 9)); chk('yedi gün', U.length === 6 && U.every(u => u.kind));
    if (p.kind !== 'rest' && p.kind !== 'done' && (tip === 'hep' || tip === 'arada' && rnd() < 0.5 || tip === 'haftasonu' && g % 7 > 4)) { const t = x.an(g, 19); x.ekle(t, p.kind, p.km || 4); x.S.journal['run' + x.runs.at(-1).id] = { effort: '4' }; son = g; if (HARD.includes(p.kind)) K1 = p.kind + p.km + C.classify(x.runs.at(-1), x.A(g, 23)).k; if (SERT.includes(p.kind)) sertSon = g; const q = x.plan(g, 22); yaz('bitti', [q.c.text, q.c.why]); }
  }
}
{ // "Bugün koşmak istemiyorum": koşu sırada kalır, ertesi gün yine bugündür; hiçbir gün düğmesi yok
  for (const sebep of [0, 1, 3]) { const x = kur(), p = x.plan(1, 9), a = x.A(1, 12), X = E.ctx(a); chk('koşu var', p.kind !== 'rest', p.c.text); E.basla(X, 'gun.neden', { yer: 'p' }); let v = E.simdi(a), i = 0; while (v && v.sec.length && i++ < 6) v = E.cevapla(a, v.q, i === 1 ? v.sec[sebep].n : v.sec[0].n); E.kapandi(a); const k = E.kart(x.A(1, 12.1)); chk('bekler ' + sebep, k && k.q === 'k.gunluk.bekler' && !k.sec.length && !GUN.test(k.metin), k); chk('bugün boş', x.plan(1, 13).kind === 'rest', x.plan(1, 13).c.text); chk('sırada', x.plan(3, 9).kind !== 'rest' && x.plan(3, 9).kalan === p.kalan, [x.plan(3, 9).kalan, p.kalan]); }
}
{ // dün koşan boş günde koşmak isterse koşu bugüne gelir, öteki günler kapanmaz
  const x = kur(), p = x.plan(1, 9); x.ekle(x.an(1, 19), 'easy', 4.6); x.S.journal['run' + x.runs.at(-1).id] = { effort: '3' }; chk('ertesi boş', x.plan(2, 9).kind === 'rest'); const a = x.A(2, 9); chk('düğme', E.bugunVar(a)); const k = E.bugunKos(a); chk('söz', /^k\.(gunluk|bugun)/.test(k.q), k); chk('kapanan gün yok', !x.S.eir.olay.some(o => o.ne === 'bos' && o.d > x.gun(2)), x.S.eir.olay);
}
bitir('eir-7');

// Eir 2c: koşu günü sohbeti: sorunun saati, sohbet ve bildirim sayısı, sebepler, geç sert koşu, tempo, yorgunluk, üçüncü akşam, kesilen bildirim, Kheiron'un bildirimi
const { C, kosucu, chk, bitir } = require('./eir-kosucu.cjs'), E = C.eir, HR = 36e5, SERT = ['thr', 'int', 'spd'];
const gunu = (x, f = () => true, a = 0) => { for (let g = a; g < a + 14; g++) { const d = x.plan(g, 9).cal.days[0], p = x.plan(g, 9); if (d.si != null && f(p.P.ses[d.si].k)) return g; } throw Error('gün yok'); };
const pen = (x, g, s, dug) => { const a = x.A(g, s); E.bakim(a); let v = E.goster(a); for (const d of dug) { const o = v.sec.find(o => o.y === d || typeof d === 'number' && o.n === d); if (!o) throw Error(v.q + ' düğme yok ' + d + JSON.stringify(v.sec.map(o => o.y))); v = E.cevapla(a, v.q, o.n) || E.simdi(a); } E.bakim(a); return v; };
const q = (x, g, s) => (x.ac(g, s) || {}).q, bil = (x, g, s = 9) => { const a = x.A(g, s); return C.pings(a, { hm: 'auto', eir: true }).map(p => ({ ...p, g: C.lday(p.at) - x.gun(g), h: new Date(p.at).getHours() + new Date(p.at).getMinutes() / 60 })); };
const etkin = o => { const x = kosucu({ n: 3, saat: 17, ...o }); return x; };
{ // sorunun saati: gündüz koşana iki saat sonra, gece koşana önce ve en geç 21:30; 22:00'den sonra yok
  for (const [saat, once, sonraS, ad] of [[17, 18.9, 19, 'gecti'], [18, 19.9, 20, 'gecti'], [20, 17.9, 18, 'once'], [21, 18.9, 19, 'once'], [23, 20.9, 21, 'once'], [24.5, 21.4, 21.5, 'once']]) {
    const x = etkin({ saat }), g = gunu(x, () => true, 1); for (let i = 0; i < 6; i++) x.S.eirBil = undefined; const y = E.zaman(saat); chk('saat ' + saat, y.mod === ad && y.an === sonraS, y);
    x.cm.adv = []; chk('erken sorulmaz ' + saat, !/^gun\./.test(q(x, g, once) || ''), q(x, g, once)); const v = x.ac(g, sonraS); chk('sorulur ' + saat, v && /^gun\.(gecti|once)/.test(v.q), v && v.q);
    const z = etkin({ saat }); chk('22 sonrası yok ' + saat, !/^gun\./.test(q(z, g, 22.1) || ''));
  }
  const x = etkin({}), g = gunu(x); x.ekle(x.an(g, 17), 'easy', 4); chk('koşmuş birine sorulmaz', !/^gun\./.test(q(x, g, 19.5) || '')); const b = etkin({}); let bos = 0; while (b.plan(bos, 9).cal.days[0].si != null) bos++; chk('boş günde sorulmaz', !/^gun\./.test(q(b, bos, 20) || ''));
}
{ // haftada iki sohbet, üçüncüsü yalnız hatırlatma; günde bir
  const x = etkin({ n: 4 }); let n = 0; for (let g = 0; g < 7; g++) { const v = x.ac(g, 19.2); if (v && /^gun\.gecti/.test(v.q)) { n++; x.ac(g, 19.2, 'Bugün koşamayacağım', 'Vaktim yok ya da başka planım var', 'Yalnız bu hafta'); chk('aynı gün bir', !/^gun\.gecti/.test(q(x, g, 21) || '')); } } chk('haftada iki', n === 2, n);
  const y = etkin({ n: 4 }), B = bil(y, 0); const s = B.filter(b => b.eir && b.eir.sor), h = B.filter(b => b.eir && !b.eir.sor); chk('bildirimde iki soru', s.length === 2, B.map(b => [b.g, b.h, b.eir && b.eir.q])); chk('ötekiler hatırlatma', h.length >= 1 && h.every(b => b.eir.q === 'gun.hatirlat.gunduz' && b.h === 15));
  for (const b of s) chk('soru koşudan iki saat sonra', b.h === 19 && b.k === 'run'); for (let g = 0; g < 7; g++) chk('günde en çok iki', B.filter(b => b.g === g).length <= 2); chk('en çok 12', B.length <= 12, B.length);
  const z = etkin({ n: 3, saat: 23 }), Z = bil(z, 0).filter(b => b.eir); chk('gece önce', Z.length && Z.every(b => b.h === 21), Z.map(b => [b.h, b.eir.q])); chk('gecede hatırlatma ayrıca gitmez', bil(z, 0).filter(b => b.k === 'run').length === Z.length);
  const o = etkin({}); chk('Strava yoksa bildirim eski', C.pings(o.A(0, 9), { hm: 'auto' }).every(p => !p.eir)); o.S.eirBil = 0; chk('ayar kapalı', bil(o, 0).every(p => !p.eir));
}
{ // "Daha sonra": hatırlatma o saate; geç ve sert koşuda Kheiron'un önerisi
  const x = etkin({}), g = gunu(x, k => !SERT.includes(k)); let v = pen(x, g, 19.1, ['Daha sonra koşacağım', 0]); chk('sonra', v.q === 'gun.sonra.tamam', v); const b = bil(x, g, 19.2).filter(b => b.g === 0); chk('tek hatırlatma', b.length === 1 && Math.abs(b[0].h - 20.1) < 0.1 && b[0].k === 'run' && !b[0].eir, b); chk('sabah sorar', q(x, g + 1, 9) === 'gun.sabah.cikabildin', q(x, g + 1, 9));
  x.ac(g + 1, 9, 'Olmadı'); chk('ek', E.simdi(x.A(g + 1, 9)).q === 'dun.neden.ek');
  let gec = 0; for (const n of [2, 3, 4, 5]) { const y = etkin({ n }), h = gunu(y, k => SERT.includes(k)); for (let i = 1; i < 9; i++) for (const e of [1, 2]) y.ekle(y.an(-7 * i + h + e, 12), 'easy', 3); if (!SERT.includes(y.plan(h, 9).kind)) continue; y.S.journal['run' + y.runs.at(-1).id] = { effort: '3' }; v = pen(y, h, 19.1, ['Daha sonra koşacağım', 'Daha geç']); if (v.q !== 'gun.sonra.gec') { chk('yeri yoksa düz söz', v.q === 'gun.sonra.tamam' && !y.kart(h, 19.2)?.v); continue; } gec++;
    const k = y.kart(h, 19.2); chk('geç kart', k.q === 'k.gec.sert' && k.v.sec.length === 3, k.v); y.kart(h, 19.2, 'Kolay koşayım'); chk('bugün kolay', y.plan(h, 19.3).kind === 'easy', y.plan(h, 19.3).kind); } chk('geç sert görüldü', gec > 0, gec);
  const w = etkin({}), i = gunu(w); w.ac(i, 19.1, 'Koştum, kaydı gelmedi'); chk('koştum', /^gun\.kostum/.test(E.simdi(w.A(i, 19.1)).q) && !/sabah/.test(q(w, i + 1, 9) || ''));
}
{ // gece koşan "çıkacağım" der, kayıt gelmez → sabah bir kez; kaydı gelince soru yok
  const x = etkin({ saat: 23 }), g = gunu(x); let v = pen(x, g, 21.1, ['Evet, çıkacağım']); chk('çıkacak', v.q === 'gun.cikacak'); chk('o gece başka bildirim yok', !bil(x, g, 21.2).some(b => b.g === 0), bil(x, g, 21.2)); chk('sabah', q(x, g + 1, 9) === 'gun.sabah.cikabildin');
  const y = etkin({ saat: 23 }); pen(y, g, 21.1, ['Evet, çıkacağım']); y.ekle(y.an(g, 23), 'easy', 4); chk('koştuysa yok', q(y, g + 1, 9) !== 'gun.sabah.cikabildin');
}
{ // sebepler: vakit → haftada yeri aranır; ağır yalnız sert günde; tempo; yorgun
  const x = etkin({}), g = gunu(x, k => SERT.includes(k)); let v = pen(x, g, 19.1, ['Bugün koşamayacağım']); chk('ağır düğmesi', v.sec.some(o => o.y === 'Bu koşu bana ağır geliyor')); v = E.cevapla(x.A(g, 19.1), v.q, v.sec.find(o => /ağır/.test(o.y)).n); v = E.cevapla(x.A(g, 19.1), v.q, v.sec.find(o => /Tempoyu/.test(o.y)).n);
  const k = x.kart(g, 19.2); chk('tempo kartı', k.q === 'k.tempo', k); const p = x.plan(g, 19.3), s = p.P.ses.find(s => s.k === p.kind && !s.done); chk('tempo istenmez', !/\d:\d\d\/km/.test(s.text + (s.say || '')), s.text); chk('iki tekrar', /2 ×/.test(s.text), s.text); x.kart(g, 19.4, 'Bugün olmayacak'); chk('bırakınca bugün koşu yok', x.plan(g, 19.5).kind === 'rest', x.plan(g, 19.5).kind);
  const y = etkin({}), h = gunu(y, k => !SERT.includes(k) && k !== 'long'); v = pen(y, h, 19.1, ['Bugün koşamayacağım']); chk('kolay günde ağır yok', !v.sec.some(o => /ağır/.test(o.y)));
  for (const n of [2, 3, 4, 5]) for (let g = 0; g < 7; g++) { const z = etkin({ n }); if (z.plan(g, 9).cal.days[0].si == null) continue; const s0 = z.plan(g, 9), w = pen(z, g, 19.1, ['Bugün koşamayacağım', 'Yorgunum']); chk('yorgun soru', w.q === 'neden.yorgun', w); E.cevapla(z.A(g, 19.1), w.q, 0); const c = z.kart(g, 19.2); chk('yorgun kart', c && /^k\.(yorgun|haftaya|birak|engel\.sigmaz|hickosmadi|pazartesi)/.test(c.q), [n, g, c && c.q]);
    const t = z.plan(g, 20); chk('bugün boş', t.kind === 'rest', [n, g, t.kind]); chk('yarın sert yok', !t.cal.days.some(d => d.d === z.gun(g) + 1 && [...SERT, 'long'].includes(d.k) && d.si != null && t.P.ses[d.si].s && t.P.ses[d.si].s.tasi === d.d), [n, g]); }
  const u = etkin({ n: 4 }); for (const e of [3, 6]) u.S.eir = u.S.eir || null; const a = u.A(0, 9), X = E.ctx(a); for (const e of [10, 5]) X.E.olay.push({ ne: 'neden', n: 'yorgun', d: X.d - e, k: 'easy' }); const g4 = gunu(u); const w = pen(u, g4, 19.1, ['Bugün koşamayacağım', 'Yorgunum', 'Yalnız bu hafta']); const c = u.kart(g4, 19.2); chk('üçüncü yorgunluk', c.q === 'k.yorgun.hafta', c.q); const P = u.plan(g4, 20); chk('hafta kolay', !P.P.ses.some(s => !s.done && [...SERT, 'long'].includes(s.k)), P.P.ses.map(s => s.k));
}
{ // yarıda bırakılan cevap: söylenen kadarı geçerli, plan yalnız bu hafta için değişir
  const x = etkin({}), g = gunu(x); pen(x, g, 19.1, ['Bugün koşamayacağım', 'Vaktim yok ya da başka planım var']); const a = x.A(g, 19.2); chk('kart bekler', x.kart(g, 19.2).v === null); const b = E.kartBildirim(a); chk('10 dk sonra', b && Math.abs(b.at - a.now - 6e5) < 1e3 && b.title && !b.title.endsWith('.'), b); chk('kopya üstünde', !x.S.eir.kart && !x.S.eir.k.bit);
  const c = x.A(g, 19.5); E.bakim(c); chk('kapanınca aynı söz', E.kart(c) && E.kart(c).metin.startsWith(b.title), [E.kart(c), b]); const d = E.kartBildirim(c); chk('bitince 2 dk', d && Math.abs(d.at - c.now - 12e4) < 1e3); x.S.eir.kart.gor = 1; chk('görülünce yok', !E.kartBildirim(x.A(g, 19.5)));
  const y = etkin({}); pen(y, g, 21.8, ['Bugün koşamayacağım', 'Vaktim yok ya da başka planım var']); chk('22 sonrasına kalmaz', !E.kartBildirim(y.A(g, 21.9)));
}
{ // aynı koşu haftada iki kez kayar, üçüncü akşam bırakılır
  const x = etkin({ n: 3 }), a = x.A(0, 9), X = E.ctx(a), g = gunu(x), H = E.hesap(E.ctx(x.A(g, 9))); for (const e of [2, 1]) X.E.olay.push({ ne: 'kez', d: x.gun(g) - e, hf: H.mon, i0: H.i0 }); const v = x.ac(g, 19.1); chk('üçüncü akşam sorulmaz', !v || !/^gun\.gecti/.test(v.q), v && v.q); const k = x.kart(g, 19.2); chk('üç kez', /^k\.(uc\.kez|haftaya)/.test(k.q), k.q); chk('bırakıldı', x.plan(g, 19.3).kind === 'rest');
}
{ // üç koşu günü ne koşu ne cevap: bildirim kesilir, bir cevap açar; hep çıkan yalnız hatırlatılır
  const adv = (x, L) => { x.cm.adv = L.map(d => ({ d: C.dayStart(C.ldayT(x.gun(d))), kind: 'easy' })); }, x = etkin({}); adv(x, [0, 2, 4]); chk('kesilir', E.kesik(E.ctx(x.A(5, 9))) && bil(x, 5).every(b => !b.eir)); chk('uygulamada söyler', [0, 1].some(i => { const v = x.ac(5, 9); return v && v.q === 'gun.bildirim.kes'; }) || x.S.eir.soru.length > 0, x.ac(5, 9));
  const X = E.ctx(x.A(5, 9)); X.E.soru.push({ q: 'dun.neden', d: x.gun(5), t: 'neden', a: 0 }); chk('cevap açar', !E.kesik(E.ctx(x.A(5, 9)))); const y = etkin({}); adv(y, [0, 2]); chk('iki yetmez', !E.kesik(E.ctx(y.A(5, 9))));
  const z = etkin({ saat: 23 }); adv(z, [-19, -17, -15, -12, -10, -8, -5, -3]); chk('hep çıkan', E.hepCikar(E.ctx(z.A(0, 9))) === true || z.cm.adv.filter(a => z.runs.some(r => C.lday(r.t) === C.lday(a.d + 12 * HR))).length < 7); const g0 = gunu(z); if (E.hepCikar(E.ctx(z.A(0, 9)))) { chk('soru yerine hatırlatma', !/^gun\.once/.test(q(z, g0, 21.2) || '')); chk('hatırlatma bildirimi', bil(z, 0).some(b => b.eir && b.eir.q === 'gun.hatirlat')); }
}
{ // saati değişen koşucu: dört koşuda yeni saat; seçilen saat o günü bağlar
  const x = etkin({ n: 3 }); for (const g of [0, 2, 4, 6]) x.ekle(x.an(g, 22), 'easy', 4); chk('yeni saat', x.plan(7, 9).cal.days.every(d => d.at == null || d.at === 22), x.plan(7, 9).cal.days.map(d => d.at)); const y = kosucu({ n: 3, saat: 17, eski: 1 }); for (const g of [0, 2, 4, 6]) y.ekle(y.an(g, 22), 'easy', 4); chk('eski düzen aynı', y.plan(7, 9).cal.days.some(d => d.at != null && d.at !== 22));
  const z = etkin({}), g = gunu(z), X = E.ctx(z.A(g, 9)); E.saatYaz(X, 14); X.E.olay.at(-1).secili = 1; const v = z.ac(g, 16.1); chk('seçilen saat', v && v.q === 'gun.gecti' && !/Genelde/.test(v.v || v.metin || ''), v);
}
{ // sağlık, yarış ve yol gününde akşam sorusu yok
  for (const [ad, f] of [['ağrı', (x, g) => x.gunlukYaz(g, { pain: '1' })], ['hasta', (x, g) => x.gunlukYaz(g, { ill: 'up' })], ['yol', (x, g) => { x.S.yol = [x.gun(g)]; }], ['durdurma', (x, g) => { x.S.dur = { d: x.gun(g), ne: 'belirti' }; }], ['sorma', (x, g) => { const X = E.ctx(x.A(g, 9)); X.E.olay.push({ ne: 'sorma', d: X.d }); }]]) { const x = etkin({}), g = gunu(x); f(x, g); chk(ad + ' gününde sorulmaz', !/^gun\./.test(q(x, g, 19.2) || ''), q(x, g, 19.2)); }
}
bitir('eir-2c');

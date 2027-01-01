// Koşu raporu (PDF): sentetik koşucuyla rapor kurulur; boş/bozuk değer (NaN, undefined, null, Infinity) yazılmaz, bütün bölümler var,
// PDF geçerli ve Türkçe harfler metin olarak okunur. Sonra uygulamada Ayarlar > Raporu oluştur düğmesi dosyayı indirir.
// Çalıştır: node test/report.js   (kaynak: KOSU_SRC ya da ../app)
process.env.TZ = 'Europe/Istanbul';
const KY = require('./kayma-kaydi.cjs');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const SRC = process.env.KOSU_SRC || path.join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js'); global.COACH = C;
const REPORT = require(SRC + '/report.js'), { jsPDF } = require(SRC + '/pdf/jspdf.umd.min.js');
const fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
const DAY = 864e5, NOW = Date.parse('2026-12-19T09:00:00+03:00');
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
// 300 gün, 2–4 günde bir koşu; kolay, tempo ve uzun karışık; nabızlı, en iyi eforlu; arada 12 günlük bir ara
const runs = [], perf = {}, dec = {};
for (let d = 300; d > 1; d -= 2 + Math.floor(rnd() * 3)) {
  if (d > 120 && d < 132) continue;
  const k = rnd(), v = k < 0.6 ? 2.6 + rnd() * 0.2 : k < 0.85 ? 3.2 + rnd() * 0.15 : 2.75, dist = k >= 0.85 ? 14000 + rnd() * 4000 : 6000 + rnd() * 4000, id = 'r' + d, t = NOW - d * DAY + 21 * 36e5;
  runs.push({ id, t, dist, time: dist / v, v, name: 'Run', sport: 'Run', cad: 170 + rnd() * 8, elev: 20, wx: { temperature: 8 + rnd() * 15, wind_speed: 3, wind_direction: 'N' } });
  perf[id] = { hr: 95 + 25 * v + rnd() * 3, mx: 180 + Math.round(rnd() * 12), be: dist >= 5000 ? { FastestMile: 1609 / (v * 1.06), Fastest5k: 5000 / (v * 1.03), ...(dist >= 10000 ? { Fastest10k: 10000 / v } : {}) } : {} };
  if (dist > 12000) dec[id] = { ky: KY(0.03 + rnd() * 0.03), h: 0.01, e: [], kt: [dist / 250, 6, 1, 0] };
  else dec[id] = { h: 0.01, e: [], kt: v > 3 ? [6, dist / 250, 1, 0] : [dist / 180, 8, 0, 0] };
}
runs.sort((a, b) => b.t - a.t);
const days = []; for (let i = 100; i >= 0; i--) days.push({ d: new Date(NOW - i * DAY).toLocaleDateString('sv-SE'), rhr: 52 + Math.round(rnd() * 4), sl: 6 + rnd() * 2, ss: 70 + Math.round(rnd() * 15), hrv: 50 + Math.round(rnd() * 10), ...(i % 4 ? {} : { kg: 72 - (100 - i) * 0.02 }) });
const st = { runs, perf, dec, lt: {}, profile: { first_name: 'Deneme', last_name: 'Koşucu' } }, S = { by: 1990, goalD: '10000', goalT: '2027-03-14', journal: { ['run' + runs[0].id]: { effort: '6', reason: 'wind' }, ['run' + runs[1].id]: { effort: '7', reason: 'food' } } };
const A = C.analyze(st, S, NOW); A.fu = []; A.rec = C.wellness({ days }, A, NOW);
const prof = C.profile(A, dec), pts = days.filter(x => x.kg).map(x => ({ x: Date.parse(x.d), y: x.kg })), kilo = { pts, last: pts[pts.length - 1], d: -1.9, r: { m: 3 } };
const ctx = { A, S, st, well: { days }, prof, cl: C.classes(A, S), kg: 70, kilo, defter: ['Eir böyle yazdı.'], memo: 'Sağ dizde ağrı geçmişi.' }, blocks = REPORT.build({ ...ctx, hepsi: true });

// metin denetimi: bloklardaki her yazı ve sayı
const topla = bl => { const t = []; (function gez(x) { if (typeof x === 'string') t.push(x); else if (typeof x === 'number') { if (!Number.isFinite(x)) t.push('NaN sayı'); } else if (Array.isArray(x)) x.forEach(gez); else if (x) Object.values(x).forEach(gez); })(bl); return t; };
const texts = topla(blocks), KOTU = /NaN|undefined|\bnull\b|Infinity|\[object|±0,0|[−-]0(?![\d,:.])/;
const bad = texts.filter(t => KOTU.test(t));
chk('rapor metninde boş/bozuk değer yok', !bad.length, bad.slice(0, 3).join(' | '));
const H1 = blocks.filter(b => b.page).map(b => b.page), H2 = blocks.filter(b => b.h).map(b => b.t);
for (const h of ['Antrenörleri ne diyor?', 'Statları ve gücü', 'Değerleri ve bölgeleri', 'En iyi süreleri', 'Antrenman yükü', 'Toparlanması', 'Koşularından ayrıntılar', 'Kheiron\'un planı', 'Son 12 haftanın koşuları', 'Bütün koşuları', 'Nasıl hesaplanıyor?']) chk('bölüm: ' + h, H1.includes(h), H1.join(', '));
for (const h of ['Aylık mesafe', 'Kişisel nabız modeli', 'Nabız bölgeleri', 'Koşu gücü', 'Bölgelere göre gücü', 'VDOT ne demek?', 'Koşu türüne göre', 'Haftalık mesafe', 'Uyku', 'Dinlenik nabız', 'HRV', 'Kilo', 'Eir\'in defterinden']) chk('başlık: ' + h, H2.includes(h), H2.join(', '));
const kosular = bl => bl.filter(b => b.tbl && b.tbl.head[0] === 'Tarih' && b.tbl.rows.length === runs.length).length;
chk('bütün koşular istenince eklenir, istenmeyince eklenmez', kosular(blocks) === 1 && kosular(REPORT.build(ctx)) === 0);
chk('kapakta koşucunun adı var', blocks[0].kapak && blocks[0].kapak.ad === 'Deneme\'nin', blocks[0].kapak && blocks[0].kapak.ad);
chk('altı antrenör de konuşur', blocks.filter(b => b.ko).length === 5 && blocks.some(b => b.hoca), blocks.filter(b => b.ko).length);
chk('piramit: üçgen ve Atlas\'ın yorumu', blocks.some(b => b.piramit && b.piramit.kat.length === 4) && blocks.some(b => b.hoca && b.hoca.kim === 'yuk' && b.hoca.soz.length > 80));
chk('tanıtım son sayfada', !!blocks[blocks.length - 1].tanit);
chk('sporcunun notu raporda', texts.some(t => t.includes('Sağ dizde ağrı geçmişi.')));
chk('Eir\'in notu raporda', texts.includes('Eir böyle yazdı.'));
chk('sporcunun efor notu Türkçe', texts.includes('6, rüzgâr') && !texts.some(t => /\bfood\b/.test(t)));
// az veri: tek koşu, nabız ve ad yok
const st1 = { runs: runs.slice(0, 1), perf: {}, dec: {}, lt: {}, profile: null }, A1 = C.analyze(st1, {}, NOW); A1.fu = []; A1.rec = null;
const az = REPORT.build({ A: A1, S: {}, st: st1, well: null, prof: C.profile(A1, {}), cl: C.classes(A1, {}), kg: null, kilo: null, defter: [], memo: '' }), bad1 = topla(az).filter(t => KOTU.test(t));
chk('tek koşuyla da kurulur, bozuk değer yok', az.length > 5 && !bad1.length, bad1.slice(0, 3).join(' | '));

// hiçbir sütun bir sözcüğü ikiye bölecek kadar dar değil ("Temp/o"): en kalabalık hâl, her koşuda zorluk, hava, nabız ve güç var
const bolunen = new Set(), eskiBol = jsPDF.API.splitTextToSize;
jsPDF.API.splitTextToSize = function (t, ...a) { const r = eskiBol.call(this, t, ...a), duz = x => x.replace(/\s+/g, ' ').trim(); if (duz(r.join(' ')) !== duz(String(t))) bolunen.add(r.join('/')); return r; };
const NEDEN = ['uydum', 'full', 'pace', 'stitch', 'tired'], doluS = { ...S, journal: Object.fromEntries(runs.map((r, i) => ['run' + r.id, { effort: '10', reason: NEDEN[i % 5] }])) };
const dolu = REPORT.build({ ...ctx, S: doluS, st: { ...st, runs: runs.map(r => ({ ...r, wx: { ...r.wx, temperature: -12, wind_speed: 8 } })) } });

// PDF: geçerli, Türkçe harfler metin olarak (yazı tipi gömülü, ToUnicode)
const F = f => fs.readFileSync(SRC + '/pdf/' + f).toString('base64'), TTF = { metin: F('metin.ttf'), baslik: F('baslik.ttf') }, bytes = REPORT.pdf(blocks, jsPDF, TTF);
chk('tek koşulu rapor PDF olur', REPORT.pdf(az, jsPDF, TTF).length > 1e4);
REPORT.pdf(dolu, jsPDF, TTF); jsPDF.API.splitTextToSize = eskiBol;
chk('raporda sözcük ikiye bölünmez', !bolunen.size, [...bolunen].slice(0, 5).join(' | '));
const head = Buffer.from(bytes.slice(0, 5)).toString();
chk('PDF başlığı', head === '%PDF-', head);
const pages = (Buffer.from(bytes).toString('latin1').match(/\/Type \/Page\b/g) || []).length;
chk('sayfa sayısı makul (5–40)', pages >= 5 && pages <= 40, pages);
const { execFileSync } = require('child_process'); let txt = null; try { txt = execFileSync('pdftotext', ['-', '-'], { input: Buffer.from(bytes) }).toString(); } catch {}
if (txt != null) chk('PDF metni Türkçe harflerle okunur', /Eşik nabzı/.test(txt) && /Dayanıklılık/.test(txt) && /Değerleri ve bölgeleri/.test(txt), txt.slice(0, 80));
console.log({ blok: blocks.length, sayfa: pages, kb: Math.round(bytes.length / 1024), metin: txt != null ? 'pdftotext' : 'atlandı' });

// uygulamada: Ayarlar > Raporu oluştur → PDF iner (yerel sunucu: fetch file:// üzerinde çalışmaz)
let chromium; try { ({ chromium } = require('playwright')); } catch { chromium = null; }
(async () => {
  if (chromium) {
    const srv = http.createServer((q, s) => { const f = path.join(SRC, decodeURIComponent(q.url.split(/[?#]/)[0]).replace(/^\/$/, '/index.html')); if (!f.startsWith(SRC) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': { '.js': 'text/javascript', '.html': 'text/html', '.ttf': 'font/ttf' }[path.extname(f)] || 'application/octet-stream' }); s.end(fs.readFileSync(f)); }).listen(0);
    const port = srv.address().port, b = await chromium.launch(), p = await b.newPage({ acceptDownloads: true }), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.route(u => !u.href.startsWith('http://127.0.0.1:' + port), r => r.abort());
    const small = { runs: runs.slice(0, 40).map(r => ({ ...r, t: Date.now() - (NOW - r.t) })), perf, lt: {}, dec: {}, profile: null, allBest: [], lastFull: Date.now(), lastSync: Date.now(), total: 40 };
    await p.addInitScript(s => { window.Capacitor = { Plugins: { App: { addListener() {} } } }; if (!localStorage.getItem('kl.v2')) localStorage.setItem('kl.v2', JSON.stringify(s)); }, small);
    await p.goto('http://127.0.0.1:' + port + '/index.html#ayarlar'); await p.waitForTimeout(2000); await p.click('#ayRap > summary');
    await p.fill('#rpMemo', 'Deneme notu'); await p.dispatchEvent('#rpMemo', 'change');
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }).catch(() => null), p.click('#rpOut')]);
    const file = dl && await dl.path(), buf = file ? fs.readFileSync(file) : Buffer.alloc(0), state = await p.textContent('#rpState');
    console.log({ indirilen: dl && dl.suggestedFilename(), kb: Math.round(buf.length / 1024), resim: (buf.toString('latin1').match(/\/Subtype \/Image/g) || []).length, durum: state });
    chk('uygulamada rapor PDF olarak iner', buf.slice(0, 5).toString() === '%PDF-' && /^kau-kosu-raporu-\d{4}-\d\d-\d\d\.pdf$/.test(dl.suggestedFilename()), state);
    chk('kapak, altı antrenör, dört ekran ve simge raporda', (buf.toString('latin1').match(/\/Subtype \/Image/g) || []).length === 12);
    chk('not saklanır', await p.evaluate(() => JSON.parse(localStorage.getItem('kl.rpMemo'))) === 'Deneme notu');
    chk('uygulamada sayfa hatası yok', !errs.length, errs.join(' | '));
    await b.close(); srv.close();
  } else console.log('playwright yok: uygulama adımı atlandı');
  if (fails.length) { console.log('KALDI:\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('rapor: tüm denetimler geçti');
})();

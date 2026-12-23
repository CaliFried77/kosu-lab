// Koşu raporu (PDF): sentetik koşucuyla rapor kurulur; boş/bozuk değer (NaN, undefined, null, Infinity) yazılmaz, bütün bölümler var,
// PDF geçerli ve Türkçe harfler metin olarak okunur. Sonra uygulamada Ayarlar > Raporu oluştur düğmesi dosyayı indirir.
// Çalıştır: node test/report.js   (kaynak: KOSU_SRC ya da ../app)
process.env.TZ = 'Europe/Istanbul';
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
  if (dist > 12000) dec[id] = { p: 0.03 + rnd() * 0.03, s: 1, h: 0.01, e: [] };
}
runs.sort((a, b) => b.t - a.t);
const days = []; for (let i = 100; i >= 0; i--) days.push({ d: new Date(NOW - i * DAY).toLocaleDateString('sv-SE'), rhr: 52 + Math.round(rnd() * 4), sl: 6 + rnd() * 2, ss: 70 + Math.round(rnd() * 15), hrv: 50 + Math.round(rnd() * 10) });
const st = { runs, perf, dec, lt: {}, profile: { firstname: 'Deneme', lastname: 'Koşucu' } }, S = { by: 1990, goalD: '10000', goalT: '2027-03-14', journal: { ['run' + runs[0].id]: { effort: '6', reason: 'wind' } } };
const A = C.analyze(st, S, NOW); A.fu = []; A.rec = C.wellness({ days }, A, NOW); const A30 = C.analyze(st, S, NOW - 30 * DAY);
const prof = C.profile(A, dec), blocks = REPORT.build({ A, A30, S, st, well: { days }, prof, cl: C.classes(A, S), kg: 70, memo: 'Sağ dizde ağrı geçmişi.', note: C.note(A, A30, { mem: {}, slot: 0, prof, prev: C.profile(A30, dec) }) });

// metin denetimi: her bloktaki yazı
const texts = []; for (const b of blocks) { for (const k of ['t', 'p', 'title', 'sub']) if (b[k]) texts.push(b[k]); if (b.kv) for (const r of b.kv) texts.push(...r.map(String)); if (b.dl) texts.push(...b.dl); if (b.tbl) { texts.push(...b.tbl.head); for (const r of b.tbl.rows) texts.push(...r.map(String)); } if (b.chart) { texts.push(b.chart.title); for (const s of b.chart.series) for (const p of s.pts) if (!Number.isFinite(p.x)) texts.push('NaN x'); } }
const bad = texts.filter(t => /NaN|undefined|null|Infinity|\[object/.test(t));
chk('rapor metninde boş/bozuk değer yok', !bad.length, bad.slice(0, 3).join(' | '));
const H1 = blocks.filter(b => b.h === 1).map(b => b.t);
for (const h of ['Özet', 'Fizyolojik profil', 'Antrenman bölgeleri', 'Performans', 'Antrenman hacmi ve yük', 'Yoğunluk ve koşu türleri', 'Aerobik gelişim', 'Toparlanma ve ara', 'Bugün ve bu hafta', 'Son 12 haftanın koşuları', 'Ek A: Bütün koşular', 'Ek B: Yöntemler ve tanımlar']) chk('bölüm: ' + h, H1.includes(h));
const all = blocks.find(b => b.tbl && b.tbl.head[0] === 'Tarih' && b.tbl.head[1] === 'Tür');
chk('Ek A her koşuyu içerir', all && all.tbl.rows.length === runs.length, all && all.tbl.rows.length + '/' + runs.length);
chk('sporcunun notu raporda', texts.includes('Sağ dizde ağrı geçmişi.'));
chk('eşik nabzı özetteki değerle aynı', texts.includes(Math.round(A.lthr) + ' atım/dk'));
chk('hedef yarış planı var', blocks.some(b => b.h === 2 && b.t === 'Hedef yarış planı'));
chk('uyku ve dinlenik nabız tablosu var', blocks.some(b => b.tbl && b.tbl.head[0] === 'Saat verisi'));
chk('sporcunun efor notu günlükte', blocks.some(b => b.tbl && b.tbl.rows.some(r => r.includes('6, rüzgâr'))));

// PDF: geçerli, Türkçe harfler metin olarak (yazı tipi gömülü, ToUnicode)
const F = f => fs.readFileSync(SRC + '/pdf/' + f).toString('base64'), bytes = REPORT.pdf(blocks, jsPDF, { plex: F('plex.ttf'), plexB: F('plexB.ttf'), baslik: F('baslik.ttf') });
const head = Buffer.from(bytes.slice(0, 5)).toString();
chk('PDF başlığı', head === '%PDF-', head);
const pages = (Buffer.from(bytes).toString('latin1').match(/\/Type \/Page\b/g) || []).length;
chk('sayfa sayısı makul (5–40)', pages >= 5 && pages <= 40, pages);
const { execFileSync } = require('child_process'); let txt = null; try { txt = execFileSync('pdftotext', ['-', '-'], { input: Buffer.from(bytes) }).toString(); } catch {}
if (txt != null) chk('PDF metni Türkçe harflerle okunur', /Eşik nabzı/.test(txt) && /Dayanıklılık/.test(txt) && /Özet/.test(txt), txt.slice(0, 80));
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
    await p.goto('http://127.0.0.1:' + port + '/index.html#ayarlar'); await p.waitForTimeout(2000);
    await p.fill('#rpMemo', 'Deneme notu'); await p.dispatchEvent('#rpMemo', 'change');
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }).catch(() => null), p.click('#rpOut')]);
    const file = dl && await dl.path(), buf = file ? fs.readFileSync(file) : Buffer.alloc(0), state = await p.textContent('#rpState');
    console.log({ indirilen: dl && dl.suggestedFilename(), kb: Math.round(buf.length / 1024), durum: state });
    chk('uygulamada rapor PDF olarak iner', buf.slice(0, 5).toString() === '%PDF-' && /^kau-kosu-raporu-\d{4}-\d\d-\d\d\.pdf$/.test(dl.suggestedFilename()), state);
    chk('not saklanır', await p.evaluate(() => JSON.parse(localStorage.getItem('kl.rpMemo'))) === 'Deneme notu');
    chk('uygulamada sayfa hatası yok', !errs.length, errs.join(' | '));
    await b.close(); srv.close();
  } else console.log('playwright yok: uygulama adımı atlandı');
  if (fails.length) { console.log('KALDI:\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('rapor: tüm denetimler geçti');
})();

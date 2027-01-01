// 7.1–7.4 Karakter ekranı: doğum yılı yokken "doğum yılını gir", girilince sınıf kartı, altıgende harf ve ok, "En güçlü" yorumu yok.
// Sahte claude.ai MCP, sentetik koşular (Kerem'in dereceleri). Çalıştır: node test/clsui.js
const fs = require('fs'), path = require('path'), os = require('os'), { chromium } = require('playwright');
const SRC = process.env.KOSU_SRC || path.join(__dirname, '../app'), fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cl-')); fs.cpSync(SRC, dir, { recursive: true });
const DAY = 864e5, NOW = Math.floor(Date.now() / DAY) * DAY + 10 * 3600e3, // koşular saat 10:00 (UTC): gerçek saate bağlı olunca gece testte Gece Kuşu açılıp Demir Kalp karttan düşüyordu
   iso = t => new Date(t).toISOString().slice(0, 19), acts = [], perf = {};
for (let k = 0; k < 60; k++) { const v = 2.6 + (k % 4) * 0.03, t = NOW - (k * 8 + 3) * DAY; acts.push({ id: 9000 + k, name: 'Run', sport_type: 'Run', start_local: iso(t), summary: { distance: v * 2700, moving_time: 2700, elapsed_time: 2700, avg_speed: v } }); perf[9000 + k] = { hr: 60 + 38 * v + (k % 3), be: [] }; }
const race = (id, ago, d, T, be) => { acts.push({ id, name: 'Yarış', sport_type: 'Run', start_local: iso(NOW - ago * DAY), summary: { distance: d, moving_time: T, elapsed_time: T, avg_speed: d / T } }); perf[id] = { hr: 178, be: Object.entries(be).map(([type_value, value]) => ({ type_value, value })) }; };
race(8001, 40, 5000, 1402, { FastestMile: 433, Fastest5k: 1402 }); race(8002, 60, 10000, 3027, { Fastest5k: 1500, Fastest10k: 3027 }); race(8003, 200, 21098, 7311, { Fastest10k: 3400, FastestHalfMarathon: 7311 });
race(8004, 420, 5000, 1525, { Fastest5k: 1525 }); race(8005, 430, 10000, 3155, { Fastest10k: 3155 }); race(8006, 470, 21098, 9178, { FastestHalfMarathon: 9178 });
acts.sort((a, b) => b.start_local.localeCompare(a.start_local));
// 7.5 sabit tempolu akış (her koşuya aynı): nabız kayması ≈ 0 → Demir Kalp uyanmalı
const STR = (() => { const time = [], distance = [], v = [], hr = []; for (let t = 0; t <= 2700; t += 5) { time.push(t); distance.push(t * 2.65); v.push(2.65); hr.push(150); } return { time, distance, velocity_smooth: v, heart_rate: hr }; })();
(async () => {
  const br = await chromium.launch(), p = await br.newPage({ viewport: { width: 400, height: 900 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/^https?:/, r => r.abort());
  await p.addInitScript(([acts, perf, STR]) => {
    window.claude = { use: async n => n !== 'mcp' ? null : { callTool: async (s, t, i) => {
      if (t === 'search_activities') { const o = i.offset || 0, sl = acts.slice(o, o + i.first); return { payload: { activities: sl, has_next_page: o + i.first < acts.length, next_offset: o + i.first, total_count: acts.length } }; }
      if (t === 'get_activity_performance') { const h = perf[i.activity_id]; return { payload: { has_heartrate: true, average_heartrate: h.hr, max_heartrate: h.hr + 12, best_efforts: h.be } }; }
      if (t === 'get_activity_streams') { return { payload: STR }; }
      if (t === 'get_athlete_profile') return { payload: { first_name: 'K', weight: 70 } };
      if (t === 'get_athlete_best_efforts') return { payload: { efforts: [] } };
      throw Object.assign(new Error('no'), { code: 'tool_error' }); } } };
  }, [acts, perf, STR]);
  await p.goto('file://' + dir + '/index.html#karakter'); await p.waitForTimeout(5000);
  const look = () => p.evaluate(() => ({ arch: document.getElementById('karakter').innerText, cls: document.getElementById('cls').textContent,
    harf: [...document.querySelectorAll('#radar tspan.g')].map(t => t.textContent), ok: document.querySelectorAll('#radar tspan.up,#radar tspan.down,#radar tspan:not(.g)').length,
    statHarf: [...document.querySelectorAll('#stats .cl')].map(t => t.textContent), abil: document.getElementById('abil').innerText }));
  const a = await look();
  chk('7.1 doğum yılı yokken "doğum yılını gir"', /doğum yılını gir/.test(a.cls), a.cls);
  chk('7.3 "En güçlü" yorumu yok', !/En güçlü/.test(a.arch), a.arch);
  chk('doğum yılı yokken yalnız Kondisyonda harf (yaşa bakmaz)', a.harf.length === 1 && /^[A-FS]\+?$/.test(a.harf[0]), a.harf.join());
  await p.evaluate(() => { const i = document.getElementById('sBy'); i.value = '2003'; i.dispatchEvent(new Event('change')); }); await p.waitForTimeout(2500);
  await p.evaluate(() => { location.hash = 'karakter'; }); await p.waitForTimeout(1500);
  const b = await look(); console.log(b, errs);
  if (process.env.SHOT) { await p.screenshot({ path: process.env.SHOT + '-hero.png', fullPage: false }); await p.evaluate(() => document.getElementById('cls').scrollIntoView()); await p.screenshot({ path: process.env.SHOT + '-cls.png' }); await p.evaluate(() => document.getElementById('abil').scrollIntoView()); await p.screenshot({ path: process.env.SHOT + '-abil.png' }); }
  const rad = await p.evaluate(() => { const s = document.getElementById('radar'), vb = s.viewBox.baseVal; return [...s.querySelectorAll('text')].filter(t => { const b = t.getBBox(); return b.x < vb.x || b.x + b.width > vb.x + vb.width || b.y < vb.y || b.y + b.height > vb.y + vb.height; }).map(t => t.textContent); });
  chk('11.5 radar etiketleri görünüm kutusunun içinde', !rad.length, rad.join());
  chk('7.2 genel derece C kartın başlığında (11.4 "sınıf" değil "derece")', /Koşu derecen C/.test(b.cls) && !/sınıf/i.test(b.cls), b.cls);
  chk('7.2 yöntem ve WMA sürümü ekranda', /en iyi ikisinin ortalaması/.test(b.cls) && /2025-07-27/.test(b.cls) && /C ile F arasını K\.A\.U ekledi/.test(b.cls), b.cls);
  chk('7.3 altıgende Sürat C, Dayanıklılık D, Aerobik, Eşik ve Verimlilik ≈ ile, Kondisyon harfli', b.harf.length === 6 && b.harf.includes('C') && b.harf.includes('D') && b.harf.includes('≈C') && b.harf.filter(x => /^≈[SABCDEF]\+?$/.test(x)).length === 3, b.harf.join());
  chk('7.3 yalnız Kondisyon okla', b.ok === 1, b.ok);
  chk('7.4 geçen yıl karşılaştırması (Dayanıklılık E → D)', /E → D\s*\+9,6 puan/.test(b.cls), b.cls);
  chk('Aerobik motor "yaklaşık"', /yaklaşık/.test(b.cls));
  const ar = await p.evaluate(() => document.querySelectorAll('#stats .cl.ar').length);
  chk('7.6.1 satırda "3 ayda" oku yok (yalnız altıgende; 30 günlük okla çelişiyordu)', ar === 0, ar);
  chk('7.5 Demir Kalp uyandı (sabit akışlı koşular)', /Demir Kalp[ I]*\s+10 koşuda 10 kez/.test(b.abil), b.abil);
  const G = await p.evaluate(() => ({ big: [...document.querySelectorAll('#cls .clsBig img.mdl')].map(i => i.getAttribute('src') + ':' + i.alt + ':' + (i.naturalWidth > 0)).join(), st: [...document.querySelectorAll('#stats .cl .hx')].map(h => h.getAttribute('class') + ':' + h.textContent),
    red: [...document.querySelectorAll('#stats .cl, #cls .clsBig h3')].filter(e => getComputedStyle(e).color === getComputedStyle(document.body).getPropertyValue('--brand').trim()).length,
    ab: [...document.querySelectorAll('#abil .mad>div')].map(a => !!a.querySelector('img.mdl') && !!a.querySelector('b').textContent && a.querySelectorAll('span').length === 1 && !a.querySelector('p')) }));
  chk('7.6.2 kartta en fazla 3 yetenek ve kitap düğmesi', G.ab.length <= 3 && /Yetenek kitabı \(\d+\/9 açık\)/.test(b.abil), b.abil);
  chk('12 derece madalyası: C, resmi yüklü', G.big === 'medya/d-C.webp:Derece C:true', JSON.stringify(G));
  chk('12 stat harfleri nadirlik rozetinde (D kesikli), kırmızı yazı yok', G.st.length === 6 && G.st.some(x => /hx-d.*:D/.test(x)) && G.st.some(x => /hx-c.*:C/.test(x)), JSON.stringify(G.st));
  chk('12 yetenek kartı: madalya + ad + tek satır durum, paragraf yok', G.ab.length && G.ab.every(Boolean), JSON.stringify(G.ab));
  // Seviye: rozet şimdiki, satır sıradaki seviyeyi söyler; pencere haftanın işlerini gösterir; atlama anı bir kez, ilk açılışta sessiz
  const lv = await p.evaluate(() => { const L = +document.querySelector('#lvlH .hx').textContent, n = document.querySelectorAll('.sheet').length, row = document.getElementById('lvl').textContent; document.querySelector('.lvl').click(); const d = document.querySelector('.sheet'), t = d.innerText; d.querySelector('.x').click(); return { L, n, row, t, seen: JSON.parse(localStorage.getItem('kl.xp')).seen }; }); await p.waitForTimeout(400);
  chk('seviye satırı ve rozeti', !lv.n && lv.L > 1 && lv.seen === lv.L && new RegExp('^Seviye ' + (lv.L + 1) + "'\\S+ \\d+ koşu$").test(lv.row), JSON.stringify(lv));
  chk('seviye penceresi: haftanın işleri ve son koşular', /Haftanın koşuları\s+\d \/ \d koşu\s+50 XP/.test(lv.t.replace(/✓ /g, '')) && /Son koşuların/.test(lv.t) && !/NaN|undefined/.test(lv.t), lv.t);
  const up = await p.evaluate(async () => { const x = JSON.parse(localStorage.getItem('kl.xp')); x.seen--; localStorage.setItem('kl.xp', JSON.stringify(x)); const go = async () => { document.getElementById('refresh').click(); await new Promise(r => setTimeout(r, 2500)); const d = document.querySelector('.sheet'), t = d && d.innerText; if (d) d.querySelector('.x').click(); await new Promise(r => setTimeout(r, 400)); return t; }; return [await go(), await go()]; });
  chk('seviye atlayınca pencere bir kez açılır', up[0] && up[0].startsWith('Seviye ' + lv.L) && /XP kazandırdı/.test(up[0]) && !up[1], JSON.stringify(up));
  // 13 "?" alt sayfası tek kalıp: Ne ölçer, Sende şu an, Hesap, Kaynak
  await p.click('#vitals .info[data-info="vdot"]'); await p.waitForTimeout(400);
  const gl = await p.evaluate(() => { const d = document.querySelector('.sheet'); const r = { h: [...d.querySelectorAll('.glh')].map(h => h.textContent), v: (d.querySelector('.glv') || {}).textContent, t: d.innerText }; d.querySelector('.x').click(); return r; }); await p.waitForTimeout(400);
  chk('13 "?" sayfası: Ne ölçer / Sende şu an / Hesap / Kaynak', gl.h.join('|') === 'Ne ölçer|Sende şu an|Hesap|Kaynak' && /^\d+,\d$/.test(gl.v) && /Daniels/.test(gl.t), JSON.stringify(gl).slice(0, 300));
  // stata dokununca: derecesi olan dört statta basamak tablosu (harf altıgendekiyle aynı) ve yıllık grafik; Eşik ve Kondisyonda harf yerine sebebi
  const stS = await p.evaluate(async () => { const o = {}; for (const el of document.querySelectorAll('#stats .stat')) { const k = el.querySelector('.spk').dataset.k, bd = el.querySelector('.cl'); el.querySelector('.raw').click(); await new Promise(r => setTimeout(r, 300)); const d = document.querySelector('.sheet');
    o[k] = { n: document.querySelectorAll('.sheet').length, row: bd && bd.textContent, now: [...d.querySelectorAll('.dbs .now b')].map(x => x.textContent).join(), w: d.querySelectorAll('.dbs>div').length, at: d.querySelector('.dbs>i') ? parseFloat(d.querySelector('.dbs>i').style.left) : null, i: [...d.querySelectorAll('.dbs>div')].findIndex(x => x.className.includes('now')), yil: !!d.querySelector('#chStat'), t: d.innerText }; d.querySelector('.x').click(); await new Promise(r => setTimeout(r, 400)); } return o; });
  chk('stat penceresi: tablo harfi satırdakiyle aynı, ok o harfin kutusunda', ['spd', 'end', 'aero', 'eco', 'thr', 'fit'].every(k => { const x = stS[k]; return x.n === 1 && x.now && x.row.replace('≈', '') === x.now && x.w === (k === 'aero' ? 6 : 8) && x.at >= x.i / x.w * 100 - .1 && x.at <= (x.i + 1) / x.w * 100 + .1; }), JSON.stringify(stS).slice(0, 900));
  chk('stat penceresi: Eşik yaklaşık, Kondisyonun harfi yaşa bakmaz', /yaklaşık/.test(stS.thr.t) && /yaşına ve cinsiyetine bakmaz/.test(stS.fit.t));
  { const t = await p.evaluate(() => [...document.querySelectorAll('#puanHarf tr')].slice(1).map(r => [...r.cells].slice(1).map(c => c.textContent).join())); chk('puan–harf örneği: puan hep aynı, harf kişiye göre', t.length === 4 && new Set(t.map(x => x.split(',')[0])).size === 1 && new Set(t.map(x => x.split(',')[1])).size > 1, t.join(' ')); }
  chk('stat penceresi: metin temiz', Object.values(stS).every(x => !/NaN|undefined|null|Infinity/.test(x.t)));
  await p.click('#abBook'); await p.waitForTimeout(400);
  const book = await p.evaluate(() => document.querySelector('.sheet').innerText);
  chk('7.6.2 Yetenek kitabında 9 yetenek ve durum grupları', ['Demir Kalp', 'Saat Gibi', 'Geç Açılan', 'Son Sprint', 'Gece Kuşu', 'Şafak Koşucusu', 'Uzak Menzil', 'Sakin Kalp', 'Zincir'].every(n => book.includes(n)) && /Uyanmış \(\d\)/.test(book), book);
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '-book.png' });
  await p.click('.sheet .x'); await p.waitForTimeout(400);
  chk('sayfa hatası yok', !errs.length, errs.join(' | '));
  await br.close();
  if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('clsui tamam');
})();

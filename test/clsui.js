// 7.1–7.4 Karakter ekranı: doğum yılı yokken "doğum yılını gir", girilince sınıf kartı, altıgende harf ve ok, "En güçlü" yorumu yok.
// Sahte claude.ai MCP, sentetik koşular (Kerem'in dereceleri). Çalıştır: node test/clsui.js
const fs = require('fs'), path = require('path'), os = require('os'), { chromium } = require('playwright');
const SRC = process.env.KOSU_SRC || path.join(__dirname, '../app'), fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cl-')); for (const f of fs.readdirSync(SRC)) fs.copyFileSync(path.join(SRC, f), path.join(dir, f));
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
  const look = () => p.evaluate(() => ({ arch: document.getElementById('arch').textContent, cls: document.getElementById('cls').innerText,
    harf: [...document.querySelectorAll('#radar tspan.g')].map(t => t.textContent), ok: document.querySelectorAll('#radar tspan.up,#radar tspan.down,#radar tspan:not(.g)').length,
    statHarf: [...document.querySelectorAll('#stats .cl')].map(t => t.textContent), abil: document.getElementById('abil').innerText }));
  const a = await look();
  chk('7.1 doğum yılı yokken "doğum yılını gir"', /doğum yılını gir/.test(a.arch) && /doğum yılını gir/.test(a.cls), a.arch);
  chk('7.3 "En güçlü" yorumu yok', !/En güçlü/.test(a.arch), a.arch);
  chk('doğum yılı yokken harf yok', !a.harf.length, a.harf.join());
  await p.evaluate(() => { const i = document.getElementById('sBy'); i.value = '2003'; i.dispatchEvent(new Event('change')); }); await p.waitForTimeout(2500);
  await p.evaluate(() => { location.hash = 'karakter'; }); await p.waitForTimeout(1500);
  const b = await look(); console.log(b, errs);
  if (process.env.SHOT) { await p.screenshot({ path: process.env.SHOT + '-hero.png', fullPage: false }); await p.evaluate(() => document.getElementById('cls').scrollIntoView()); await p.screenshot({ path: process.env.SHOT + '-cls.png' }); await p.evaluate(() => document.getElementById('abil').scrollIntoView()); await p.screenshot({ path: process.env.SHOT + '-abil.png' }); }
  const rad = await p.evaluate(() => { const s = document.getElementById('radar'), vb = s.viewBox.baseVal; return [...s.querySelectorAll('text')].filter(t => { const b = t.getBBox(); return b.x < vb.x || b.x + b.width > vb.x + vb.width || b.y < vb.y || b.y + b.height > vb.y + vb.height; }).map(t => t.textContent); });
  chk('11.5 radar etiketleri görünüm kutusunun içinde', !rad.length, rad.join());
  chk('7.2 genel derece C kahraman satırında (11.4 "sınıf" değil "derece")', /Koşu derecesi C/.test(b.arch) && !/sınıf/i.test(b.arch), b.arch);
  chk('7.2 yöntem ve WMA sürümü ekranda', /en iyi ikisinin ortalaması/.test(b.cls) && /2025-07-27/.test(b.cls) && /C–F K\.A\.U'nun uzatması/.test(b.cls), b.cls);
  chk('7.3 altıgende Sürat C, Dayanıklılık D, Aerobik ≈C', b.harf.slice().sort().join() === ['C', 'D', '≈C'].sort().join(), b.harf.join());
  chk('7.3 Verimlilik ve Kondisyon okla, Eşik işaretsiz', b.ok === 2, b.ok);
  chk('7.4 geçen yıl karşılaştırması (Dayanıklılık E → D)', /E → D\s+\+9,6 puan/.test(b.cls), b.cls);
  chk('Aerobik motor "yaklaşık"', /yaklaşık/.test(b.cls));
  const ar = await p.evaluate(() => [...document.querySelectorAll('#stats .cl.ar')].map(e => { const c = getComputedStyle(e); return [e.getBoundingClientRect().height, c.maskImage || c.webkitMaskImage, c.backgroundColor]; }));
  chk('7.6.1 "3 ayda" yazısı çubuk deseni altında değil (tam yükseklik, maske ve zemin yok)', ar.length === 2 && ar.every(([h, m, bg]) => h >= 12 && (!m || m === 'none') && /rgba\(0, 0, 0, 0\)|transparent/.test(bg)), JSON.stringify(ar));
  chk('7.5 Demir Kalp uyandı (sabit akışlı koşular)', /DEMİR KALP\s+(I+\s+)?Uyanış: son 10 uygun koşunun 10'unda/i.test(b.abil), b.abil);
  chk('7.6.2 kartta en fazla 3 yetenek ve kitap düğmesi', (b.abil.match(/Uyanış|Kazanım|Açık:/g) || []).length <= 3 && /Yetenek kitabı \(\d+\/9 açık\)/.test(b.abil), b.abil);
  const G = await p.evaluate(() => ({ big: document.querySelector('#cls .bigB .hx') && document.querySelector('#cls .bigB .hx').getAttribute('class'), st: [...document.querySelectorAll('#stats .cl .hx')].map(h => h.getAttribute('class') + ':' + h.textContent),
    red: [...document.querySelectorAll('#stats .cl, #cls .bigB')].filter(e => getComputedStyle(e).color === getComputedStyle(document.body).getPropertyValue('--brand').trim()).length,
    ab: [...document.querySelectorAll('#abil .ab')].map(a => !!a.querySelector('.hx') && a.querySelectorAll('.st').length === 1 && !a.querySelector('p.sub')) }));
  chk('12 derece rozeti: C mürekkep altıgen', /hx-c/.test(G.big || ''), JSON.stringify(G));
  chk('12 stat harfleri nadirlik rozetinde (D kesikli), kırmızı yazı yok', G.st.length === 3 && G.st.some(x => /hx-d.*:D/.test(x)) && G.st.some(x => /hx-c.*:C/.test(x)), JSON.stringify(G.st));
  chk('12 yetenek kartı: amblem + tek satır durum, paragraf yok', G.ab.length && G.ab.every(Boolean), JSON.stringify(G.ab));
  // 13 "?" alt sayfası tek kalıp: Ne ölçer, Sende şu an, Hesap, Kaynak
  await p.click('#vitals .info[data-info="vdot"]'); await p.waitForTimeout(400);
  const gl = await p.evaluate(() => { const d = document.querySelector('.sheet'); const r = { h: [...d.querySelectorAll('.glh')].map(h => h.textContent), v: (d.querySelector('.glv') || {}).textContent, t: d.innerText }; d.querySelector('.x').click(); return r; }); await p.waitForTimeout(400);
  chk('13 "?" sayfası: Ne ölçer / Sende şu an / Hesap / Kaynak', gl.h.join('|') === 'Ne ölçer|Sende şu an|Hesap|Kaynak' && /^\d+,\d$/.test(gl.v) && /Daniels/.test(gl.t), JSON.stringify(gl).slice(0, 300));
  await p.click('#abBook'); await p.waitForTimeout(400);
  const book = await p.evaluate(() => document.querySelector('.sheet').innerText);
  chk('7.6.2 Yetenek kitabında 9 yetenek ve durum grupları', ['Demir Kalp', 'Saat Gibi', 'Geç Açılan', 'Son Sprint', 'Gece Kuşu', 'Şafak Koşucusu', 'Uzak Menzil', 'Sakin Kalp', 'Zincir'].every(n => book.includes(n.toLocaleUpperCase('tr'))) && /UYANMIŞ \(\d\)/.test(book), book);
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '-book.png' });
  await p.click('.sheet .x'); await p.waitForTimeout(400);
  chk('sayfa hatası yok', !errs.length, errs.join(' | '));
  await br.close();
  if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('clsui tamam');
})();

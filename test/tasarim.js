// Arayüz davranışları: yuvarlak grafik ekseni, baştan açılan ve geri tuşuyla kapanan pencere, haftanın gün şeridi, koşu listesi süzgeci ve
// ay çubuğu, önceki/sonraki koşu, paylaşım kartı, dar ekranda taşma yok. Sentetik koşular. Çalıştır: node test/tasarim.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const SRC = process.env.KOSU_SRC || path.join(__dirname, '../app'), fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info != null ? ' (' + info + ')' : '')); };
// eksen: app.js'teki işlev tek başına
{ const src = fs.readFileSync(SRC + '/app.js', 'utf8'), axis = Function(/function axis\([\s\S]*?\n}\n/.exec(src)[0] + 'return axis')();
  for (const [lo, hi, f, sec, want] of [[0, 83, v => '' + v, 0, '0,50,100'], [0.81, 1.17, v => v.toFixed(2), 0, null], [291, 424, v => '' + v, 1, null], [54.2, 54.9, v => '' + Math.round(v), 0, null]]) {
    const t = axis(lo, hi, f, sec), d = t.slice(1).map((v, i) => +(v - t[i]).toFixed(6));
    chk('eksen ' + lo + '–' + hi, t[0] <= lo && t[t.length - 1] >= hi && t.length >= 2 && t.length <= 5 && new Set(d).size === 1 && new Set(t.map(f)).size === t.length && (!want || t.join() === want), t.join()); } }
const NOW = new Date('2026-12-18T19:00:00+03:00').getTime(), iso = t => new Date(t + 3 * 36e5).toISOString().slice(0, 19), acts = [], perf = {};
for (let k = 0; k < 120; k++) { const lg = k % 4 === 1, v = lg ? 2.5 : 2.6 + (k % 3) * 0.25, T = lg ? 4500 : 2400; acts.push({ id: 9000 + k, name: 'Run', sport_type: 'Run', start_local: iso(NOW - (1 + k * 3) * 864e5), summary: { distance: v * T, moving_time: T, elapsed_time: T, avg_speed: v } }); perf[9000 + k] = 60 + 38 * v + (k % 3); }
(async () => {
  const br = await chromium.launch(), p = await br.newPage({ viewport: { width: 340, height: 760 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/^https?:/, r => r.abort()); const KOK = 'https://localhost/'; // telefondaki gibi https://localhost: file:// altında tuvale çizilen fotoğraf PNG'ye dönüştürülemez
  await p.route(KOK + '**', r => r.fulfill({ path: path.join(SRC, new URL(r.request().url()).pathname) })); await p.clock.setFixedTime(NOW);
  await p.addInitScript(([acts, perf]) => { localStorage.setItem('kl.set', JSON.stringify({ by: '1995' }));
    window.claude = { use: async n => n !== 'mcp' ? null : { callTool: async (s, t, i) => {
      if (t === 'search_activities') { const o = i.offset || 0, sl = acts.slice(o, o + i.first); return { payload: { activities: sl, has_next_page: o + i.first < acts.length, next_offset: o + i.first, total_count: acts.length } }; }
      if (t === 'get_activity_performance') { const h = perf[i.activity_id]; return { payload: { has_heartrate: true, average_heartrate: h, max_heartrate: h + 15, best_efforts: [] } }; }
      if (t === 'get_athlete_profile') return { payload: { first_name: 'Uzunca Bir', last_name: 'Adlı Koşucu', weight: 70 } };
      if (t === 'get_athlete_best_efforts') return { payload: { efforts: [] } };
      throw Object.assign(new Error('no'), { code: 'tool_error' }); } } };
  }, [acts, perf]);
  const go = async h => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(500); }, over = () => p.evaluate(() => { const s = document.querySelector('main section:not([hidden])'); return [...s.querySelectorAll('.card,.vitals,.hero,.run,table,.seg')].filter(e => !e.closest('.scroll') && e.offsetWidth && e.getBoundingClientRect().right > innerWidth + 1).map(e => e.id || e.className).join(); });
  await p.goto(KOK + 'index.html'); await p.waitForFunction(() => document.querySelectorAll('#stats .spk path').length >= 3, null, { timeout: 15000 }).catch(() => {});
  chk('karakter: statların 12 aylık çizgisi', await p.evaluate(() => document.querySelectorAll('#stats .spk path').length) >= 3);
  chk('başlıkta uzun ad tek satır', await p.evaluate(() => document.getElementById('who').offsetHeight) < 34);
  // pencere: baştan açılır, telefonun geri tuşu yalnız pencereyi kapatır, düğmeyle kapanınca geçmişte iz kalmaz
  await p.evaluate(() => document.querySelector('#stats .info[data-info="end"]').click()); await p.waitForTimeout(400);
  const sh = await p.evaluate(() => { const d = document.querySelector('.sheet>div'); return [d.scrollTop, !!document.querySelector('#chStat path')]; });
  chk('pencere baştan açılır, statın yıllık grafiği var', sh[0] === 0 && sh[1], sh.join());
  await p.goBack(); await p.waitForTimeout(400); chk('geri tuşu pencereyi kapatır, sayfa kalır', await p.evaluate(() => !document.querySelector('.sheet') && !document.getElementById('karakter').hidden));
  const hl = await p.evaluate(() => location.hash); await p.evaluate(() => document.querySelector('#stats .info').click()); await p.waitForTimeout(300); await p.click('.sheet .x'); await p.waitForTimeout(400);
  chk('Tamam ile kapanınca aynı sayfadayız', await p.evaluate(h => !document.querySelector('.sheet') && location.hash === h && !(history.state && history.state.sheet), hl));
  for (const h of ['karakter', 'antrenor', 'kosular', 'analiz', 'ayarlar']) { await go(h); const o = await over(); chk('340 px taşma yok: ' + h, !o, o); }
  await go('antrenor'); const wk = await p.evaluate(() => [...document.querySelectorAll('.wk>*')].map(e => (e.className + ':' + e.getAttribute('aria-label') + ':' + (e.getAttribute('href') || ''))));
  chk('hafta şeridi 7 gün, perşembe koşusu dolu ve bağlantılı, cuma bugün', wk.length === 7 && /^did.*Per: .* km .*koşuldu:#kosu\/9000$/.test(wk[3]) && / now/.test(wk[4].split(':')[0]), wk.join(' | '));
  chk('planlanan gün şeritte ve plan satırında aynı gün', await p.evaluate(() => { const n = document.querySelectorAll('.wk .pl').length; return n === [...document.querySelectorAll('#plan .plan:not(.done)')].length; }), wk.join(' | '));
  await go('kosular'); const cnt = () => p.evaluate(() => [document.querySelectorAll('#runList .run').length, new Set([...document.querySelectorAll('#runList .kind')].map(e => e.textContent)).size, document.querySelector('.yr .mhead span').textContent]);
  const c0 = await cnt(); await p.click('#listSeg [data-k=long]'); const c1 = await cnt(); await p.click('#listSeg [data-k=""]');
  chk('süzgeç: uzun koşular ve yıl toplamı', c0[0] === 40 && c1[0] > 0 && c1[0] < 40 && parseInt(c1[2]) < parseInt(c0[2]) && await p.evaluate(() => document.querySelectorAll('#runList .run').length) === 40, JSON.stringify([c0, c1]));
  await p.click('.ybar [data-m="2026-1"]'); await p.waitForTimeout(1800); chk('ay çubuğu listeyi uzatıp o aya iner', await p.evaluate(() => { const e = document.getElementById('ay-2026-1'); if (!e) return false; const y = e.getBoundingClientRect().top; return y > 40 && y < 200; }));
  await go('kosu/9001'); const nav = await p.evaluate(() => [...document.querySelectorAll('.rnav a.icon')].map(a => a.getAttribute('aria-label') + a.getAttribute('href')).join()); chk('önceki ve sonraki koşu', nav === 'Önceki koşu#kosu/9002,Sonraki koşu#kosu/9000', nav);
  await p.click('#rdShare'); await p.waitForFunction(() => { const b = document.getElementById('rcGo'); return b && !b.disabled; }, null, { timeout: 8000 }).catch(() => {});
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }).catch(() => null), p.click('#rcGo').catch(() => {})]);
  chk('paylaşım kartı PNG olarak çıkar', dl && /^kau-kosu-.*\.png$/.test(dl.suggestedFilename()) && fs.statSync(await dl.path()).size > 20000, dl && dl.suggestedFilename());
  chk('sayfa hatası yok', !errs.length, errs.join(' | '));
  await br.close();
  if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('tasarim tamam');
})();

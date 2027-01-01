// Koşu detayı (5.4 Koşu incelemesi): km verimi grafiği her nabızlı koşuda görünür (kısa yarış eforu dahil), veri yokken yer kaplamaz;
// benzer koşular grafiği çizilir. Sahte claude.ai MCP ile, sentetik koşular ve akışlar. Çalıştır: node test/rundet.js
const fs = require('fs'), path = require('path'), os = require('os'), { chromium } = require('playwright'), { run } = require('./events.js');
const SRC = process.env.KOSU_SRC || path.join(__dirname, '../app'), fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rd-')); fs.cpSync(SRC, dir, { recursive: true });
const NOW = Date.now(), iso = t => new Date(t).toISOString().slice(0, 19), acts = [], perf = {};
// 40 benzer kolay koşu (45 dk) + son iki koşu: uzun sabit (a1) ve 25 dk yarış eforu (a2, nabız kayması hesaplanamaz)
for (let k = 0; k < 40; k++) { const v = 2.6 + (k % 4) * 0.03, t = NOW - (k + 3) * 4 * 864e5; acts.push({ id: 9000 + k, name: 'Run', sport_type: 'Run', start_local: iso(t), summary: { distance: v * 2700, moving_time: 2700, elapsed_time: 2700, avg_speed: v } }); perf[9000 + k] = 60 + 38 * v + (k % 3); }
const S1 = run(11, { min: 45, v0: 2.65 }), S2 = run(12, { min: 25, v0: 3.3 });
const strOf = s => ({ time: s.time, distance: s.dist, heart_rate: s.hr, velocity_smooth: s.v, altitude: s.alt });
const add = (id, s, ago) => { const d = s.dist[s.dist.length - 1], T = s.time[s.time.length - 1]; acts.unshift({ id, name: 'Run', sport_type: 'Run', start_local: iso(NOW - ago), summary: { distance: d, moving_time: T, elapsed_time: T, avg_speed: d / T } }); perf[id] = s.hr.reduce((a, b) => a + b, 0) / s.hr.length; };
add(8001, S1, 5 * 864e5); add(8002, S2, 864e5);
// 9.1 yalnız Intervals'tan gelen koşu kimliği "i…" biçiminde: bağlantıyla açılmalı
acts.splice(2, 0, { id: 'i555', name: 'Run', sport_type: 'Run', start_local: iso(NOW - 3 * 864e5), summary: { distance: 7000, moving_time: 2400, elapsed_time: 2400, avg_speed: 7000 / 2400 } });
const STR = { 8001: strOf(S1), 8002: strOf(S2) };
// telefondaki gibi saniye saniye kayıt: gerçek tempo sabit (6:15/km), hızda 13 saniyelik GPS dalgası (±0,25 m/s)
const T1 = Array.from({ length: 2700 }, (_, i) => i), G1 = T1.map(i => 2.667 + 0.25 * Math.sin(i / 2)); let gd = 0;
const S3 = { time: T1, v: G1, dist: G1.map(x => gd += x), hr: T1.map(() => 150), alt: T1.map(() => 5) };
add(8003, S3, 2 * 864e5); STR[8003] = strOf(S3);
(async () => {
  const br = await chromium.launch(), p = await br.newPage({ viewport: { width: 400, height: 900 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/^https?:/, r => r.abort());
  await p.addInitScript(([acts, perf, STR]) => {
    window.claude = { use: async n => n !== 'mcp' ? null : { callTool: async (s, t, i) => {
      if (t === 'search_activities') { const o = i.offset || 0, sl = acts.slice(o, o + i.first); return { payload: { activities: sl, has_next_page: o + i.first < acts.length, next_offset: o + i.first, total_count: acts.length } }; }
      if (t === 'get_activity_performance') { const h = perf[i.activity_id]; return { payload: h ? { has_heartrate: true, average_heartrate: h, max_heartrate: h + 15, best_efforts: [] } : { has_heartrate: false, best_efforts: [] } }; }
      if (t === 'get_activity_streams') { const s = STR[i.activity_id]; if (!s) throw Object.assign(new Error('yok'), { code: 'tool_error' }); return { payload: s }; }
      if (t === 'get_athlete_profile') return { payload: { first_name: 'K', weight: 70 } };
      if (t === 'get_athlete_best_efforts') return { payload: { efforts: [] } };
      throw Object.assign(new Error('no'), { code: 'tool_error' }); } } };
  }, [acts, perf, STR]);
  await p.goto('file://' + dir + '/index.html#kosular'); await p.waitForTimeout(4000);
  const look = async id => { await p.evaluate(x => { location.hash = 'kosu/' + x; }, id); await p.waitForTimeout(2500);
    return p.evaluate(() => { const d = document.getElementById('rdDrift'), s = document.getElementById('rdSim');
      return { kart: !document.getElementById('rdRev').hidden, km: d ? [d.getBoundingClientRect().height, d.querySelectorAll('circle,path,polyline').length] : null, benzer: s ? [s.getBoundingClientRect().height, s.querySelectorAll('circle').length] : null }; }); };
  const a1 = await look(8001), a2 = await look(8002);
  await look(8001); const zl = await p.evaluate(() => ({ bar: [...document.querySelectorAll('#rdZbar i')].map(i => i.textContent).filter(Boolean), names: [...document.querySelectorAll('#rdZ .zone span')].map(s => s.textContent.split(' ')[0]) }));
  chk('10.5 bölge çubuğu etiketleri bölge adlarıyla aynı (Z6/Z7 yok)', zl.bar.length && zl.bar.every(x => zl.names.includes(x)), JSON.stringify(zl));
  const iRun = async () => p.evaluate(() => ({ sec: !document.getElementById('kosular').hidden && getComputedStyle(document.getElementById('kosular')).display !== 'none', title: !!document.getElementById('rdTitle'), yok: /bulunamadı/.test(document.getElementById('runDet').textContent) }));
  // seçilen bölüm: tutamaç oynayınca sayılar ve grafikteki ışık değişir; tutamaçlar birbirini geçemez
  const bol = await p.evaluate(() => { const V = () => [...document.querySelectorAll('#bolV tr')].map(r => r.textContent), set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input')); return +e.value; }, a = V(), yari = +document.getElementById('bolB').value, gec = set('bolA', 99), b = V(), isik = [...document.querySelectorAll('#trBol rect')].map(r => +r.getAttribute('width')); document.querySelector('#rdBol [data-u=dk]').click(); return { a, b, yari, gec, isik, dk: document.getElementById('bolT').textContent, seri: document.querySelectorAll('#rdSeriCh circle').length, olcu: document.querySelectorAll('#rdOlc .ins').length, rek: document.getElementById('rdRek').hidden }; });
  chk('bölüm incelemesi', bol.a.length > 5 && bol.a.join() !== bol.b.join() && bol.gec === bol.yari - 1 && bol.isik.every(x => x > 0) && /^0:00 ile \d+:\d\d arası$/.test(bol.dk), JSON.stringify(bol)); chk('koşudan koşuya grafiği ve ölçüler dolu, rekoru olmayan koşuda rekor bölümü yok', bol.seri >= 10 && bol.olcu >= 3 && bol.rek, JSON.stringify(bol));
  const ol = await p.evaluate(() => ({ guc: document.querySelectorAll('#rdGuc .dbs>div').length, dk: document.querySelectorAll('#rdGucCh rect').length, serit: document.querySelectorAll('#rdOlc .srt').length, vo2: document.querySelectorAll('#rdOlc .dbs').length, tur: document.querySelector('#rdSeri .kind')?.textContent }));
  chk('güç, VO2max ve kadans ölçeğiyle; seri koşunun türünü yazar', ol.guc === 5 && ol.dk > 10 && ol.serit >= 2 && ol.vo2 === 1 && /koşuların|eforların/.test(ol.tur), JSON.stringify(ol));
  await look('i555'); const i1 = await iRun(); await p.reload(); await p.waitForTimeout(4000); const i2 = await iRun();
  chk('9.1 "i…" kimlikli koşu bağlantıyla açılır', i1.title && !i1.yok, JSON.stringify(i1));
  chk('9.1 "i…" kimlikli koşu yeniden açılışta da açık kalır', i2.title && !i2.yok, JSON.stringify(i2));
  // tempo çizgisi: gürültü grafiği doldurmaz (25 Ara 2026: çizgi 5:55 ile 7:13 arasında sürekli zıplıyordu), eksen en az 90 sn/km
  await look(8003); const tp = await p.evaluate(() => { const s = document.getElementById('rdTrace'), y = [...s.querySelectorAll('path[fill=none]')].find(e => e.getAttribute('stroke') === 'var(--data)').getAttribute('d').match(/,[\d.]+/g).map(x => +x.slice(1)), sn = [...s.querySelectorAll('text')].map(t => /^(\d+):(\d\d)$/.exec(t.textContent)).filter(Boolean).map(m => m[1] * 60 + +m[2]);
    return { oynama: Math.max(...y) - Math.min(...y), yuk: s.clientHeight, eksen: sn[1] - sn[0], n: y.length }; });
  chk('sabit tempoda tempo çizgisi düz görünür', tp.n > 1000 && tp.oynama < tp.yuk * 0.1, JSON.stringify(tp)); chk('tempo ekseni en az 90 sn/km', tp.eksen >= 89, JSON.stringify(tp));
  console.log({ uzun: a1, yaris: a2, tempo: tp, hatalar: errs });
  chk('uzun sabit koşu: km verimi grafiği görünür ve çizili', a1.kart && a1.km && a1.km[0] > 50 && a1.km[1] > 3, JSON.stringify(a1));
  chk('25 dk yarış eforu (kayma yok): km verimi grafiği yine görünür', a2.kart && a2.km && a2.km[0] > 50 && a2.km[1] > 2, JSON.stringify(a2));
  chk('benzer koşular grafiği çizili', a1.benzer && a1.benzer[0] > 50 && a1.benzer[1] >= 3, JSON.stringify(a1.benzer));
  chk('13 boş durum tek kalıp (GPS yok)', await p.evaluate(() => !!document.querySelector('#rdMap.empty')));
  chk('sayfa hatası yok', !errs.length, errs.join(' | '));
  await br.close();
  if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('rundet tamam');
})();

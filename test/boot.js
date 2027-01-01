// Uygulama açılış ve bağlantı testi (tarayıcıda, Playwright ile):
// 0.1 güncelleme paketi ilk çizim hatasız bitince "hazırım" der; çizim çökerse demez (eklenti önceki sürüme döner).
// 0.3 app.js analize verdiği veriyi (D nesnesi) eksiksiz geçiriyor mu, DATA.decOf koşu içi olayları doğru saklıyor mu?
// Çalıştır: node test/boot.js   (kaynak: KOSU_SRC ya da ../app; update.js: ../shell)
const fs = require('fs'), os = require('os'), path = require('path');
const SRC = process.env.KOSU_SRC || path.join(__dirname, '../app'), SHELL = path.join(__dirname, '../shell');
let chromium; try { ({ chromium } = require('playwright')); } catch { console.log('boot: playwright yok, atlandı'); process.exit(0); }
const { run } = require('./events.js');

// Bilinen hatalar: düzeltilene kadar testi kırmaz; düzelince buradan çıkarılmalı (yoksa test kırmızı olur).
const KNOWN = {};

// APK paketini taklit et: app/ + update.js (build-www.mjs ile aynı ekleme); bozuk: ilk hesap çöker
function bundle(broken) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'kau-'));
  fs.cpSync(SRC, d, { recursive: true });
  fs.writeFileSync(d + '/update.js', fs.readFileSync(SHELL + '/update.js', 'utf8').replace('__VER__', 'test'));
  fs.writeFileSync(d + '/index.html', fs.readFileSync(d + '/index.html', 'utf8').replace('<script src="model.js">', '<script src="update.js"></script>\n<script src="model.js">'));
  if (broken) fs.writeFileSync(d + '/coach.js', fs.readFileSync(d + '/coach.js', 'utf8').replace('function analyze(D, S, asOf) {', "function analyze(D, S, asOf) { throw new Error('bilerek bozuk');"));
  return d;
}
// Önbellekteki sentetik koşular (yeniden eskiye, uygulamanın sırası) ve bir olay özeti
const NOW = Date.now(), runs = [], perf = {};
for (let k = 0; k < 30; k++) { const v = 2.4 + (k % 6) * 0.15, r = { id: 'r' + k, t: NOW - (k + 1) * 3 * 864e5, dist: v * 3000, time: 3000, v, name: 'Run', sport: 'Run', wx: null }; runs.push(r); perf[r.id] = { hr: 60 + 38 * v, mx: 185, be: {} }; }
const store = { runs, perf, lt: {}, dec: { r0: { p: null, s: 0, dh: -1.2, dv: -0.05, e: [] } }, profile: null, allBest: [], lastFull: NOW, lastSync: NOW, total: runs.length };

// Sayfanın saatini kaydırır (akmaya devam eder); window.__kay sonradan da değiştirilebilir
const saatKay = kay => { const R = Date; window.__kay = kay; window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + window.__kay); } static now() { return R.now() + window.__kay; } }; };
const fails = [], known = [], chk = (n, ok, info) => { if (KNOWN[n]) { (ok ? fails : known).push(n + (ok ? ': düzelmiş, KNOWN listesinden çıkar' : '')); return; } if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
(async () => {
  const b = await chromium.launch();
  async function open(dir, withRuns) {
    const p = await b.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.route(/^https?:/, r => r.abort()); // ağ yok: güncelleme denetimi ve hava isteği dışarı çıkmasın
    await p.addInitScript(([st, withRuns]) => {
      window.__ready = 0; window.__D = [];
      window.Capacitor = { Plugins: { CapacitorUpdater: { notifyAppReady: async () => { window.__ready++; } }, App: { addListener() {} } } };
      let C; Object.defineProperty(window, 'COACH', { configurable: true, get: () => C, set: v => { const a = v.analyze; v.analyze = (D, ...x) => { window.__D.push(D); return window.__A = a(D, ...x); }; C = v; } });
      if (withRuns && !localStorage.getItem('kl.v2')) localStorage.setItem('kl.v2', JSON.stringify(st));
    }, [store, withRuns]);
    await p.goto('file://' + dir + '/index.html');
    await p.waitForTimeout(1500);
    return { p, errs };
  }
  // 0.1 sağlam paket: hazır sinyali tam bir kez
  { const { p, errs } = await open(bundle(false), true), r = await p.evaluate(() => window.__ready);
    console.log({ saglam: r, hatalar: errs });
    chk('sağlam pakette notifyAppReady bir kez', r === 1, r); chk('sağlam pakette sayfa hatası yok', !errs.length, errs.join(' | '));
    // 2.7 ara verme takvimi: en uzun ara, kartın "N gün ara"sıyla aynı tanım (iki koşu günü arasındaki fark); koşular 3 günde bir
    await p.evaluate(() => { location.hash = '#antrenor'; }); await p.waitForTimeout(800);
    const cal = await p.evaluate(() => (document.querySelector('#detr .calk') || {}).textContent || '');
    // 5.6 Ayarlar: dört otomatik değer aynı biçimde (kutuda soluk 'otomatik X' ya da 'varsayılan X', altında kaynak)
    const af = await p.evaluate(() => ['sMax', 'sLthr', 'sRest', 'sKg'].map(id => [document.getElementById(id).placeholder, document.getElementById(id + 'Src').textContent]));
    console.log({ ayar: af });
    chk('5.6 maks. ve LTHR otomatik', /^otomatik \d+$/.test(af[0][0]) && /^otomatik \d+$/.test(af[1][0]) && /^Hesaplarda \d+ kullanılıyor: son 1 yılda ölçülen en yüksek/.test(af[0][1]) && /^Hesaplarda \d+ kullanılıyor: (eşik temponda|en sert 25–70 dakikalık koşunun ortalama nabzı|Friel)/.test(af[1][1]), JSON.stringify(af));
    // gizli (hidden) grafik SVG'si yer kaplamamalı (koşu incelemesinde nabız kayması yokken boş alan kalıyordu)
    const hs = await p.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<svg class="ch" id="hsv" hidden></svg>'); const h = document.getElementById('hsv').getBoundingClientRect().height; document.getElementById('hsv').remove(); return h; });
    chk('gizli grafik SVG yer kaplamıyor', hs === 0, hs);
    // 5.1 Antrenör: bugün, sonra kartlar (sırayla); Form ve diğerleri Analiz › Yük'te
    const ac = await p.evaluate(() => [...document.querySelectorAll('#antrenor > .card,#antrenor > .today')].map(c => c.id || c.querySelector('h3').textContent.trim()));
    chk('5.1 Antrenör: önce bugün, sonra kartlar sırayla', ac.join() === 'today,note,besin,Bu hafta,lastRun,rec,hedefK,Gözlemler,detr', ac.join());
    await p.evaluate(() => { location.hash = '#analiz'; }); await p.waitForTimeout(600);
    await p.evaluate(() => document.querySelector('#anSeg [data-p=anYuk]').click()); await p.waitForTimeout(600);
    const an = await p.evaluate(() => ['anModel', 'anYuk', 'anGel', 'anTop', 'anUyku'].map(id => document.getElementById(id).hidden).concat(document.getElementById('gauge').closest('.anp').id, document.getElementById('chLoad').getBoundingClientRect().width > 0, localStorage.getItem('kl.an')));
    chk('5.1 alt sayfa Yük açıldı, form orada ve çizildi, seçim hatırlandı', an.join() === 'true,false,true,true,true,anYuk,true,"anYuk"', an.join());
    // 5.1 Ayarlar dişliden açılan ayrı sayfa; sekme çubuğunda yok
    await p.evaluate(() => { document.getElementById('gear').click(); document.querySelector('#ayPlan>summary').click(); }); await p.waitForTimeout(600);
    const ay = await p.evaluate(() => [location.hash, !document.getElementById('ayarlar').hidden, document.getElementById('setCard').closest('section').id, document.getElementById('gear').getAttribute('aria-current'), document.querySelectorAll('nav.tabs a[aria-current]').length, !!document.getElementById('sWkN').offsetHeight]);
    chk('5.1 dişli Ayarlar sayfasını açar', ay.join() === '#ayarlar,true,ayarlar,page,0,true', ay.join());
    await p.evaluate(() => { location.hash = '#analiz'; }); await p.waitForTimeout(600);
    // 5.7 form göstergesi ve ara verme takviminin renk anlamı; dokunmada ipucu kendiliğinden kapanır
    const lg = await p.evaluate(() => [document.querySelectorAll('#gaugeLeg span').length, (document.querySelector('#detr .legend') || {}).textContent || '']);
    chk('5.7 form göstergesi lejantı 5 dilim', lg[0] === 5, lg[0]); chk('5.7 takvim lejantı', /koşu yok.*6 km altı.*6–10 km.*10 km ve üstü/.test(lg[1]), lg[1]);
    const tip = await p.evaluate(async () => { const s = document.getElementById('chLoad'), r = s.getBoundingClientRect(), o = { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerType: 'touch', bubbles: true };
      s.dispatchEvent(new PointerEvent('pointerdown', o)); const v1 = s.querySelector('.cur').getAttribute('visibility'); s.dispatchEvent(new PointerEvent('pointerup', o));
      await new Promise(f => setTimeout(f, 2700)); return [v1, s.querySelector('.cur').getAttribute('visibility')]; });
    chk('5.7 dokunma ipucu açılır ve 2,5 sn sonra kapanır', tip[0] === 'visible' && tip[1] === 'hidden', tip.join(' → '));
    // 5.8 gizli sekmedeki grafik sekme açılınca çizilir; sayfa uzayınca yeniden çizilmez, genişlik değişince çizilir
    await p.evaluate(() => { location.hash = '#analiz'; document.querySelector('#anSeg [data-p=anModel]').click(); }); await p.waitForTimeout(800);
    // 5.2 eşik nabzı yöntemleri açılır bölümdeki tabloda; VDOT şeması kartta görünür (ayrıntı kapalıyken)
    const v52 = await p.evaluate(() => { const v = document.getElementById('valid'); return [v.querySelectorAll('table.lt3 tr').length, (v.querySelector('.flow') || {}).textContent || '', v.querySelector('.flow') ? v.querySelector('.flow').offsetHeight : 0]; });
    chk('5.2 üç yöntem tablosu ve görünür VDOT şeması', v52[0] === 4 && /Daniels formülü.*VDOT/.test(v52[1]) && v52[2] > 0, JSON.stringify(v52));
    await p.evaluate(() => document.querySelector('#anSeg [data-p=anYuk]').click()); await p.waitForTimeout(400);
    const g1 = await p.evaluate(() => { const s = document.getElementById('chWeek'); const n = s.querySelectorAll('path,rect,circle').length; if (s.firstElementChild) s.firstElementChild.setAttribute('data-m', '1'); document.querySelector('main').insertAdjacentHTML('beforeend', '<div id="tall" style="height:900px"></div>'); return n; });
    await p.waitForTimeout(400); const g2 = await p.evaluate(() => !!document.querySelector('#chWeek [data-m]'));
    await p.setViewportSize({ width: 400, height: 800 }); await p.waitForTimeout(400); const g3 = await p.evaluate(() => !!document.querySelector('#chWeek [data-m]'));
    await p.evaluate(() => { document.getElementById('tall').remove(); location.hash = '#karakter'; });
    console.log({ grafik: g1, yukseklik: g2, genislik: g3 });
    chk('5.8 gizli sekmedeki grafik açılınca çizildi', g1 > 3, g1); chk('5.8 sayfa uzayınca yeniden çizilmedi', g2); chk('5.8 genişlik değişince yeniden çizildi', !g3);
    chk('5.6 saat ve tartı yokken varsayılan yazıyor', af[2][0] === 'varsayılan 60' && af[3][0] === 'varsayılan 70' && /^Veri yok; hesaplarda 60/.test(af[2][1]), JSON.stringify(af));
    const sub = await p.evaluate(() => [...document.querySelectorAll('#detr .sub')].map(e => e.textContent).join(' | '));
    const yol = await p.evaluate(() => [...document.querySelectorAll('#detr .ayol')].map(e => [e.querySelector('b').textContent, parseFloat(e.querySelector('em').style.left) > 0 && parseFloat(e.querySelector('em').style.left) <= 100]));
    chk('ara verme yolu: dört satır, nokta yolun içinde, yüzde yok', yol.length === 4 && yol.every(y => y[1] && !/%/.test(y[0])), JSON.stringify(yol));
    chk('2.11 ara verme kıyası tipik arayı ve koşu sayısını yazar', /olağan arandan \(\d+ gün\) sonraki nabzınla karşılaştırır.*Bütün geçmişindeki \d+ koşudan hesaplandı/.test(sub), sub);
    chk('2.7 takvimde en uzun ara gün farkı olarak (3 günde bir koşu → 3)', /12 haftada en uzun ara 3 gün/.test(cal), cal);
    // 0.3 analiz girişi: app.js'in kurduğu D, coach.analyze'ın okuduğu tüm alanları taşımalı
    const D = await p.evaluate(() => window.__D.map(d => Object.keys(d)));
    chk('analyze çağrıldı', D.length > 0);
    chk('D nesnesi runs/perf/lt içeriyor', D.length && D.every(k => ['runs', 'perf', 'lt'].every(x => k.includes(x))), JSON.stringify(D[0]));
    chk('D nesnesi st.dec içeriyor (1.1)', D.length && D.every(k => k.includes('dec')));
    const hr0 = await p.evaluate(() => { const P = window.__A.perf.r0; return P && [P.hr0, P.hr]; });
    chk('olay ayıklaması analize giriyor (1.1)', hr0 && Math.abs(hr0[1] - hr0[0] + 1.2) < 1e-9, JSON.stringify(hr0));
    // 0.3 DATA.decOf: duruş + hızlanma içeren akış
    const s = run(600, { stop: [1200, 40], surge: [2400, 200, 4.0] });
    const q = await p.evaluate(s => DATA.decOf(RM, { time: s.time, velocity_smooth: s.v, heart_rate: s.hr, distance: s.dist, altitude: s.alt }, { time: 3600 }, 38), s);
    const none = await p.evaluate(() => DATA.decOf(RM, { time: [0, 1] }, { time: 3600 }, 38));
    console.log({ decOf: q.e.map(e => e.k + '@' + e.t0) });
    chk('decOf akışsız koşuda 0', none === 0);
    chk('decOf hızlanmayı buluyor', q.e.some(e => e.k === 'srg' && e.v > 0 && e.d > 600), JSON.stringify(q.e));
    chk('decOf duruşu "stop" olarak saklıyor (1.14)', q.e.some(e => e.k === 'stop') && q.e.every(e => e.k !== 'hr' || e.dh != null)); // bugün nabız olayı (dh boş) diye saklanıyor
    await p.close(); }
  // 1.7 yalnız 3 sabah nabzı (7 günlük ortalama serisi boş): Analiz çizilmeli, sayfa hatası olmamalı
  { const d = k => new Date(Date.now() - k * 864e5).toLocaleDateString('sv-SE'), well = { at: Date.now(), days: [3, 2, 1].map(k => ({ d: d(k), rhr: 52 + k, sl: 7 })) };
    const dir = bundle(false), p = await chromium.launch().then(x => x.newPage()), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route(/^https?:/, r => r.abort());
    await p.addInitScript(([st, w]) => { localStorage.setItem('kl.v2', JSON.stringify(st)); localStorage.setItem('kl.icu.w', JSON.stringify(location.search === '?gece200' ? { at: Date.now(), days: Array.from({ length: 201 }, (_, i) => 200 - i).map(k => ({ d: new Date(Date.now() - k * 864e5).toLocaleDateString('sv-SE'), rhr: 52 + k % 3, sl: 6 + k % 5 * 0.5 })) } : w)); }, [store, well]); // hangi kaydın yazılacağını adres söyler: sayfa yenilenince tarayıcı bazen depoyu boş gösteriyor, önceki sayfanın yazdığına güvenilmez
    await p.goto('file://' + dir + '/index.html#analiz'); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelector('#anSeg [data-p=anTop]').click()); await p.waitForTimeout(500);
    const r = await p.evaluate(() => ({ rhr: !!document.querySelector('#chRhr polyline, #chRhr circle'), kg: document.getElementById('wellSec') && !document.getElementById('wellSec').hidden }));
    console.log({ azSabah: r, hatalar: errs });
    chk('1.7 az sabah nabzında sayfa hatası yok', !errs.length, errs.join(' | ')); chk('1.7 sabah nabzı grafiği çizildi', r.rhr && r.kg, JSON.stringify(r));
    // Uyku: üç gecede grafik yerine kaç gece gerektiği yazar; iki yüz gecede aylar, borç ve nabız çizilir, aya dokununca o gece yazar
    const uyku = () => p.evaluate(async () => { document.querySelector('#anSeg [data-p=anUyku]').click(); await new Promise(f => setTimeout(f, 500)); const q = s => document.querySelectorAll(s).length, sv = document.querySelector('#wReg svg'), b = sv.getBoundingClientRect();
      sv.dispatchEvent(new PointerEvent('pointerdown', { clientX: b.left + 5, clientY: b.top + 5 })); // sekiz hafta önceki pazartesi; 8 saatlik geceler dolunay (daire), gerisi path
      return { bos: q('#anUyku .empty'), ay: q('#wReg .aylar path'), borc: !document.getElementById('chDebt').hasAttribute('hidden') && q('#chDebt path') > 1, nabiz: q('#wDose .rng i'), dok: document.getElementById('ayTxt').textContent, metin: document.getElementById('anUyku').textContent }; });
    const az = await uyku(); chk('Uyku: üç gecede eksik gece sayısı yazar, borç grafiği gizli', /3\/21/.test(az.metin) && !az.borc && !az.nabiz && !errs.length, JSON.stringify(az) + errs.join());
    await p.goto('file://' + dir + '/index.html?gece200#analiz'); await p.waitForTimeout(1500); const cok = await uyku();
    chk('Uyku: iki yüz gecede bütün kartlar çizilir', cok.ay > 40 && cok.borc && cok.nabiz > 1 && / uyku\.$/.test(cok.dok) && !errs.length, JSON.stringify({ ...cok, metin: '' }) + errs.join());
    chk('Uyku: metinde bozuk değer yok', !/NaN|undefined|null|±0,0/.test(az.metin + cok.metin));
    await p.context().browser().close(); }
  // 1.8 APK kipi: jeton süresi hep dolmak üzereyken eşzamanlı Strava istekleri tek tazelemede birleşmeli; dinleyiciler bir kez
  { const dir = bundle(false), br = await chromium.launch(), p = await br.newPage(), errs = [], n = { tok: 0, api: 0, icu: 0 }; let icu = 59, kota = false; const kay = new Date().getHours() < 5 ? 8 * 36e5 : 0; await p.addInitScript(saatKay, kay); /* gece yarısından sonraki okuma yeni güne yazılmaz: test gece koşarsa saat sabaha alınır */ p.on('pageerror', e => errs.push(e.message));
    await p.route(/^https?:/, async r => { const u = r.request().url();
      if (u.includes('/oauth/token')) { n.tok++; await new Promise(f => setTimeout(f, 150)); return r.fulfill({ json: { access_token: 'a' + n.tok, refresh_token: 'r', expires_at: Math.floor(Date.now() / 1000) + 60 } }); } // 60 sn: her istek tazelemek ister
      if (u.includes('strava.com/api')) { n.api++; if (kota) return r.fulfill({ status: 429, json: {} }); return r.fulfill({ json: u.includes('/athlete/activities') ? [] : u.includes('/activities/') ? { average_heartrate: 150, max_heartrate: 170, best_efforts: [] } : {} }); }
      if (u.includes('/activities?')) return r.fulfill({ json: [] }); // Intervals'ın koşu listesi
      if (u.includes('intervals.icu')) return n.icu++, r.fulfill({ json: [{ id: new Date().toLocaleDateString('sv-SE'), restingHR: icu, sleepSecs: 25200, updated: new Date(Date.now() + kay).toISOString() }] });
      return r.abort(); });
    await p.addInitScript(st => { window.__L = {}; localStorage.setItem('kl.icu', JSON.stringify({ id: '0', key: 'x' }));
      window.Capacitor = { isNativePlatform: () => true, Plugins: { CapacitorUpdater: { notifyAppReady: async () => {} }, App: { addListener: (e, f) => { (window.__L[e] ||= []).push(f); } }, Browser: { open(o) { window.__open = o.url; }, close: async () => {} } } };
      st = { ...st, perf: {} }; localStorage.setItem('kl.v2', JSON.stringify(st)); if (location.search === '?baglisiz') { localStorage.removeItem('kl.strava'); localStorage.removeItem('kl.icu'); } else localStorage.setItem('kl.strava', JSON.stringify({ id: '1', secret: 'x'.repeat(30), refresh: 'r', exp: 0 })); }, store);
    await p.goto('file://' + dir + '/index.html'); await p.waitForTimeout(4000);
    const L = await p.evaluate(() => Object.fromEntries(Object.entries(window.__L).map(([k, v]) => [k, v.length])));
    console.log({ apk: n, dinleyici: L, hatalar: errs });
    chk('1.8 eşzamanlı istekler tek tazelemede birleşiyor', n.api > 5 && n.tok < n.api, JSON.stringify(n));
    chk('1.8 dinleyiciler bir kez (resume: uygulama + update.js)', L.resume === 2 && L.appUrlOpen === 1, JSON.stringify(L));
    // 5.8 son senkrondan 10 dakika geçmeden uygulamaya dönünce Strava'ya yeniden gidilmez
    for (let k = 0, e = -1; k < 20 && e !== n.api; k++) { e = n.api; await p.waitForTimeout(700); } // ilk senkronun kalan istekleri bitsin
    const a0 = n.api, i0 = n.icu; await p.evaluate(() => { window.__L.resume.forEach(f => f()); document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForTimeout(1500);
    chk('kısa aradan dönüşte dinlenik nabız yine okunur, iki olayda bir kez', i0 === 1 && n.icu === 2, i0 + ' → ' + n.icu);
    chk('5.8 kısa aradan dönüşte yeniden senkron yok', n.api === a0, a0 + ' → ' + n.api);
    // bugünün dinlenik nabzı: Yenile her zaman okur; değişen değer günün ara değerlerine eklenir, aynısı tekrar yazılmaz
    { const gi = () => p.evaluate(() => new Promise(ok => { const q = indexedDB.open('kl', 1); q.onsuccess = () => { const r = q.result.transaction('kv').objectStore('kv').get('well'); r.onsuccess = () => ok(r.result && r.result.days.at(-1)); }; }));
      const g1 = await gi(); await p.evaluate(() => document.getElementById('refresh').click()); await p.waitForTimeout(3000); const g2 = await gi(); icu = 54; await p.evaluate(() => document.getElementById('refresh').click()); await p.waitForTimeout(3000); const g3 = await gi();
      const v = g => JSON.stringify(g && g.gi && g.gi.map(x => x[1])); console.log({ gunIci: [v(g1), v(g2), v(g3)] });
      chk('gün içi dinlenik nabız birikiyor', v(g1) === '[59]' && v(g2) === '[59]' && v(g3) === '[59,54]' && g3.rhr === 54, [v(g1), v(g2), v(g3)].join());
      kota = true; icu = 51; await p.evaluate(() => document.getElementById('refresh').click()); await p.waitForTimeout(3000); const g4 = await gi(); kota = false; chk('Strava hata verse de dinlenik nabız yenilenir', g4.rhr === 51, JSON.stringify(g4)); }
    // Strava bağlı değilken Yenile boot()'u yeniden çağırır: dinleyici çoğalmamalı
    await p.goto('file://' + dir + '/index.html?baglisiz'); await p.waitForTimeout(800); // adresten: yukarıdaki uyku hazırlığıyla aynı sebep
    await p.evaluate(() => { document.getElementById('refresh').click(); document.getElementById('refresh').click(); }); await p.waitForTimeout(300);
    const L2 = await p.evaluate(() => window.__L.appUrlOpen.length); chk('1.8 Yenile dinleyiciyi çoğaltmıyor', L2 === 1, L2);
    // 6 OAuth state: yetki isteği rastgele state taşır; dönüşte eşleşmeyen ya da hiç başlatılmamış istek kod değişimine gitmez
    await p.evaluate(() => document.getElementById('stravaGo').click()); await p.waitForTimeout(400);
    const tk0 = n.tok, o1 = await p.evaluate(async () => { document.getElementById('cId').value = '123'; document.getElementById('cSec').value = 'x'.repeat(30); document.getElementById('cGo').click();
      window.__go = async q => { for (const f of window.__L.appUrlOpen) await f({ url: 'kosulab://localhost?code=c&scope=read,activity:read_all' + q }); };
      const st = new URL(window.__open).searchParams.get('state'); await window.__go('&state=bad'); await new Promise(r => setTimeout(r, 200)); return [st, document.getElementById('kurulum').textContent]; });
    await p.waitForTimeout(300); const tk1 = n.tok;
    const st2 = await p.evaluate(async () => { document.getElementById('cGo').click(); const s2 = new URL(window.__open).searchParams.get('state'); await window.__go('&state=' + s2); return s2; });
    await p.waitForTimeout(500);
    chk('6 OAuth: state rastgele, yanlış state reddedildi, doğrusu kabul edildi', /^[0-9a-f]{32}$/.test(o1[0]) && o1[0] !== st2 && /başlatılmamış/.test(o1[1]) && tk1 === tk0 && n.tok > tk1, JSON.stringify([o1[0], st2, tk0, tk1, n.tok]));
    await br.close(); }
  // Uyumadan gün değişmez: 23:40, 02:00 ve 04:30'da açık uygulama 04:30'da hâlâ biten günü gösterir; sabah gün değişir, uykudan önceki ölçüm bugünün sayılmaz
  { const dir = bundle(false), br = await chromium.launch(), p = await br.newPage(), errs = [], G = new Date().setHours(24, 0, 0, 0), ymd = t => new Date(t).toLocaleDateString('sv-SE'); let bu = null; p.on('pageerror', e => errs.push(e.message));
    const gecmis = [...Array(30)].map((_, i) => ({ id: ymd(G - (i + 1) * 864e5 + 36e5), restingHR: i ? 50 + i % 2 : 53, sleepSecs: 25200, updated: new Date(G - i * 864e5 - 36e5).toISOString() }));
    await p.route(/^https?:/, r => r.request().url().includes('intervals.icu') ? r.fulfill({ json: bu ? [...gecmis, { id: ymd(G + 36e5), ...bu }] : gecmis }) : r.abort());
    await p.addInitScript(saatKay, G - 20 * 6e4 - Date.now());
    await p.addInitScript(st => { localStorage.setItem('kl.icu', JSON.stringify({ id: '0', key: 'x' })); localStorage.setItem('kl.v2', JSON.stringify(st)); localStorage.setItem('kl.strava', JSON.stringify({ id: '1', secret: 'x'.repeat(30), refresh: 'r', exp: 0 }));
      window.Capacitor = { isNativePlatform: () => true, Plugins: { CapacitorUpdater: { notifyAppReady: async () => {} }, App: { addListener() {} }, Browser: { open() {}, close: async () => {} } } }; }, store);
    await p.goto('file://' + dir + '/index.html'); await p.waitForTimeout(2500);
    await p.evaluate(() => { location.hash = '#antrenor'; }); await p.waitForTimeout(500);
    const git = async h => { await p.evaluate(k => { window.__kay = k; document.dispatchEvent(new Event('visibilitychange')); }, G + h * 36e5 - Date.now()); await p.waitForTimeout(1500); return p.evaluate(g => { const t = document.getElementById('rec').textContent.replace(/\s+/g, ' '); return { gun: COACH.lday(Date.now()) - COACH.lday(g + 12 * 36e5), yazi: t, hafta: (document.body.textContent.match(/Pazara kadar[^.]*\.|Bugün haftanın son günü\./) || [])[0] }; }, G); };
    bu = { restingHR: 66, updated: new Date(G + 36e5).toISOString() }; const g2 = await git(2), g4 = await git(4.5), g9 = await git(9);
    bu = { restingHR: 58, sleepSecs: 14400, updated: new Date(G + 9.2 * 36e5).toISOString() }; const g10 = await git(9.3);
    const nb = x => (x.yazi.match(/(?:bugün|dün) (?:şu ana kadar )?\d+/) || [])[0]; console.log({ gece: [g2, g4, g9, g10].map(x => [x.gun, nb(x), x.hafta]) });
    chk('04:30 uyanık: gün değişmedi, biten günün son değeri', g2.gun === -1 && g4.gun === -1 && nb(g4) === 'bugün 53' && /bu gece dahil/.test(g4.hafta), JSON.stringify([g2.gun, g4.gun, nb(g4), g4.hafta]));
    chk('sabah gün değişti ve ekran yenilendi; uykudan önceki 66 kullanılmadı', g9.gun === 0 && nb(g9) === 'dün 53' && /Bugünün ölçümü henüz gelmedi/.test(g9.yazi), JSON.stringify([g9.gun, nb(g9)]));
    chk('uykudan sonraki değer bugünün', g10.gun === 0 && nb(g10) === 'bugün şu ana kadar 58', JSON.stringify([g10.gun, nb(g10)])); chk('gece açılışlarında sayfa hatası yok', !errs.length, errs.join(' | '));
    await br.close(); }
  // Kalıcı ayna: APK'da her kayıttan sonra uygulama klasörüne (Filesystem DATA) tam yedek; WebView verisi silinince açılışta oradan geri yüklenir
  { const dir = bundle(false), br = await chromium.launch(), errs = [];
    const mk = async (seed, file) => { const p = await (await br.newContext()).newPage(); p.on('pageerror', e => errs.push(e.message)); await p.route(/^https?:/, r => r.abort());
      await p.addInitScript(([st, file]) => { window.__FS = file ? { 'kau-ayna.json': file } : {}; window.__DOC = {}; window.__KILIT = null;
        window.Capacitor = { isNativePlatform: () => true, Plugins: { CapacitorUpdater: { notifyAppReady: async () => {} }, App: { addListener() {} }, Browser: { open() {}, close: async () => {} },
          Filesystem: { writeFile: async o => { if (o.directory === 'DOCUMENTS') { if (o.path === window.__KILIT || !o.recursive) throw new Error('EACCES'); window.__DOC[o.path] = o.data; return { uri: 'file://' + o.path }; } if (o.directory !== 'DATA' && o.directory !== 'CACHE') throw new Error('dizin ' + o.directory); window.__FS[o.path] = o.data; return { uri: 'file://' + o.path }; },
            readFile: async o => { if (!(o.path in window.__FS)) throw new Error('File does not exist'); return { data: window.__FS[o.path] }; }, deleteFile: async o => { delete window.__DOC[o.path]; } } } };
        if (st) localStorage.setItem('kl.v2', JSON.stringify(st)); }, [seed, file]);
      await p.goto('file://' + dir + '/index.html'); await p.waitForTimeout(1500); return p; };
    const p1 = await mk(store, null); await p1.waitForTimeout(5000);
    const f = await p1.evaluate(() => window.__FS['kau-ayna.json'] || null), J = f && JSON.parse(f);
    chk('ayna: kayıttan sonra uygulama klasörüne tam yedek yazıldı, anahtarlar hariç', J && J.st.runs.length === store.runs.length && !('kl.strava' in J.ls), J ? J.st.runs.length : 'yok');
    const by = await p1.evaluate(async () => { const n = () => Object.keys(window.__DOC), ilk = n()[0], ay = JSON.parse(localStorage.getItem('kl.ayna')); const metin = document.getElementById('dbState').textContent, ayni = window.__DOC[ilk] === window.__FS['kau-ayna.json'];
      localStorage.setItem('kl.ayna', JSON.stringify({ ...ay, ad: ['a', 'b', 'c'] })); for (const k of ['a', 'b', 'c']) window.__DOC[k] = 'x'; delete window.__DOC[ilk]; window.__KILIT = ilk; DATA.DB.onSave(); await new Promise(r => setTimeout(r, 5000)); return { ilk, ayni, metin, son: n(), kayit: JSON.parse(localStorage.getItem('kl.ayna')) }; });
    chk('belgeler: aynı yedek Documents/K.A.U klasöründe', /^K\.A\.U\/kau-yedek-\d{4}-\d\d\.json$/.test(by.ilk) && by.ayni && /uygulamayı silsen de/.test(by.metin), by.ilk + ' ' + by.metin);
    chk('belgeler: yazılamayan ad yerine yenisi, son 3 dosya durur', by.son.length === 3 && !by.son.includes('a') && by.kayit.ad.length === 3 && by.kayit.ad[2].startsWith(by.ilk.slice(0, -5) + '-') && !by.kayit.dErr, JSON.stringify(by.son));
    const p2 = await mk(null, f); await p2.waitForTimeout(1500);
    const r2 = await p2.evaluate(() => [document.getElementById('banner').textContent, document.getElementById('dbState').textContent]);
    console.log({ ayna: r2, hatalar: errs });
    chk('ayna: veri silinmiş açılışta yedekten geri yüklendi', r2[0].includes(store.runs.length + ' koşu geri yüklendi') && r2[1].startsWith('Telefonda ' + store.runs.length + ' koşu'), r2.join(' | '));
    const p3 = await mk(null, null); const r3 = await p3.evaluate(() => document.getElementById('banner').textContent);
    chk('ayna: ilk kurulumda (dosya yok) sessiz', !r3.includes('geri yüklendi') && !errs.length, r3 + ' ' + errs.join());
    await br.close(); }
  // 1.9 Toparlanma kartındaki 7 günlük şerit: gece 00–04 arası gün adları veri günüyle aynı olmalı (Çarşamba 01:00 → antrenman günü Salı)
  for (const [hh, want] of [[1, 'Pzt'], [12, 'Sal']]) {
    const now = new Date('2026-12-16T' + String(hh).padStart(2, '0') + ':00:00+03:00').getTime(), d = k => new Date(now - k * 864e5 - 5 * 36e5).toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
    const well = { at: now, days: Array.from({ length: 12 }, (_, k) => ({ d: d(k + 1), rhr: 50 + (k % 3), sl: 7 })) };
    const br = await chromium.launch(), ctx = await br.newContext({ timezoneId: 'Europe/Istanbul' }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: now }); await p.route(/^https?:/, r => r.abort());
    await p.addInitScript(([st, w]) => { localStorage.setItem('kl.v2', JSON.stringify(st)); localStorage.setItem('kl.icu.w', JSON.stringify(w)); }, [store, well]);
    await p.goto('file://' + bundle(false) + '/index.html#antrenor');
    // 4.1 açılış IndexedDB'yi bekler (gerçek zamanlı G/Ç): sahte saat ilerlerken gerçek zamanın da geçmesine izin ver
    for (let i = 0; i < 40 && !(await p.evaluate(() => document.querySelectorAll('.rec7 .dl').length)); i++) { await p.clock.runFor(100); await new Promise(f => setTimeout(f, 50)); }
    await p.clock.runFor(2000);
    const dl = await p.evaluate(() => [...document.querySelectorAll('.rec7 .dl')].map(t => t.textContent));
    const bg = await p.evaluate(() => [...document.querySelectorAll('.rec7 .dl.bg')].map(t => t.textContent).join()); // koyu yazılan gün bugün
    const wk = await p.evaluate(() => [...document.querySelectorAll('#week .sub')].map(e => e.textContent).find(t => t.startsWith('Pazara')) || '');
    chk('2.15 saat ' + hh + ':00 hafta sonuna kalan gün (Çar ' + (hh < 4 ? 'gece → antrenman günü Salı, 6' : '→ 5') + ')', wk.startsWith('Pazara kadar ' + (hh < 4 ? 6 : 5) + ' gün var, ' + (hh < 4 ? 'bu gece dahil' : 'bugün dahil')), wk);
    console.log({ saat: hh, gunler: dl.join(' ') });
    const bar = await p.evaluate(() => { const r = document.querySelector('.rec7 rect'), t = document.querySelector('.rec7 .sv'); return r && t ? [+r.getAttribute('height'), t.textContent] : null; });
    chk('5.7 uyku çubuğu 4–10 saat ölçeğinde, saat üstünde yazar (7 sa = 40 birim)', bar && bar[0] === 40 && bar[1] === '7:00', JSON.stringify(bar));
    chk('1.9 saat ' + hh + ':00 dünün adı ' + want, bg === dl[6] && dl[5] === want, dl.join(' ') + (errs.length ? ' | ' + errs[0] : ''));
    await br.close(); }
  // 4.1 kalıcı kayıt: eski localStorage kaydı IndexedDB'ye taşınır ve silinir; yeniden açılışta veri IndexedDB'den gelir;
  // yazma başarısızsa ekranda uyarı çıkar ve eski kayıt silinmez
  { const ctx = await b.newContext(), errs = [], wait = async (p, f) => { for (let i = 0; i < 60 && !(await p.evaluate(f)); i++) await p.waitForTimeout(100); };
    const well = { at: NOW, v: 3, days: [{ d: '2026-12-01', rhr: 50, sl: 7 }, { d: '2026-12-02', rhr: 51, sl: 6.5 }] };
    const idbGet = k => new Promise(ok => { const q = indexedDB.open('kl', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => { const r = q.result.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result || null); }; });
    let p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.route(/^https?:/, r => r.abort());
    await p.goto('file://' + SRC + '/index.html#ayarlar'); await p.evaluate(([st, w]) => { localStorage.setItem('kl.v2', JSON.stringify(st)); localStorage.setItem('kl.icu.w', JSON.stringify(w)); localStorage.setItem('kl.polys', JSON.stringify({ at: 1, p: { r0: 'abc' } })); }, [store, well]);
    await p.reload(); await wait(p, () => /Telefonda 30 koşu/.test(document.getElementById('dbState').textContent) && !localStorage.getItem('kl.v2'));
    const m = await p.evaluate(async g => { const get = eval(g); return { ls: ['kl.v2', 'kl.icu.w', 'kl.polys'].map(k => localStorage.getItem(k)), st: ((await get('st')) || {}).runs?.length, w: ((await get('well')) || {}).days?.length, ps: ((await get('polys')) || {}).p?.r0, txt: document.getElementById('dbState').textContent }; }, idbGet.toString());
    console.log({ tasima: m });
    chk('4.1 eski localStorage kaydı taşındı ve silindi', m.ls.every(x => x === null), JSON.stringify(m.ls));
    chk('4.1 IndexedDB: 30 koşu, 2 gün sağlık, rota çizgisi', m.st === 30 && m.w === 2 && m.ps === 'abc', JSON.stringify(m));
    chk('4.1 Ayarlar > Depolama metni', /Telefonda 30 koşu \(30 tanesi nabızlı\).*1 rota çizgisi ve 2 günün sağlık kaydı/.test(m.txt), m.txt);
    await p.reload(); await wait(p, () => /Telefonda 30 koşu/.test(document.getElementById('dbState').textContent));
    chk('4.1 yeniden açılışta veri IndexedDB\'den', /Telefonda 30 koşu/.test(await p.evaluate(() => document.getElementById('dbState').textContent)));
    await p.close();
    // yazma hatası: depo dolu
    p = await ctx.newPage(); await p.route(/^https?:/, r => r.abort());
    await p.addInitScript(st => { IDBObjectStore.prototype.put = function () { throw new DOMException('dolu', 'QuotaExceededError'); }; localStorage.setItem('kl.v2', JSON.stringify(st)); }, { ...store, runs: store.runs.slice(0, 5) });
    await p.goto('file://' + SRC + '/index.html#antrenor'); await wait(p, () => /kaydedilemedi/.test(document.getElementById('banner').textContent));
    const e = await p.evaluate(() => ({ b: document.getElementById('banner').textContent, ls: !!localStorage.getItem('kl.v2') }));
    console.log({ dolu: e });
    chk('4.1 yazma hatası ekranda (başka uyarı varken de)', /kaydedilemedi \(QuotaExceededError\)/.test(e.b), e.b);
    chk('4.1 yazılamayınca eski kayıt silinmedi', e.ls);
    await p.evaluate(() => localStorage.removeItem('kl.v2')); await p.close(); // sonraki adım IndexedDB'deki 30 koşuyla sürsün
    chk('4.1 sayfa hatası yok', !errs.length, errs.join(' | '));
    // 4.2 tarayıcıda dışa aktarma dosya indirir; yeni (boş) bir telefonda içe aktarma koşuları geri getirir
    p = await ctx.newPage(); await p.route(/^https?:/, r => r.abort()); await p.goto('file://' + SRC + '/index.html#ayarlar'); await wait(p, () => /Telefonda 30/.test(document.getElementById('dbState').textContent));
    const [dl] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => document.getElementById('bkOut').click())]), file = await dl.path(), J = JSON.parse(fs.readFileSync(file, 'utf8'));
    chk('4.2 dışa aktarma: 30 koşu, sağlık, anahtarsız', J.kau === 1 && J.st.runs.length === 30 && J.well.days.length === 2 && !('kl.strava' in J.ls), dl.suggestedFilename());
    await p.close(); const ctx2 = await b.newContext(); p = await ctx2.newPage(); await p.route(/^https?:/, r => r.abort());
    await p.goto('file://' + SRC + '/index.html#ayarlar'); await wait(p, () => /Telefonda 0 koşu/.test(document.getElementById('dbState').textContent));
    await p.setInputFiles('#bkFile', file); await wait(p, () => /İçe aktarıldı/.test(document.getElementById('bkState').textContent));
    const im = await p.evaluate(() => document.getElementById('bkState').textContent); console.log({ ice: im });
    chk('4.2 içe aktarma: 30 yeni koşu', /30 yeni koşu, 30 nabız kaydı, 2 günlük sağlık/.test(im), im);
    await p.reload(); await wait(p, () => /Telefonda 30 koşu/.test(document.getElementById('dbState').textContent));
    chk('4.2 içe aktarılan veri kalıcı', /Telefonda 30 koşu/.test(await p.evaluate(() => document.getElementById('dbState').textContent)));
    await ctx2.close();
    await ctx.close(); }
  // Antrenör ekibi: sakin günde de her antrenörün hikâyesi, sözünün altındaki düğmeyle açılır
  { const p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.route(/^https?:/, r => r.abort());
    await p.addInitScript(st => { localStorage.setItem('kl.v2', JSON.stringify(st)); localStorage.setItem('kl.set', JSON.stringify({ ekip: 1, eirTan: { d: 0 } })); }, store);
    await p.goto('file://' + bundle(false) + '/index.html#antrenor'); await p.waitForTimeout(1500);
    const h = await p.evaluate(async () => { const o = {}, bek = ms => new Promise(f => setTimeout(f, ms)); for (const x of [...document.querySelector('.ek5').children]) { const k = x.dataset.eks; x.click(); const d = document.querySelector('.ekx [data-info]'); if (d) d.click(); await bek(100); const s = document.querySelector('.sheet'); o[k] = !!s && s.textContent.includes(EKIP.hikaye[k].kim); if (s) s.querySelector('.x').click(); await bek(700); } return o; });
    console.log({ hikaye: h }); chk('sakin antrenörlerin hikâyesi açılıyor', Object.keys(h).length > 0 && Object.values(h).every(Boolean) && !errs.length, JSON.stringify(h) + errs.join(' | ')); await p.close(); }
  // 0.1 ilk açılış (önbellek boş): çizilecek koşu yok ama paket sağlam, geri alınmamalı
  { const { p } = await open(bundle(false), false), r = await p.evaluate(() => window.__ready);
    console.log({ bos: r }); chk('boş önbellekte de notifyAppReady', r === 1, r); await p.close(); }
  // 0.1 bozuk paket: ilk hesap hata fırlatır → hazır sinyali gitmez (eklenti 10 sn sonra önceki sürüme döner)
  { const { p, errs } = await open(bundle(true), true), r = await p.evaluate(() => window.__ready);
    console.log({ bozuk: r, hata: errs[0] });
    chk('bozuk pakette notifyAppReady çağrılmıyor', r === 0, r); chk('bozuk paket gerçekten çöktü', errs.some(e => /bilerek bozuk/.test(e)));
    await p.close(); }
  await b.close();
  if (known.length) console.log('Bilinen hatalar (sonraki aşamada düzelecek):\n- ' + known.join('\n- '));
  if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('boot tamam');
})().catch(e => { console.log('BAŞARISIZ:', e); process.exit(1); });

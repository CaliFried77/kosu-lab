// Gece Yolu görünümü: ilk açılışta bir kez geceye geçiş ve sonra seçime saygı, veri yokken de sahne resmi, hareketli sahnenin telefona bir kez
// inmesi ve inmezse resmin kalması, havanın tahminden sahneye geçişi, eğrinin veride olmayan tepe uydurmaması, sayı ekleri. Çalıştır: node test/gece.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const SRC = process.env.KOSU_SRC || path.join(__dirname, '../app'), KOK = 'https://localhost/', fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info != null ? ' (' + info + ')' : '')); };
{ const src = fs.readFileSync(SRC + '/app.js', 'utf8'), al = re => re.exec(src)[0];
  const egri = Function(al(/const f1 = .*\n/) + al(/function egri\([\s\S]*?\n}\n/) + 'return egri')(), dat = Function(al(/const dat = .*\n/) + 'return dat')();
  const P = [[0, 5], [10, 5], [13, 40], [30, 41], [31, 8], [60, 8]], n = egri(P).match(/-?[\d.]+/g).map(Number); let ok = !n.some(Number.isNaN);
  for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i][1], P[i + 1][1]].sort((x, y) => x - y), c = n.slice(2 + i * 6, 8 + i * 6); ok = ok && c[1] >= a - .1 && c[1] <= b + .1 && c[3] >= a - .1 && c[3] <= b + .1; }
  chk('eğri iki nokta arasında kalır', ok, egri(P));
  const w = { 2: "'ye", 3: "'e", 4: "'e", 6: "'ya", 9: "'a", 10: "'a", 11: "'e", 20: "'ye", 30: "'a", 40: "'a", 50: "'ye", 57: "'ye" }, y = Object.keys(w).filter(k => dat(+k) !== w[k]); chk('seviye ekleri', !y.length, y.map(k => k + dat(+k)).join()); }
// hava kodu → sahnenin havası
{ const m = {}; Function('window', fs.readFileSync(SRC + '/hava.js', 'utf8').replace('})(this)', '})(window)'))(m); const k = m.HAVA.kos, t = c => { const h = k(c); return [h.yag > 0 && 'yag', h.kar > 0 && 'kar', h.sis > 0 && 'sis', h.bulut === 1 && 'bulut', h.simsek && 'simsek'].filter(Boolean).join('+'); };
  const w = { 0: '', 1: '', 2: '', 3: 'bulut', 45: 'sis+bulut', 53: 'yag+bulut', 65: 'yag+bulut', 73: 'kar+bulut', 82: 'yag+bulut', 86: 'kar+bulut', 95: 'yag+bulut+simsek' }, y = Object.keys(w).filter(c => t(+c) !== w[c]);
  chk('hava kodları', !y.length, y.map(c => c + ':' + t(+c)).join()); chk('hava bilinmiyorsa açık', t(undefined) === '' && t(null) === ''); chk('şiddet sırası', k(51).yag < k(61).yag && k(61).yag < k(65).yag && k(71).kar < k(75).kar); }
const vAd = Function(/const vAd = .*?\.mp4'/.exec(fs.readFileSync(SRC + '/app.js', 'utf8'))[0] + ';return vAd')();
{ const y = ['gece', 'gunduz', 'kapali'].flatMap(g => [vAd(g + '-kos'), vAd(g + '-an')]).filter(f => !fs.existsSync(SRC + '/medya/' + f)); chk('oynatılacak videolar depoda', !y.length, y.join()); }
(async () => {
  const br = await chromium.launch(), errs = [];
  const ac = async (o = {}) => { const ctx = await br.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: o.az ? 'reduce' : 'no-preference' }), say = { vid: 0 };
    await ctx.route(/^https?:/, r => { const u = r.request().url();
      if (u.startsWith(KOK) && u.endsWith('.mp4')) return r.fulfill({ body: 'x' }); // 80 MB'lık video deneme tarayıcısını düşürüyor; dosyaların varlığı yukarıda denetlenir
      if (u.startsWith(KOK)) return r.fulfill({ path: path.join(SRC, new URL(u).pathname) });
      const m = /raw\.githubusercontent\.com.*\/app\/medya\/(gece-(kos|an)-\d+\.mp4)$/.exec(u); if (m && !o.az) { say.vid++; return o.kopuk ? r.abort() : r.fulfill({ body: 'x', headers: { 'access-control-allow-origin': '*' } }); }
      if (/(gunduz|kapali)-\w+-\d+\.mp4$/.test(u) && !o.kopuk) return r.fulfill({ body: 'x', headers: { 'access-control-allow-origin': '*' } });
      if (/\.mp4/.test(u)) say.vid++; return r.abort(); });
    if (o.app) await ctx.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true, Plugins: { App: { addListener() {} } } }; });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); return { ctx, p, say }; };
  const git = async p => { await p.goto(KOK + 'index.html'); await p.waitForTimeout(1200); }, bak = p => p.evaluate(() => ({ dark: document.body.classList.contains('t-dark'), k: sahneK.naturalWidth, src: sahneK.getAttribute('src'), a: sahneA.getAttribute('src'), v: (sahneV.src || '').slice(0, 5), gizli: sahneV.hidden, av: (sahneAV.src || '').slice(0, 5) }));
  // eski sürümde gündüz seçmiş biri: yeni görünüm bir kez geceyle gelir, sonra seçtiği kalır
  { const { ctx, p, say } = await ac({ app: 1 });
    await ctx.addInitScript(() => { if (!localStorage.getItem('dene')) { localStorage.setItem('dene', '1'); localStorage.setItem('kl.theme', '"light"'); } });
    await git(p); const a = await bak(p); chk('ilk açılış gece, veri yokken de sahne resmi var', a.dark && a.k === 780 && a.src === 'medya/gece-kos.webp' && /gece-/.test(a.a), JSON.stringify(a));
    chk('iki hareketli sahne indi', a.v === 'blob:' && a.av === 'blob:' && !a.gizli && say.vid === 2, JSON.stringify([a, say]));
    await git(p); const b = await bak(p); chk('ikinci açılışta yeniden inmez', b.v === 'blob:' && say.vid === 2, JSON.stringify([b, say]));
    await p.evaluate(async () => { await (await caches.open('medya')).put('https://raw.githubusercontent.com/CaliFried77/kosu-lab/main/app/medya/gunduz-kos-1.mp4', new Response('eski')); document.querySelector('#theme [data-t=light]').click(); });
    { const w = ['gece-an', 'gece-kos', 'gunduz-an', 'gunduz-kos'].map(vAd).sort().join(); let v; for (let i = 0; i < 40 && v !== w; i++) { await p.waitForTimeout(200); v = await p.evaluate(async () => (await (await caches.open('medya')).keys()).map(k => k.url.split('/').pop()).sort().join()); } chk('yeni video inince yalnız eskisi silinir', v === w, v); }
    await git(p);const c = await bak(p); chk('gündüz seçimi yeniden açılışta kalır', !c.dark && /gunduz-kos/.test(c.src) && c.k === 780, JSON.stringify(c)); await ctx.close(); }
  { const { ctx, p, say } = await ac({ app: 1, kopuk: 1 }); await git(p); const a = await bak(p); chk('sahne inmezse resim kalır', say.vid === 2 && a.k === 780 && a.gizli && !a.v, JSON.stringify([a, say])); await ctx.close(); }
  { const { ctx, p, say } = await ac({ app: 1, az: 1 }); await git(p); chk('hareketi azalt açıkken video hiç inmez', say.vid === 0, say.vid); await ctx.close(); }
  // app.js yüklenmeden önceki ilk çizim: telefon gündüzdeyken gece seçiliyse açık zemin görünmez (ve tersi)
  for (const [t, sis, sinif] of [[null, 'light', 't-dark'], ['dark', 'light', 't-dark'], ['light', 'dark', 't-light gunduz'], ['auto', 'light', 'gunduz'], ['auto', 'dark', '']]) {
    const { ctx, p } = await ac(); await ctx.route(/app\.js/, r => r.abort()); await p.emulateMedia({ colorScheme: sis }); if (t) await ctx.addInitScript(t => localStorage.setItem('kl.theme', JSON.stringify(t)), t);
    await p.goto(KOK + 'index.html'); const c = await p.evaluate(() => document.body.className.trim()); chk('ilk çizimin teması: seçim ' + t + ', telefon ' + sis, c === sinif, c); await ctx.close(); }
  // son bilinen hava: yağmurda gündüz sahnesi kapalı havaya döner ve yağmur çizilir; eski kayıt sayılmaz; açık havada tuval kapalı
  for (const [ad, h, src, gizli] of [['yağmur', { t: Date.now(), code: 63, kmh: 12 }, 'kapali', false], ['sis', { t: Date.now(), code: 45 }, 'kapali', false], ['eski kayıt', { t: Date.now() - 5 * 36e5, code: 63 }, 'gunduz', true], ['açık', { t: Date.now(), code: 0 }, 'gunduz', true]]) { const { ctx, p } = await ac({ app: 1 }); await ctx.addInitScript(h => { localStorage.setItem('kl.look', '"gece"'); localStorage.setItem('kl.theme', '"light"'); localStorage.setItem('kl.hava', JSON.stringify(h)); }, h); await git(p);
    const a = await p.evaluate(() => { let n = 0, alt = 0; if (havaK.width && !havaK.hidden) { const d = havaK.getContext('2d').getImageData(0, 0, havaK.width, havaK.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) { n++; if (i / 4 / havaK.width / havaK.height > .56) alt++; } } return { alt, s: sahneK.getAttribute('src'), an: sahneA.getAttribute('src'), g: havaK.hidden, n }; }); chk('hava: ' + ad, a.s === 'medya/' + src + '-kos.webp' && a.an === 'medya/' + src + '-an.webp' && a.g === gizli && (gizli || a.n > 500) && (ad !== 'sis' || !a.alt), JSON.stringify(a)); await ctx.close(); }
  // sahneye dönüşte ilk karenin saati geride kalsa da yağmur akmayı sürdürür (eskiden hata verip donuyordu)
  { const { ctx, p } = await ac(); await git(p); const r = await p.evaluate(() => { const q = [], cv = document.body.appendChild(document.createElement('canvas')); cv.style.cssText = 'display:block;width:300px'; window.requestAnimationFrame = f => q.push(f);
      let acik = true, t = performance.now(); const h = HAVA.bag(cv, () => ({ hava: HAVA.kos(63), gece: true, kam: 'kos', t: null, acik })), kare = n => { while (n--) q.splice(0).forEach(f => f(t += 16)); };
      h.yenile(); kare(60); acik = false; kare(1); const durdu = !h.calisiyor; acik = true; h.yenile(); t = performance.now() - 200; try { kare(3); } catch (e) { return e.message; } return durdu && q.length === 1 ? '' : JSON.stringify([durdu, q.length]); }); chk('sahneye dönünce yağmur donmaz', !r, r); await ctx.close(); }
  // yavaş telefonda (kare başına 40 ms) damlalar azalır ama bitmez; sahneye dönünce tam sayıyla başlar
  { const { ctx, p } = await ac(); await git(p); const r = await p.evaluate(() => { const q = [], cv = document.body.appendChild(document.createElement('canvas')); cv.style.cssText = 'display:block;width:300px'; window.requestAnimationFrame = f => q.push(f);
      let acik = true, t = performance.now(), n = 0; const c = cv.getContext('2d'), h = HAVA.bag(cv, () => ({ hava: HAVA.kos(73), gece: true, kam: 'an', t: null, acik })), kare = k => { while (k--) { n = 0; q.splice(0).forEach(f => f(t += 40)); } return n; }; const cd = c.drawImage; c.drawImage = function () { n++; return cd.apply(this, arguments); };
      h.yenile(); const ilk = kare(1), az = kare(600); acik = false; kare(1); acik = true; h.yenile(); t = performance.now(); return [ilk, az, kare(1)]; }); chk('yavaş telefonda yağış bitmez, dönüşte tam başlar', r[1] >= 100 && r[1] < r[0] && r[2] === r[0], r.join()); await ctx.close(); }
  // antrenör sahnesinde yağmur yolda biter: su halkaları bordür çizgisinin (solda %73, sağda %82,5) altında kalır, çitin ve antrenörün gövdesinin üstüne düşmez
  { const { ctx, p } = await ac(); await git(p); const r = await p.evaluate(() => { const q = [], cv = document.body.appendChild(document.createElement('canvas')); cv.style.cssText = 'display:block;width:300px'; window.requestAnimationFrame = f => q.push(f);
      let t = performance.now(), n = 0, ust = 0; const el = Path2D.prototype.ellipse; Path2D.prototype.ellipse = function (x, y, rx, ry) { if (ry > .7 * rx) return el.apply(this, arguments); n++; if (y / cv.height < .726 + .0946 * x / cv.width) ust++; return el.apply(this, arguments); };
      HAVA.bag(cv, () => ({ hava: HAVA.kos(65), ruzgar: 20, gece: true, kam: 'an', t: 0, acik: true })).yenile(); for (let i = 0; i < 300; i++) q.splice(0).forEach(f => f(t += 16)); Path2D.prototype.ellipse = el; return [n, ust]; }); chk('antrenör sahnesinde yağmur yolda biter', r[0] > 500 && !r[1], r.join()); await ctx.close(); }
  // yağmur ve kar insanların üstüne çizilmez: Karakter'de iki koşucunun, Antrenör'de antrenörün göğsünde ve önünden geçen koşucuda hiç iz kalmaz
  { const { ctx, p } = await ac(); await git(p); const r = await p.evaluate(() => { const q = [], son = []; window.requestAnimationFrame = f => q.push(f);
      for (const [kam, code, t0, yer] of [['kos', 65, 1, [[.336, .615], [.64, .6]]], ['kos', 75, 1, [[.336, .615], [.64, .6]]], ['an', 65, 0, [[.607, .57]]], ['an', 65, 7.08, [[.55, .57]]]]) { q.length = 0; const cv = document.body.appendChild(document.createElement('canvas')); cv.style.cssText = 'display:block;width:300px'; let t = performance.now(), ic = 0, dis = 0;
        HAVA.bag(cv, () => ({ hava: HAVA.kos(code), ruzgar: 10, gece: true, kam, t: t0, acik: true })).yenile(); const c = cv.getContext('2d', { willReadFrequently: true }), say = (x, y) => { let n = 0; const d = c.getImageData(x * cv.width - 6, y * cv.height - 12, 12, 24).data; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; };
        for (let i = 0; i < 120; i++) { q.splice(0).forEach(f => f(t += 16)); for (const [x, y] of yer) ic += say(x, y); dis += say(.2, .3); } son.push([ic, dis]); cv.remove(); } return son; }); chk('yağış insanların üstüne çizilmez', r.every(([ic, dis]) => !ic && dis > 50), JSON.stringify(r)); await ctx.close(); }
  chk('sayfa hatası yok', !errs.length, errs.join(' | '));
  await br.close();
  if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('gece tamam');
})();

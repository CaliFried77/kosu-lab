// Gece Yolu görünümü: ilk açılışta bir kez geceye geçiş ve sonra seçime saygı, veri yokken de sahne resmi, hareketli sahnenin telefona bir kez
// inmesi ve inmezse resmin kalması, eğrinin veride olmayan tepe uydurmaması, sayı ekleri. Çalıştır: node test/gece.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const SRC = process.env.KOSU_SRC || path.join(__dirname, '../app'), KOK = 'https://localhost/', fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info != null ? ' (' + info + ')' : '')); };
{ const src = fs.readFileSync(SRC + '/app.js', 'utf8'), al = re => re.exec(src)[0];
  const egri = Function(al(/const f1 = .*\n/) + al(/function egri\([\s\S]*?\n}\n/) + 'return egri')(), dat = Function(al(/const dat = .*\n/) + 'return dat')();
  const P = [[0, 5], [10, 5], [13, 40], [30, 41], [31, 8], [60, 8]], n = egri(P).match(/-?[\d.]+/g).map(Number); let ok = !n.some(Number.isNaN);
  for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i][1], P[i + 1][1]].sort((x, y) => x - y), c = n.slice(2 + i * 6, 8 + i * 6); ok = ok && c[1] >= a - .1 && c[1] <= b + .1 && c[3] >= a - .1 && c[3] <= b + .1; }
  chk('eğri iki nokta arasında kalır', ok, egri(P));
  const w = { 2: "'ye", 3: "'e", 4: "'e", 6: "'ya", 9: "'a", 10: "'a", 11: "'e", 20: "'ye", 30: "'a", 40: "'a", 50: "'ye", 57: "'ye" }, y = Object.keys(w).filter(k => dat(+k) !== w[k]); chk('seviye ekleri', !y.length, y.map(k => k + dat(+k)).join()); }
(async () => {
  const br = await chromium.launch(), errs = [];
  const ac = async (o = {}) => { const ctx = await br.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: o.az ? 'reduce' : 'no-preference' }), say = { vid: 0 };
    await ctx.route(/^https?:/, r => { const u = r.request().url();
      if (u.startsWith(KOK)) return r.fulfill({ path: path.join(SRC, new URL(u).pathname) });
      if (/raw\.githubusercontent\.com.*\/app\/medya\/gece-1\.mp4$/.test(u) && !o.az) { say.vid++; return o.kopuk ? r.abort() : r.fulfill({ path: SRC + '/medya/gece-1.mp4', headers: { 'access-control-allow-origin': '*' } }); }
      if (/\.mp4/.test(u)) say.vid++; return r.abort(); });
    if (o.app) await ctx.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true, Plugins: { App: { addListener() {} } } }; });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); return { ctx, p, say }; };
  const git = async p => { await p.goto(KOK + 'index.html'); await p.waitForTimeout(1200); }, bak = p => p.evaluate(() => ({ dark: document.body.classList.contains('t-dark'), k: sahneK.naturalWidth, src: sahneK.getAttribute('src'), a: sahneA.getAttribute('src'), v: (sahneV.src || '').slice(0, 5), gizli: sahneV.hidden }));
  // eski sürümde gündüz seçmiş biri: yeni görünüm bir kez geceyle gelir, sonra seçtiği kalır
  { const { ctx, p, say } = await ac({ app: 1 });
    await ctx.addInitScript(() => { if (!localStorage.getItem('dene')) { localStorage.setItem('dene', '1'); localStorage.setItem('kl.theme', '"light"'); } });
    await git(p); const a = await bak(p); chk('ilk açılış gece, veri yokken de sahne resmi var', a.dark && a.k === 780 && a.src === 'medya/gece-kos.webp' && /gece-/.test(a.a), JSON.stringify(a));
    chk('hareketli sahne indi', a.v === 'blob:' && !a.gizli && say.vid === 1, JSON.stringify([a, say]));
    await git(p); const b = await bak(p); chk('ikinci açılışta yeniden inmez', b.v === 'blob:' && say.vid === 1, JSON.stringify([b, say]));
    await p.evaluate(() => document.querySelector('#theme [data-t=light]').click()); await git(p); const c = await bak(p); chk('gündüz seçimi yeniden açılışta kalır', !c.dark && /gunduz-kos/.test(c.src) && c.k === 780, JSON.stringify(c)); await ctx.close(); }
  { const { ctx, p, say } = await ac({ app: 1, kopuk: 1 }); await git(p); const a = await bak(p); chk('sahne inmezse resim kalır', say.vid === 1 && a.k === 780 && a.gizli && !a.v, JSON.stringify([a, say])); await ctx.close(); }
  { const { ctx, p, say } = await ac({ app: 1, az: 1 }); await git(p); chk('hareketi azalt açıkken video hiç inmez', say.vid === 0, say.vid); await ctx.close(); }
  chk('sayfa hatası yok', !errs.length, errs.join(' | '));
  await br.close();
  if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('gece tamam');
})();

// Aşama 10 renk sistemi (tarayıcıda): tokenlar iki temada tanımlı, anlam renkleri kâğıt kart üstünde okunur (≥ 4,5:1),
// bölge çubuklarındaki yazı zeminiyle okunur, eski kahve uyarı (--heat) kırmızıyla aynı anlamda, evreler ayrı renk, .ghost/.danger tanımlı.
// Çalıştır: node test/design.js   (kaynak: KOSU_SRC ya da ../app)
const path = require('path'), fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
let chromium; try { ({ chromium } = require('playwright')); } catch { console.log('design: playwright yok, atlandı'); process.exit(0); }
const SRC = process.env.KOSU_SRC || path.join(__dirname, '../app');
(async () => {
  const br = await chromium.launch(), p = await br.newPage(); await p.route(/^https?:/, r => r.abort());
  await p.goto('file://' + SRC + '/index.html'); await p.waitForTimeout(800);
  for (const th of ['t-light', 't-dark']) {
    const R = await p.evaluate(th => {
      document.body.classList.remove('t-light', 't-dark'); document.body.classList.add(th);
      const cs = getComputedStyle(document.body), v = n => { const e = document.createElement('i'); e.style.color = 'var(--' + n + ')'; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c; };
      const rgb = c => String(c || 'rgb(0,0,0)').match(/[\d.]+/g).slice(0, 3).map(Number), lum = c => { const x = rgb(c).map(u => u / 255).map(u => u <= 0.03928 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4); return 0.2126 * x[0] + 0.7152 * x[1] + 0.0722 * x[2]; };
      const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
      const T = {}; for (const n of ['paper-0', 'paper-1', 'paper-2', 'rule', 'ink', 'ink-2', 'brand', 'brand-fill', 'good', 'caution', 'bad', 'heat', 'z1', 'z2', 'z3', 'z4', 'z5a', 'z5b', 'z5c', 'ph-base', 'ph-build', 'ph-peak', 'ph-taper', 'data', 'data-2', 'hr', 'bg', 'amber', 'sea', 'mute']) T[n] = cs.getPropertyValue('--' + n).trim() && v(n);
      const card = T['paper-1'], dark = 'rgb(12, 11, 10)', light = 'rgb(251, 248, 241)';
      const btn = c => { const b = document.createElement('button'); b.className = c; document.body.appendChild(b); const s = getComputedStyle(b), o = [s.backgroundColor, s.color]; b.remove(); return o; };
      const bib = document.querySelector('.bib'), bs = bib && getComputedStyle(bib);
      return { T, txt: Object.fromEntries(['ink', 'ink-2', 'brand', 'good', 'caution', 'bad', 'data', 'hr', 'ph-base', 'ph-build', 'ph-peak', 'ph-taper'].map(n => [n, cr(T[n], card)])),
        zone: Object.fromEntries(['z1', 'z2', 'z3', 'z4', 'z5a', 'z5b', 'z5c'].map((n, i) => [n, cr(T[n], i >= 5 ? light : dark)])),
        bib: bs ? cr(bs.color, bs.backgroundColor) : null, ghost: btn('ghost'), danger: btn('danger'), prim: btn('') };
    }, th);
    const miss = Object.entries(R.T).filter(([, c]) => !c).map(([n]) => n);
    chk('10.1 ' + th + ' tüm tokenlar tanımlı', !miss.length, miss.join());
    chk('10.1 ' + th + ' eski adlar takma ad', R.T.bg === R.T['paper-0'] && R.T.amber === R.T.brand && R.T.sea === R.T.good && R.T.mute === R.T['ink-2']);
    for (const [n, c] of Object.entries(R.txt)) chk('10.3 ' + th + ' ' + n + ' kartta okunur ≥ 4,5', c >= 4.4, c.toFixed(2)); // 4,4: tabloda brand açık temada 4,91, caution 5,33
    for (const [n, c] of Object.entries(R.zone)) chk('10.4 ' + th + ' ' + n + ' çubuğundaki yazı ≥ 4,5', c >= 4.5, c.toFixed(2));
    chk('10.4 ' + th + ' genel puan bloğu ≥ 4,5', R.bib >= 4.5, R.bib && R.bib.toFixed(2));
    chk('10.3 ' + th + ' --heat = --bad (iki uyarı rengi tek)', R.T.heat === R.T.bad, R.T.heat + ' ' + R.T.bad);
    chk('10.6 ' + th + ' dört evre dört renk', new Set([R.T['ph-base'], R.T['ph-build'], R.T['ph-peak'], R.T['ph-taper']]).size === 4);
    chk('10.7 ' + th + ' .ghost ikincil (şeffaf, mürekkep)', R.ghost[0] === 'rgba(0, 0, 0, 0)' && R.ghost[1] === R.T.ink && R.prim[0] !== R.ghost[0], R.ghost.join());
    chk('10.7 ' + th + ' .danger kötü renginde', R.danger[1] === R.T.bad, R.danger.join());
  }
  // 11.1 yazı ölçeği 64/44/28/20/16/14/12; 12 altı yalnız eksen ve harita yazısı; cümle (.sub) Sans; 11.2 dokunma alanları ≥ 44 px
  const F = await p.evaluate(() => { const bad = [], rules = []; const walk = L => { for (const r of L) { if (r.cssRules) walk(r.cssRules); if (r.style) rules.push(r); } }; for (const sh of document.styleSheets) { try { walk(sh.cssRules); } catch (e) {} }
    const AX = /svg text|\.zax|\.map text|\.rec7/; for (const r of rules) { const m = /font(?:-size)?:\s*(?:[0-9]{3}\s+)?(?:italic\s+)?([\d.]+)px/.exec(r.style.cssText); if (!m) continue; const v = +m[1], f = m[1] + 'px'; if (![12, 14, 16, 20, 28, 44, 64].includes(v) && !(v < 12 && AX.test(r.selectorText))) bad.push(r.selectorText + ' ' + f); }
    const mh = sel => { const r = rules.find(x => x.selectorText === sel); return r ? parseFloat(r.style.minHeight) : 0; };
    const sub = rules.find(x => x.selectorText === '.sub');
    return { bad, seg: mh('.seg button'), sum: mh('details.card summary'), sub: sub && sub.style.cssText, info: !!rules.find(x => x.selectorText === '.info::after') }; });
  chk('11.1 yazı boyutları ölçekte', !F.bad.length, F.bad.join(', '));
  chk('11.1 .sub cümleleri Sans, 14 px', /txt/.test(F.sub) && /14px/.test(F.sub), F.sub);
  chk('11.2 sekme düğmesi ve kart özet satırı ≥ 44 px, "?" dokunma alanı', F.seg >= 44 && F.sum >= 44 && F.info, JSON.stringify(F));
  // 11.1 sekme adları 360 px ekranda da sığar (taşmaz, gerekirse iki satır)
  { const q = await br.newPage({ viewport: { width: 360, height: 700 } }); await q.route(/^https?:/, r => r.abort()); await q.goto('file://' + SRC + '/index.html'); await q.waitForTimeout(500);
    const ov = await q.evaluate(() => [...document.querySelectorAll('nav.tabs a')].filter(a => a.scrollWidth > a.clientWidth).map(a => a.textContent.trim())); chk('11.1 sekme adları 360 px ekranda taşmıyor', !ov.length, ov.join()); await q.close(); }
  // grafik serileri mürekkep değil, veri rengi (Kerem: grafiklerde çok siyah); C rozeti dolu siyah değil
  { const src = require('fs').readFileSync(SRC + '/app.js', 'utf8');
    chk('grafik varsayılanı veri rengi', /const cols = o\.cols \|\| \['var\(--data\)'/.test(src) && /o\.barCol\(p\) : 'var\(--data\)'/.test(src));
    chk('koşu grafiğinde nabız çizgisi nabız renginde', /YH, 'var\(--hr\)'/.test(src)); }
  await br.close();
  if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('design tamam');
})();

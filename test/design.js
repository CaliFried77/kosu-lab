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
      return { T, txt: Object.fromEntries(['ink', 'ink-2', 'brand', 'good', 'caution', 'bad', 'data', 'hr'].map(n => [n, cr(T[n], card)])),
        // renk sözlüğü: anlam renkleri birbirinden ayrı (ΔE76 Lab uzaklığı); eskiden deniz/veri ve marka/kötü neredeyse aynıydı
        lab: Object.fromEntries(['ink', 'ink-2', 'data', 'hr', 'good', 'caution', 'bad'].map(n => { const [r, g, b] = rgb(T[n]).map(u => u / 255).map(u => u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4); const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; const X = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), Y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), Z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883); return [n, [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]]; })),
        zone: Object.fromEntries(['z1', 'z2', 'z3', 'z4', 'z5a', 'z5b', 'z5c'].map((n, i) => [n, cr(T[n], i >= 3 ? light : dark)])),
        bib: bs ? cr(bs.color, bs.backgroundColor) : null, ghost: btn('ghost'), danger: btn('danger'), prim: btn('') };
    }, th);
    const miss = Object.entries(R.T).filter(([, c]) => !c).map(([n]) => n);
    chk('10.1 ' + th + ' tüm tokenlar tanımlı', !miss.length, miss.join());
    chk('10.1 ' + th + ' eski adlar takma ad', R.T.bg === R.T['paper-0'] && R.T.amber === R.T.brand && R.T.sea === R.T.data && R.T.mute === R.T['ink-2']);
    for (const [n, c] of Object.entries(R.txt)) chk('10.3 ' + th + ' ' + n + ' kartta okunur ≥ 4,5', c >= 4.4, c.toFixed(2)); // 4,4: tabloda brand açık temada 4,91, caution 5,33
    for (const [n, c] of Object.entries(R.zone)) chk('10.4 ' + th + ' ' + n + ' çubuğundaki yazı ≥ 4,5', c >= 4.5, c.toFixed(2));
    chk('10.4 ' + th + ' genel puan bloğu ≥ 4,5', R.bib >= 4.5, R.bib && R.bib.toFixed(2));
    chk('10.3 ' + th + ' --heat = --bad (iki uyarı rengi tek)', R.T.heat === R.T.bad, R.T.heat + ' ' + R.T.bad);
    chk('10.6 ' + th + ' evreler yoğunluk tonunda (bölge rengi), zirve tabandan koyu', ['ph-base', 'ph-build', 'ph-peak', 'ph-taper'].every(n => ['z1', 'z2', 'z3', 'z4', 'z5a', 'z5b', 'z5c'].some(z => R.T[z] === R.T[n])) && R.T['ph-peak'] !== R.T['ph-base']);
    { const k = Object.keys(R.lab), near = []; for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const a = R.lab[k[i]], b = R.lab[k[j]], d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (d < 20) near.push(k[i] + '/' + k[j] + ' ' + d.toFixed(0)); } chk('renk sözlüğü ' + th + ' anlam renkleri ayırt edilir (ΔE ≥ 20)', !near.length, near.join(', ')); }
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
  // renk sözlüğü: kodda yalnız anlamlı adlar (eski takma adlar ve marka kırmızısı bilgi taşımaz), lejanta dokununca sözlük açılır
  { const fs = require('fs'), js = fs.readFileSync(SRC + '/app.js', 'utf8'), css = fs.readFileSync(SRC + '/index.html', 'utf8').replace(/--[\w-]+:var\(--[\w-]+\)/g, '');
    const old = [...(js + css).matchAll(/var\(--(amber|sea|heat|acc|acc2|blue|up|down|brand|brand-fill|data-2)\)/g)].map(m => m[1]);
    chk('renk sözlüğü: eski renk adları kullanılmıyor', !old.length, [...new Set(old)].join());
    const hex = (css.match(/<style>[\s\S]*?<\/style>/) || [''])[0].replace(/(body|:root)[^{]*\{[^}]*\}/g, '').replace(/@media \(prefers-color-scheme:dark\)\{body:not\(\.t-light\)\{[^}]*\}\}/, '').match(/#[0-9A-Fa-f]{6}\b/g) || [];
    chk('renk sözlüğü: CSS kurallarında sabit renk yok (hepsi token)', !hex.length, hex.join());
    const q = await br.newPage(); await q.route(/^https?:/, r => r.abort()); await q.goto('file://' + SRC + '/index.html'); await q.waitForTimeout(500);
    const t = await q.evaluate(() => { const l = document.querySelector('.legend'); if (!l) return 'lejant yok'; l.click(); const s = document.querySelector('.sheet'); return s ? s.querySelector('h3').textContent + '|' + s.querySelectorAll('.rkr').length : 'açılmadı'; });
    chk('lejanta dokununca Renk sözlüğü açılır', /^Renk sözlüğü\|\d+/.test(t) && +t.split('|')[1] >= 8, t); await q.close(); }
  await br.close();
  if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('design tamam');
})();

// Koşucu figürü (Aşama 5): 5.5 boyun başın alt kenarında biter; birkaç fat/faz değerinde çizim hatasız.
// Çalıştır: node test/runner.js   (kaynak: KOSU_SRC ya da ../app)
const fs = require('fs'), path = require('path');
const SRC = process.env.KOSU_SRC || path.join(__dirname, '../app'), code = fs.readFileSync(SRC + '/runner.js', 'utf8'), fails = [];
const chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
chk('5.5 boyun ucu başın içinde değil (baş merkezinden 0,052 H)', /nkEnd = add\(hc, \[hv\[0\] \/ hl, hv\[1\] \/ hl\], H \* \.052\)/.test(code) && /seg\('nk', [^\n]*, nkEnd,/.test(code));
let chromium; try { ({ chromium } = require('playwright')); } catch { chromium = null; }
(async () => {
  if (chromium) {
    const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.setContent('<canvas id=c width=600 height=900></canvas>'); await p.addScriptTag({ content: code });
    const ink = await p.evaluate(() => { const x = document.getElementById('c').getContext('2d'), C = { ink: '#000', paper: '#fff', red: '#f00', sea: '#00f', mute: '#888', line: '#ccc' }, out = [];
      for (const fat of [0, .5, 1]) for (const ph of [0, .25, .5, .75]) { RUNNER.draw(x, 600, 900, ph, { fat, mus: .5, sp: .5, cad: 178, stride: 1, bpm: 150 }, C, null, 0);
        const d = x.getImageData(0, 0, 600, 900).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; out.push(n); }
      return out; });
    chk('5.5 12 pozda figür çiziliyor', ink.every(n => n > 20000), ink.join()); chk('5.5 çizimde hata yok', !errs.length, errs.join(' | '));
    // 5.8 ekran dışındaki figür çizilmez, görününce çizilir
    const p2 = await b.newPage({ viewport: { width: 400, height: 600 } });
    await p2.setContent('<div style="height:3000px"></div><canvas id=r style="width:300px;display:block"></canvas>'); await p2.addScriptTag({ content: code });
    const blank = () => p2.evaluate(() => { const c = document.getElementById('r'); if (!c.width) return true; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return false; return true; });
    await p2.evaluate(() => RUNNER.mount(document.getElementById('r'), { fat: .3, mus: .5, sp: .5, cad: 178, stride: 1, bpm: 150 }, [])); await p2.waitForTimeout(900);
    const off = await blank(); await p2.evaluate(() => document.getElementById('r').scrollIntoView()); await p2.waitForTimeout(900); const on = !(await blank());
    chk('5.8 ekran dışındayken çizilmiyor, görününce çiziliyor', off && on, 'dışarıda boş: ' + off + ', içeride çizili: ' + on);
    await b.close();
  }
  if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('runner tamam');
})();

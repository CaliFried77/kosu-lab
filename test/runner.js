// Koşucu figürü: hareket motoru, üç boyutlu gövdenin iskeleti (medya/kosucu.bin) ve birkaç yorgunluk/faz değerinde hatasız çizim.
// Çalıştır: node test/runner.js   (kaynak: KOSU_SRC ya da ../app)
const fs = require('fs'), path = require('path');
const SRC = process.env.KOSU_SRC || path.join(__dirname, '../app'), code = fs.readFileSync(SRC + '/runner.js', 'utf8'), fails = [];
const chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
const BIN = fs.readFileSync(SRC + '/medya/kosucu.bin');
// Koşu motoru (18 Ara): gerçek tempo ve kadansla koşar, basan ayak yerde kaymaz, yorgunlukta gövde öne düşer
{ const R = (() => { const m = { exports: {} }; new Function('module', 'exports', code).call(m.exports, m, m.exports); return m.exports.RUNNER; })();
  const look = { cad: 178, stride: .93, fat: 0 }, m = R.metrics(look), T = 1 / m.cycFreq;
  chk('hız = adım boyu × kadans', Math.abs(m.v - .93 * 178 / 60) < 1e-9 && Math.abs(m.stepLen - .93) < 1e-9, m.v);
  chk('döngü frekansı = kadans ÷ 120', Math.abs(m.cycFreq - 178 / 120) < 1e-9);
  let slip = 0, high = 0; for (let i = 1; i < 60; i++) { const ph = m.beta * i / 60, a = R.pose(ph, look).R, b = R.pose(ph + 1e-4, look).R, pk = f => f.heel.y < 1e-6 ? f.heel : f.ball.y < 1e-6 ? f.ball : null, pa = pk(a), pb = pk(b);
    if (i < 45) high = Math.max(high, Math.min(a.heel.y, a.ball.y)); if (pa && pb && pa === a.heel === (pb === b.heel)) slip = Math.max(slip, Math.abs((pb.x - pa.x) / (1e-4 * T) + m.v)); }
  chk('basan ayak yerde (taban y = 0)', high < 1e-6, high); chk('basan ayak kaymıyor (< 1 cm/sn)', slip < .01, slip);
  chk('salınan ayak yere girmiyor', [...Array(100).keys()].every(i => { const L = R.pose(m.beta + (1 - m.beta) * i / 100, look).R; return Math.min(L.heel.y, L.ball.y, L.toe.y) > -1e-6; }));
  chk('yorgunken gövde daha eğik', R.metrics({ cad: 178, stride: .93, fat: 1 }).lean > m.lean + 4);
  // iskelet: kemikler kopmaz (dizin iki yanı aynı noktada), basan ayağın bileği motorunkiyle aynı yerde, dönmeler geçerli
  R.parse(BIN.buffer.slice(BIN.byteOffset, BIN.byteOffset + BIN.length)); const hl = BIN.readUInt32LE(0), J = JSON.parse(BIN.subarray(4, 4 + hl)).J, on = (M, b, p) => M[b].R.map((r, i) => r[0] * p[0] + r[1] * p[1] + r[2] * p[2] + M[b].t[i]), uz = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  let kop = 0, bilek = 0, don = 0; for (let i = 0; i < 40; i++) for (const fat of [0, 1]) { const l = { ...look, fat }, P = R.pose(i / 40, l), M = R.bones(i / 40, l); for (const q of 'RL') { kop = Math.max(kop, uz(on(M, 'but.' + q, J['knee' + q]), on(M, 'baldir.' + q, J['knee' + q])), uz(on(M, 'ukol.' + q, J['elb' + q]), on(M, 'okol.' + q, J['elb' + q])), uz(on(M, 'baldir.' + q, J['ank' + q]), on(M, 'ayak.' + q, J['ank' + q]))); const a = on(M, 'ayak.' + q, J['ank' + q]); bilek = Math.max(bilek, Math.abs(a[0] - P[q].ankle.x)); } for (const b in M) { const r = M[b].R; don = Math.max(don, Math.abs(r[0][0] * (r[1][1] * r[2][2] - r[1][2] * r[2][1]) - r[0][1] * (r[1][0] * r[2][2] - r[1][2] * r[2][0]) + r[0][2] * (r[1][0] * r[2][1] - r[1][1] * r[2][0]) - 1)); } }
  chk('eklemler kopmuyor (< 1 cm)', kop < .01, kop); chk('ayak motorun bastığı yerde', bilek < 1e-6, bilek); chk('kemik dönmeleri geçerli', don < 1e-6, don);
  chk('veri yoksa varsayılan tempo', Math.abs(R.metrics({}).v - 165 / 60) < 1e-9); }
let chromium; try { ({ chromium } = require('playwright')); } catch { chromium = null; }
(async () => {
  if (chromium) {
    const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(), errs = [], yukle = q => q.evaluate(x => RUNNER.parse(Uint8Array.from(atob(x), c => c.charCodeAt(0)).buffer), BIN.toString('base64')); p.on('pageerror', e => errs.push(e.message));
    await p.setContent('<canvas id=c width=600 height=900></canvas>'); await p.addScriptTag({ content: code }); await yukle(p);
    const ink = await p.evaluate(() => { const x = document.getElementById('c').getContext('2d'), C = { ink: '#000000', mute: '#888888', hr: '#ff0000', hale: '#ffcc00', cek: '#ffffff', gece: true }, out = [];
      for (const fat of [0, .5, 1]) for (const ph of [0, .25, .5, .75]) { RUNNER.draw(x, 600, 900, ph, { fat, mus: .5, sp: .5, cad: 178, stride: 1, bpm: 150 }, C, null, 0);
        const d = x.getImageData(0, 0, 600, 900).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; out.push(n); }
      return out; });
    chk('12 pozda figür çiziliyor', ink.every(n => n > 20000), ink.join()); chk('çizimde hata yok', !errs.length, errs.join(' | '));
    // 5.8 ekran dışındaki figür çizilmez, görününce çizilir
    const p2 = await b.newPage({ viewport: { width: 400, height: 600 } });
    await p2.setContent('<div style="height:3000px"></div><canvas id=r style="width:300px;display:block"></canvas>'); await p2.addScriptTag({ content: code }); await yukle(p2);
    const blank = () => p2.evaluate(() => { const c = document.getElementById('r'); if (!c.width) return true; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return false; return true; });
    await p2.evaluate(() => RUNNER.mount(document.getElementById('r'), { fat: .3, mus: .5, sp: .5, cad: 178, stride: 1, bpm: 150 }, [])); await p2.waitForTimeout(900);
    const off = await blank(); await p2.evaluate(() => document.getElementById('r').scrollIntoView()); await p2.waitForTimeout(900); const on = !(await blank());
    chk('5.8 ekran dışındayken çizilmiyor, görününce çiziliyor', off && on, 'dışarıda boş: ' + off + ', içeride çizili: ' + on);
    // Ortalama / Son koşu seçimi figürü yeniden kurmaz; aynı figür yeni tempoya kayar
    const same = await p2.evaluate(() => { const c = document.getElementById('r'), a = RUNNER.mount(c, { cad: 178, stride: .93 }, []), z = RUNNER.mount(c, { v: 3.45, cad: 184 }, []); return a === z && Math.abs(z.to.v - 3.45) < 1e-9; });
    chk('seçim değişince figür yeniden kurulmuyor, hedef tempo değişiyor', same);
    await b.close();
  }
  if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('runner tamam');
})();

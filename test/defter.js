// Eir'in defteri tarayıcıda: açılış sürerken bilinir, yeniden çizim yerleşmemiş bir kare göstermez
const { chromium } = require('playwright'), path = require('path'), SRC = process.env.KOSU_SRC || path.join(__dirname, '../app');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 411, height: 890 } }), H = 'http://defter.test/';
  await p.route('**/*', r => { const u = new URL(r.request().url()).pathname; return u === '/' ? r.fulfill({ contentType: 'text/html', body: '<div id="k"></div><script src="defter.js"></script>' }) : r.fulfill({ path: path.join(SRC, u) }); });
  await p.goto(H);
  const s = await p.evaluate(async () => {
    const k = document.getElementById('k'), o = oynat => ({ satir: ['Bir', 'İki', 'Üç'].map(html => ({ html, hal: '' })), oynat, daha: '', don: '', alt: '' }), bek = ms => new Promise(r => setTimeout(r, ms)), r = {};
    DEFTER.ciz(k, o(1)); r.bas = DEFTER.suruyor(); r.gizli = k.firstElementChild.style.visibility; await bek(400); r.orta = DEFTER.suruyor(); r.gorunur = k.firstElementChild.style.visibility; DEFTER.bitir(); r.son = DEFTER.suruyor();
    DEFTER.ciz(k, o(0)); r.boy = parseFloat(k.firstElementChild.style.height); return r;
  });
  await b.close();
  const bad = Object.entries({ bas: s.bas === true, gizli: s.gizli === 'hidden', orta: s.orta === true, gorunur: s.gorunur === '', son: s.son === false, boy: s.boy > 200 }).filter(x => !x[1]).map(x => x[0]);
  if (bad.length) { console.error('KALDI: ' + bad.join(', ') + ' ' + JSON.stringify(s)); process.exit(1); } console.log('defter tamam');
})();

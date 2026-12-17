// 6 İmzalı OTA: update.js yalnız imzası doğru version.json'daki paketi indirir. Test kendi anahtar çiftini üretip update.js'teki açık anahtarın yerine koyar.
// Çalıştır: node test/ota.js   (update.js: ../shell)
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { chromium } = require('playwright');
const SHELL = path.join(__dirname, '../shell'), fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }), other = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey;
const pub = publicKey.export({ format: 'der', type: 'spki' }).toString('base64');
// ota.mjs ile aynı imza: sürüm \n dosya \n sha256, ECDSA P-256 + SHA-256, IEEE P1363 (r||s)
const sign = (v, key) => crypto.sign('sha256', Buffer.from(v.version + '\n' + v.file + '\n' + v.sha256), { key, dsaEncoding: 'ieee-p1363' }).toString('base64');
const src = fs.readFileSync(SHELL + '/update.js', 'utf8');
chk('update.js açık anahtar taşıyor', /const PUB = '[A-Za-z0-9+/=]{80,}'/.test(src));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ota-'));
fs.writeFileSync(dir + '/update.js', src.replace('__VER__', '2026.0101.0000').replace(/const PUB = '[^']+'/, "const PUB = '" + pub + "'"));
fs.writeFileSync(dir + '/index.html', '<!DOCTYPE html><meta charset="utf-8"><p id="stravaReset"></p><script>window.__dl = []; window.Capacitor = { Plugins: { CapacitorUpdater: { notifyAppReady() {}, download: async o => { __dl.push(o); return { id: "b1" }; }, next: async () => {}, set: async () => {} }, App: { addListener() {} } } };</script><script src="update.js"></script>');
(async () => {
  const br = await chromium.launch();
  const V = { version: '2026.1217.2000', file: 'bundle-2026.1217.2000.zip', sha256: 'ab'.repeat(32) };
  for (const [name, body, want] of [
    ['doğru imza', { ...V, sig: sign(V, privateKey) }, 1],
    ['başka anahtarla imza', { ...V, sig: sign(V, other) }, 0],
    ['imza başka sürüme ait', { ...V, version: '2026.1217.2100', sig: sign(V, privateKey) }, 0],
    ['imzasız', V, 0],
    ['9.5 imzalı ama kurulu sürümden eski', (o => ({ ...o, sig: sign(o, privateKey) }))({ ...V, version: '2025.1231.2359', file: 'bundle-2025.1231.2359.zip' }), 0],
    ['9.5 kurulu sürümle aynı', (o => ({ ...o, sig: sign(o, privateKey) }))({ ...V, version: '2026.0101.0000', file: 'bundle-2026.0101.0000.zip' }), 0]]) {
    const p = await br.newPage();
    await p.route(/raw\.githubusercontent\.com/, r => r.request().url().includes('version.json') ? r.fulfill({ json: body }) : r.abort());
    await p.goto('file://' + dir + '/index.html'); await p.waitForTimeout(3800);
    const [n, txt] = await p.evaluate(() => [window.__dl.length, document.getElementById('updState').textContent]);
    console.log({ [name]: n, durum: txt });
    chk('6 ' + name + (want ? ' → indirildi' : ' → reddedildi'), n === want && (want || /imza|güncel/.test(txt)), n + ' ' + txt);
    await p.close();
  }
  await br.close();
  if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('ota tamam');
})();

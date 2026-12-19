// Uygulama kaynağını (../kosu-app) www/ içine kopyalar; Google Fonts yerine gömülü yazı tipleri (çevrimdışı açılış).
import fs from 'node:fs'; import path from 'node:path';
const SRC = process.env.KOSU_SRC || '../app', OUT = 'www';
fs.rmSync(OUT, {recursive: true, force: true}); fs.mkdirSync(OUT + '/fonts', {recursive: true});
for (const f of ['app.js', 'model.js', 'coach.js', 'data.js', 'runner.js', 'report.js']) fs.copyFileSync(path.join(SRC, f), path.join(OUT, f));
fs.cpSync(path.join(SRC, 'pdf'), OUT + '/pdf', {recursive: true}); // rapor: jsPDF ve Türkçe harfli alt kümelenmiş yazı tipleri, ilk raporda yüklenir
let css = '';
for (const [pkg, ws] of [['anton', [400]], ['ibm-plex-sans-condensed', [400, 600]], ['ibm-plex-mono', [500, 600]]]) for (const w of ws) {
  const src = fs.readFileSync(`node_modules/@fontsource/${pkg}/${w}.css`, 'utf8');
  for (const block of src.split(/\n(?=\/\*)/)) {
    if (!/-latin(-ext)?-\d+-normal \*\//.test(block)) continue; // yalnız latin + latin-ext (Türkçe harfler)
    const file = /url\(\.\/files\/([^)]+\.woff2)\)/.exec(block)[1];
    fs.copyFileSync(`node_modules/@fontsource/${pkg}/files/${file}`, `${OUT}/fonts/${file}`);
    css += block.replace(/src:[^;]+;/, `src: url(fonts/${file}) format('woff2');`) + '\n';
  }
}
fs.writeFileSync(OUT + '/fonts.css', css);
let html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
const n0 = html.length;
html = html.replace(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*/, '').replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]+>/, '<link href="fonts.css" rel="stylesheet">');
if (html.length === n0 || html.includes('fonts.googleapis')) throw new Error('Google Fonts bağlantısı değiştirilemedi');
// update.js: GitHub'dan yeniden kurmadan güncelleme (yalnız APK'da çalışır)
const VER = process.env.KOSU_VER || new Date().toISOString().replace(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d).*/, '$1.$2$3.$4$5') // 2026.1211.2107: eklentinin sürüm karşılaştırmasına uygun üç parça;
fs.writeFileSync(OUT + '/update.js', fs.readFileSync('update.js', 'utf8').replace('__VER__', VER));
html = html.replace('<script src="model.js">', '<script src="update.js"></script>\n<script src="model.js">');
if (!html.includes('update.js')) throw new Error('update.js eklenemedi');
fs.writeFileSync(OUT + '/index.html', html);
fs.writeFileSync(OUT + '/VERSION', VER);
console.log('www hazır:', fs.readdirSync(OUT).join(', '), '| yazı tipi dosyası:', fs.readdirSync(OUT + '/fonts').length);

// Uygulama kaynağını (../app) www/ içine kopyalar.
import fs from 'node:fs'; import path from 'node:path';
const SRC = process.env.KOSU_SRC || '../app', OUT = 'www';
fs.rmSync(OUT, {recursive: true, force: true}); fs.mkdirSync(OUT, {recursive: true});
for (const f of ['app.js', 'model.js', 'kayma.js', 'piramit.js', 'tebesir.js', 'inceleme.js', 'coach.js', 'data.js', 'runner.js', 'hava.js', 'report.js', 'defter.js', 'huawei.js', 'dosya.js', 'saat.js', 'kurulum.js']) fs.copyFileSync(path.join(SRC, f), path.join(OUT, f));
fs.cpSync(path.join(SRC, 'ekip'), OUT + '/ekip', {recursive: true}); // antrenör ekibi
fs.cpSync(path.join(SRC, 'pdf'), OUT + '/pdf', {recursive: true}); // rapor: jsPDF ve Türkçe harfli alt kümelenmiş yazı tipleri, ilk raporda yüklenir
// yazı tipi, sahne fotoğrafları ve madalyalar pakete girer; hareketli sahne (mp4) girmez, app.js bir kez indirip saklar
fs.cpSync(path.join(SRC, 'medya'), OUT + '/medya', {recursive: true, filter: f => !f.endsWith('.mp4')});
let html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
if (html.includes('fonts.googleapis')) throw new Error('Yazı tipi pakette olmalı, Google Fonts bağlantısı kalmış');
// update.js: GitHub'dan yeniden kurmadan güncelleme (yalnız APK'da çalışır)
const VER = process.env.KOSU_VER || new Date().toISOString().replace(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d).*/, '$1.$2$3.$4$5') // 2026.1211.2107: eklentinin sürüm karşılaştırmasına uygun üç parça;
fs.writeFileSync(OUT + '/update.js', fs.readFileSync('update.js', 'utf8').replace('__VER__', VER));
html = html.replace('<script src="model.js">', '<script src="update.js"></script>\n<script src="model.js">');
if (!html.includes('update.js')) throw new Error('update.js eklenemedi');
fs.writeFileSync(OUT + '/index.html', html);
for (const [, f] of html.matchAll(/<script src="([^":]+)"/g)) if (!fs.existsSync(path.join(OUT, f))) throw new Error('Sayfanın istediği dosya pakette yok: ' + f);
fs.writeFileSync(OUT + '/VERSION', VER);
console.log('www hazır:', fs.readdirSync(OUT).join(', '));

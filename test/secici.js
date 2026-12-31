// Telefonun kendi pencereleri geri gelmesin: saat, tarih, liste ve soru pencereleri uygulamanın kendi tasarımındadır (yalnız dosya seçici telefonundur).
// Çalıştır: node test/secici.js   (kaynak: KOSU_SRC ya da ../app)
const fs = require('fs'), path = require('path'), SRC = process.env.KOSU_SRC || path.join(__dirname, '../app'), fails = [], chk = (n, ok, i) => { if (!ok) fails.push(n + ' ' + (i ?? '')); };
const oku = f => fs.readFileSync(path.join(SRC, f), 'utf8'), js = [...fs.readdirSync(SRC).filter(f => f.endsWith('.js')), ...fs.readdirSync(SRC + '/ekip').map(f => 'ekip/' + f)].filter(f => f.endsWith('.js')).map(f => [f, oku(f).replace(/^\s*\/\/.*$/gm, '')]), html = oku('index.html'), app = js.find(x => x[0] === 'app.js')[1];
for (const [f, s] of [...js, ['index.html', html]]) {
  chk('telefonun saat ve tarih penceresi ' + f, !/type=\\?["'](time|date|datetime-local|month|week|color)\\?["']/.test(s)); chk('telefonun soru penceresi ' + f, !/(^|[^\w.$])(confirm|alert|prompt)\(/m.test(s) && !/window\.(confirm|alert|prompt)/.test(s)); chk('tarayıcının uyarı balonu ' + f, !/reportValidity\(/.test(s)); }
const sel = [...(html + app).matchAll(/<select(?![^>]*\bhidden\b)[^>]*>/g)]; chk('listeler okundu', sel.length >= 8, sel.length);
for (const m of html.matchAll(/<select(?![^>]*\bhidden\b)[^>]*id="(\w+)"/g)) { const i = html.lastIndexOf('<label', m.index), j = html.lastIndexOf('</label>', m.index); chk('liste bir etiketin içinde, dokununca bizim penceremiz açılır ' + m[1], i > j); }
chk('telefonun listesi açılmaz', /'mousedown', e => \{ if \(e\.target\.closest\('select'\)\) e\.preventDefault\(\)/.test(app) && /label select\{pointer-events:none\}/.test(html));
chk('pencere açıkken alttaki sayfa kaymaz', /\.kilit\{overflow:hidden\}/.test(html) && /\.sheet\{touch-action:none/.test(html) && /overscroll-behavior:contain/.test(html));
// "Hareketi azalt": elle başlatılan her hareketin önünde denetim var
for (const [f, s] of js) for (const l of s.split('\n')) if (/\.animate\(/.test(l) && !/reduce|azalt|\ba = el\.animate|yon &&/.test(l)) { const i = s.indexOf(l); chk('hareketi azalt denetimi ' + f, /reduce|azalt/.test(s.slice(Math.max(0, i - 900), i)), l.trim().slice(0, 120)); }
if (fails.length) { console.error('KALDI (' + fails.length + '):\n  ' + fails.join('\n  ')); process.exit(1); } console.log('secici tamam');

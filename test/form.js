// Form saat saat (Kerem, 2 Ocak 2027): koşu eklenir eklenmez düşer, dinlendikçe toparlanır, 04:00'te sıçramaz. Plan kararlarının kullandığı günlük seri aynı kalır.
// Çalıştır: node test/form.js   (kaynak: KOSU_SRC ya da ../app)
process.env.TZ = 'Europe/Istanbul';
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app'); global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js'), fs = require('fs');
const DAY = 864e5, SA = 36e5, fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info != null ? ' (' + info + ')' : '')); }, yakin = (a, b, e) => Math.abs(a - b) <= e;
const BU = new Date(2026, 11, 20, 12).getTime(), S = { rest: 50, max: 190, lthr: 170 }, gun = (d, h = 19, m = 0) => new Date(2026, 11, 20 + d, h, m).getTime();
const kos = (L, now = BU) => C.analyze({ runs: L.map(([t, dk], i) => ({ id: 'r' + i, t, time: dk * 60, dist: dk * 170, v: 170 / 60, name: 'Run', sport: 'Run', wx: null })), perf: Object.fromEntries(L.map((_, i) => ['r' + i, { hr: 150, mx: 165, be: {}, v: 3 }])), lt: {}, dec: {} }, S, now);
const gecmis = []; for (let d = -120; d < -3; d += 3) gecmis.push([gun(d), 45]);
const t = gun(-1), bit = t + 60 * 60e3, A = kos([...gecmis, [t, 60]]), f = x => A.formAt(x).form;
// koşu bitince düşer, sonra her saat toparlanır
chk('koşu bitmeden düşmez', yakin(f(t - 60e3), f(bit - 60e3), 0.2), f(t) + ' ' + f(bit - 1)); chk('koşu biter bitmez düşer', f(bit) < f(bit - 1) - 4, f(bit - 1) + ' → ' + f(bit));
let p = f(bit), enCok = 0; for (let h = 1; h <= 60; h++) { const y = f(bit + h * SA); chk('saat ' + h + ' toparlanır', y > p); enCok = Math.max(enCok, y - p); p = y; } chk("gün sınırında sıçrama yok, saatte en çok 0,1", enCok < 0.1, enCok);
// yükler doğru: eklenen pay günlük serideki payla aynı, birkaç günde iki yöntem birbirine yakın
{ const L = A.load; for (let i = 40; i < L.length - 1; i++) { const a = A.formAt(C.dayStart(L[i].t + 12 * SA) + DAY - 1); chk('günlük seriyle uyum, kondisyon', yakin(a.ctl, L[i].ctl, 0.3), i + ': ' + a.ctl + ' / ' + L[i].ctl); chk('günlük seriyle uyum, form', yakin(a.form, L[i].ctl - L[i].atl, 1.2), i + ': ' + a.form + ' / ' + (L[i].ctl - L[i].atl)); } }
// plan kararının sayısı koşunun saatinden ve bu hesaptan etkilenmez
{ const D = []; for (let k = C.lday(gecmis[0][0]); k <= C.lday(BU); k++) D.push({ t: k, load: A.byDay.get(k) || 0 }); chk('günlük form aynı', yakin(A.L.tsb, RM.loadSeries(D).at(-1).tsb, 1e-9)); }
// aynı gün iki koşu: ikisi de kendi bitişinde ekler
{ const a = kos([...gecmis, [gun(-1, 8), 30], [gun(-1, 20), 30]]), g = h => a.formAt(gun(-1, h)).form; chk('iki koşu: sabahki düşürür', g(9) < g(7) - 2, g(7) + ' → ' + g(9)); chk('iki koşu: arada toparlanır', g(19) > g(9)); chk('iki koşu: akşamki yeniden düşürür', g(21) < g(19) - 2); }
// gece yarısından ve 04:00'ten sonraki koşu
for (const h of [0.5, 3.5, 4.5]) { const s = gun(-1, 0) + h * SA, a = kos([...gecmis, [s, 40]]), b = s + 40 * 60e3; chk('saat ' + h + ' koşusu bitince düşer', a.formAt(b).form < a.formAt(b - 1).form - 3); chk('saat ' + h + ' koşusundan sonra 04:00 sıçratmaz', yakin(a.formAt(gun(-1, 4) - 1).form, a.formAt(gun(-1, 4)).form, 0.01)); }
// silinen koşu iz bırakmaz; saatten geç gelen koşu, zamanında gelmiş gibi sayılır
{ const a = kos(gecmis), x = BU; chk('silinen koşu', yakin(a.formAt(x).form, kos([...gecmis, [t, 60]].slice(0, -1)).formAt(x).form, 1e-9) && a.formAt(x).form > f(x) + 3); const g = [...gecmis, [t, 60]]; chk('geç gelen koşu', yakin(kos(g, BU).formAt(x).form, kos(g, t + 3 * SA).formAt(x).form, 1e-6)); }
chk('hiç koşu yokken sıfır', kos([]).formAt(BU).form === 0); chk('tek koşu', Number.isFinite(kos([[t, 30]]).formAt(BU).form));
chk('profil şu anki formu gösterir', yakin(C.profile(A).tsb, f(BU), 1e-9));
// ekranda görünen Form tek yerden: günlük sayı yalnız kararlarda
const app = fs.readFileSync(SRC + '/app.js', 'utf8').split('\n').filter(l => /A\.L\.(tsb|ctl|atl)/.test(l) && !/asiri = A\.L\.tsb < -25|A\.L\.tsb < -25 \?/.test(l)), rap = fs.readFileSync(SRC + '/report.js', 'utf8').replace(/fit: [^,]*A\.L\.ctl/, '').match(/A\.L\.(tsb|ctl|atl)/g); /* fit: Kondisyon puanının dayandığı ortalama */ chk('ekranlar saatlik formu kullanır', !app.length && !rap, app.map(l => l.slice(0, 120)).join(' | ') + (rap || ''));
if (fails.length) { console.log(fails.slice(0, 20).map(x => '  ✗ ' + x).join('\n')); process.exit(1); } console.log('form tamam: koşu bitince ' + f(bit - 1).toFixed(1) + ' → ' + f(bit).toFixed(1) + ', ertesi öğle ' + f(BU).toFixed(1));

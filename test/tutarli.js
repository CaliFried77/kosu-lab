// Bir bilgi her yerde aynı: rapor, antrenörler ve Eir'in defteri birbiriyle çelişmez, söylenen söz zamanla yanlışa dönmez, rekorlar hesabın dilinden bağımsız okunur.
// 1 Ocak 2027 raporunda bulunan hatalar buradan geçemez. Çalıştır: node test/tutarli.js   (kaynak: KOSU_SRC ya da ../app)
process.env.TZ = 'Europe/Istanbul';
const fs = require('fs'), SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.localStorage = { getItem: () => null, setItem() {}, length: 0 }; global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js'); global.COACH = C;
const RM = global.RM, REPORT = require(SRC + '/report.js'), VERI = require(SRC + '/data.js'), { DATA } = VERI, { jsPDF } = require(SRC + '/pdf/jspdf.umd.min.js');
VERI.RM = RM; // data.js mesafeleri buradan okur (tarayıcıda window.RM)
const DAY = 864e5, fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info != null ? ' (' + String(info).slice(0, 300) + ')' : '')); };
const topla = bl => { const t = []; (function gez(x) { if (typeof x === 'string') t.push(x); else if (Array.isArray(x)) x.forEach(gez); else if (x && typeof x === 'object') Object.values(x).forEach(gez); })(bl); return t; };
const BOZUK = /NaN|undefined|\bnull\b|Infinity|\[object|[{}]| {2}/, AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

// iki buçuk yıllık koşucu: haftada iki üç koşu, bir uzun ara, bir yarı maraton, aynı gece ikiye bölünmüş bir kayıt
const SON = Date.parse('2026-12-29T22:00:00+03:00'); let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const RUNS = [], PERF = {}, ekle = (t, dist, v, hr, be) => { const id = 'r' + RUNS.length; RUNS.push({ id, t, dist, time: dist / v, v, name: 'Run', sport: 'Run', cad: 174, elev: 12, wx: { temperature: 12, wind_speed: 2, wind_direction: 'N' } }); PERF[id] = { hr, mx: hr + 9, be: be || { Fastest1k: 1000 / v, FastestMile: 1609 / v, ...(dist > 5000 ? { Fastest5k: 5000 / v } : {}) }, v: 3 }; return id; };
for (let d = 930; d >= 0; d -= 2 + Math.floor(rnd() * 3)) {
  if (d > 420 && d < 445) continue; const t = SON - d * DAY, k = rnd();
  if (d < 352 && !RUNS.some(r => r.dist > 21000)) ekle(t, 21300, 2.9, 172, { Fastest5k: 1650, Fastest10k: 3380, Fastest15k: 5230, Fastest20k: 7010, FastestHalfMarathon: 7400 });
  else k < 0.65 ? ekle(t, 7500, 2.55 + rnd() * 0.15, 158 + rnd() * 5) : k < 0.85 ? ekle(t, 7500, 3.2 + rnd() * 0.1, 181 + rnd() * 4) : ekle(t, 10700, 2.55, 164);
}
ekle(RUNS.at(-4).t + RUNS.at(-4).time * 1e3 + 9e5, 300, 5.4, 177, { });
const DAYS = []; for (let i = 0; i < 400; i++) DAYS.push({ d: new Date(SON - i * DAY).toLocaleDateString('sv-SE'), rhr: 52 + i % 3, sl: 6.4 + (i * 7 % 5) * 0.4, ss: 80, hrv: i < 6 ? 66 + i % 3 : 57 + i % 5 });
const kur = (now, S = {}, runs = RUNS) => { const son = runs.filter(r => r.t < now).sort((a, b) => b.t - a.t), st = { runs: son, perf: PERF, dec: {}, lt: {}, profile: { first_name: 'Deneme', location: { city: 'izmir' } } };
  S = { ekip: 1, by: 1990, wkN: 3, max: 200, ...S }; const A = C.analyze(st, S, now), well = { days: DAYS.filter(x => Date.parse(x.d) < now).reverse() }; A.fu = []; A.adv = []; A.ekg = []; A.rec = C.wellness(well, A, now);
  const defter = C.eir.defter(A).map(n => n.metin); return { A, S, st, well, defter, now, bl: REPORT.build({ A, S, st, well, prof: C.profile(A, {}), cl: C.classes(A, S), kg: null, kilo: null, defter, memo: '' }) }; };
const soz = (x, kim) => x.bl.filter(b => b.ko && b.ko.kim === kim || b.hoca && b.hoca.kim === kim).map(b => (b.ko || b.hoca).soz).join(' '), tablo = (x, bas) => x.bl.filter(b => b.tbl && b.tbl.head[0] === bas).map(b => b.tbl);

(async () => {
  // 1) rekor adları: Strava adı hesabın dilinde yollar, mesafesi aynıdır
  const M = { Fastest400: 400, FastestHalfMile: 805, Fastest1k: 1000, FastestMile: 1609, Fastest2Mile: 3219, Fastest5k: 5000, Fastest10k: 10000, Fastest15k: 15000, Fastest10Mile: 16090, Fastest20k: 20000, FastestHalfMarathon: 21097, Fastest30k: 30000, FastestMarathon: 42195 };
  const TR = ['400 metre', '1/2 mil', '1K', '1 mil', '2 mil', '5K', '10K', '15K', '10 mil', '20K', 'Yarı Maraton', '30K', 'Maraton'], EN = ['400m', '1/2 mile', '1K', '1 mile', '2 mile', '5K', '10K', '15K', '10 mile', '20K', 'Half-Marathon', '30K', 'Marathon'];
  for (const [dil, ad] of [['Türkçe', TR], ['İngilizce', EN], ['bilinmeyen', TR.map((_, i) => 'x' + i)]]) {
    global.fetch = async () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ has_heartrate: true, average_heartrate: 172, max_heartrate: 190, best_efforts: Object.values(M).map((distance, i) => ({ name: ad[i], distance, elapsed_time: 60 + i })) }) });
    const src = DATA.restSource({ token: async () => 'x' }), p = await src.perf('1'); chk('rekor adları, ' + dil + ' hesap', Object.keys(M).every((k, i) => p.be[k] === 60 + i), Object.keys(M).filter(k => !(k in p.be)).join());
    chk('yeni kaydın sürümü kaynağın sürümü', p.v === src.perfV);
  }
  for (const k in M) chk('rekorun mesafesi tanımlı: ' + k, RM.DIST[k] > 0);

  // 2) eski kayıtlar bir kez yeniden okunur: uzun koşular önce, 400 metresi olan okunmaz, okunamayan koşunun eldeki kaydı silinmez
  { const mk = (id, dist, p) => [{ id, t: 1, dist, time: 1800, v: 3 }, p], L = [mk('kisa', 5e3, { hr: 150, be: { Fastest5k: 1500 }, v: 2 }), mk('uzun', 21e3, { hr: 170, be: { Fastest5k: 1600 }, v: 2 }), mk('tam', 9e3, { hr: 160, be: { Fastest400: 90 }, v: 2 }), mk('yeni', 6e3), mk('hata', 7e3, { hr: 155, mx: 170, be: { Fastest5k: 1550 }, v: 2 })];
    const st = { runs: L.map(x => x[0]), perf: Object.fromEntries(L.filter(x => x[1]).map(x => [x[0].id, x[1]])) }, sira = [], src = { perfV: 3, perf: async id => { sira.push(id); if (id === 'hata') throw Object.assign(new Error('404'), { code: 'tool_error' }); return { hr: 1, mx: 2, be: { Fastest400: 80 }, v: 3 }; } };
    await DATA.syncPerf(src, st); chk('önce yeni koşu, sonra uzundan kısaya', sira.join() === 'yeni,uzun,hata,kisa', sira.join());
    chk('okunamayan koşunun nabzı ve rekoru durur', st.perf.hata.hr === 155 && st.perf.hata.be.Fastest5k === 1550 && st.perf.hata.err > 0, JSON.stringify(st.perf.hata));
    sira.length = 0; await DATA.syncPerf(src, st); chk('ikinci turda yeniden okunmaz', !sira.length, sira.join()); }

  // 3) rapor, ekran ve Eir gün, ay, yıl dönerken
  const eskiDefter = { v: 1, not: [{ konu: 'sakat', deger: 'gecti', d: C.lday(SON) - 400 }], olay: [] };
  for (const g of ['2026-12-31T23:30', '2027-01-01T00:48', '2027-01-01T09:00', '2027-01-04T08:00', '2027-02-10T10:00', '2027-11-20T10:00']) {
    const now = Date.parse(g + ':00+03:00'), x = kur(now, { eir: eskiDefter }), T = [...topla(x.bl), ...x.defter], A = x.A, hep = T.join('\n');
    chk(g + ' bozuk değer yok', !T.some(t => BOZUK.test(t)), T.find(t => BOZUK.test(t)));
    chk(g + ' Eir\'in saklı sözü "geçen yıl" demez', !x.defter.some(t => /sakat/i.test(t) && /geçen yıl|bu yıl/i.test(t)) && x.defter.some(t => /sakat/i.test(t)), x.defter[0]);
    // yılsız gün: son 300 günün içinde olmalı. Yıl yazılınca doğru yıl olmalı (o gün koşu var)
    for (const t of x.defter) for (const m of t.matchAll(/(\d{1,2}) (Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)(?: (\d{4}))?/g)) {
      const yil = m[3] ? +m[3] : null, ay = AY.indexOf(m[2]), aday = x.st.runs.filter(r => { const q = new Date(C.dayStart(r.t) + DAY / 2); return q.getDate() === +m[1] && q.getMonth() === ay && (yil == null ? now - r.t < 305 * DAY : q.getFullYear() === yil); });
      chk(g + ' defterdeki tarih o koşunun tarihi', aday.length, t); }
    // aynı ölçü her yerde aynı sayı
    const top = tablo(x, '').concat(x.bl.filter(b => b.tbl && b.tbl.rows.some(r => /^HRV/.test(r[0]))).map(b => b.tbl))[0], hv = top && top.rows.find(r => /^HRV/.test(r[0])), maat = x.bl.find(b => b.ko && b.ko.kim === 'gece');
    if (hv && A.rec && A.rec.hrv && maat && /ms/.test(maat.ko.say)) chk(g + ' HRV raporda ve antrenörde aynı', hv[1] === maat.ko.say, hv[1] + ' / ' + maat.ko.say);
    const kv = Object.fromEntries(x.bl.filter(b => b.kv).flatMap(b => b.kv.map(q => [q[0], q[1]]))); chk(g + ' eşik ve maksimum nabız hesaptaki sayı', kv['Eşik nabzı (LTHR)'].startsWith(String(Math.round(A.lthr))) && kv['Maksimum nabız'].startsWith(String(A.hrmax)), JSON.stringify(kv));
    // bölgeler maksimumun üstünde başlamaz
    const z = tablo(x, 'Bölge')[0]; chk(g + ' bölge maksimumun üstünde başlamaz', z.rows.every(r => +(r[1].match(/\d+/) || [0])[0] <= A.hrmax), JSON.stringify(z.rows.map(r => r[1])));
    // aynı antrenmanın parçası ayrı koşu türü sayılmaz
    const kt = x.bl.filter(b => b.tbl && b.tbl.head.includes('Tür') && b.tbl.head.includes('Süre')).flatMap(b => b.tbl.rows), kisa = kt.find(r => r[b0(kt)] === '0,3'); if (kisa) chk(g + ' 300 metrelik ek kayıt tempo koşusu değil', kisa.includes('Ek kayıt'), kisa.join(' '));
    // hükümler
    const enUzun = Math.max(...x.st.runs.filter(r => r.t > now - 365 * DAY).map(r => r.dist)); if (enUzun > 15e3) chk(g + ' 21 km koşana "alışık değil" denmez', !/henüz alışık değil/.test(soz(x, 'yuk')), soz(x, 'yuk'));
    chk(g + ' hedefini söyleyene "bir koşu daha" denmez', !/bir koşu daha/.test(soz(x, 'hoca')), soz(x, 'hoca'));
    chk(g + ' "dayanıklılığı geriledi" ile "dayanıklılığın iyi" birlikte olmaz', !(/dayanıklılığı[^.]*(gerile|zayıfla)/i.test(hep) && /dayanıklılığın (iyi|güçlü)/i.test(hep)));
    const bg = /ertesi sabah normal/.test(hep), ig = x.defter.find(t => /iki gün dinlen|araya iki/i.test(t)); chk(g + ' toparlanma süresi tek', !(bg && ig), ig);
    chk(g + ' Strava şart denmez', !/ücretli Strava|Strava aboneliği gerek/i.test(hep));
    if (g === '2026-12-31T23:30' || g === '2027-01-01T00:48') chk(g + ' gece yarısı günü değiştirmez', JSON.stringify(soz(x, 'gece')) === JSON.stringify(soz(kur(Date.parse('2026-12-31T23:30:00+03:00')), 'gece')));
  }
  function b0(rows) { return rows[0] ? rows[0].findIndex(v => /^\d+,\d$/.test(v)) : 0; }

  // 4) kısa geçmiş: olmayan yılı anlatmaz
  { const az = RUNS.filter(r => r.t > SON - 40 * DAY), x = kur(SON + 3 * DAY, {}, az), T = topla(x.bl).join('\n'); chk('altı haftalık koşucuya "bir yıldır" denmez', !/bir yıldır|son dört ayda/.test(T), (T.match(/.*(bir yıldır|son dört ayda).*/) || [])[0]); }

  // 4b) yavaşlama, aynı dönemin eforlarından: aylar önceki 2 mil, sonbahardaki 5K ve 10K'nın eğimini düzleştirmez
  { const E = (g, dist, vd) => { const v = dist / RM.danielsTime(vd, dist); return { r: { id: 'e' + g, t: SON - g * DAY, dist, time: dist / v, v, name: 'Run', sport: 'Run' }, p: { hr: 186, mx: 196, v: 3, be: { [{ 3219: 'Fastest2Mile', 5000: 'Fastest5k', 10000: 'Fastest10k' }[dist]]: dist / v } } }; }, L = [E(270, 3219, 40), E(80, 5000, 41.3), E(70, 10000, 39.6)], S = { max: 200, lthr: 187 };
    const egim = l => C.analyze({ runs: l.map(x => x.r).sort((a, b) => b.t - a.t), perf: Object.fromEntries(l.map(x => [x.r.id, x.p])), dec: {}, lt: {} }, S, SON + DAY).slope; chk('eski kısa efor eğimi değiştirmez', Math.abs(egim(L) - egim(L.slice(1))) < 0.4 && egim(L) < -1.3, egim(L) + ' ' + egim(L.slice(1))); }

  // 5) bölge satırları: sınırlar hrZones'un sınırları, yalnız maksimumu aşan kısım yazılmaz
  chk('bölge satırları var', !!RM.zoneRows); if (RM.zoneRows) for (const [lt, mx] of [[187, 200], [170, 195], [150, 155], [188, null]]) { const z = RM.zoneRows(lt, mx), h = RM.hrZones(lt); chk('bölge satırları ' + lt + '/' + mx, z.every((q, i) => q.lo === h[i].lo && (!i || !mx || q.lo <= mx)) && (!mx || z.at(-1).hi == null || z.at(-1).hi <= mx), JSON.stringify(z)); }

  // 6) saklanan ya da 28 günlük pencereden gelen söz takvim ayı ve yılı söylemez
  { const N = fs.readFileSync(SRC + '/ekip/not.js', 'utf8'), al = k => (N.match(new RegExp("'" + k.replace(/\./g, '\\.') + "': \\[[^\\n]*")) || [''])[0]; for (const k of ['km.cok', 'km.artis', 'km.azalma', 'km.biraz', 'ay.hiz.iyi', 'karakter.degisti', 'kacan.vakit.cok']) chk('28 günlük söz "bu ay" demez: ' + k, al(k) && !/\b(bu ay|geçen ay)\b/i.test(al(k).replace(/bir ay/g, '')), al(k).slice(0, 200)); }

  // 7) sayfa düzeni: başlık sayfanın sonunda tek kalmaz, sayfa neredeyse boş kalmaz (pdftotext varsa)
  { const x = kur(Date.parse('2027-01-01T00:48:00+03:00')), F = f => fs.readFileSync(SRC + '/pdf/' + f).toString('base64'), b = Buffer.from(REPORT.pdf(x.bl, jsPDF, { metin: F('metin.ttf'), baslik: F('baslik.ttf') })); let txt = null; try { txt = require('child_process').execFileSync('pdftotext', ['-layout', '-', '-'], { input: b }).toString(); } catch {}
    if (txt) { const H = new Set(x.bl.filter(q => q.h || q.page).map(q => q.h ? q.t : q.page)), S = txt.split('\f').slice(1, -1); S.forEach((s, i) => { const L = s.split('\n').map(q => q.trim()).filter(Boolean).slice(0, -1); chk('sayfa ' + (i + 2) + ' başlıkla bitmez', !H.has(L.at(-1)), L.at(-1)); chk('sayfa ' + (i + 2) + ' boş değil', L.length >= 6, L.join(' / ')); }); } }

  console.log(fails.length ? 'BAŞARISIZ:\n- ' + [...new Set(fails)].slice(0, 20).join('\n- ') : 'tutarli tamam');
  process.exit(fails.length ? 1 : 0);
})();

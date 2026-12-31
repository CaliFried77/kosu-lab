// Huawei Health dosyası: uydurma kayıtlarla okuma, aday seçimi, var olan güne dokunmama. Çalıştır: node test/huawei.js
process.env.TZ = 'Europe/Istanbul';
const H = require('../app/huawei.js'), fails = [], chk = (n, ok, i) => { if (!ok) fails.push(n + ' ' + JSON.stringify(i ?? '')); }, DAY = 864e5, B = Date.parse('2026-12-31T00:00:00+03:00'), ymd = t => new Date(t).toLocaleDateString('sv-SE');
const N = 900, rhr = k => 48 + k % 7, uyk = k => 6 + (k % 5) / 2, kg = k => 76 + k % 3, bil = [];
for (let k = 1; k < N; k++) { const g = B - k * DAY, uyan = g + 8 * 36e5 + (k % 60) * 6e4, bas = uyan - (uyk(k) + 0.5) * 36e5, P = (key, a, b, value) => ({ key, startTime: a, endTime: b, value });
  bil.push({ type: 7, timeZone: '+0300', samplePoints: [P('DATA_POINT_REST_HEARTRATE', g + 9 * 36e5, g + 9 * 36e5, String(rhr(k) + 9)), P('DATA_POINT_REST_HEARTRATE', g + 23 * 36e5, g + 23 * 36e5, String(rhr(k))), P('DATA_POINT_NEW_REST_HEARTRATE', g + 23 * 36e5, g + 23 * 36e5, String(rhr(k) + 12)), P('DATA_POINT_DYNAMIC_HEARTRATE', g, g, '150')] });
  const orta = bas + 2 * 36e5, uy = [P('PROFESSIONAL_SLEEP_SHALLOW', bas, orta, '1'), P('PROFESSIONAL_SLEEP_WAKE', orta, orta + 18e5, '1'), P('PROFESSIONAL_SLEEP_DEEP', orta + 18e5, uyan, '1')]; bil.push({ type: 9, timeZone: '+0300', samplePoints: uy }, { type: 9, timeZone: '+0300', mergedFlag: 1, samplePoints: uy }, { type: 9, timeZone: '+0300', samplePoints: [P('PROFESSIONAL_SLEEP_NOON', g + 14 * 36e5, g + 15 * 36e5, '1')] });
  bil.push({ type: 700013, timeZone: '+0300', not: 'tırnak \\" ve { süslü ]', summaryData: JSON.stringify({ fallAsleepTime: bas / 1000, wakeupTime: uyan / 1000, sleepScore: 70 + k % 20, avgHrv: 40 + k % 9 }) });
  if (k % 4 === 0) for (const u of [0, 1]) bil.push({ type: 10006, subUser: u, timeZone: '+0300', samplePoints: [P('WEIGHT_BODYFAT_BROAD', g + 9 * 36e5, g + 9 * 36e5, JSON.stringify({ bodyWeight: kg(k) - u * 20 }))] }); }
const metin = JSON.stringify(bil), parca = function* (s, n) { for (let i = 0; i < s.length; i += n) yield s.slice(i, i + n); };
const eldeki = Array.from({ length: 365 }, (_, i) => i + 1).map(k => ({ d: ymd(B - k * DAY), rhr: rhr(k), sl: uyk(k), ss: 70 + k % 20, ...(k % 40 === 0 ? { kg: kg(k) } : {}), ...(k < 9 ? { hrv: 40 + k % 9, hm: 1 } : {}) }));
(async () => {
  const T = await H.oku(H.yeni(), parca(metin, 997)), once = JSON.stringify(eldeki), bugun = ymd(B), R = H.birlestir(eldeki, T, bugun), m = new Map(R.days.map(x => [x.d, x]));
  chk('bütün günler geldi', R.days.length === N - 1 && R.ilk === ymd(B - (N - 1) * DAY), [R.days.length, R.ilk]);
  let bozuk = 0; for (let k = 366; k < N; k++) { const x = m.get(ymd(B - k * DAY)); if (!x || x.rhr !== rhr(k) || Math.abs(x.sl - uyk(k)) > 0.02 || x.ss !== 70 + k % 20 || x.hrv !== 40 + k % 9 || (k % 4 === 0 ? x.kg !== kg(k) : x.kg != null)) bozuk++; } chk('değerler doğru: günün son nabzı, uyanıklık ve şekerleme hariç uyku, doğru kişinin kilosu', !bozuk, [bozuk, m.get(ymd(B - 400 * DAY))]);
  chk('eldeki değerler değişmedi', JSON.stringify(eldeki) === once && eldeki.every(x => Object.keys(x).every(k => m.get(x.d)[k] === x[k])));
  const R2 = H.birlestir(R.days, T, bugun); chk('ikinci kez alınca bir şey eklenmez', R2.gun === 0, R2.n);
  const ters = H.birlestir(eldeki.map(x => ({ ...x, rhr: x.rhr + 30 })), T, bugun); chk('uyuşmayan nabız alınmaz', ters.yok.includes('rhr') && !ters.n.rhr && ters.n.sl > 0, [ters.yok, ters.n]);
  const bos = H.birlestir([], T, bugun); chk('eldeki gün yokken: uyku evreden, iki kişilik tartı ve HRV alınmaz', bos.yok.join() === 'hrv,kg' && Math.abs(bos.days.at(-1).sl - uyk(1)) < 0.02, [bos.yok, bos.days.at(-1)]);
  let hata = ''; try { await H.oku(H.yeni(), parca(metin.slice(0, -40), 1000)); } catch (e) { hata = e.message; } chk('yarım dosya söylenir', /yarım/.test(hata), hata);
  chk('ilgisiz dosya boş geçer', (await H.oku(H.yeni(), ['[{"type":1,"samplePoints":[]}]'])).kayit === 0);
  const t0 = Date.now(), T3 = await H.oku(H.yeni(), (function* () { const s = '[' + JSON.stringify({ type: 7, samplePoints: Array.from({ length: 200 }, (_, i) => ({ key: 'DATA_POINT_DYNAMIC_HEARTRATE', startTime: i, value: '90' })) }) + ','; for (let i = 0; i < 6000; i++) yield s.slice(i ? 1 : 0); })()); console.log('~80 MB', Date.now() - t0, 'ms'); chk('ağır dosya', T3.kayit === 0);
  if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); } console.log('huawei tamam');
})();

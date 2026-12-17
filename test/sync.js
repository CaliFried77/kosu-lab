// Senkron testi (sahte kaynakla): bağlantı hatası koşuyu kalıcı nabızsız bırakmamalı (1.6).
// Çalıştır: node test/sync.js   (kaynak: KOSU_SRC ya da ../app)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.localStorage = { getItem: () => null, setItem() {} };
const { DATA } = require(SRC + '/data.js'), DAY = 864e5, fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info ? ' (' + info + ')' : '')); };
const mk = n => ({ runs: Array.from({ length: n }, (_, i) => ({ id: 'r' + i, time: 1800 })), perf: {} });
(async () => {
  // bağlantı yok (fetch TypeError, kodsuz): hiçbir koşu işaretlenmez, senkron durur
  { const st = mk(6), res = await DATA.syncPerf({ perf: async () => { throw new TypeError('Failed to fetch'); } }, st);
    chk('1.6 kodsuz hata senkronu durdurur', res.stop === 'offline', res.stop); chk('1.6 kodsuz hatada koşu işaretlenmez', !Object.keys(st.perf).length, JSON.stringify(st.perf)); }
  // koşuya özgü hata (ör. 404): tarih yazılır, 3 gün içinde denenmez, sonra yeniden denenir
  { const st = mk(1); await DATA.syncPerf({ perf: async () => { throw Object.assign(new Error('HTTP 404'), { code: 'tool_error' }); } }, st);
    const e = st.perf.r0 && st.perf.r0.err; chk('1.6 koşu hatasında tarih', e > Date.now() - 6e4, e);
    let n = 0; const ok = { perf: async () => (n++, { hr: 150, mx: 170, be: {} }) };
    await DATA.syncPerf(ok, st); chk('1.6 yeni hata 3 gün içinde denenmez', n === 0, n);
    st.perf.r0.err = Date.now() - 4 * DAY; await DATA.syncPerf(ok, st); chk('1.6 3 gün sonra yeniden denenir', n === 1 && st.perf.r0.hr === 150, n);
    const st2 = mk(1); st2.perf.r0 = { hr: null, err: 1 }; await DATA.syncPerf(ok, st2); chk('1.6 eski err: 1 kaydı yeniden denenir', st2.perf.r0.hr === 150); }
  // 4.1 senkron ekler, silmez: kaynak artık vermese de telefondaki koşu kalır (tam ve kısmi senkronda)
  { const st = { runs: [{ id: 'eski', t: 1, dist: 5000, time: 1800 }], perf: {}, lastFull: 0 }, src = { runs: async () => ({ items: [{ id: 'yeni', t: 2, dist: 6000, time: 2000 }], total: 1, next: null }) };
    await DATA.syncRuns(src, st, null, true); chk('4.1 tam senkron eski koşuyu silmez', st.runs.map(r => r.id).join() === 'yeni,eski', st.runs.map(r => r.id).join());
    await DATA.syncRuns(src, st, null, false); chk('4.1 kısmi senkron da silmez, çift yazmaz', st.runs.length === 2, st.runs.length); }
  // 8.1 kaynak değişimi: Intervals → Strava → ikisi → Intervals geçişlerinde koşu sayısı ve toplam km sabit (denetim: 12,5 km → 24,99 km)
  { const T = Date.UTC(2026, 11, 10, 19), mkR = (id, src, dt, d) => ({ id, src, t: T + dt, dist: d, time: d / 2.8 });
    const icu = { runs: async () => ({ items: [mkR('i1', 'icu', 60e3, 5010), mkR('i2', 'icu', 864e5 + 30e3, 7480)], total: 2, next: null }) };
    const strava = { runs: async () => ({ items: [mkR('1', undefined, 0, 5000), mkR('2', undefined, 864e5, 7490)], total: 2, next: null }) };
    const st = { runs: [], perf: {}, lastFull: 0 }, km = () => Math.round(st.runs.reduce((a, r) => a + r.dist, 0)) / 1000, seen = [];
    for (const mode of ['icu', '', 'both', 'icu', '']) { const src = DATA.routed(strava, icu, mode); await DATA.syncRuns(src, st, null, false); if (src.more) await src.more(st); await DATA.syncRuns(src, st, null, false); seen.push(mode + ':' + st.runs.length + '/' + km()); }
    chk('8.1 kaynak geçişlerinde sayı ve km sabit', seen.every(x => /:2\/12\.\d+$/.test(x)), seen.join(' '));
    chk('8.1 Intervals kimliği Strava kaydının alt alanında', st.runs.find(r => r.id === '1').alt === 'i1', JSON.stringify(st.runs)); }
  // 9.2 son 30 etkinlikte koşu yoksa kısmi senkron tam senkrona dönmez (önce her seferinde dönüyordu)
  { const st = { runs: [{ id: 'eski', t: 1, dist: 5000, time: 1800 }], perf: {}, lastFull: Date.now() }, calls = [];
    const src = { runs: async (off, n) => (calls.push(n), { items: [], total: 1, next: off ? null : 30 }) };
    await DATA.syncRuns(src, st, null, false); chk('9.2 koşusuz 30 etkinlikte tam senkron yok', calls.join() === '30' && st.runs.length === 1, calls.join()); }
  // 9.3 bir Strava koşusuna iki Intervals kaydı eşleşirse en yakını alt olur, sıradan bağımsız; sayı değişmez
  { const T = Date.UTC(2026, 11, 10, 19), s = { id: '1', t: T, dist: 5000 }, near = { id: 'i9', src: 'icu', t: T + 10e3, dist: 5005 }, far = { id: 'i8', src: 'icu', t: T + 200e3, dist: 5100 };
    const M1 = DATA.matchRuns([{ ...s }, far, near]), M2 = DATA.matchRuns([{ ...s }, near, far]);
    chk('9.3 iki eşleşmede en yakın Intervals kaydı', M1.length === 1 && M1[0].alt === 'i9' && M2.length === 1 && M2[0].alt === 'i9', JSON.stringify([M1, M2])); }
  // 4.2 yedek: anahtarlar yedeğe girmez; içe aktarma ekler, var olanı değiştirmez; yabancı dosya reddedilir
  { const mem = { 'kl.set': '{"wkN":3}', 'kl.strava': '{"refresh":"gizli"}', 'kl.icu': '{"key":"gizli"}', 'kl.theme': '"dark"' };
    global.localStorage = { get length() { return Object.keys(mem).length; }, key: i => Object.keys(mem)[i], getItem: k => k in mem ? mem[k] : null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
    const st = { runs: [{ id: 'a', t: 3, dist: 5000 }, { id: 'b', t: 2, dist: 6000 }], perf: { a: { hr: 150 } }, lt: {}, dec: {} }, ps = { at: 1, p: { a: 'xy' } }, well = { days: [{ d: '2026-12-01', rhr: 50 }] };
    const B = JSON.parse(JSON.stringify(DATA.backup(st, ps, well)));
    chk('4.2 yedekte Strava/Intervals anahtarı yok', !JSON.stringify(B).includes('gizli') && B.ls['kl.set'], JSON.stringify(B.ls));
    const st2 = { runs: [{ id: 'b', t: 2, dist: 9999 }, { id: 'c', t: 1, dist: 7000 }], perf: { b: { hr: 160 } }, lt: {}, dec: {} }, ps2 = { at: 0, p: {} };
    delete mem['kl.set']; mem['kl.theme'] = '"light"';
    const R = DATA.restore(st2, ps2, { days: [{ d: '2026-12-02', rhr: 52 }] }, B);
    chk('4.2 içe aktarma ekler: a eklendi, b ve c kaldı', st2.runs.map(r => r.id).join() === 'a,b,c' && st2.runs[1].dist === 9999, JSON.stringify(st2.runs));
    chk('4.2 nabız ve rota eklendi, var olan korundu', st2.perf.a.hr === 150 && st2.perf.b.hr === 160 && ps2.p.a === 'xy');
    chk('4.2 sağlık günleri birleşti', R.well.days.map(x => x.d).join() === '2026-12-01,2026-12-02' && R.n.well === 1, JSON.stringify(R.well));
    chk('4.2 ayar yalnız boşsa yazılır', mem['kl.set'] === '{"wkN":3}' && mem['kl.theme'] === '"light"' && R.n.ls === 1, JSON.stringify(mem));
    // 9.4 eski depolama anahtarı (elle düzenlenmiş/çok eski yedek) yazılmaz
    { const R2 = DATA.restore({ runs: [], perf: {} }, { p: {} }, null, { kau: 1, st: { runs: [] }, ls: { 'kl.v2': '{"runs":[]}', 'kl.polys': '{}', 'kl.icu.w': '{}', 'kl.yeni': '"x"' } });
      chk('9.4 eski anahtarlar geri yüklenmez', !('kl.v2' in mem) && !('kl.polys' in mem) && !('kl.icu.w' in mem) && mem['kl.yeni'] === '"x"' && R2.n.ls === 1, JSON.stringify(mem)); }
    let bad = null; try { DATA.restore(st2, ps2, null, { foo: 1 }); } catch (e) { bad = e.message; } chk('4.2 yabancı dosya reddedilir', /yedeği değil/.test(bad || ''), bad); }
  // 4.5 Strava adresi tek sabitte, jeton istek başlığında
  { const seen = []; global.fetch = async (u, o) => { seen.push([u, o && o.headers && o.headers.Authorization]); return { ok: true, json: async () => [] }; };
    await DATA.restSource({ token: async () => 'T' }).runs(0, 30);
    chk('4.5 Strava isteği STRAVA.api ile, jeton başlıkta', seen.length === 1 && seen[0][0].startsWith(DATA.STRAVA.api + '/') && seen[0][1] === 'Bearer T' && !/access_token=/.test(seen[0][0]), JSON.stringify(seen));
    const fs = require('fs'), src = ['app.js', 'data.js'].map(f => fs.readFileSync(SRC + '/' + f, 'utf8')).join('\n');
    chk('4.5 kodda başka Strava API/OAuth adresi yok', (src.match(/https:\/\/www\.strava\.com\/(api|oauth)/g) || []).length === 2); }
  // 4.3/4.4 Intervals.icu kaynağı (sahte yanıtlar Intervals API biçiminde) ve iki kaynaktan gelen aynı koşunun eşleşmesi
  { global.btoa = x => Buffer.from(x).toString('base64'); const urls = [];
    const L = [{ id: 'i1', type: 'Run', source: 'HUAWEI', start_date_local: '2026-12-09T23:24:10', distance: 7480, moving_time: 2740, average_speed: 2.73, average_heartrate: 169, max_heartrate: 186, name: 'Koşu' },
      { id: 'i2', source: 'STRAVA', _note: 'STRAVA activities are not available via the API' }, { id: 'i3', type: 'Ride', source: 'HUAWEI', start_date_local: '2026-12-08T10:00:00', distance: 20000, moving_time: 3600 },
      { id: 'i4', type: 'Run', source: 'HUAWEI', start_date_local: '2026-12-01T21:00:00', distance: 5000, moving_time: 1800 }];
    global.fetch = async (u, o) => { urls.push([u, o.headers.Authorization]); return { ok: true, json: async () => u.includes('/streams') ? [{ type: 'time', data: [0, 1] }, { type: 'heartrate', data: [100, 101] }, { type: 'latlng', data: [40.6, 40.7], data2: [29.2, 29.3] }, { type: 'watts', data: [1, 2] }] : L }; };
    const I = DATA.intervalsSource({ key: 'K', id: '' }), p = await I.runs(0, 100, true);
    chk('4.4 Intervals: yalnız okunabilen koşular, yeniden eskiye', p.items.map(r => r.id).join() === 'i1,i4' && p.items[0].src === 'icu' && p.items[0].dist === 7480, JSON.stringify(p.items.map(r => r.id)));
    chk('4.4 Intervals: kimlik Basic API_KEY, sporcu 0', urls[0][1] === 'Basic ' + btoa('API_KEY:K') && urls[0][0].includes('/athlete/0/activities?oldest='), urls[0].join(' '));
    const pf = await I.perf('i1'); chk('4.4 Intervals: nabız listeden', pf.hr === 169 && pf.mx === 186, JSON.stringify(pf));
    const sm = await I.streams('i1'); chk('4.4 Intervals akışı uygulama adlarıyla', sm.heart_rate.join() === '100,101' && sm.location[1].join() === '40.7,29.3' && !sm.watts && urls.at(-1)[0].includes('/activity/i1/streams.json?types='), JSON.stringify(sm));
    const au = await I.audit(); chk('4.4 kaynak denetimi: Strava kaydı okunamaz diye sayılır', au.by.STRAVA.n === 1 && au.by.STRAVA.ok === 0 && au.by.HUAWEI.ok === 2 && au.last.id === 'i1', JSON.stringify(au));
    const S = [{ id: '111', t: new Date('2026-12-09T23:23:00').getTime(), dist: 7510 }, { id: '222', t: new Date('2026-11-01T21:00:00').getTime(), dist: 6000 }];
    const M = DATA.matchRuns([...S, ...p.items]);
    chk('4.3 aynı koşu tek kayıt (Strava kalır, alt = Intervals)', M.length === 3 && M[0].id === '111' && M[0].alt === 'i1' && M.some(r => r.id === 'i4'), JSON.stringify(M.map(r => r.id + (r.alt ? '/' + r.alt : ''))));
    // 4.4 kaynak yönlendirme: 'i' kimlikli koşu Intervals'tan, diğeri Strava'dan; 'both' kipi Intervals koşularını ekleyip eşler
    const STR = { name: 'Strava', runs: async () => ({ items: S, next: null, total: 2 }), perf: async id => ({ hr: 150, from: 'strava' }), streams: async () => ({ from: 'strava' }), hrStream: async () => ({}), polys: async () => ({ items: [['111', 'xy']], next: null }), profile: async () => ({ p: 1 }), allBest: async () => [1], wxForecast: 'wx' };
    const both = DATA.routed(STR, I, 'both'), only = DATA.routed(STR, I, 'icu');
    chk('4.4 kip yoksa yalnız Strava', DATA.routed(STR, I, '') === STR && DATA.routed(STR, null, 'both') === STR);
    chk('4.4 nabız kaynağı kimlikten', (await both.perf('111')).from === 'strava' && (await both.perf('i1')).hr === 169 && (await DATA.routed({ ...STR, perfV: 2 }, I, 'both').perf('i1')).v === 2 && both.wxForecast === 'wx');
    const stB = { runs: S.map(r => ({ ...r })) }; await both.more(stB);
    chk('4.4 both: Intervals koşuları eklendi ve eşlendi', stB.runs.map(r => r.id).join() === '111,i4,222' && stB.runs[0].alt === 'i1', JSON.stringify(stB.runs.map(r => r.id)));
    chk('4.4 yalnız Intervals: koşular Intervals, rota ve profil yok', (await only.runs(0, 10)).items[0].id === 'i1' && !(await only.polys(0)).items.length && (await only.profile()) === null);
    const far = DATA.matchRuns([{ id: 's', t: 0, dist: 5000 }, { id: 'i', src: 'icu', t: 6 * 60e3, dist: 5000 }]); chk('4.3 6 dk fark eşleşmez', far.length === 2); }
  if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('sync tamam');
})();

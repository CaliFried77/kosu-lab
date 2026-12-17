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
    let bad = null; try { DATA.restore(st2, ps2, null, { foo: 1 }); } catch (e) { bad = e.message; } chk('4.2 yabancı dosya reddedilir', /yedeği değil/.test(bad || ''), bad); }
  // 4.5 Strava adresi tek sabitte, jeton istek başlığında
  { const seen = []; global.fetch = async (u, o) => { seen.push([u, o && o.headers && o.headers.Authorization]); return { ok: true, json: async () => [] }; };
    await DATA.restSource({ token: async () => 'T' }).runs(0, 30);
    chk('4.5 Strava isteği STRAVA.api ile, jeton başlıkta', seen.length === 1 && seen[0][0].startsWith(DATA.STRAVA.api + '/') && seen[0][1] === 'Bearer T' && !/access_token=/.test(seen[0][0]), JSON.stringify(seen));
    const fs = require('fs'), src = ['app.js', 'data.js'].map(f => fs.readFileSync(SRC + '/' + f, 'utf8')).join('\n');
    chk('4.5 kodda başka Strava API/OAuth adresi yok', (src.match(/https:\/\/www\.strava\.com\/(api|oauth)/g) || []).length === 2); }
  if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('sync tamam');
})();

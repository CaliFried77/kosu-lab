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
  if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('sync tamam');
})();

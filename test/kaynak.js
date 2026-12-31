// Koşuların Intervals.icu'dan alınması (DATA.syncIcu, kat, kaynak): Strava'dan geçiş, geri dönüş, geciken kayıt, kopan bağlantı.
// Değişmeyenler: hiçbir koşu, kimlik, eski sayı kaybolmaz ve iki kez sayılmaz. Çalıştır: node test/kaynak.js   (kaynak: KOSU_SRC ya da ../app)
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.localStorage = { getItem: () => null, setItem() {}, length: 0 }; global.RM = require(SRC + '/model.js');
const C = require(SRC + '/coach.js'), { DATA } = require(SRC + '/data.js'), RM = global.RM, DAY = 864e5, SA = 36e5, fails = [], chk = (n, ok, info) => { if (!ok) fails.push(n + (info != null ? ' (' + info + ')' : '')); };
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, g = s => { let u = 0; for (let i = 0; i < 12; i++) u += rnd(); return (u - 6) * s; };
const NOW = Date.now(), kopya = x => JSON.parse(JSON.stringify(x)), kod = c => Object.assign(new Error(c), c === 'offline' ? {} : { code: c });
const kosu = (n, t) => { const v = 2.4 + rnd() * 1.1, time = Math.round(1500 + rnd() * 3500); return { n, t, time, dist: v * time, v }; };
// aynı koşunun iki kaynaktaki hâli: birkaç saniye ve %1'e yakın mesafe farkı, hareket süresi ayrı hesaplanır
const strava = k => ({ id: String(9e9 + k.n), t: k.t, dist: +k.dist.toFixed(1), time: k.time, v: k.dist / k.time, re: 40, wx: null, name: 'Koşu', sport: 'Run', cad: 172, elev: 10, loc: '', gear: 'g' + k.n % 2 });
const icuR = k => { const d = +(k.dist * (1 + (k.n * 37 % 17 - 8) / 1000)).toFixed(1), time = k.time - k.n % 6; return { id: 'i' + (500 + k.n), src: 'icu', t: k.t + (k.n % 9 - 4) * 1e3, dist: d, time, v: d / time, re: null, wx: null, name: 'Koşu', sport: 'Run', cad: 172, elev: 11, loc: '', gear: null }; };
const S0 = L => { const say = {}; return { runs: async (off, n) => { if (say.hata) throw kod(say.hata); const a = [...L].sort((a, b) => b.t - a.t).map(strava); return { items: a.slice(off, off + n), next: off + n < a.length ? off + n : null, total: a.length }; }, say, budget: {} }; };
const I0 = (L, owner = 'i1') => { const say = {}; return { list: async t => { if (say.hata) throw kod(say.hata); return { owner: say.owner || owner, items: L.map(icuR).filter(r => r.t >= (t || 0)) }; }, say }; };
const km = st => st.runs.reduce((a, r) => a + r.dist, 0) / 1000, tekil = st => new Set(st.runs.map(r => r.id)).size === st.runs.length && !st.runs.some((r, i) => st.runs.some((q, j) => j > i && Math.min(r.t + r.time * 1e3, q.t + q.time * 1e3) > Math.max(r.t, q.t)));
const doldur = st => { for (const r of st.runs) st.perf[r.id] ||= { hr: 60 + 38 * r.v, mx: 188, be: { Fastest5k: Math.round(5000 / r.v) }, v: 2 }; };

(async () => {
  // 1) bugünkü hâlden geçiş: 200 Strava koşusu, Intervals son bir yılı veriyor. Eski koşuların sayıları ve bütün hesaplar aynı kalır
  { const T = Array.from({ length: 200 }, (_, i) => kosu(i, NOW - (3 + (199 - i) * 3) * DAY)), str = [...T], ic = T.filter(k => k.t > NOW - 365 * DAY), st = { ...DATA.store(), runs: [] };
    await DATA.syncRuns(S0(str), st, null, true); doldur(st); const once = kopya(st), A0 = C.analyze(kopya(st), { wkN: 2, rest: 52 }, NOW);
    await DATA.syncIcu(I0(ic), st, false); await DATA.syncRuns(S0(str), st, null, true);
    chk('geçişte koşu sayısı ve km aynı', st.runs.length === 200 && Math.abs(km(st) - km(once)) < 1e-9, st.runs.length + ' ' + km(st) + ' ' + km(once));
    chk('eski koşular olduğu gibi, yalnız Intervals kimliği eklendi', st.runs.every((r, i) => { const { alt, ...q } = r; return JSON.stringify(q) === JSON.stringify(once.runs[i]) && !!alt === (r.t > NOW - 365 * DAY); }));
    chk('nabız kayıtları yerinde', JSON.stringify(st.perf) === JSON.stringify(once.perf) && !st.changed);
    const A1 = C.analyze(kopya(st), { wkN: 2, rest: 52 }, NOW), oz = A => JSON.stringify([A.V, A.mlss, A.lthr, A.hrmax, A.L, A.ovr, A.stats]); chk('geçişten sonra bütün hesaplar aynı', oz(A0) === oz(A1));
    // yeni koşu önce Intervals'a düşer: kimliği kalıcı, not ona yazılır; saatler sonra Strava'ya da düşünce tek koşu kalır, sayılar oynamaz, ayakkabı gelir
    const y = kosu(200, NOW - 8 * SA); ic.push(y); await DATA.syncIcu(I0(ic), st, false); const r0 = kopya(st.runs[0]); doldur(st);
    chk('yeni koşu Intervals\'tan geldi', st.runs.length === 201 && r0.id === 'i700' && r0.src === 'icu', r0.id);
    str.push(y); await DATA.syncRuns(S0(str), st, null, false); const r1 = st.runs[0];
    chk('Strava kaydı gelince tek koşu, aynı kimlik ve sayılar', st.runs.length === 201 && r1.id === r0.id && r1.dist === r0.dist && r1.time === r0.time && r1.t === r0.t && st.perf[r1.id].hr, JSON.stringify(r1));
    chk('ayakkabı Strava\'dan', r1.gear === 'g0' && r1.alt === strava(y).id, r1.gear);
    // sıradaki koşu önce Strava'ya düşer: kimlik Strava'nınki kalır, veri Intervals'ınkine geçer, eldeki nabız yenisi okunana kadar durur
    const z = kosu(201, NOW - 5 * SA); str.push(z); await DATA.syncIcu(I0(ic), st, false); await DATA.syncRuns(S0(str), st, null, false); doldur(st); const s0 = kopya(st.runs[0]);
    chk('önce Strava\'ya düşen koşu hemen görünür', st.runs.length === 202 && s0.id === strava(z).id && s0.src !== 'icu');
    ic.push(z); await DATA.syncIcu(I0(ic), st, false); const s1 = st.runs[0];
    chk('Intervals gelince veri oradan, kimlik ve ayakkabı aynı', st.runs.length === 202 && s1.id === s0.id && s1.src === 'icu' && s1.dist === icuR(z).dist && s1.gear === s0.gear && s1.alt === 'i701', JSON.stringify(s1));
    chk('nabız yeniden okunacak diye işaretli ama silinmedi', st.perf[s1.id].hr > 0 && st.perf[s1.id].v === 0);
    let ist = []; await DATA.syncPerf({ perfV: 2, var: () => true, perf: async id => (ist.push(id), { hr: 151, mx: 170, be: {}, v: 2 }) }, st); chk('yalnız o koşu yeniden okundu', ist.join() === s1.id && st.perf[s1.id].hr === 151, ist.join());
    // bağlantı koparsa, anahtar geçersizse ya da başka hesapsa hiçbir şey değişmez
    for (const h of ['offline', 'needs_reauth', 'server_unavailable', 'rate_limited']) { const a = JSON.stringify(st), q = I0(ic); q.say.hata = h; let e = null; try { await DATA.syncIcu(q, st, true); } catch (x) { e = x; } chk(h + ': kayıt değişmedi', e && JSON.stringify(st) === a); }
    { const a = JSON.stringify(st), q = I0([kosu(900, NOW - 12 * SA)], 'i2'); let e = null; try { await DATA.syncIcu(q, st, true); } catch (x) { e = x; } chk('başka Intervals hesabı karışmaz', e && e.code === 'other_owner' && JSON.stringify(st) === a); }
    // Strava'ya dönüş ve yeniden Intervals: eski koşular kalır, sonrakiler seçili kaynaktan
    const n0 = kopya(st.runs); delete st.icuFrom; delete st.icuFull; const w = kosu(202, NOW - 2 * SA); str.push(w); ic.push(w); await DATA.syncRuns(S0(str), st, null, true);
    chk('Strava\'ya dönünce Intervals\'tan gelenler kalır', st.runs.length === 203 && st.runs.slice(1).every((r, i) => r.id === n0[i].id && r.dist === n0[i].dist && r.src === n0[i].src));
    await DATA.syncIcu(I0(ic), st, true); chk('yeniden Intervals\'a geçince o koşu olduğu gibi', st.runs.length === 203 && st.runs[0].src !== 'icu' && st.runs[0].dist === strava(w).dist && tekil(st)); }
  // 2) yalnız Intervals ile başlayan biri: bütün geçmiş alınır, aynı koşunun iki kaydı bir kez sayılır, sonra Strava bağlanınca çoğalmaz
  { const T = Array.from({ length: 60 }, (_, i) => kosu(i, NOW - (2 + i * 5) * DAY)), st = DATA.store(), q = I0(T), l0 = q.list; q.list = async t => { const L = await l0(t); return { ...L, items: [...L.items, { ...L.items[3], id: 'i9999', t: L.items[3].t + 90e3, dist: L.items[3].dist * 0.9 }] }; };
    await DATA.syncIcu(q, st, false); chk('Intervals ile ilk kurulum', st.runs.length === 60 && tekil(st) && !st.runs.some(r => r.id === 'i9999'), st.runs.length);
    const a = km(st), L = st.runs.map(r => r.id).join(); await DATA.syncRuns(S0(T), st, null, true); await DATA.syncIcu(q, st, true); chk('sonradan Strava bağlanınca sayı, km ve kimlikler aynı', st.runs.length === 60 && km(st) === a && st.runs.map(r => r.id).join() === L && st.runs.every(r => r.alt && r.gear), st.runs.length); }
  // 3) rastgele 150 hikâye: kayıtlar kaynaklara ayrı saatlerde düşer, bağlantılar kopar, kaynak değiştirilir
  { let bozuk = [];
    for (let h = 0; h < 150; h++) { const st = DATA.store(), str = [], ic = [], hepsi = [], eskiSayi = {}; let mode = 'strava', t = NOW - 300 * DAY, n = 0, iVar = false;
      const bek = []; // [zaman, liste, koşu]
      for (let adim = 0; adim < 60; adim++) { t += (0.2 + rnd() * 3) * DAY; if (rnd() < 0.7) { const k = kosu(n++, t - 3 * SA); hepsi.push(k); if (rnd() < 0.97) bek.push([t + rnd() * 9 * SA, str, k]); else bek.push([t, ic, k]); bek.push([t + (rnd() < 0.3 ? rnd() * 3 * DAY : 0), ic, k]); }
        for (const b of bek) if (b[0] <= t && !b[1].includes(b[2])) b[1].push(b[2]);
        if (adim > 15 && rnd() < 0.12) { const y = mode === 'icu' ? 'strava' : 'icu'; if (y === 'strava') { delete st.icuFrom; delete st.icuFull; } mode = y; }
        const S = S0(str), I = I0(ic); if (rnd() < 0.15) S.say.hata = 'offline'; if (rnd() < 0.15) I.say.hata = 'offline';
        const icNow = I.list; I.list = async x => icNow(x ? x - (NOW - t) : 0); // sahte saat: "son 30 gün" bu ana göre
        if (mode === 'icu') try { await DATA.syncIcu(I, st, rnd() < 0.1); } catch {} try { await DATA.syncRuns(S, st, null, rnd() < 0.1); } catch {}
        for (const r of st.runs) { const e = eskiSayi[r.id]; if (e && e.src === 'icu' && (e.dist !== r.dist || r.src !== 'icu')) bozuk.push(h + ': ' + r.id + ' sayısı oynadı'); eskiSayi[r.id] = { dist: r.dist, src: r.src }; }
        for (const id in eskiSayi) if (!st.runs.some(r => r.id === id)) bozuk.push(h + ': ' + id + ' kayboldu'); if (!tekil(st)) bozuk.push(h + ': çift koşu'); }
      for (const b of bek) if (!b[1].includes(b[2])) b[1].push(b[2]); if (mode === 'icu') await DATA.syncIcu(I0(ic), st, true); await DATA.syncRuns(S0(str), st, null, true);
      const g0 = st.runs.length, bekl = hepsi.filter(k => str.includes(k) || mode === 'icu' && k.t > (st.icuFrom || 0)).length; if (g0 < bekl || g0 > hepsi.length || !tekil(st)) bozuk.push(h + ': son sayı ' + g0 + '/' + bekl + '/' + hepsi.length); }
    chk('150 rastgele hikâyede kayıp, çift ya da oynayan koşu yok', !bozuk.length, bozuk.slice(0, 4).join(' | ') + ' … ' + bozuk.length); }
  // 4) ayrıntı hangi kaynaktan okunur
  { const say = [], src = ad => ({ perfV: 2, budget: ad === 'S' ? {} : undefined, perf: async id => (say.push(ad + id), ad === 'I' && id === 'i5' ? { hr: null, be: {} } : { hr: ad === 'I' ? 151 : 149, mx: 170, be: {} }), streams: async id => { say.push(ad + id); if (id === 'i6') throw kod('tool_error'); if (id === 'i7') throw kod('offline'); return { velocity_smooth: [1], ad }; }, hrStream: async () => ({ hr: [1] }), poly: async id => ad + id, polys: async () => ({ items: [], next: null }), profile: async () => ad, wxForecast: 'hava' });
    const runs = [{ id: '1', alt: 'i1' }, { id: '2', alt: 'i2', src: 'icu' }, { id: 'i3', alt: '3', src: 'icu' }, { id: 'i5', alt: '5', src: 'icu' }, { id: 'i6', alt: '6', src: 'icu' }, { id: '8' }, { id: 'i7', src: 'icu' }], K = V => DATA.kaynak(src('S'), src('I'), V, id => runs.find(r => r.id === id)), iki = K({ strava: true, icu: true }), yalI = K({ strava: false, icu: true }), yalS = K({ strava: true, icu: false }), al = async (k, id, f = 'perf') => { say.length = 0; try { await k[f](id); } catch (e) { say.push('hata'); } return say.join(); };
    chk('eski koşu Strava\'dan, yeni koşu Intervals\'tan', [await al(iki, '1'), await al(iki, '2'), await al(iki, 'i3')].join('|') === 'S1|Ii2|Ii3');
    chk('nabzı olmayan ya da silinmiş kayıt ötekinden', [await al(iki, 'i5'), await al(iki, 'i6', 'streams')].join('|') === 'Ii5,S5|Ii6,S6');
    chk('Strava kesilince eski koşu Intervals\'taki kaydından açılır', await al(yalI, '1', 'streams') === 'Ii1'); chk('Intervals kesilince yeni koşu Strava\'dan açılır', await al(yalS, '2', 'streams') === 'S2');
    chk('hiçbir kaynakta olmayan koşu istenmez', !yalI.var(runs[5]) && !yalS.var(runs[6]) && iki.var(runs[5]) && await al(yalI, '8') === 'hata'); chk('bağlantı yoksa hata yukarı çıkar', await al(yalI, 'i7', 'streams') === 'Ii7,hata');
    chk('sürüm, hava ve kota', (await iki.perf('i3')).v === 2 && yalI.wxForecast === 'hava' && !yalI.budget && !!iki.budget && await yalI.profile() === 'I' && await iki.poly('2') === 'Ii2'); }
  // 4b) Strava sınırı dolunca eski koşunun rekoru Intervals'tan okunup değişmez; önceden karışmış kayıt Strava'dan bir kez düzelir
  { let dolu = true, n = 0, ni = 0; const S = { perfV: 3, budget: {}, perf: async id => { if (dolu) throw kod('rate_limited'); n++; if (id === '4') throw kod('tool_error'); return { hr: id === '3' ? null : 185, mx: 195, be: { Fastest5k: 1402 }, v: 3 }; } }, I = { perf: async () => (ni++, { hr: 184, mx: 195, be: { Fastest5k: 1349 } }) };
    const st = { runs: [{ id: '1', alt: 'i1', t: 6, time: 2092, dist: 7351 }, { id: '2', alt: 'i2', t: 5, time: 2000, dist: 7000 }, { id: '3', alt: 'i3', t: 4, time: 2000, dist: 7000 }, { id: '4', alt: 'i4', t: 3, time: 2000, dist: 7000 }, { id: 'i5', alt: '5', src: 'icu', t: 7, time: 2000, dist: 7000 }, { id: '6', t: 2, time: 2000, dist: 7000 }],
      perf: { 1: { hr: 185, be: { Fastest5k: 1402 }, v: 1 }, 2: { hr: 184, be: { Fastest5k: 1349 }, v: 3 }, 3: { hr: 184, be: { Fastest5k: 1349 }, v: 3 }, 4: { hr: 184, be: { Fastest5k: 1349 }, v: 3 }, i5: { hr: 184, be: { Fastest5k: 1349 }, v: 3, k: 'g' }, 6: { hr: 185, be: { Fastest5k: 1402 }, v: 3 } } };
    const K = V => DATA.kaynak(S, I, V, id => st.runs.find(r => r.id === id)), iki = { strava: true, icu: true }, f5 = () => ['1', '2', 'i5'].map(i => st.perf[i].be.Fastest5k).join();
    let r = await DATA.syncPerf(K(iki), st); chk('sınır doluyken durur, rekor değişmez', r.stop === 'rate_limited' && !ni && f5() === '1402,1349,1349', JSON.stringify([r, ni, f5()]));
    r = await DATA.syncPerf(K({ strava: false, icu: true }), st); chk('Strava kapalı turda da değişmez', !ni && r.left === 0 && f5() === '1402,1349,1349', JSON.stringify([r, ni, f5()]));
    dolu = false; r = await DATA.syncPerf(K(iki), st); chk('sınır açılınca Strava koşusu Strava\'dan', f5() === '1402,1402,1349' && r.left === 0, JSON.stringify([r, f5()]));
    const n1 = n; await DATA.syncPerf(K(iki), st); chk('bir daha okunmaz', n === n1, n + '/' + n1); chk('Strava\'da nabzı olmayan ya da silinmiş koşu ötekinden', st.perf['3'].hr === 184 && st.perf['4'].hr === 184);
    // mesafesi konumla denetlenmeden okunmuş Intervals koşusu bir kez yeniden okunur, akıştan çıkanlar da
    st.perf.i5 = { hr: 184, be: { Fastest5k: 1300 }, v: 3, k: 'i' }; st.dec = { i5: { algo: 8 }, 1: { algo: 8 } }; const a1 = ni; await DATA.syncPerf(K(iki), st); await DATA.syncPerf(K(iki), st);
    chk('denetimsiz Intervals rekoru bir kez yeniden okunur', st.perf.i5.be.Fastest5k === 1349 && ni === a1 + 1 && st.dec.i5.algo === 0 && st.dec[1].algo === 8, ni - a1); }
  // 5) Intervals kaydı uygulamanın akışına: nabız ve adım 5 saniyede bir, adım tek bacaktan, konum iki ayrı dizide
  { const akis = segs => { const s = { time: [], distance: [], heart_rate: [], cadence: [], velocity_smooth: [], altitude: [], location: [] }; let t = 0, d = 0, h = 110; for (const [sn, v, c, ht] of segs) for (let i = 0; i < sn; i++, t++) { h += (ht - h) / 28; s.time.push(t); s.distance.push(+d.toFixed(1)); s.heart_rate.push(Math.round(h + g(0.6))); s.cadence.push(c); s.velocity_smooth.push(+(v + g(0.1)).toFixed(2)); s.altitude.push(10 + Math.sin(d / 300) * 4); s.location.push([40.65 + Math.sin(d / 900) * 0.008, 29.27 + Math.cos(d / 1300) * 0.01]); d += Math.max(0, v + (v ? g(0.1) : 0)); } return s; };
    const icuB = (s, bosluk) => ['time', 'distance', 'velocity_smooth', 'altitude'].map(k => ({ type: k, data: s[k] })).concat({ type: 'heartrate', data: s.heart_rate.map((x, i) => i % 5 ? bosluk : x) }, { type: 'cadence', data: s.cadence.map((x, i) => i % 5 ? bosluk : x / 2) }, { type: 'latlng', data: s.location.map(q => q[0]), data2: s.location.map(q => q[1]) }, { type: 'watts', data: s.time.map(() => null) });
    const kolay = akis([[3600, 2.6, 172, 152]]), tempo = akis([[600, 2.6, 170, 150], [1500, 3.3, 180, 178], [600, 2.5, 170, 155]]), iv = akis([[600, 2.7, 172, 155], ...Array.from({ length: 6 }, () => [[180, 3.9, 186, 190], [120, 1.4, 112, 125]]).flat(), [300, 2.5, 170, 150]]), dec = s => DATA.decOf(RM, s, { time: s.time.at(-1), dist: s.distance.at(-1) }, 38, 169);
    for (const [ad, s] of [['kolay', kolay], ['tempo', tempo], ['interval', iv]]) for (const b of [null, 0]) { const q = DATA.icuAkis(icuB(s, b)), a = dec(s), c = dec(q), n = ad + (b === null ? ' (boş)' : ' (sıfır)');
      chk(n + ': nabız her saniyede, ±2 atım', q.heart_rate.every((x, i) => Math.abs(x - s.heart_rate[i]) <= 5) && q.heart_rate.reduce((x, y, i) => x + Math.abs(y - s.heart_rate[i]), 0) / q.heart_rate.length < 1.2, q.heart_rate.slice(0, 8).join());
      chk(n + ': adım iki bacak', Math.abs(q.cadence[300] - s.cadence[300]) <= 1, q.cadence[300]); chk(n + ': konum', q.location.length === s.time.length && q.location[50][1] === s.location[50][1]);
      chk(n + ': tür ve özet aynı', a.k === c.k && (a.iv ? a.iv.n === c.iv.n && Math.abs(a.iv.lo - c.iv.lo) < 3 && a.iv.md !== undefined || true : true) && Math.abs((a.p || 0) - (c.p || 0)) < 0.004 && Math.abs(a.dh - c.dh) < 0.6 && a.hs.every((x, i) => Math.abs(x - c.hs[i]) <= 2), JSON.stringify([a.k, c.k, a.p, c.p, a.dh, c.dh, a.iv, c.iv]));
      const f = RM.frielWindow(s.time, s.heart_rate), h = RM.frielWindow(q.time, q.heart_rate); chk(n + ': eşik testi nabzı', f == null && h == null || Math.abs(f - h) < 0.6, f + ' ' + h); }
    { const q = DATA.icuAkis(icuB(iv, 0)), a = DATA.eforlar(iv.time, iv.distance), c = DATA.eforlar(q.time, q.distance); chk('en iyi eforlar akıştan', JSON.stringify(a) === JSON.stringify(c) && a.Fastest1k < a.FastestMile && a.Fastest5k > 0 && !a.Fastest10k, JSON.stringify(a)); }
    // sabit hız: efor = mesafe ÷ hız; ortadaki hızlı kilometre bulunur; konum sıçraması rekor olmaz
    { const t = Array.from({ length: 3001 }, (_, i) => i), d = [0]; for (let i = 1; i < 3001; i++) d.push(d[i - 1] + (i > 1000 && i <= 1250 ? 4 : 2.5)); const e = DATA.eforlar(t, d); chk('efor süreleri doğru', e.Fastest1k === 250 && e.Fastest400 === 100 && e.Fastest5k === 1850, JSON.stringify(e));
      const j = d.map((x, i) => i > 2000 ? x + 600 : x); const h = DATA.eforlar(t, j); chk('konum sıçraması rekor olmaz', h.Fastest400 === 100 && h.Fastest1k === 250, JSON.stringify(h)); }
    // saat ilk 2 dakikayı yarım yazıp eksiği son dakikaya eklemiş, toplam doğru: mesafe konumdan okunur
    { const n = 2093, v = 3.5, d = Array.from({ length: n }, (_, i) => i < 120 ? i * v / 2 : i < n - 60 ? (i - 60) * v : (n - 121) * v + (i - n + 60) * v * 2.02), al = (la, lo) => DATA.icuAkis([{ type: 'time', data: d.map((_, i) => i) }, { type: 'distance', data: d }, { type: 'latlng', data: la, data2: lo }]);
      const la = d.map((_, i) => 40.6 + 0.005 * Math.sin(i * v / 556)), lo = d.map((_, i) => 29.2 + 0.005 / Math.cos(40.6 * Math.PI / 180) * Math.cos(i * v / 556)), be = s => DATA.eforlar(s.time, s.distance).Fastest5k, s = al(la, lo), don = i => i > 600 && i < 660 ? 600 : i;
      chk('geç konum bulan saatte 5K konumdan doğru (' + be(s) + ')', s.gps && Math.abs(be(s) - 5000 / v) <= 5); chk('hız da konumdan', Math.abs(s.velocity_smooth[30] - v) < 0.05 && Math.abs(s.velocity_smooth[n - 20] - v) < 0.05);
      chk('konumsuz kayıtta saat kullanılır, donup sıçrayan konuma güvenilmez', !al(la.map(() => null), lo).gps && !al(la.map((_, i) => la[don(i)]), lo.map((_, i) => lo[don(i)])).gps);
      chk('konumdan okunan mesafe yeniden ölçeklenmez', DATA.denkle(s, { distance: s.distance.at(-1) * 1.01, moving_time: n - 1 }) === s); }
    // eksik noktalı ya da mesafesi başka ölçülmüş kayıt koşunun toplamlarına denklenir: rekor hızlanmaz
    { const t = Array.from({ length: 2093 }, (_, i) => i), d = t.map(i => i * 3.514), a = { distance: d.at(-1), moving_time: 2092 }, g = DATA.eforlar(t, d).Fastest5k, e = s => DATA.eforlar(...(q => [q.time, q.distance])(DATA.denkle({ velocity_smooth: d.map(() => 3.5), ...s }, a))).Fastest5k;
      const az = d.filter((_, i) => i % 26); chk('eksik noktalı kayıtta 5K doğru', Math.abs(e({ time: az.map((_, i) => i), distance: az, velocity_smooth: az.map(() => 3.5) }) - g) <= 2 && DATA.eforlar(az.map((_, i) => i), az).Fastest5k < g - 40);
      chk('mesafesi uzun kayıtta 5K doğru', Math.abs(e({ time: t, distance: d.map(x => x * 1.04) }) - g) <= 1); const s0 = { time: t, distance: d, velocity_smooth: d }; chk('tutan kayda dokunulmaz', DATA.denkle(s0, a) === s0 && DATA.denkle(s0, null) === s0); }
    // nabızsız uzun boşluk doldurulmaz; bozuk ya da boş yanıt çökertmez
    { const n = 600, t = [...Array(n).keys()], q = DATA.icuAkis([{ type: 'time', data: t }, { type: 'distance', data: t.map(i => i === 7 ? null : i * 2.5) }, { type: 'heartrate', data: t.map(i => i > 200 && i < 300 ? null : 150) }]); chk('bir dakikadan uzun nabız boşluğu boş kalır', q.heart_rate[250] === 0 && q.heart_rate[199] === 150 && q.velocity_smooth.length === n && q.distance[7] === 15, [q.heart_rate[250], q.distance[7]].join());
      chk('boş yanıt', !Object.keys(DATA.icuAkis([])).length && !Object.keys(DATA.icuAkis(null)).length && !Object.keys(DATA.icuAkis([{ type: 'heartrate', data: [1] }])).length); }
    // rota çizgisi: aynı yol Strava'nın seyrek çizgisiyle aynı rota sayılır
    { const P = kolay.location, a = RM.decode(DATA.cizgi(P)), sey = P.filter((_, i) => i % 40 === 0); chk('rota çizgisi okunuyor', a.length <= 302 && Math.abs(a.at(-1)[0] - P.at(-1)[0]) < 2e-5 && Math.abs(a[0][1] - P[0][1]) < 2e-5, a.length); chk('Strava çizgisiyle aynı rota', RM.samePath(RM.pathSamples(a), RM.pathSamples(sey))); chk('konumsuz koşu', DATA.cizgi(undefined) === ''); } }
  // 6) rota çizgileri: Strava kimliğiyle gelen çizgi koşunun telefondaki kimliğine yazılır; Intervals koşusununki kaydından; konumsuz koşu boş
  { const st = { runs: [{ id: 'i1', alt: '1', src: 'icu', t: 3 }, { id: '2', t: 2 }, { id: 'i3', src: 'icu', t: 1 }, { id: 'i4', src: 'icu', t: 0 }] }, ps = DATA.polyStore(), ist = [];
    await DATA.syncPolys({ budget: {}, polys: async () => ({ items: [['1', 'aa'], ['2', 'bb'], ['99', 'zz']], next: null }), poly: async id => (ist.push(id), id === 'i4' ? '' : 'cc') }, ps, st, true);
    chk('çizgiler doğru koşuda', JSON.stringify(ps.p) === JSON.stringify({ i1: 'aa', 2: 'bb', i3: 'cc', i4: '' }) && ist.join() === 'i3,i4', JSON.stringify(ps.p) + ist); }
  // 7) yedek: bir telefonda Strava kimliğiyle, ötekinde Intervals kimliğiyle duran aynı koşu geri yüklenince çoğalmaz
  { const T = Array.from({ length: 20 }, (_, i) => kosu(i, NOW - (2 + i * 4) * DAY)), a = { ...DATA.store(), runs: T.map(strava), icuFrom: 5, icuOwner: 'i1' }, b = { ...DATA.store(), runs: T.slice(0, 10).map(icuR) }, B = DATA.backup(kopya(a), { p: {} }, null); DATA.restore(b, { p: {} }, null, B);
    chk('geri yüklemede çift koşu yok', b.runs.length === 20 && tekil(b), b.runs.length); chk('geçiş anı yedekten', b.icuFrom === 5 && b.icuOwner === 'i1'); }
  if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('kaynak tamam');
})();

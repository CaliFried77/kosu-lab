// Koşu raporu (PDF): bir antrenöre ya da yapay zekâya verilecek, uygulamanın bütün hesaplarını tek dosyada toplayan rapor.
// build(ctx) içeriği bloklar hâlinde kurar (saf; Node'da sınanır), pdf(bloklar, jsPDF, yazı tipleri) sayfaya döker.
// Sayılar ekrandakiyle aynı fonksiyonlardan gelir (COACH, RM); rapor yeni bir hesap uydurmaz, yalnız haftalık/aylık toplar.
(function (root) {
  const C = root.COACH || require('./coach.js'), RM = root.RM || require('./model.js');
  const DAY = 864e5, WEEK = 7 * DAY;
  const num = (x, d = 0) => x == null || !Number.isFinite(+x) ? '–' : (+x).toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const sgn = (x, d = 0) => x == null || !Number.isFinite(x) ? '–' : (Math.round(x * 10 ** d) > 0 ? '+' : Math.round(x * 10 ** d) < 0 ? '−' : '') + num(Math.abs(x), d);
  const pace = v => v > 0 ? C.fmtPace(1000 / v) : '–'; // m/sn → dk:sn (km başına)
  const dur = s => s > 0 ? C.fmtT(s) : '–';
  const hrs = s => num(s / 3600, 1);
  const dt = (t, o) => new Date(t).toLocaleDateString('tr-TR', o || { day: 'numeric', month: 'long', year: 'numeric' });
  const dS = t => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  const dY = t => new Date(t).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: '2-digit' });
  const mon = t => new Date(t).toLocaleDateString('tr-TR', { month: 'short', year: 'numeric' });
  const pct = x => x == null || !Number.isFinite(x) ? '–' : '%' + Math.round(x * 100);
  const KN = { FastestMile: '1 mil', Fastest3k: '3K', Fastest2Mile: '2 mil', Fastest5k: '5K', Fastest10k: '10K', Fastest15k: '15K', Fastest10Mile: '10 mil', Fastest20k: '20K', FastestHalfMarathon: 'Yarı maraton', Fastest30k: '30K', FastestMarathon: 'Maraton', Fastest400: '400 m', Fastest1k: '1K' };
  const REASON = { hill: 'yokuş', wind: 'rüzgâr', heat: 'sıcak', sleep: 'uykusuzluk', stop: 'mola', race: 'yarış', full: 'tok karnına koşmak', stitch: 'yan sancısı' };

  // ctx: {A, A30, S, st, well, prof, cl, kg, memo, note}; gerisi burada aynı COACH fonksiyonlarıyla hesaplanır
  function extras(ctx) {
    const { A, A30, S = {}, st } = ctx, g = S.goalD && S.goalT ? C.racePlan(A, +S.goalD, new Date(S.goalT + 'T09:00:00+03:00').getTime()) : null;
    return { coach: C.coach(A), weekPlan: C.weekPlan(A), race: g, insights: A30 ? C.insights(A, A30) : [], bt: C.backtest({ runs: st.runs, perf: st.perf, dec: st.dec || {}, lt: st.lt || {} }, S, A), eff: C.effVO2(A), mono: C.monotony(A), ready: C.readiness(A), hrTrend: C.hrTrend(A), easyCheck: C.easyCheck(A), cad: C.cadence(A), gap: C.gapEff(A, A.now), ...ctx };
  }
  function build(ctx) {
    ctx = extras(ctx);
    const { A, S = {}, st, well, prof, cl } = ctx, now = A.now, out = [];
    const P = st.perf || {}, dec = st.dec || {}, J = S.journal || {};
    const runs = A.runs; // eskiden yeniye, olay ayıklanmış hız (v0 = ham)
    const hrRaw = r => A.perf[r.id] && (A.perf[r.id].hr0 || A.perf[r.id].hr) || null, mxRaw = r => P[r.id] && P[r.id].mx || null, vRaw = r => r.v0 || r.v;
    const h1 = t => out.push({ h: 1, t }), h2 = t => out.push({ h: 2, t }), p = (t, s) => t && out.push({ p: t, s });
    const kv = rows => out.push({ kv: rows.filter(r => r && r[1] != null && r[1] !== '–') });
    const tbl = (head, rows, o = {}) => rows.length && out.push({ tbl: { head, rows, ...o } });
    const chart = c => out.push({ chart: c });
    const z = RM.hrZones(A.lthr), EZ = C.easyZone(A), cls = r => C.classify(r, A);
    const load = r => A.loadOf(r), loadS = r => { const v = load(r); return v > 0 ? num(v) : '–'; };
    const wsNow = C.weekStart(now);
    const inWeek = (ws) => runs.filter(r => { const d = C.dayStart(r.t); return d >= ws && d < ws + WEEK; });
    const sum = (a, f) => a.reduce((s, x) => s + (f(x) || 0), 0);
    const avgHr = rs => { const m = rs.filter(hrRaw), T = sum(m, r => r.time); return T ? sum(m, r => hrRaw(r) * r.time) / T : null; };
    const avgV = rs => { const T = sum(rs, r => r.time); return T ? sum(rs, r => r.dist) / T : null; };
    const name = st.profile && [st.profile.firstname, st.profile.lastname].filter(Boolean).join(' ');

    /* ---------- 1. Özet ---------- */
    out.push({ title: 'Koşu raporu', sub: [name, 'Oluşturma: ' + dt(now) + ', ' + new Date(now).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })].filter(Boolean).join(' · ') });
    p('Bu rapor K.A.U uygulamasının Strava koşu kayıtlarından ' + (well && well.days && well.days.length ? 've Intervals.icu üzerinden gelen saat verilerinden (uyku, dinlenik nabız) ' : '') + 'hesapladığı değerleri bir arada verir. Tempolar dakika:saniye/km, nabızlar atım/dk, mesafeler km. Hesap yöntemleri ve terimler en sondaki "Yöntemler ve tanımlar" bölümünde.', 'mute');
    if (ctx.memo && ctx.memo.trim()) { h2('Sporcunun notu'); p(ctx.memo.trim()); }
    h1('Özet');
    const allRuns = runs, first = allRuns[0], last = allRuns[allRuns.length - 1];
    const k4 = runs.filter(r => C.dayStart(r.t) >= wsNow - 28 * DAY && C.dayStart(r.t) < wsNow);
    const age = +S.by ? new Date(now).getFullYear() - +S.by : null;
    kv([
      ['Yaş', age ? age + ' (doğum yılı ' + S.by + ')' : null], ['Cinsiyet', S.female ? 'kadın' : S.by ? 'erkek' : null],
      ['Kilo', ctx.kg ? num(ctx.kg, ctx.kg % 1 ? 1 : 0) + ' kg' : null], ['Konum', st.profile && st.profile.city || null],
      ['Kayıt aralığı', first ? dt(first.t) + ' – ' + dt(last.t) : '–'], ['Koşu sayısı', allRuns.length + ' (nabızlı ' + allRuns.filter(hrRaw).length + ')'],
      ['Toplam', num(sum(allRuns, r => r.dist) / 1000) + ' km, ' + num(sum(allRuns, r => r.time) / 3600) + ' saat'],
      ['Son 4 hafta', num(sum(k4, r => r.dist) / 4000, 1) + ' km/hafta, ' + num(k4.length / 4, 1) + ' koşu/hafta'],
      ['Son 8 haftanın en uzun koşusu', num(A.longest, 1) + ' km'],
      ['VDOT (Daniels)', A.V.v ? num(A.V.v, 1) : '–'],
      ['Eşik nabzı (LTHR)', num(A.lthr) + ' atım/dk'], ['Maksimum nabız', num(A.hrmax) + ' atım/dk'], ['Dinlenik nabız', num(A.rest) + ' atım/dk'],
      ['Eşik temposu (MLSS)', A.mlss ? pace(A.mlss) + ' /km' : null], ['Kolay tempo (Z2, kişisel model)', EZ ? pace(EZ.vHi) + '–' + pace(EZ.vLo) + ' /km, nabız ' + EZ.lo + '–' + EZ.hi : null],
      ['Kondisyon (CTL)', num(A.L.ctl)], ['Yorgunluk (ATL)', num(A.L.atl)], ['Form (TSB)', sgn(A.L.tsb)],
      ['Kolay koşu payı, son 8 hafta', A.easyShare != null ? pct(A.easyShare) + ' (süreye göre)' : null],
      ['Koşucu tipi', prof && prof.cls ? prof.cls.name : null], ['Yaş derecesi (WMA)', cl && cl.p ? '%' + num(cl.p, 1) : null], ['Genel puan', A.ovr != null ? A.ovr + ' / 100' : null]
    ]);
    if (prof && prof.cls && prof.cls.why) p(prof.cls.name + ': ' + prof.cls.why);
    if (ctx.note && ctx.note.paras && ctx.note.paras.length) { h2('Antrenörün notu (uygulama)'); for (const x of ctx.note.paras) p(x); }

    /* ---------- 2. Fizyolojik profil ---------- */
    h1('Fizyolojik profil');
    const lt3 = [['Kişisel model', 'eşik hızında (MLSS) modelin beklediği nabız', A.lA], [A.frielConfirmed ? 'İşaretli saha testi (Friel)' : 'Friel penceresi', '30 dk ve üstü sert koşunun 10.–30. dakikasının ortalaması', A.lB], ['En sert koşu', '25–70 dk koşuların en yüksek ortalama nabzı', A.lC]];
    tbl(['Eşik nabzı yöntemi', 'Ne ölçer', 'Sonuç'], lt3.map(x => [x[0], x[1], x[2] != null ? num(x[2]) : 'veri yok']), { w: [3, 6, 1.4], al: ['l', 'l', 'r'] });
    p(A.manual ? 'Eşik nabzı elle girildi: ' + num(A.lthr) + '.' : 'Kullanılan eşik nabzı ' + num(A.lthr) + ': kişisel model ile (Friel penceresi, yoksa en sert koşu) ortalaması.');
    kv([
      ['Maksimum nabız kaynağı', S.max ? 'elle girildi' : A.hrmaxAt ? 'son 1 yılın en yüksek kaydı, ' + dt(A.hrmaxAt) : 'varsayılan'],
      ['Dinlenik nabız kaynağı', S.rest ? 'elle girildi' : S.restAuto ? 'saat, son 14 sabahın ortancası' : 'varsayılan 60'],
      ['Nabız–hız modeli', A.reg ? 'nabız = ' + num(A.reg.a, 1) + ' + ' + num(A.reg.b, 1) + ' × hız (m/sn)' : 'kurulamadı'],
      ['Model verisi', A.reg ? 'son ' + A.poolWin + ' günün ' + A.pool.length + ' nabızlı koşusu' : null],
      ['Model uyumu', A.reg ? 'R² ' + num(A.reg.r2, 2) + ', birini dışarıda bırak hatası ' + num(A.regMAE, 1) + ' atım' : null],
      ['Sıcaklık etkisi', A.regT ? num(A.regT.c, 2) + ' atım/°C (referans ' + A.Tref + ' °C)' : 'modelde yok (veri ayırt etmiyor)'],
      ['Kritik hız (CS)', A.cs ? pace(A.cs.cs) + ' /km, D′ ' + num(A.cs.dprime) + ' m (' + A.cs.n + ' efor)' : null],
      ['VDOT kaynağı', A.V.e ? (KN[A.V.e.k] || A.V.e.k) + ' ' + dur(A.V.e.s) + ', ' + dt(A.V.e.t) + ' (son ' + A.effWin + ' gün)' : null],
      ['Mesafe ×2 olunca VDOT kaybı', A.slope != null ? num(-A.slope * Math.LN2, 1) + ' puan (yarış benzeri eforlardan)' : null],
      ['Kadans', ctx.cad && ctx.cad.now ? num(ctx.cad.now) + ' adım/dk (son ' + ctx.cad.n + ' koşu)' + (ctx.cad.prev ? ', önceki dönem ' + num(ctx.cad.prev) : '') : null]
    ]);
    h2('Statlar');
    tbl(['Stat', 'Puan', 'Değer', 'Neye göre'], A.stats.map(s => [s.name, s.score != null ? String(s.score) : '–', s.raw.replace(' · ', ', '), s.how]), { w: [2.2, 1, 3.6, 5.4], al: ['l', 'r', 'l', 'l'] });

    /* ---------- 3. Bölgeler ---------- */
    h1('Antrenman bölgeleri');
    const vAt = h => C.vAtHr(A, h);
    tbl(['Nabız bölgesi (Friel, LTHR)', 'Nabız', '%LTHR', 'Bu nabızda tempon (model)'], z.map((x, i) => {
      const lo = i ? x.lo : null, hi = i === z.length - 1 ? null : x.hi, mid = lo != null && hi != null ? (lo + hi) / 2 : lo != null ? lo : hi;
      const v = mid ? vAt(mid) : null;
      return [x.name, i === 0 ? '< ' + z[1].lo : hi == null ? lo + '+' : lo + '–' + hi, (lo != null ? Math.round(lo / A.lthr * 100) : '') + (hi != null ? (lo != null ? '–' : '< ') + Math.round(hi / A.lthr * 100) : '+'), v ? pace(v) + ' /km' : '–'];
    }), { w: [4, 2, 2, 3], al: ['l', 'r', 'r', 'r'] });
    p('Tempo sütunu kişisel nabız–hız modelinden, bölgenin ortasında okunur' + (A.Tref != null ? ' (' + A.Tref + ' °C)' : '') + '. Modelin dışına düşen bölgelerde boş kalır.', 'mute');
    const pz = A.V.v ? RM.paceZones(A.V.v) : null;
    if (pz) tbl(['Tempo bölgesi (Daniels, VDOT ' + num(A.V.v, 1) + ')', 'Tempo aralığı'], pz.map(x => [x.name, pace(x.fast) + '–' + pace(x.slow) + ' /km']), { w: [3, 2], al: ['l', 'r'] });

    /* ---------- 4. Performans ---------- */
    h1('Performans');
    const be = (from) => Object.fromEntries(C.bestEfforts(runs, P, from, now).map(e => [e.k, e]));
    const b120 = be(now - 120 * DAY), b365 = be(now - 365 * DAY), bAll = be(0);
    const keys = Object.keys(KN).filter(k => bAll[k] && RM.DIST[k]).sort((a, b) => RM.DIST[a] - RM.DIST[b]);
    const cell = e => e ? dur(e.s) + ' (' + dY(e.t) + ')' : '–';
    tbl(['Mesafe', 'Son 120 gün', 'Son 365 gün', 'Tüm kayıtlar', 'VDOT eşdeğeri'], keys.map(k => [KN[k], cell(b120[k]), cell(b365[k]), cell(bAll[k]), bAll[k].d >= 1609 ? num(RM.vdot(bAll[k].d, bAll[k].s), 1) : '–']), { w: [2, 3, 3, 3, 2], al: ['l', 'r', 'r', 'r', 'r'] });
    p('En iyi eforlar Strava\'nın koşu içi en hızlı bölümleridir (koşunun tamamı olmak zorunda değil). Tarihler gün.ay.yıl.', 'mute');
    if (A.V.v) {
      h2('Yarış tahminleri');
      const D4 = [['5K', 5000], ['10K', 10000], ['Yarı maraton', 21097.5], ['Maraton', 42195]];
      tbl(['Mesafe', 'Kişisel tahmin', 'Tempo', 'Daniels tablosu', 'Hazırlık'], D4.map(([n, d]) => { const t = A.pred(d), R = (ctx.ready || { rows: [] }).rows.find(x => x.d === d); return [n, dur(t), C.fmtPace(t / d * 1000) + ' /km', dur(RM.danielsTime(A.V.v, d)), R ? pct(R.p) : '–']; }), { w: [2.4, 2, 2, 2, 1.6], al: ['l', 'r', 'r', 'r', 'r'] });
      p('Kişisel tahmin VDOT\'u yarış benzeri eforlarından çıkan kişisel mesafe eğimiyle taşır; Daniels sütunu standart tablo. Hazırlık: son 6 haftanın haftalık km\'si ve en uzun koşusunun o mesafe için hedefe oranı (antrenör kuralı, ölçüm değil).', 'mute');
    }
    const bt = ctx.bt || [];
    if (bt.length) {
      h2('Tahmin geri testi');
      const mae = bt.reduce((s, b) => s + Math.abs(b.err), 0) / bt.length;
      p('Son bir yılın her yarış benzeri eforu, yalnız o tarihten önceki veriyle tahmin edildi. Ortalama mutlak sapma %' + num(mae * 100, 1) + ' (' + bt.length + ' efor).');
      tbl(['Efor', 'Tarih', 'Gerçek', 'Tahmin', 'Sapma'], bt.map(b => [KN[b.k] || b.k, dt(b.t), dur(b.actual), dur(b.pred), sgn(b.err * 100, 1) + '%']), { w: [2, 3, 2, 2, 1.5], al: ['l', 'l', 'r', 'r', 'r'] });
    }
    // aylık VDOT (ekrandaki grafikle aynı: ay sonunda son 120 gün, üç efor yoksa 365)
    const mEnd = t => mon(t - DAY / 2); // ay sonu UTC gece yarısından 1 ms önce: yerel saatle ertesi ayın ilk saatleri
    const vt = []; for (let i = 11; i >= 0; i--) {
      const n0 = new Date(now - 36e5), end = Math.min(now, Date.UTC(n0.getUTCFullYear(), n0.getUTCMonth() - i + 1, 1, 1) - 1);
      let es = C.bestEfforts(runs, P, end - 120 * DAY, end); if (!C.maxVdot(es).v || es.length < 3) es = C.bestEfforts(runs, P, end - 365 * DAY, end);
      const m = C.maxVdot(es); if (m.v) vt.push({ x: end, y: m.v });
    }
    const E = ctx.eff;
    if (vt.length >= 2 || (E && E.series.length)) {
      h2('VDOT ve koşu başına performans');
      if (vt.length >= 2) chart({ title: 'VDOT, her ay sonunda', series: [{ pts: vt, col: 'data', dots: true }], yf: v => num(v, 1), xf: mEnd, kind: 'line' });
      if (E && E.series.length) {
        chart({ title: 'Koşu başına VO2max tahmini (nabız ve hızdan), son 12 ay', series: [{ pts: E.series.filter(x => x.t > now - 365 * DAY).map(x => ({ x: x.t, y: x.v })), col: 'data', dots: true, only: true }], yf: v => num(v), xf: mon, kind: 'line' });
        p('Son 30 günün ortalaması ' + num(E.now, 1) + (E.prev ? ', önceki 30 gün ' + num(E.prev, 1) : '') + '. Her nabızlı koşunun hızı kişisel eğimle eşik nabzına taşınır ve yarış eforlarıyla kalibre edilir (×' + num(E.k, 2) + ').', 'mute');
      }
    }
    if (cl && cl.used) {
      h2('Yaş derecesi (WMA 2025)');
      tbl(['Mesafe', 'Süre', 'Tarih', 'Yaş derecesi'], Object.values(cl.ag || {}).filter(Boolean).sort((a, b) => a.d - b.d).map(e => [e.n || KN[e.k], dur(e.s), dt(e.t), '%' + num(e.p, 1)]), { w: [2, 2, 3, 2], al: ['l', 'r', 'l', 'r'] });
      p('Yaş derecesi: aynı yaş ve cinsiyetteki dünya rekoruna oran. Genel derece en yüksek iki mesafenin (5K, 10K, yarı maraton) ortalaması: %' + num(cl.p, 1) + '.', 'mute');
    }

    /* ---------- 5. Hacim ve yük ---------- */
    h1('Antrenman hacmi ve yük');
    const wk = []; for (let i = 25; i >= 0; i--) { const ws = wsNow - i * WEEK, rs = inWeek(ws); wk.push({ ws, rs }); }
    chart({ title: 'Haftalık mesafe, son 26 hafta (km)', kind: 'bar', series: [{ pts: wk.map(w => ({ x: w.ws, y: sum(w.rs, r => r.dist) / 1000 })), col: 'data' }], yf: v => num(v), xf: dS, cur: true });
    tbl(['Hafta', 'Koşu', 'km', 'Süre', 'En uzun', 'Ort. tempo', 'Ort. nabız', 'Yük', 'Kolay'], wk.slice().reverse().map(w => {
      const rs = w.rs, mix = C.mixOf(rs, hrRaw, A.lthr);
      return [dS(w.ws) + ' – ' + dS(w.ws + 6 * DAY) + (w.ws === wsNow ? ' (sürüyor)' : ''), String(rs.length), num(sum(rs, r => r.dist) / 1000, 1), rs.length ? dur(sum(rs, r => r.time)) : '–', rs.length ? num(Math.max(...rs.map(r => r.dist)) / 1000, 1) : '–', rs.length ? pace(avgV(rs)) : '–', num(avgHr(rs)), rs.length ? num(sum(rs, load)) : '–', mix ? pct(mix[0]) : '–'];
    }), { w: [3.2, 1, 1.2, 1.6, 1.4, 1.6, 1.5, 1.1, 1.2], al: ['l', 'r', 'r', 'r', 'r', 'r', 'r', 'r', 'r'], small: true });
    p('Hafta pazartesi başlar; gece yarısından sonra uyumadan yapılan koşu önceki güne sayılır. Yük: nabız temelli TRIMP, eşik nabzında 1 saat = 100. Kolay: ortalama nabzı eşiğin %90\'ının altında kalan koşuların süre payı. Nabzı ölçülmemiş ve tempo nabız modelinin aralığı dışında kalan koşunun yükü hesaplanamaz (tabloda –, toplamda 0).', 'mute');
    // yük grafiği: haftalık ortalamalar (ekrandaki gibi)
    const ld = A.load.slice(-182), lw = []; for (let i = ld.length % 7; i + 7 <= ld.length; i += 7) { const w = ld.slice(i, i + 7), m = k => w.reduce((s, d) => s + d[k], 0) / 7; lw.push({ t: w[6].t, ctl: m('ctl'), atl: m('atl'), tsb: m('tsb') }); }
    if (lw.length >= 3) {
      chart({ title: 'Kondisyon (CTL), yorgunluk (ATL) ve form (TSB), haftalık ortalama, son 26 hafta', kind: 'line', series: [{ pts: lw.map(d => ({ x: d.t, y: d.ctl })), col: 'data', name: 'Kondisyon (CTL)' }, { pts: lw.map(d => ({ x: d.t, y: d.atl })), col: 'hr', name: 'Yorgunluk (ATL)' }, { pts: lw.map(d => ({ x: d.t, y: d.tsb })), col: 'ink2', name: 'Form (TSB)', dash: true }], yf: v => num(v), xf: dS, zero: true });
    }
    const acwr = A.L.ctl > 5 ? A.L.atl / A.L.ctl : null, M = ctx.mono || [];
    kv([['Bugün CTL, ATL, TSB', num(A.L.ctl) + ', ' + num(A.L.atl) + ', ' + sgn(A.L.tsb)], ['Akut/kronik yük oranı', acwr != null ? num(acwr, 2) + ' (son 7 günün yükü ÷ 6 haftalık ortalama)' : 'kondisyon düşük, hesaplanmadı'],
      ['Haftalık monotonluk (Foster), son hafta', M.length && M[M.length - 1].mono != null ? num(M[M.length - 1].mono, 2) : null]]);
    // aylık özet (bütün geçmiş)
    const months = new Map(); for (const r of runs) { const d = new Date(C.dayStart(r.t)), k = d.getFullYear() * 12 + d.getMonth(); if (!months.has(k)) months.set(k, []); months.get(k).push(r); }
    h2('Aylık özet (bütün kayıtlar)');
    tbl(['Ay', 'Koşu', 'km', 'Saat', 'En uzun', 'Ort. tempo', 'Ort. nabız', 'Yük', 'Kolay'], [...months.entries()].sort((a, b) => b[0] - a[0]).map(([k, rs]) => { const mix = C.mixOf(rs, hrRaw, A.lthr);
      return [mon(new Date(Math.floor(k / 12), k % 12, 15).getTime()), String(rs.length), num(sum(rs, r => r.dist) / 1000, 1), hrs(sum(rs, r => r.time)), num(Math.max(...rs.map(r => r.dist)) / 1000, 1), pace(avgV(rs)), num(avgHr(rs)), num(sum(rs, load)), mix ? pct(mix[0]) : '–']; }),
    { w: [2, 1, 1.3, 1.2, 1.4, 1.6, 1.5, 1.2, 1.2], al: ['l', 'r', 'r', 'r', 'r', 'r', 'r', 'r', 'r'], small: true });
    const years = new Map(); for (const r of runs) { const y = new Date(C.dayStart(r.t)).getFullYear(); if (!years.has(y)) years.set(y, []); years.get(y).push(r); }
    if (years.size > 1) tbl(['Yıl', 'Koşu', 'km', 'Saat', 'En uzun', 'Haftada ort. km'], [...years.entries()].sort((a, b) => b[0] - a[0]).map(([y, rs]) => { const wks = Math.max(1, (Math.min(now, new Date(y + 1, 0, 1).getTime()) - Math.max(rs[0].t, new Date(y, 0, 1).getTime())) / WEEK); return [String(y), String(rs.length), num(sum(rs, r => r.dist) / 1000), hrs(sum(rs, r => r.time)), num(Math.max(...rs.map(r => r.dist)) / 1000, 1), num(sum(rs, r => r.dist) / 1000 / wks, 1)]; }), { w: [1, 1, 1.4, 1.4, 1.4, 1.8], al: ['l', 'r', 'r', 'r', 'r', 'r'] });

    /* ---------- 6. Yoğunluk ve koşu türleri ---------- */
    h1('Yoğunluk ve koşu türleri');
    const blocks = []; for (let i = 5; i >= 0; i--) { const b1 = wsNow + WEEK - i * 28 * DAY, b0 = b1 - 28 * DAY; blocks.push({ b0, rs: runs.filter(r => { const d = C.dayStart(r.t); return d >= b0 && d < b1; }) }); }
    const kinds = Object.keys(C.KIND);
    const used = kinds.filter(k => blocks.some(b => b.rs.some(r => cls(r).k === k)));
    tbl(['4 haftalık dönem', 'Koşu', 'Kolay süre', 'Orta süre', 'Sert süre', ...used.map(k => C.KIND[k])], blocks.slice().reverse().map(b => { const mix = C.mixOf(b.rs, hrRaw, A.lthr); return [dS(b.b0) + ' – ' + dS(b.b0 + 27 * DAY), String(b.rs.length), ...(mix ? mix.map(pct) : ['–', '–', '–']), ...used.map(k => String(b.rs.filter(r => cls(r).k === k).length || ''))]; }),
      { w: [3.2, 0.8, 1.1, 1.1, 1.1, ...used.map(k => Math.max(1, C.KIND[k].length * 0.16))], al: ['l', 'r', 'r', 'r', 'r', ...used.map(() => 'r')], small: true });
    p('Kolay, orta ve sert: koşu süresinin ortalama nabza göre dağılımı (kolay < %90 LTHR, orta %90–95, sert ≥ %95). Tür sütunları o türden koşu sayısı; tür ortalama nabız ve mesafeden, akış verisi olan koşularda tempo değişiminden (progresif, interval) belirlenir. Hedef çoğu dayanıklılık programında ~%80 kolay.', 'mute');
    const hours = new Array(24).fill(0), wd = new Array(7).fill(0); for (const r of runs.filter(r => r.t > now - 365 * DAY)) { const d = new Date(r.t); hours[d.getHours()]++; wd[(d.getDay() + 6) % 7]++; }
    const y1n = sum(hours, x => x);
    if (y1n) {
      const slot = [[5, 11, 'sabah (05–11)'], [11, 17, 'öğlen (11–17)'], [17, 21, 'akşam (17–21)'], [21, 29, 'gece (21–05)']].map(([a, b, n]) => [n, sum(Array.from({ length: b - a }, (_, i) => hours[(a + i) % 24]), x => x)]);
      kv([['Son 1 yılda koşu saatleri', slot.filter(x => x[1]).map(x => x[0] + ' ' + pct(x[1] / y1n)).join(', ')], ['Haftanın günleri', ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((n, i) => n + ' ' + wd[i]).join(', ')]]);
    }

    /* ---------- 7. Aerobik gelişim ---------- */
    const H = ctx.hrTrend;
    h1('Aerobik gelişim');
    const efM = new Map(); for (const r of A.withHr.filter(r => r.t > now - 365 * DAY)) { const d = new Date(C.dayStart(r.t)), k = d.getFullYear() * 12 + d.getMonth(); if (!efM.has(k)) efM.set(k, []); efM.get(k).push(r.v * 60 / A.perf[r.id].hr); }
    if (H) {
      const zs = H.zones;
      tbl(['Ay sonu', 'Nabızlı koşu', 'Verimlilik (m/atım)', ...zs.map(x => x.name + ' temposunda (' + pace(x.v) + ') beklenen nabız')], H.rows.slice().reverse().map((r, i) => { const d = new Date(r.t - DAY / 2), e = efM.get(d.getFullYear() * 12 + d.getMonth()); return [i ? mEnd(r.t) : 'Bugün', String(r.n), e ? num(e.reduce((a, b) => a + b, 0) / e.length, 2) : '–', ...zs.map((x, i) => r.hr[i] != null ? num(r.hr[i]) : '–')]; }),
        { w: [2, 1.5, 2, ...zs.map(() => 2.4)], al: ['l', 'r', 'r', ...zs.map(() => 'r')] });
      p('Her ay sonunda o güne kadarki verinle kurulan nabız–hız modelinin, bugünkü bölge tempolarında beklediği nabız. Düşüyorsa aynı tempoyu daha düşük nabızla koşuyorsun (aerobik gelişim). Verimlilik: hız ÷ nabız, ayın nabızlı koşularının ortalaması.', 'mute');
      const say = C.hrTrendSay(A, H.main); if (say && say.text) p(say.text);
    } else p('Nabız–hız modeli için en az 6 nabızlı koşu gerekiyor.', 'mute');
    const ec = ctx.easyCheck;
    if (ec && ec.n) p('Kolay tempo tahmininin ileri sınaması: kolay nabızlı ' + ec.n + ' koşuda, önceki 180 günün modeli tempoyu ortalama ' + num(ec.mae) + ' sn/km saptı (model ' + (ec.bias > 0 ? 'yavaş' : 'hızlı') + ' tarafta, ' + num(Math.abs(ec.bias)) + ' sn/km).');
    const dr = runs.filter(r => r.t > now - 365 * DAY && dec[r.id] && dec[r.id].s && dec[r.id].p != null);
    if (dr.length) {
      h2('Uzun ve sabit tempolu koşularda nabız kayması');
      tbl(['Tarih', 'km', 'Süre', 'Tempo', 'Nabız', 'Kayma (Pa:HR)', 'İkinci yarı'], dr.slice(-12).reverse().map(r => { const q = dec[r.id]; return [dt(r.t), num(r.dist / 1000, 1), dur(r.time), pace(vRaw(r)), num(hrRaw(r)), sgn(q.p * 100, 1) + '%', q.h != null ? sgn(q.h * 100, 1) + '%' : '–']; }), { w: [3, 1.2, 1.5, 1.5, 1.3, 2, 1.8], al: ['l', 'r', 'r', 'r', 'r', 'r', 'r'] });
      p('Kayma: koşunun ikinci yarısında hız başına nabzın ilk yarıya göre artışı (Friel, %5 altı iyi aerobik dayanıklılık). İkinci yarı: ikinci yarının süresi ilk yarıdan yüzde kaç uzun (eksi = negatif split).', 'mute');
    }

    /* ---------- 8. Toparlanma ---------- */
    const W = well && well.days && well.days.length ? well.days.slice().sort((a, b) => a.d < b.d ? -1 : 1) : null, R = A.rec;
    h1('Toparlanma ve ara');
    if (W) {
      const td = new Date(now).toLocaleDateString('sv-SE'), win = n => { const from = new Date(now - n * DAY).toLocaleDateString('sv-SE'); return W.filter(x => x.d > from && x.d < td); };
      const av = (a, k) => { const v = a.map(x => x[k]).filter(x => x > 0); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
      const row = (n, k, f) => [n, ...[7, 30, 90].map(w => { const v = av(win(w), k); return v == null ? '–' : f(v); })];
      tbl(['Saat verisi', 'Son 7 gün', 'Son 30 gün', 'Son 90 gün'], [row('Dinlenik nabız (atım/dk)', 'rhr', v => num(v, 1)), row('HRV, gece ortalaması (ms)', 'hrv', v => num(v)), row('Uyku (saat)', 'sl', v => C.hm(v)), row('Uyku puanı', 'ss', v => num(v)), row('Uykuda ortalama nabız', 'shr', v => num(v, 1))].filter(r => r.slice(1).some(x => x !== '–')), { w: [3.5, 2, 2, 2], al: ['l', 'r', 'r', 'r'] });
      if (R) {
        p([R.flags && R.flags.length ? 'Bugün dikkat: ' + R.flags.join(', ') + '.' : 'Bugün toparlanma göstergelerinde uyarı yok.', R.rhr && R.rhr.base != null ? 'Dinlenik nabız normali (önceki 8–60 gün) ' + num(R.rhr.base, 1) + '.' : '', R.resp && R.resp.rt != null ? 'Kişisel toparlanma süresi: sert koşudan sonra dinlenik nabız yaklaşık ' + R.resp.rt + ' günde normale dönüyor.' : '', R.sleep && R.sleep.debt ? 'Uyku borcu (8 saate göre, 7 günlük zaman sabitiyle birikimli) ' + num(Math.max(0, R.sleep.debt.now)) + ' saat; her gece 7 saat uyuyanda 7,5, 6 saat uyuyanda 15 olur.' : '', R.sleep && R.sleep.reg && R.sleep.reg.sd != null ? 'Gece uykusunun oynaması (son 60 gecenin standart sapması) ' + num(R.sleep.reg.sd) + ' dakika.' : '', R.late && R.late.sig ? 'Akşam koşusu bir saat geç bitince o gecenin uykusu ' + sgn(R.late.b) + ' dakika değişiyor (' + R.late.nE + ' koşu).' : '', R.dose && R.dose.sig && R.dose.b < 0 ? 'Bir saat az uyku, ertesi gün dinlenik nabızda ' + sgn(-R.dose.b, 1) + ' atım.' : '', R.hrv && R.hrv.base != null ? 'HRV (gece ortalaması, elle girildi) normali ' + Math.round(R.hrv.base) + ' ms, normal aralık ' + Math.round(R.hrv.lo) + '–' + Math.round(R.hrv.hi) + ' ms' + (R.hrv.r7 != null ? ', son ' + R.hrv.n7 + ' gecenin ortalaması ' + Math.round(R.hrv.r7) + ' ms (' + (R.hrv.st7 === -1 ? 'aralığın altında' : R.hrv.st7 === 1 ? 'aralığın üstünde' : 'aralıkta') + ')' : '') + '.' : '', R.hrvResp && R.hrvResp.rt != null && !R.hrvResp.missing ? 'Sert koşudan sonra HRV yaklaşık ' + R.hrvResp.rt + ' günde normale dönüyor.' : ''].filter(Boolean).join(' '));
        if (R.rhr && R.rhr.series && R.rhr.series.length > 5) chart({ title: 'Dinlenik nabız, son 90 gün (nokta: sabah değeri, çizgi: 7 günlük ortalama)', kind: 'line', series: [{ pts: R.rhr.series.map(x => ({ x: x.t, y: x.v })), col: 'ink2', dots: true, only: true }, { pts: R.rhr.series.filter(x => x.r7 != null).map(x => ({ x: x.t, y: x.r7 })), col: 'data' }], yf: v => num(v), xf: dS });
        if (R.hrv && R.hrv.series && R.hrv.series.length > 5) chart({ title: 'HRV, son 90 gün (nokta: gece ortalaması, çizgi: 7 gecelik ortalama; ms)', kind: 'line', series: [{ pts: R.hrv.series.map(x => ({ x: x.t, y: x.v })), col: 'ink2', dots: true, only: true }, { pts: R.hrv.series.filter(x => x.r7 != null).map(x => ({ x: x.t, y: x.r7 })), col: 'data' }], yf: v => num(v), xf: dS });
        if (R.sleep && R.sleep.series && R.sleep.series.length > 5) chart({ title: 'Uyku, son 60 gece (saat; kesikli çizgi 7 saat)', kind: 'bar', series: [{ pts: R.sleep.series.map(x => ({ x: x.t, y: x.v })), col: 'data', low: C.SLEEP_LOW }], ref: 7, yf: v => num(v), xf: dS, y0: true });
      }
    } else p('Saat verisi (uyku, dinlenik nabız) bağlı değil; toparlanma yalnız antrenman yükünden okunuyor.', 'mute');
    const gaps = []; for (let i = 1; i < runs.length; i++) { const g = Math.round((C.dayStart(runs[i].t) - C.dayStart(runs[i - 1].t)) / DAY); if (g >= 7 && runs[i].t > now - 365 * DAY) gaps.push([runs[i - 1].t, runs[i].t, g]); }
    const gNow = last ? Math.round((C.dayStart(now) - C.dayStart(last.t)) / DAY) : null;
    h2('Aralar (son 1 yıl, 7 gün ve üstü)');
    if (gaps.length) tbl(['Son koşu', 'Dönüş', 'Gün'], gaps.reverse().map(g => [dt(g[0]), dt(g[1]), String(g[2])]), { w: [3, 3, 1], al: ['l', 'l', 'r'] });
    p((gNow != null ? 'Son koşudan bu yana ' + gNow + ' gün geçti. ' : '') + (gaps.length ? 'Son bir yılda ' + gaps.length + ' kez en az bir hafta ara verildi.' : 'Son bir yılda bir haftayı aşan ara yok.') + (ctx.gap && ctx.gap.DT && ctx.gap.DT.fit ? ' Kişisel ara etkisi: aradan sonraki koşularda aynı tempodaki nabız farkı ara süresiyle ' + (ctx.gap.DT.sig ? 'anlamlı biçimde değişiyor (ara iki katına çıkınca ~' + num(ctx.gap.DT.perDbl, 1) + ' atım).' : 'belirgin bir ilişki göstermiyor (' + ctx.gap.DT.fit.n + ' koşu).') : ''));

    /* ---------- 9. Plan ---------- */
    h1('Bugün ve bu hafta');
    const w = ctx.coach, WP = ctx.weekPlan;
    if (w) { out.push({ dl: ['Bugünün önerisi: ' + w.type, w.text] }); if (w.why) out.push({ dl: ['Gerekçe', (w.sebep ? w.sebep + ' ' : '') + w.why] }); }
    if (WP) {
      p('Haftalık hedef ' + num(WP.targetKm, 1) + ' km, ' + WP.n + ' koşu (son 4 haftanın ortancası ' + num(WP.k4, 1) + ' km). ' + (WP.lim && WP.lim.why && WP.lim.why.length ? 'Bu hafta sert koşu yok: ' + WP.lim.why.join(', ') + '.' : ''));
      tbl(['Koşu', 'Tür', 'Plan', 'Durum'], C.planView(WP, w).map((s, i) => [String(i + 1), s.name, s.text, s.done ? 'yapıldı, ' + dS(s.done.t) : s.opt ? 'isteğe bağlı' : '']), { w: [0.8, 1.6, 7, 2], al: ['r', 'l', 'l', 'l'] });
    }
    if (ctx.race) {
      const rp = ctx.race;
      h2('Hedef yarış planı');
      p(rp.nm[0].toLocaleUpperCase('tr') + rp.nm.slice(1) + ', ' + rp.days + ' gün sonra.' + (rp.pred > 0 ? ' Bugünkü tahmin ' + dur(rp.pred) + '.' : ''));
      if (rp.weeks) tbl(['Hafta', 'Başlangıç', 'Evre', 'km', 'Koşular'], rp.weeks.map(x => [String(x.i), dS(x.t), x.ph, num(x.targetKm, 1), x.sessions + ' koşu' + (x.long ? ', uzun ' + num(x.long, 1) + ' km' : '') + '. ' + x.key]), { w: [1, 1.6, 1.6, 1, 8], al: ['r', 'l', 'l', 'r', 'l'], small: true });
    }
    if (ctx.insights && ctx.insights.length) { h2('Gözlemler (uygulama)'); for (const i of ctx.insights) p(i.k + ': ' + i.t); }

    /* ---------- 10. Son 12 hafta koşu günlüğü ---------- */
    h1('Son 12 haftanın koşuları');
    const recent = runs.filter(r => C.dayStart(r.t) >= wsNow - 11 * WEEK).reverse();
    if (recent.length) tbl(['Tarih', 'Saat', 'Tür', 'km', 'Süre', 'Tempo', 'Nabız ort.', 'Nabız maks.', '%LTHR', 'Yük', 'Kadans', 'Hava', 'Efor (1–10)'], recent.map(r => {
      const c = cls(r), q = dec[r.id], j = J['run' + r.id] || {}, wx = r.wx;
      return [dt(r.t, { day: 'numeric', month: 'short', weekday: 'short' }), new Date(r.t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }), c.name, num(r.dist / 1000, 1), dur(r.time), pace(vRaw(r)), num(hrRaw(r)), num(mxRaw(r)), hrRaw(r) ? Math.round(hrRaw(r) / A.lthr * 100) + '' : '–', loadS(r), r.cad ? num(r.cad) : '–',
        wx && Number.isFinite(wx.temperature) ? num(wx.temperature) + ' °C' + (wx.wind_speed != null ? ', ' + num(wx.wind_speed * 3.6) + ' km/sa' : '') : '–', (j.effort || '') + (j.reason ? (j.effort ? ', ' : '') + (REASON[j.reason] || j.reason) : '') + (q && q.e && q.e.length ? '' : '')];
    }), { w: [2.3, 1, 1.9, 1, 1.4, 1.2, 1.2, 1.2, 1, 0.9, 1.1, 2.2, 1.5], al: ['l', 'r', 'l', 'r', 'r', 'r', 'r', 'r', 'r', 'r', 'r', 'r', 'l'], small: true });
    else p('Son 12 haftada koşu yok.', 'mute');
    p('Tempo ve nabız ortalaması saatin kaydı (koşu içi duraklama ve parazit ayıklanmadan). Hava: o saatin kaydı (sıcaklık, rüzgâr). Efor: sporcunun uygulamaya girdiği puan ve not.', 'mute');

    /* ---------- Ek A: bütün koşular ---------- */
    h1('Ek A: Bütün koşular');
    tbl(['Tarih', 'Tür', 'km', 'Süre', 'Tempo', 'Nabız ort.', 'Nabız maks.', 'Yük', 'Yükseliş (m)'], runs.slice().reverse().map(r => [dY(r.t) + ' ' + new Date(r.t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }), cls(r).name, num(r.dist / 1000, 2), dur(r.time), pace(vRaw(r)), num(hrRaw(r)), num(mxRaw(r)), loadS(r), r.elev != null ? num(r.elev) : '–']),
      { w: [2.4, 2, 1.1, 1.3, 1.2, 1.2, 1.2, 0.9, 1.4], al: ['l', 'l', 'r', 'r', 'r', 'r', 'r', 'r', 'r'], small: true });

    /* ---------- Ek B: yöntemler ---------- */
    h1('Ek B: Yöntemler ve tanımlar');
    for (const [k, t] of [
      ['Veri', 'Koşular ve koşu nabzı Strava\'dan (saatin kaydı). Hava kaydı Open-Meteo arşivinden, koşunun saatine göre. Uyku, dinlenik nabız ve HRV Huawei saatinden Intervals.icu üzerinden. Koşu içi kısa hızlanma, duraklama ve nabız paraziti akış verisinden ayıklanıp modele ve bölge hesabına öyle girer; yük (TRIMP) ham nabızla hesaplanır.'],
      ['Antrenman günü', 'Gün gece yarısı değil, 04:00\'te değişir; o saatte uygulama hâlâ kullanılıyorsa uyku başlayana kadar, en geç 12:00\'ye kadar sürer. Uyumadan yapılan koşu önceki güne sayılır. Hafta pazartesi başlar.'],
      ['VDOT', 'Daniels & Gilbert (1979) oksijen maliyeti ve sürdürülebilir %VO2max denklemleri; son 120 günün 1 mil ve üzeri en iyi eforlarının en yükseği (üç efordan azsa 365 gün). Laboratuvar VO2max\'ı değil, koşudaki karşılığı.'],
      ['Kritik hız ve eşik temposu', '2–30 dakikalık en iyi eforlara doğrusal mesafe–zaman modeli (Monod & Scherrer 1965; Jones ve ark. 2019). Laktat eşiği hızı (MLSS) kritik hızın %95\'i (Pringle & Jones 2002).'],
      ['Eşik nabzı (LTHR)', 'Kişisel nabız–hız regresyonunda MLSS hızına karşılık gelen nabız ile Friel saha penceresinin (30 dk+ sert koşunun 10.–30. dakikası, akış verisinden; yoksa en sert 25–70 dk koşunun ortalaması) ortalaması. Maksimum nabzın 3 atım altıyla sınırlı.'],
      ['Nabız bölgeleri', 'Friel %LTHR: Z1 < %85, Z2 %85–89, Z3 %90–94, Z4 %95–99, Z5a %100–102, Z5b %103–106, Z5c > %106. Kolay koşu sınırı Z2 üstü.'],
      ['Nabız–hız modeli', 'Son 180 günün (yetersizse 365) 15 dakikadan uzun nabızlı koşularında ortalama nabız ile ortalama hız arasında doğrusal regresyon; sıcaklık terimi yalnız çapraz doğrulamada hatayı düşürüyorsa kullanılır. Kişisel kolay tempo ve bölge tempoları bu modelden okunur.'],
      ['Antrenman yükü', 'Banister TRIMP (cinsiyete göre katsayı), 30 saniyelik nabız parçalarından toplanır ve eşik nabzında 1 saat = 100 olacak şekilde ölçeklenir (hrTSS ile aynı ölçek). Nabzı olmayan koşuda nabız modelden tahmin edilir.'],
      ['CTL, ATL, TSB', 'Kondisyon (CTL) günlük yükün 42 günlük, yorgunluk (ATL) 7 günlük üstel ortalaması; form (TSB) = CTL − ATL (Coggan). Akut/kronik oran ATL ÷ CTL.'],
      ['Monotonluk', 'Foster (1998): haftalık günlük yük ortalaması ÷ standart sapması; zorlanma = haftalık yük × monotonluk.'],
      ['Yaş derecesi', 'WMA 2025 yol koşusu tabloları (Alan Jones); yaş yalnız doğum yılından, ±1 yıl.'],
      ['Ara etkisi', 'Literatür: plazma hacmi ve nabız (Coyle 1984, 1986; Houmard 1992; Mujika & Padilla 2000). Kişisel etki: aradan sonraki koşularda aynı tempodaki nabzın modelden sapması ara süresinin logaritmasına göre.'],
      ['Sınırlar', 'Yarış tahmini ve hazırlık oranları tahmindir. Nabız göğüs bandıyla ölçülmüşse güvenilirdir; bilek ölçümünde koşu başı sapmaları olabilir. Rüzgâr etkisi kişisel veriyle doğrulanamadı.']
    ]) { out.push({ dl: [k, t] }); }
    return out;
  }

  /* ---------------- PDF ---------------- */
  // fonts: {plex: base64, plexB: base64, baslik: base64}. Dönüş: Uint8Array
  const COL = { ink: [22, 33, 42], ink2: [87, 97, 106], brand: [242, 176, 86], data: [20, 106, 146], hr: [192, 60, 6], good: [44, 110, 76], bad: [176, 36, 42], rule: [205, 213, 217], zebra: [244, 246, 246] };
  function pdf(blocks, jsPDF, fonts) {
    const d = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    d.addFileToVFS('plex.ttf', fonts.plex); d.addFont('plex.ttf', 'plex', 'normal');
    d.addFileToVFS('plexB.ttf', fonts.plexB); d.addFont('plexB.ttf', 'plex', 'bold');
    d.addFileToVFS('baslik.ttf', fonts.baslik); d.addFont('baslik.ttf', 'baslik', 'normal');
    const PW = 210, PH = 297, L = 14, Rm = 14, TOP = 16, BOT = 16, CW = PW - L - Rm, MM = 0.3528;
    let y = TOP, head = '';
    const col = (c, k = 'Text') => d['set' + k + 'Color'](...COL[c]);
    const font = (f, s, sz) => { d.setFont(f, s); d.setFontSize(sz); };
    const lh = sz => sz * MM * 1.32;
    const page = () => { d.addPage(); y = TOP; };
    const room = h => { if (y + h > PH - BOT) { page(); return true; } return false; };
    const para = (t, sz = 9.5, style = 'normal', c = 'ink', x = L, w = CW) => {
      font('plex', style, sz); col(c); const ls = d.splitTextToSize(t, w), h = lh(sz);
      for (const ln of ls) { room(h); d.text(ln, x, y + h * 0.78); y += h; }
    };
    function table(T) {
      const sz = T.small ? 7.2 : 8.3, h = lh(sz), pad = 1.1, ws = T.w || T.head.map(() => 1), tw = ws.reduce((a, b) => a + b, 0), cw = ws.map(x => x / tw * CW), al = T.al || [];
      const wrap = (row, bold) => { font('plex', bold ? 'bold' : 'normal', sz); return row.map((c, i) => d.splitTextToSize(String(c == null ? '' : c), cw[i] - 2 * pad)); };
      const draw = (cells, bold, bg) => {
        const n = Math.max(...cells.map(c => c.length)), rh = n * h + 2 * pad;
        if (room(rh) && T.head && !bold) drawHead();
        if (bg) { col(bg, 'Fill'); d.rect(L, y, CW, rh, 'F'); }
        font('plex', bold ? 'bold' : 'normal', sz); col(bold ? 'ink' : 'ink');
        let x = L; cells.forEach((ls, i) => { ls.forEach((ln, k) => { const ty = y + pad + h * k + h * 0.78; if (al[i] === 'r') d.text(ln, x + cw[i] - pad, ty, { align: 'right' }); else d.text(ln, x + pad, ty); }); x += cw[i]; });
        y += rh; if (bold) { col('ink', 'Draw'); d.setLineWidth(0.3); d.line(L, y, L + CW, y); }
      };
      const hc = T.head && wrap(T.head, true), drawHead = () => draw(hc, true, null);
      room(h * 3 + 6); if (hc) drawHead();
      T.rows.forEach((r, i) => draw(wrap(r, false), false, i % 2 ? 'zebra' : null));
      col('rule', 'Draw'); d.setLineWidth(0.2); d.line(L, y, L + CW, y); y += 3;
    }
    function kvs(rows) {
      // iki sütun: etiket (soluk) + değer (kalın)
      const sz = 8.6, h = lh(sz), cw = CW / 2, lw = cw * 0.46;
      for (let i = 0; i < rows.length; i += 2) {
        const pair = rows.slice(i, i + 2).map(([k, v]) => { font('plex', 'normal', sz); const a = d.splitTextToSize(k, lw - 2); font('plex', 'bold', sz); const b = d.splitTextToSize(String(v), cw - lw - 3); return [a, b]; });
        const n = Math.max(...pair.map(([a, b]) => Math.max(a.length, b.length))), rh = n * h + 1.6;
        room(rh);
        pair.forEach(([a, b], j) => { const x = L + j * cw; font('plex', 'normal', sz); col('ink2'); a.forEach((t, k) => d.text(t, x, y + 0.8 + h * k + h * 0.78)); font('plex', 'bold', sz); col('ink'); b.forEach((t, k) => d.text(t, x + lw, y + 0.8 + h * k + h * 0.78)); });
        y += rh; col('rule', 'Draw'); d.setLineWidth(0.1); d.line(L, y, L + CW, y);
      }
      y += 3;
    }
    function chart(c) {
      const H = 46, tH = lh(8.6) + 1, lg = c.series.some(s => s.name) ? 5 : 0; room(H + tH + lg + 10);
      font('plex', 'bold', 8.6); col('ink'); d.text(c.title, L, y + lh(8.6) * 0.78); y += tH + 1;
      const pts = c.series.flatMap(s => s.pts).filter(p => Number.isFinite(p.y));
      if (!pts.length) return;
      let y0 = Math.min(...pts.map(p => p.y), c.ref != null ? c.ref : Infinity), y1 = Math.max(...pts.map(p => p.y), c.ref != null ? c.ref : -Infinity);
      if (c.kind === 'bar' || c.y0) y0 = Math.min(0, y0); if (c.zero) { y0 = Math.min(0, y0); y1 = Math.max(0, y1); }
      const span = y1 - y0 || 1; y0 -= c.kind === 'bar' || c.y0 ? 0 : span * 0.08; y1 += span * 0.08;
      const xs = pts.map(p => p.x), x0 = Math.min(...xs), x1 = Math.max(...xs), ax = L + 11, aw = CW - 13, top = y, bot = y + H;
      const bw = c.kind === 'bar' ? aw / c.series[0].pts.length : 0;
      const X = x => c.kind === 'bar' ? ax + (c.series[0].pts.findIndex(p => p.x === x) + 0.5) * bw : ax + (x1 > x0 ? (x - x0) / (x1 - x0) : 0.5) * aw, Y = v => bot - (v - y0) / (y1 - y0) * H;
      // ızgara ve eksen yazıları
      const step = (() => { const raw = (y1 - y0) / 4, m = 10 ** Math.floor(Math.log10(raw)), f = raw / m; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * m; })();
      font('plex', 'normal', 6.8); d.setLineWidth(0.1);
      for (let v = Math.ceil(y0 / step) * step; v <= y1 + 1e-9; v += step) { col(Math.abs(v) < 1e-9 && c.zero ? 'ink2' : 'rule', 'Draw'); d.line(ax, Y(v), ax + aw, Y(v)); col('ink2'); d.text(c.yf(v), ax - 1.5, Y(v) + 0.9, { align: 'right' }); }
      if (c.ref != null) { col('ink2', 'Draw'); d.setLineDashPattern([1, 1], 0); d.line(ax, Y(c.ref), ax + aw, Y(c.ref)); d.setLineDashPattern([], 0); }
      // x yazıları: en çok 6
      const xt = c.kind === 'bar' ? c.series[0].pts.map(p => p.x) : (() => { const a = []; for (let i = 0; i <= 5; i++) a.push(x0 + (x1 - x0) * i / 5); return a; })();
      const every = Math.max(1, Math.ceil(xt.length / 6)); col('ink2');
      xt.forEach((x, i) => { if (i % every === 0 || (c.kind === 'bar' && i === xt.length - 1 && (xt.length - 1) % every > every / 2)) d.text(c.xf(x), X(x), bot + 3.4, { align: 'center' }); });
      for (const s of c.series) {
        const ps = s.pts.filter(p => Number.isFinite(p.y));
        if (c.kind === 'bar') { for (const p of ps) { col(s.low != null && p.y < s.low ? 'bad' : c.cur && p === ps[ps.length - 1] ? 'brand' : s.col, 'Fill'); const yy = Y(Math.max(0, p.y)), hh = Math.abs(Y(p.y) - Y(0)); if (hh > 0.05) d.rect(X(p.x) - bw * 0.36, yy, bw * 0.72, hh, 'F'); } continue; }
        col(s.col, 'Draw'); col(s.col, 'Fill'); d.setLineWidth(0.45); if (s.dash) d.setLineDashPattern([1.2, 0.9], 0);
        if (!s.only) for (let i = 1; i < ps.length; i++) d.line(X(ps[i - 1].x), Y(ps[i - 1].y), X(ps[i].x), Y(ps[i].y));
        d.setLineDashPattern([], 0);
        if (s.dots || s.only) for (const p of ps) d.circle(X(p.x), Y(p.y), s.only ? 0.55 : 0.65, 'F');
      }
      y = bot + 5;
      if (lg) { let x = ax; font('plex', 'normal', 7.2); for (const s of c.series.filter(s => s.name)) { col(s.col, 'Draw'); d.setLineWidth(0.6); if (s.dash) d.setLineDashPattern([1.2, 0.9], 0); d.line(x, y + 1.2, x + 5, y + 1.2); d.setLineDashPattern([], 0); col('ink'); d.text(s.name, x + 6.5, y + 2.2); x += 9 + d.getTextWidth(s.name) + 4; } y += lg; }
      y += 3;
    }
    let first = true;
    blocks.forEach((b, bi) => {
      if (b.title) {
        font('baslik', 'normal', 27); col('ink'); d.text(b.title, L, y + 9); y += 13;
        col('brand', 'Fill'); d.rect(L, y, 24, 0.7, 'F'); y += 4.5;
        if (b.sub) para(b.sub, 9.5, 'bold', 'ink2'); y += 2; head = b.sub || ''; return;
      }
      if (b.h === 1) {
        if (!first) { if (y > TOP + (PH - TOP - BOT) * 0.62) page(); else y += 5; }
        first = false; room(24);
        font('baslik', 'normal', 15); col('ink'); d.text(b.t, L, y + 6); y += 8.2;
        col('rule', 'Fill'); d.rect(L, y, CW, 0.3, 'F'); y += 3.5; return;
      }
      if (b.h === 2) { const nx = blocks[bi + 1] || {}; room(nx.chart ? 72 : nx.tbl ? 26 : 18); y += 2; font('plex', 'bold', 10.5); col('ink'); d.text(b.t, L, y + lh(10.5) * 0.78); y += lh(10.5) + 1.5; return; }
      if (b.p) { para(b.p, b.s === 'mute' ? 8.2 : 9.5, 'normal', b.s === 'mute' ? 'ink2' : 'ink'); y += 2; return; }
      if (b.kv) { kvs(b.kv); return; }
      if (b.tbl) { table(b.tbl); return; }
      if (b.chart) { chart(b.chart); return; }
      if (b.dl) { room(12); para(b.dl[0], 9, 'bold'); para(b.dl[1], 8.6, 'normal', 'ink'); y += 2; }
    });
    // alt bilgi: her sayfada başlık + sayfa numarası
    const n = d.getNumberOfPages();
    for (let i = 1; i <= n; i++) { d.setPage(i); font('plex', 'normal', 7); col('ink2'); d.text('K.A.U koşu raporu' + (head ? ' · ' + head : ''), L, PH - 8); d.text(i + ' / ' + n, PW - Rm, PH - 8, { align: 'right' }); }
    return new Uint8Array(d.output('arraybuffer'));
  }

  const api = { build, pdf };
  if (typeof module !== 'undefined') module.exports = api; else root.REPORT = api;
})(this);

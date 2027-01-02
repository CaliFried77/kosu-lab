// Koşu raporu (PDF): koşucuyu bir antrenöre, bir arkadaşa ya da yapay zekâya tanıtan rapor. Okuyan koşucu değildir: metinler ondan üçüncü kişi olarak söz eder.
// build(ctx) içeriği bloklar hâlinde kurar (saf; Node'da sınanır), gorsel() resimleri hazırlar (tarayıcı), pdf(bloklar, jsPDF, yazı tipleri, resimler) sayfaya döker.
// Sayılar ekrandakiyle aynı fonksiyonlardan gelir (COACH, RM); rapor yeni bir hesap uydurmaz, yalnız haftalık/aylık toplar.
(function (root) {
  const C = root.COACH || require('./coach.js'), RM = root.RM || require('./model.js'), INC = root.INCELEME || require('./inceleme.js');
  const DAY = 864e5, WEEK = 7 * DAY, GUN = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  const num = (x, d = 0) => x == null || !Number.isFinite(+x) ? '–' : (Math.abs(+x) < 0.5 / 10 ** d ? 0 : +x).toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−');
  const sgn = (x, d = 0) => x == null || !Number.isFinite(x) ? '–' : (Math.round(x * 10 ** d) > 0 ? '+' : Math.round(x * 10 ** d) < 0 ? '−' : '') + num(Math.abs(x), d);
  const pace = v => v > 0 ? C.fmtPace(1000 / v) : '–'; // m/sn → dk:sn (km başına)
  const dur = s => s > 0 ? C.fmtT(s) : '–';
  const hrs = s => num(s / 3600, 1);
  const dt = (t, o) => new Date(t).toLocaleDateString('tr-TR', o || { day: 'numeric', month: 'long', year: 'numeric' });
  const dS = t => dt(t, { day: 'numeric', month: 'short' }), dY = t => dt(t, { day: '2-digit', month: '2-digit', year: '2-digit' }), mon = t => dt(t, { month: 'short', year: 'numeric' }), ayS = t => dt(t, { month: 'short' });
  const yuz = (x, d = 1) => x == null || !Number.isFinite(x) ? '–' : sgn(x * 100, d).replace(/^([+−]?)/, '$1%'); // −%0,9
  const pct = x => x == null || !Number.isFinite(x) ? '–' : '%' + Math.round(x * 100);
  const KN = { FastestMile: '1 mil', Fastest3k: '3K', Fastest2Mile: '2 mil', Fastest5k: '5K', Fastest10k: '10K', Fastest15k: '15K', Fastest10Mile: '10 mil', Fastest20k: '20K', FastestHalfMarathon: 'Yarı maraton', Fastest30k: '30K', FastestMarathon: 'Maraton', Fastest400: '400 m', Fastest1k: '1K' };
  const REASON = { hill: 'yokuş', wind: 'rüzgâr', heat: 'sıcak', sleep: 'uykusuzluk', stop: 'mola', race: 'yarış', food: 'az yemek', full: 'tok karnına koşmak', stitch: 'yan sancısı', uydum: 'yanındakine uymak', tired: 'yorgunluk', pace: 'hızlı başlangıç' };
  const AYDAN = ['ocaktan', 'şubattan', 'marttan', 'nisandan', 'mayıstan', 'hazirandan', 'temmuzdan', 'ağustostan', 'eylülden', 'ekimden', 'kasımdan', 'aralıktan'];
  // 2025 → 2025'te, 2026 → 2026'da
  const yilda = y => y + "'" + (y % 10 ? ['de', 'de', 'te', 'te', 'te', 'da', 'de', 'de', 'da'][y % 10 - 1] : ['da', 'de', 'da', 'ta', 'de', 'ta', 'te', 'de', 'da'][y / 10 % 10 - 1] || 'de');
  // Kerem → Kerem'in, Ayşe → Ayşe'nin
  const gen = ad => { const u = [...ad.toLocaleLowerCase('tr')].filter(c => 'aeıioöuüâî'.includes(c)).pop() || 'e', i = { a: 'ı', ı: 'ı', â: 'ı', o: 'u', u: 'u', ö: 'ü', ü: 'ü' }[u] || 'i'; return ad + "'" + ('aeıioöuüâî'.includes(ad.slice(-1).toLocaleLowerCase('tr')) ? 'n' : '') + i + 'n'; };

  // ctx: {A, S, st, well, prof, cl, kg, kilo, defter, memo, hepsi}; gerisi burada aynı COACH fonksiyonlarıyla hesaplanır
  function extras(ctx) {
    const { A, S = {}, st } = ctx, g = S.goalD && S.goalT ? C.racePlan(A, +S.goalD, new Date(S.goalT + 'T09:00:00+03:00').getTime()) : null;
    return { coach: C.coach(A), weekPlan: C.weekPlan(A), race: g, bt: C.backtest({ runs: st.runs, perf: st.perf, dec: st.dec || {}, lt: st.lt || {} }, S, A), eff: C.effVO2(A), mono: C.monotony(A), ready: C.readiness(A), hrTrend: C.hrTrend(A), easyCheck: C.easyCheck(A), cad: C.cadence(A), gap: C.gapEff(A, A.now), ...ctx };
  }
  // Piramidin yorumu, koşucudan üçüncü kişi olarak söz eder: önce fazla büyüyen, sonra küçük kalan katlar, sonunda ne yapılacağı
  function pirYorum(G, PI) {
    const L = [1, -1].flatMap(y => G.et.flatMap((e, i) => e === y ? [PI.KAT[i] + ' katı ' + (y > 0 ? 'fazla büyümüş. ' : 'küçük kalmış. ') + PI.ETKI[i][y > 0 ? 0 : 1]] : [])), dk = PI.cevir(G);
    return (L.length ? L.join('\n') : 'Dört kat da dengede. Kolay dakikalar sert dakikaların yorgunluğunu taşıyor. Gelişmek için bu şekli koruyup haftalık süreyi yavaş yavaş artırmak yeter.') + (dk > 0 ? '\nHaftada yaklaşık ' + dk + ' dakikayı sert koşmak yerine kolay koşarsa katlar çizgiye yaklaşır, toplam süresini artırması gerekmez.' : '') + (G.T < 180 && G.et[1] > 0 ? '\nHaftada az koşan birinde tempo katının geniş olması olağandır.' : '');
  }
  function build(ctx) {
    ctx = extras(ctx);
    const { A, S = {}, st, well, prof, cl } = ctx, now = A.now, an = A.formAt(ctx.saat || now), out = []; // saat: raporun hazırlandığı an, Form göstergeyle aynı çıksın
    const P = st.perf || {}, dec = A.dec || {}, J = S.journal || {}, U = st.profile || {};
    const runs = A.runs; // eskiden yeniye, olay ayıklanmış hız (v0 = ham)
    const hrRaw = r => A.perf[r.id] && (A.perf[r.id].hr0 || A.perf[r.id].hr) || null, mxRaw = r => P[r.id] && P[r.id].mx || null, vRaw = r => r.v0 || r.v;
    const sayfa = (t, sub) => out.push({ page: t, sub }), h2 = (t, sub) => out.push({ h: 2, t, sub }), p = (t, s) => t && out.push({ p: t, s });
    const kv = rows => { rows = rows.filter(r => r && r[1] != null && r[1] !== '–'); if (rows.length) out.push({ kv: rows }); };
    const tbl = (head, rows, o = {}) => rows.length && out.push({ tbl: { head, rows, ...o } });
    const chart = c => out.push({ chart: c });
    const z = RM.hrZones(A.lthr), EZ = C.easyZone(A), cls = r => C.classify(r, A), tur = r => A.part[r.id] ? 'Ek kayıt' : cls(r).name; // ek kayıt: aynı antrenmanın kısa parçası (Koşular sayfasındaki ad)
    const load = r => A.loadOf(r), loadS = r => { const v = load(r); return v > 0 ? num(v) : '–'; };
    const wsNow = C.weekStart(now), gunB = r => C.dayStart(r.t);
    const inWeek = ws => runs.filter(r => { const d = gunB(r); return d >= ws && d < ws + WEEK; });
    const sum = (a, f) => a.reduce((s, x) => s + (f(x) || 0), 0), ort = a => a.length ? sum(a, x => x) / a.length : null, kmT = rs => sum(rs, r => r.dist) / 1000;
    const avgHr = rs => { const m = rs.filter(hrRaw), T = sum(m, r => r.time); return T ? sum(m, r => hrRaw(r) * r.time) / T : null; };
    const avgV = rs => { const T = sum(rs, r => r.time); return T ? sum(rs, r => r.dist) / T : null; };
    // zorluk: mixOf ile aynı sınırlar. 0 kolay, 1 orta, 2 sert, 3 nabız yok
    const zor = r => { const h = hrRaw(r); return !h ? 3 : h < RM.EASY_MAX * A.lthr ? 0 : h < 0.95 * A.lthr ? 1 : 2; };
    const ZORLUK = [['data', 'kolay'], ['orta', 'orta'], ['hr', 'sert'], ['yok', 'nabız ölçülmemiş']]; // sırası zor() ile aynı
    const yigin = rs => [0, 1, 2, 3].map(k => kmT(rs.filter(r => zor(r) === k)));
    const ad = (U.first_name || '').trim(), tam = [U.first_name, U.last_name].filter(Boolean).join(' ').trim(), kim = ad || 'Koşucu';
    const first = runs[0], last = runs[runs.length - 1];
    const be = from => Object.fromEntries(C.bestEfforts(runs, P, from, now).map(e => [e.k, e]));
    const b120 = be(now - 120 * DAY), b365 = be(now - 365 * DAY), bAll = be(0);
    const wk = []; for (let w = first ? C.weekStart(first.t) : wsNow; w <= wsNow; w = C.weekStart(w + 7.5 * DAY)) wk.push({ ws: w, rs: inWeek(w) });
    const bos = wk.slice(0, -1).filter(w => !w.rs.length).length, k4 = runs.filter(r => gunB(r) >= wsNow - 28 * DAY && gunB(r) < wsNow), k4km = kmT(k4) / 4, k4n = k4.filter(r => !A.part[r.id]).length / 4;
    const years = new Map(); for (const r of runs) { const y = new Date(gunB(r)).getFullYear(); if (!years.has(y)) years.set(y, []); years.get(y).push(r); }
    const yilOrt = y => { const rs = years.get(y); if (!rs) return null; return kmT(rs) / Math.max(1, (Math.min(now, new Date(y + 1, 0, 1).getTime()) - Math.max(first.t, new Date(y, 0, 1).getTime())) / WEEK); };
    const gNow = last ? Math.round((C.dayStart(now) - gunB(last)) / DAY) : null;
    const H = ctx.hrTrend, R = A.rec, W = well && well.days && well.days.length ? well.days.slice().sort((a, b) => a.d < b.d ? -1 : 1) : null;
    // son n gün, antrenman gününe göre: gece yarısından sonra ekrandaki "son 7 gün" ile aynı geceler. HRV ekrandaki gibi geometrik ortalama
    const gunS = n => new Date(C.ldayT(C.lday(now) - n) + DAY / 2).toLocaleDateString('sv-SE'), avW = (n, k) => { if (!W) return null; const from = gunS(n), td = gunS(0), v = W.filter(x => x.d > from && x.d <= td).map(x => x[k]).filter(x => x > 0); return k === 'hrv' ? (v.length ? Math.exp(ort(v.map(Math.log))) : null) : ort(v); };
    // aynı tempoda nabız: yılın en iyi ve en kötü ayından bugüne değişim
    const TR = (() => {
      if (!H || gNow > 60) return null; const q = H.rows.map(r => ({ t: r.t, y: r.hr[0] })).filter(x => x.y != null), b = q.pop(); if (!b || !q.length) return null;
      const r0 = Math.round, lo = q.reduce((a, x) => x.y <= a.y ? x : a), hi = q.reduce((a, x) => x.y >= a.y ? x : a), up = r0(b.y) - r0(lo.y), dn = r0(hi.y) - r0(b.y), v = pace(H.zones[0].v) + ' /km', dan = x => { const g = new Date(x.t - DAY / 2); return now - x.t > 300 * DAY ? dt(g, { month: 'long', year: 'numeric' }) + ' sonundan beri' : AYDAN[g.getMonth()] + ' beri'; };
      return up >= 3 && lo.t > hi.t || up >= 3 && dn < 3 ? { d: up, x: lo, v, dan: dan(lo) } : dn >= 3 ? { d: -dn, x: hi, v, dan: dan(hi) } : { d: 0, v, n: q.length };
    })();

    const tamYil = !!first && now - first.t > 300 * DAY; // kısa geçmişte "bir yıldır", "son dört ayda" denmez

    /* ---------- Kapak ---------- */
    out.push({ kapak: { ad: ad ? gen(ad) : '', aralik: first ? dt(first.t) + ' – ' + dt(now) : dt(now), nums: [[num(runs.length), 'koşu'], [num(kmT(runs)), 'kilometre'], ...['Fastest5k', 'Fastest10k', 'FastestHalfMarathon'].filter(k => bAll[k]).slice(0, 2).map(k => [dur(bAll[k].s), 'en iyi ' + (KN[k] === 'Yarı maraton' ? 'yarı maraton' : KN[k])])],
      p: 'Bu raporu K.A.U hazırladı. Uygulama ' + (ad ? gen(ad) : 'koşucunun') + ' bütün koşularını okur, hangi hızda nabzının kaç olduğunu onlardan öğrenir ve antrenmanını buna göre planlar.' }, alt: (ad ? gen(ad) + ' koşu' : 'Koşu') + ' raporu · ' + dt(now) });

    /* ---------- Antrenörler ---------- */
    sayfa('Antrenörleri ne diyor?', 'K.A.U\'da altı antrenör ' + (ad ? gen(ad) : 'koşucunun') + ' verisine ayrı ayrı bakar. Bu sayfada, onu ilk kez görecek bir antrenöre anlatıyorlar.');
    const s26 = wk.slice(-27, -1), b26 = s26.filter(w => !w.rs.length).length, duzenli = s26.length >= 8 && b26 <= s26.length * 0.1, pay = A.easyShare;
    const cum = (...a) => a.filter(Boolean).join(' ');
    out.push({ hoca: { kim: 'hoca', ad: 'Kheiron', is: 'Ana antrenör', soz: runs.length < 10 ? kim + ' henüz ' + runs.length + ' koşu kaydetti. Sağlam bir şey söylemek için birkaç hafta daha veri isterim.' : cum(
      duzenli ? kim + ' düzenli koşuyor' + (k4km < 20 ? ' ama haftalık kilometresi az.' : ', haftalık kilometresi de yerinde.') : b26 ? kim + ' aralıklı koşuyor, son ' + s26.length + ' haftanın ' + (b26 === s26.length ? 'hepsi' : b26 + ' tanesi') + ' boş geçti.' : kim + ' yolun başında, düzeni yeni oturuyor.',
      k4.length ? 'Son dört haftanın ortalaması ' + num(k4km, 1) + ' km, ' + (k4n >= 1 ? 'haftada ' + (k4n % 1 ? 'yaklaşık ' : '') + num(k4n) : 'toplam ' + num(k4n * 4)) + ' koşu.' : 'Son dört haftada hiç koşmadı.',
      gNow > 9 ? 'Şu an ' + gNow + ' gündür ara veriyor. Dönüşünü kısa ve kolay koşularla yaparım.' : +S.wkN && A.wkN > Math.round(k4n) ? 'Haftada ' + A.wkN + ' koşuyu hedefliyor. Hızından önce buna alışmasını isterim, eklediği koşu da kolay olsun.' : !+S.wkN && k4n < 3 ? 'Hızından önce hacmini büyütürüm: haftaya bir koşu daha, o da kolay.' : pay != null && pay < 0.6 ? 'Yeni bir tempo antrenmanından önce kolay koşuların payını büyütürüm. Şimdi süresinin yüzde ' + Math.round(pay * 100) + ' kadarı kolay.' : 'Bu düzeni bozmam, haftalık kilometreyi azar azar artırırım.') } });
    const y1 = new Date(C.dayStart(now)).getFullYear(), y0 = now - new Date(y1, 0, 1) > 60 * DAY ? y1 : y1 - 1, oy = yilOrt(y0), og = yilOrt(y0 - 1),
      eu = runs.reduce((m, r) => !m || r.dist > m.dist ? r : m, null), eu1 = runs.filter(r => r.t > now - 365 * DAY).reduce((m, r) => !m || r.dist > m.dist ? r : m, null), uz = [eu1, eu].find(r => r && r.dist >= 12000), ko = (kim, ad, is, soz, say, bir) => out.push({ ko: { kim, ad, is, soz, say, bir } });
    ko('yuk', 'Atlas', 'Yük', cum(
      wk.length < 9 ? 'Kayıtlar henüz ' + wk.length + ' hafta.' : bos === 0 ? wk.length + ' haftadır boş geçen haftası yok.' : bos === 1 ? wk.length + ' haftadan yalnız biri boş geçmiş.' : wk.length + ' haftanın ' + bos + ' tanesi boş geçmiş.',
      oy && og && Math.abs(oy / og - 1) >= 0.1 ? 'Haftalık ortalaması ' + yilda(y0 - 1) + ' ' + num(og, 1) + ' km iken ' + yilda(y0) + ' ' + num(oy, 1) + ' km olmuş.' : '',
      an.form < -10 ? 'Son haftaların yükü ağır, önce biraz dinlenmeli.' : !runs.length ? '' : !A.longest ? 'Son sekiz haftada hiç koşmamış, uzun koşuya kısa koşularla yeniden hazırlanmalı.' : A.longest < 12 && uz ? dt(uz.t, { month: 'long' }) + ' ' + yilda(new Date(uz.t).getFullYear()) + ' ' + num(uz.dist / 1000, 1) + ' km koşmuş ama son haftalarda o kadar uzağa gitmiyor. Uzun koşusu yavaş yavaş yeniden büyümeli.' : A.longest < 12 ? 'Uzun mesafeye henüz alışık değil, uzun koşusu yavaş yavaş büyümeli.' : 'Bacakları uzun koşuya alışık.'), num(A.longest, 1) + ' km', 'son 8 haftanın en uzun koşusu');
    const yeniR = ['Fastest5k', 'Fastest10k'].filter(k => bAll[k] && bAll[k].t > now - 120 * DAY).map(k => KN[k]);
    ko('gelisim', 'Atalanta', 'Gelişim', cum(
      yeniR.length && tamYil ? 'En iyi ' + yeniR.join(' ve ') + (yeniR.length > 1 ? ' sürelerini' : ' süresini') + ' son dört ayda koştu.' : bAll.Fastest5k ? 'En iyi 5K süresi ' + dur(bAll.Fastest5k.s) + ', tarihi ' + dt(bAll.Fastest5k.t) + '.' : '',
      !TR ? 'Aynı tempoda nabzının nasıl değiştiğini görmek için daha çok nabızlı koşu gerekiyor.' : TR.d > 0 ? 'Rahat temposunda ' + (yeniR.length ? 'ise ' : '') + 'nabzı ' + TR.dan + ' ' + TR.d + ' atım yükseldi.' + (yeniR.length && tamYil ? ' Hızı duruyor ama aerobik temeli biraz zayıflamış.' : ' Kolay ve düzenli koşular bunu geri çevirir.') : TR.d < 0 ? 'Rahat temposunda nabzı ' + TR.dan + ' ' + -TR.d + ' atım düştü, aerobik temeli güçleniyor.' : 'Rahat temposunda nabzı ' + (tamYil ? 'bir yıldır' : 'şimdiye kadar') + ' belirgin biçimde değişmedi.'),
      TR && TR.d ? sgn(TR.d) + ' atım' : A.V.v ? num(A.V.v, 1) : '–', TR && TR.d ? TR.dan + ', ' + TR.v + ' tempoda' : 'VDOT, yarış gücü');
    const s7 = avW(7, 'sl'), s30 = avW(30, 'sl'), sd = R && R.sleep && R.sleep.reg && R.sleep.reg.sd;
    ko('uyku', 'Hypnos', 'Uyku', s30 == null ? 'Uyku verisi bağlı değil, bu konuda söyleyecek sözüm yok.' : cum(
      s30 >= 7 ? 'Uyku süresi yeterli.' : s30 >= 6.5 ? 'Uyku süresi sınırda.' : 'Az uyuyor.', sd >= 60 ? (s30 >= 7 ? 'Ama geceleri' : 'Geceleri de') + ' birbirini tutmuyor, uyku süresi ortalama ' + num(sd) + ' dakika oynuyor.' : sd != null ? 'Geceleri birbirine yakın geçiyor.' : '', s7 ? 'Son yedi gecede ortalama ' + C.hm(s7) + ' uyudu.' : ''), s30 != null ? C.hm(s30) : '–', s30 != null ? 'son 30 gecenin ortalaması' : 'uyku verisi yok');
    const Hv = R && R.hrv && R.hrv.base != null && R.hrv.r7 != null ? R.hrv : null, rb = R && R.rhr && R.rhr.base, r7 = avW(7, 'rhr'), rUp = rb != null && r7 != null ? r7 - rb : null;
    ko('gece', 'Maat', 'HRV ve dinlenik nabız', !Hv && rUp == null ? 'HRV ve dinlenik nabız kaydı yok, toparlanmasını ancak yükünden okuyabilirim.' : cum(
      Hv ? 'HRV değeri bu hafta normal aralığının ' + (Hv.st7 === -1 ? 'altında, yani tam dinlenmiş değil.' : Hv.st7 === 1 ? 'üstünde.' : 'içinde.') : '', rUp != null ? rUp >= 2 ? 'Dinlenik nabzı normalinden ' + num(rUp) + ' atım yüksek.' : 'Dinlenik nabzında yükselme yok.' : '',
      (!Hv || Hv.st7 !== -1) && (rUp == null || rUp < 2) ? 'Dinlenmiş görünüyor.' : 'Birkaç gün hafif koşması iyi olur.'), Hv ? num(Hv.r7) + ' ms' : num(r7) + (r7 ? ' atım' : ''), Hv ? 'son 7 gece, normali ' + Math.round(Hv.lo) + ' ile ' + Math.round(Hv.hi) + ' arası' : r7 ? 'dinlenik nabız, son 7 gün' : 'veri yok');
    const ef = runs.filter(r => r.t > now - 60 * DAY && (J['run' + r.id] || {}).effort).slice(-1)[0], je = ef && J['run' + ef.id], agri = Object.keys(J).filter(k => /^day\d+$/.test(k) && +J[k].pain > 0 && +k.slice(3) > C.lday(now) - 60).length, yarim = ef && /yarım/i.test(cls(ef).name);
    ko('beden', 'Eir', 'Kendi söyledikleri', cum(
      ef ? dt(ef.t, { day: 'numeric', month: 'long' }) + ' koşusuna zorluk olarak ' + je.effort + ' verdi.' + (REASON[je.reason] ? ' Dikkatini çeken şeyi "' + REASON[je.reason] + '" diye yazdı.' : '') + (yarim ? ' O koşu yarım kalmıştı, tek başına bir gerileme saymayın.' : '') : 'Koşularının ne kadar zor geçtiğini son zamanlarda yazmadı.',
      agri ? 'Son 60 günde ' + agri + ' gün ağrı bildirdi, konuşmaya oradan başlayın.' : ef ? 'Son 60 günde ağrı bildirmedi.' : 'Tanışınca önce ağrısı olup olmadığını sorun.'), ef ? je.effort + ' / 10' : agri ? agri + ' gün' : '–', ef ? 'son yazdığı koşu zorluğu' : agri ? 'ağrı bildirdiği gün, son 60 gün' : 'zorluk kaydı yok');
    if (ctx.memo && ctx.memo.trim()) { h2(ad ? gen(ad) + ' notu' : 'Koşucunun notu'); p(ctx.memo.trim()); }

    /* ---------- Geçmiş ---------- */
    sayfa(wk.length < 9 ? 'Bütün koşuları' : bos === 0 ? wk.length + ' haftadır boş haftası yok' : bos === 1 ? wk.length + ' haftadan yalnız biri boş' : wk.length + ' haftanın ' + (wk.length - bos) + ' tanesinde koştu', 'Her nokta koşulan bir gün. Büyük nokta uzun koşu, renk ortalama nabza göre ne kadar zorlandığı.');
    const gunM = new Map(); for (const r of runs) { const d = gunB(r), g = gunM.get(d) || { km: 0, r }; g.km += r.dist / 1000; if (r.dist > g.r.dist) g.r = r; gunM.set(d, g); }
    out.push({ takvim: { yillar: [...years.keys()].sort().slice(-3), gun: [...gunM].map(([t, g]) => ({ t, km: g.km, z: zor(g.r) })), son: now }, lej: ZORLUK.filter((x, i) => runs.some(r => zor(r) === i)) });
    const months = new Map(), n0 = first ? new Date(gunB(first)) : new Date(now), n1 = new Date(now); for (let k = Math.max(n0.getFullYear() * 12 + n0.getMonth(), n1.getFullYear() * 12 + n1.getMonth() - 35); k <= n1.getFullYear() * 12 + n1.getMonth(); k++) months.set(k, []);
    for (const r of runs) { const d = new Date(gunB(r)), m = months.get(d.getFullYear() * 12 + d.getMonth()); if (m) m.push(r); }
    const olculen = rs => { const T = sum(rs, r => r.time); return T ? sum(rs.filter(hrRaw), r => r.time) / T : 0; }, kolay = rs => { const m = olculen(rs) >= 0.5 && C.mixOf(rs, hrRaw, A.lthr); return m ? m[0] : null; }, yarisi = f => kolay(runs.filter(f)), kY = yarisi(r => r.t > now - 365 * DAY), kE = yarisi(r => r.t <= now - 365 * DAY);
    h2('Aylık mesafe', 'Kilometre.' + (kY != null && kE != null && Math.abs(kY - kE) >= 0.1 ? ' Son bir yılda nabzı ölçülen sürenin yüzde ' + Math.round(kY * 100) + ' kadarı kolay geçti, öncesinde yüzde ' + Math.round(kE * 100) + ' kadarı.' : kY != null ? ' Son bir yılda nabzı ölçülen sürenin yüzde ' + Math.round(kY * 100) + ' kadarı kolay geçti.' : ''));
    chart({ kind: 'bar', H: 32, pts: [...months].map(([k, rs]) => ({ x: new Date(Math.floor(k / 12), k % 12, 15).getTime(), s: yigin(rs) })), renk: ZORLUK, yf: v => num(v), xf: ayS, yil: true });
    const wd = GUN.map((_, w) => runs.filter(r => (new Date(gunB(r)).getDay() + 6) % 7 === w).length), wm = Math.max(...wd), sa = [['sabah', 4, 11], ['öğlen', 11, 17], ['akşam', 17, 21], ['gece', 21, 28]].map(([n, a, b]) => [n, runs.filter(r => { const h = (new Date(r.t).getHours() + 20) % 24 + 4; return h >= a && h < b; }).length]).sort((a, b) => b[1] - a[1])[0];
    if (runs.length) { const gu = GUN.filter((g, i) => wd[i] === wm).map(g => g.toLocaleLowerCase('tr')); h2('Ne zaman koşuyor?', runs.length < 5 ? '' : (gu.length > 3 ? '' : 'En çok ' + gu.join(', ').replace(/, ([^,]*)$/, ' ve $1') + (gu.length > 1 ? ' günleri. ' : ' günü. ')) + (sa[1] === runs.length ? 'Koşularının hepsi ' : 'Koşularının yüzde ' + Math.round(sa[1] / runs.length * 100) + ' kadarı ') + { sabah: 'sabah, 04:00 ile 11:00 arasında', 'öğlen': 'gündüz, 11:00 ile 17:00 arasında', 'akşam': 'akşam, 17:00 ile 21:00 arasında', gece: 'gece, 21:00 ile 04:00 arasında' }[sa[0]] + ' başlıyor.'); out.push({ gunler: wd }); }

    /* ---------- Gelişim ---------- */
    sayfa(!TR ? 'Gelişimi' : TR.d ? 'Rahat tempoda nabzı ' + TR.dan + ' ' + Math.abs(TR.d) + ' atım ' + (TR.d > 0 ? 'yükseldi' : 'düştü') : 'Rahat tempoda nabzı ' + (tamYil ? 'bir yıldır' : 'şimdiye kadar') + ' aynı', H ? 'Aynı tempoda nabzın düşmesi gelişmedir. Çizgiler, üç tempoda her ay beklenen nabzı gösterir.' : 'Nabız ile hız ilişkisi için en az altı nabızlı koşu gerekiyor.');
    out.push({ gelisim: { cizgi: H && H.rows.filter(r => r.f).length >= 2 ? { rows: H.rows.filter(r => r.f).map(r => ({ x: r.t, hr: r.hr })), z: H.zones.map(q => [q.name, pace(q.v) + ' /km']), isaret: TR && TR.d ? { x: TR.x.t, y: TR.x.y, t: dt(TR.x.t - DAY / 2, { month: 'long' }) + ': ' + num(TR.x.y) + ' atım' } : null, xf: t => t >= now - DAY ? 'Bugün' : ayS(t - DAY / 2) } : null, stat: A.stats.map(s => [s.name, s.score]), ovr: A.ovr } });
    if (A.reg && A.pool.length >= 6) {
      h2('Kişisel nabız modeli', 'Noktalar son ' + A.poolWin + ' günün koşuları, çizgi uygulamanın ' + (ad || 'koşucu') + ' için bulduğu ilişki. Bölgeleri ve planı bu çizgi belirler.' + (A.regMAE ? ' Bir koşunun nabzını ortalama ' + num(A.regMAE, 1) + ' atım farkla tahmin ediyor.' : ''));
      out.push({ model: { pts: A.pool.map(r => ({ v: r.v, h: A.perf[r.id].hr })), a: A.reg.a, b: A.reg.b, ad: ad ? gen(ad) + ' çizgisi' : 'kişisel çizgi' } });
    }
    const bt = ctx.bt || [];
    if (A.V.v) {
      h2('Bugün yarışsa', bt.length >= 3 ? 'Tahminler geçmişle sınandı: son bir yılın ' + bt.length + ' hızlı koşusunda ortalama yüzde ' + num(ort(bt.map(b => Math.abs(b.err))) * 100, 1) + ' saptı.' : '');
      tbl(['Mesafe', 'En iyi süresi', 'Bugünkü tahmin', 'Tahmini tempo', 'Hazırlık'], [['Fastest5k', 5000], ['Fastest10k', 10000], ['FastestHalfMarathon', 21097.5], ['FastestMarathon', 42195]].map(([k, d]) => { const t = A.pred(d), q = (ctx.ready || { rows: [] }).rows.find(x => x.d === d); return [KN[k], bAll[k] ? dur(bAll[k].s) : '–', dur(t), C.fmtPace(t / d * 1000) + ' /km', q ? pct(q.p) : '–']; }), { w: [2.4, 2, 2, 2, 1.6], al: ['l', 'r', 'r', 'r', 'r'], kalin: 2 });
      p('Hazırlık, son 6 haftanın kilometresinin ve en uzun koşunun o mesafe için gerekene oranıdır.', 'mute');
    }

    /* ---------- Statlar ve güç ---------- */
    const W1 = v => v > 1.2 && ctx.kg > 30 ? INC.watt(v, 0, ctx.kg) : null, GT = C.gucTrend(A, ctx.kg), skor = A.stats.filter(s => s.score != null), ara = (v, T) => { let i = 0; while (i < T.length - 2 && v >= T[i + 1]) i++; return i + Math.max(0, Math.min(1, (v - T[i]) / (T[i + 1] - T[i]))); };
    if (skor.length) {
      sayfa(GT ? 'Statları ve gücü' : 'Statları', 'Altı stat ' + (ad ? gen(ad) : 'koşucunun') + ' dünya düzeyine ne kadar yakın olduğunu 0 ile 99 arasında gösterir. Ölçek herkes için aynıdır, yaşa ve cinsiyete göre değişmez.');
      const st6 = { aero: 'VDOT ' + num(A.V.v, 1) + ', en iyi süresinden', thr: 'bir saat taşıyabileceği tempo tahminen ' + ((A.stats.find(s => s.key === 'thr').raw.match(/\d+:\d\d/) || ['–'])[0]) + ' /km', end: 'son sekiz haftanın en uzun koşusu ' + num(A.longest, 1) + ' km ve mesafe uzayınca ne kadar yavaşladığı', eco: A.vFair ? num(A.hrFair) + ' nabızda ' + pace(A.vFair) + ' /km' : '', fit: 'son altı haftanın günlük ortalama yükü ' + num(A.L.ctl) };
      out.push({ puanlar: skor.map(s => ({ ad: s.name, v: s.score, t: st6[s.key] || s.raw })) });
    }
    if (GT && GT.olcek) {
      const T = GT.olcek, son = runs.filter(r => r.t > now - 90 * DAY && !A.part[r.id] && !RM.mixed(dec[r.id] && dec[r.id].k)), g = ort(son.map(r => W1(vRaw(r))).filter(Boolean));
      h2('Koşu gücü', 'Aynı nabızda düz yolda ürettiği güç, watt. Nabız modelinden ve ' + num(ctx.kg, ctx.kg % 1 ? 1 : 0) + ' kilodan tahmin edildi.' + (g ? ' Ok, son üç aydaki koşularının ortalamasını gösterir: ' + num(g) + ' W.' : ''));
      out.push({ basamak: { x: g ? ara(g, T) : null, B: ['çok hafif', 'kolay', 'tempo', 'eşik altı', 'eşik üstü'].map((n, i) => ({ b: 'Z' + (i + 1), s: i ? num(T[i]) + ' W ve üstü' : num(T[1]) + ' W altı', n, c: 'g' + (i + 1) })) } });
      const gr = GT.rows.filter(r => r.w[0] != null); if (gr.length >= 2) { h2('Bölgelere göre gücü', 'Her ay sonunda, nabzı bölgenin ortasındayken ürettiği güç. Yükselmesi, aynı nabızla daha hızlı koştuğunu gösterir.');
        chart({ kind: 'line', H: 40, series: GT.zones.map((z, i) => ({ pts: gr.map(r => ({ x: r.t, y: r.w[i] })), col: 'g' + (i + 2), name: z.name + ', bugün ' + num(z.w) + ' W' })), yf: v => num(v), xf: t => ayS(t - DAY / 2) }); }
    }

    /* ---------- Değerler ve bölgeler ---------- */
    sayfa('Değerleri ve bölgeleri', 'Nabızlar atım/dk, tempolar kilometre başına dakika.');
    kv([
      ['Doğum yılı', +S.by ? String(+S.by) : null], ['Cinsiyet', S.female ? 'kadın' : S.by ? 'erkek' : null],
      ['Kilo', ctx.kg ? num(ctx.kg, ctx.kg % 1 ? 1 : 0) + ' kg' : null], ['Şehir', (U.location && U.location.city || '').trim().replace(/(^|[\s-])\p{Ll}/gu, x => x.toLocaleUpperCase('tr')) || null],
      ['Maksimum nabız', num(A.hrmax) + (S.max ? ' (elle girildi)' : A.zorsuz ? ' (yaşa göre beklenen; kayıtta tam güç koşu yok)' : A.hrmaxAt ? ' (' + dt(A.hrmaxAt, { month: 'long', year: 'numeric' }) + ')' : ' (varsayılan)')], ['Dinlenik nabız', num(A.rest) + (S.rest ? ' (elle girildi)' : S.restAuto ? ' (son 14 günün ortancası)' : ' (varsayılan)')],
      ['Eşik nabzı (LTHR)', num(A.lthr) + (A.manual ? ' (elle girildi)' : '')], ['Eşik temposu', A.mlss ? pace(A.mlss) + ' /km' : null],
      ['Kolay koşu', EZ ? pace(EZ.vHi) + '–' + pace(EZ.vLo) + ' /km, nabız ' + EZ.lo + '–' + EZ.hi : null], ['VDOT (Daniels)', A.V.v ? num(A.V.v, 1) + (A.V.e ? ' (' + (KN[A.V.e.k] || A.V.e.k) + ', ' + dur(A.V.e.s) + ')' : '') : null],
      ['Kadans', ctx.cad && ctx.cad.now ? num(ctx.cad.now) + ' adım/dk' : null],
      ['Yaş derecesi', cl && cl.p ? '%' + num(cl.p, 1) : null], ['Koşucu tipi', prof && prof.cls ? prof.cls.name : null]
    ]);
    const vAt = h => C.vAtHr(A, h);
    h2('Nabız bölgeleri', 'Sınırlar eşik nabzından (Friel)' + (vAt(z[1].hi) ? ', tempolar kişisel nabız modelinden' : '') + ' gelir.');
    const zr = RM.zoneRows(A.lthr, A.hrmax);
    tbl(['Bölge', 'Nabız', 'Eşik nabzının yüzdesi', 'Bu nabızda temposu', 'Bu nabızda gücü'], zr.map((x, i) => { const h = !i ? z[0].hi : x.hi == null ? x.lo : (x.lo + x.hi) / 2, v = vAt(h), w = GT && GT.at(h); return [x.name, x.say, x.pay, v ? pace(v) + ' /km' : '–', w ? num(w) + ' W' : '–']; }), { w: [3.2, 1.8, 2.6, 2.5, 2.2], al: ['l', 'r', 'r', 'r', 'r'] });
    if (zr.length < z.length) p(z.slice(zr.length).map(x => x.name).join(' ve ') + ' bölgesi ' + z[zr.length].lo + ' atımda başlardı, maksimum nabzının üstünde kaldığı için yazılmadı.', 'mute');
    if (A.V.v) { h2('Antrenman tempoları', 'Son yarış gücüne göre (Daniels, VDOT ' + num(A.V.v, 1) + ').' + (EZ && EZ.src === 'model' ? ' Kheiron kolay koşuda bu tabloya değil, yukarıdaki kişisel aralığa bakar.' : '')); kv(RM.paceZones(A.V.v).map(x => [x.name, pace(x.fast) + '–' + pace(x.slow) + ' /km'])); }
    const lt3 = [['kişisel model', A.lA], ['sert bir koşunun 10–30. dakikası', A.lBok ? A.lB : null], ['en sert koşu', A.lBok && A.lB == null ? A.lC : null]].filter(x => x[1] != null);
    if (!A.manual && lt3.length > 1) p('Eşik nabzı ayrı yollardan bulunup karşılaştırılıyor: ' + lt3.map(x => x[0] + ' ' + num(x[1])).join(', ') + '. Kullanılan değer ' + num(A.lthr) + '.', 'mute');

    /* ---------- Rekorlar ---------- */
    const keys = Object.keys(KN).filter(k => bAll[k] && RM.DIST[k]).sort((a, b) => RM.DIST[a] - RM.DIST[b]), cell = e => e ? dur(e.s) : '–', agS = Object.fromEntries(Object.values(cl && cl.used && cl.ag || {}).filter(Boolean).map(e => [e.n || KN[e.k], e.p]));
    sayfa('En iyi süreleri', 'Koşuların içindeki en hızlı bölümler. Bütün koşunun o mesafede olması gerekmez.');
    if (keys.length) tbl(['Mesafe', 'En iyi', 'Tarih', 'Son 1 yıl', 'Son 120 gün', 'VDOT', 'Yaş derecesi'], keys.map(k => [KN[k], cell(bAll[k]), dt(bAll[k].t, { day: 'numeric', month: 'short', year: 'numeric' }), cell(b365[k]), cell(b120[k]), bAll[k].d >= 1609 ? num(RM.vdot(bAll[k].d, bAll[k].s), 1) : '–', agS[KN[k]] ? '%' + num(agS[KN[k]], 1) : '–']), { w: [2.2, 1.6, 2.2, 1.7, 1.8, 1.3, 1.9], al: ['l', 'r', 'r', 'r', 'r', 'r', 'r'], kalin: 1 });
    else p('Henüz en iyi süre kaydı yok.', 'mute');
    if (Object.keys(agS).length) p('Yaş derecesi, süresinin aynı yaş ve cinsiyetteki dünya rekoruna oranıdır (WMA 2025).', 'mute');
    const hizli = k => runs.filter(r => P[r.id] && P[r.id].be && P[r.id].be[k] > 0).map(r => ({ s: P[r.id].be[k], t: r.t })).sort((a, b) => a.s - b.s), h5 = hizli('Fastest5k'), h10 = hizli('Fastest10k'), hc = (L, i, g) => L[i] ? g ? dt(L[i].t, { day: 'numeric', month: 'short', year: 'numeric' }) : dur(L[i].s) : '–';
    if (h5.length >= 3) { h2(h10.length >= 3 ? 'En hızlı 5K ve 10K\'ları' : 'En hızlı 5K\'ları', 'İçinde 5K geçen ' + h5.length + ' koşunun' + (h10.length >= 3 ? ', 10K geçen ' + h10.length + ' koşunun' : '') + ' en iyileri.'); tbl(['Sıra', '5K', 'Tarihi', ...(h10.length >= 3 ? ['10K', 'Tarihi '] : [])], [0, 1, 2, 3, 4].filter(i => h5[i]).map(i => [i + 1 + '.', hc(h5, i), hc(h5, i, 1), ...(h10.length >= 3 ? [hc(h10, i), hc(h10, i, 1)] : [])]), { w: [1, 2, 2.2, 3.4, 2.2].slice(0, h10.length >= 3 ? 5 : 3), al: ['l', 'r', 'r', 'r', 'r'] }); }
    if (A.V.v) { const T = [20, 30, 40, 50, 60, 70, 80]; h2('VDOT ne demek?', 'Sayıların altında o VDOT ile koşulan 5K süresi yazıyor. Ok bugünkü değeri gösterir: VDOT ' + num(A.V.v, 1) + ', 5K için ' + dur(RM.danielsTime(A.V.v, 5000)) + '.'); out.push({ basamak: { x: ara(A.V.v, T), B: T.slice(0, -1).map((t, i) => ({ b: String(t), s: dur(RM.danielsTime(t, 5000)), c: 'v' + (i + 1) })) } }); }
    // aylık VDOT (ekrandaki grafikle aynı)
    const vt = []; for (let i = 11; i >= 0; i--) {
      const m0 = new Date(now - 36e5), end = Math.min(now, Date.UTC(m0.getUTCFullYear(), m0.getUTCMonth() - i + 1, 1, 1) - 1);
      const m = C.guc(runs, P, end).V; if (m.v) vt.push({ x: end, y: m.v });
    }
    if (vt.length >= 2) { h2('Ay ay VDOT', 'Her ay sonunda, en iyi süresinden. Dört aydan eski sürenin payı her hafta azalır, bu yüzden uzun süre sert koşu yapılmazsa düşük görünür.'); chart({ kind: 'line', H: 34, series: [{ pts: vt, col: 'brand', dots: true }], yf: v => num(v, 1), xf: t => ayS(t - DAY / 2) }); }
    const E = ctx.eff, eS = E ? E.series.filter(x => x.t > now - 365 * DAY) : [];
    if (eS.length > 5) { h2('Koşu başına performans', 'Her nokta bir koşu: hızına ve nabzına göre VO2max tahmini. Son 30 günün ortalaması ' + num(E.now, 1) + (E.prev ? ', önceki 30 gün ' + num(E.prev, 1) : '') + '.'); chart({ kind: 'line', H: 34, series: [{ pts: eS.map(x => ({ x: x.t, y: x.v })), col: 'data', dots: true, only: true }], yf: v => num(v), xf: ayS }); }
    if (bt.length) { h2('Tahminler tuttu mu?', 'Her koşu, yalnız o günden önceki verilerle tahmin edildi.'); tbl(['Tarih', 'Mesafe', 'Tahmin', 'Gerçek', 'Fark'], bt.slice(-8).reverse().map(b => [dt(b.t), KN[b.k] || b.k, dur(b.pred), dur(b.actual), yuz(b.err)]), { w: [3, 2, 2, 2, 1.5], al: ['l', 'l', 'r', 'r', 'r'], kalin: 3 }); }

    /* ---------- Yük ---------- */
    sayfa('Antrenman yükü', 'Yük, koşunun süresini ve nabzını tek sayıda toplar. Eşik nabzında bir saat koşmak 100 eder.');
    const w26 = wk.slice(-26);
    h2('Haftalık mesafe', w26.length > 1 ? 'Son ' + w26.length + ' hafta, kilometre. En sağdaki hafta sürüyor.' : 'Kilometre. Bu hafta sürüyor.'); chart({ kind: 'bar', H: 32, pts: w26.map(w => ({ x: w.ws, s: yigin(w.rs) })), renk: ZORLUK, yf: v => num(v), xf: dS, lej: true });
    // yük grafiği: haftalık ortalamalar (ekrandaki gibi)
    const ld = A.load.slice(-182), lw = []; for (let i = ld.length % 7; i + 7 <= ld.length; i += 7) { const w = ld.slice(i, i + 7), m = k => w.reduce((s, d) => s + d[k], 0) / 7; lw.push({ t: w[6].t, ctl: m('ctl'), atl: m('atl'), tsb: m('tsb') }); }
    if (lw.length) Object.assign(lw.at(-1), { ctl: an.ctl, atl: an.atl, tsb: an.form });
    if (lw.length >= 3 && lw.some(d => d.ctl > 0)) { const L = k => lw.map(d => ({ x: d.t, y: d[k] })); h2('Kondisyon, yorgunluk ve form', 'Haftalık ortalamalar. Kondisyon son altı haftanın, yorgunluk son bir haftanın yükü. Form, kondisyondan yorgunluk çıkarılınca kalandır; sıfırın altı yorgunluk demek. En sağdaki nokta rapor anını gösterir.'); chart({ kind: 'line', H: 36, series: [{ pts: L('ctl'), col: 'data', name: 'Kondisyon (CTL)' }, { pts: L('atl'), col: 'hr', name: 'Yorgunluk (ATL)' }, { pts: L('tsb'), col: 'ink2', name: 'Form (TSB)', dash: true }], yf: v => num(v), xf: dS, zero: true }); }
    const acwr = an.ctl > 5 ? an.atl / an.ctl : null, M = ctx.mono || [], mo = M.length && M[M.length - 1].mono;
    if (an.ctl || an.atl) kv([['Kondisyon, şu an', num(an.ctl)], ['Yorgunluk, şu an', num(an.atl)], ['Form, şu an', sgn(an.form)], ['Son haftanın yükü ÷ alışılan yük', acwr != null ? num(acwr, 2) : null], ['Kolay koşu payı, son 8 hafta', pay != null ? pct(pay) : null], ['Monotonluk (Foster)', mo != null && Number.isFinite(mo) && mo ? num(mo, 2) : null]]), p('Koşunun yükü koşu bitince eklenir, sonra saat saat azalır. Bu sayılar raporun hazırlandığı saate aittir.', 'mute');
    const PG = C.piramit(A), PI = root.PIRAMIT || require('./piramit.js');
    if (PG.hazir && PG.tamam) { h2('Antrenman piramidi', 'Koşu süresi, nabza ve hıza göre saniye saniye dört kata dağıtılır. Eski koşuların payı zamanla azalır. Koyu çizgi dengeli üçgendir: fazla çalışan kat dışına taşar, az çalışan içinde kalır. Dengeli pay, dayanıklılık sporcularının ortalama dağılımıdır, kesin bir hedef değildir.');
      out.push({ piramit: { ...(root.TEBESIR || require('./tebesir.js')).yerles(PG, 238), w: 238, kat: PI.KAT.map((n, i) => ({ ad: n, pay: pct(PG.pay[i]), den: pct(PI.PAY[i]), durum: ['küçük kalmış', 'iyi gidiyor', 'fazla büyümüş'][PG.et[i] + 1], et: PG.et[i] })) } });
      out.push({ hoca: { kim: 'yuk', ad: 'Atlas', is: 'Yük', kucuk: 1, soz: pirYorum(PG, PI) } }); }
    if (years.size) { h2('Yıllar'); tbl(['Yıl', 'Koşu', 'Kilometre', 'Saat', 'En uzun', 'Haftada ortalama', 'Kolay'], [...years].sort((a, b) => b[0] - a[0]).map(([y, rs]) => { const q = kolay(rs); return [String(y), String(rs.length), num(kmT(rs)), hrs(sum(rs, r => r.time)), num(Math.max(...rs.map(r => r.dist)) / 1000, 1) + ' km', num(yilOrt(y), 1) + ' km', q != null ? pct(q) : '–']; }), { w: [1, 1, 1.5, 1.2, 1.5, 2, 1], al: ['l', 'r', 'r', 'r', 'r', 'r', 'r'] });
      const yok = [...years].filter(([, rs]) => olculen(rs) < 0.5).map(([y]) => y).sort(); if (yok.length && yok.length < years.size) p('Kolay sütunu, nabzı ölçülen koşu süresinin payıdır. ' + yok.map(yilda).join(' ve ') + ' koşuların çoğunda nabız ölçülmediği için boş.', 'mute'); }

    /* ---------- Toparlanma ---------- */
    const sira = [];
    if (W) {
      const row = (n, k, f) => [n, ...[7, 30, 90].map(w => { const v = avW(w, k); return v == null ? '–' : f(v); })];
      const rt = (Q, ne) => Q && Q.rt != null && !Q.missing ? 'Sert koşudan sonra ' + ne + (Q.rt === 1 ? ' ertesi sabah normal çıkıyor.' : Q.rt > 3 ? ' üç günden uzun sürede normale dönüyor.' : ' ' + (Q.rt === 2 ? 'bir' : 'iki') + ' günde normale dönüyor.') : '';
      const a1 = R && R.resp, a2 = R && R.hrvResp, ayni = rt(a1, '') && rt(a1, '') === rt(a2, '');
      sayfa('Toparlanması', (ayni ? rt(a1, 'dinlenik nabzı ve HRV değeri') : cum(rt(a1, 'dinlenik nabzı'), rt(a2, 'HRV değeri'))) || 'Saatten gelen uyku, dinlenik nabız ve HRV.');
      tbl(['', 'Son 7 gün', 'Son 30 gün', 'Son 90 gün'], [row('Uyku süresi', 'sl', v => C.hm(v)), row('Uyku puanı', 'ss', v => num(v)), row('Dinlenik nabız', 'rhr', v => num(v, 1) + ' atım'), row('Uykuda ortalama nabız', 'shr', v => num(v, 1) + ' atım'), row('HRV, gece ortalaması', 'hrv', v => num(v) + ' ms')].filter(r => r.slice(1).some(x => x !== '–')), { w: [3.5, 2, 2, 2], al: ['l', 'r', 'r', 'r'] });
      const iki = (Q, col) => [{ pts: Q.series.map(x => ({ x: x.t, y: x.v })), col: 'nokta', dots: true, only: true }, { pts: Q.series.filter(x => x.r7 != null).map(x => ({ x: x.t, y: x.r7 })), col }];
      if (R && R.sleep && R.sleep.series && R.sleep.series.length > 5) { h2('Uyku', 'Saat, son ' + R.sleep.series.length + ' gece. Kırmızı çubuklar ' + num(C.SLEEP_LOW) + ' saatin altında kalan geceler, kesikli çizgi 7 saat.'); chart({ kind: 'bar', H: 28, pts: R.sleep.series.map(x => ({ x: x.t, s: x.v < C.SLEEP_LOW ? [0, x.v] : [x.v] })), renk: [['uyku', ''], ['bad', '']], ref: 7, yf: v => num(v), xf: dS }); }
      if (R && R.rhr && R.rhr.series && R.rhr.series.length > 5) { h2('Dinlenik nabız', 'Noktalar tek tek günler, çizgi 7 günün ortalaması.'); chart({ kind: 'line', H: 28, series: iki(R.rhr, 'hr'), yf: v => num(v), xf: dS }); }
      if (R && R.hrv && R.hrv.series && R.hrv.series.length > 5) { h2('HRV', 'Noktalar tek tek geceler, çizgi 7 gecenin ortalaması, şerit normal aralığı.'); chart({ kind: 'line', H: 28, series: iki(R.hrv, 'data'), serit: R.hrv.lo != null ? [R.hrv.lo, R.hrv.hi] : null, yf: v => num(v), xf: dS }); }
    }
    const K = ctx.kilo;
    if (K && K.pts.length > 3) { if (!W) sayfa('Kilosu ve araları'); h2('Kilo', cum('Son ölçüm ' + num(K.last.y, 1) + ' kg.', K.r && Math.abs(K.d) >= 0.5 ? (K.r.m === 12 ? 'Bir yılda ' : K.r.m + ' ayda ') + num(Math.abs(K.d), 1) + ' kg ' + (K.d < 0 ? 'verdi.' : 'aldı.') : '')); chart({ kind: 'line', H: 24, series: [{ pts: K.pts, col: 'data', dots: K.pts.length < 40 }], yf: v => num(v, 1), xf: ayS }); }
    // ara: kişinin olağan aralığını aşan boşluk (coach.js gapAlert); haftada bir koşanın her haftası ara değildir
    const esik = C.gapAlert(A), gaps = []; for (let i = 1; i < runs.length; i++) { const g = Math.round((gunB(runs[i]) - gunB(runs[i - 1])) / DAY); if (g >= esik && runs[i].t > now - 365 * DAY) gaps.push([runs[i - 1].t, runs[i].t, g]); }
    if (gaps.length) { h2('Araları', 'Son bir yılda ' + esik + ' gün ve daha uzun boşluklar.'); tbl(['Son koşu', 'Dönüş', 'Gün'], gaps.reverse().map(g => [dt(g[0]), dt(g[1]), String(g[2])]), { w: [3, 3, 1], al: ['l', 'l', 'r'] }); }

    /* ---------- Koşularından ayrıntılar ---------- */
    const iv = runs.filter(r => r.t > now - 365 * DAY && dec[r.id] && dec[r.id].iv).slice(-8).reverse(), dr = runs.filter(r => r.t > now - 365 * DAY && dec[r.id] && dec[r.id].s && dec[r.id].p != null).slice(-8).reverse();
    const ayak = (A.ayak || U.shoes || []).filter(a => a.km > 0).sort((a, b) => !!a.retired - !!b.retired || b.km - a.km).slice(0, 6), dfN = (ctx.defter || []).slice(0, 8);
    // tür tür: son üç ay, parantezde ondan önceki üç ay. İntervalde tekrarların temposu ve tepe nabzı
    const kume = r => INC.KUME[cls(r).k] || 'easy', turler = [['easy', 'Kolay'], ['long', 'Uzun'], ['tempo', 'Tempo'], ['race', 'Yarış eforu'], ['int', 'İnterval, tekrarlar']].map(([k, n]) => { const L = (a, b) => runs.filter(r => r.t > now - a * DAY && r.t <= now - b * DAY && !A.part[r.id] && kume(r) === k && (k !== 'int' || dec[r.id] && dec[r.id].iv)), x = L(90, 0), y = L(180, 90), o = (f, g) => { const q = R => { const v = R.map(f).filter(z => z > 0); return v.length ? g(ort(v)) : null; }, a = q(x), b = q(y); return a ? a + (b ? ' (' + b + ')' : '') : '–'; }, i = k === 'int';
      return [n, x.length, x.length + ' (' + y.length + ')', o(r => i ? dec[r.id].iv.p : 1000 / vRaw(r), v => C.fmtPace(v)), o(r => i ? dec[r.id].iv.pk : hrRaw(r), v => num(v)), i ? '–' : o(r => r.cad, v => num(v)), i ? '–' : o(r => W1(vRaw(r)), v => num(v) + ' W')]; }).filter(x => x[1]).map(([n, , ...q]) => [n, ...q]);
    if (iv.length || dr.length || ayak.length || dfN.length || turler.length) {
      sayfa('Koşularından ayrıntılar');
      if (turler.length) { h2('Koşu türüne göre', 'Son üç ayın ortalamaları, parantez içinde ondan önceki üç ay. Her tür yalnız kendisiyle karşılaştırılır.'); tbl(['Tür', 'Koşu', 'Tempo', 'Nabız', 'Kadans', 'Güç'], turler, { w: [2.6, 1.4, 2.2, 1.9, 1.9, 2.3], al: ['l', 'r', 'r', 'r', 'r', 'r'] }); }
      if (iv.length) { h2('İnterval antrenmanları', 'Tekrarlar ve aralar koşu kaydından kendiliğinden bulunur.'); tbl(['Tarih', 'Tekrar', 'Süresi', 'Tempo', 'Nabız', 'Arada', 'Aradaki nabız'], iv.map(r => { const v = dec[r.id].iv; return [dt(r.t), String(v.n), dur(v.dur), C.fmtPace(v.p) + ' /km', num(v.pk), { run: 'yavaş koşu', walk: 'yürüyüş', stop: 'durma', mix: 'karışık' }[v.md] || '–', num(v.lo)]; }), { w: [2.6, 1.1, 1.2, 1.6, 1.1, 1.7, 1.7], al: ['l', 'r', 'r', 'r', 'r', 'r', 'r'] }); }
      if (dr.length) { h2('Nabız kayması', 'En az 40 dakikalık koşularda nabzın ikinci yarıda ne kadar yükseldiği. Tempo, yokuş, rüzgâr ve sıcağın payı ayrılmıştır. Yüzde 3 altı o süreyi rahat taşıdığını, yüzde 5 ve üstü zorlandığını gösterir.'); tbl(['Tarih', 'Tür', 'Mesafe', 'Tempo', 'Nabız', 'Kayma'], dr.map(r => [dt(r.t), cls(r).name, num(r.dist / 1000, 1) + ' km', pace(vRaw(r)) + ' /km', num(hrRaw(r)), yuz(dec[r.id].p)]), { w: [2.6, 2.2, 1.5, 1.7, 1.2, 1.4], al: ['l', 'l', 'r', 'r', 'r', 'r'], kalin: 5 }); }
      if (ayak.length) { h2('Ayakkabıları', 'Her biriyle bugüne kadar koştuğu kilometre.'); out.push({ ayak: ayak.map(a => ({ ad: a.name, km: a.km, eski: !!a.retired })), sinir: +S.shoeReminder || 600 }); }
      if (dfN.length) { h2('Eir\'in defterinden', 'Eir öğrendiklerini koşucuya şöyle yazdı:'); out.push({ defter: dfN }); }
    }

    /* ---------- Plan ---------- */
    const w = ctx.coach, WP = ctx.weekPlan;
    if (w && runs.length) {
      sayfa('Kheiron\'un planı', 'Bu bölümdeki cümleleri Kheiron koşucuya söylüyor.');
      out.push({ hoca: { kim: 'hoca', ad: 'Bugün: ' + w.type, is: '', soz: w.text } });
      if (WP) {
        h2('Bu hafta', 'Hedef ' + num(WP.targetKm, 1) + ' km ve ' + WP.n + ' koşu.' + (WP.lim && WP.lim.why && WP.lim.why.length ? ' Bu hafta sert koşu yok: ' + WP.lim.why.join(', ') + '.' : ''));
        tbl(['Koşu', 'Plan', 'Durum'], C.planView(WP, w).map(s => [s.name, s.text, s.done ? (cls(s.done).brk ? 'yarım kaldı, ' : 'yapıldı, ') + dS(s.done.t) : s.opt ? 'isteğe bağlı' : '']), { w: [1.8, 6.4, 1.8], al: ['l', 'l', 'r'] });
      }
      if (ctx.race) {
        const rp = ctx.race;
        h2('Hedef yarış', rp.nm[0].toLocaleUpperCase('tr') + rp.nm.slice(1) + ', ' + rp.days + ' gün sonra.' + (rp.pred > 0 ? ' Bugünkü tahmin ' + dur(rp.pred) + '.' : ''));
        if (rp.weeks) tbl(['Hafta', 'Başlangıç', 'Evre', 'km', 'Koşular'], rp.weeks.map(x => [String(x.i), dS(x.t), x.ph, num(x.targetKm, 1), x.sessions + ' koşu' + (x.long ? ', uzun ' + num(x.long, 1) + ' km' : '') + '. ' + x.key]), { w: [1, 1.6, 1.6, 1, 8], al: ['l', 'l', 'l', 'r', 'l'], small: true });
      }
    }

    /* ---------- Son 12 hafta ---------- */
    const recent = runs.filter(r => gunB(r) >= wsNow - 11 * WEEK).reverse();
    if (recent.length) {
      sayfa('Son 12 haftanın koşuları', cum('Tempo ve nabız saatin kaydıdır, koşu içindeki duraklamalar ayıklanmadı.', recent.some(r => (J['run' + r.id] || {}).effort) && 'Zorluk, koşucunun 1 ile 10 arasında verdiği puandır.'));
      tbl(['Tarih', 'Saat', 'Tür', 'km', 'Süre', 'Tempo', 'Nabız', 'En yüksek', 'Güç', 'Yük', 'Hava', 'Zorluk'], recent.map(r => { const j = J['run' + r.id] || {}, wx = r.wx, y = REASON[j.reason];
        return [dt(r.t, { day: 'numeric', month: 'short', weekday: 'short' }), new Date(r.t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }), tur(r), num(r.dist / 1000, 1), dur(r.time), pace(vRaw(r)), num(hrRaw(r)), num(mxRaw(r)), W1(vRaw(r)) ? num(W1(vRaw(r))) + ' W' : '–', loadS(r), wx && Number.isFinite(wx.temperature) ? num(wx.temperature) + ' °C' + (wx.wind_speed != null ? ', ' + num(wx.wind_speed * 3.6) + ' km/sa' : '') : '–', [j.effort, y].filter(Boolean).join(', ')];
      }), { w: [16.4, 9.2, 18, 7.6, 11, 10.8, 9.5, 14.2, 10.8, 7.4, 23.4, 29.6], al: ['l', 'r', 'l', 'r', 'r', 'r', 'r', 'r', 'r', 'r', 'r', 'l'], small: true });
    }
    if (ctx.hepsi && runs.length) {
      sayfa('Bütün koşuları');
      tbl(['Tarih', 'Tür', 'km', 'Süre', 'Tempo', 'Nabız', 'En yüksek', 'Yük', 'Yükseliş (m)'], runs.slice().reverse().map(r => [dY(r.t) + ' ' + new Date(r.t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }), tur(r), num(r.dist / 1000, 2), dur(r.time), pace(vRaw(r)), num(hrRaw(r)), num(mxRaw(r)), loadS(r), r.elev != null ? num(r.elev) : '–']),
        { w: [2.4, 2, 1.1, 1.3, 1.2, 1.2, 1.3, 0.9, 1.4], al: ['l', 'l', 'r', 'r', 'r', 'r', 'r', 'r', 'r'], small: true });
    }

    /* ---------- Yöntemler ---------- */
    sayfa('Nasıl hesaplanıyor?', 'Sayıların yöntemleri ve kaynakları.');
    out.push({ dl: [
      ['Veri', 'Koşular ve koşu nabzı saatin kaydıdır; ' + ([runs.some(r => r.src === 'icu') && 'Intervals.icu', runs.some(r => !['icu', 'hc', 'dosya'].includes(r.src)) && 'Strava', runs.some(r => r.src === 'hc') && 'Health Connect', runs.some(r => r.src === 'dosya') && 'saatin dışa aktardığı dosya'].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' ve $1') || 'Intervals.icu ya da Strava') + ' üzerinden gelir. Hava kaydı Open-Meteo arşivinden, koşunun saatine göre. Uyku, dinlenik nabız ve HRV de saatin kaydıdır, HRV elle de girilebilir. Koşu içi kısa hızlanma, duraklama ve nabız paraziti akış verisinden ayıklanıp modele ve bölge hesabına öyle girer; yük (TRIMP) ham nabızla hesaplanır.'],
      ['Antrenman günü', 'Gün gece yarısı değil, 04:00\'te değişir; o saatte uygulama hâlâ kullanılıyorsa uyku başlayana kadar, en geç 12:00\'ye kadar sürer. Uyumadan yapılan koşu önceki güne sayılır. Hafta pazartesi başlar.'],
      ['VDOT', 'Daniels & Gilbert (1979) oksijen maliyeti ve sürdürülebilir %VO2max denklemleri; 1 mil ve üzeri en iyi eforların en yükseği (120 günden eski eforda haftada 0,15 düşülür, 365 günden eskisi sayılmaz). Laboratuvar VO2max\'ı değil, koşudaki karşılığı.'],
      ['Eşik temposu', 'En iyi eforlardan bulunan VDOT\'un %88\'ine denk gelen hız (Daniels); yaklaşık bir saat sürdürülebilir.'],
      ['Eşik nabzı (LTHR)', 'Kişisel nabız–hız regresyonunda MLSS hızına karşılık gelen nabız ile Friel saha penceresinin (30 dk+ sert koşunun 10.–30. dakikası, akış verisinden; yoksa en sert 25–70 dk koşunun ortalaması) ortalaması. Maksimum nabzın 3 atım altıyla sınırlı.'],
      ['Nabız bölgeleri', 'Friel %LTHR: Z1 < %85, Z2 %85–89, Z3 %90–94, Z4 %95–99, Z5a %100–102, Z5b %103–106, Z5c > %106. Kolay koşu sınırı Z2 üstü.'],
      ['Nabız–hız modeli', 'Son 180 günün (yetersizse 365) 15 dakikadan uzun nabızlı koşularında ortalama nabız ile ortalama hız arasında doğrusal regresyon; sıcaklık terimi yalnız çapraz doğrulamada hatayı düşürüyorsa kullanılır. Kişisel kolay tempo ve bölge tempoları bu modelden okunur.'],
      ['Antrenman yükü', 'Banister TRIMP (cinsiyete göre katsayı), 30 saniyelik nabız parçalarından toplanır ve eşik nabzında 1 saat = 100 olacak şekilde ölçeklenir (hrTSS ile aynı ölçek). Nabzı olmayan koşuda nabız modelden tahmin edilir.'],
      ['CTL, ATL, TSB', 'Kondisyon (CTL) günlük yükün 42 günlük, yorgunluk (ATL) 7 günlük üstel ortalaması; form (TSB) = CTL − ATL (Coggan). Yük koşunun bittiği anda eklenir, sonra saat saat söner. Akut/kronik oran ATL ÷ CTL.'],
      ['Monotonluk', 'Foster (1998): haftalık günlük yük ortalaması ÷ standart sapması; zorlanma = haftalık yük × monotonluk.'],
      ['Statlar', 'Aerobik motor, Eşik, Sürat ve Verimlilik, 28 yaşındaki erkek dünya düzeyinin yüzdesi (WMA 2025). Dayanıklılık en uzun koşuyla maraton tahmininin ortalaması, Kondisyon günlük ortalama yükten. Bütün koşucular aynı ölçekle puanlanır.'],
      ['Koşu gücü', 'Kilo × hız × 0,25 × metre başına enerji (düz yolda 3,8 J/kg ve hava direnci; di Prampero, Pugh). Bu rapordaki güçler ortalama tempodan ve düz yol için hesaplanır; uygulamada tek koşunun gücü yokuşu da katar (Minetti 2002). Güç ölçen saatlerin değeriyle bire bir tutmaz.'],
      ['Mesafe', 'GPS aynı yolu her koşuda birkaç metre farklı ölçer. Aynı yerden en az üç başka koşuda geçildiyse ölçülen uzunlukların ortancası alınır.'],
      ['Yaş derecesi', 'WMA 2025 yol koşusu tabloları (Alan Jones); yaş yalnız doğum yılından, ±1 yıl.'],
      ['Ara etkisi', 'Literatür: plazma hacmi ve nabız (Coyle 1984, 1986; Houmard 1992; Mujika & Padilla 2000). Kişisel etki: aradan sonraki koşularda aynı tempodaki nabzın modelden sapması ara süresinin logaritmasına göre.'],
      ['Sınırlar', 'Yarış tahmini ve hazırlık oranları tahmindir. Nabız göğüs bandıyla ölçülmüşse güvenilirdir; bilek ölçümünde koşu başı sapmaları olabilir. Rüzgâr etkisi kişisel veriyle doğrulanamadı.']
    ] });
    out.push({ tanit: { sapma: bt.length >= 3 ? 'Her tahmin eski koşularla denenir. ' + (ad ? gen(ad) : 'Bu raporda') + ' yarış tahminleri ortalama yüzde ' + num(ort(bt.map(b => Math.abs(b.err))) * 100, 1) + ' saptı.' : 'Her tahmin eski koşularla denenir, ne kadar yanıldığı da yazar.' } });
    return out;
  }

  /* ---------------- Resimler (yalnız tarayıcı) ---------------- */
  // jsPDF WebP okumaz: her resim beyaz zeminli JPEG'e çevrilir. durum: antrenör çizimlerinin hâli (COACH.ekipDurum)
  async function gorsel(durum, G) { // G: antrenman piramidi (COACH.piramit)
    const yukle = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error('Resim yüklenemedi: ' + src)); i.src = src; });
    const ciz = (w, h, f, q = 0.88) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); f(g); return c.toDataURL('image/jpeg', q); };
    const out = {}, isle = async (ad, f) => { try { out[ad] = await f(); } catch (e) { console.warn('rapor resmi', ad, e); } }; // resim yoksa rapor yine çıkar
    // kapak: koşucular başından ayağına görünür, başlık göğe gelir (sahnenin 330–1433. satırları A4 oranındadır)
    await isle('kapak', async () => { const i = await yukle('medya/gunduz-kos.webp'); return ciz(1170, 1654, g => { g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 330, 780, 1103, 0, 0, 1170, 1654); const d = g.createLinearGradient(0, 0, 0, 560); d.addColorStop(0, 'rgba(38,112,172,.95)'); d.addColorStop(0.55, 'rgba(38,112,172,.7)'); d.addColorStop(1, 'rgba(38,112,172,0)'); g.fillStyle = d; g.fillRect(0, 0, 1170, 560); }); });
    // tebeşir çizimler: açık temadaki renkleriyle (index.html .gunduz .ekc)
    const TON = { 'ek-sut': 'brightness(.8) saturate(1.1) contrast(1.8)', 'ek-bal': 'brightness(.8) saturate(1.15)', 'ek-bitki': 'brightness(.8) saturate(1.25)' };
    for (const [kim, hal] of Object.entries(durum)) await isle(kim, async () => { const L = await Promise.all(root.EKIP.cizim[kim][hal - 1].filter(([, h]) => !/^(ok|kiv)\b/.test(h || '')).map(async ([ad, h]) => [await yukle('medya/e-' + ad + 'b.webp'), (h || '').split(' ')])); return ciz(504, 504, g => { for (const [i, h] of L) { g.filter = TON[h.find(x => TON[x])] || (h.includes('ek-duz') ? 'none' : 'invert(1) hue-rotate(180deg)'); g.drawImage(i, 0, 0, 504, 504); } }); });
    for (const ad of ['karakter', 'ekip', 'kosular', 'analiz']) await isle('ekran-' + ad, async () => { const i = await yukle('pdf/ekran-' + ad + '.webp'); return ciz(i.naturalWidth, i.naturalHeight, g => g.drawImage(i, 0, 0)); });
    if (G && G.hazir && G.tamam) await isle('piramit', async () => { const T = root.TEBESIR, O = T.yerles(G, 238), t = document.createElement('canvas'); T.ciz(t, 238, O.h, T.ucgen({ ...O, renk: T.GUNDUZ }).liste, 4); return ciz(t.width, t.height, g => g.drawImage(t, 0, 0), 0.92); });
    await isle('simge', async () => { const i = await yukle('pdf/simge.png'); return ciz(112, 112, g => g.drawImage(i, 0, 0, 112, 112), 0.92); });
    return out;
  }

  /* ---------------- PDF ---------------- */
  const COL = { ink: [19, 33, 44], ink2: [87, 97, 106], brand: [147, 80, 0], acik: [240, 230, 216], data: [14, 108, 158], orta: [224, 163, 60], hr: [201, 63, 8], z3: [185, 121, 26], g1: [140, 184, 205], g2: [14, 108, 158], g3: [214, 160, 50], g4: [222, 120, 30], g5: [201, 63, 8], v1: [226, 213, 196], v2: [211, 187, 156], v3: [196, 161, 116], v4: [181, 135, 76], v5: [164, 107, 38], v6: [147, 80, 0], uyku: [150, 178, 196], nokta: [170, 180, 186], serit: [226, 238, 245], bad: [184, 35, 43], good: [31, 115, 71], yok: [180, 190, 196], bos: [205, 212, 216], rule: [213, 220, 223], beyaz: [255, 255, 255] };
  // github.com/CaliFried77/kosu-lab adresinin karekodu (29 × 29, düzeltme M); her sayı bir satır, onaltılık
  const QR = '1fce447f.10525441.1754315d.1759b35d.174b075d.10451941.1fd5557f.165400.105df8ce.1f0c62b6.1776bd10.108c2688.1342e361.8933d73.15d5359c.11206235.9de0aac.1085b677.186a2a19.120ca140.14ce4bf7.1d6518.1fcb335c.104a7713.1742d7f9.1743e38d.1749fbfe.1041206d.1fd97e74'.split('.'), ADRES = 'github.com/CaliFried77/kosu-lab';
  // fonts: {metin: base64, baslik: base64}, resim: gorsel() çıktısı. Dönüş: Uint8Array
  function pdf(blocks, jsPDF, fonts, resim = {}) {
    const belge = () => { const d = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
      d.addFileToVFS('metin.ttf', fonts.metin); d.addFont('metin.ttf', 'm', 'normal');
      d.addFileToVFS('baslik.ttf', fonts.baslik); d.addFont('baslik.ttf', 'm', 'bold'); return d; };
    let d = belge(), kuru = false; // kuru: blokların boyu ölçülürken sayfa değişmez, resim konmaz
    const PW = 210, PH = 297, L = 17, TOP = 17, BOT = 21, CW = PW - 2 * L, MM = 0.3528;
    let y = TOP, bos = true, alt = '';
    const col = (c, k = 'Text') => d['set' + k + 'Color'](...COL[c]);
    const font = (b, sz) => { d.setFont('m', b ? 'bold' : 'normal'); d.setFontSize(sz); };
    const lh = (sz, k = 1.42) => sz * MM * k, T = (t, x, yy, sz, c = 'ink', b = 0, al = 'left') => { font(b, sz); col(c); d.text(String(t), x, yy, { align: al }); };
    const page = () => { d.addPage(); y = TOP; bos = true; };
    const room = h => { if (!kuru && y + h > PH - BOT) { page(); return true; } return false; };
    const bol = (t, sz, w, b = 0) => { font(b, sz); return d.splitTextToSize(String(t), w); };
    const para = (t, sz = 10, b = 0, c = 'ink', x = L, w = CW, k = 1.45) => { const h = lh(sz, k); for (const ln of bol(t, sz, w, b)) { room(h); T(ln, x, y + h * 0.72, sz, c, b); y += h; } bos = false; };
    const cizgi = (yy, c = 'rule', w = 0.2, x0 = L, x1 = L + CW) => { col(c, 'Draw'); d.setLineWidth(w); d.line(x0, yy, x1, yy); };
    const img = (ad, x, yy, w, h) => { if (!kuru && resim[ad]) d.addImage(resim[ad], 'JPEG', x, yy, w, h, ad, 'FAST'); };
    const yol = (P, o, kapali) => d.lines(P.slice(1).map((p, i) => [p[0] - P[i][0], p[1] - P[i][1]]), P[0][0], P[0][1], [1, 1], o, !!kapali);
    const lejant = (items, x = L) => { for (const [c, t, kes] of items) { if (kes) { col(c, 'Draw'); d.setLineWidth(0.5); d.setLineDashPattern([1, 0.8], 0); d.line(x, y + 1.7, x + 3.4, y + 1.7); d.setLineDashPattern([], 0); } else { col(c, 'Fill'); d.circle(x + 1.3, y + 1.7, 1.2, 'F'); } T(t, x + 4.4, y + 2.7, 8.4, 'ink2'); x += 4.4 + d.getTextWidth(t) + 6; } y += 5.5; };

    function table(B) {
      const dolu = B.head.map((h, i) => !i || !B.rows.length || B.rows.some(r => r[i] != null && r[i] !== '' && r[i] !== '–')), sec = a => a && a.filter((x, i) => dolu[i]); // hiç değeri olmayan sütun çizilmez
      B = { ...B, head: sec(B.head), rows: B.rows.map(sec), w: sec(B.w), al: sec(B.al), kalin: dolu[B.kalin] ? B.kalin - dolu.slice(0, B.kalin).filter(x => !x).length : null };
      const sz = B.small ? 7.4 : 9, h = lh(sz, 1.3), pad = B.small ? 1 : 1.45, ws = B.w || B.head.map(() => 1), tw = ws.reduce((a, b) => a + b, 0), cw = ws.map(x => x / tw * CW), al = B.al || [], G = 1.3;
      const wrap = (row, bas) => row.map((c, i) => bol(c == null ? '' : c, bas ? sz - 0.6 : sz, cw[i] - (i ? G : 0) - (i < cw.length - 1 ? G : 0), !bas && i === B.kalin));
      const draw = (cells, bas) => {
        const n = Math.max(...cells.map(c => c.length)), rh = n * h + 2 * pad; if (room(rh) && !bas) draw(hc, true);
        let x = L; cells.forEach((ls, i) => { ls.forEach((ln, k) => { const r = al[i] === 'r'; T(ln, r ? x + cw[i] - (i < cw.length - 1 ? G : 0) : x + (i ? G : 0), y + pad + h * k + h * 0.74, bas ? sz - 0.6 : sz, bas ? 'ink2' : 'ink', !bas && i === B.kalin, r ? 'right' : 'left'); }); x += cw[i]; });
        y += rh; cizgi(y, 'rule', bas ? 0.35 : 0.15); bos = false;
      };
      const hc = wrap(B.head, true); room(h * 3 + 8 * pad); draw(hc, true); B.rows.forEach(r => draw(wrap(r))); y += 3;
    }
    function kvs(rows) {
      const sz = 9.4, h = lh(sz, 1.3), gap = 8, cw = (CW - gap) / 2, lw = cw * 0.42;
      if (rows.length <= 10) room(Math.ceil(rows.length / 2) * (h + 3.4)); // kısa liste bölünmez
      for (let i = 0; i < rows.length; i += 2) {
        const pair = rows.slice(i, i + 2).map(([k, v]) => { const b = bol(v, sz, cw - 2, 1), w = Math.max(...b.map(t => d.getTextWidth(t))); return [bol(k, sz, Math.max(lw * 0.6, cw - w - 3)), w > cw - lw * 0.6 - 3 ? bol(v, sz, cw - lw - 3, 1) : b]; }), rh = Math.max(...pair.flatMap(([a, b]) => [a.length, b.length])) * h + 3.4;
        room(rh); pair.forEach(([a, b], j) => { const x = L + j * (cw + gap); a.forEach((t, k) => T(t, x, y + 1.7 + h * k + h * 0.74, sz, 'ink2')); b.forEach((t, k) => T(t, x + cw, y + 1.7 + h * k + h * 0.74, sz, 'ink', 1, 'right')); cizgi(y + rh, 'rule', 0.15, x, x + cw); });
        y += rh; bos = false;
      }
      y += 3;
    }
    const adim = (a, b) => { const raw = (b - a) / 4, m = 10 ** Math.floor(Math.log10(raw)), f = raw / m; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * m; };
    // eksen: y ızgarası ve sayıları
    const izgara = (y0, y1, Y, ax, aw, yf, sifir) => { const s = Math.max(adim(y0, y1), yf(0.5) === yf(0.4) || /,/.test(yf(0.5)) ? 0 : 1); for (let i = Math.ceil(y0 / s - 1e-9); i * s <= y1 + 1e-9; i++) { const v = i * s; cizgi(Y(v), v === 0 && sifir ? 'ink2' : 'rule', 0.15, ax, ax + aw); T(yf(v), ax - 1.8, Y(v) + 0.9, 7.2, 'ink2', 0, 'right'); } };
    function chart(c) {
      const H = c.H || 34, ax = L + 9, aw = CW - 9 - (c.kind === 'bar' ? 0 : 4), adl = (c.series || []).filter(s => s.name); room(H + 8 + (adl.length || c.lej ? 7 : 0)); y += 1.5;
      const top = y, alt = y + H, bar = c.kind === 'bar', pts = bar ? c.pts.map(p => ({ x: p.x, y: p.s.reduce((a, b) => a + b, 0) })) : c.series.flatMap(s => s.pts).filter(p => Number.isFinite(p.y)); if (!pts.length) return;
      let y0 = Math.min(...pts.map(p => p.y), ...(c.serit || [])), y1 = Math.max(...pts.map(p => p.y), c.ref || -Infinity, ...(c.serit || [])); if (bar) y0 = 0; if (c.zero) { y0 = Math.min(0, y0); y1 = Math.max(0, y1); }
      const span = y1 - y0 || 1; if (!bar) y0 -= span * 0.08; y1 += span * 0.06;
      const x0 = Math.min(...pts.map(p => p.x)), x1 = Math.max(...pts.map(p => p.x)), bw = aw / pts.length, X = (x, i) => bar ? ax + (i + 0.5) * bw : ax + (x1 > x0 ? (x - x0) / (x1 - x0) : 0.5) * aw, Y = v => alt - (v - y0) / (y1 - y0) * (alt - top);
      if (c.serit) { col('serit', 'Fill'); d.rect(ax, Y(c.serit[1]), aw, Y(c.serit[0]) - Y(c.serit[1]), 'F'); }
      izgara(y0, y1, Y, ax, aw, c.yf, c.zero);
      if (bar) {
        c.pts.forEach((p, i) => { let yy = alt; p.s.forEach((v, k) => { if (!(v > 0)) return; const h = v / (y1 - y0) * (alt - top), g = Math.min(bw * 0.74, 14); yy -= h; col(c.renk[k] ? c.renk[k][0] : 'yok', 'Fill'); d.rect(ax + (i + 0.5) * bw - g / 2, yy, g, h, 'F'); }); });
        if (c.ref != null) { d.setLineDashPattern([1, 1], 0); cizgi(Y(c.ref), 'ink2', 0.25, ax, ax + aw); d.setLineDashPattern([], 0); }
        const her = Math.max(1, Math.ceil(pts.length / 9)); let son = null;
        c.pts.forEach((p, i) => { const t = new Date(p.x), yb = c.yil && t.getFullYear() !== son; if (c.yil ? t.getMonth() % (pts.length > 14 ? 3 : 1) === 0 : i % her === 0) T(c.xf(p.x), X(0, i), alt + 3.6, 7.2, 'ink2', 0, 'center'); if (yb) { if (son === null && t.getMonth() > 9 && pts.length > 4) { son = t.getFullYear(); return; } son = t.getFullYear(); T(son, X(0, i), alt + 7, 7.4, 'ink', 1, 'center'); } });
        y = alt + (c.yil ? 9.5 : 6.5); if (c.lej) lejant(c.renk.filter((q, k) => c.pts.some(p => p.s[k] > 0)));
      } else {
        for (const s of c.series) { const q = s.pts.filter(p => Number.isFinite(p.y)).map(p => [X(p.x), Y(p.y)]); if (!q.length) continue; if (!s.only && q.length > 1) { col(s.col, 'Draw'); d.setLineWidth(s.dash ? 0.4 : 0.6); d.setLineJoin('round'); if (s.dash) d.setLineDashPattern([1.2, 0.9], 0); yol(q, 'S'); d.setLineDashPattern([], 0); } if (s.dots) { col(s.col, 'Fill'); for (const [a, b] of q) d.circle(a, b, s.only ? 0.65 : 0.85, 'F'); } }
        const nx = Math.min(6, Math.max(2, new Set(pts.map(p => p.x)).size)); let on = null; for (let i = 0; i < nx; i++) { const x = x0 + (x1 - x0) * i / (nx - 1), t = c.xf(x); if (t !== on) T(t, X(x), alt + 4, 7.2, 'ink2', 0, i === nx - 1 ? 'right' : i ? 'center' : 'left'); on = t; }
        y = alt + 6.5; if (adl.length) lejant(adl.map(s => [s.col, s.name, s.dash]));
      }
      bos = false; y += 1;
    }
    const F = {
      kapak(k) {
        img('kapak', 0, 0, PW, PH); if (!resim.kapak) { d.setFillColor(38, 112, 172); d.rect(0, 0, PW, PH, 'F'); }
        T('K.A.U', L, 20, 11, 'beyaz', 1); const w = d.getTextWidth('K.A.U '); T('Koşu Analiz Uygulaması', L + w + 1, 20, 11, 'beyaz');
        let sz = 44; const S = k.ad ? [k.ad, 'koşu raporu'] : ['Koşu raporu']; for (font(1, sz); sz > 20 && d.getTextWidth(S[0]) > CW; font(1, --sz)); S.forEach((s, i) => T(s, L, 40 + i * 16.5, sz, 'beyaz', 1)); T(k.aralik, L, 40 + S.length * 16.5 - 6.5, 11.5, 'beyaz'); F.kap = k;
      },
      page(b) { if (F.kap) page(); else if (!bos) { y += 9; cizgi(y); y += 8; } // sayfada yer varsa bölüm orada başlar (sig)
        let sz = 24; for (font(1, sz); sz > 20 && d.getTextWidth(b.page) > CW; font(1, --sz)); bol(b.page, sz, CW, 1).forEach(s => { T(s, L, y + 7.5, sz, 'ink', 1); y += 10.2; }); y += 1; if (b.sub) para(b.sub, 10, 0, 'ink2', L, CW - 10); y += 3; bos = true;
        if (F.kap) { const k = F.kap; F.kap = null; y += 2; k.nums.forEach(([a, c], i) => { const x = L + i * CW / 4; T(a, x, y + 7, 21, 'ink', 1); T(c, x, y + 12, 8.6, 'ink2'); }); y += 16; } },
      h(b) { if (!bos) y += 6; T(b.t, L, y + 4.6, 13, 'ink', 1); y += 7.2; if (b.sub) { para(b.sub, 9.2, 0, 'ink2', L, CW - 6); y += 1; } },
      p(b) { para(b.p, b.s ? 8.4 : 10, 0, b.s ? 'ink2' : 'ink'); y += 2; },
      // üçgen solda; her katın adı, payı ve durumu kendi hizasında
      piramit(b) { const k = b.piramit, s = 78 / k.w, H = k.h * s, x = L + 90, kh = (k.H - 3 * k.ara) / 4; room(H + 9); y += 4; img('piramit', L, y, 78, H); T('Payı', L + 148, y + 1, 8, 'ink2', 0, 'right'); T('Dengeli', L + CW, y + 1, 8, 'ink2', 0, 'right');
        k.kat.forEach((q, i) => { const yy = y + (k.y0 - i * (kh + k.ara) - kh / 2) * s; T(q.ad, x, yy, 11, 'ink', 1); T(q.durum, x, yy + 4.6, 9, q.et > 0 ? 'brand' : q.et ? 'ink2' : 'good'); T(q.pay, L + 148, yy + 1.6, 12, 'ink', 1, 'right'); T(q.den, L + CW, yy + 1.6, 10, 'ink2', 0, 'right'); }); y += H + 5; bos = false; },
      hoca(b) { const k = b.hoca, r = k.kucuk ? 26 : 38, x = L + r + 7, sz = k.kucuk ? 10 : 12, h = lh(sz), ls = bol(k.soz, sz, CW - r - 7), H = Math.max(r, ls.length * h + 9); room(H + 4); img(k.kim, L, y + (H - r) / 2, r, r); let q = y + (H - ls.length * h - 9) / 2; T(k.ad, x, q + 5, 14, 'ink', 1); if (k.is) { const w = d.getTextWidth(k.ad); T(k.is, x + w + 2.5, q + 5, 9, 'ink2'); } q += 9; ls.forEach(s => { T(s, x, q + h * 0.72, sz); q += h; }); y += H + 4; bos = false; },
      ko(b) { const k = b.ko, r = 23, x = L + r + 5, sag = 33, sz = 9.6, h = lh(sz), ls = bol(k.soz, sz, CW - r - 10 - sag), bs = bol(k.bir, 8, sag), H = Math.max(r, ls.length * h + 6) + 4.5; room(H); cizgi(y); img(k.kim, L, y + (H - r) / 2, r, r); let q = y + (H - ls.length * h - 6) / 2; T(k.ad, x, q + 4, 12, 'ink', 1); const w = d.getTextWidth(k.ad); T(k.is, x + w + 2.5, q + 4, 8.6, 'ink2'); q += 6; ls.forEach(s => { T(s, x, q + h * 0.72, sz); q += h; });
        const hs = 7 + bs.length * 3.7; q = y + (H - hs) / 2; if (k.say !== '–') T(k.say, L + CW, q + 5.6, 17, 'ink', 1, 'right'), bs.forEach((s, i) => T(s, L + CW, q + 10 + i * 3.7, 8, 'ink2', 0, 'right')); y += H; bos = false; },
      takvim(b) {
        const t = b.takvim, x0 = L + 11, c = (CW - 11) / 53.6, M = new Map(t.gun.map(g => [new Date(g.t).toDateString(), g])), son = new Date(t.son);
        for (const yil of t.yillar) { room(7 * c + 8); const j = new Date(yil, 0, 1), jw = (j.getDay() + 6) % 7; for (let m = 0; m < 12; m++) { const g = Math.round((new Date(yil, m, 1) - j) / DAY); T(ayS(new Date(yil, m, 15)), x0 + Math.floor((g + jw) / 7) * c, y + 2, 7, 'ink2'); } T(yil, L, y + 5 + 3.5 * c, 10.5, 'ink', 1);
          for (const q = new Date(yil, 0, 1, 12); q.getFullYear() === yil && q <= new Date(+son + DAY / 2); q.setDate(q.getDate() + 1)) { const i = Math.round((q - j) / DAY - 0.5) + jw, x = x0 + (Math.floor(i / 7) + 0.5) * c, yy = y + 4 + (i % 7 + 0.5) * c, g = M.get(q.toDateString()); if (g) { col(['data', 'orta', 'hr', 'yok'][g.z], 'Fill'); d.circle(x, yy, Math.min(1.6, 0.45 + g.km * 0.078), 'F'); } else { col('bos', 'Fill'); d.circle(x, yy, 0.2, 'F'); } }
          y += 7 * c + 7; }
        lejant(b.lej); bos = false;
      },
      gunler(b) { const V = b.gunler, H = 15, bw = CW / 7, m = Math.max(...V) || 1; room(H + 12); y += 5; V.forEach((v, i) => { const h = v / m * H, x = L + i * bw; col(v === m ? 'brand' : 'bos', 'Fill'); if (h) d.rect(x + 2, y + H - h, bw - 4, h, 'F'); T(v, x + bw / 2, y + H - h - 1.4, 8.6, 'ink', 1, 'center'); T(GUN[i], x + bw / 2, y + H + 4, 7.8, 'ink2', 0, 'center'); }); y += H + 7; bos = false; },
      gelisim(b) {
        const g = b.gelisim, H = 60, sx = L + 145; room(H + 4); const top = y + 3;
        if (g.cizgi) { const q = g.cizgi, ax = L + 9, aw = 78, alt = top + H - 11, V = q.rows.flatMap(r => r.hr), y0 = Math.min(...V) - 4, y1 = Math.max(...V) + 2, X = i => ax + i / (q.rows.length - 1) * aw, Y = v => alt - (v - y0) / (y1 - y0) * (alt - top); izgara(y0, y1, Y, ax, aw, v => num(v));
          q.z.forEach(([n, t], k) => { const c = ['data', 'z3', 'hr'][k], P = q.rows.map((r, i) => [X(i), Y(r.hr[k])]), e = P[P.length - 1]; col(c, 'Draw'); d.setLineWidth(k ? 0.5 : 0.85); d.setLineJoin('round'); yol(P, 'S'); col(c, 'Fill'); d.circle(e[0], e[1], 1, 'F'); T(n, e[0] + 2.6, e[1] - 0.2, 9, c, 1); T(t, e[0] + 2.6, e[1] + 3.1, 7.2, 'ink2'); });
          const i0 = g.cizgi.isaret, i = i0 && q.rows.findIndex(r => r.x === i0.x); if (i0 && i >= 0) { col('beyaz', 'Fill'); col('data', 'Draw'); d.setLineWidth(0.6); d.circle(X(i), Y(i0.y), 1.1, 'FD'); font(1, 7.8); const w = d.getTextWidth(i0.t) / 2; T(i0.t, Math.max(ax + w, Math.min(ax + aw - w, X(i))), Y(i0.y) + 4.6, 7.8, 'ink', 1, 'center'); }
          const her = Math.ceil(q.rows.length / 6); q.rows.forEach((r, i) => { const s = i === q.rows.length - 1; if (s || i % her === 0 && i < q.rows.length - 2) T(q.xf(r.x), X(i), alt + 4.5, 7.2, 'ink2', 0, 'center'); }); }
        // altıgen: ekrandaki gibi, puan 0–100
        const cy = top + 32, R = 19, P = (i, r) => { const a = (-90 + i * 360 / g.stat.length) * Math.PI / 180; return [sx + Math.cos(a) * r, cy + Math.sin(a) * r]; }, cok = f => g.stat.map((s, i) => P(i, f(s[1] || 0))); T('Statlar' + (g.ovr != null ? ', genel puan ' + g.ovr : ''), sx, top - 1, 9.6, 'ink', 1, 'center');
        col('acik', 'Fill'); yol(cok(v => R * v / 100), 'F', 1); col('rule', 'Draw'); d.setLineWidth(0.2); for (const k of [0.25, 0.5, 0.75, 1]) yol(cok(() => R * k), 'S', 1); col('brand', 'Draw'); d.setLineWidth(0.6); d.setLineJoin('round'); yol(cok(v => R * v / 100), 'S', 1);
        g.stat.forEach(([n, v], i) => { const [x, yy] = P(i, R + 2.5), c = Math.cos((-90 + i * 360 / g.stat.length) * Math.PI / 180), al = Math.abs(c) < 0.1 ? 'center' : c > 0 ? 'left' : 'right', dy = i === 0 ? -4 : i === 3 ? 3.5 : 0; T(v != null ? v : '–', x, yy + dy, 11.5, 'ink', 1, al); T(n, x, yy + dy + 3.2, 7.2, 'ink2', 0, al); });
        y = top + H + 1; bos = false;
      },
      model(b) {
        const m = b.model, H = 40, ax = L + 9, aw = CW - 11, V = m.pts.map(p => p.v), v0 = Math.min(...V) - 0.06, v1 = Math.max(...V) + 0.06, HR = m.pts.map(p => p.h).concat(m.a + m.b * v0, m.a + m.b * v1), y0 = Math.min(...HR) - 2, y1 = Math.max(...HR) + 2; room(H + 12); y += 1.5; const alt = y + H, X = v => ax + (v - v0) / (v1 - v0) * aw, Y = h => alt - (h - y0) / (y1 - y0) * H; izgara(y0, y1, Y, ax, aw, v => num(v));
        const s0 = Math.ceil(1000 / v1 / 30) * 30; for (let s = s0; 1000 / s > v0; s += 30) T(C.fmtPace(s), X(1000 / s), alt + 4, 7.2, 'ink2', 0, 'center');
        col('data', 'Fill'); m.pts.forEach(p => d.circle(X(p.v), Y(p.h), 0.85, 'F')); col('brand', 'Draw'); d.setLineWidth(0.6); d.line(X(v0), Y(m.a + m.b * v0), X(v1), Y(m.a + m.b * v1)); T(m.ad, L + CW - 2, alt - 2.5, 8.2, 'brand', 1, 'right');
        T('Tempo (dakika/km), dikeyde ortalama nabız', L + CW / 2, alt + 8.5, 7.8, 'ink2', 0, 'center'); y = alt + 11; bos = false;
      },
      // basamaklar: her biri bir renk, altında adı ve sınırı; ok değerin yeri
      basamak(b) { const { x, B } = b.basamak, w = CW / B.length; room(20); y += 4; if (x != null) { const q = L + x * w; col('ink', 'Fill'); d.triangle(q - 1.5, y - 2.6, q + 1.5, y - 2.6, q, y - 0.3, 'F'); } B.forEach((k, i) => { const now = x != null && Math.min(B.length - 1, Math.floor(x)) === i; col(k.c, 'Fill'); d.rect(L + i * w + 0.4, y + 0.3, w - 0.8, 3, 'F'); T(k.b, L + (i + 0.5) * w, y + 7.8, 10.4, now ? 'ink' : 'ink2', 1, 'center'); T(k.s, L + (i + 0.5) * w, y + 11.6, 8, 'ink2', 0, 'center'); if (k.n) T(k.n, L + (i + 0.5) * w, y + 15, 8, 'ink2', 0, 'center'); }); y += B[0].n ? 18 : 14.5; bos = false; },
      puanlar(b) { const x = L + 34, w = CW - 34 - 12; for (const s of b.puanlar) { room(11.5); T(s.ad, L, y + 4.2, 10.4, 'ink', 1); col('rule', 'Fill'); d.rect(x, y + 1.6, w, 2.6, 'F'); col('brand', 'Fill'); d.rect(x, y + 1.6, w * s.v / 100, 2.6, 'F'); T(num(s.v), L + CW, y + 4.8, 12.5, 'ink', 1, 'right'); T(s.t, x, y + 8, 8, 'ink2'); y += 11.3; } bos = false; },
      ayak(b) { for (const a of b.ayak) { room(9); T(a.ad + (a.eski ? ' (emekli)' : ''), L, y + 3.8, 9.4); T(num(a.km) + ' km', L + CW, y + 3.8, 9.4, 'ink', 1, 'right'); col('rule', 'Fill'); d.rect(L, y + 5.4, CW, 1.1, 'F'); col(a.eski ? 'yok' : a.km >= b.sinir + 200 ? 'bad' : a.km >= b.sinir ? 'orta' : 'good', 'Fill'); d.rect(L, y + 5.4, CW * Math.min(1, a.km / (b.sinir + 200)), 1.1, 'F'); y += 9.4; } bos = false; },
      defter(b) { const r = 23; room(r + 3); img('beden', L, y, r, r); const y0 = y, s0 = d.getNumberOfPages(); for (const t of b.defter) { room(bol(t, 9.6, CW - r - 5).length * lh(9.6, 1.45)); para(t, 9.6, 0, 'ink', L + r + 5, CW - r - 5); y += 1.2; } if (d.getNumberOfPages() === s0) y = Math.max(y, y0 + r); y += 2; },
      dl(b) { // iki sütun: ek bölümü tek sayfaya sığsın
        const w = (CW - 9) / 2, H = b.dl.map(([k, t]) => { const ls = bol(t, 8.2, w); return ls.length * lh(8.2) + 7.5; }), top = y; let x = L, yari = H.reduce((a, c) => a + c, 0) / 2; b.dl.forEach(([k, t], i) => { if (x === L && y - top >= yari - H[i] / 2 || y + H[i] > PH - BOT) { if (x === L) { x = L + w + 9; y = top; } else { page(); x = L; } } T(k, x, y + 3.4, 9.2, 'ink', 1); y += 4.8; for (const s of bol(t, 8.2, w)) { T(s, x, y + lh(8.2) * 0.72, 8.2, 'ink2'); y += lh(8.2); } y += 2.7; }); bos = false;
      },
      tanit(b) {
        page(); T('Bu raporu K.A.U hazırladı', L, y + 7.5, 24, 'ink', 1); y += 12; para('Koşuları saatten, Strava\'dan ya da koşu dosyalarından okuyan, koşucusunu tanıdıkça planını ona göre kuran kişisel koşu antrenörü. Android için, Türkçe, ücretsiz ve açık kaynak.', 11.5, 0, 'ink2', L, CW - 8); y += 6;
        const E = [['karakter', 'Karakter', 'Altı stat, koşu derecesi ve seviye.'], ['ekip', 'Antrenör ekibi', 'Uykuna, yüküne ve söylediklerine bakıp günün koşusunu seçer.'], ['kosular', 'Koşular', 'Her koşunun haritası, gücü ve yorumu.'], ['analiz', 'Analiz', 'Yük, gelişim, toparlanma ve uyku.']], w = (CW - 15) / 4, h = w * 1720 / 800;
        E.forEach(([k, t, s], i) => { const x = L + i * (w + 5); img('ekran-' + k, x, y, w, h); col('rule', 'Draw'); d.setLineWidth(0.25); d.roundedRect(x, y, w, h, 3, 3, 'S'); T(t, x, y + h + 6, 10.4, 'ink', 1); bol(s, 8.6, w).forEach((ln, j) => T(ln, x, y + h + 10.4 + j * 4.1, 8.6, 'ink2')); }); y += h + 25;
        T('Ekran görüntülerindeki koşucu ve sayılar uydurmadır.', L, y, 7.6, 'ink2'); y += 9;
        const I = [['Kişiye özel', 'Bölgeler ve tempolar genel tablolardan değil, koşucunun kendi koşularından hesaplanır.'], ['Kendini sınar', b.tanit.sapma], ['Bilime dayanır', 'Yöntemlerin kaynakları bir önceki sayfada yazar.'], ['Veriler telefonda kalır', 'K.A.U\'nun sunucusu yok, koşular ve sağlık kayıtları telefonda durur.']], iw = (CW - 12) / 2;
        for (let i = 0; i < 4; i += 2) { let en = 0; [0, 1].forEach(j => { const x = L + j * (iw + 12), ls = bol(I[i + j][1], 9.4, iw); T(I[i + j][0], x, y + 3.6, 10.4, 'ink', 1); ls.forEach((s, k) => T(s, x, y + 8.4 + k * 4.6, 9.4, 'ink2')); en = Math.max(en, ls.length); }); y += 9 + en * 4.6 + 3; }
        y += 2; cizgi(y); y += 8; const q = 30, n = QR.length, a = q / n; col('ink', 'Fill'); QR.forEach((s, r) => [...parseInt(s, 16).toString(2).padStart(n, '0')].forEach((v, c) => { if (v === '1') d.rect(L + c * a, y + r * a, a + 0.02, a + 0.02, 'F'); })); d.link(L, y, CW, q, { url: 'https://' + ADRES });
        const x = L + q + 9; T('Sen de dene', x, y + 7, 15, 'ink', 1); T('Kodu telefonunla okut ya da şu adresi aç:', x, y + 13.5, 10); T(ADRES, x, y + 18.7, 10.4, 'ink', 1); T('Android 8 ve üstü. Saatin Intervals.icu\'ya bağlanabiliyor ya da koşunu dosya olarak verebiliyorsa yeter.', x, y + 25, 8.6, 'ink2');
      }
    };
    const ciz = b => { if (b.kapak) alt = b.alt; const k = Object.keys(F).find(k => k !== 'kap' && b[k] !== undefined); if (b.tbl) table(b.tbl); else if (b.kv) kvs(b.kv); else if (b.chart) chart(b.chart); else if (k === 'kapak') F.kapak(b.kapak); else F[k](b); };
    // Blokların boyu: başlık altındakinden, kısa tablo ve Eir'in notları ikiye bölünmesin; bölüm yalnız başlığı ve ilk parçası sığıyorsa sayfanın kalanında başlasın
    kuru = true; const ALAN = PH - BOT - TOP, boy = blocks.map(b => { if (b.kapak || b.tanit) return 0; y = TOP; bos = false; ciz(b); return y - TOP; }); kuru = false; d = belge(); y = TOP; bos = true;
    const bas = b => !!(b && (b.page || b.h)), en = i => { const b = blocks[i]; if (!b) return 0; if (bas(b)) return boy[i] + en(i + 1); const n = b.tbl && b.tbl.rows.length; return n > 12 ? boy[i] * 7 / (n + 1) : boy[i] <= ALAN ? boy[i] : 0; }; // uzun tablo bölünebilir: en az altı satırı başlığıyla aynı sayfada
    // Grafik, liste ve tablonun altındaki açıklama tek başına öteki sayfaya geçmesin
    const sig = i => { const h = en(i) + (blocks[i + (bas(blocks[i]) ? 0 : 1)]?.s && !bas(blocks[i]) ? boy[i + 1] : 0); if (!bos && h <= ALAN + 30 && y + h > PH - BOT + 0.5) page(); };
    blocks.forEach((b, i) => { if (!b.kapak && !b.tanit && !F.kap && !(i && bas(blocks[i - 1]))) sig(i); ciz(b); });
    const n = d.getNumberOfPages();
    for (let i = 2; i <= n; i++) { d.setPage(i); img('simge', L, PH - 14.6, 5.4, 5.4); T('K.A.U · Koşu Analiz Uygulaması', L + (resim.simge ? 7.4 : 0), PH - 11, 7.6, 'ink2'); T(alt + ' · ' + i + ' / ' + n, L + CW, PH - 11, 7.6, 'ink2', 0, 'right'); }
    return new Uint8Array(d.output('arraybuffer'));
  }

  const api = { build, pdf, gorsel };
  if (typeof module !== 'undefined') module.exports = api; else root.REPORT = api;
})(this);

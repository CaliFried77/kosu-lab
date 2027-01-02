// Kişisel model ve antrenör mantığı. Girdi: normalize koşular + performans önbelleği. Saf; tarayıcıda window.COACH.
(function (root) {
  const RM = root.RM || require('./model.js');
  // Antrenör ekibi (app/ekip). Anahtar: ayarlardaki ekip (A.prefs.ekip); kapalıyken bu dosya eskisi gibi karar verir
  const HOCA = root.EKIP ? root.EKIP.hoca : require('./ekip/hoca.js'), EKA = root.EKIP ? root.EKIP.ayar : require('./ekip/ayar.js'), BESIN = root.EKIP ? root.EKIP.besin : require('./ekip/besin.js'), yeni = A => !!(A && A.prefs && A.prefs.ekip);
  // Ekip dilindeki notlar (ekip/not.js): söz, güne göre sırayla. i: o durumun kaçıncı sözü (sırası anlam taşıyanlarda)
  const EKG = root.EKIP ? root.EKIP.gelisim : require('./ekip/gelisim.js');
  const INC = root.INCELEME || require('./inceleme.js'), KAY = root.KAYMA || require('./kayma.js'), PIR = root.PIRAMIT || require('./piramit.js');
  const NOT = root.EKIP ? root.EKIP.not : require('./ekip/not.js'), { saat: SA, sayi: SY } = root.EKIP ? root.EKIP.ortak : require('./ekip/ortak.js'), gunde = (A, n) => lday(A ? A.now : Date.now()) % n, N = (A, kim, k, d, i) => NOT.soyle(lday(A.now), kim, k, d, i), BIR = (...a) => a.filter(Boolean).join(' ');
  // alt antrenörün uyarısı bugün Kheiron'un kararına girdi mi: "istedim" sözü ancak o zaman söylenir
  const istedi = (A, kim) => { if (!yeni(A)) return false; const K = weekPlan(A).ekip; return K.adim > 0 && K.sebep.some(r => r.kim === kim) || K.raporlar.some(r => r.kim === kim && r.haftalik); };
  // Koşu 22:00'den sonra mı bitti (00:30 da o güne sayılır): o gece sözler uykuya göre seçilir, ertesi gün lday değişince biter.
  // 1: koşunun günündeyiz. 2: gün 04:00'te dönmüş ama koşudan geleli iki saat olmamış, gece sürüyor. Kararı ve planı etkilemez
  const gecBitti = A => { const r = yeni(A) && A.runs.at(-1); if (!r) return 0; const son = r.t + r.time * 1e3; return son < dayStart(r.t) + EKA.gecSaat * 36e5 ? 0 : lday(r.t) === lday(A.now) ? 1 : A.now - son < 2 * 36e5 ? 2 : 0; };
  const ORTAK = root.EKIP ? root.EKIP.ortak : require('./ekip/ortak.js');
  // Eir'in soruları (ekip/eir*.js): yazdıkları planı yalnız burada, etki() ile değiştirir
  const EIR = root.EKIP ? root.EKIP.eir : ['', '-saglik', '-kosu', '-kaydir', '-hava', '-durum', '-aksam', '-usen', '-ara', '-duzen', '-tanis', '-defter', '-ertesi', '-tur', '-gunluk', '-egilim', '-tani', '-sor', '-haber', '-ufak', '-gordu'].map(x => require('./ekip/eir' + x + '.js'))[0], eirNe = A => yeni(A) ? EIR.etki(A) : null, eirKayit = (A, J = A.prefs?.journal || {}) => yeni(A) ? EIR.gunluk(A, J) : J;
  const DAY = 864e5;
  const T = r => r.t; // ms
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  // Antrenman günü yerel saatle 04:00'te değişir (o saatte hâlâ uyumadıysan uyuyana kadar sürer, bkz. awake): gece yarısından sonra, yatmadan yapılan koşu önceki güne sayılır
  const DAY_CUT = 4 * 36e5;
  // Analiz pencereleri (gün), tek yerde: kartlar etikette bunları yazar. recent: yoğunluk, en uzun koşu, sıklık; ready: hazırlık uzun koşusu (en uzun 3), readyWk: hazırlık haftalık km
  const WIN = { recent: 56, ready: 70, readyWk: 42, prof: 84, model: 180 };
  // Yoğunluk dağılımı (tek tanım): koşu süresinin payı; kolay = ortalama nabız < %90 LTHR (RM.EASY_MAX, Friel Z1–Z2), orta %90–95, sert ≥ %95. Nabızsız koşu sayılmaz.
  function mixOf(runs, hrOf, lthr) { const b = [0, 0, 0]; for (const r of runs) { const h = hrOf(r); if (h) b[h < RM.EASY_MAX * lthr ? 0 : h < 0.95 * lthr ? 1 : 2] += r.time; } const T = b[0] + b[1] + b[2]; return T ? b.map(x => x / T) : null; }
  const WK_N = 2; // haftalık koşu sayısı varsayılanı (Karar 2)
  // Uyumadan gün değişmez: LATE[k] = 04:00'te başlamamış k gününün gerçek başlangıcı (ms), bkz. awake. ldayT(k) = günün başlangıcı (çoğu gün 04:00).
  let LATE = {};
  const setLate = o => { LATE = o || {}; }, day4 = k => k * DAY + 36e5;
  const lday = t => { const k = Math.floor((t - 36e5) / DAY); return t < LATE[k] ? k - 1 : k; };
  // Saat yatış saatini göndermiyor, yalnız uyku süresi geliyor (Intervals.icu sleepSecs). 04:00'ten sonra hâlâ uyanık olunduğu uygulamanın kullanımından
  // anlaşılır. m = {t: son kullanım, s: aralarında 3 saatten uzun boşluk olmayan kullanımların ilki, late}. Zincir 02:00'den önce başlamış (o saatten sonra
  // uyanıp erken koşuya çıkan karışmasın) ve o günün uykusu kayda geçmemişse önceki gün sürer; en geç 12:00'de gün değişir. sl: bugünün uykusu (saat).
  // Uyku kaydı gelince uykunun en geç başlayabileceği an bellidir: şimdi − uyku süresi.
  // shortcut: uygulama gece hiç açılmazsa 04:00 kuralı kalır; saat yatış saatini gönderirse burası onunla değişmeli
  const AWAKE_GAP = 3 * 36e5, AWAKE_MAX = 8 * 36e5;
  function awake(m, now, sl) {
    const k = Math.floor((now - 36e5) / DAY), d = day4(k), late = { ...m.late }, on = m.t <= now && now - m.t < AWAKE_GAP, s = on ? m.s : now;
    if (sl > 0) { if (late[k]) late[k] = Math.min(late[k], now - sl * 36e5); }
    else if (on && s <= d - 2 * 36e5 && now < d + AWAKE_MAX && m.t < (late[k] || d)) late[k] = Math.min(now + AWAKE_GAP, d + AWAKE_MAX);
    else if (late[k] > m.t) late[k] = m.t + 1; // uzun boşluk: uyku son kullanımdan sonra başladı
    return { t: now, s, late };
  }
  const ldayT = k => Math.max(day4(k), LATE[k] || 0);

  function bestEfforts(runs, perf, from, to, filter) {
    const best = {};
    for (const r of runs) {
      const p = perf[r.id]; if (!p || r.t < from || r.t > to) continue;
      for (const k in p.be) { const d = RM.DIST[k], s = p.be[k]; if (!d || !(s > 0)) continue; if (filter && !filter(r, d, p)) continue; if (!best[k] || s < best[k].s) best[k] = { k, d, s, t: r.t, id: r.id }; }
    }
    return Object.values(best).sort((a, b) => a.d - b.d);
  }
  const vdotOf = e => RM.vdot(e.d, e.s);
  const maxVdot = eff => eff.filter(e => e.d >= 1609 && e.s >= 210).reduce((m, e) => { const v = vdotOf(e); return v > m.v ? { v, e } : m; }, { v: 0, e: null });
  // Koşu gücü (VDOT): efor ilk 120 gün tam sayılır, sonra payı haftada 0,15 VDOT azalır, bir yıldan eskisi sayılmaz. Önce 120. günde birden düşüyordu: formu değişmeyen
  // koşucunun VDOT'u, eşik temposu ve ona bağlı antrenman tempoları tek günde yavaşlıyor, yeni eforlar da yavaş tempolardan geldiği için geri gelmiyordu.
  // eff: her mesafenin bu payla en iyi eforu (s ve t gerçek değerler, g payı düşülmüş VDOT)
  const EFOR_GUN = 120, ESKI = 0.15, guncelV = (e, at, gun = EFOR_GUN) => vdotOf(e) - ESKI * Math.max(0, (at - e.t) / DAY - gun) / 7;
  const eforTum = (runs, perf, at, filter) => runs.filter(r => r.t >= at - 365 * DAY && r.t <= at && perf[r.id]).flatMap(r => Object.entries(perf[r.id].be || {}).filter(([k, s]) => RM.DIST[k] && s > 0 && (!filter || filter(r, RM.DIST[k], perf[r.id]))).map(([k, s]) => ({ k, d: RM.DIST[k], s, t: r.t, id: r.id })));
  function guc(runs, perf, at, filter) {
    const tum = eforTum(runs, perf, at, filter), en = {}; for (const x of tum) { const e = { ...x, g: guncelV(x, at) }; if (!en[e.k] || e.g > en[e.k].g) en[e.k] = e; }
    const eff = Object.values(en).sort((a, b) => a.d - b.d), V = eff.filter(e => e.d >= 1609 && e.s >= 210).reduce((m, e) => e.g > m.v ? { v: e.g, e } : m, { v: 0, e: null });
    return { eff, V, tum };
  }

  // 7.2–7.4 Koşu sınıfı: WMA yaş derecesi (Alan Jones 2025 yol tabloları) son 12 ayın en iyi eforlarından. Yaş = efor yılı − doğum yılı (yalnız yıl bilindiği için ±1).
  // Genel = 5K/10K/YM yaş derecelerinin en yüksek ikisinin ortalaması (tek mesafe varsa o). Sürat = 1 mil/5K, Dayanıklılık = YM ve üstü, yoksa 15K–20K, yoksa 10K (en yüksek).
  // Aerobik motor = VDOT'un FRIEND yüzdeliği (laboratuvar ölçümü değil: yaklaşık). Geçen yıl = aynı hesap 365 gün önce.
  const CLS = { all: ['Fastest5k', 'Fastest10k', 'FastestHalfMarathon'], spd: [['FastestMile', 'Fastest5k']], end: [['FastestHalfMarathon', 'Fastest30k', 'FastestMarathon'], ['Fastest15k', 'Fastest10Mile', 'Fastest20k'], ['Fastest10k']] };
  const KNAME = { FastestMile: '1 mil', Fastest3k: '3K', Fastest2Mile: '2 mil', Fastest5k: '5K', Fastest5Mile: '5 mil', Fastest10k: '10K', Fastest15k: '15K', Fastest10Mile: '10 mil', Fastest20k: '20K', FastestHalfMarathon: 'Yarı maraton', Fastest30k: '30K', FastestMarathon: 'Maraton' };
  function classAt(runs, perf, by, female, at) {
    const eff = bestEfforts(runs, perf, at - 365 * DAY, at), ag = {};
    for (const e of eff) { const p = RM.ageGrade(e.k, e.s, new Date(e.t).getFullYear() - by, female); if (p != null) ag[e.k] = { ...e, p, n: KNAME[e.k] }; }
    const top = (ks, n) => ks.map(k => ag[k]).filter(Boolean).sort((a, b) => b.p - a.p).slice(0, n);
    const all = top(CLS.all, 2), p = all.length ? mean(all.map(x => x.p)) : null;
    const spd = top(CLS.spd[0], 1)[0] || null, end = CLS.end.map(g => top(g, 1)[0]).find(Boolean) || null;
    const v = guc(runs, perf, at).V.v || null, q = v ? RM.friendPct(v, new Date(at).getFullYear() - by, female) : null;
    return { p, g: RM.gradeOf(p), used: all, spd: spd && { ...spd, g: RM.gradeOf(spd.p) }, end: end && { ...end, g: RM.gradeOf(end.p) }, aero: v ? { v, q, g: RM.friendGrade(q) } : null, ag };
  }
  function classes(A, S) {
    const by = +S.by; if (!(by > 1900 && by <= new Date(A.now).getFullYear() - 5)) return null;
    const f = !!S.female, now = classAt(A.runs, A.perf, by, f, A.now);
    return { ...now, by, female: f, ver: RM.WMA.ver, prev: classAt(A.runs, A.perf, by, f, A.now - 365 * DAY) };
  }

  // 7.5–7.6 Yetenekler: veriden ortaya çıkar, verilmez (katalog: "K.A.U: Tüm koşu yetenekleri kataloğu").
  // Koşu yeteneği (run): her uygun koşu eşiği geçer ya da geçmez. Uyanış: son 10 uygunun en az `wake`'inde (varsayılan 7) geçti.
  // Kazanım: art arda N uygun koşuda geçti (win gün içinde). En az `need` (10) uygun koşu yoksa değerlendirilmez: "veri birikiyor".
  // Durum yeteneği (agg): o tarihteki durum (seri, oran, iki dönem farkı); son 52 hafta haftalık taranır. Bir kez açılan silinmez;
  // 8 haftadır gösterilmediyse uykuda (Barbieri 2024: 8 haftada VO2max ~%13 düşer). Seviye: lv[i](geçen koşular | durum) en yüksek tutan basamak.
  // Yeni yetenek = bu listeye bir satır: ad, grup, filtre (ok), ölçü (val), eşik (pass), seviyeler (lv, lvTxt), dayanak (tag).
  const DECK = ['race', 'tempo', 'thr', 'ltempo'], twice = f => ps => ps.filter(f).length >= 2, atLeast = n => ps => ps.length >= n;
  const hourOf = r => r.timeUncertain ? NaN : new Date(r.t+3*36e5).getUTCHours(), night = r => hourOf(r) >= 21 || hourOf(r) < DAY_CUT / 36e5, dawn = r => !night(r) && hourOf(r) < 7;
  const pct1 = x => '%' + (Math.round(x * 1000) / 10).toString().replace('.', ','), sgnP = x => (Math.round(x * 1000) < 0 ? '−' : Math.round(x * 1000) > 0 ? '+' : '') + pct1(Math.abs(x));
  const ABIL = [
    { key: 'iron', name: 'Demir Kalp', grp: 'Fizyoloji', type: 'run', N: 3, win: 28, what: 'Uzun koşuda nabzının aynı tempoda neredeyse hiç yükselmemesi (tempo, yokuş, rüzgâr ve sıcak ayrılınca kalan kayma %3\'ün altında)', elig: 'en az 40 dakikalık, iki yarısı birbirine yakın tempoda geçen ve nabzı kayıtlı koşular',
      tag: '[Kural] %3 kendi seçimimiz, TrainingPeaks\'in %5\'lik sınırı tempoyu ve havayı ayırmayan eski hesap içindi; [Bilim] maratonda nabız kaymasını düşük tutanlar belirgin biçimde hızlı bitirdi (Smyth 2022)',
      ok: (r, q) => r.time >= 2400 && q.p != null && q.s && !RM.mixed(q.k) && q.k !== 'prog', val: q => q.p, pass: x => x < KAY.RAHAT, fmt: pct1,
      lv: [3600, 5400, 7200].map(t => twice(e => e.r.time >= t)), lvTxt: ['İki kez 60 dk', 'iki kez 90 dk', 'iki kez 120 dk'] },
    { key: 'clock', name: 'Saat Gibi', grp: 'Tempo ve strateji', type: 'run', N: 5, what: 'Hızlı koşularda her kilometreyi neredeyse aynı tempoda koşmak (kilometreler arası oynama %3\'ün altında)', elig: 'en az 5 km\'lik tempo, eşik ve yarış koşuları (interval ve progresif hariç)',
      tag: '[Bilim] eşit tempo en verimlisi (Haney ve Mercer 2011; Wu ve Abbiss 2014); %3 sınırı [Oyun]',
      ok: (r, q, c) => DECK.includes(c.k) && r.dist >= 5000 && q.c != null && !RM.mixed(q.k) && q.k !== 'prog', val: q => q.c, pass: x => x < 0.03, fmt: pct1,
      lv: [twice(() => true), twice(e => e.r.dist >= 9900), twice(e => e.r.dist >= 21000)], lvTxt: ['İki uygun koşu', 'iki kez 9,9 km+', 'iki kez 21 km+'] },
    { key: 'neg', name: 'Geç Açılan', grp: 'Tempo ve strateji', type: 'run', N: 5, what: 'İkinci yarıyı ilk yarıdan en az %1 hızlı koşmak', elig: 'en az 8 km\'lik tempo, yarış ve uzun koşular (interval hariç)',
      tag: '[Bilim] uzun mesafede eşit ya da giderek hızlanan koşu verimli (Wu ve Abbiss 2014); %1 sınırı [Oyun]',
      ok: (r, q, c) => (DECK.includes(c.k) || c.k === 'long' || c.k === 'prog') && r.dist >= 8000 && q.h != null && !RM.mixed(q.k), val: q => q.h, pass: x => x <= -0.01, fmt: sgnP,
      lv: [9900, 21000, 42000].map(d => twice(e => e.r.dist >= d)), lvTxt: ['İki kez 9,9 km+', 'iki kez 21 km+', 'iki kez 42 km+'] },
    { key: 'kick', name: 'Son Sprint', grp: 'Tempo ve strateji', type: 'run', N: 5, wake: 6, what: 'Son kilometreyi koşunun ortalamasından en az %5 hızlı koşmak', elig: 'en az 5 km\'lik, son kilometresinde durulmamış koşular',
      tag: '[Bilim] bitiriş atağı makalelerde var ama belirli bir sınırı yok (Wu ve Abbiss 2014); %5 ve %60 sınırları [Oyun]',
      ok: (r, q) => r.dist >= 5000 && q.l != null, val: q => q.l, pass: x => x <= -0.05, fmt: sgnP,
      lv: [-0.05, -0.08, -0.12].map(y => twice(e => e.x <= y)), lvTxt: ['İki kez %5', 'iki kez %8', 'iki kez %12 daha kısa süre'] },
    { key: 'owl', name: 'Gece Kuşu', grp: 'Alışkanlık ve istikrar', type: 'run', N: 5, wake: 6, opp: 'lark', what: 'Koşularının en az %60\'ına 21:00 ile 04:00 arasında başlamak', elig: 'bütün koşular',
      tag: '[Oyun] koşunun saati dayanıklılığı pek etkilemiyor (Knaier 2022); bu yetenek performansını değil alışkanlığını anlatır',
      ok: () => true, val: (q, r) => hourOf(r), pass: (x, r) => night(r), fmt: x => String(x).padStart(2, '0') + ':00', any: true,
      lv: [10, 30, 100].map(atLeast), lvTxt: ['10', '30', '100 gece koşusu'] },
    { key: 'lark', name: 'Şafak Koşucusu', grp: 'Alışkanlık ve istikrar', type: 'run', N: 5, wake: 6, opp: 'owl', what: 'Koşularının en az %60\'ına 04:00 ile 07:00 arasında başlamak', elig: 'bütün koşular',
      tag: '[Oyun] koşunun saati dayanıklılığı pek etkilemiyor (Knaier 2022); bu yetenek performansını değil alışkanlığını anlatır',
      ok: () => true, val: (q, r) => hourOf(r), pass: (x, r) => dawn(r), fmt: x => String(x).padStart(2, '0') + ':00', any: true,
      lv: [10, 30, 100].map(atLeast), lvTxt: ['10', '30', '100 şafak koşusu'] },
    { key: 'range', name: 'Uzak Menzil', grp: 'Fizyoloji', type: 'agg', need: 2, unit: 'mesafe', what: 'Mesafe iki katına çıkınca az yavaşlamak (yavaşlama katsayın 1,06\'nın altında)', elig: 'son 12 ayda yarış hızında koştuğun, biri ötekinin en az iki katı olan iki mesafe',
      tag: '[Bilim] katsayı ortalama koşucuda 1,06 (Riegel 1981), amatörlerde 1,07 (Vickers ve Vertosick 2016)',
      st: (A, at, M) => {
        const b = {}; for (const e of M.race(at)) b[e.k] = e;
        const ks = Object.values(b).sort((x, y) => x.d - y.d), kOf = (x, y) => Math.log(y.s / x.s) / Math.log(y.d / x.d), pr = [];
        for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) if (ks[j].d >= 1.9 * ks[i].d) pr.push({ a: ks[i], b: ks[j], k: kOf(ks[i], ks[j]) });
        const best = pr.reduce((m, p) => !m || p.k < m.k ? p : m, null), has = (x, y) => b[x] && b[y] && kOf(b[x], b[y]) < 1.06;
        return { n: pr.length ? 2 : Math.min(1, ks.length), ok: !!best && best.k < 1.06, x: best ? best.k : null, txt: best ? KNAME[best.a.k] + '–' + KNAME[best.b.k] : '',
          lvl: [['Fastest5k', 'Fastest10k'], ['Fastest5k', 'FastestHalfMarathon'], ['Fastest10k', 'FastestMarathon']].filter(([x, y]) => has(x, y)).length };
      }, fmt: x => 'katsayın ' + x.toFixed(2).replace('.', ','), lvTxt: ['5K–10K', '5K–yarı maraton', '10K–maraton arasında'] },
    { key: 'calm', name: 'Sakin Kalp', grp: 'Gelişim ve geri dönüş', type: 'agg', need: 10, unit: 'kolay koşu', what: 'Aynı kolay tempoda nabzının son 8 haftada, önceki 8 haftaya göre en az %3 düşmesi', elig: 'ortalama nabzı eşik nabzının %90\'ının altında kalan koşular, iki dönemin her birinde en az 5 tane',
      tag: '[Bilim] aerobik gelişimi en iyi koşu nabzı gösterir; nabız zaten yaklaşık %3 oynadığı için sınır %3 (Buchheit 2014)',
      st: (A, at) => {
        const ez = A.withHr.filter(r => r.t <= at && r.t > at - 112 * DAY && A.perf[r.id].hr < RM.EASY_MAX * A.lthr), w1 = ez.filter(r => r.t <= at - 56 * DAY), w2 = ez.filter(r => r.t > at - 56 * DAY);
        if (w1.length < 5 || w2.length < 5) return { n: ez.length, ok: false, x: null };
        // 8.7 sıcaklık: kişisel nabız ~ hız + sıcaklık modeli (A.regT) varsa her koşunun nabzı ortanca sıcaklığa (Tref) taşınır;
        // yoksa ve iki dönemin ortalama sıcaklığı 5 °C'den fazla farklıysa ölçülemez (sıcaklık farkı kondisyon değişimi sanılır)
        const T = r => r.wx && Number.isFinite(r.wx.temperature) ? r.wx.temperature : null, cT = A.regT && A.regT.b > 5 && isFinite(A.regT.c) && A.Tref != null ? A.regT.c : null;
        const hr = r => A.perf[r.id].hr - (cT != null && T(r) != null ? cT * (T(r) - A.Tref) : 0), mT = w => { const t = w.map(T).filter(x => x != null); return t.length ? mean(t) : null; };
        if (cT == null && mT(w1) != null && mT(w2) != null && Math.abs(mT(w1) - mT(w2)) > 5) return { n: ez.length, ok: false, x: null, na: 'iki dönemin sıcaklığı ' + Math.round(Math.abs(mT(w1) - mT(w2))) + ' °C farklı; nabız farkının sebebi hava olabilir' };
        const vr = ez.map(r => r.v).sort((a, b) => a - b)[ez.length >> 1], fit = w => { const f = RM.linreg(w.map(r => r.v), w.map(hr)); return f && f.b > 0 ? f.a + f.b * vr : mean(w.map(hr)); };
        const x = fit(w2) / fit(w1) - 1;
        return { n: ez.length, ok: x <= -0.03, x, lvl: [-0.03, -0.05, -0.08].filter(y => x <= y).length };
      }, fmt: sgnP, lvTxt: ['%3', '%5', '%8 düşüş'] },
    { key: 'chain', name: 'Zincir', grp: 'Alışkanlık ve istikrar', type: 'agg', need: 10, unit: 'koşu', what: 'Haftalık koşu hedefine (Ayarlar) art arda en az 4 hafta ulaşmak', elig: 'bütün koşular',
      tag: '[Bilim] antrenmanı aksatmamak başarı şansını artırıyor (Drew, Raysmith ve Charlton 2017); hafta sayıları [Oyun]. Günlük seri bilerek yok, çünkü dinlenmeyi cezalandırırdı',
      st: (A, at, M) => {
        const wk = k => k - (new Date(ldayT(k)).getUTCDay()+6)%7;
        const cache = M.chain ||= {counts:{},n:0,rows:[...A.runs].sort((a,b)=>a.t-b.t)};
        const cnt=cache.counts;
        while (cache.n<cache.rows.length && cache.rows[cache.n].t<=at) {
          const w=wk(lday(cache.rows[cache.n++].t)); cnt[w]=(cnt[w]||0)+1;
        }
        const n=cache.n;

        const cur=wk(lday(at)), goal=k=>A.prefs?.weekGoals?.[k]||A.wkN; let s = (cnt[cur] || 0) >= goal(cur) ? 1 : 0; for (let w = cur - 7; (cnt[w] || 0) >= goal(w) || yeni(A) && EIR.araHafta(A, w); w -= 7) if ((cnt[w] || 0) >= goal(w)) s++; // ara haftası sayıyı bozmaz, ilerletmez
        return { n, ok: s >= 4, x: s, lvl: [4, 12, 26].filter(y => s >= y).length };
      }, fmt: x => x + ' hafta', lvTxt: ['4', '12', '26 hafta'] }
  ];
  function abilities(A) {
    const dec = A.dec || {}, cls = {}, kindOf = r => cls[r.id] || (cls[r.id] = classify(r, A)), rc = {};
    const M = { race: at => rc[at] || (rc[at] = bestEfforts(A.runs, A.perf, at - 365 * DAY, at, (r, d, p) => d >= 3000 && d >= 0.75 * r.dist && p.hr >= 0.93 * A.lthr && !RM.mixed(A.dec?.[r.id]?.k))) };
    const out = ABIL.map(a => {
      const base = { key: a.key, name: a.name, grp: a.grp, what: a.what, elig: a.elig, tag: a.tag, lvTxt: a.lvTxt, type: a.type, N: a.N, need: a.need || 10, unit: a.unit || 'uygun koşu', wake: a.wake || 7, opp: a.opp };
      if (a.type === 'agg') {
        // son 52 hafta haftalık: ilk açıldığı ve son tuttuğu an; seviye geçmişteki en yüksek
        let at = null, last = null, lvl = 0, cur = null;
        for (let i = A.runs.length ? Math.ceil((A.now - A.runs.reduce((t,r)=>Math.min(t,r.t),A.now))/(7*DAY)) : 52; i >= 0; i--) { const t = A.now - i * 7 * DAY, q = a.st(A, t, M); if (!i) cur = q; if (q.ok) { at = at || t; last = t; lvl = Math.max(lvl, q.lvl || 0); } }
        return { ...base, lastSuccess:last, rule:2, n: cur.na ? 0 : cur.n, na: cur.na, x: cur.x, xs: cur.x != null ? a.fmt(cur.x) + (cur.txt ? ' (' + cur.txt + ')' : '') : null, at, how: at ? 'wake' : null, lvl, sleep: !!at && A.now - last > 56 * DAY, ok: cur.ok };
      }
      const el = A.runs.filter(r => r.t <= A.now && (!a.any || !r.timeUncertain) && (a.any || dec[r.id] && a.ok(r, dec[r.id], kindOf(r)))).map(r => { const x = a.val(dec[r.id] || {}, r); return { r, x, pass: a.pass(x, r) }; });
      const need = base.need, W = base.wake;
      // at: ilk açıldığı koşu (en az `need` uygun koşu birikmişken); how: Uyanış koşulu bir kez bile tuttuysa Uyanış, yoksa Kazanım
      let at = null, wake = false;
      for (let i = need - 1; i < el.length; i++) {
        const np = el.slice(Math.max(0, i - 9), i + 1).filter(e => e.pass).length;
        let st = 0; for (let j = i; j >= 0 && el[j].pass; j--) st++;
        const gain = st >= a.N && (!a.win || el[i].r.t - el[i - a.N + 1].r.t <= a.win * DAY);
        if (np >= W) wake = true; if (!at && (np >= W || gain)) at = el[i].r.t;
      }
      const last10 = el.slice(-10), np = last10.filter(e => e.pass).length; let streak = 0; for (let j = el.length - 1; j >= 0 && el[j].pass; j--) streak++;
      const passes = el.filter(e => e.pass), lastPass = passes[passes.length - 1], xs = el.map(e => e.x).filter(x => x != null).sort((p, q) => p - q);
      const lvl = at ? a.lv.filter(f => f(passes)).length : 0;
      return { ...base, lastSuccess:lastPass?.r.t, rule:2, n: el.length, np, n10: last10.length, streak, at, how: at ? (wake ? 'wake' : 'gain') : null, lvl, share: last10.length ? np / last10.length : 0,
        sleep: !!at && (!lastPass || A.now - lastPass.r.t > 56 * DAY), med: xs.length && !a.any ? xs[xs.length >> 1] : null, xs: xs.length && !a.any ? a.fmt(xs[xs.length >> 1]) : null };
    });
    // durum: open (açık), sleep (uykuda), lock (kilitli), wait (veri birikiyor), none (ölçülemiyor); zıt çiftten yalnız oranı yüksek olan açık
    for (const a of out) a.state = a.at ? (a.sleep ? 'sleep' : 'open') : a.n >= a.need ? 'lock' : a.n ? 'wait' : 'none';
    for (const a of out) { const o = a.opp && out.find(b => b.key === a.opp); if (o && a.at && o.at && (o.share > a.share || o.share === a.share && o.key < a.key)) { a.state = 'lock'; a.oppBy = o.name; } }
    return out;
  }

  // Tek bir tarih itibarıyla tüm metrikler (stat değişimi ve geri test için tekrar çağrılır)
  function analyze(D, S, asOf) {
    const now = asOf || Date.now();
    // Koşu içi olaylar ayıklanmış görünüm (D.dec, akıştan): tempo sabitken nabız sapması ve kısa hızlanma (+ toparlanma kuyruğu)
    // nabız–hız modeline, bölgeye ve türe girmesin diye ortalama nabız (dh) ve hız (dv) temizlenir. Antrenman yükü (TRIMP) gerçek nabızla kalır.
    const dec = D.dec || {}, cl = id => { const q = dec[id]; return q && (Math.abs(q.dh) >= 0.05 || Math.abs(q.dv) >= 0.002) ? q : null; };
    const g1 = dayStart(now) + DAY - 1; // geriye bakan pencereler antrenman gününün sonuna göre: saat ilerledikçe koşu pencereden düşüp gün içinde öneriyi değiştirmesin (27 Ara 2026)
    const J0 = yeni({ prefs: S }) && S.journal, bant = J0 ? new Set(D.runs.filter(r => +(J0['run' + r.id] || {}).bant).map(r => r.id)) : new Set(); // bantta koşulan: hız bandın sayısıdır, sanal koşu gibi modele ve en iyi eforlara girmez; süresi, nabzı ve yükü sayılır
    const runs = D.runs.filter(r => r.t <= now && !r.incomplete).sort((a, b) => a.t - b.t).map(r => { const q = cl(r.id); return q && q.dv ? { ...r, v: r.v + q.dv, v0: r.v } : r; }).map(r => bant.has(r.id) ? { ...r, sport: 'VirtualRun' } : r);
    const perf = Object.assign({}, D.perf); for (const id in dec) { const q = cl(id), p = perf[id]; if (q && p && p.hr && q.dh) perf[id] = { ...p, hr: p.hr + q.dh, hr0: q.lo ? p.hr + q.dh : p.hr, ...(q.lo ? { hrBad: p.hr } : {}) }; } for (const id of bant) if (perf[id]) perf[id] = { ...perf[id], be: {} }; // hr0: gerçekte atan nabız; bant koptuysa kayıt (hrBad) gerçek değildir
    // İnterval koşusu nabız–hız ilişkisi kuran hiçbir hesaba girmez: aralarda tempo düşükken nabız hâlâ yüksektir, ortalaması modeli yanıltır (Kerem, 23 Ara). Yükü ve en iyi eforları sayılır. Yarım kalan tempo da öyle: ortalamasında yürüyüş var.
    const noIv = r => !RM.mixed(dec[r.id]?.k), withHr = runs.filter(r => perf[r.id] && perf[r.id].hr && r.time >= 900 && r.v > 1.5 && noIv(r));
    const male = !S.female;

    // Maks. nabız: son 365 günde kaydedilen en yüksek değer (göğüs bandı verisi; filtre yok). Ayarlar'dan elle girilebilir.
    const hrmaxRun = runs.reduce((m, r) => r.t > g1 - 365 * DAY && perf[r.id] && perf[r.id].mx > (m ? perf[m.id].mx : 0) ? r : m, null), hrmaxAuto = hrmaxRun ? perf[hrmaxRun.id].mx : null;
    const validHR = x => Number.isFinite(+x) && +x > 0 && +x <= 260;
    // Hiç tam güç koşmamış kişide kayıttaki en yüksek nabız maksimum değildir. Yaşa göre beklenenin (208 − 0,7 × yaş, Tanaka 2001; SD ~7–10) 20 atım altındaysa beklenen kullanılır; 10–20 atım arasında ikisinin arası, yoksa tek koşu maksimumu 20 atım birden değiştiriyordu.
    const yas = +S.by > 1900 ? new Date(now).getFullYear() - +S.by : null, hrBek = yas >= 10 && yas <= 95 ? Math.round(208 - 0.7 * yas) : null, yasPay = hrBek != null && !(validHR(S.max) && +S.max > 70) && hrmaxAuto > 70 ? RM.clamp((hrBek - hrmaxAuto - 10) / 10, 0, 1) : 0;
    const hrmax = validHR(S.max) && +S.max > 70 ? +S.max : hrmaxAuto > 70 && hrmaxAuto <= 260 ? Math.round(hrmaxAuto + yasPay * (hrBek - hrmaxAuto)) : 190;
    const rest = [+S.rest, +S.restAuto, 60].find(x => validHR(x) && x < hrmax - 4);
    const warnings = [];
    if (S.max && +S.max !== hrmax) warnings.push('Maksimum nabız değeri kullanılmadı.');
    if (S.rest && +S.rest !== rest) warnings.push('Dinlenik nabız değeri kullanılmadı.');

    // Kişisel nabız ~ hız modeli (son 180 gün, yetersizse 365)
    let poolWin = WIN.model, pool = withHr.filter(r => (S.modelSport ? r.sport===S.modelSport : r.sport!=='VirtualRun' && r.sport!=='TrailRun') && r.t > g1 - poolWin * DAY); if (pool.length < 10) pool = withHr.filter(r => (S.modelSport ? r.sport===S.modelSport : r.sport!=='VirtualRun' && r.sport!=='TrailRun') && r.t > g1 - (poolWin = 365) * DAY);
    const reg = pool.length >= 6 ? RM.linreg(pool.map(r => r.v), pool.map(r => perf[r.id].hr)) : null;
    const regMAE = reg ? RM.looMAE(pool.map(r => r.v), pool.map(r => perf[r.id].hr)) : null;
    const wx = pool.filter(r => r.wx && Number.isFinite(r.wx.temperature));
    const validation=validatePulse(pool,perf), candidateT = RM.linreg2(wx.map(r => r.v), wx.map(r => r.wx.temperature), wx.map(r => perf[r.id].hr));
    const regT=candidateT && candidateT.b>5 && Number.isFinite(candidateT.c) && candidateT.r2>.3 && validation.prefer ? candidateT : null;
    // Kolay tempo ve bölge tempoları bu sıcaklıkta okunur (Model beklentisi kartıyla aynı: nabızlı koşuların ortanca sıcaklığı)
    const temps = withHr.filter(r=>S.modelSport?r.sport===S.modelSport:!['TrailRun','VirtualRun'].includes(r.sport)).map(r => r.wx && r.wx.temperature).filter(Number.isFinite).sort((a, b) => a - b), Tref = temps.length >= 8 ? Math.round(temps[temps.length >> 1]) : null;

    // En iyi eforlar, VDOT, kritik hız
    const { eff, V, tum } = guc(runs, perf, g1), effWin = EFOR_GUN, cs = RM.criticalSpeed(eff);
    // Eşik temposu VDOT'un %88'i. Kritik hız kullanılmaz: noktaları ayrı ayrı tam güç denemeler değil, çoğu aynı koşunun bölümleri. Bilinen fizyolojiyle üretilen
    // koşucularda kritik hız −17…+3, bu oran −5…+2 (yüzde) yanıldı; interval yapıp yarış koşmayanda eşik %14 yavaş çıkıyordu (test/esik.js)
    let mlss = V.v ? RM.vAtVO2(V.v * 0.88) : null;

    // LTHR: (A) model nabzı @ MLSS hızı, (B) Friel penceresi (akış verisi), (C) en sert 25–70 dk koşunun ortalaması
    const lA = reg && inBand(mlss,validation.v) && reg.b > 0 && reg.r2 > 0.3 ? reg.a + reg.b * mlss : null;
    const field=r=>S.journal?.['run'+r.id]?.field;
    const candidates=runs.filter(r=>r.t>g1 - 365 * DAY&&r.time>=1800&&noIv(r)&&Number.isFinite(D.lt?.[r.id])&&D.lt[r.id]>rest&&D.lt[r.id]<=hrmax&&field(r)!=='no');
    const confirmed=candidates.filter(r=>field(r)==='yes');
    const frielRun=confirmed.at(-1)||candidates.sort((a,b)=>D.lt[b.id]-D.lt[a.id]||b.t-a.t)[0];
    const lB=frielRun?D.lt[frielRun.id]:null;
    const hard = pool.filter(r => field(r)!=="no" && r.time >= 1500 && r.time <= 4200).sort((a, b) => perf[b.id].hr - perf[a.id].hr)[0];
    const lC = hard && pool.length >= 3 ? perf[hard.id].hr : null;
    // Otomatik seçilen 10–30. dakika nabzı bir alt sınırdır: 30 dakikayı geçen sert koşusu olmayanda kolay koşudan gelir. Modelin (model yoksa maksimumun %85'inin) altındaysa sayılmaz
    const lF = lB != null ? lB : lC, lBok = lF != null && (confirmed.length > 0 || lF >= (lA ?? 0.85 * hrmax)), parts = [lA, lBok ? lF : null].filter(x => x);
    const manual = validHR(S.lthr) && +S.lthr > rest;
    if (manual && +S.lthr > hrmax - 3) warnings.push('Eşik, maksimum nabzın 3 atım altıyla sınırlandı.');
    if (S.lthr && !manual) warnings.push('Eşik nabzı dinlenik nabzın üstünde ve maksimumdan en az 3 atım düşük olmalı. Otomatik değer kullanıldı.');
    let lthrAuto = parts.length && mean(parts) > rest ? mean(parts) : Math.max(rest + 1, hrmax * 0.92);
    // Yaşın payı (yasPay) azaldıkça alt sınır da yumuşak kalkar: maksimumun bir atım değişmesi eşiği sıçratmaz
    const yasli = yasPay > 0 && !confirmed.length && !(parts.length && lthrAuto >= 0.9 * hrmax), zorsuz = yasli && yasPay >= 0.5; if (yasli) lthrAuto += yasPay * (0.9 * hrmax - lthrAuto);
    lthrAuto = Math.min(lthrAuto, hrmax - 3); const lthr = manual ? Math.min(+S.lthr, hrmax - 3) : lthrAuto;
    if (yasli) { // eşik nabzı beklenen maksimumdan, eşik temposu kişisel modelde o nabza denk gelen hızdan: kolay koşuların rekoru gücünü göstermez
      const mh = pool.length ? mean(pool.map(r => perf[r.id].hr)) : 0, v = reg && reg.b > 5 && reg.r2 > 0.3 ? (lthr - reg.a) / reg.b : mh > rest ? mean(pool.map(r => r.v)) * (lthr - rest) / (mh - rest) : null; // model kurulamıyorsa hız nabız payıyla orantılı
      if (v > (mlss || 0)) mlss = mlss ? mlss + yasPay * (v - mlss) : v;
    }

    // Yarış benzeri eforlar: mesafe ≥ 3 km, koşunun ≥ %75'i, ortalama nabız ≥ %93 LTHR
    const race = guc(runs, perf, g1, (r, d, p) => d >= 3000 && d >= 0.75 * r.dist && p.hr >= 0.93 * lthr && noIv(r)).eff.map(e => ({ ...e, v: vdotOf(e) }));
    const slope = RM.enduranceSlope(race);
    // Yarış tahmini yakın tarihli eforlara daha çok dayanır (Gemini denetimi, 20 Ara: en iyi günün tek eforu tahmini %3–4 hızlı tutuyordu):
    // 2 haftadan eski eforun VDOT'u haftada 0,15 (≈ %0,4 hız) düşülerek seçilir. Statlar ve tempo bölgeleri yetenek olarak en yüksek VDOT'u (V) kullanmaya devam eder.
    const Vp = tum.filter(e => e.d >= 1609 && e.s >= 210).map(e => ({ v: guncelV(e, g1, 14), e })).reduce((m, x) => x.v > m.v ? x : m, { v: 0, e: null });
    const anchorD = Vp.e ? Vp.e.d : V.e ? V.e.d : 5000;
    const pred = d => Vp.v ? RM.predictTime(Vp.v, anchorD, slope, d) : V.v ? RM.predictTime(V.v, anchorD, slope, d) : null;

    // Antrenman yükü: TRIMP (nabız yoksa kişisel modelden tahmini nabız), eşik nabzında 1 saat = 100 olacak şekilde ölçekli (hrTSS).
    // Form eşikleri (TSB −25/−10/+25, Coggan) TSS ölçeğinde tanımlı; ham TRIMP'te eşikte 1 saat ≈ 150–215 olduğu için yük 1,5–2 kat şişiyordu.
    const lu = RM.trimp(60, lthr, rest, hrmax, male) / 100;
    const hrOf = r => perf[r.id] && perf[r.id].hr ? perf[r.id].hr : pulseAt({reg,regT,rest,hrmax,validation},r.v,r.wx?.temperature);
    const byDay = new Map();
    const measuredHr = r => perf[r.id]?.hr || null;
    // Yük 30 sn'lik nabız dizisinden (dec.hs) toplanır: TRIMP nabızla üstel arttığı için ortalama nabız, tekrarlı ve dalgalı koşuların yükünü düşük gösterir.
    // Dizi yoksa ortalama nabız: ham kayıt, bant teması koptuysa (lo) düzeltilmiş olan. Nabzı olmayan ve modelin hız aralığı dışında kalan koşuda en yakın uç kullanılır.
    const hsOf = r => { const hs = dec[r.id]?.hs?.filter(x => x > 40); return hs && hs.length >= 10 && hs.length * 30 >= 0.8 * r.time ? hs : null; };
    const loadOf = r => { const hs = hsOf(r);
      if (hs) return hs.reduce((a, x) => a + RM.trimp(r.time / 60 / hs.length, x, rest, hrmax, male), 0) / lu;
      const vb = validation.v, h = (dec[r.id]?.lo ? perf : D.perf)[r.id]?.hr || hrOf(vb ? { ...r, v: RM.clamp(r.v, vb[0], vb[1]) } : r); return h > 0 ? RM.trimp(r.time / 60, h, rest, hrmax, male) / lu : 0; };
    for (const r of runs) { const k = lday(r.t), value = loadOf(r); if (value) byDay.set(k, (byDay.get(k) || 0) + value); }
    const days = []; if (runs.length) for (let k = lday(runs[0].t); k <= lday(now); k++) days.push({ t: ldayT(k), load: byDay.get(k) || 0 });
    const load = RM.loadSeries(days), L = load[load.length - 1] || { ctl: 0, atl: 0, tsb: 0 };
    // Ekrandaki Form saat saat (Kerem, 2 Ocak 2027): her koşu yükünü bittiği anda ekler, kondisyon 42, yorgunluk 7 günlük hızla söner; gün sınırında sıçramaz.
    // Sabitler ve başlangıç loadSeries ile aynı. Günlük seri (A.load, A.L) plan kararlarında ve haftalık ortalamalarda kalır: L.tsb dün geceye kadarki formdur.
    const yukler = runs.map(r => ({ s: r.t + r.time * 1000, y: loadOf(r) })).filter(x => x.y), yuk0 = days.slice(0, 28).reduce((s, d) => s + d.load, 0) / 28, t0 = runs.length ? dayStart(runs[0].t) : 0;
    const formAt = t => { const son = g => yukler.reduce((s, x) => x.s <= t ? s + x.y * (1 - Math.exp(-1 / g)) * Math.exp((x.s - t) / DAY / g) : s, yuk0 * Math.exp(Math.min(0, t0 - t) / DAY / g)), ctl = son(42), atl = son(7); return { ctl, atl, form: ctl - atl }; };

    // Yoğunluk dağılımı (son 8 hafta): kolay = ortalama nabız < %90 LTHR (Friel Z1–Z2)
    const recent = runs.filter(r => r.t > g1 - WIN.recent * DAY);
    const rh = recent.map(r => ({ r, h: measuredHr(r) })).filter(x => x.h);
    const easyShare = rh.length ? mixOf(recent, measuredHr, lthr)[0] : null;
    const longest = recent.reduce((m, r) => Math.max(m, r.dist), 0) / 1000;
    // aynı gün art arda açılan kayıtlar tek koşudur; geçmişi sekiz haftadan kısa olanda yalnız koştuğu haftalara bölünür
    const part = sessParts(runs), perWeek = recent.filter(r => !part[r.id]).length / RM.clamp(runs.length ? (g1 - runs[0].t) / (7 * DAY) : 8, 1, 8), wkN = RM.clamp(Math.round(+S.wkN || WK_N), 1, 5); // haftalık koşu sayısı hedefi (Ayarlar)

    // Stats
    // Sürat: dayanıklılık koşucusu için 5K hızı. Son 120 günün en iyi 5K'sı; 3K / 2 mil eforu daha iyi bir 5K eşdeğeri veriyorsa o (Daniels eşdeğeri)
    const s5 = eff.filter(e => ['Fastest5k', 'Fastest3k', 'Fastest2Mile'].includes(e.k)).map(e => ({ ...e, t5: e.k === 'Fastest5k' && e.g === vdotOf(e) ? e.s : RM.danielsTime(e.g, 5000) })).sort((a, b) => a.t5 - b.t5)[0];
    const z2 = RM.hrZones(lthr)[1], vEasy = vAtHr({ reg, regT, Tref, validation }, z2.lo), // kolay aralığın yavaş ucu (easyZone.vLo ile aynı sayı)
      hrFair = rest + RM.FAIR_X * (hrmax - rest), vFair = vAtHr({ reg, regT, Tref, validation }, hrFair); // Verimlilik statının puanı da harfi de bu hızdan
    // En uzun koşu 8 hafta tam sayılır, sonraki 8 haftada payı sıfıra iner: 57. günde puan koşu yapılmadan 16 düşüyordu
    const uz = runs.filter(r => r.t > g1 - 2 * WIN.recent * DAY).map(r => ({ r, km: r.dist / 1000 * Math.min(1, 2 - (g1 - r.t) / DAY / WIN.recent) })).reduce((m, x) => x.km > m.km ? x : m, { r: null, km: 0 });
    const W = RM.STD, vSaat = V.v && !zorsuz ? RM.hourV(V.v, V.e.d, slope) : null; // eğim ölçülmediyse RM beklenen eğimi kullanır
    const endParts = [RM.kok(uz.km, RM.UST.km), V.v ? 100 * W.tM / RM.predictTime(V.v, V.e.d, slope, 42195) : null].filter(x => x != null);
    const stats = [
      { key: 'aero', name: 'Aerobik motor', score: V.v ? RM.puan(100 * W.t10 / RM.danielsTime(V.v, 10000)) : null, raw: V.v ? 'VDOT ' + num1(V.v) : '–', how: 'VO2max (Daniels VDOT), en iyi eforlarından' },
      { key: 'thr', name: 'Eşik', score: vSaat ? RM.puan(100 * vSaat / W.vHour) : null, raw: vSaat ? 'bir saat taşıyabileceğin tempo tahminen ' + fmtPace(1000 / vSaat) + '/km' : '–', how: 'Bir saat taşıyabileceğin hız: en iyi eforundan, mesafe uzadıkça ne kadar yavaşladığına göre' },
      { key: 'end', name: 'Dayanıklılık', score: RM.puan(mean(endParts)), raw: (uz.r && uz.r.t <= g1 - WIN.recent * DAY ? Math.round((g1 - uz.r.t) / DAY / 7) + ' hafta önceki en uzun koşun ' + num1(uz.r.dist / 1000) + ' km, payı azalıyor' : 'son ' + WIN.recent / 7 + ' haftada en uzun koşun ' + num1(longest) + ' km') + (slope == null ? '' : -slope * Math.LN2 < 0.05 ? '; mesafe uzayınca VDOT\'un düşmüyor' : '; mesafe iki katına çıkınca VDOT\'un ' + num1(-slope * Math.LN2) + ' düşüyor'), how: 'En uzun koşun (8 haftadan sonra payı azalır) ve mesafe uzadıkça VDOT kaybın' },
      { key: 'spd', name: 'Sürat', score: s5 ? RM.puan(100 * W.t5 / s5.t5) : null, raw: s5 ? 'en iyi 5K ' + fmtT(s5.t5) + (s5.k === 'Fastest5k' ? s5.t5 === s5.s ? '' : ' (4 aydan eski ' + fmtT(s5.s) + ' eforundan)' : ' (' + (s5.k === 'Fastest3k' ? '3K' : '2 mil') + ' eforundan)') : '–', how: 'En hızlı 5K\'n (ya da 3K eforundan eşdeğeri); ' + effWin + ' günden eski eforun payı her hafta azalır' },
      { key: 'eco', name: 'Verimlilik', score: vFair ? RM.puan(100 * vFair / W.vFair) : null, raw: vFair ? Math.round(hrFair) + ' nabızda ' + fmtPace(1000 / vFair) + '/km' : '–', how: 'Nabız aralığının %75\'inde (Karvonen) koşabildiğin hız, kişisel modelden' },
      { key: 'fit', name: 'Kondisyon', score: RM.puan(RM.kok(L.ctl, RM.UST.ctl)), raw: 'son 6 haftanın günlük ortalama yükü ' + L.ctl.toFixed(0), how: 'Son 6 haftanın antrenman yükü (TRIMP, eşikte 1 saat = 100)' }
    ];
    const sc = stats.map(s => s.score).filter(x => x != null);
    const ovr = sc.length ? Math.round(mean(sc)) : null;

    // Nabız kayması: akış özetinden (ky) tempo, yokuş, rüzgâr ve sıcağın payı çıkınca kalan. Kişisel katsayılar son bir yılın koşularından; q.s: ölçülebildi, q.p: kalanın ilk yarı nabzına oranı
    const kay = KAY.ogren(runs.filter(r => r.t > g1 - 365 * DAY && dec[r.id]?.ky?.h1).map(r => ({ ky: dec[r.id].ky, w: ruzW(r) })), { b: reg && reg.b > 0 && reg.r2 > 0.3 ? reg.b : null, kg: +S.kg || D.kg || 70 });
    const decK = Object.fromEntries(Object.entries(dec).map(([id, q]) => [id, q && { ...q, s: 0, p: null }])); for (const r of runs) { const q = decK[r.id], c = q && KAY.coz(q.ky, ruzW(r), kay); if (c) { q.s = 1; q.p = c.p; } }

    if (S.ekip) NOT.gec(lday(now), gecBitti({ now, prefs: S, runs }));
    return { now, formAt, kay, zorsuz, yasPay, lBok, lthrAuto, part, prefs:S, frielRun, frielConfirmed:!!confirmed.length, validation, manual, warnings, measuredHr, hsOf, loadOf, male, perf, runs, dec: decK, wkN, hrmax, hrmaxAuto, hrmaxAt: hrmaxRun ? hrmaxRun.t : null, rest, lthr, lu, lA, lB, lC, hard, reg, regMAE, regT, Tref, pool, poolWin, eff, effWin, V, cs, mlss, race, slope, pred, load, L, easyShare, longest, perWeek, recent, stats, ovr, vEasy, hrFair, vFair, hrOf, withHr, byDay };
  }

  // Koşunun saatindeki hava, kayma hesabının beklediği biçimde
  const ruzW = r => r.wx ? { u10: r.wx.wind_speed, from: RM.compassDeg(r.wx.wind_direction), T: r.wx.temperature } : null;
  // Piramidin kişisel sınırları: eşik nabzı ve VDOT'tan gelen hızlar. VDOT yoksa hızlar da yok, katlar yalnız nabızdan bulunur
  function kisi(A) {
    const V = A.V && A.V.v, vE = V ? RM.vAtVO2(0.88 * V) : null, m = A.reg, vh = m && m.b > 5 && m.r2 > 0.3 ? (0.9 * A.lthr - m.a) / m.b : null;
    return { lthr: A.lthr, hrmax: A.hrmax, vEsik: vE, vMax: V ? RM.vAtVO2(V) : null, vKolay: V ? vh > 0.6 * vE && vh < 0.98 * vE ? vh : RM.vAtVO2(0.74 * V) : null };
  }
  // Piramit: koşuların kat dakikaları (dec.kt). Akışı yeniden okunmamış koşu, nabız dizisinden yaklaşık sayılır.
  // kaba: bugünkü şeklin ne kadarı yaklaşık koşulardan geliyor; okunuyor: son koşuların bir kısmı yeniden okunmayı bekliyor; tamam: çizilecek kadar kayıt var ve son 90 günün koşularının en az %80'i biliniyor
  function piramit(A) {
    const P = kisi(A), K = A.runs.filter(r => r.time >= 900).map(r => { const q = A.dec[r.id], m = q && (q.kt || q.hs && PIR.kabaca(q.hs, P)); return { t: r.t, m: m && m.some(x => x > 0) ? m : null, kaba: !(q && q.kt), bek: q !== 0 && !(q && q.kp) }; });
    const L = K.filter(x => x.m), G = PIR.piramit(L, A.now), son = K.filter(x => x.t > A.now - 90 * DAY), w = x => PIR.kalan((A.now - x.t) / DAY) * x.m.reduce((a, y) => a + y, 0), okunuyor = son.filter(x => x.bek).length > 0.2 * son.length && K.length >= PIR.KOSU; if (!G) return { n: 0, gun: 0, hazir: false, tamam: false, okunuyor };
    return { ...G, okunuyor, kaba: L.filter(x => x.kaba).reduce((a, x) => a + w(x), 0) / L.reduce((a, x) => a + w(x), 0), tamam: G.hazir && son.filter(x => x.m).length >= 0.8 * son.length };
  }

  // Piramidin yorumu: [şekli anlatan söz, varsa ne yapılacağı]. Öneri hep tabandan başlar; üst katların ince olması eksik sayılmaz, sert antrenmanı yalnız Kheiron koyar
  function piramitSay(A, G = piramit(A)) {
    const e = G.et, N_ = (k, d, i) => N(A, 'yuk', 'piramit.' + k, d, i), y = yeni(A), ara = A.runs.length ? calDays(A.now, A.runs.at(-1).t) : 0;
    if (!G.hazir || !G.tamam) { const k = PIR.KOSU - G.n, g = PIR.GUN - G.gun, i = G.okunuyor ? 2 : !G.hazir ? k > 0 ? 0 : 1 : 3; return [y ? N_('bekle', { k, g }, i) : ['Piramit için ' + k + ' koşu daha gerekiyor.', 'Piramit için ' + g + ' gün daha gerekiyor.', 'Eski koşuların yeniden okunuyor; çoğu bitince piramit çizilir.', 'Son koşularının çoğunda ayrıntılı kayıt yok; piramit bu yüzden çizilemiyor.'][i]]; }
    const tepe = e[2] > 0 || e[3] > 0, az = G.T < 180, e2 = easyHi(A), durum = e[0] < 0 ? az && e[1] > 0 ? 'az' : 'taban' : e[1] > 0 || tepe ? 'genis' : e[0] > 0 ? 'genis' : e[1] < 0 ? 'tempoaz' : 'iyi', i = durum === 'taban' ? e[1] > 0 ? 0 : tepe ? 1 : 2 : durum === 'genis' ? e[1] > 0 ? 1 : tepe ? 2 : 0 : null;
    const ilk = y ? N_({ az: 'taban.az' }[durum] || durum, {}, i) : { taban: 'Tabanın küçük kalmış' + (e[1] > 0 ? ', tempo katın fazla büyümüş' : tepe ? ', üst katların fazla büyümüş' : '') + '. Önce kolay koşularını artır.', az: 'Haftada az koşanda tempo katının geniş olması olağandır. Fırsat buldukça birkaç sakin koşu ekle.', genis: ['Neredeyse bütün süren tabanda. Üst katların zamanı haftalık planda gelir.', 'Tempo katın fazla büyümüş. Kolay koşularını gerçekten kolay tut.', 'En sert dakikaların payı büyük. Önce sakin süreni artır.'][i], tempoaz: 'Tabanın geniş, tempo katın ince. Tempo koşuları haftalık planda sırası gelince yer alır.', iyi: 'Katların dengede.' }[durum];
    const tur = e[1] > 0 ? 0 : tepe ? 1 : e[0] < 0 ? 2 : durum === 'genis' ? 3 : durum === 'tempoaz' ? 4 : 5, soz = (k, i, d) => N(A, 'yuk', 'piramit.' + k, d, i), dk = PIR.cevir(G);
    return [ilk, ara > Math.max(7, 1.5 * usualGap(A)) && (y ? N_('ara', { d: ara }) : ara + ' gündür koşmadığın için piramit biraz küçüldü; şekli bozulmaz.'), soz('artisi', tur),
      soz('bedeli', tur) + (e[0] < 0 && tur < 2 ? ' ' + soz('darda') : ''), e[2] < 0 && (tur === 0 || tur === 2) && soz('tavan'),
      [dk > 0 && soz('cevir', null, { y: dk }), (e[0] < 0 || e[1] > 0) && (y ? N(A, 'yuk', 'denge.nasil', { e: acc(e2) }) : 'Kolay koşuda nabız ' + acc(e2) + ' geçerse yavaşla.')].filter(Boolean).join(' ')].filter(Boolean);
  }

  // Geri test: her yarış benzeri efor, kendinden önceki veriyle tahmin edilir
  function backtest(D, S, A) {
    const out = [];
    const attempts = A.runs.filter(r => r.t >= A.now - 365 * DAY && !RM.mixed(A.dec[r.id]?.k)).flatMap(r =>
      bestEfforts([r], A.perf, r.t - 1, r.t + 1, (x,d,p) => d >= 3000 && d >= .75 * x.dist && p.hr >= .93 * A.lthr));
    for (const e of attempts) {
      if (e.t < A.now - 365 * DAY) continue;
      const t=e.t-1, active=D.runs.filter(r=>r.t>=t-365*DAY && r.t<=t);
      const slim = key=>Object.fromEntries(active.filter(r=>D[key]?.[r.id]).map(r=>[r.id,D[key][r.id]]));
      const B = analyze({runs:active,perf:slim('perf'),dec:slim('dec'),lt:slim('lt')}, S, t);
      if (!B.V.v) continue;
      const p = B.pred(e.d); out.push({ k: e.k, d: e.d, t: e.t, actual: e.s, pred: p, err: (p - e.s) / e.s });
    }
    return out;
  }

  // ---- metin çeşitliliği: aynı gün aynı cümle, günden güne / koşudan koşuya farklı ----
  const hash = x => { let h = 2166136261; for (const c of String(x)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const pick = (arr, seed) => arr[hash(seed) % arr.length];
  // Türkçe ek uyumu: sayının okunuşunun son hecesine göre (%22'si, %84'ü, 163'ü, 166'yı)
  function sfx(n, acc) {
    n = Math.abs(Math.round(n)); const d = n % 10, t = Math.floor(n / 10) % 10;
    const W = { 1: 'iC', 2: 'iV', 3: 'üC', 4: 'üC', 5: 'iC', 6: 'ıV', 7: 'iV', 8: 'iC', 9: 'uC' }, TW = { 1: 'uC', 2: 'iV', 3: 'uC', 4: 'ıC', 5: 'iV', 6: 'ıC', 7: 'iC', 8: 'iC', 9: 'ıC' };
    const w = d ? W[d] : t ? TW[t] : n === 0 ? 'ıC' : n % 1000 === 0 ? 'iC' : 'üC';
    return (w[1] === 'V' ? (acc ? 'y' : 's') : '') + w[0];
  }
  const easyTxt = es => es < 0.03 ? 'son 8 haftada kolay sayılacak koşun neredeyse yok' : 'son 8 haftada koşu sürenin yalnız ' + pcP(es) + ' kolay koşulardan', cap1 = x => x[0].toLocaleUpperCase('tr') + x.slice(1);
  const pcP = x => '%' + Math.round(Math.abs(x) * 100) + '\'' + sfx(Math.abs(x) * 100), acc = n => n + '\'' + sfx(n, true);
  const r0 = x => Math.round(x), sg0 = x => { const q = Math.round(x); return (q < 0 ? '−' : '') + Math.abs(q); } /* 11.5 metinde eksi işareti */, pctS = x => '%' + Math.round(Math.abs(x) * 100);
  const yz = x => 'yüzde ' + r0(Math.abs(x) * 100), yzi = x => yz(x) + '\'' + sfx(Math.abs(x) * 100); // ekip dili: "yüzde 42", "yüzde 42'si"
  const dayStart=t=>lday(t)*DAY-3*36e5;
  const calDays = (a, b) => Math.round((dayStart(a) - dayStart(b)) / DAY);
  // 8.5 Tek hafta başı: antrenman gününün (04:00 sınırı) pazartesisi, gece yarısı. Koşu bir haftaya dayStart(r.t) ile atanır.
  const weekStart=t=>dayStart(t)-((lday(t)+3)%7+7)%7*DAY;
  const dayName = t => new Date(t).toLocaleDateString('tr-TR', { weekday: 'long' });

  // Koşu türü (özet veriden). Akıştan bulunan tür (D.dec[id].k ya da runReport'ta RM.streamKind) Progresif / İnterval olarak inceltir.
  const KIND = { rec: 'Toparlanma', easy: 'Kolay', long: 'Uzun', ltempo: 'Uzun tempo', tempo: 'Tempo', thr: 'Eşik', race: 'Yarış eforu', prog: 'Progresif', int: 'İnterval' };
  // koşunun tam adı (cümle içinde ve başlıkta): sıfat + koşu ('kolay koşu'), isim tamlaması + koşusu ('eşik koşusu')
  const KRUN = { rec: 'Toparlanma koşusu', easy: 'Kolay koşu', long: 'Uzun koşu', ltempo: 'Uzun tempo koşusu', tempo: 'Tempo koşusu', thr: 'Eşik koşusu', race: 'Yarış eforu koşusu', prog: 'Progresif koşu', int: 'İnterval koşusu' };
  const krun = c => c.brk ? 'Yarım kalan tempo koşusu' : KRUN[c.k];
  // sk: akıştan tür; koşu sayfası akışı o an okuduğu için kendi bulduğunu verir, öteki yerler kayıttakini kullanır
  function classify(r, A, sk = A.dec?.[r.id]?.k) {
    const h = A.hrOf(r), f = h ? h / A.lthr : null;
    const hs = A.dec && A.dec[r.id] && Array.isArray(A.dec[r.id].hs) && A.dec[r.id].hs.length ? A.dec[r.id].hs : null;
    const oldKind = lg => {
      if (f == null) return lg ? 'long' : 'easy';
      if ((A.pool || A.runs).length >= 3 && A.perf[r.id]?.hr && f >= 0.97 && r.time >= 900 && r.time <= 5400) return 'race';
      if (lg) return f >= 0.92 ? 'ltempo' : 'long';
      return f >= 0.95 ? 'thr' : f >= RM.EASY_MAX ? 'tempo' : f >= 0.85 ? 'easy' : 'rec';
    };
    let k, isRace = false;
    if (hs && A.lthr > 0) {
      // Ana blok (30 sn dilimler): ilk 10 dk ve son 5 dk çıkarılır (koşu < 25 dk ise ilk 5 dk ve son 2 dk)
      const lt = A.lthr, sh = (r.time || hs.length * 30) < 1500, w0 = sh ? 10 : 20, w1 = sh ? 4 : 10;
      const main = hs.length > w0 + w1 ? hs.slice(w0, hs.length - w1) : [];
      // Yarış eforu: ana blokta kesintisiz ≥ 15 dk (30 dilim) ≥ %97 LTHR; tek dilimlik (30 sn) düşüş kesinti sayılmaz
      const raceHr = 0.97 * lt;
      let rRun = 0, rHit = 0, dips = 0;
      for (let i = 0; i < main.length; i++) {
        if (main[i] >= raceHr) {
          if (rRun > 0 && dips === 1) rRun++;
          rRun++; rHit++; dips = 0;
          if (rRun >= 30 && rHit >= Math.ceil(rRun * 0.9)) isRace = true;
        } else if (rRun > 0) {
          dips++;
          if (dips >= 2) { rRun = 0; rHit = 0; dips = 0; }
        }
      }
      const n94 = main.filter(x => x >= 0.94 * lt).length;
      const n90 = main.filter(x => x >= RM.EASY_MAX * lt).length;
      const valid = hs.filter(x => x > 40), vn = valid.length;
      const eHi = easyHi(A), rHi = 0.81 * lt; // toparlanma: Z1'in üst ucunun belirgin altı; hemen altı sıradan kolay koşudur
      const isRec = vn > 0 && valid.filter(x => x < rHi).length / vn >= 0.8;
      const isEasy = vn > 0 && valid.filter(x => x <= eHi).length / vn >= 0.8;
      const L30 = A.runs.filter(x => x.t > r.t - 30 * DAY && x.t <= r.t).reduce((m, x) => Math.max(m, x.dist), 0);
      const long = r.time >= 3600 || (L30 >= 8000 && r.dist >= 0.8 * L30);
      if (isRace) k = 'race';
      else if (n94 >= 24) k = long ? 'ltempo' : 'thr';
      // uzun koşuda nabız kayması (cardiac drift) tempo sayılmaz: %90 üstü ana bloğun en az dörtte üçü olmalı
      else if (n90 >= 30 && (!long || n90 >= 0.75 * main.length)) k = long ? 'ltempo' : 'tempo';
      else if (isRec) k = long ? 'long' : 'rec';
      else if (isEasy) k = long ? 'long' : 'easy';
      else k = oldKind(long);
    } else {
      const ds = A.runs.filter(x => x.t > r.t - 90 * DAY && x.t <= r.t).map(x => x.dist).sort((a, b) => a - b);
      const med = ds.length ? ds[Math.floor(ds.length / 2)] : 8000;
      const long = r.dist >= Math.max(10000, 1.3 * med) || r.time >= 4500;
      k = oldKind(long);
    }
    // yarım kalan tempo: türü nabızdan gelir ama kesintisiz yarış eforu ya da kolay koşu olamaz
    const brk = sk === 'brk'; if (brk) { if (!['thr', 'tempo', 'ltempo'].includes(k)) k = 'thr'; }
    else if (sk && !(sk === 'int' && isRace && !A.dec[r.id].iv)) k = sk; // akıştan bulunan tür (progresif/interval) nabızdan önce gelir; 15 dk kesintisiz yarış nabzı ancak tekrarları tek tek bulunmuşsa (iv) interval olabilir
    return { k, brk, name: brk ? 'Yarım kalan tempo' : KIND[k], f, hr: h, measured: !!(A.perf[r.id] && A.perf[r.id].hr) };
  }
  const isQ = c => ['tempo', 'thr', 'race', 'prog', 'int', 'ltempo'].includes(c.k) || (c.k === 'long' && c.f >= 0.9);
  const isL = c => c.k === 'long' || c.k === 'ltempo';
  // Bölünmüş koşu (Kerem, 19 Ara: arkadaşını evine bırakınca yeni kayıt açıp eve koştu): önceki kaydın bitişinden en çok 20 dk sonra başlayan
  // aynı türde kayıt aynı antrenmanın parçasıdır. Ana kayıt en uzun süreli olandır, diğerleri A.part'ta (id → ana kaydın id'si).
  // Antrenör son koşuyu, plan uyumunu, haftanın seanslarını ve sert günü ana kayıttan okur; mesafe ve süre parçaların toplamıdır.
  const SESS_GAP = 20 * 60e3;
  function sessParts(runs) {
    const part = {}, gs = []; let g = null;
    for (const r of runs) { const p = g && g.at(-1); if (p && r.sport === p.sport && r.t - (p.t + p.time * 1000) <= SESS_GAP) g.push(r); else gs.push(g = [r]); }
    for (const x of gs) if (x.length > 1) { const m = x.reduce((a, r) => r.time > a.time ? r : a); for (const r of x) if (r !== m) part[r.id] = m.id; }
    return part;
  }
  const isPart = (A, r) => !!(r && A.part && A.part[r.id]);
  const mainOf = (A, r) => isPart(A, r) && A.runs.find(x => x.id === A.part[r.id]) || r;
  const lastRun = A => mainOf(A, A.runs.at(-1));
  // Kişinin olağan arası (son 8 haftada ardışık antrenmanlar arası gün, üst çeyrek). Haftada 2 koşan için 3–4 günlük ara olağandır:
  // ara uyarısı (plazma, nabız) ancak olağan aradan en az 2 gün uzun ve 4 günden uzunsa çıkar.
  const usualGap = A => { const rs = A.recent.filter(r => !isPart(A, r)), g = rs.slice(1).map((r, i) => calDays(r.t, rs[i].t)).filter(x => x > 0); if (g.length < 3) return null; g.sort((a, b) => a - b); return g[Math.ceil(0.75 * (g.length - 1))]; }; // üst çeyrek: pazartesi + cumartesi koşana 5 günlük ara da olağan
  // Plazma hacmi kaybı belirgin ancak 10–14 günlük tam arada (Coyle 1986 2–4 hafta ölçtü; Gemini literatür denetimi, 20 Ara): uyarı en az 10 gün
  const gapAlert = A => Math.max(10, (usualGap(A) || 0) + 2);
  // ana kaydın kimliği → o antrenmanın kayıtları. Aynı koşu dizisi için bir kez kurulur: her koşuda bütün diziyi taramak Bugün sayfasını donduruyordu
  const PARCA = new WeakMap();
  function parcalar(A, id) {
    let x = PARCA.get(A.runs); if (!x || x.part !== A.part || x.n !== A.runs.length) { PARCA.set(A.runs, x = { part: A.part, n: A.runs.length, g: new Map() }); const koy = (k, r) => x.g.has(k) ? x.g.get(k).push(r) : x.g.set(k, [r]); for (const r of A.runs) { koy(r.id, r); const p = A.part && A.part[r.id]; if (p && p !== r.id) koy(p, r); } }
    return (x.g.get(id) || []).slice();
  }
  // antrenmanın bütünü: parçalar, toplam mesafe ve süre, süreyle ağırlıklı ortalama nabız
  function session(A, r) {
    const m = mainOf(A, r), rs = parcalar(A, m.id), hs = rs.filter(x => A.perf[x.id] && A.perf[x.id].hr), ht = hs.reduce((a, x) => a + x.time, 0);
    return { main: m, runs: rs, dist: rs.reduce((a, x) => a + x.dist, 0), time: rs.reduce((a, x) => a + x.time, 0), hr: ht ? hs.reduce((a, x) => a + A.perf[x.id].hr * x.time, 0) / ht : null };
  }
  const HARD = ['thr', 'int', 'spd', 'long'], SLEEP_LOW = 6; // SLEEP_LOW: kısa uyku eşiği (saat), her kartta aynı
  // L'deki koşular ({id, d, k, km, t, e}) kayıtlıymış gibi bir A: yalnız hafta hesabı için, puan ve nabız asıl kayıtları okur
  function ekli(A, L, tam = () => 0) {
    const v = median(A.recent.filter(r => r.v > 0).map(r => r.v)) || 2.6, J = { ...A.prefs.journal }, dec = { ...A.dec }, ek = L.map(o => { const id = 'soz' + o.d; if (o.e) J['run' + id] = { effort: o.e, chat: 1 }; dec[id] = { ...(!['easy', 'rec'].includes(o.k) && { k: o.k === 'long' ? 'long' : 'int' }) }; return { id, t: o.t, dist: o.km * 1000, time: o.km * 1000 / v, v, sport: 'Run', name: 'Run', soz: 1 }; });
    const runs = [...A.runs.map(r => { const km = tam(r); return km ? { ...r, dist: km * 1000, time: km * 1000 / r.v } : r; }), ...ek].sort((a, b) => a.t - b.t);
    return { ...A, soz: 1, runs, recent: runs.filter(r => A.recent.some(q => q.id === r.id) || r.soz && r.t > A.now - WIN.recent * DAY), dec, prefs: { ...A.prefs, journal: J } };
  }
  // "Koştum, kaydı gelmedi" denen koşu haftanın planında koşulmuş sayılır
  function sozlu(A) {
    if (!yeni(A) || A.soz) return A; const K = EIR.sozlu(A); if (!K.length && !A.runs.some(r => EIR.tam(A, r))) return A;
    return ekli(A, K.map(o => ({ ...o, t: Math.min(A.now, o.t) })), r => EIR.tam(A, r));
  }
  // Bugünün kısıtları (tek kaynak): form, yük oranı, toparlanma, kişisel toparlanma süresi ve uzun aradan dönüş. hard: kalite/uzun koşuya izin var mı.
  // Yük sıçraması: son 14 günün km'si, ondan önceki altı haftada (14–56 gün önce) kayan herhangi bir 14 günün en yükseğinden hem %30 hem 5 km fazla.
  // Plan bundan önce, %25 ve 4 km'de durur (max): planı birebir izleyen koşucu, koşusunu bir gün öne aldı diye uyarı almaz.
  // Kayan pencere: sabit üç dilim koşular dilim sınırına denk gelince tabanı günden güne 26–31 km arasında oynatıyordu.
  // Pencere antrenman gününün sonunda biter: 13 Aralık 22:33 koşusu 27 Aralık'ta tam 22:33'te düşüp akşam birden uzun koşu önermesin.
  const load14 = (A, at0 = A.now) => { const at = Math.max(at0, dayStart(at0) + DAY - 1), rs = A.runs.filter(r => r.t > at - 56 * DAY && r.t <= at), km = i => rs.reduce((a, r) => a + (r.t > at - (i + 14) * DAY && r.t <= at - i * DAY ? r.dist : 0), 0) / 1000;
    const kNow = km(0); let kBase = 0; for (let i = 14; i <= 42; i++) kBase = Math.max(kBase, km(i));
    return { kNow, kBase, max: kBase > 0 ? Math.max(kBase * 1.25, kBase + 4) : Infinity, uyari: kBase > 0 ? Math.max(kBase * 1.3, kBase + 5) : Infinity, get spike() { return this.kNow > this.uyari; } }; };
  // O haftanın hedeflediği koşu sayısı: sayı Ayarlar'da değişince geçmiş haftalar eski hedefleriyle değerlendirilir (S.weekGoals)
  const weekN = (A, t) => A.prefs?.weekGoals?.[lday(weekStart(t) + 12 * 36e5)] || A.wkN;
  // Son 8 haftanın hedef koşu sayısı (o haftaların kendi hedeflerinin ortalaması): sayıyı yeni artıran sporcuya geçmiş haftalar eksik gösterilmez
  const goal8 = A => Math.min(A.wkN, mean([1, 2, 3, 4, 5, 6, 7, 8].map(i => weekN(A, dayStart(A.now) + (0.5 - i * 7) * DAY))));
  // Uzun aradan dönüş (limits ve ekipGirdi okur)
  function donus(A) { const d = donusHam(A), o = d && yeni(A) ? aralik(A) : null; return o && d.g <= o * 1.5 ? { ...d, sik: true } : d; } // sik: bu kadar gün onun olağan aralığı, "aradan dönüyorsun" denmez (kural aynı)
  // Koşu günleri arasındaki olağan gün sayısı (son 12 aralığın ortancası), yalnız haftada birden seyrek koşanda
  function aralik(A) { const K = [...new Set(A.runs.filter(r => r.t <= A.now && r.t > A.now - 240 * DAY && !isPart(A, r)).map(r => lday(r.t)))].slice(-13), m = K.length > 4 ? median(K.slice(1).map((k, i) => k - K[i])) : 0; return m >= 7 ? m : null; }
  // Bir günün bütün koşuları (iki ayrı koşu yapılan gün): {n, km}
  const gunKos = (A, k) => { const L = A.runs.filter(r => r.t <= A.now && lday(r.t) === k && !isPart(A, r)); return { n: L.length, km: L.reduce((t, r) => t + session(A, r).dist, 0) / 1000 }; };
  const hedefKos = (A, r) => !!A.prefs?.goalT && lday(r.t) === lday(Date.parse(A.prefs.goalT + 'T09:00:00+03:00')) && session(A, r).dist >= 0.9 * A.prefs.goalD; // hedef yarışın kendisi mi
  const kosAd = (A, c) => yeni(A) && hedefKos(A, c.r) ? 'yarış koşusu' : yeni(A) && c.k === 'race' && c.r.dist < 3000 ? 'sert koşu' : krun(c).toLocaleLowerCase('tr'); // birkaç dakikalık koşuya yarış eforu denmez
  const ciftSay = n => ['', '', 'iki', 'üç', 'dört'][n] || n;
  // Sert ve uzun koşuyu bekleten üç durum (Kerem, 30 Ara): ağrıdan sonra arka arkaya iki ağrısız gün, yarıştan sonra 3, 7 ya da 14 gün,
  // Atalanta'nın "son koşularda nabzın yüksek" uyarısı on gündür sürüyorsa nabız düzelene kadar (yalnız sert koşu). from: sert ve uzun koşunun yeniden konabileceği ilk gün.
  function agirGun(A) { const t = lday(A.now); let ilk = null; for (const q of (A.ekg || []).filter(q => q.k < t).sort((a, b) => b.k - a.k)) { const x = q.s?.gelisim?.[0]; if ((ilk ?? t) - q.k > 3) break; if (['az', 'etken'].includes(x)) continue; if (x !== 'agir') break; ilk = q.k; } return ilk == null ? 0 : t - ilk; } // uyarı kaç gündür sürüyor
  function bekle(A, kisa) { // kisa: nabza bakmadan (ekipGirdi okur)
    const o = { agri: null, yaris: null, nabiz: null }; if (!yeni(A)) return o;
    const B = EKA.bekle, today = lday(A.now), J = eirKayit(A), ag = k => +(J['day' + k] || {}).pain || 0; let p = null;
    for (let k = today - 28; k <= today; k++) if (ag(k) >= 2 || p != null && ag(k) && k - p <= B.agri) p = k; // büyük ağrıdan sonraki hafif sızı da ağrısız gün sayılmaz; yazılmayan gün ağrısız sayılır
    if (p != null && p + B.agri >= today) o.agri = { from: p + B.agri + 1 };
    const uz = EIR.agriBekle(A, J, B); if (uz && !(o.agri && o.agri.from > uz.from)) o.agri = uz; // uzayan ve dönen ağrı; büyük ağrıdan sonra önce ağrısız bir kolay koşu
    // yarış: hedef yarış koşulduysa o; değilse 5K ve 10K'da yarış gibi koşulan koşu, yarı maratonda yüksek tempolu koşu, 40 km ve üstü her koşu (son sekiz haftada benzerini koşan ultracıda yalnız yarış gibi koşulan)
    const son = A.runs.filter(r => r.t <= A.now && !isPart(A, r) && today - lday(r.t) <= B.yaris[0][1]);
    for (const r of son) { const km = session(A, r).dist / 1000, k = lday(r.t), hedef = hedefKos(A, r), c = classify(r, A).k, sert = c === 'race' || c === 'ltempo', L = hedef ? A.prefs.goalD / 1000 : km, x = B.yaris.find(q => L >= q[0]);
      if (!x || !hedef && !(km >= 40 && (sert || !A.runs.some(q => q.t < r.t && q.t > r.t - 56 * DAY && lday(q.t) !== k && q.dist / 1000 >= 0.9 * km)) || km >= 20 && km < 23 && sert || c === 'race' && (km < 5.6 || km > 9.6 && km < 11))) continue;
      const from = k + x[1] + 1; if (from > today && (!o.yaris || from > o.yaris.from)) o.yaris = { from, gun: k, g: today - k, hedef, ad: hedef ? 'yaris' : sert ? 'efor' : 'mesafe', uzun: x[1] >= 7 }; }
    if (!kisa && agirGun(A) >= B.nabiz && EKG(ekipGirdi(A))[0].sinyal === 'agir') o.nabiz = { g: agirGun(A) };
    return o;
  }
  function donusHam(A) {
    const now = A.now, rs = A.runs.filter(r => !isPart(A, r)), limit = 10, gap = rs.length ? calDays(now, rs.at(-1).t) : 0; if (gap >= limit) return {g:gap,n:0,d:0,need:gap < 15 ? 1 : gap < 29 ? 3 : 5};
    for (let i = rs.length - 1; i > 0; i--) { const d = calDays(now, rs[i].t), g = calDays(rs[i].t, rs[i - 1].t); if (d > 42) return null;
      if (g >= limit) { const n = new Set(rs.slice(i).map(r => lday(r.t))).size, need = g < 15 ? 1 : g < 29 ? 3 : 5; return n >= need ? null : { g, n, d, need }; } }
    return null;
  }
  // Son günlerde alışılanı aşan tek koşu: o koşudan önceki 30 günün en uzununa oranı (Frandsen 2025). O 30 günde en az 3 koşu yoksa ölçülmez.
  function tekAsim(A) {
    const today = lday(A.now), rs = A.runs.filter(r => r.t <= A.now && r.t > A.now - 40 * DAY && !isPart(A, r)), km = r => session(A, r).dist / 1000; let en = null;
    for (const r of rs) { const gun = today - lday(r.t); if (gun < 1 || gun > EKA.yuk.tekGun) continue;
      const on = rs.filter(x => x.t < r.t && x.t > r.t - 30 * DAY).map(km), L = Math.max(0, ...on); if (on.length < 3 || L < 3) continue;
      const o = km(r) / L - 1; if (o > 0.1 && (!en || o > en.oran)) en = { oran: o, km: km(r), L30: L, gun }; }
    return en;
  }
  // ---- Antrenör ekibi: girdi (düz nesne), haftanın ve günün kararı. Kurallar app/ekip/ içinde. ----
  // Bir koşunun nabzını yorgunluk dışında yükselten açık sebep: aradan sonraki ilk iki koşu, olağandan yokuşlu yol, sıcak hava
  function etkenOf(A, r) {
    const G = EKA.gelisim, i = A.runs.indexOf(r), ara = [i, i - 1].some(j => j > 0 && calDays(A.runs[j].t, A.runs[j - 1].t) >= G.ara && calDays(r.t, A.runs[j].t) < G.ara), egim = x => x.elev / (x.dist / 1000), E = (A.pool || []).filter(x => Number.isFinite(x.elev)).map(egim), T = r.wx?.temperature;
    const sz = yeni(A) && { tired: 'yorgundun', full: 'tok karnına koşmuştun', food: 'az yemiştin' }[A.prefs?.journal?.['run' + r.id]?.reason]; if (sz) return sz; // koşucunun söylediği sebep
    return ara ? 'aradan yeni dönmüştün' : Number.isFinite(r.elev) && E.length >= G.n && egim(r) - median(E) > G.yokus ? 'yol her zamankinden yokuşluydu' : !A.regT && T >= G.sicak && !(T - A.Tref <= 5) ? 'hava sıcaktı' : null;
  }
  function ekipGirdi(A, R = A && A.rec) {
    const h = R && R.rhr, v = R && R.hrv, u = R && R.sleep, P = R && R.perf, g = { gun: A ? lday(A.now) : 0 };
    g.uyku = u ? { h: u.h ?? null, avg7: u.avg7 ?? null, avg60: u.avg60 ?? null, son5: u.series.slice(-5).map(x => x.v) } : null;
    g.gece = v && v.base != null || h && h.base != null ? { hrv: v && v.base != null ? { bugun: v.today, z: v.z ?? null, low7: !!v.low7, drop: v.drop, both: !!v.both, iyi: v.st7 === 1 || !!v.rise, now: v.now, base: v.base, r7: v.r7 ?? null, n7: v.n7 ?? null } : null,
      nabiz: h && h.base != null ? { up: !!h.up, d: h.d, thr1: h.thr1, trend: h.trend || 0, d7: h.d7 ?? null, thr7: h.thr7, taze: h.fresh, tahminsiz: !!(h.live && h.live.est == null) } : null, sebep: R.cause ? R.cause.k : null } : v || h ? { kalan: Math.max(1, Math.min(v ? HRV_MIN + 7 - v.n : 99, h ? 18 - h.n : 99)) } : null;
    if (A && yeni(A)) { const s = EIR.saatYeni(A), p = EIR.uykuPay(A); if (s && g.gece) g.gece = { kalan: s }; if (p < 1 && g.uyku) g.uyku.pay = p; } // koşucunun sözü ölçümden önce gelir
    g.saat = !!R; // son üç günde saatten bir şey geldi
    g.etki = P ? { uyku: P.sleep, hrv: P.hrv, nabiz: P.rhr } : {};
    if (!A || !A.L) return g;
    g.gec = gecBitti(A);
    const L = load14(A), x = contextOf(A), ret = donus(A), J = x.check, neden = x.pattern && x.pattern.active;
    g.yuk = A.runs.length ? { asiri: A.L.tsb < -25, form: A.L.tsb, tek: tekAsim(A), sicrama: L.spike, km14: L.kNow, taban14: L.kBase, donus: ret && { g: ret.g, n: ret.n, need: ret.need, sik: !!ret.sik } } : null;
    g.beden = { dur: J.state === 'stop' ? 'dur' : x.ill === 'down' ? 'hasta' : x.pain >= 3 ? 'topal' : x.illCarry ? 'hastaSordu' : null, agriGun: x.painDays, hastaGun: x.illDays, sizi: x.pain === 1, son: !!x.postIll && x.postIll.need === x.postIll.day, temkin: x.pain === 2 ? 'agri' : x.ill === 'up' ? 'nezle' : x.postIll ? 'iyilesme' : x.carry ? 'sordu' : null,
      his: !x.soft ? null : J.state === 'tired' ? 'yorgun' : /zorlukta/.test(x.reason) ? 'zor' : neden ? 'desen' : 'kolayzor', kilo: A.kg ? kgWhy(A) || null : null, yazdi: Object.keys(J).some(k => k !== 'miss') };
    { const gn = i => A.prefs?.journal?.['day' + (g.gun - i)] || {}, B = g.beden; let q = 0; while (q < 60 && gn(q).state === 'tired') q++; B.yorgunGun = q;
      // koşular günlerdir ağır geçiyor ama ağrı ya da hastalık yazılmamış: Eir sorar, üç günde bir
      const E = A.ekg || [], agir = n => E.filter(z => z.k < g.gun && z.k >= g.gun - n && z.s?.gelisim?.[0] === 'agir').length, yazmis = [...Array(10).keys()].some(i => +gn(i).pain >= 1 || ['up', 'down'].includes(gn(i).ill));
      { const bk = bekle(A, 1); B.agriSonra = !!bk.agri && !x.pain && !x.carry; if (g.yuk && bk.yaris && bk.yaris.hedef) g.yuk.yaris = bk.yaris.g; }
      B.sor = agir(7) >= 5 && !yazmis && !E.some(z => z.k < g.gun && z.k >= g.gun - 3 && z.a.some(a => a.startsWith('beden:sessiz.soru'))) ? agir(21) >= 14 ? 'soruUzun' : 'soru' : null; B.agirGun = agir(7); }
    g.gelisim = A.reg ? { r2: A.reg.r2, n: (A.pool || []).length, sapma: A.runs.filter(r => r.t <= A.now && A.now - r.t < 10 * DAY && !isPart(A, r) && A.perf[r.id]?.hr > 0 && A.dec?.[r.id]?.k !== 'int').map(r => { const e = pulseAt(A, r.v, r.wx?.temperature); return e == null ? null : { e: A.perf[r.id].hr - e, ne: etkenOf(A, r) }; }).filter(e => e != null) } : null;
    if (g.gelisim) { const L = g.gelisim.sapma, son = L.at(-1); g.gelisim.agirGun = agirGun(A); g.gelisim.uzun = g.gelisim.agirGun >= EKA.bekle.nabiz; g.gelisim.sapma = L.filter(x => !(x.ne && x.e > 0)).map(x => x.e).slice(-2); g.gelisim.etken = son && son.ne && son.e >= EKA.gelisim.sapma ? son.ne : null; }
    // kişinin kendi geçmişinden, yalnız sözü seçmek için: son koşudan bu yana gün, aradan önceki boşluk, hiç koşmamış, nabızla hız neden okunamıyor
    { const rs = A.runs.filter(r => r.t <= A.now && !isPart(A, r)), y = rs.filter(r => r.t > A.now - 180 * DAY), nb = y.filter(r => A.perf[r.id]?.hr > 0).length, P = A.pool || [], hz = P.map(r => r.v), o = hz.length ? hz.reduce((a, x) => a + x, 0) / hz.length : 0;
      g.sonKosu = rs.length ? g.gun - lday(rs.at(-1).t) : 999; g.ara = ret ? ret.g : g.sonKosu; g.hicKosu = !rs.length;
      g.iz = rs.length < 15 ? null : y.length >= 8 && nb < y.length / 3 ? 'nabizsiz' : P.length < EKA.gelisim.n ? nb >= 15 ? 'kisa' : null : A.reg && A.reg.r2 > EKA.gelisim.r2 ? null : Math.sqrt(hz.reduce((a, x) => a + (x - o) ** 2, 0) / hz.length) < 0.05 * o ? 'benzer' : 'cok'; }
    g.gecmis = A.ekg || []; const b = g.gecmis.find(q => q.k === g.gun); g.once = b && b.n[2] != null ? { adim: b.n[2], net: b.n[1] } : null;
    return g;
  }
  // haftanın uyku ve gece uyarıları; ileri günlerde (snapAt) bugünkü sonuç aynı hafta için taşınır
  const ekipHafta = A => { try { return A.ekH || (A.rec ? HOCA.hafta(ekipGirdi(A)).map(r => r.kisa) : []); } catch (e) { ORTAK.hata('hafta', e); return []; } };
  function limits(A) {
    const now = A.now, why = [], R = A.rec;
    // Uzun aradan dönüş, koşu sayısıyla (Mujika ve Padilla 2000: ≤ 4 haftalık arada kayıp hızlı geri gelir; Warden 2021: önce hacim, sonra hız).
    // 10–14 gün ara → ilk koşu kolay; 15–28 → ilk 3 koşu; 29+ → ilk 5 koşu. Haftada 2 koşanın 7 günlük arası olağan sayılır (önce 7 günde 3 koşu kolaydı).
    // Aynı gün açılan iki kayıt (ısınma + koşu) tek koşu sayılır.
    const ctx=contextOf(A), ret = donus(A);
    // Yük sıçraması (load14; ACWR ve Form kapısı yerine: Lolli 2019, Impellizzeri 2020, Frandsen 2025) varken kalite ve uzun koşu yok
    const L14 = load14(A);
    // Bugünkü his ve efor girişi (ctx.reason) haftanın planını değiştirmez: yalnız bugünün kararında (decision, x.soft) kullanılır
    if (ctx.ill) why.push(ctx.ill === 'down' ? 'hastasın' : yeni(A) ? 'biraz üşütmüşsün' : 'hafif soğuk algınlığı belirtilerin var');
    else if (ctx.postIll) why.push('hastalıktan yeni çıktın');
    if (ctx.pain >= 2 || ctx.carry) why.push('ağrın var');
    // Yük bu hafta içinde kendiliğinden normale dönecekse (eski koşu pencereden çıkınca) sert ve uzun koşu haftadan silinmez, o güne kadar bekler:
    // cumartesi "haftan bitti" deyip pazar uzun koşu önermeyelim (Kerem, 27 Ara 2026)
    let from = null; if (L14.spike && !yeni(A)) for (let t = dayStart(now) + 1.5 * DAY; lday(t) < lday(weekStart(now) + 7.5 * DAY); t += DAY) if (!load14(A, t).spike) { from = lday(t); break; }
    const yuk = 'son 14 günde ' + r0(L14.kNow) + ' km koştun, ondan önceki altı haftada iki haftalık en yüksek toplamın ' + r0(L14.kBase) + ' km';
    // yeni düzende 14 günlük artış haftayı silmez (Frandsen 2025), uyku ve gece uyarılarını ekip yazar
    if (yeni(A)) why.push(...ekipHafta(A));
    // ağrıdan ve yarıştan sonra: bu hafta içinde bitiyorsa sert ve uzun koşu o güne kadar bekler, sonraki haftaya sarkıyorsa bu haftadan kalkar
    const B = bekle(A), bk = [B.yaris, B.agri].filter(Boolean).sort((a, b) => b.from - a.from)[0], bkNe = bk && (bk === B.agri ? 'ağrın yeni geçiyor' : { yaris: 'yarıştan yeni çıktın', efor: 'son sert günün yarış gibi geçti', mesafe: 'son uzun koşun maraton kadar uzundu' }[bk.ad]), bkFrom = bk && !why.length && bk.from <= lday(weekStart(now) + 6.5 * DAY) ? bk.from : null;
    if (bk && bkFrom == null && !why.includes('ağrın var')) why.push(bkNe);
    else if (L14.spike && from == null) why.push(yuk);
    if (yeni(A)) ; else if (R && R.level >= 2) why.push('toparlanma göstergelerin düşük');
    else if (R && R.hrv && R.hrv.low7) why.push('HRV\'nin haftalık ortalaması normal aralığının altında');
    const kg = kgWhy(A); if (kg) why.push(kg);
    if (ret) why.push(ret.sik ? ret.n ? 'koşularının arası uzun' : 'son koşunun üstünden ' + ret.g + ' gün geçti' : ret.g + ' günlük aradan dönüyorsun');
    return { hard: !why.length, rest: A.L.tsb < -25, why, ret, from: from ?? bkFrom, bos: null, wait: from != null ? yuk : bkFrom != null ? bkNe : null, ...(yeni(A) && { bekle: B, bk: bkFrom, bkAd: bk && (bk === B.agri ? 'agri' : bk.ad) }) }; // yeni düzende from, wait ve bos'u ekibin bugünkü kararı (weekPlan) yazar
  }
  // Haftalık km hedefi (tek kaynak: Bu hafta halkaları, plan kartı, yarış planının ilk haftası). Taban 10 km yalnız son 4 haftada hiç koşu yokken.
  function weekKm(A) {
    // Taban son 4 tam haftanın ortancası: tek koşuluk bir hafta ortalamayı çekip hedefi olağan haftanın altına kilitliyordu. Artış payı
    // min(%20, 2,5 km): %10 kuralı sakatlığı azaltmadı (Buist 2008), haftalık oran riskle ilişkisiz çıktı (Frandsen 2025); asıl kapı tek seans (L30).
    const ws = weekStart(A.now), hm = [0, 0, 0, 0]; for (const r of A.runs) { if (r.t < ws - 28 * DAY || r.t > ws + 3 * DAY) continue; const d = dayStart(r.t); if (d >= ws - 28 * DAY && d < ws) hm[Math.ceil((ws - d) / (7 * DAY)) - 1] += r.dist; }
    const wk = hm.map(m => m / 1000).sort((a, b) => a - b), k4 = (wk[1] + wk[2]) / 2;
    const ara = araTaban(A, ws), t0 = Math.max(k4 > 0 ? Math.round((k4 + Math.min(k4 * 0.2, 2.5)) * 10) / 10 : 0, ara) || 10, son = yeni(A) && (A.prefs.eir?.olay || []).some(o => o.ne === 'yogun') && EIR.etki(A).artmaz ? Math.max(k4, A.runs.reduce((s, r) => s + (dayStart(r.t) >= ws - 7 * DAY && dayStart(r.t) < ws ? r.dist : 0), 0) / 1000) : 0, target = son ? Math.min(t0, Math.round(son * 10) / 10) : t0; // yoğun haftada km artmaz
    const goal=goalContext(A);
    return {ws,k4,km:goal?.scale<1 ? Math.floor(target*goal.scale*10)/10||target*goal.scale : target};
  }
  // Aradan dönüşte haftanın tabanı. Ortanca, ara haftalarının sıfırlarıyla dolu kalınca hedef iki üç ay tek kısa koşuda takılıyordu: son sekiz haftada
  // 10 gün ve üstü ara varsa aradan önceki olağan haftanın payı alınır, pay her hafta büyür. min(10, olağan): hiç koşusu olmayana verilen 10 km'nin altına inmez.
  function araTaban(A, ws) {
    const d = lday(A.now), D = []; for (let i = A.runs.length - 1; i >= 0; i--) { const r = A.runs[i]; if (r.t > A.now || isPart(A, r)) continue; const k = lday(r.t); if (k !== D[0]) D.unshift(k); if (d - k > 56) break; } // sondan geriye: sekiz haftadan öncesine bakılmaz
    if (D.length && d - D.at(-1) >= 10) D.push(d);
    for (let i = D.length - 1; i > 0 && d - D[i] <= 56; i--) {
      const g = D[i] - D[i - 1], son = D[i - 1]; if (g < 10) continue; if (g >= 180) return 0; // yarım yıldan sonra eski hafta ölçü değildir
      const h = [0, 1, 2, 3].map(j => A.runs.reduce((t, r) => t + (lday(r.t) <= son - j * 7 && lday(r.t) > son - (j + 1) * 7 ? r.dist : 0), 0) / 1000).sort((a, b) => a - b), u = (h[1] + h[2]) / 2;
      return Math.round(Math.max(u * Math.min(1, araPay(g) + 0.15 * Math.round((ws - weekStart(ldayT(D[i]))) / (7 * DAY))), Math.min(10, u)) * 10) / 10;
    }
    return 0;
  }
  // Evden çıkmaya değen kolay koşu (Kerem, 1 Oca 2027: "Ben asla 3km için evden çıkmam"): herkesin kendi kısa koşusu, son 26 haftanın alt çeyreği.
  // Son iki ayın olağan koşusunu ve son 30 günün en uzununu (L30) geçmez. 8 koşudan az kayıtta ölçü yok, 3 km kalır.
  function kisaKm(A, L30) {
    const D = t => A.runs.filter(r => r.t <= A.now && r.t > t && !isPart(A, r)).map(r => session(A, r).dist / 1000).sort((a, b) => a - b), x = D(A.now - 182 * DAY), y = D(A.now - WIN.recent * DAY);
    return x.length < 8 || !y.length ? 3 : Math.max(3, Math.round(Math.min(x[Math.floor((x.length - 1) / 4)], median(y), L30) * 10) / 10);
  }
  // Koşunun bilerek kısa tutulduğu hâller: hastalık, ağrı, yarı maraton ve maraton sonrası
  // Aradan dönüşte alışığın ne kadarı (araTaban ve kisaKm aynı payı kullanır): 10–14 gün, 15–28 gün, daha uzun
  const araPay = g => g < 15 ? 0.7 : g < 29 ? 0.5 : 0.35, donusPay = ret => ret && !ret.sik ? araPay(ret.g) : 1;
  function kisaNeden(A, LM) { const x = contextOf(A); return !!(x.ill || x.postIll || x.pain || x.carry || LM.bekle?.yaris?.uzun || LM.bekle?.agri); }
  const planN = (A, km = weekKm(A).km) => Math.min(A.wkN, Math.max(1, Math.floor(km / 3))); // haftanın hedef koşu sayısı
  // Seviye (oyun kuralı, bilimsel iddia yok). Dakika başına 1 XP: sert koşmak fazladan kazandırmaz. Primler planın istediği üç alışkanlığa ve rekora:
  // e kolay koşu kolay geçti, l haftanın uzun koşusu, w haftanın koşu sayısı tamam, r 5K ve üstünde ilk derece ya da rekor.
  // Bir seviye hep 200 XP, yaklaşık üç koşu. led: id → verilmiş primler; 14 günden eski koşununki donar, eşik nabzı değişince seviye oynamasın.
  const XP = { level: 200, e: 25, l: 30, w: 50, r: 50 }, XP_REC = ['Fastest5k', 'Fastest10k', 'FastestHalfMarathon', 'FastestMarathon'];
  function levels(A, led = {}) {
    const wk = {}, pb = {}; let xp = 0;
    const rows = A.runs.map(r => {
      const ws = weekStart(r.t), at = ws + 12 * 36e5, w = wk[ws] ||= { n: 0, b: '', goal: planN({ ...A, now: at, wkN: weekN(A, at) }) }, p = A.perf[r.id], old = led[r.id];
      const rec = XP_REC.filter(k => p?.be?.[k] && !(pb[k] <= p.be[k]) && (pb[k] = p.be[k])).length; let b = '';
      if (!isPart(A, r)) {
        const c = classify(r, A); w.n++;
        if (r.time >= 1200 && c.measured && ['rec', 'easy', 'long', 'prog'].includes(c.k) && !easyOver(A, null, c.hr)) b += 'e';
        if (!w.b.includes('l') && (isL(c) || r.time >= 3600)) b += 'l';
        if (!w.b.includes('w') && w.n >= w.goal) b += 'w';
      }
      if (rec) b += 'r';
      if (old != null && A.now - r.t > 14 * DAY) b = old;
      w.b += b; const min = Math.round(r.time / 60), x = [...b].reduce((s, k) => s + XP[k], min); xp += x;
      return { r, min, b, xp: x, sum: xp };
    });
    return { xp, L: Math.floor(xp / XP.level) + 1, into: xp % XP.level, rows, week: wk[weekStart(A.now)] || { n: 0, b: '', goal: planN(A) } };
  }
  // Koşu sayısı tamamlanan hafta (levels'taki 'w' priminin sayısı)
  function tamHafta(A) {
    const wk = new Map(); for (const r of A.runs) if (!isPart(A, r)) { const ws = weekStart(r.t); wk.set(ws, (wk.get(ws) || 0) + 1); }
    let n = 0; for (const [ws, k] of wk) { const at = ws + 12 * 36e5; if (k >= planN({ ...A, now: at, wkN: weekN(A, at) })) n++; } return n;
  }
  // Kalite türü: en zayıf iki kalite statı haftadan haftaya dönüşümlü (Bugün kartı ve plan aynı türü söyler)
  function qualKind(A) {
    // yarışa 5–3 hafta kala ve azaltmada kalite, en zayıf stat yerine yarışa özgü (5K'da 5K temposu, daha uzunda eşik)
    const G = goalContext(A); if (G && ['Yarışa hazırlık', 'Azaltma'].includes(G.phase)) return { k: G.d === 5000 ? 'spd' : 'thr', weak: null };
    const ws = A.stats.filter(s => ['thr', 'aero', 'spd'].includes(s.key) && s.score != null).sort((a, b) => a.score - b.score), weak = ws[Math.floor(weekStart(A.now) / (7 * DAY)) % Math.min(2, ws.length || 1)];
    const sv = yeni(A) && { hizli: ['aero', 'spd'], uzun: ['thr'] }[EIR.etki(A).sev], sevdigi = sv && ws.slice(0, 2).find(s => sv.includes(s.key)); // en zayıf ikiden sevdiği
    const k = sevdigi ? { thr: 'thr', aero: 'int', spd: 'spd' }[sevdigi.key] : weak ? { thr: 'thr', aero: 'int', spd: 'spd' }[weak.key] : 'thr'; // interval VDOT temposu, 5K temposu tahmin ister; yoksa eşik
    return { k: k === 'int' && !A.V.v || k === 'spd' && !A.pred(5000) ? 'thr' : k, weak };
  }
  const isInt = (A, c, r) => c.k === 'int' || c.brk || RM.mixed(A.dec?.[r.id]?.k); // tekrarlı koşuda ortalama nabız, ortalama tempoya göre beklenenle kıyaslanmaz
  const isDoneQ = (c, A) => isQ(c) || (A.dec && A.dec[c.r.id] && A.dec[c.r.id].k === 'int');
  // Haftanın planı: iskelet (weekSkel) ve ekibin bugünkü kararı. Kart, plan satırları, not, bildirim ve rapor aynı sonucu okur.
  // Karar hesabı hata verirse uygulama yine açılır: haftanın iskeleti ve güvenli söz. Ağrı, hastalık ve 'dinleneceğim' için duruş decisionCore'da ayrıca durur
  // Ekran tek seferde çizilirken aynı plan onlarca kez sorulur: toplu(f) içinde bir kez hesaplanır. Tercihler (defter, saat, seçimler) arada değişirse yeniden hesaplanır.
  let TOPLU = null;
  function toplu(f) { if (TOPLU) return f(); TOPLU = new Map(); try { return f(); } finally { TOPLU = null; } }
  function weekPlan(A) {
    if (!TOPLU) return planKur(A);
    let m = TOPLU.get(A); if (!m) TOPLU.set(A, m = new Map());
    const k = JSON.stringify(A.prefs) || ''; if (!m.has(k)) m.set(k, planKur(A)); return m.get(k);
  }
  function planKur(A) {
    A = sozlu(A);
    if (!yeni(A)) { const P = weekSkel(A); if (fazlaGun(A)) { const D = calendar(A, P).days; uzat(A, P, D[0] && P.ses[D[0].si], D[1]); } return P; }
    try { return ekipPlan(A); } catch (e) { ORTAK.hata('karar', e); }
    const P = weekSkel({ ...A, prefs: { ...A.prefs, ekip: '' } });
    P.ekip = guvenliK({ g: { gun: lday(A.now) }, karar: 'plan', adim: 0, net: 0, sabit: 0, arti: false, sebep: [], raporlar: [], hafifleten: null, fren: null, kes: false, kay: null, kosu: false, cap: EKA.kisaDk.alt, d: {} }); return P;
  }
  // Sözü yazılamayan günün hâli: satırların biçimi aynı, kayıt yok (ertesi gün bozuk kayda bakmasın)
  const guvenliK = K => Object.assign(K, { metin: ORTAK.guvenli.hoca, konu: [], kayit: null, satir: EKA.sira.map(kim => ({ kim, ad: EKA.ad[kim], is: EKA.is[kim], sinyal: 'guvenli', yon: 0, puan: 0, acik: false, olc: null, metin: ORTAK.guvenli.alt, key: kim + ':guvenli.ilk.0' })) });
  // Bugünden hemen önce kolay koşu önerilip koşulmayan gün sayısı (en çok 2)
  function fazlaGun(A) {
    const k = lday(A.now), bos = d => (A.adv || []).some(a => lday(a.d + 12 * 36e5) === d && ['easy', 'rec'].includes(a.kind)) && !A.runs.some(r => lday(r.t) === d && r.t <= A.now);
    return A.ileri || !bos(k - 1) ? 0 : bos(k - 2) ? 2 : 1;
  }
  // Kolay koşu atlandıysa sıradaki kolay koşu gün başına %10, en çok %20 uzar (Kerem, 1 Oca 2027). Kaçan km'nin telafisi değildir: L30'u (Frandsen 2025), haftanın
  // uzununu ve yük sınırını geçmez. Oran bizim seçimimiz. Kısıt, yorgunluk, hafif hafta, yakın yarış ya da ertesi gün sert veya uzun koşu varken uzamaz.
  function uzat(A, P, s, yarin) {
    const n = s && s.k === 'easy' && !s.was && !s.done && !s.opt && !s.ek ? fazlaGun(A) : 0, x = n && contextOf(A), J = A.prefs?.journal || {}, dun = J['day' + (lday(A.now) - 1)] || {};
    if (!n || yarin && HARD.includes(yarin.k) || P.L30 < 3 || P.deload || P.taper || P.lim.why.length || x.soft || x.limit || kisaNeden(A, P.lim) || x.goal && x.goal.left <= 7 || A.rec?.level || dun.state === 'tired' || ['ill', 'pain', 'tired'].includes(dun.miss)) return;
    const L = P.ses.find(q => q.k === 'long' && !q.done), Lmin = L ? Math.min(L.km, 0.9 * P.L30) : 0, oteki = P.ses.reduce((a, q) => a + (q === s || q === L || q.opt ? 0 : q.done ? session(A, q.done).dist / 1000 : q.km), 0);
    const km = Math.floor(Math.min(s.km * (1 + 0.1 * n), P.L30, L ? L.km : Infinity, P.odaK - oteki - Lmin) * 10 + 1e-6) / 10; if (km < s.km + 0.3) return;
    s.uzadi = { n, km0: s.km }; s.text = s.text.replace(num1(s.km) + ' km', num1(km) + ' km'); s.km = km;
    if (L && L.km > P.odaK - oteki - km) { const y = Math.round(Math.max(Lmin, P.odaK - oteki - km) * 10) / 10; L.text = L.text.replace(num1(L.km) + ' km', num1(y) + ' km'); L.km = y; }
  }
  function ekipPlan(A) {
    const P = weekSkel(A);
    const SR = serbest(A), today = lday(A.now), g = ekipGirdi(A), LM = P.lim, G = goalContext(A), bitti = A.runs.some(r => r.t <= A.now && lday(r.t) === today), cal = calendar(A, P), d0 = bitti ? null : cal.days[0], s = d0 && d0.si != null ? P.ses[d0.si] : null;
    if (g.yuk && s && s.k === 'long') { const L30 = A.runs.filter(r => r.t > A.now - 30 * DAY && !isPart(A, r)).reduce((m, r) => Math.max(m, session(A, r).dist / 1000), 0), ust = Math.min(Math.floor(L30 * 11) / 10, P.uzunKm || Infinity); if (L30 >= 3 && s.km < ust) g.yuk.uzun = { L30, ust }; }
    const K = P.ekip = HOCA.karar(g, s ? s.k : null);
    const haftalik = K.raporlar.filter(r => r.haftalik).sort((a, b) => b.net - a.net), r1 = x => Math.round(x * 10) / 10, Q = s && CAL_Q.includes(s.k), ad = s ? CAL_SES_NAME[s.k] || lc1(s.name) : '';
    Object.assign(K, { g, kes: false, kay: null, kosu: !!s, cap: RM.clamp(Math.round((P.usual || 30) * EKA.kisaDk.pay / 5) * 5, EKA.kisaDk.alt, EKA.kisaDk.ust), d: { ad, adi: ad && ad + (/koşu$/.test(ad) ? 'yu' : /koşusu$/.test(ad) ? 'nu' : 'nı') } });
    const arti = K.arti && Q && s.dose && !P.taper && !P.deload && !LM.ret && P.minutes; K.arti = false;
    if (bitti) { const son = lastRun(A); K.karar = 'bitti'; K.yarim = !!(son && A.dec?.[son.id]?.brk); K.yaris = !!son && hedefKos(A, son); }
    else if (G && G.left === 0) K.karar = 'yaris';
    else if (K.adim === 4) { LM.bos = today; K.karar = 'dinlen'; }
    else if (!s) K.karar = K.adim ? 'bosUyari' : 'bos';
    else if (K.adim >= 2 && !HARD.includes(s.k)) { K.kes = true; K.karar = 'kisa'; } // kolay koşu: süre kısalır (decisionCore)
    else if (haftalik.length && K.adim < 2) { K.sebep = haftalik; K.karar = haftalik[0].sinyal === 'donus' ? 'donus' : 'hafta'; }
    else if (!K.adim) { K.karar = K.raporlar.some(r => r.yon < 0 && !r.bilgi) ? 'planYine' : 'plan';
      // kolay pay düşükse (Atlas'ın isteği) kolay günde nabız sınırını Kheiron söyler, üç gün arayla; koşunun türü ve mesafesi değişmez
      if (K.karar === 'plan' && !HARD.includes(s.k) && A.easyShare != null && A.easyShare < 0.6 && !g.gecmis.some(q => q.k < today && q.k >= today - 3 && q.h === 'kolayNabiz')) { K.karar = 'kolayNabiz'; K.d.hi = easyHi(A); }
      // iyi gün: fazladan tekrar yalnız seans sınırının ve son 30 günün en uzununun %110'unun içindeyse, değilse kısa hızlanmalar önerilir
      if (arti) { const n = s.dose.count + 1; K.arti = true; K.karar = n <= (s.k === 'thr' ? 3 : 4) && qualCost(A, s.k, P.minutes).cost(n) <= P.L30 * 1.1 ? 'artiTekrar' : 'artiHiz'; } }
    else if (K.adim === 1) K.karar = Q ? 'nabizSert' : 'nabizKolay';
    else if (K.adim === 2 && Q) {
      const n = s.dose ? s.dose.count - 1 : 0;
      if (n < EKA.kisalt.enAzTekrar) K.karar = 'nabizSert';
      else { const c = qualCost(A, s.k, P.minutes).cost; s.km = r1(Math.max(c(n), s.km - (c(n + 1) - c(n)))); fitSession(A, s, P.minutes, n); K.karar = 'tekrarAz'; }
    } else if (K.adim === 2) {
      s.km = r1(Math.max(Math.min(s.km, EKA.kisalt.enAzUzun), s.km * EKA.kisalt.uzun)); s.text = num1(s.km) + ' km uzun koşu, nabız ' + easyHi(A) + ' altında.'; K.d.km = num1(s.km); K.karar = 'uzunAz';
    } else {
      // sert ya da uzun koşu silinmez, bu hafta uygun başka gün varsa oraya kayar
      const LM0 = [LM.from, LM.wait]; LM.from = Math.max(today + 1, LM.from || 0); LM.wait = K.sebep.map(r => r.kisa).join('; ');
      const C2 = calendar(A, P), y = C2.days.find(d => d.si === d0.si);
      if (y) { K.kay = y.d; K.kes = C2.days[0].si != null; K.d.gun = SR ? 'başka güne' : y.d === today + 1 ? 'yarına' : CAL_DAT[y.dow]; K.karar = K.kes ? 'erteleKolay' : 'ertele'; }
      else { [LM.from, LM.wait] = LM0; K.kes = true; K.karar = 'sigmadi'; }
    }
    if (!K.adim && !K.kes && !K.kay && !K.raporlar.some(r => r.yon < 0 && !r.bilgi)) uzat(A, P, s, cal.days[1]);
    K.d.cap = K.cap; g.temiz = !K.raporlar.some(r => r.yon < 0);
    const y1 = SR ? null : cal.days[1], gecen = new Set(A.runs.filter(r => r.t >= P.ws - 7 * DAY && r.t < P.ws && !isPart(A, r)).map(r => lday(r.t))).size, bakYok = (b, n) => !g.gecmis.some(q => q.k < today && q.k >= today - n && q.a.some(a => a.startsWith('hoca:' + b + '.')));
    // Kheiron'un kendi bakışı, önceliğe göre: yarış, haftanın kalan asıl koşusu, hafta tamam, hafta başı, orta, düzen
    // koşucunun kapattığı ya da boş olmadığını söylediği günler yüzünden sığmayan koşu, Kheiron'un haftayı anlatan sözlerinde sayılmaz
    const acik0 = P.ses.filter(q => !q.done && !q.opt).length, sigan = EIR.etki(A).kapali ? cal.days.filter(d => d.si != null && !P.ses[d.si].opt).length : acik0, acik = Math.min(acik0, sigan), hn = P.n - acik0 + acik, yap = P.n - acik0, h28 = A.runs.filter(r => r.t > A.now - 28 * DAY && r.t <= A.now && !isPart(A, r)), cok = h28.length >= 4 * (P.n + 2) && A.runs[0].t < A.now - 28 * DAY, uzunYok = !!s && s.k === 'long' && h28.length >= 6 && A.runs[0].t < A.now - 42 * DAY && !h28.some(r => session(A, r).dist / 1000 >= 0.8 * s.km || isL({ r, ...classify(r, A) })), nx = SR ? null : cal.days.slice(1).find(d => d.si != null && HARD.includes(d.k)), duzen = [1, 2, 3, 4].every(i => new Set(A.runs.filter(r => r.t >= P.ws - i * 7 * DAY && r.t < P.ws - (i - 1) * 7 * DAY && !isPart(A, r)).map(r => lday(r.t))).size >= P.n);
    const bk = LM.bekle, bkN = q => q.from - Math.max(today, q.gun != null ? q.gun + 1 : today), bekBak = bk.nabiz ? ['bakNabizUzun', {}] : bk.yaris && !(bk.agri && bk.agri.from > bk.yaris.from) ? [{ yaris: 'bakYarisSonra', efor: 'bakEforSonra', mesafe: 'bakMesafeSonra' }[bk.yaris.ad], { n: bkN(bk.yaris) }] : bk.agri && !g.beden.temkin && !g.beden.dur ? ['bakAgriSonra', {}] : null;
    K.bak = [bekBak, Q && g.saat && !(g.uyku && g.uyku.h != null) && !(g.gece && (g.gece.kalan || g.gece.hrv && g.gece.hrv.bugun || g.gece.nabiz && g.gece.nabiz.taze)) && ['bakGece', {}], !s && G && G.left > 0 && G.left <= 35 && ['bakYaris', { g: G.left }], cok && !K.adim && [A.wkN < 5 && P.n === A.wkN ? 'bakFazla' : 'bakSik', { n: P.n }], uzunYok && !K.adim && ['bakUzunYok', {}], !K.adim && s && g.gecmis.some(q => q.k >= today - 7 && q.k < today - 1 && q.n[0] >= 3) && ['bakTuttu', {}], !haftalik.length && !K.kay && nx && !Q && (s || nx !== cal.days.slice(1).find(d => d.si != null)) && ['bakAsil', { gunde: nx.d === today + 1 ? 'yarın' : CAL_DOW[nx.dow] + ' günü', asil: CAL_SES_NAME[nx.k] }], !acik && yap && !G && !cok && ['bakTamam', {}], !s && !yap && dowOf(today) < 2 && hn > 1 && ['bakBasi', { n: hn }], !s && yap > 0 && acik > 0 && ['bakOrta', { y: yap, k: acik }], duzen && !K.adim && !haftalik.length && !(g.beden.agirGun >= 5) && ['bakDuzen', {}], !K.adim && s && y1 && y1.si == null && ['bakYarinBos', {}], !K.adim && !yap && dowOf(today) < 2 && P.n > 1 && gecen >= P.n && ['bakGecen', {}]].filter(x => x && bakYok(x[0], EKA.bakGun[x[0]]));
    K.fazla = cok && !acik; K.km = !bitti && s && !K.kes && !K.kay ? s.km : null; g.bugunKm = bitti ? gunKos(A, today).km : 0; g.izinli = +contextOf(A).limit > 0;
    g.olgu = olgular(A, g, { s, ad, yarin: y1 && y1.si != null ? y1 : null, haftada: cok ? 0 : hn, hedef: !!G, acik });
    return P;
  }
  // Sakin günde alt antrenörlerin söyleyebileceği doğru bilgiler: {kim: {olgu: yer tutucular}}. Kararı etkilemez, sözleri ekip/soz-ek.js 'olgu' başlığındadır.
  // Koşulu tutmayan bilgi listeye girmez; sayılar kişinin kendi kaydından, yuvarlama sözde geçtiği gibi.
  function olgular(A, g, { s, ad, yarin, haftada, hedef, acik }) {
    const o = { hoca: {}, uyku: {}, gece: {}, yuk: {}, beden: {}, gelisim: {} }, today = lday(A.now), dow = dowOf(today), R = A.rec || {}, r1 = x => num1(Math.round(x * 10) / 10), ort = a => a.reduce((x, y) => x + y, 0) / a.length, say = r0;
    const zor = k => HARD.includes(k), yAd = yarin && (CAL_SES_NAME[yarin.k] || ''), rs = A.runs.filter(r => r.t <= A.now && !isPart(A, r)), kos = rs.map(r => ({ r, k: lday(r.t), km: session(A, r).dist / 1000, dk: session(A, r).time / 60 }));
    const dun = kos.filter(x => x.k === today - 1), dunC = dun.length ? { r: dun.at(-1).r, ...classify(dun.at(-1).r, A) } : null, dunZor = !!dunC && (isDoneQ(dunC, A) || isL(dunC)), son = kos.at(-1), km = (a, b) => kos.filter(x => x.k > today - a && x.k <= today - b).reduce((t, x) => t + x.km, 0);
    const gunAd = k => today - k === 0 ? 'bugünkü' : today - k === 1 ? 'dünkü' : today - k < 7 ? CAL_DOW[dowOf(k)] + ' günkü' : 'son';
    // Kheiron: takvim ve plan
    { const Q = o.hoca, tam = tamHafta(A);
      if (!hedef) Q.hedefsiz = {}; if (tam >= 4) Q.tamHafta = { n: tam };
      if (!s) { if (haftada >= 2 && haftada <= 5) Q.bosSayi = { k: 7 - haftada }; if (dow !== 1 || acik > 0) Q['gun' + dow] = {}; } }
    // uyku
    const u = R.sleep; if (u && u.h != null && u.series) {
      const v = u.series.map(x => x.v), n = v.length, U = o.uyku, a7 = v.slice(-7), b7 = v.slice(-14, -7), m5 = h => Math.round(h * 12) * 5;
      if (b7.length === 7) { const f = ort(a7) - ort(b7); if (f >= 1 / 3) U.uzadi = { m: m5(f) }; if (f <= -1 / 3) U.kisaldi = { m: m5(-f) }; }
      let q = 0; while (q < n && v[n - 1 - q] >= 7) q++; if (q >= 4) U.seri = { n: q };
      if (n >= 25 && u.h > Math.max(...v.slice(-30, -1))) U.ayinUzun = {};
      const fark = Math.max(...a7) - Math.min(...a7); if (a7.length === 7 && fark <= 0.9) U.duzgun = { m: Math.max(5, Math.ceil(fark * 12) * 5) };
      const k30 = v.slice(-30).filter(x => x >= 7).length; if (n >= 30 && k30 >= 20 && k30 <= 27) U.say30 = { k: k30 };
      if (n >= 2 && u.h >= 6.5 && u.h - v[n - 2] >= 0.75) U.dunden = { m: m5(u.h - v[n - 2]) };
      if (s && zor(s.k) && u.h >= 7) U.bugunZor = { ad };
      if (dunZor && u.h >= 7) U.ertesi = {};
      if (n >= 45 && u.avg7 != null && u.avg60 != null && SA(u.avg7) === SA(u.avg60)) U.ayniAy = { a: SA(u.avg7) };
    }
    { const U = o.uyku; if (!s) U.bosGun = {}; if (dow === 4) U.cuma = {}; if (dow === 6) U.pazar = {}; if (yarin && zor(yarin.k)) U.yarinZor = { yarin: yAd }; }
    // HRV ve dinlenik nabız
    const h = R.rhr, w = R.hrv, G = o.gece; if (h && h.base != null || w && w.base != null) {
      const hv = w && w.base != null && w.today && w.series ? w.series.map(x => x.v) : null, nv = h && h.base != null && h.fresh && !h.live && h.series ? h.series.map(x => x.v) : null, sert = dunC && isDoneQ(dunC, A);
      if (hv && nv) G.sayilar = { v: say(w.now), rn: say(h.now) };
      if (hv && sert && w.z != null && w.z >= 0) G.ertesiSert = { v: say(w.now) };
      if (nv && h.lt != null && h.lt <= -Math.max(2, h.ltThr)) G.nabizAy = { m: say(-h.lt) };
      if (hv && w.d14 != null && w.d14 >= 3) G.hrvIkiHafta = { p: say(w.d14) };
      if (nv && nv.length >= 7) { const a = nv.slice(-7).map(say), x = Math.min(...a), y = Math.max(...a); if (y > x && y - x <= 4) G.nabizBant = { a: x, b: y }; }
      if (hv && w.low1 != null) { let q = 0; while (q < hv.length && hv[hv.length - 1 - q] >= w.low1) q++; if (q >= 7) G.hrvSeri = { n: q }; }
      if (hv && hv.length > 1 && say(hv.at(-1)) - say(hv.at(-2)) >= 5) G.hrvDunden = { f: say(hv.at(-1)) - say(hv.at(-2)) };
      if (hv && hv.length >= 14 && hv.at(-1) > Math.max(...hv.slice(-14, -1))) G.ikiHaftaEnIyi = { v: say(w.now) };
      if (nv && nv.length >= 28 && nv.at(-1) < Math.min(...nv.slice(-30, -1))) G.enDusukNabiz = { rn: say(h.now) };
      if (yarin && CAL_Q.includes(yarin.k)) G.yarinSert = { yarin: yAd };
      if (s && CAL_Q.includes(s.k)) G.bugunSert = { ad };
      if (!s) G.bosGun = {};
    }
    // yük
    if (kos.length >= 4) {
      const Y = o.yuk, a = km(7, 0), b = km(14, 7), a30 = km(30, 0), b30 = km(60, 30), k14 = kos.filter(x => x.k > today - 14), d = new Date(ldayT(today) + 6 * 36e5), ay = kos.filter(x => { const t = new Date(ldayT(x.k) + 6 * 36e5); return t.getMonth() === d.getMonth() && t.getFullYear() === d.getFullYear(); });
      if (a > 5 && b > 5) { const q = a / b - 1, f = r1(Math.abs(a - b)); if (Math.abs(q) <= 0.1) Y.haftaAyni = { a: r1(a), b: r1(b) }; else if (q > 0 && q <= 0.3) Y.haftaCok = { a: r1(a), b: r1(b), f }; else if (q < 0 && q >= -0.5) Y.haftaAz = { a: r1(a), f }; }
      if (d.getDate() >= 8 && ay.length >= 3) Y.buAy = { ay: d.toLocaleDateString('tr-TR', { month: 'long' }).toLocaleLowerCase('tr'), k: ay.length, km: say(ay.reduce((t, x) => t + x.km, 0)) };
      if (b30 > 15 && Math.abs(a30 / b30 - 1) <= 0.15) Y.otuz = { a: say(a30), b: say(b30) };
      if (k14.length >= 3) { Y.sure = { s: SA(k14.reduce((t, x) => t + x.dk, 0) / 60) }; Y.ortalama = { o: r1(k14.reduce((t, x) => t + x.km, 0) / k14.length) }; if (k14.every(x => !kos.some(y => y.k === x.k - 1))) Y.arkaArkaya = {}; }
      if (son && today - son.k >= 2 && today - son.k <= 3) Y.ara = { g: today - son.k };
      const ws = weekStart(A.now); const hg = []; for (const r of rs) if (r.t < ws) (hg[Math.ceil((ws - r.t) / (7 * DAY)) - 1] ||= new Set()).add(lday(r.t)); let z = 0; while (z < 52 && hg[z]?.size >= 2) z++; if (z >= 4) Y.zincir = { n: z };
      if (son && today - son.k <= 3 && son.k !== today && kos.filter(x => x.k > today - 60).length >= 8 && kos[0].k <= today - 60 && son.km > Math.max(...kos.slice(0, -1).filter(x => x.k > today - 60).map(x => x.km))) Y.enUzun = { gun: gunAd(son.k), km: r1(son.km) };
      if (s && s.km && !(g.yuk && g.yuk.sicrama)) { const t = km(14, 0) + s.km, L = load14(A); if (!(L.max < Infinity) || t <= L.max) Y.bugunle = { km: r1(s.km), t: say(t) }; }
      if (yarin && yarin.k === 'long' && yarin.km) Y.yarinUzun = { km: r1(yarin.km) };
      if (!s) Y.bosGun = {};
    }
    // söyledikleri
    { const B = o.beden, J = A.prefs && A.prefs.journal || {}, gun = i => J['day' + (today - i)] || {}, d14 = [...Array(14).keys()]; let q = 0; while (q <= 60 && !(+gun(q).pain >= 1)) q++;
      if (q >= 7 && q <= 60) B.agrisiz = { n: q };
      if (dun.length && !dunZor) B.dunKosu = { km: r1(dun.reduce((t, x) => t + x.km, 0)) }; if (dun.length && dunC && isL(dunC)) B.dunUzun = { km: r1(dun.at(-1).km) };
      if (s && CAL_Q.includes(s.k)) B.bugunSert = { ad }; if (s && s.k === 'long') B.bugunUzun = {}; if (!s) B.bosGun = {};
      const ef = rs.slice(-6).map(r => +(J['run' + r.id] || {}).effort || 0); let z = 0; while (z < ef.length && ef[ef.length - 1 - z] >= 1 && ef[ef.length - 1 - z] <= 4) z++; if (z >= 3) B.rahat = { n: z };
      const yz = d14.filter(i => Object.keys(gun(i)).some(k => k !== 'miss')).length; if (yz >= 3) B.yazSayi = { n: yz }; if (!yz && kos.length && kos[0].k < today - 14 && !d14.some(i => kos.some(x => x.k === today - i && (J['run' + x.r.id] || {}).effort))) B.hic = {};
      if (yarin) B.yarinKosu = { yarin: yAd }; B[['pazartesi', 'sali', 'carsamba', 'persembe', 'cuma', 'cumartesi', 'pazar'][dow]] = {}; }
    // gelişim
    if (kos.length >= 6) {
      const Z = o.gelisim, c = son && classify(son.r, A), top = kos.reduce((t, x) => t + x.km, 0), H = trendOf(A);
      if (c && c.measured && today - son.k <= 3) Z.sonKosu = { gun: gunAd(son.k), km: r1(son.km), n: say(c.hr) };
      const e5 = bestEfforts(A.runs, A.perf, 0, A.now).find(e => e.k === 'Fastest5k'); if (e5 && calDays(A.now, e5.t) >= 14) Z.rekorYas = { t: fmtT(e5.s), g: calDays(A.now, e5.t) };
      if (kos.length >= 20) Z.toplam = { n: kos.length, km: say(top) };
      const hedef = Math.ceil((top + 0.5) / 100) * 100; if (hedef - top <= 15) Z.yuvarlak = { hedef, kalan: Math.max(1, Math.ceil(hedef - top)) };
      const ko = rs.slice(-20).map(r => ({ r, c: classify(r, A) })).filter(x => ['easy', 'rec'].includes(x.c.k)).slice(-5).map(x => 1000 / x.r.v); if (ko.length === 5 && Math.max(...ko) - Math.min(...ko) <= 15) Z.kolayYakin = { s: Math.max(1, Math.ceil(Math.max(...ko) - Math.min(...ko))) };
      if (c && c.measured && today - son.k <= 3) { const p = peers(A, son.r); if (p && p.n >= 3 && Math.abs(p.d) < 2) Z.benzer = { n: p.n }; }
      if (H && H.rows.length > 4) { const x = H.rows[H.rows.length - 4], y = H.rows.at(-1), i = H.main; if (x.hr[i] != null && y.hr[i] != null && r0(x.hr[i]) - r0(y.hr[i]) >= 3) Z.aylar = { m: r0(x.hr[i]) - r0(y.hr[i]), ay: new Date(x.t).toLocaleDateString('tr-TR', { month: 'long' }).toLocaleLowerCase('tr') }; }
      const C = cadence(A); if (C.now && C.prev && Math.abs(C.now - C.prev) < 2) Z.adim = { c: say(C.now) };
      const T5 = A.pred(5000); if (T5 && A.V.v) Z.tahmin = { t: fmtT(T5) };
      const uz = kos.reduce((m, x) => x.km > m.km ? x : m, kos[0]); if (kos.length >= 20 && today - uz.k >= 21) Z.enUzunKosu = { km: r1(uz.km), tarih: new Date(uz.r.t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) };
      const ayK = {}; for (const x of kos) { const t = new Date(x.r.t), q = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0'); ayK[q] = (ayK[q] || 0) + x.km; } const AY = Object.entries(ayK).sort((x, y) => y[1] - x[1])[0];
      if (Object.keys(ayK).length >= 4 && AY[0] !== new Date(A.now).toLocaleDateString('sv-SE').slice(0, 7)) Z.enCokAy = { ay: new Date(AY[0] + '-02T12:00').toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }), km: say(AY[1]) };
      if (s && CAL_Q.includes(s.k)) Z.bugunSert = { ad }; if (!s) Z.bosGun = {};
    }
    return o;
  }
  // Ekibin bugünkü sözleri: Kheiron, satırlar ve ertesi günler için kayıt (app.js kRecord saklar)
  function ekipSoz(P) {
    const K = P.ekip; if (K.metin) return K;
    try { return sozYaz(K); } catch (e) { ORTAK.hata('söz', e); return guvenliK(K); }
  }
  function sozYaz(K) {
    const h = HOCA.hocaSozu(K, K.g, K); K.metin = h.metin; K.konu = h.konu; K.satir = HOCA.satirlar(K.raporlar, K.g, K.kosu, K); K.kayit = HOCA.kayit(K, K.g, K.satir, h, K.karar);
    return K;
  }
  // Beslenme kartının girdisi (ekip/besin.js gunTuru): bugün Bugün kartının söylediği koşu, yarın takvimin koyduğu koşu, dün koşulan. Dünkü öneri okunmaz.
  function besinGun(A, now = A.now) { // now: kart açıkken saat ilerlemiş olabilir
    const w = decisionCore(A), x = contextOf(A), today = lday(A.now), J = A.prefs?.journal || {}, tur = k => CAL_Q.includes(k) ? 'sert' : k === 'long' ? 'uzun' : k ? 'kolay' : null;
    const gun = k => A.runs.filter(r => r.t <= A.now && lday(r.t) === k), kosulan = k => { const C = gun(k).filter(r => !isPart(A, r)).map(r => ({ r, ...classify(r, A) })); return !C.length ? null : C.some(c => isDoneQ(c, A) || hedefKos(A, c.r)) ? 'sert' : C.some(isL) ? 'uzun' : C.every(c => ['easy', 'rec'].includes(c.k)) ? 'kolay' : 'baska'; };
    const cal = calendar(A, weekPlan(A)), d0 = cal.days[0], bitti = kosulan(today), T = cal.days[1] ? null : snapAt(A, dayStart(A.now) + DAY + 5 * 36e5), d1 = serbest(A) ? null : cal.days[1] || calendar(T, weekPlan(T)).days[0]; // pazar günü yarın yeni haftanın planındadır
    const saatOf = (t, k) => (t - (k * DAY - 3 * 36e5)) / 36e5, bitis = r => r.t + r.time * 1e3, gec = (k, zor) => gun(k).some(r => saatOf(bitis(r), k) >= BESIN.GECE && (!zor || (c => isDoneQ(c, A) || isL(c) || hedefKos(A, r))({ r, ...classify(r, A) }))); // k gününün gece yarısından saat: 00:30 → 24,5
    const simdi = gun(today - 1).some(r => now - bitis(r) < 2 * 36e5); // 04:00'ü aşan koşudan yeni dönen için gece sürer
    const left = goalContext(A)?.left, e = kgEvent(A), a = kgAns(A, 'dn'), az = gun(today).some(r => J['run' + r.id]?.reason === 'food');
    return { gece: simdi || lday(now) === today && saatOf(now, today) >= BESIN.GECE, bittiGec: simdi || gec(today), dunGec: gec(today - 1, true), beden: x.ill || x.illCarry || x.postIll ? 'hasta' : e && e.f === 'dn' && e.fast && !(a && !kgReal(a.v)) || kgWhy(A) ? 'kilo' : az ? 'az' : null, bitti, // isteyerek hızlı kilo veren de "yeterince ye" görür
      bugun: bitti ? null : left === 0 ? 'sert' : ['rest', 'done'].includes(w.kind) ? null : tur(w.kind), saat: left === 0 || !d0 || d0.si == null ? null : d0.at,
      yarin: left === 1 ? 'sert' : d1 && d1.si != null ? tur(d1.k) : null, yarinSaat: left === 1 ? 9 : d1 ? d1.at : null, dun: (y => y === 'sert' || y === 'uzun' ? y : null)(kosulan(today - 1)), bos: !bitti && w.kind === 'rest' && left !== 0, yaris: left === 0 || left === 1 }; // yarış saati bilinmiyor; uygulama her yerde 09:00 sayar
  }
  const besin = (A, now) => yeni(A) && A.runs.length ? BESIN.besin(besinGun(A, now), lday(A.now), A.bes || []) : null;
  const ekip = A => yeni(A) ? { ad: EKA.ad.hoca, is: EKA.is.hoca, ...ekipSoz(weekPlan(A)) } : null;
  // Çizimlerin hâli (app/ekip/durum.js): {hoca, uyku, gece, yuk, beden, gelisim} → 1, 2, … Kararı etkilemez.
  function ekipDurum(A) {
    try { return durumHesap(A); } catch (e) { ORTAK.hata('çizim', e); return Object.fromEntries(['hoca', ...EKA.sira].map(k => [k, 1])); }
  }
  function durumHesap(A) {
    const durum = root.EKIP ? root.EKIP.durum : require('./ekip/durum.js'), g = ekipGirdi(A), now = weekStart(A.now), rs = A.runs.filter(r => !isPart(A, r)), H = hrTrend(A), dakika = [];
    for (let w = rs.length ? weekStart(rs[0].t) : now, i = 0; w < now; w = weekStart(w + 7.5 * DAY), i++) dakika[i] = rs.filter(r => weekStart(r.t) === w).reduce((s, r) => s + r.time / 60, 0); // yalnız tamamlanan haftalar
    const nb = H ? H.rows.map(r => r.hr[H.main]).filter(x => x != null) : [];
    return durum({ uyku: g.uyku, raporlar: HOCA.karar(g, null).raporlar, dakika, tamam: tamHafta(A), kosu: rs.length, dusus: nb.length ? Math.max(...nb.map(x => nb[0] - x)) : 0 });
  }
  // Sessiz deneme: geçmiş günlerde eski ve yeni karar yan yana. D, S: analyze girdileri; H: saat verisi. Her gün sabah 08:00'deki bilgiyle, koşudan önce.
  // Üreteç: app.js günleri parça parça ister ki ekran donmasın.
  function* ekipGunler(D, S, H, gun = 60, now = Date.now()) {
    const ekg = []; let adv = [];
    for (let i = gun; i >= 1; i--) {
      const t = dayStart(now) - i * DAY + 4 * 36e5 + DAY / 48, D1 = { ...D, runs: D.runs.filter(r => r.t < t) }; if (D1.runs.length < 5) continue;
      const kur = ek => { const A = analyze(D1, { ...S, ekip: ek }, t); A.adv = adv; A.ekg = ekg; A.rec = H ? wellness({ ...H, days: H.days.filter(x => x.d <= new Date(t).toLocaleDateString('sv-SE')) }, A, t) : null; A.kg = null; return A; };
      const E0 = coach(kur(0)), A1 = kur(1), E1 = coach(A1), K = ekipSoz(weekPlan(A1)), ran = D.runs.filter(r => lday(r.t) === lday(t));
      ekg.splice(0, ekg.length, ...HOCA.isle(ekg, K.kayit));
      const oz = w => w.kind + '|' + (w.cut ? w.cap : w.km ?? ''); adv = [...adv.slice(-20), { d: dayStart(t), kind: E0.kind, type: E0.type, text: E0.text }];
      yield { t, eski: { kind: E0.kind, type: E0.type, km: E0.km ?? null, cap: E0.cap ?? null }, yeni: { kind: E1.kind, type: E1.type, km: E1.km ?? null, cap: E1.cap ?? null, adim: K.adim, karar: K.karar }, ayni: oz(E0) === oz(E1), soz: K.metin, kosu: ran.reduce((a, r) => a + r.dist, 0) / 1000 };
    }
  }
  const ekipKiyas = (...a) => [...ekipGunler(...a)];
  function weekSkel(A) {
    const { ws, k4, km } = weekKm(A), az = A.azalt || 0, n = planN(A, km) - az, Q = qualKind(A); // azalt: yük sınırına sığmadığı için çıkan koşu sayısı
    // Azaltma döneminde (yarışa 5K'da 7, yarı maratonda 14, maratonda 21 gün) kalite seansı yarışa özgü kısa tekrarlar olur; yarış haftasında uzun koşu yok
    // (Bosquet ve ark. 2007: hacim %40–60 azalır, yoğunluk ve sıklık korunur). Hacmi weekKm (goal.scale) düşürür.
    const G = goalContext(A), taper = G && G.phase === 'Azaltma';
    const kinds = [null, ['long'], ['thr', 'long'], ['easy', 'thr', 'long'], ['easy', 'thr', 'long', 'rec'], ['easy', 'thr', 'long', 'spd', 'rec']][n].map(k => k === 'thr' && n < 5 ? Q.k : k)
      .map(k => !taper ? k : CAL_Q.includes(k) ? Q.k : k === 'long' && G.left <= 6 ? 'easy' : k);
    const isQk = k => CAL_Q.includes(k), r1 = x => Math.round(x * 10) / 10, med = a => a.length ? median(a) : 0;
    const paces = A.recent.filter(r => r.time > 0 && r.dist > 0).map(r => r.time / 60 * 1000 / r.dist), minutes = paces.length ? median(paces) : null;
    const dists = A.recent.filter(r => !isPart(A, r)).map(r => session(A, r).dist / 1000);
    const qi = kinds.findIndex(isQk), li = kinds.indexOf('long'), need = (k, reps) => minutes ? Math.ceil(qualCost(A, k, minutes).cost(reps) * 10) / 10 : 0;
    // Tek seans sıçraması (Frandsen ve ark. 2025, BJSM, 5200 koşucu): son 30 günün en uzun koşusunu %10'dan fazla aşan tek koşu aşırı kullanım
    // sakatlığını artırdı; haftadan haftaya hacim oranı riskle ilişkili çıkmadı. Uzun koşu bu yüzden son 30 günün en uzununa (L30) bağlanır ve hiçbir seans L30'un %110'unu geçmez.
    const L30 = A.runs.filter(r => r.t >= ws - 30 * DAY && r.t < ws && !isPart(A, r)).reduce((m, r) => Math.max(m, session(A, r).dist / 1000), 0);
    // Haftanın toplamı, kendi yük kapımıza (load14) takılmayacak kadar: planı birebir uygulayan koşucuya iki hafta sonra "çok koştun" demeyelim.
    // koşular planlanandan biraz uzun çıkar: %3, en çok 1 km pay
    const past = { ...A, runs: A.runs.filter(r => r.t < ws) }, L14 = [6, 7].map(d => load14(past, ws + d * DAY - 1)), lim14 = Math.min(...L14.map(x => x.max)), gecen = A.runs.reduce((a, r) => a + (r.t < ws && r.t >= ws - 7 * DAY ? r.dist : 0), 0) / 1000;
    const oda = Math.max(0, lim14 - gecen - (lim14 < Infinity ? Math.min(1, lim14 * 0.03) : 0));
    // Kolay koşunun en kısası (kisaKm): buna tamamlanırken hafta, "çok koştun" uyarısının sınırına (load14 uyari) kadar uzayabilir; tek seans L30'un altında kalır
    const LM = limits(A), deger = kisaNeden(A, LM) || taper || L30 < 3 ? 3 : Math.max(3, kisaKm(A, L30) * donusPay(LM.ret)), odaK = Math.max(0, Math.min(...L14.map(x => x.uyari)) - gecen - 0.3);
    let kms;
    if (n === 1 || L30 < 3) {
      // geçmiş yok ya da tek koşu: hedef koşulara bölünür, uzun olan payın %40–55'i; kalite sığmıyorsa payını uzundan alır (en az 3 km kalır)
      const lg = n === 1 ? km : Math.min(km, r1(Math.min(km * (n === 2 ? 0.55 : 0.4), Math.max(A.longest * 1.1, km / n)))), base = (km - lg) / Math.max(1, n - 1);
      let j = 0; kms = kinds.map((k, i) => i === (li < 0 ? n - 1 : li) ? lg : (Math.round(++j * base * 10) - Math.round((j - 1) * base * 10)) / 10);
      if (qi >= 0 && li >= 0 && minutes) { const miss = r1(need(kinds[qi], 2) - kms[qi]); if (miss > 0 && kms[li] - miss >= 3) { kms[qi] = r1(kms[qi] + miss); kms[li] = r1(kms[li] - miss); } }
      if (n === 1 && L30 >= 3) kms[0] = Math.min(Math.floor(L30 * 11) / 10, Math.max(3, kms[0])); // tek koşu 3 km'nin altına inmez
    } else {
      // Önce her koşunun anlamlı en kısa hâli: uzun koşu alışık olduğun uzunlukta (L30) kalır, kolay en az 3 km, kalite ısınma + 2 tekrar + soğuma.
      // Kalan hedef sırayla dağılır: kalite 3 tekrara, kolay koşu olağan koşunun yarısına (3–5 km), sonra uzun koşu +%5 (en fazla 1 km), en son en kısa olanlar.
      const cap = Math.floor(L30 * 11) / 10, room = oda;
      kms = kinds.map(k => Math.min(cap, k === 'long' ? r1(taper ? Math.max(3, L30 * 0.6) : L30) : 3)); const sum = () => kms.reduce((a, b) => a + b, 0);
      const capOf = i => i !== li && li >= 0 && !taper ? Math.min(cap, kms[li]) : cap; // hiçbir koşu uzun koşudan uzun olmaz
      const lift = (i, to, top) => { if (i >= 0) kms[i] = r1(Math.max(kms[i], Math.min(to, capOf(i), kms[i] + Math.max(0, top - sum())))); };
      // kalite sığmıyorsa uzun koşudan en çok %10 alınır; yine sığmıyorsa daha kısa olan VO2max interval denenir
      let q2 = 0; if (qi >= 0) for (const k of [kinds[qi], 'int']) { if (k === 'int' && (!A.V.v || taper)) continue; const c = need(k, 2), miss = taper ? 0 : Math.max(0, sum() - kms[qi] + c - room);
        if (c && c <= cap && miss <= L30 * 0.1) { kinds[qi] = k; q2 = c; kms[qi] = Math.max(kms[qi], c); if (li >= 0) kms[li] = r1(kms[li] - miss); break; } }
      if (deger > 3) kinds.forEach((k, i) => k === 'easy' && lift(i, deger, odaK)); // önce kolay koşu evden çıkmaya değer uzunluğa gelir, kalan km sonra kaliteye gider
      const top = Math.max(sum(), Math.min(room, km)), easyTo = Math.min(5, Math.max(3, med(dists) / 2));
      if (!taper) {
        if (n > 2) { if (q2) lift(qi, need(kinds[qi], 3), top); kinds.forEach((k, i) => k === 'easy' && lift(i, easyTo, top)); }
        if (li >= 0 && (n === 2 || L30 <= 0.5 * km)) lift(li, Math.min(L30 * 1.05, L30 + 1), n === 2 ? room : top);
      }
      for (let g = 0; g < 999 && sum() < top - 0.05; g++) { let m = -1; kms.forEach((v, i) => { if (i !== li && v < capOf(i) - 0.05 && (m < 0 || v < kms[m])) m = i; }); if (m < 0) break; kms[m] = r1(kms[m] + Math.min(0.1, top - sum())); }
    }
    // Uzun koşu süreyle de sınırlı (Kerem, 30 Ara): en çok 3 saat; hedef yarışı maraton olana sınır yok. Kısalan km başka koşuya eklenmez.
    // Yarı maraton ya da daha uzun hedefi olmayanda uzatma 2 saatte durur (zaten daha uzun koşan kendi uzunluğunda kalır): haftada 2 koşan 30 haftada 10,5 km'den 29 km'ye çıkıyordu
    const hedefKm = Date.parse(A.prefs.goalT + 'T09:00:00+03:00') > A.now - DAY ? +A.prefs.goalD / 1000 : 0, uzunDk = hedefKm >= 21 ? EKA.uzunDk : RM.clamp(L30 * minutes, EKA.uzunHedefsizDk, EKA.uzunDk);
    const uzunKm = yeni(A) && minutes && !(hedefKm >= 42) ? Math.floor(uzunDk / minutes * 10) / 10 : Infinity, uzunSinir = kms.some(v => v > uzunKm) && (uzunDk < EKA.uzunDk ? 'hedefsiz' : 'uzunsinir'); if (uzunSinir) kms = kms.map(v => Math.min(v, uzunKm));
    // Hafifletme haftası, kendiliğinden (Aşama 5; sabit 3 + 1 takviminin deneysel dayanağı zayıf, Kiely 2012): son 4 haftanın hepsinde planın koşu
    // sayısını tamamladıysan ve hiçbiri doğal hafif hafta değilse (km'si 4 haftanın ortancasının %85'inden az) bu hafta koşu sayısı aynı, her oturum
    // %25 kısa. Hafifletilen hafta kendisi hafif sayıldığından sonraki dört hafta yeniden birikir. Atlanan ya da kısa geçen hafta zaten dinlenme yerine geçer.
    // Planı izlemeyen koşucunun km'si hafifletmeden düşmez; bu yüzden önceki üç haftadan birinde hafifletme önerildiyse bu hafta önerilmez (12 hafta geriye kadar sırayla).
    const wRuns = i => A.runs.filter(r => r.t >= ws - i * 7 * DAY && r.t < ws - (i - 1) * 7 * DAY && !isPart(A, r)), wKm = i => wRuns(i).reduce((a, r) => a + session(A, r).dist, 0) / 1000;
    const full = j => { const kmM = median([1, 2, 3, 4].map(i => wKm(i + j))); return [1, 2, 3, 4].every(i => wRuns(i + j).length >= n && wKm(i + j) >= 0.85 * kmM); };
    // 12 haftadan uzun süredir hep tam koşanda zincirin başı takvimden (mutlak hafta no % 4); böylece her gün aynı haftayı seçer
    const dl = [13, 14, 15].reduce((a, j) => (a[j] = Math.round((ws - j * 7 * DAY) / (7 * DAY)) % 4 === 0, a), []); for (let j = 12; j >= 0; j--) dl[j] = n >= 2 && full(j) && !dl[j + 1] && !dl[j + 2] && !dl[j + 3];
    const deload = dl[0];
    if (deload) kms = kms.map((v, i) => Math.max(isQk(kinds[i]) ? Math.min(v, need(kinds[i], 2)) : Math.min(v, 3), r1(v * 0.75))); // kalite seansı ısınma + 2 tekrar + soğumanın, kolay koşu 3 km'nin altına inmez
    // Kısıt varken (limits) uzun ve sert seans yerine olağan uzunlukta kolay koşu gelir; 10 km'lik uzun koşuya "kolay" demek kısıt değildir
    const limited = !LM.hard && km >= 6;
    // Kalite payı uzun koşudan alınınca kalan, kalite seansından ya da son koşuların ortancasından kısaysa ona uzun demeyiz (ChatGPT incelemesi, 19 Ara)
    const shortLong = li >= 0 && !deload && (qi >= 0 && kms[li] < kms[qi] || dists.length >= 3 && kms[li] < median(dists));
    const z = RM.hrZones(A.lthr), EZ = easyZone(A), tp = A.mlss ? fmtPace(1000 / A.mlss) + '/km, ' : '', p5 = A.pred(5000) ? ' (' + fmtPace(A.pred(5000) / 5) + '/km)' : '', pz = A.V.v ? RM.paceZones(A.V.v) : null;
    const T = {
      easy: k => num1(k) + ' km kolay, nabız ' + easyLo(A) + '–' + easyHi(A) + (EZ && !(yeni(A) && EIR.etki(A).kolayNabiz) ? ' (yaklaşık ' + fmtPace(1000 / EZ.vHi) + '–' + fmtPace(1000 / EZ.vLo) + '/km)' : '') + '.',
      thr: k => { const n = RM.clamp(Math.round((k - 3.5) / 1.6), 1, 3); return num1(k) + ' km: 15 dk ısınma, ' + (n > 1 ? n + ' × ' : '') + '8 dk eşik temposu (' + tp + 'nabız ' + z[3].lo + '–' + z[4].lo + ')' + (n > 1 ? ', aralarda 2 dk yavaş koşu' : '') + ', kalanı kolay.'; },
      int: k => num1(k) + ' km: 15 dk ısınma, ' + RM.clamp(Math.round(k - 4), 3, 6) + ' × 3 dk' + (pz ? ' (' + fmtPace(1000 / pz[3].slow) + '/km)' : ' VO2max temposunda') + ', aralarda 2 dk yavaş koşu, kalanı kolay.',
      long: k => (yeni(A) && minutes && EIR.etki(A).sure ? Math.round(k * minutes / 5) * 5 + ' dakika' : num1(k) + ' km') + ' uzun koşu, nabız ' + easyHi(A) + ' altında.',
      spd: k => num1(k) + ' km: 15 dk ısınma, ' + RM.clamp(Math.round(k - 4), 2, 5) + ' × 1 km 5K temposunda' + p5 + ', aralarda 2 dk yavaş koşu.',
      rec: k => num1(k) + ' km toparlanma, nabız ' + z[0].hi + ' altında.' };
    const NM = { easy: 'Kolay', thr: 'Eşik', int: 'VO2max interval', long: 'Uzun', spd: '5K temposu', rec: 'Toparlanma' };
    const ks = kinds.map(k => k === 'long' && shortLong ? 'easy' : k);
    const ses = ks.map((k, i) => ({ k, name: NM[k], km: kms[i], text: T[k](kms[i]), done: null, opt: false }));
    // bu hafta koşulanlar oturumları sırayla kapatır: uzun → uzun, kalite → kalite, diğeri → ilk boş kolay/toparlanma (yoksa ilk boş)
    const ekD = yeni(A) ? EIR.ekGun(A) : [], wAll = A.runs.filter(r => dayStart(r.t) >= ws && r.t <= A.now && !ekD.includes(lday(r.t))), wr = wAll.filter(r => !isPart(A, r)).map(r => ({ r, ...classify(r, A) })), Qs = ['thr', 'int', 'spd'];
    for (const c of wr) {
      // sert ve uzun koşu ikisi de boştaysa koşu, planlanan km'si kendine daha yakın olan oturumu kapatır (12 km'lik interval seansı mesafesinden "uzun" sayılıp uzun koşuyu yemesin)
      const free = ses.filter(s => !s.done), fL = free.find(s => s.k === 'long'), fQ = free.find(s => Qs.includes(s.k)), d = session(A, c.r).dist / 1000;
      // yazıldığı kadar koşulan kısa uzun koşu "kolay" sınıfına düşse de uzun oturumu kapatır; kapatmazsa aynı hafta yeniden isteniyordu
      const kisaL = c => fL && !isDoneQ(c, A) && d >= 0.9 * fL.km && !free.some(s => ['easy', 'rec'].includes(s.k) && Math.abs(d - s.km) < Math.abs(d - fL.km));
      const want = isDoneQ(c, A) && fQ && (!isL(c) || !fL || Math.abs(d - fQ.km) < Math.abs(d - fL.km)) ? fQ : isL(c) || kisaL(c) ? fL : isDoneQ(c, A) ? fQ : free.find(s => s.k === 'easy' || s.k === 'rec');
      // kısa bir kolay/toparlanma koşusu uzun koşunun yerine geçmez (uzun oturumun %80'ine varmadıysa plan dışı koşu sayılır)
      const s1 = want || free.find(s => s.k !== 'long') || free.find(s => s.k !== 'long' || session(A, c.r).dist / 1000 >= 0.8 * s.km); if (s1) s1.done = c.r;
    }
    // kısıt varken kalan oturumlarda kalite/uzun yok; koşulmuş oturumların türü geriye dönük değişmez (Gemini günlük okuması, 20 Ara)
    if (!(LM.hard && km >= 6)) for (const s of ses) if (!s.done && s.k !== 'rec') {
      if (limited && HARD.includes(s.k)) Object.assign(s, { was: s.k, km: Math.min(s.km, Math.max(3, r1(Math.min(med(dists) || s.km, L30 * 0.7 || s.km)))) });
      Object.assign(s, { k: 'easy', name: NM.easy, text: T.easy(s.km) });
    }
    // yarı maraton ve maratondan sonraki sakin günlerde kolay koşu da bir saati geçmez: 18 km'lik "kolay" koşu uzun koşu demektir
    if (LM.bekle?.yaris?.uzun && minutes) for (const s of ses) if (!s.done && s.km > EKA.bekle.kolayDk / minutes) { s.km = Math.max(3, r1(EKA.bekle.kolayDk / minutes)); s.text = T[s.k](s.km); }
    // on gündür yüksek nabız: yalnız sert koşu kalkar, uzun koşu durur
    if (LM.bekle?.nabiz) for (const s of ses) if (!s.done && isQk(s.k)) Object.assign(s, { was: s.k, k: 'easy', name: NM.easy, text: T.easy(s.km) });
    // Sonradan kolaya dönen ya da kısa kalan koşu da tamamlanır. Yük sınırına sığmayan kısım kalite seansındaki gibi uzun koşudan (en çok %10) alınır;
    // yine beşte dördüne varmıyorsa hafta bir koşu eksik kurulur, 3 km için evden çıkılmaz
    const dk0 = Math.max(3, deger * (deload ? 0.75 : 1)), tam = s => s.k === 'easy' ? dk0 : s.k === 'rec' && minutes ? Math.min(dk0, Math.max(3, EKA.recDk / minutes)) : 3;
    if (dk0 > 3) for (const s of ses) if (!s.done && isQk(s.k) && s.km < need(s.k, 2)) Object.assign(s, { k: 'easy', name: NM.easy }); // tekrarları sığmayan kalite zaten kolaya dönecek (fitSession)
    if (dk0 > 3 && ses.some(s => ['easy', 'rec'].includes(s.k))) {
      const L = ses.find(s => s.k === 'long' && !s.done), Lmin = L ? Math.min(L.km, r1(0.9 * L30)) : 0, yer = s => odaK - ses.reduce((a, q) => a + (q === s ? 0 : q.done ? session(A, q.done).dist / 1000 : q === L ? Lmin : q.km), 0), yaz = (s, y) => { s.km = r1(y); s.text = T[s.k](s.km); };
      for (const s of ses.filter(s => !s.done && tam(s) > 3 && s.km <= tam(s))) { const y = Math.min(tam(s), yer(s)); if (y < 0.8 * tam(s) && n > 2) return weekSkel({ ...A, azalt: az + 1 }); yaz(s, Math.max(3, y)); }
      if (L) yaz(L, Math.max(Lmin, Math.min(L.km, yer(L)))); }
    const cik = yeni(A) ? EIR.hafta(A, ses, { kolay: T.easy, uzun: T.long, dakika: minutes }) : 0; // sağlık durdurması ve Kheiron'un kaldırdığı koşu haftadan çıkar, km'si dağıtılmaz
    const kmT = r1(ses.reduce((a, s) => a + s.km, 0));
    // kalan km kalan oturumlara planlanan paylarıyla dağılır; hedef dolduysa kalanlar isteğe bağlı
    const pk = new Map(ses.map(s => [s, s.km])); // dağıtımdan önceki planlanan km (hafifletme haftasında uzunun kısalıp kısalmadığına bakmak için)
    const doneKm = wAll.reduce((a, r) => a + r.dist, 0) / 1000, R = ses.filter(s => !s.done), rem = Math.max(0, kmT - doneKm), w = R.reduce((a, s) => a + s.km, 0);
    // Kalan uzun koşu, sert koşu planlanandan uzun geçti diye alışık olduğun uzunun (L30) altına inmez: tek seans kapısı L30, haftalık hedef
    // bir yönlendirme (Frandsen 2025). Önce 7,5 km'lik sert koşudan sonra 10,7 km'lik olağan uzun 9 km'ye iniyor ve "Kolay" adını alıyordu.
    const floorL = s => s.k === 'long' && L30 >= 3 ? Math.min(pk.get(s) || 0, Math.round(L30 * 10) / 10) : 0;
    let weight = 0, used = 0;
    for (const s of R) {
      weight += s.km;
      const target = s === R.at(-1) ? rem : Math.round(rem * weight * 10 / (w || 1))/10, k = Math.round((target - used) * 10) / 10;
      used = target;
      if (doneKm > 0 && rem < Math.max(3, dk0 / 2) * R.length && floorL(s) < 3 && rem - R.reduce((a, q) => a + floorL(q), 0) < 1.5) { s.opt = true; s.km = Math.max(0,k); s.text = yeni(A) ? N(A, 'hoca', 'hafta.istege', {}, 0) : 'İsteğe bağlı. Kalan mesafe kısa, dinlenebilirsin.'; }
      else {
        s.km = Math.max(Math.min(k, s.km), floorL(s), Math.min(tam(s), s.km)); s.text = T[s.k](s.km); // eksik kalan km sonraki koşuya eklenmez; evden çıkmaya değmeyecek kadar kısa koşu önerilmez
      }
    }
    // haftanın koşu sayısı dolduysa (plan dışı kısa bir koşu da sayılır) kalan oturumlar isteğe bağlı: haftada 2 koşana 3. koşu önerilmez
    if (wr.length >= n - cik) for (const s of R) if (!s.opt) Object.assign(s, { opt: true, text: yeni(A) ? N(A, 'hoca', 'hafta.istege', {}, 1) : 'İsteğe bağlı. Bu haftanın koşu sayısı tamam.' });
    for (const s of R) if (s.opt && s.k !== 'rec' && s.k !== 'easy') Object.assign(s, { k: 'easy', name: NM.easy }); // isteğe bağlı kısa artığa "uzun" ya da "eşik" denmez
    // kalan uzun koşu kısaldıysa ilk dağıtımdaki ölçütle yeniden adlandır (ChatGPT incelemesi 2, 19 Ara)
    for (const s of R) if (s.k === 'long' && !s.opt && (!deload || s.km < 0.8 * (pk.get(s) || 0)) && (ses.some(q => Qs.includes(q.k) && q.km > s.km) || dists.length >= 3 && s.km < median(dists))) Object.assign(s, { k: 'easy', name: NM.easy, text: T.easy(s.km) });
    for(const s of R) if(!s.opt)fitSession(A,s,minutes);
    if (yeni(A)) EIR.ekKosu(A, ses, k => k === 'long' || k === 'easy' || k === 'rec' ? { name: NM[k], text: T[k] } : { name: NM[k], text: T[k], sonra: s => fitSession(A, s, minutes) }); // geçen haftadan pazartesi ya da salıya alınan koşu: haftanın sayısına ve km'sine girmez
    if (yeni(A)) EIR.yolaYaz(A, ses, T.easy);
    if (taper) for (const s of R) if (s.dose && s.dose.count > 3) fitSession(A, s, minutes, 3); // yarış öncesi en çok 3 tekrar
    return { ...(cik && { cik }), ...(az && { az }), targetKm: kmT, usual: A.recent.length ? median(A.recent.map(r => session(A, r).time / 60)) : null, minutes:minutes, n: n - cik, km: Math.round(kmT)||kmT, k4, ws, doneKm, lim: LM, q: Q, ses, L30, odaK, deload, taper, ...(uzunKm < Infinity && { uzunKm, uzunSinir: !deload && ses.some(s => s.k === 'long' && !s.done) && uzunSinir }) };
  }
  // Planın gösterilen hâli: bugün kısaltıldıysa (decision cut) bugünkü satırın türü, adı ve metni günlük karardan gelir.
  // Plan kartı ve PDF raporu aynı satırı gösterir; haftalık taslak (WP.ses) değişmez.
  const planView = (WP, w) => WP.ses.map((s, i) => !s.done && w && w.cut && i === w.ses ? { ...s, k: w.kind, name: { easy: 'Kolay', rec: 'Toparlanma' }[w.kind] || w.type, text: 'Bugün kısa tutuyoruz: ' + w.text[0].toLocaleLowerCase('tr') + w.text.slice(1), was: s.k } : s);
  // Son 8 günde son sert günün anahtarı (lday): yükü kişisel eşiği (cut) geçen ya da kalite türünde koşu olan gün.
  // Yalnız yüke bakınca kısa ve çok sert bir koşu (ör. 25 dk yarış eforu) uzun kolay koşudan az yük topladığı için görünmüyordu.
  function lastHard(A, cut, now = A.now) { const kN = lday(now); for (let k = kN; k > kN - 8; k--) if ((A.byDay.get(k) || 0) >= cut || A.runs.some(r => lday(r.t) === k && !isPart(A, r) && isQ(classify(r, A)))) return k; return null; }

  // Kişisel nabız–hız modelinden: bu nabızda koşabileceğin hız (m/s). Kolay tempo, nabız hedefiyle çelişmesin diye Daniels yerine bu kullanılır.
  // Sıcaklık verisi yeterliyse nabız ~ hız + sıcaklık modeli ortanca sıcaklıkta (Tref) okunur, yoksa yalnız hız.
  const vAtHr = (A, hr) => { const m = A.regT && A.Tref != null && A.regT.b > 5 ? { a: A.regT.a + A.regT.c * A.Tref, b: A.regT.b, r2: A.regT.r2 } : A.reg;
    // Örnek hız aralığının dışında da okunur: az kolay koşan biri için kolay tempo ancak böyle kişisel kalır (Kerem, 18 Ara)
    return m && m.b > 5 && m.r2 > 0.3 ? Math.max(1.2, (hr - m.a) / m.b) : null; };
  // Kolay tempo, tek tanım: Z2 (Friel, %85–90 LTHR) nabız aralığının kişisel modeldeki karşılığı. v = orta nabız, vLo/vHi = yavaş/hızlı uç.
  // Model yoksa Daniels kolay (E) aralığı. Haftalık plan, antrenör, Hava sayfası, Verimlilik ve Model beklentisi hep bunu okur.
  // Kolay koşu aralığı = Z2 (Friel, %85–90 LTHR): öneri, takip, yoğunluk dağılımı ve bölge çizelgesi aynı sınırı söyler (Kerem, 23 Ara).
  // 20–23 Ara arasında ayrıca azami nabzın %80'iyle sınırlıydı; o oran, ikinci eşiği azaminin %90'ında olan koşucuya göre. 1411 koşucuda ikinci eşik
  // azaminin %93,5'i, birincisi %85,1'i (Sports 2026, 14:29): birinci/ikinci ≈ 0,91, Z2 üstüyle aynı yer. Eşiğe göre sınır iki koşucuya da uyar.
  const easyHi = A => RM.hrZones(A.lthr)[1].hi, easyLo = A => RM.hrZones(A.lthr)[1].lo;
  // Kolay ya da uzun önerilen günde nabız sınırı aşıldı mı (tek ölçüt: not, takip, koşu incelemesi). 3 atım pay: ortalama nabzın günlük oynaması.
  // Önerinin kaydettiği sınır (a.e2) bugünkünden düşükse bugünkü geçerli: sınır sonradan yükseldiyse o koşu geriye dönük hızlı sayılmaz.
  const easyCap = (A, a) => Math.max(a && a.e2 || 0, easyHi(A)), easyOver = (A, a, hr) => hr > easyCap(A, a) + 3;
  // Son 5 kolay/uzun öneri gününün 3'ü ya da fazlası sınırın üstünde mi: tek koşuluk uyarı yetmiyor demektir, somut başlangıç temposu verilir
  function easyPattern(A, adv) {
    const D = A.runs.filter(r => r.t > A.now - 60 * DAY && r.t <= A.now && !isPart(A, r)).map(r => ({ a: advOn(adv, r.t), hr: (A.perf[r.id] || {}).hr })).filter(x => x.hr && x.a && ['easy', 'rec', 'long'].includes(x.a.kind)).slice(-5), n = D.filter(x => easyOver(A, x.a, x.hr)).length, EZ = easyZone(A);
    if (n >= 3 && yeni(A)) return { n, of: D.length, obs: ' ' + N(A, 'hoca', 'uyum.desen', { k: D.length, m: n }, 0), act: N(A, 'hoca', 'uyum.desen', { tempo: EZ && fmtPace(1000 / EZ.vLo), lo: easyLo(A) }, EZ ? 1 : 2) };
    return n < 3 ? null : { n, of: D.length, obs: ' Son ' + D.length + ' kolay günün ' + n + ' tanesinde böyle oldu.', act: (EZ ? 'Bir dahaki kolay koşuya ' + fmtPace(1000 / EZ.vLo) + '/km ile başla, sana fazla yavaş gelse de; ' : 'Bir dahaki kolay koşuya bilerek çok yavaş başla; ') + '10 dakika sonra nabız hâlâ ' + easyLo(A) + ' altındaysa biraz hızlanabilirsin.' };
  }
  function easyZone(A) {
    const z = { lo: easyLo(A), hi: easyHi(A) }, mid = (z.lo + z.hi) / 2, v = vAtHr(A, mid);
    if (v && vAtHr(A,z.lo) && vAtHr(A,z.hi)) return { lo: z.lo, hi: z.hi, mid, v, vLo: vAtHr(A, z.lo), vHi: vAtHr(A, z.hi), src: 'model' };
    const pz = A.V && A.V.v ? RM.paceZones(A.V.v)[0] : null;
    return pz ? { lo: z.lo, hi: z.hi, mid, v: (pz.slow + pz.fast) / 2, vLo: pz.slow, vHi: pz.fast, src: 'vdot' } : null;
  }
  // ---- Günlük sağlık verisi (Huawei Health → Intervals.icu). Yalnız gece/sabah ölçümleri: dinlenik nabız, uyku süresi ve puanı,
  // uyku nabzı, HRV (Huawei göndermiyor, gelirse kullanılır). Koşular ve koşu nabzı Strava'dan gelir; buradan alınmaz.
  // H.days: [{d:'YYYY-MM-DD' (uyanılan gün), rhr, hrv, sl (saat), ss (uyku puanı), shr (uyku ortalama nabzı)}]
  // Dinlenik nabız: normal = son 60 günün ortalaması (son 7 gün hariç, Plews 2012'deki HRV yöntemi gibi). Tek gün: ≥ max(5, 1,5 SD)
  // atım yüksekse uyarı (günlük oynama 3–5 atım, Buchheit 2014). Eğilim: 7 günlük ortalama ≥ max(2, 0,75 SD) yüksekse; 7 günlük
  // ortalamanın standart hatası ~SD/√7 = 0,38 SD olduğundan bu ~2 standart hata demek.
  // HRV: ln(RMSSD), bugünkü değer normalin 1 SD altındaysa düşük (Kiviniemi 2007: HRV'ye göre antrenman yapan grup daha çok gelişti).
  // Uyku: yetişkin için en az 7 saat (Watson 2015, AASM/SRS uzlaşısı). Son gece < 6 sa ya da son 7 gece ortalaması < 6 sa uyarı:
  // iki hafta 6 saat uyku, iki gece hiç uyumamaya eşdeğer bilişsel düşüş yaptı (Van Dongen 2003).
  // Kişisel analizler (A verilirse): koşudan sonraki sabahlarda dinlenik nabız sapması (sert/hafif koşu, %95 güven aralığı) ve
  // uyku/dinlenik nabzının o günkü koşunun nabzına etkisi (kişisel nabız–hız modelinden sapma, form eğilimi çıkarılmış).
  const tq = df => df > 10 ? 1.96 + 2.6 / df : [99, 12.71, 4.3, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23][df] || 99; // t, %95 çift yönlü
  const msd = a => { const n = a.length, m = n ? mean(a) : null, s = n > 1 ? Math.sqrt(a.reduce((x, v) => x + (v - m) ** 2, 0) / (n - 1)) : 0; return { n, m, s, ci: n > 1 ? tq(n - 1) * s / Math.sqrt(n) : null }; };
  // Pearson r; %95 güven aralığı Fisher z ile; b = eğim (y birimi / x birimi). ac: gün gün sıralı seride ardışık günler birbirine benzer,
  // bağımsız gün sayısı n·(1 − ρxρy)/(1 + ρxρy) kabul edilir (Bartlett 1935)
  function corr(x, y, ac) {
    const n = x.length; if (n < 8) return null; const mx = mean(x), my = mean(y); let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; }
    if (!sxx || !syy) return null; const r = sxy / Math.sqrt(sxx * syy), z = Math.atanh(Math.max(-0.999, Math.min(0.999, r))), lag = (a, m, s) => { let q = 0; for (let i = 1; i < n; i++) q += (a[i] - m) * (a[i - 1] - m); return q / s; }, rr = ac ? Math.max(0, lag(x, mx, sxx) * lag(y, my, syy)) : 0, e = 1.96 / Math.sqrt(Math.max(5, n * (1 - rr) / (1 + rr)) - 3), lo = Math.tanh(z - e), hi = Math.tanh(z + e);
    return { n, r, lo, hi, b: sxy / sxx, sig: lo > 0 || hi < 0 };
  }
  const SLEEP_NEED = 7;
  const hm = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + ' sa' + (m % 60 ? ' ' + m % 60 + ' dk' : ''); }; // 5,37 → "5 sa 22 dk"
  // ---- HRV (gece ortalaması). Hesaplar ln(HRV) ile: dağılım sağa çarpık, logaritma bunu düzeltir (Plews 2012; AIS HRV rehberi 2023).
  // Normal: önceki 8–60 günün ortalaması ve SD'si, en az 14 gece (son 7 gece hariç: haftalık ortalama kendi kendisiyle karşılaştırılmasın).
  // Haftalık: son 7 gecenin ortalaması, en az 3 gece (Plews 2014: haftada 3 ölçüm 7 günlük ortalamayla aynı sonucu verdi).
  // Bant: normal ± 0,5 SD, en küçük anlamlı değişim (Plews 2012; Vesterinen 2016; Javaloyes 2019). Haftalık ortalama bandın altındaysa sert
  // antrenman yapılmaz (HRV'ye göre antrenman: Javaloyes 2019, Nuuttila 2022). Tek gece: normalin 1 SD altı (Kiviniemi 2007).
  // Dalgalanma: son 7 gecenin değişim katsayısı (CV, ln değerlerde); normali önceki günlerin 7 gecelik CV'lerinin ortalaması + 1 SD.
  // Ortalama düşerken dalgalanmanın artması olumsuz uyum işareti (Plews 2012; Flatt ve Esco 2016).
  const HRV_MIN = 14, HRV_SWC = 0.5;
  const hrvWin = (V, k) => { const a = V.filter(x => x.k > k - 7 && x.k <= k).map(x => x.v); return a.length >= 3 ? { m: mean(a), n: a.length, cv: msd(a).s / mean(a) * 100 } : null; };
  function hrvState(V, VM, kNow) {
    const cur = V[V.length - 1], bs = V.filter(x => x.k < kNow - 6 && x.k >= kNow - 60).map(x => x.v), b = bs.length >= HRV_MIN ? msd(bs) : null, w = hrvWin(V, kNow), today = VM.has(kNow);
    const o = { now: cur.ms, t: cur.t, d: cur.d, today, fresh: cur.k >= kNow - 1, n: V.length, nB: bs.length, need: HRV_MIN };
    if (w) Object.assign(o, { r7: Math.exp(w.m), n7: w.n, cv7: w.cv });
    if (b) {
      const s = Math.max(b.s, 0.02); // en az %2: tam sayı girilen değerlerde SD sıfıra çok yakın çıkabilir
      Object.assign(o, { base: Math.exp(b.m), sd: s, lo: Math.exp(b.m - HRV_SWC * s), hi: Math.exp(b.m + HRV_SWC * s), low1: Math.exp(b.m - s) });
      if (today) o.z = (VM.get(kNow) - b.m) / s;
      // ani düşüş: son iki gece art arda normalin 1 SD altında ya da bu sabah 2 SD altında. Tek gece önemsiz olabilir; iki gece ya da çok derin
      // düşüş toparlanamama (yük, uyku, stres) ya da başlayan hastalık işaretidir; hastalıkta HRV düşer, dinlenik nabız yükselir (Hirten 2021; Mishra 2020)
      const zk = k => VM.has(k) ? (VM.get(k) - b.m) / s : null, z1 = zk(kNow), z0 = zk(kNow - 1);
      const wPrev = hrvWin(V, kNow - 2), wasLow = wPrev && wPrev.m < b.m - HRV_SWC * s; // önceki hafta zaten düşükse "ani" değil, haftalık düşüklük konuşulur
      o.drop = !wasLow && z1 != null && (z1 <= -2 || (z1 <= -1 && z0 != null && z0 <= -1)) ? (z1 <= -2 ? 'deep' : 'two') : null;
      if (w) { o.z7 = (w.m - b.m) / s; o.st7 = w.m < b.m - HRV_SWC * s ? -1 : w.m > b.m + HRV_SWC * s ? 1 : 0; o.pct7 = (Math.exp(w.m - b.m) - 1) * 100; }
      const cvs = []; for (let k = kNow - 60; k < kNow - 6; k++) { const q = hrvWin(V, k); if (q) cvs.push(q.cv); }
      // Son 7 gecenin kaçı bandın üstünde/altında. Dalgalanma yalnız bandın altına inen geceler varken uyarıdır: ortalama yükselirken ya da
      // geceler yukarı sıçrarken CV'nin artması olumsuz değil (Plews 2012; Flatt ve Esco 2016: olumlu uyumda ortalama artar).
      const L7 = V.filter(x => x.k > kNow - 7), lHi = b.m + HRV_SWC * s, lLo = b.m - HRV_SWC * s; o.nHi = L7.filter(x => x.v > lHi).length; o.nLo = L7.filter(x => x.v < lLo).length;
      const L3 = L7.slice(-3); o.rise = o.st7 !== -1 && L3.length >= 2 && L3[L3.length - 1].v > lHi && L3.filter(x => x.v > lHi).length >= 2 ? L3.map(x => x.ms) : null; // son gecelerde yükselişte
      if (cvs.length >= HRV_MIN && o.cv7 != null) { const c = msd(cvs); o.cvN = c.m; o.cvHi = c.m + c.s; o.cvUp = o.cv7 > o.cvHi && o.nLo > 0 && !o.rise; }
    }
    const w14 = hrvWin(V, kNow - 14); if (w && w14) o.d14 = (Math.exp(w.m - w14.m) - 1) * 100; // 7 günlük ortalamanın iki hafta önceki hâline göre (%)
    o.series = V.filter(x => x.k > kNow - 90).map(x => { const q = hrvWin(V, x.k); return { t: x.t, k: x.k, v: x.ms, r7: q ? Math.exp(q.m) : null }; });
    // tablolar: haftalık (Pzt–Paz) son 12 hafta, aylık son 12 ay. Ortalama = ln ortalamasının üssü (geometrik ortalama)
    const wk = k => k - ((k + 3) % 7 + 7) % 7, agg = a => { const l = a.map(x => x.v); return { n: a.length, avg: Math.exp(mean(l)), min: Math.min(...a.map(x => x.ms)), max: Math.max(...a.map(x => x.ms)), cv: a.length >= 3 ? msd(l).s / mean(l) * 100 : null }; };
    const W0 = wk(kNow); o.weeks = [];
    for (let i = 0; i < 12; i++) { const k0 = W0 - 7 * i, a = V.filter(x => x.k >= k0 && x.k < k0 + 7); if (a.length) o.weeks.push({ k0, t0: ldayT(k0), ...agg(a) }); }
    const mon = new Map(); for (const x of V) { const m = x.d.slice(0, 7); if (!mon.has(m)) mon.set(m, []); mon.get(m).push(x); }
    o.months = [...mon.entries()].sort((a, c) => a[0] < c[0] ? 1 : -1).slice(0, 12).map(([m, a]) => ({ m, ...agg(a) }));
    return o;
  }
  // ---- Uyku borcu, düzeni ve haftanın günleri (yalnız gece uykusu süresiyle) ----
  // Borç: Birleşik Performans Modeli (Rajdev 2013; Ramakrishnan 2016) borcu uyanıkken +1'e, uykuda −2'ye 7 günlük zaman sabitiyle yaklaştırır.
  // Günlük toplamda bu, 8 saate göre eksiğin 7 gün sabitli üstel toplamıdır: B ← B·e^(−1/7) + (8 − uyku). Hep 7 saat uyuyanın borcu 7,5 saatte,
  // hep 6 saat uyuyanınki 15 saatte durur; eşikler bunlar (7 sa: Watson 2015; 6 sa: Van Dongen 2003). Alt sınır modeldeki −0,11 (günde 8,9 saat).
  // Ölçülmeyen gecede borç aynı kalır. Başlangıç: ilk 14 gecenin ortalamasıyla dengedeymiş gibi.
  // Düzen: gece uykusunun standart sapması; sınıflar MESA'daki 60/90/120 dk (Huang 2020). Oynama tahmini için 7–14 gece yetmez, 41+ gece gerekir.
  const DEBT_NEED = 8, DEBT_Q = Math.exp(-1 / 7), DEBT_K = 1 / (1 - DEBT_Q), REG_MIN = 41;
  function sleepLong(S, SM, kNow) {
    const o = {}, wkd = k => ((k + 3) % 7 + 7) % 7; // 0 = pazartesi (uyanılan gün)
    if (S.length >= 21) {
      let b = DEBT_K * (DEBT_NEED - mean(S.slice(0, 14).map(x => x.sl))); const ser = [], lo = -0.11 * DEBT_NEED * DEBT_K;
      for (let k = S[0].k; k <= kNow; k++) { const x = SM.get(k); if (x) b = Math.max(lo, b * DEBT_Q + DEBT_NEED - x.sl); if (k > kNow - 90) ser.push({ t: ldayT(k) + 4 * 36e5, k, v: b }); }
      const ok = DEBT_K * (DEBT_NEED - SLEEP_NEED), hi = DEBT_K * (DEBT_NEED - SLEEP_LOW), w = ser.find(x => x.k === kNow - 7);
      o.debt = { now: b, ok, hi, st: b < ok + 0.05 ? 0 : b < hi + 0.05 ? 1 : 2, d7: w ? b - w.v : null, nights: b >= ok + 0.05 ? Math.ceil(Math.log(b / ok) * 7) : 0, series: ser, next: [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ t: ldayT(kNow + i) + 4 * 36e5, v: b > 0 ? b * DEBT_Q ** i : b })) };
    }
    const win = (a, b) => S.filter(x => x.k > kNow - a && x.k <= kNow - b), sd = a => a.length >= REG_MIN ? msd(a.map(x => x.sl)).s * 60 : null, cur = win(60, 0), prev = sd(win(120, 60));
    o.reg = { n: cur.length, need: REG_MIN, sd: sd(cur) };
    if (o.reg.sd != null) {
      const c = o.reg.sd <= 60 ? 0 : o.reg.sd <= 90 ? 1 : o.reg.sd <= 120 ? 2 : 3;
      Object.assign(o.reg, { c, prev, ch: prev == null ? 0 : o.reg.sd > prev * 1.28 ? 1 : o.reg.sd < prev / 1.28 ? -1 : 0 }); // iki SD'nin farkı: 50 gecede ±%28'in içi tesadüf
      const W = win(84, 0), we = msd(W.filter(x => wkd(x.k) > 4).map(x => x.sl)), wd = msd(W.filter(x => wkd(x.k) < 5).map(x => x.sl));
      if (we.n >= 8 && wd.n >= 20) { const ci = tq(we.n - 1) * Math.sqrt(we.s ** 2 / we.n + wd.s ** 2 / wd.n); o.week = { d: we.m - wd.m, ci, sig: Math.abs(we.m - wd.m) > ci, we: we.m, wd: wd.m }; }
    }
    const k0 = kNow - wkd(kNow) - 49; // bu hafta ve önceki 7 hafta, pazartesiden
    o.grid = Array.from({ length: 56 }, (_, i) => ({ k: k0 + i, t: ldayT(k0 + i) + 4 * 36e5, v: SM.has(k0 + i) ? SM.get(k0 + i).sl : null, fut: k0 + i > kNow }));
    return o;
  }
  // İki açıklayıcılı en küçük kareler: y ~ b1·x1 + b2·x2; [[b1, ci1], [b2, ci2]] (%95)
  function ols2(y, x1, x2) {
    const n = y.length, c = a => { const m = mean(a); return a.map(v => v - m); }, d = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0); if (n < 15) return null;
    const Y = c(y), P = c(x1), Q = c(x2), pp = d(P, P), qq = d(Q, Q), pq = d(P, Q), D = pp * qq - pq * pq; if (!(D > 1e-9 * pp * qq)) return null;
    const b = (d(P, Y) * qq - d(Q, Y) * pq) / D, g = (d(Q, Y) * pp - d(P, Y) * pq) / D, s2 = Y.reduce((s, v, i) => s + (v - b * P[i] - g * Q[i]) ** 2, 0) / (n - 3), t = tq(n - 3);
    return [[b, t * Math.sqrt(s2 * qq / D)], [g, t * Math.sqrt(s2 * pp / D)]];
  }
  // Bugünün dinlenik nabzı. Huawei gün boyu ölçer, 00:00'da sıfırlar; gün içindeki değer akşama kadar çok düşebilir, geçmiş günlerin kesin değerleriyle
  // olduğu gibi karşılaştırılırsa öğlen hep "yüksek" çıkar. x.gi = [[saat, atım], …] uygulamanın o gün okuduğu ara değerlerdir (hcSync); yoksa değer gece
  // yarısından sonra ama uykudan önce ölçülmüştür, bugünün sayılmaz. Son 60 günün aynı
  // saatlerindeki (±3) ara değer ile o günün kesin değeri arasındaki farkın ortancası, bugünün gün sonu tahminini verir (est, se = farkın SD'si; en az 7 gün).
  const GI_MIN = 7, GI_H = 3, okR = x => x.rhr > 25 && x.rhr < 120;
  function rhrLive(W, td, kNow) {
    const t = W.find(x => x.d === td && okR(x) && x.gi && x.gi.length); if (!t) return null;
    const o = { v: t.rhr, t: t.t, n: 0, est: null, se: null }, l = t.gi[t.gi.length - 1];
    const df = []; for (const x of W) if (x.d !== td && x.k >= kNow - 60 && okR(x) && x.gi && x.gi.length) { const g = x.gi.reduce((a, b) => Math.abs(b[0] - l[0]) < Math.abs(a[0] - l[0]) ? b : a); if (Math.abs(g[0] - l[0]) <= GI_H) df.push(x.rhr - g[1]); }
    o.n = df.length; if (o.n >= GI_MIN) { o.est = t.rhr + median(df); o.se = msd(df).s; }
    return o;
  }
  // Yüksek nabzı ya da düşük HRV'yi hazırlamış olabilecek etkenler, hepsi eldeki veriden; sıra kanıtın gücüne göre:
  // nights: birkaç kısa gece. 6 saatten az uyuyanlar virüsle karşılaşınca 7 saatten çok uyuyanlardan daha sık soğuk algınlığı geçirdi (Prather 2015, odds oranı 4,2–4,5); tek yarım gece bile bağışıklık hücrelerini zayıflattı (Irwin 1996)
  // load: 14 günlük km alışılanın belirgin üstünde (Schwellnus 2016, IOC). long: son 3 günde 90 dk'yı aşan, kolay sınırının üstünde koşu (Nieman 1997; Campbell 2018 karşı çıkıyor)
  // cold: son 3 günde soğukta ve yağmurda ≥ 45 dk. Üşüme yalnız 180 kişilik tek deneyde soğuk algınlığı belirtilerini artırdı (Johnson 2005), soğuğun bağışıklığı zayıflattığı gösterilemedi; bu yüzden en sonda
  function factors(A, SM, avg7, kNow) {
    const f = [], N = [4, 3, 2, 1, 0].map(i => ({ g: i, x: SM.get(kNow - i) })).filter(q => q.x).map(q => ({ g: q.g, t: q.x.t, sl: q.x.sl })), a = N.filter(q => q.sl < 5), b = N.filter(q => q.sl < SLEEP_LOW);
    if (a.length >= 2 || b.length >= 3) f.push({ k: 'nights', lim: b.length >= 3 ? SLEEP_LOW : 5, l: b.length >= 3 ? b : a }); else if (avg7 < SLEEP_LOW) f.push({ k: 'nights', avg: avg7 });
    const L14 = load14(A), rs = A.runs.map(r => ({ r, g: kNow - lday(r.t) })).filter(q => q.g >= 1 && q.g <= 3).reverse(), hr = r => A.perf[r.id] && A.perf[r.id].hr;
    if (L14.spike) f.push({ k: 'load', km: L14.kNow, base: L14.kBase });
    const lg = rs.find(q => q.r.time >= 5400 && hr(q.r) > easyHi(A)); if (lg) f.push({ k: 'long', g: lg.g, h: lg.r.time / 3600 });
    const cd = rs.find(q => q.r.time >= 2700 && q.r.wx && Number.isFinite(q.r.wx.temperature) && q.r.wx.temperature <= 10 && q.r.wx.precip >= 0.2); if (cd) f.push({ k: 'cold', g: cd.g, T: cd.r.wx.temperature });
    return f;
  }
  function wellness(H, A, now = (A && A.now) || Date.now()) {
    if (!H || !H.days || !H.days.length) return null;
    const kNow = lday(now), W = H.days.map(x => { const t = new Date(x.d + 'T08:00:00+03:00').getTime(); return { ...x, t, k: lday(t) }; }).filter(x => x.k <= kNow).sort((a, b) => a.k - b.k);
    if (!W.length || !W.some(x => x.k >= kNow - 3 && (x.rhr > 0 || x.sl > 0 || x.hrv > 0))) return null;
    // R: bitmiş günlerin kesin değerleri (normal, eğilim ve aylık analizler); live: bugünün şu ana kadarki değeri (bugünün kararı)
    const td = new Date(now).toLocaleDateString('sv-SE'), live = rhrLive(W, td, kNow);
    const R = W.filter(x => x.d !== td && okR(x)), RM_ = new Map(R.map(x => [x.k, x.rhr]));
    const S = W.filter(x => x.sl > 1 && x.sl < 16), SM = new Map(S.map(x => [x.k, x]));
    const base = k => { const a = R.filter(x => x.k < k - 7 && x.k >= k - 60).map(x => x.rhr); return a.length >= 10 ? msd(a) : null; };
    // yerel normal: önceki 4 haftanın sabahları; koşu verisi varsa yalnız önceki 2 gün koşulmamış (dinlenmiş) sabahlar, yoksa normal koşu sonrası yükselmeyle şişer
    const Lr = A && new Map(A.runs.map(r=>[lday(r.t),1])), calm = x => !Lr || !(Lr.get(x.k - 1) > 0 || Lr.get(x.k - 2) > 0);
    const loc = k => { const all = R.filter(x => x.k < k && x.k >= k - 28), c = all.filter(calm), a = (c.length >= 5 ? c : all).map(x => x.rhr); return a.length >= 5 ? median(a) : null; };
    const out = { flags: [], good: [], n: W.length, from: W[0] && W[0].t, days: W.length };
    // HRV: saatin gece boyunca ölçtüğü ortalama (ms). Huawei bunu Intervals.icu'ya göndermiyor; sabah elle girilir (Ayarlar > Sabah HRV). Bkz. hrvState.
    const V = W.filter(x => x.hrv >= 10 && x.hrv <= 250).map(x => ({ k: x.k, t: x.t, d: x.d, ms: x.hrv, v: Math.log(x.hrv) })), VM = new Map(V.map(x => [x.k, x.v]));
    const Hv = V.length ? out.hrv = hrvState(V, VM, kNow) : null;
    // dinlenik nabız: now = bugünün şu ana kadarki değeri, yoksa son günün kesin değeri; up = bugün için yüksek sayılıyor mu.
    // Gün sonu tahmini varsa karar onunla (sınır tahminin belirsizliği kadar geniş). Tahmin henüz yoksa yüksek ara değer ancak bu sabahki HRV de normal
    // aralığın altındaysa sayılır: tek başına akşama kendiliğinden düşebilir.
    if (R.length) {
      const last = R[R.length - 1], cur = live ? { k: kNow, t: live.t, rhr: live.v } : last, b = base(cur.k), r7 = R.filter(x => x.k > kNow - 7).map(x => x.rhr);
      if (live && live.est != null) r7.push(live.est);
      out.rest = Math.round(median(R.filter(x => x.k > kNow - 14).map(x => x.rhr)) || cur.rhr);
      const o = out.rhr = { now: cur.rhr, t: cur.t, fresh: cur.k >= kNow - 1, base: b ? b.m : null, sd: b ? Math.max(1, b.s) : null, n: R.length, live };
      o.series = R.filter(x => x.k > kNow - 90).map(x => ({ t: x.t, v: x.rhr, r7: (a => a.length >= 4 ? mean(a) : null)(R.filter(y => y.k <= x.k && y.k > x.k - 7).map(y => y.rhr)) }));
      if (b) {
        o.d = (live && live.est != null ? live.est : cur.rhr) - b.m; o.thr1 = Math.max(5, 1.5 * Math.hypot(o.sd, live && live.se || 0)); o.thr7 = Math.max(2, 0.75 * o.sd);
        o.up = o.fresh && o.d >= o.thr1 && !!(!live || live.est != null || Hv && Hv.z <= -HRV_SWC);
        if (r7.length >= 4) { o.r7 = mean(r7); o.d7 = o.r7 - b.m; }
        if (o.up) out.flags.push('dinlenik nabzın normalinden ' + r0(o.d) + ' atım yüksek');
        else if (o.d7 != null && o.d7 >= o.thr7) { out.flags.push('dinlenik nabzın bir haftadır normalinin ' + num1(o.d7) + ' atım üstünde'); o.trend = 1; }
        else if (o.fresh && o.d <= -2) out.good.push('dinlenik nabız düşük');
        if (o.d7 != null && o.d7 <= -o.thr7) o.trend = -1;
        // geçen haftaya göre (7 günlük ortalamaların farkı) ve uzun dönem: son 28 gün, 62–90 gün öncesine göre. Aerobik gelişim dinlenik nabzı aylar içinde düşürür (Buchheit 2014)
        const p7 = R.filter(y => y.k > kNow - 14 && y.k <= kNow - 7).map(y => y.rhr); if (p7.length >= 4 && o.r7 != null) o.w7 = o.r7 - mean(p7);
        const mR = (a, z) => { const x = R.filter(y => y.k > kNow - a && y.k <= kNow - z).map(y => y.rhr); return x.length >= 10 ? mean(x) : null; }, n28 = mR(28, 0), o28 = mR(90, 62);
        if (n28 != null && o28 != null) { o.lt = n28 - o28; o.ltThr = Math.max(1.5, 0.5 * o.sd); }
      }
      const SH = W.filter(x => x.shr > 25 && x.shr < 130);
      if (SH.length >= 14) { const c = SH[SH.length - 1], a = SH.filter(x => x.k < c.k - 7 && x.k >= c.k - 60).map(x => x.shr); o.shr = { now: c.shr, base: a.length >= 10 ? mean(a) : null, series: SH.filter(x => x.k > kNow - 90).map(x => ({ t: x.t, v: x.shr })) }; }
    }
    if (Hv) {
      if (Hv.base != null) {
        if (Hv.st7 === -1) Hv.low7 = true;
        // Buchheit 2014: HRV düşükken dinlenik nabız da yüksekse iki gösterge aynı yönde, sinyal daha güçlü; bu yüzden HRV'nin normal aralığın altında olması yeter
        const h = out.rhr; Hv.both = !!(h && (h.up || h.trend === 1) && (Hv.low7 || Hv.z <= -HRV_SWC));
        if (Hv.low7 && !Hv.drop) out.flags.push('HRV\'nin son ' + Hv.n7 + ' gecelik ortalaması normal aralığının altında');
        else if (Hv.drop) out.flags.push(Hv.drop === 'two' ? 'HRV\'n son iki gecedir normalinin belirgin altında' : 'bu sabahki HRV\'n normalinin çok altında');
        else if (Hv.z != null && Hv.z <= -1) out.flags.push('bu sabahki HRV\'n normalinin belirgin altında');
        else if (Hv.both) out.flags.push('bu sabahki HRV\'n normal aralığının altında');
        else if (Hv.st7 === 1 || (Hv.z != null && Hv.z >= 0)) out.good.push('HRV normal');
      }
    }
    // uyku: son gece = bugünün kaydı (uyanılan gün)
    if (S.length) {
      const last = SM.get(kNow), w7 = S.filter(x => x.k > kNow - 7), w60 = S.filter(x => x.k > kNow - 60);
      const o = out.sleep = { n: S.length, need: SLEEP_NEED, series: S.filter(x => x.k > kNow - 60).map(x => ({ t: x.t, v: x.sl, ss: x.ss || null })) };
      if (last) Object.assign(o, { h: last.sl, score: last.ss || null, end: last.t });
      if (w7.length >= 4) { o.avg7 = mean(w7.map(x => x.sl)); o.n7 = w7.length; }
      if (w60.length >= 14) o.avg60 = mean(w60.map(x => x.sl));
      Object.assign(o, sleepLong(S, SM, kNow));
      if (o.h != null && o.h < SLEEP_LOW) out.flags.push('dün gece ' + hm(o.h) + ' uyudun');
      else if (o.avg7 != null && o.avg7 < SLEEP_LOW) out.flags.push('son 7 gecede ortalama ' + hm(o.avg7) + ' uyudun');
      else if (o.h >= SLEEP_NEED) out.good.push('uyku yeterli');
    }
    out.level = out.flags.length >= 2 ? 2 : out.flags.length;
    // ---- kişisel analizler ----
    if (A && A.byDay) {
      const active=new Set(A.runs.map(r=>lday(r.t))), L = A.byDay, first = W[0].k;
      // HRV'nin yerel normali: önceki 4 haftanın dinlenmiş gecelerinin ln ortalaması (en az 5 gece), yüzde farkı buna göre
      const hloc = k => { const all = V.filter(x => x.k < k && x.k >= k - 28), c = all.filter(calm), a = (c.length >= 5 ? c : all).map(x => x.v); return a.length >= 5 ? mean(a) : null; };
      const hpct = (k, b) => (Math.exp(VM.get(k) - b) - 1) * 100;
      // 1) koşudan sonra: koşu günü k (04:00 kuralı), sabah j = k+j günü kaydı; sonraki 2 gün başka koşu yoksa
      const ev = [];
      for (const [k, ld] of L) {
        if (!(ld > 0) || k < first || k > kNow - 1 || active.has(k + 1) || active.has(k + 2)) continue;
        const b = loc(k); if (b == null) continue;
        const dv = [0, 1, 2, 3].map(j => RM_.has(k + j) && !(j===3 && active.has(k+2)) ? RM_.get(k + j) - b : null);
        if (dv[1] != null) ev.push({ k, L: ld, dv });
      }
      if (ev.length >= 8) {
        const cut = median(ev.map(e => e.L)), grp = f => { const g = ev.filter(f); return { n: g.length, L: mean(g.map(e => e.L)), j: [0, 1, 2, 3].map(j => msd(g.map(e => e.dv[j]).filter(x => x != null))) }; };
        const hard = grp(e => e.L >= cut), easy = grp(e => e.L < cut);
        let rt = 1; while (rt <= 3 && hard.j[rt].n >= 3 && hard.j[rt].m - hard.j[rt].ci > 0) rt++; // ilk "normalden ayırt edilemeyen" sabah
        const missing = rt<=3 && hard.j[rt].n<3; out.resp = {missing, n: ev.length, cut, hard, easy, rt:missing?null:rt, fit: corr(ev.map(e => e.L), ev.map(e => e.dv[1])) };
      }
      // 2) uyku / dinlenik nabız → o günün koşusunun nabzı (modelden sapma). Sıcaklık modeldeyse çıkarılır; form eğilimi ±45 günlük ortalamayla çıkarılır.
      if (A.reg) {
        const exp = r=>pulseAt(A,r.v,r.wx?.temperature);
        const groups=new Map();
        for(const r of A.pool || A.withHr){ const h=exp(r); if(h==null)continue;
          const k=lday(r.t),g=groups.get(k)||{k,r,v:[]};g.v.push(A.perf[r.id].hr-h);groups.set(k,g);
        }
        const rs=Array.from(groups.values(),g=>({...g,e:mean(g.v)}));
        const pts = rs.map(x => { const nb = rs.filter(y => y !== x && Math.abs(y.r.t - x.r.t) <= 45 * DAY); return nb.length >= 3 ? { ...x, e: x.e - mean(nb.map(y => y.e)) } : null; }).filter(Boolean);
        const sp = pts.filter(x => SM.has(x.k)), rp = pts.map(x => ({ ...x, b: loc(x.k) })).filter(x => RM_.has(x.k) && x.b != null);
        function association(rows,get){
          const fit=list=>corr(list.map(get),list.map(x=>x.e)), total=fit(rows);
          if(!total)return null;
          const cut=Math.floor(rows.length/2), a=fit(rows.slice(0,cut)), b=fit(rows.slice(cut));
          total.stable=a&&b?Math.sign(a.b)===Math.sign(b.b)&&Math.sign(b.b)===Math.sign(total.b):null;
          total.parts=a&&b?[a.b,b.b]:null;
          return total;
        }
        const hp = pts.map(x => ({ ...x, hb: hloc(x.k) })).filter(x => VM.has(x.k) && x.hb != null);
        const s3=k=>[k,k-1,k-2].every(j=>SM.has(j))?mean([k,k-1,k-2].map(j=>SM.get(j).sl)):null;
        out.perf={sleep:association(sp,x=>SM.get(x.k).sl),sleep3:association(pts.filter(x=>s3(x.k)!=null),x=>s3(x.k)),rhr:association(rp,x=>RM_.get(x.k)-x.b),hrv:association(hp,x=>hpct(x.k,x.hb)),nS:sp.length,nR:rp.length,nH:hp.length};
      }
      // 3) koşu gecesi uykusu: koşu gününden sonraki gece (k+1 kaydı) ile koşusuz günlerin gecesi
      const sl = S.filter(x => x.k > kNow - 365), ran = sl.filter(x => active.has(x.k - 1)), rest = sl.filter(x => !(active.has(x.k - 1)));
      if (ran.length >= 6 && rest.length >= 6) {
        const a = msd(ran.map(x => x.sl)), b = msd(rest.map(x => x.sl)), se = Math.sqrt(a.s ** 2 / a.n + b.s ** 2 / b.n);
        const sc = [ran, rest].map(g => g.filter(x => x.ss > 0).map(x => x.ss)), scd = sc[0].length >= 6 && sc[1].length >= 6 ? mean(sc[0]) - mean(sc[1]) : null;
        out.night = { nRun: a.n, nRest: b.n, run: a.m, rest: b.m, d: a.m - b.m, ci: tq(Math.min(a.n, b.n) - 1) * se, score: scd };
      }
      // koşunun bitiş saati → o gecenin uykusu (Leota 2025: geç ve ağır akşam egzersizi uykuyu geciktirip kısaltıyor). Karşılaştırma: ±42 gün
      // içindeki koşusuz geceler, hafta içi ile hafta sonu ayrı. Eğim yalnız 18:00'den sonra bitenlerden; koşunun yükü aynı anda hesaba katılır.
      const we = k => ((k + 3) % 7 + 7) % 7 > 4, nb = k => { const a = rest.filter(x => Math.abs(x.k - k) <= 42 && we(x.k) === we(k)); return a.length >= 5 ? a : null; }, fin = new Map();
      for (const r of A.runs) if (!r.timeUncertain) { const k = lday(r.t), e = r.t + r.time * 1e3, h = (e - day4(k)) / 36e5 + 4; if (!(fin.get(k) > h)) fin.set(k, h); } // day4 = 04:00; gece yarısından sonrası 24+
      const lt = [...fin].filter(([k]) => k > kNow - 365 && SM.has(k + 1) && nb(k + 1)).map(([k, h]) => ({ k, h, L: L.get(k) || 0, d: SM.get(k + 1).sl - mean(nb(k + 1).map(x => x.sl)) })), ev18 = lt.filter(x => x.h >= 18);
      out.late = { nE: ev18.length, need: 15 };
      if (ev18.length >= 15) {
        const m = ols2(ev18.map(x => x.d), ev18.map(x => x.h), ev18.map(x => x.L / 100)), md = Math.round(median(ev18.map(x => x.h)) * 2) / 2, two = get => { const g = [x => x.h >= md, x => x.h < md].map(q => msd(ev18.filter(q).map(x => get(x.k + 1)).filter(v => v != null))); return g[0].n >= 8 && g[1].n >= 8 ? { late: g[0].m, early: g[1].m, d: g[0].m - g[1].m, ci: tq(Math.min(g[0].n, g[1].n) - 1) * Math.sqrt(g[0].s ** 2 / g[0].n + g[1].s ** 2 / g[1].n) } : null; };
        Object.assign(out.late, { md, bins: [[0, 20, '20 öncesi'], [20, 21, '20–21'], [21, 22, '21–22'], [22, 23, '22–23'], [23, 29, '23 sonrası']].map(([a, b, n]) => ({ name: n, ...msd(lt.filter(x => x.h >= a && x.h < b).map(x => x.d * 60)) })),
          b: m && m[0][0] * 60, ci: m && m[0][1] * 60, sig: !!m && Math.abs(m[0][0]) > m[0][1], bL: m && m[1][0] * 60, ciL: m && m[1][1] * 60, sigL: !!m && Math.abs(m[1][0]) > m[1][1],
          rhr: two(k => RM_.has(k) && loc(k) != null ? RM_.get(k) - loc(k) : null), ss: two(k => SM.has(k) && SM.get(k).ss > 0 ? SM.get(k).ss : null) });
      }
      // uyku süresi → o günün dinlenik nabzı. Önceki 2 gün koşulan günler sayılmaz (yük nabzı kendisi yükseltir); eğim, uykunun da yerel
      // ortalamadan sapmasıyla (aylar içindeki ortak gidiş karışmasın) ve ardışık günlerin benzerliği düzeltilerek
      const near = new Map(S.map(x => { const a = S.filter(y => Math.abs(y.k - x.k) <= 28).map(y => y.sl); return [x.k, a.length >= 10 ? mean(a) : null]; }));
      const ds = R.filter(x => x.k > kNow - 365 && SM.has(x.k) && near.get(x.k) != null && calm(x) && loc(x.k) != null).map(x => ({ s: SM.get(x.k).sl, x: SM.get(x.k).sl - near.get(x.k), y: x.rhr - loc(x.k) }));
      out.dose = { n: ds.length, need: 40 };
      if (ds.length >= 40) {
        const my = mean(ds.map(q => q.y)), c = corr(ds.map(q => q.x), ds.map(q => q.y), true);
        if (c) Object.assign(out.dose, c, { bins: [[0, 6, '6 saatten az'], [6, 7, '6–7 saat'], [7, 8, '7–8 saat'], [8, 16, '8 saat ve üstü']].map(([a, b, n]) => ({ name: n, ...msd(ds.filter(q => q.s >= a && q.s < b).map(q => q.y - my)) })) });
      }
      // 4) HRV koşudan sonra: dinlenik nabızdaki yöntemin aynısı, fark yüzde (koşu sabahı = koşudan önceki ölçüm, karşılaştırma için)
      if (V.length >= HRV_MIN) {
        const ev = [];
        for (const [k, ld] of L) {
          if (!(ld > 0) || k < V[0].k || k > kNow - 1 || active.has(k + 1) || active.has(k + 2)) continue;
          const b = hloc(k); if (b == null) continue;
          const dv = [0, 1, 2, 3].map(j => VM.has(k + j) ? hpct(k + j, b) : null);
          if (dv[1] != null) ev.push({ k, L: ld, dv });
        }
        if (ev.length >= 8) {
          const cut = median(ev.map(e => e.L)), grp = f => { const g = ev.filter(f); return { n: g.length, L: g.length ? mean(g.map(e => e.L)) : 0, j: [0, 1, 2, 3].map(j => msd(g.map(e => e.dv[j]).filter(x => x != null))) }; };
          const hard = grp(e => e.L >= cut), easy = grp(e => e.L < cut);
          let rt = 1; while (rt <= 3 && hard.j[rt].n >= 3 && hard.j[rt].m + hard.j[rt].ci < 0) rt++; // ilk "normalden ayırt edilemeyen" sabah
          const missing = rt <= 3 && hard.j[rt].n < 3;
          out.hrvResp = { missing, n: ev.length, cut, hard, easy, rt: missing ? null : rt, fit: corr(ev.map(e => e.L), ev.map(e => e.dv[1])) };
        }
        // 5) uyku süresi → o gecenin HRV'si (yüzde fark). Beklenen yön: çok uyku, yüksek HRV
        const sh = V.filter(x => SM.has(x.k)).map(x => ({ x: SM.get(x.k).sl, b: hloc(x.k), k: x.k })).filter(q => q.b != null);
        if (sh.length >= HRV_MIN) out.hrvSleep = corr(sh.map(q => q.x), sh.map(q => hpct(q.k, q.b)));
      }
      // Bugünkü işaret (yüksek dinlenik nabız ya da belirgin düşük HRV) nereden geliyor olabilir? Cevap kişinin kendi verisinden: son sert koşudan g gün sonra
      // nabzı ve HRV'si genelde ne kadar sapıyor (resp, hrvResp; kişisel ölçü yoksa 48 saat, Stanley 2013)? Bugünkü sapma o sabahların ortalama + 1 SD'si
      // içindeyse koşu yeter (run), aşıyorsa ya da HRV koşudan önceki sabah da düşükse koşu tek sebep değil (part). Sonra kısa gece, o da yoksa none.
      // İşaret bugünün değil haftanınsa week: tek koşu ya da gece değil, yalnız etkenler (factors) konuşulur. end: dünkü sert koşu 21:00'den sonra bittiyse bitişi (Leota 2025: yatmaya 4 saatten az kala).
      const h = out.rhr, F = () => ({ f: factors(A, SM, out.sleep && out.sleep.avg7, kNow), win: [10, 11, 0, 1, 2].includes(new Date(now).getMonth()) }); // win: solunum yolu hastalıklarının mevsimi (kuzey yarımküre)
      if (h && h.up || Hv && (Hv.drop || Hv.z <= -1)) {
        const RP = out.resp, HQ = out.hrvResp, kh = lastHard(A, RP ? RP.cut : Infinity, dayStart(now) - 1), g = kh == null ? 99 : kNow - kh, far = Q => Q && !Q.missing ? Q.rt - 1 : null;
        const j = RP && RP.hard.j[g], q = HQ && HQ.hard.j[g], b = loc(kNow), hb = hloc(kNow), dv = b == null || live && live.est == null ? null : (live ? live.est : h.now) - b;
        const pre = VM.has(kh) && Hv.base != null && (VM.get(kh) - Math.log(Hv.base)) / Hv.sd <= -1;
        const over = h && h.up && dv != null && j && j.n >= 5 && dv > j.m + j.s ? 'rhr' : Hv && Hv.z <= -HRV_SWC && hb != null && q && q.n >= 5 && hpct(kNow, hb) < q.m - q.s ? 'hrv' : null;
        const run = g > Math.max(far(RP) ?? 2, far(HQ) ?? 0) ? null : pre || over ? 'part' : 'run', slp = out.sleep && out.sleep.h < SLEEP_LOW;
        out.cause = { k: run === 'run' ? run : slp ? 'sleep' : run || 'none', g, pre, over, exp: j && j.n >= 5 && j.m - j.ci > 0 ? j.m : null, sl: slp ? out.sleep.h : null, end: g === 1 && fin.get(kh) >= 21 ? ldayT(kh) + (fin.get(kh) - 4) * 36e5 : null, ...F() };
      } else if (h && h.trend === 1 || Hv && Hv.low7) out.cause = { k: 'week', ...F() };
      // önceki gece ve o sabah, koşu raporu için
      const rAt = k => RM_.has(k) ? RM_.get(k) : k === kNow && live ? live.est : null;
      out.at = k => ({ sl: SM.has(k) ? SM.get(k).sl : null, rdev: rAt(k) != null && loc(k) != null ? rAt(k) - loc(k) : null, hrv: VM.has(k) ? Math.exp(VM.get(k)) : null, hdev: VM.has(k) && hloc(k) != null ? hpct(k, hloc(k)) : null });
    }
    if (yeni(A)) try { const T = HOCA.toparlanma(ekipGirdi(A, out)); out.level = T.seviye; out.flags = T.flags; } catch (e) { ORTAK.hata('toparlanma', e); } // kartlardaki iyi / orta / eksik: uyku ve gece antrenörünün ortak puanı
    return out.rhr || out.hrv || out.sleep ? out : null;
  }
  const recovery = (H, now) => wellness(H, null, now);
  // Bugünkü işaretin olası sebebi, birkaç cümle (Toparlanma kartı): son sert koşu, verideki en güçlü iki etken, sonra hastalık olasılığı
  const AGO = ['Bugünkü', 'Dünkü', 'Önceki günkü', 'Üç gün önceki'];
  function factorSay(x, R) {
    if (x.k === 'nights') return (x.avg ? 'Son 7 gecede ortalama ' + hm(x.avg) + ' uyudun. ' : 'Son beş gecede ' + x.l.length + ' kez ' + x.lim + ' saatten az uyudun' + (x.l.length === 2 ? ' (' + x.l.map(q => (q.g ? new Date(q.t).toLocaleDateString('tr-TR', { weekday: 'long' }).toLocaleLowerCase('tr') : 'dün gece') + ' ' + hm(q.sl)).join(', ') + ')' : '') + '. ') +
      (R.dose && R.dose.sig && R.dose.b < 0 ? 'Az uyku sende dinlenik nabzı yükseltiyor; birikince vücudun direncini de kırabilir.' : 'Birkaç kısa gece ' + (R.hrv ? 'HRV\'yi düşürür' : 'dinlenik nabzı yükseltir') + ', vücudun direncini de kırabilir.');
    if (x.k === 'load') return 'Son 14 günde ' + r0(x.km) + ' km koştun, alışık olduğunun belirgin üstünde; yük hızlı artınca yorgunluk da hastalanma riski de artar.';
    if (x.k === 'long') return AGO[x.g] + ' koşu hem uzun hem ağırdı (' + hm(x.h) + '); böyle koşulardan sonraki günlerde hastalanmak kolaylaşabiliyor.';
    return AGO[x.g] + ' koşun soğukta ve yağmurda geçti (' + r0(x.T) + ' °C). Üşümek soğuk algınlığını kolaylaştırabilir ama bunun kanıtı zayıf.';
  }
  // aynı sebep, Maat'ın dilinde
  function causeEkip(A) {
    const R = A.rec, c = R && R.cause; if (!c) return '';
    const M = (k, d) => N(A, 'gece', 'sebep.' + k, d), k = AGO[c.g], e = ['', 'ertesi gün', 'ikinci gün', 'üçüncü gün'][c.g], d = c.exp ? num1(c.exp) : null, f = c.f.slice(0, 2), nt = f.find(x => x.k === 'nights');
    const F = x => x.k === 'nights' ? BIR(x.avg ? M('geceler.ort', { h: SA(x.avg) }) : M('geceler.say', { n: x.l.length }), M(R.dose && R.dose.sig && R.dose.b < 0 && R.rhr && (R.rhr.up || R.rhr.trend === 1) ? 'geceler.nabiz' : 'geceler.genel')) : x.k === 'load' ? M('yuk', { km: r0(x.km) }) : x.k === 'long' ? M('uzun', { k: AGO[x.g], h: SA(x.h) }) : '';
    const L = f.map(F), hasta = R.hrv && R.hrv.drop ? '' : M('hasta'); // HRV düşüşünde belirtiyi zaten not ve kart soruyor
    return c.k === 'run' ? BIR(c.exp ? M('kosu.kisisel', { k, e: ['', 'ertesi günü', 'ikinci günü', 'üçüncü günü'][c.g], d }) : M('kosu', { k }), nt && F(nt)) :
      c.k === 'week' ? (L.some(Boolean) ? BIR(...L, hasta) : '') :
      c.k === 'sleep' ? (nt ? BIR(...L, hasta) : M('gece', { h: SA(c.sl) })) :
      c.k === 'part' ? BIR(c.pre ? M('kismen.once', { k }) : c.over === 'hrv' ? M('kismen.hrv', { k }) : c.exp ? M('kismen.nabiz', { e, d }) : M('kismen.nabiz2', { k }), ...L, hasta) :
      L.some(Boolean) ? BIR(M('yok.etken'), ...L, hasta) : M('yok');
  }
  function causeSay(R, A) {
    if (yeni(A)) return causeEkip(A);
    const c = R && R.cause; if (!c) return '';
    const nm = AGO[c.g], eb = ['', 'ertesi gün', 'ikinci gün', 'üçüncü gün'][c.g], f = c.f.slice(0, 2), nt = f.find(x => x.k === 'nights'), F = f.map(x => factorSay(x, R)).join(' '), join = (...a) => a.filter(Boolean).join(' ');
    const mv = c.win ? '; bu aylarda soğuk algınlığı ve grip yaygın.' : '.', ill = 'Başlayan bir hastalık' + (F ? ' da olabilir' : c.k === 'none' ? ' ya da stres olabilir' : ' ya da stres de aynı şeyi yapar') + mv, oth = R.hrv && R.hrv.drop ? '' : ill; // HRV düşüşünde hastalığı zaten not ve kart söylüyor
    return c.k === 'run' ? join(nm + ' sert koşudan olabilir' + (c.exp ? ': sende böyle koşulardan sonra ' + eb + ' dinlenik nabız ortalama ' + num1(c.exp) + ' atım yüksek oluyor' : '') + '. Bir iki güne normale dönmesi gerekir.', nt && factorSay(nt, R)) :
      c.k === 'week' ? F && join(F, oth) :
      c.k === 'sleep' ? nt ? join(F, oth) : 'Dün gece ' + hm(c.sl) + ' uyudun; kısa uyku tek başına bunu yapabilir. İyi bir geceden sonra da sürerse sebebi başkadır.' :
      c.k === 'part' ? join(c.pre ? nm + ' sert koşunun payı var ama HRV\'n ondan önceki sabah da düşüktü, yani tek sebep koşu değil.' : nm + ' sert koşu bunu tek başına açıklamıyor: ' + (c.over === 'hrv' ? 'HRV\'n böyle koşulardan sonra bu kadar düşmüyor.' : c.exp ? 'sende ' + eb + ' yükselme ortalama ' + num1(c.exp) + ' atım, bugün bundan belirgin fazla.' : 'dinlenik nabzın böyle koşulardan sonra bu kadar yükselmiyor.'), F, oth) :
      F ? join('Son günlerde bunu açıklayacak sert bir koşu yok.', F, ill) : 'Son günlerde bunu açıklayacak sert bir koşu ya da kısa bir gece yok. ' + ill + ' Hastalıkta bu değişim belirtilerden önce başlayabiliyor (Mishra 2020).';
  }
  // "49 dakika 12 saniyede", "49 dakikada": bulunma ekiyle konuşma dilinde süre
  const suredeDe = t => { t = Math.round(t); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), sn = t % 60; if (h && sn >= 30) return suredeDe(t + 60 - sn); return h ? h + ' saat' + (m ? ' ' + m + ' dakikada' : 'te') : sn ? m + ' dakika ' + sn + ' saniyede' : m + ' dakikada'; };
  const NF1 = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 }), num1 = x => NF1.format(x).replace('-', '−');
  // Son koşular ve üzerinden geçen gün sayıları (Bugün kartı)
  function lastState(A) {
    const cls = A.runs.filter(r => !isPart(A, r)).slice(-15).map(r => ({ r, ...classify(r, A) })), last = cls.at(-1), find = f => cls.slice().reverse().find(f), ago = c => c ? calDays(A.now, c.r.t) : 99;
    const lastL = find(isL); return { last, lastL, cd: ago(last), sinceQ: ago(find(c => isDoneQ(c, A))), sinceL: ago(lastL), hard: !!last && (isDoneQ(last, A) || isL(last)) };
  }
  // Oturumun kartı: metin ve gerekçe. s haftalık plandaki oturumdur; türü ve mesafesi burada değişmez.
  function sessionCard(A, WP, s, st) {
    const { cd, last, sinceQ, sinceL, lastL } = st, seed = dayStart(A.now), hi = easyHi(A), EZ = easyZone(A), LM = WP.lim, R = A.rec, G = goalContext(A), KM = num1(s.km);
    const T = (type, kind, texts, why) => ({ type, kind, km: s.km, text: pick(texts, seed + type), why: Array.isArray(why) ? pick(why, seed + 'w') : why });
    const dk = f => EZ ? [f / (s.k === 'long' ? EZ.v : EZ.vHi) / 60, f / EZ.vLo / 60] : WP.minutes ? [WP.minutes * f / 1100, WP.minutes * f / 900] : null, D = dk(s.km * 1000), dur = D ? Math.floor(D[0]) + '–' + Math.ceil(D[1]) + ' dk' : '';
    const GK = yeni(A) && last ? gunKos(A, lday(last.r.t)) : { n: 1 }, lastTxt = GK.n > 1 ? (cd === 1 ? 'Dün' : cd + ' gün önce') + ' ' + ciftSay(GK.n) + ' koşuda toplam ' + num1(GK.km) + ' km koştun.' : last ? (cd === 1 ? 'Dün' : cd + ' gün önce') + ' ' + num1(session(A, last.r).dist / 1000) + ' km ' + kosAd(A, last) + ' yaptın' + (last.hr ? (yeni(A) ? ', nabzın ' + r0(last.hr) + ' civarındaydı' : ' (nabız ' + r0(last.hr) + ', eşiğin ' + pcP(last.f) + ')') : '') + '.' : '';
    const lr = lastRun(A), ara = lr ? calDays(A.now, lr.t) : 0, open = WP.ses.filter(q => !q.done && !q.opt), pos = (WP.deload && open.length === WP.n ? (yeni(A) ? 'Bu haftayı bilerek hafif kurdum. Dört haftadır planı tam koştun, koşular bu hafta dörtte bir kadar kısa. ' : 'Bu hafta hafifletme haftası; koşular biraz kısa, kazanımlar dinlenirken oturuyor. ') : '') + (WP.n > 1 ? (yeni(A) ? 'Bu, haftanın ' : 'Haftanın ') + (open.length === 1 ? 'son' : ['ilk', 'ikinci', 'üçüncü', 'dördüncü', 'beşinci', 'altıncı'][WP.n - open.length] || 'sıradaki') + ' koşusu. ' : '') + (ara >= 4 && ara < 10 ? (yeni(A) ? 'Son koşunun üstünden ' + ara : 'Son koşunun üzerinden ' + ara) + ' gün geçti. ' : '');
    if (s.k === 'long') return T('Uzun koşu', 'long', [KM + ' km uzun koşu, nabız ' + hi + ' altında.' + (dur ? ' Yaklaşık ' + dur + (yeni(A) ? ' sürer, baştan sona aynı rahatlıkta koş.' : ' sürer; baştan sona aynı rahatlıkta koş.') : ''), KM + ' km uzun koşu' + (dur ? ', yaklaşık ' + dur : '') + '. İlk yarıyı bilerek sakin aç, nabız ' + hi + ' altında kalsın.', KM + ' km uzun koşu' + (dur ? ', yaklaşık ' + dur : '') + (yeni(A) ? '. Nabzın ' + acc(hi) + ' geçerse yavaşla, 40. dakikadan sonra bir iki yudum su iç.' : '. Nabız ' + acc(hi) + ' geçerse yavaşla; 40. dakikadan sonra bir iki yudum su iç.'), ...(yeni(A) ? [KM + ' km uzun koşu' + (dur ? ', yaklaşık ' + dur : '') + '. Nabzın ' + hi + ' altında kalsın, ilk kilometreler sana fazla yavaş gelsin.', KM + ' km uzun koşu' + (dur ? ', yaklaşık ' + dur : '') + '. Nabız ' + hi + ' altında, bitirdiğinde bir iki kilometre daha koşabilecek gibi ol.'] : [])],
      (yeni(A) ? [N(A, 'hoca', 'kosu.uzun.neden')] : ['Dayanıklılığın en çok bu koşudan beslenir.', 'Kılcal damarları ve kasların oksijen kullanımını en çok bu koşu geliştirir.', 'Uzun ve rahat koşu, aynı nabızda daha hızlı koşabilmenin temelini atar.']).map(x => pos + (lastL ? 'Son uzun koşun ' + sinceL + (yeni(A) ? ' gün önceydi, ' + num1(session(A, lastL.r).dist / 1000) + ' km. ' : ' gün önceydi (' + num1(session(A, lastL.r).dist / 1000) + ' km). ') : '') + x));
    if (CAL_Q.includes(s.k)) { const weak = WP.q.weak, K1 = !!yeni(A) && WP.ekip && WP.ekip.raporlar.some(r => r.yon < 0); return T(s.name === 'Eşik' ? 'Eşik antrenmanı' : s.name, s.k, [s.say ? KM + ' km. ' + s.say : s.text], G && G.phase === 'Azaltma' ? pos + (yeni(A) ? 'Yarışa az kaldı, kilometreyi azaltıyorum ama hızı bırakmıyorum. Kısa tekrarlar yarış temposunu unutturmaz, seni de yormaz.' : 'Yarışa az kaldı: kilometreyi azaltıyorum ama sert koşuları bırakmıyorum. Kısa tekrarlar bacaklara yarış temposunu hatırlatır, yorgunluk biriktirmez.') :
      pos + (yeni(A) && sinceQ === ara ? '' : sinceQ <= 30 ? (yeni(A) && !K1 ? N(A, 'hoca', 'kosu.sert.son', { g: sinceQ }, 0) + ' ' : 'Son sert koşun ' + sinceQ + ' gün önceydi. ') : (yeni(A) ? 'Bir aydan uzun süredir sert koşmadın. İlk tekrarı ölçülü aç. ' : 'Bir aydan uzun süredir sert koşmadın. ')) + (s.k !== WP.q.k && WP.n < 5 ? cap1(CAL_SES_NAME[WP.q.k]) + ' bu haftanın mesafesine sığmadı, daha kısasını koydum.' : weak ? (yeni(A) ? 'Şu an en çok yol alacağın yer ' + lc1(weak.name) + '. Bugünkü koşuyu onun için seçtim.' : 'Şu an en çok yol alabileceğin yer ' + lc1(weak.name) + '; bu antrenman tam onu çalıştırıyor.') : G ? (yeni(A) ? 'Bu tekrarlar bacaklarını yarış temposuna alıştıracak.' : 'Tekrarlar bacaklarını yarış temposuna alıştırmak için.') : '')); }
    if (s.k === 'rec' || cd === 1 && st.hard) return T('Toparlanma koşusu', 'rec', [KM + ' km çok hafif koşu, nabız ' + RM.hrZones(A.lthr)[0].hi + ' altında.'], pos + (cd === 1 && st.hard ? lastTxt + (yeni(A) ? ' Bugün yalnız bacaklarını açacaksın.' : ' Bugün amaç yalnız bacakları açmak.') : (yeni(A) ? 'İki zor koşunun arasına hafif bir gün koydum. Tadında bırak.' : 'Sert koşuyla uzun koşunun arasında hafif bir gün.')));
    // kolay koşu: kısıt varsa sebebi, uzun aradan dönülüyorsa dönüş kuralı, yoksa son koşu
    const walk = A.longest < 5 ? (yeni(A) ? ' Gerekirse yürüyüşle böl, o da koşudan sayılır.' : ' Gerekirse yürüyüşle böl.') : '', G0 = gapEff(A, A.now), me = G0.k > 0 && G0.DT && cd <= G0.DT.maxGap ? G0.off : null, ret = LM.ret;
    // sayı yerine aralık: 8–14 günlük arada kayıp kişiden kişiye değişir (Gemini denetimi, 20 Ara); nabız payı Ara konusuyla aynı kaynaktan (gapEff)
    const why = ret && ret.sik ? (ret.n ? 'Koşularının arası uzun, bu da kolay bir koşu. ' + lastTxt : 'Son koşunun üstünden ' + cd + ' gün geçti, bu senin olağan aralığın. Araları uzun olan koşuları hep kolay tutuyorum.') :
      ret && !ret.n ? cd + ' gündür koşmadın' + (yeni(A) ? ret.need === 1 ? '. İlk koşuyu kolay tutuyoruz.' : '. İlk ' + ret.need + ' koşuyu kolay tutuyoruz, sertlik sonra.' : ret.need === 1 ? '; ilk koşuyu kolay tut.' : '; ilk ' + ret.need + ' koşuyu kolay tutacağız.') + (cd >= gapAlert(A) ? me == null ? (yeni(A) ? ' İlk kilometrelerde nabzın alıştığından 5 ile 10 atım yüksek çıkabilir. Tempoya bakma, rahat olduğun hızda koş.' : ' Kan hacmin biraz azalmış olabilir, ilk kilometrelerde nabız aynı tempoda 5–10 atım yüksek çıkabilir. Tempoya değil efora göre koş.') : me < 1 ? (yeni(A) ? ' Senin nabzın aradan pek etkilenmiyor, yine de ilk kilometreleri sakin aç.' : ' Senin verinde böyle araların nabza etkisi küçük; yine de ilk kilometreleri sakin aç.') : (yeni(A) ? ' İlk kilometrelerde nabzın alıştığından ' + r0(me) + ' atım kadar yüksek çıkabilir. Tempoya bakma, rahat olduğun hızda koş.' : ' Senin verine göre ilk kilometrelerde nabız aynı tempoda ' + r0(me) + ' atım kadar yüksek çıkabilir.') : '') + (cd >= 14 ? (yeni(A) ? ' İki haftadan uzun aradan dönerken sıra bellidir, önce mesafe, sonra hız.' : ' İki haftayı geçen arada VO2max da düşmeye başlar; dönüşte önce mesafe, sonra hız.') : '') :
      ret ? ret.g + ' günlük aradan sonraki ' + (ret.n + 1) + (yeni(A) ? '. koşun. İlk ' + ret.need + ' koşu kolay kalacak, sözüm söz. ' + lastTxt : '. koşun; ilk ' + ret.need + ' koşuyu kolay tutuyoruz. ' + lastTxt) :
      !yeni(A) && s.was && R && R.hrv && R.hrv.low7 ? 'Son ' + R.hrv.n7 + ' gecenin HRV ortalaması ' + r0(R.hrv.r7) + ' ms, normal aralığın ' + r0(R.hrv.lo) + '–' + r0(R.hrv.hi) + ' ms. Haftalık HRV normalin altına inince sert antrenmanı erteleyip kolay koşan koşucular, plana bağlı kalanlardan daha çok gelişti (Javaloyes ve ark. 2019).' :
      s.was ? (yeni(A) ? 'Bugün ' + CAL_SES_NAME[s.was] + ' vardı, yerine kolay koşu koydum. Bu durum geçince geri getiririm.' : cap1(LM.why.join('; ')) + '. Bugünkü ' + CAL_SES_NAME[s.was] + ' yerine kolay koşu koydum; bu durum geçince geri gelir.') : pos + (st.sinceQ === 2 ? (yeni(A) ? 'İki gün önce sert koştun, bugünü o yüzden kolay seçtim. ' : 'İki gün önce sert koştun. ') : '') + pick((yeni(A) ? [N(A, 'hoca', 'kosu.kolay.neden')] : ['Bugün hız aramıyoruz; yormadan süre biriktireceğiz.', 'Bu tempoda kalbin ve kılcal damarların gelişir, bacakların yorulmaz.', 'Kolay günler gerçekten kolay geçince sert günlerde daha iyi koşarsın.']), seed + 'kw');
    const uz = s.uzadi ? yeni(A) ? N(A, 'hoca', 'kosu.uzadi', { km0: num1(s.uzadi.km0), km: KM }, s.uzadi.n > 1 ? 1 : 0) + ' ' : (s.uzadi.n > 1 ? 'İki gün' : 'Bir gün') + ' fazla dinlendin, koşuyu ' + num1(s.uzadi.km0) + ' km yerine ' + KM + ' km yaptım. ' : '';
    return T('Kolay koşu', 'easy', [KM + ' km kolay koşu, nabız ' + hi + ' altında.' + (dur ? ' Yaklaşık ' + dur + ', konuşabileceğin tempoda.' : ' Konuşabileceğin tempoda kal.') + walk, KM + ' km rahat koşu' + (dur ? ', yaklaşık ' + dur : '') + (yeni(A) ? '. Nabzın ' : '. Nabız ') + acc(hi) + (yeni(A) ? ' geçerse yavaşla, hızına saatin değil nabzın karar versin.' : ' geçerse yavaşla; tempoyu saat değil nabız belirlesin.') + walk, ...(yeni(A) ? [KM + ' km kolay koşu' + (dur ? ', yaklaşık ' + dur : '') + '. Cümle kurabiliyorsan doğru tempodasın, nabzın ' + hi + ' altında kalsın.' + walk, KM + ' km rahat koşu' + (dur ? ', yaklaşık ' + dur : '') + '. Yokuşta da nabzın ' + acc(hi) + ' geçmesin, gerekirse yürü.' + walk] : [])], uz + why);
  }

  // Gözlemler: aday cümleler önem puanıyla (s) sıralanır, en önemli 4'ü öne çıkar. Gün tohumu küçük bir karıştırma ekler.
  const tarihSay = t => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
  // yeni rekorun sözü: iki gün ve sonrasında kaç gün önce olduğu da söylenir; önceki rekor yoksa ona değinilmez
  function rekorSay(A, k, n, rec) {
    const g = calDays(A.now, rec.t), p = bestEfforts(A.runs, A.perf, 0, rec.t - 1).find(e => e.k === k), d = { n, t: fmtT(rec.s), t0: p && fmtT(p.s), g };
    return { kim: 'gelisim', obs: N(A, 'gelisim', 'rekor.yeni', d, g >= 2 ? 2 : p ? gunde(A, 2) : 0), get t() { return this.obs; }, why: '', act: null };
  }
  function insights(A, A30, ctx = {}) {
    const now = A.now, seed = dayStart(now), out = [], add = (k, s, t, y) => out.push({ k, s: s + ((hash(seed + k) % 100) / 1000), t: Array.isArray(t) ? pick(t, seed + k) : t, ...(y && yeni(A) ? y() : null) }), Y = (kim, k, d, i) => () => ({ kim, t: N(A, kim, k, d, i) }); // y: ekip açıkken aynı durumun sözü
    const km = (a, b) => A.runs.filter(r => r.t > now - a * DAY && r.t <= now - b * DAY).reduce((s, r) => s + r.dist, 0) / 1000;
    const k1 = km(28, 0), k0 = km(56, 28);
    if (k0 > 5 && k1 > 0) { const c = k1 / k0 - 1; if (Math.abs(c) >= 0.1) add('Hacim', Math.min(0.9, Math.abs(c)), c > 0 ? ['Son 4 haftada ' + r0(k1) + ' km koştun, önceki 4 haftadan ' + pctS(c) + ' fazla. ' + (c > 0.3 ? 'Artış hızlı; plana fazladan koşu ekleme.' : 'Kontrollü bir artış.'), 'Daha çok koşuyorsun: önceki 4 haftada ' + r0(k0) + ' km, son 4 haftada ' + r0(k1) + ' km. ' + (c > 0.3 ? 'Tendon ve kemik bu artışa kaslardan yavaş uyar; planın üstüne çıkma.' : 'Bu hızla artırmak güvenli.')] : ['Son 4 haftada ' + r0(k1) + ' km koştun; bu, önceki 4 haftadan ' + pctS(c) + ' az. ' + (c < -0.3 ? 'Kondisyon birkaç haftada geriler; plandaki koşuları aksatmamak yeter.' : 'Küçük bir düşüş, sorun değil.'), 'Daha az koşuyorsun: önceki 4 haftada ' + r0(k0) + ' km, son 4 haftada ' + r0(k1) + ' km. ' + (c < -0.3 ? 'Aerobik kazanımlar birkaç haftada geriler; kısa kolay koşular bunu önler.' : '')], Y('yuk', c > 0.3 ? 'km.cok' : c > 0 ? 'km.artis' : c < -0.3 ? 'km.azalma' : 'km.biraz', { k0: r0(k0), k1: r0(k1), p: yz(c), n: A.wkN })); }
    // Yük artışı 14 günlük pencereden (limits ile aynı kural); akut/kronik oran eşiği sakatlığı öngörmedi (Impellizzeri 2020, Frandsen 2025)
    { const L14 = load14(A); if (L14.spike) add('Yük artışı', 0.85, 'Son 14 günde ' + r0(L14.kNow) + ' km koştun; ondan önceki altı haftada iki haftalık en yüksek toplamın ' + r0(L14.kBase) + ' km idi. ' + (yeni(A) ? 'Bu hızlı bir artış; yorgunluk birikebilir, birkaç gün tempoya değil nabza bak.' : 'Bu hızlı bir artış; birkaç gün kolay gidiyoruz.'), Y('yuk', 'km.sicrama', { k: r0(L14.kNow), t: r0(L14.kBase) }, istedi(A, 'yuk') ? 2 : gunde(A, 2))); else if (L14.kBase > 5 && L14.kNow < L14.kBase * 0.6) add('Yük artışı', 0.45, ['Son 14 günde ' + r0(L14.kNow) + ' km koştun, alışık olduğunun altında. Bacakların taze; plandaki koşuları rahatça yapabilirsin.', 'Son iki hafta hafif geçti: ' + r0(L14.kNow) + ' km. Kısa süreli hafif dönem kondisyonu düşürmez, ama plana dönmenin zamanı.'], Y('yuk', 'km.hafif', { k: r0(L14.kNow) })); }
    { const b = out.filter(x => ['Hacim', 'Yük artışı'].includes(x.k)), k = b.length > 1 && kmIki(A); if (k) { out.splice(out.indexOf(b[0]), 1); Object.assign(b[1], { s: Math.max(b[0].s, b[1].s), ks: ['Hacim', 'Yük artışı'], t: yeni(A) ? N(A, 'yuk', 'km.iki', k.d, k.i) : 'Son 14 günde ' + k.d.k + ' km koştun; ondan önceki altı haftada iki haftalık en yüksek toplamın ' + k.d.t + ' km idi. Son 4 haftan da ' + k.d.k1 + ' km ile önceki 4 haftanın (' + k.d.k0 + ' km) ' + (k.i < 2 ? 'üstünde. Birkaç gün kolay gidiyoruz, plana fazladan koşu ekleme.' : 'altında. Plandaki koşuları aksatmamak yeter.') }); } }
    if (A.perWeek < goal8(A) - 0.5) add('Sıklık', 0.55 + (goal8(A) - A.perWeek) * 0.1, ['Son 8 haftanın ortalaması haftada ' + num1(A.perWeek) + ' koşu; hedefin ' + num1(goal8(A)) + ' idi. Aynı toplam km\'yi ' + A.wkN + ' koşuya bölmek her koşuyu kısaltır ve toparlanmayı kolaylaştırır.', 'Son 8 haftada ' + A.recent.length + ' koşu, yani haftada ' + num1(A.perWeek) + '. Gelişimin en ucuz yolu sıklık; plandaki koşular kısa da olsa hiçbirini atlamamak fark yaratır.'], Y('yuk', 'sik.az', { n: num1(A.perWeek), h: num1(goal8(A)), w: A.wkN })); // seçilen sayıdan fazlası önerilmez
    let wk = 0; const w0 = weekStart(now);
    while (A.runs.some(r => dayStart(r.t) >= w0 - (wk + 1) * 7 * DAY && dayStart(r.t) < w0 - wk * 7 * DAY)) wk++;
    if (wk && A.runs.some(r => dayStart(r.t) >= w0)) wk++; // bu hafta koştuysa o da sayılır: Eir'in defteriyle aynı sayı (def.g.seri)
    if (wk >= 4) add('Süreklilik', 0.35, [wk + ' haftadır her hafta en az bir kez koştun. Süreklilik, tek tek antrenmanlardan daha belirleyici.', wk + ' haftadır aralıksız her hafta koşuyorsun. Bu zinciri korumak gelişimin temeli.'], Y('yuk', 'sik.zincir', { w: wk }));
    const r90 = A.runs.filter(r => r.t > now - 90 * DAY);
    if (r90.length >= 6) {
      const late = r90.filter(night).length / r90.length;
      if (late >= 0.5) add('Saat', 0.4, ['Koşularının ' + pcP(late) + ' 21:00\'den sonra. Kolay koşu akşam da uykuyu genelde bozmaz (Stutz 2019); sert koşu yatmaya dört saatten az kala biterse uykuyu kısaltabiliyor (Leota 2025).', 'Gece koşucususun: son 90 gündeki koşularının ' + pcP(late) + ' 21:00\'dan sonra. Eşik ve interval günlerinde koşuyu öne almak uykunu korur (Leota 2025).'], Y('uyku', 'goz.saat.' + (1 + gunde(A, 2)), { p: pcP(late) }));
      const days = [0, 0, 0, 0, 0, 0, 0]; r90.forEach(r => days[new Date(ldayT(lday(r.t))).getUTCDay()]++); const mx = Math.max(...days);
      if (mx / r90.length >= 0.35) add('Gün', 0.2, 'Koşularının ' + pcP(mx / r90.length) + ' ' + dayName(Date.UTC(2024, 0, 7 + days.indexOf(mx), 12)) + ' günleri. Bu günü kalite ya da uzun koşu için sabitleyebilirsin.', Y('yuk', 'sik.gun', { pi: yzi(mx / r90.length), gun: dayName(Date.UTC(2024, 0, 7 + days.indexOf(mx), 12)).toLocaleLowerCase('tr') }));
    }
    // Rekora yakınlık: son 60 günün en iyisi vs tüm zamanlar
    for (const [k, n] of [['Fastest5k', '5K'], ['Fastest10k', '10K'], ['FastestMile', '1 mil']]) {
      const all = bestEfforts(A.runs, A.perf, 0, now).find(e => e.k === k), rec = bestEfforts(A.runs, A.perf, now - 60 * DAY, now).find(e => e.k === k);
      if (!all || !rec) continue; const x = rec.s / all.s - 1;
      if (x === 0 && rec.t > now - 21 * DAY) { add('Rekor', 0.95, ['Yeni ' + n + ' rekorun: ' + fmtT(rec.s) + ' (' + new Date(rec.t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) + ').', n + ' rekoru tazelendi: ' + fmtT(rec.s) + '. Tebrikler!'], () => rekorSay(A, k, n, rec)); break; }
      if (x === 0) { add('Rekor', 0.6, n + ' rekorun son 60 gün içinde geldi: ' + fmtT(rec.s) + ' (' + new Date(rec.t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) + '). Kısa mesafe hızın (yarış eforların) en iyi döneminde.', Y('gelisim', 'rekor.altmis', { n, tarih: tarihSay(rec.t), t: fmtT(rec.s) })); break; }
      if (x <= 0.03) { add('Rekor', 0.7, 'Son 60 günde ' + n + ' en iyin ' + fmtT(rec.s) + ', rekorun ' + fmtT(all.s) + ': sadece ' + pctS(x) + ' uzakta. Bir test koşusu rekoru getirebilir.', Y('gelisim', 'rekor.kovala', { n, t: fmtT(rec.s), t0: fmtT(all.s), p: yz(Math.max(x, 0.01)) })); break; }
    }
    const CD = cadence(A);
    if (CD.n >= 12) {
      const c1 = CD.now, c0 = CD.prev;
      if (c1 < 165) add('Adım', 0.55, 'Dakikada ' + r0(c1) + ' adım atıyorsun (son ' + CD.n + ' koşun). Bunu %5–10 artırmak (daha kısa, sık adım) diz ve kalçaya binen yükü azaltır (Heiderscheit 2011).', Y('gelisim', 'adim.az', { c: r0(c1) }));
      else if (c0 != null && Math.abs(c1 - c0) >= 3) add('Adım', 0.35, 'Dakikadaki adım sayın ' + r0(c0) + ' iken ' + r0(c1) + ' oldu. ' + (c1 > c0 ? 'Genelde daha hızlı koşunca böyle artar.' : 'Yorgunluk ya da daha yavaş koşular bunu yapmış olabilir.'), Y('gelisim', 'adim.degisti', { c0: r0(c0), c1: r0(c1) }, c1 > c0 ? 0 : 1));
      else add('Adım', 0.12, 'Dakikada ' + r0(c1) + ' adım atıyorsun; bu iyi bir aralık ve değişmiyor.', Y('gelisim', 'adim.ayni', { c: r0(c1) }));
    }
    if (A30) {
      const dl = A.lthr - A30.lthr, dv = (A.V.v || 0) - (A30.V.v || 0);
      if (A30.V.v && Math.abs(dv) >= 0.8) add('VO2max', 0.65, 'VDOT değerin 30 gün önce ' + num1(A30.V.v) + ' idi, şimdi ' + num1(A.V.v) + '. ' + (dv > 0 ? 'Tempo bölgelerin de buna göre hızlandı.' : 'Son dönemde az sert koştun; bir 5K testi bugünkü hızını gösterir.'), Y('gelisim', dv > 0 ? 'hiz.vdot.iyi' : 'hiz.vdot.kotu', { v0: num1(A30.V.v), v1: num1(A.V.v) }));
      if (Math.abs(dl) >= 2) add('Eşik nabzı', 0.5, 'Eşik nabzın 30 gün önce ' + r0(A30.lthr) + ' idi, şimdi ' + r0(A.lthr) + '. Nabız bölgelerin de buna göre değişti.', Y('gelisim', 'hiz.esik', { n0: r0(A30.lthr), n1: r0(A.lthr) }));
      if (!trendTopic(A) && A.vEasy && A30.vEasy) { const c = A.vEasy / A30.vEasy - 1; if (Math.abs(c) >= 0.02) add('Kolay tempo', 0.6, 'Nabzın ' + r0(0.85 * A.lthr) + ' iken 30 gün önce ' + fmtPace(1000 / A30.vEasy) + '/km koşuyordun, şimdi ' + fmtPace(1000 / A.vEasy) + '/km koşuyorsun. ' + (c > 0 ? 'Dayanıklılığın gelişiyor.' : 'Yorgunluk ya da sıcak hava bunu yapmış olabilir.'), Y('gelisim', 'ay.hiz.sayi', { n: r0(0.85 * A.lthr), t0: fmtPace(1000 / A30.vEasy), t1: fmtPace(1000 / A.vEasy) })); }
    }
    if (A.easyShare != null) add('Yoğunluk', A.easyShare < 0.6 ? 0.6 + (0.6 - A.easyShare) * 0.5 : 0.25, A.easyShare < 0.6 ? [cap1(easyTxt(A.easyShare)) + ' (kolay: ortalama nabız ' + (RM.hrZones(A.lthr)[1].hi + 1) + ' altında). Her koşu orta ya da sert olunca eşik ve dayanıklılık yavaş gelişir; kolay günleri gerçekten kolay koş.', cap1(easyTxt(A.easyShare)) + '. İyi dayanıklılık koşucularında bu pay %80 civarında (Seiler 2010); sende tersine dönmüş.'] : (A.easyShare >= 0.795 ? 'Kolay ve sert koşu dengen iyi: koşu sürenin ' + pcP(A.easyShare) + ' kolay koşulardan.' : 'Koşu sürenin ' + pcP(A.easyShare) + ' kolay koşulardan; hedef %80 civarı, yaklaşıyorsun.'), Y('yuk', A.easyShare < 0.03 ? 'denge.yok' : A.easyShare < 0.6 ? 'denge.dusuk' : A.easyShare >= 0.795 ? 'denge.iyi' : 'denge.yakin', { p: yz(A.easyShare), pi: yzi(A.easyShare) })); // 11.5 %60–79 "iyi" değil (hedef %80)
    if (A.regT) add('Sıcaklık', Math.abs(A.regT.c) >= 0.3 ? 0.45 : 0.18, Math.abs(A.regT.c) < 0.3 ? 'Hava sıcaklığı nabzını neredeyse hiç etkilemiyor: son ' + A.poolWin + ' günün hava kaydı olan ' + A.regT.n + ' koşusunda, aynı hızda 10 derecelik fark nabzını ' + (Math.abs(A.regT.c) < 0.1 ? '1 atımdan az' : r0(Math.abs(A.regT.c) * 10) + ' atım kadar') + ' değiştiriyor.' : 'Aynı hızda hava 1 °C ısındıkça nabzın ' + num1(Math.abs(A.regT.c)) + ' atım ' + (A.regT.c > 0 ? 'artıyor' : 'azalıyor') + ' (son ' + A.poolWin + ' günün hava kaydı olan ' + A.regT.n + ' koşusu). ' + (A.regT.c > 0 ? 'Sıcak günlerde tempoyu düşür.' : ''), () => { const c = A.regT.c, m = Math.abs(c), d = { g: A.poolWin, k: A.regT.n, m: m < 0.3 ? r0(m * 10) : num1(m) }, t = m >= 0.3 ? N(A, 'gelisim', 'sicak.var', d, c > 0 ? 0 : 1) : N(A, 'gelisim', 'sicak.yok', d); return { kim: 'gelisim', t: m < 0.1 ? t.replace(/\d+ atım kadar oynatmış/, 'neredeyse hiç oynatmamış') : t }; });
    if (A.slope != null) add('Dayanıklılık', A.slope < -2 ? 0.5 : 0.25, (A.slope < -2 ? 'Mesafe uzadıkça hızın belirgin düşüyor' : 'Mesafe uzayınca hızını iyi koruyorsun') + ': mesafe iki katına çıkınca VDOT\'un ' + num1(-A.slope * Math.LN2) + ' puan düşüyor.' + (A.slope < -2 ? ' Bunu en çok uzun koşular ve daha çok haftalık mesafe düzeltir.' : ''), Y('gelisim', A.slope < -2 ? 'hiz.uzak.dusuyor' : 'hiz.uzak.iyi', { m: num1(Math.max(0, -A.slope * Math.LN2)) }, A.slope * Math.LN2 > -0.05 ? 1 : undefined));
    // aynı nabza (eşik) taşınmış hız: metre/atım, koşu kolaylaşınca aynı formda bile düşüyordu
    const ef = A.reg && A.reg.b > 5 ? A.withHr.filter(r => r.t > now - 365 * DAY).map(r => r.v + (A.lthr - A.perf[r.id].hr) / A.reg.b) : [];
    // ekip açıkken on koşu on koşuyla karşılaştırılır, yüzde 1'in altı sayılmaz: formu değişmeyen koşucuda beşer koşu denemelerin yüzde 64'ünde boş yere konuşuyordu, bununla yüzde 13 (Atalanta 2)
    if (yeni(A)) { if (ef.length >= 20) { const d = mean(ef.slice(-10)) / mean(ef.slice(-20, -10)) - 1; add('Verimlilik', Math.min(0.6, Math.abs(d) * 8), '', Y('gelisim', Math.abs(d) < 0.01 ? 'ay.bes.ayni' : d > 0 ? 'ay.bes.iyi' : 'ay.bes.kotu', { p: yz(d) })); } }
    else if (ef.length >= 10) { const m = a => a.reduce((s, x) => s + x, 0) / a.length, d = m(ef.slice(-5)) / m(ef.slice(-10, -5)) - 1; add('Verimlilik', Math.min(0.6, Math.abs(d) * 8), 'Son 5 koşunda aynı nabızla gittiğin hız, önceki 5 koşuna göre ' + (Math.round(Math.abs(d) * 100) === 0 ? 'değişmedi.' : pctS(d) + (d >= 0 ? ' arttı.' : ' düştü. Sebebi yorgunluk ya da sıcak hava olabilir.'))); }
    const TT = trendTopic(A); if (TT) add(TT.k, TT.s, BIR(TT.obs, TT.why, TT.act), () => ({ kim: TT.kim }));
    // ara ve toparlanma konuları burada yok: Ara verme ve Toparlanma kartları ile Analiz'deki Toparlanma bölümü anlatıyor
    return out.sort((a, b) => b.s - a.s);
  }
  function fmtT(s) { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); }

  // ---- interval antrenmanı ----
  const durS = t => { t = Math.round(t / 5) * 5; const m = Math.floor(t / 60), x = t % 60; return [m ? m + ' dakika' : '', x || !m ? x + ' saniye' : ''].filter(Boolean).join(' '); };
  // İnterval bulguları tek yerde: koşu raporu ve koşu sayfasındaki İnterval kartı ayrıntıyı (low, lows, fade, tip), antrenörün notu özetini (note) kullanır; aynı cümle iki sayfada okunmaz. v: RM.intervals özeti (sum; kalıcı hâli dec.iv).
  // lows: aralarda inilen nabız antrenman boyunca yükseldi mi; fade: tekrarlar yavaşladı mı; tip: yavaşladıysa bir dahakine ne yapmalı
  function ivSay(A, v, T) {
    const f = x => fmtPace(x) + '/km', o = { how: { run: v.vr ? 'Aralarda hiç yürümedin, ' + f(1000 / v.vr) + ' ile yavaş koştun.' : 'Aralarda yavaş koştun.', walk: 'Araları yürüyerek geçirdin.', stop: 'Aralarda durup bekledin.', mix: 'Araların bir kısmında yürüdün, bir kısmında yavaş koştun.' }[v.md] };
    // aralardaki yavaş koşu temposunda, yorgun değilken beklenen nabız: "tempoma göre nabzımı kaça düşürebildim" sorusunun ölçüsü
    o.exp = v.md === 'run' && v.vr ? pulseAt(A, v.vr, T) : null;
    if (v.lo) o.low = o.exp ? 'Aralardaki tempoda, yorgun değilken nabzın ' + r0(o.exp) + ' civarında olur (noktalı çizgi). ' + (v.lo - o.exp >= 2 ? 'Ortalama ' + r0(v.lo - o.exp) + ' atım üstünde kaldın' : 'Aralarda ortalama olarak bu değere inebildin') + '; gördüğün en düşük nabız ' + r0(v.min) + '.' : 'Aralarda nabzın ortalama ' + dat(r0(v.lo)) + ' indi; gördüğün en düşük nabız ' + r0(v.min) + '.';
    const up = v.lo1 != null && v.n >= 4 ? r0(v.lo2) - r0(v.lo1) : null, slow = r0(v.p2) - r0(v.p1), short = v.rd2 <= 0.8 * v.rd1;
    if (up >= 5) o.lows = 'İlk aralarda nabzın ' + r0(v.lo1) + ' civarına iniyordu, son aralarda ' + r0(v.lo2) + ' civarında kaldı.' + (short ? ' Son araların daha kısaydı (' + durS(v.rd1) + ' yerine ' + durS(v.rd2) + '), toparlanmaya daha az vakit bıraktın.' : ' Aralar aynı uzunlukta olduğu hâlde nabzın inmiyorsa yorgunluk birikiyor demektir.');
    else if (up != null) { o.lows = 'Nabzın son aralarda da ilk aralardaki kadar indi; toparlanma hızın antrenman boyunca bozulmadı.'; o.lowsTone = 'good'; }
    if (slow >= 8) o.fade = 'Son tekrarların ilklerinden kilometrede ' + slow + ' saniye yavaştı (' + fmtPace(v.p1) + ' yerine ' + fmtPace(v.p2) + ').';
    else { o.fade = slow <= -8 ? 'Son tekrarların ilklerinden kilometrede ' + -slow + ' saniye hızlıydı; gücünü iyi dağıttın.' : 'Son tekrarları ilklerle aynı tempoda bitirdin; interval antrenmanında istenen tam olarak bu.'; o.fadeTone = 'good'; }
    if (slow >= 8) o.tip = 'Bir dahakine ilk tekrarı biraz daha sakin aç' + (up >= 5 ? v.md === 'run' ? '; nabzın inmediğinde de aranın başını yürü ya da arayı 30 saniye uzat.' : ' ve son araları 30 saniye uzat.' : '; sonuncuyu da aynı tempoda bitirirsin.');
    const tired = up >= 5, late = slow >= 8;
    o.note = { tone: tired || late ? 'info' : 'good', tired, why: tired ? (short ? 'Son araları kısa tutmuşsun, nabzın inmeye vakit bulamamış.' : 'Sona doğru aralar seni dinlendirmez olmuş, yorgunluk birikmiş.') + (late ? ' Tempon da bundan düşmüş.' : '') : late ? 'Baştaki tekrarlar biraz fazla iddialıymış, gücün sona yetmemiş.' : 'Gücünü sona kadar iyi paylaştırmışsın; böylesi en çok geliştiren interval.',
      act: late ? 'Bir dahaki intervale bilerek tutuk başla' + (tired && short ? ', araları da kısaltma.' : '; hedefin son tekrarı da ilki gibi koşmak olsun.') : tired && short ? 'Bir dahakine araları kısaltma; tekrarın kalitesi oradan gelir.' : null };
    if (yeni(A)) { // aynı durumlar, Atalanta'nın dilinde
      const T = (k, d, i) => N(A, 'gelisim', 'tekrar.' + k, d, i), G = (k, i) => N(A, 'gelisim', 'son.interval.' + k, {}, i), gec = late && tired ? G('gec', short ? 1 : 0) : late ? G('gec', 0) : '';
      o.how = T('ara', { t: v.vr && fmtPace(1000 / v.vr) }, { run: v.vr ? 0 : 1, walk: 2, stop: 3, mix: 4 }[v.md]);
      if (v.lo) o.low = T('nabiz', { n0: r0(o.exp || v.lo), m: o.exp && r0(v.lo - o.exp), n1: r0(v.min) }, !o.exp ? 2 : v.lo - o.exp >= 2 ? 0 : 1);
      if (up != null) o.lows = tired ? T('toparlanma.kotu', { n0: r0(v.lo1), n1: r0(v.lo2), s1: durS(v.rd1), s2: durS(v.rd2) }, short ? 0 : 1) : T('toparlanma.iyi');
      o.fade = late ? T('yavas', { s: slow, t1: fmtPace(v.p1), t2: fmtPace(v.p2) }) : T('iyi', { s: -slow }, slow <= -8 ? 0 : 1);
      if (late) o.tip = T('oneri', {}, tired ? v.md === 'run' ? 0 : 1 : 2);
      o.note.why = tired ? BIR(short && late ? G('yorgun', 0).split('. ')[0] + '.' : G('yorgun', short ? 0 : 1), late && G('yorgun', 2)) : late ? '' : G('iyi');
      o.note.act = late ? (tired && !short ? T('oneri', {}, 2) : gec) : null;
    }
    // tekrar temposu Daniels'ın VO2max (interval) aralığına göre
    const Z = A.V.v ? RM.paceZones(A.V.v)[3] : null, w = 1000 / v.p;
    if (Z) { const R = fmtPace(1000 / Z.slow) + '–' + f(1000 / Z.fast); o.zone = w > Z.fast * 1.01 ? 'Tekrarların VO2max tempondan (' + R + ') hızlıydı; bu hız süratini de çalıştırır.' : w >= Z.slow * 0.985 ? 'Tekrarların tam VO2max tempondaydı (' + R + ').' : 'Tekrarların VO2max tempondan (' + R + ') yavaştı; bu tempo daha çok eşiği çalıştırır.';
      if (yeni(A)) o.zone = N(A, 'gelisim', 'tekrar.tempo', { t: fmtPace(1000 / Z.slow) + '–' + fmtPace(1000 / Z.fast) }, w > Z.fast * 1.01 ? 0 : w >= Z.slow * 0.985 ? 1 : 2); }
    return o;
  }
  // Yarım kalan tempo (b: RM.broken özeti; kalıcı hâli dec.brk). Koşu sayfası ölçüleri söyler (facts, cmp), antrenörün notu anlamını ve sonraki adımı
  // (obs, why, act): aynı cümle iki sayfada okunmaz (Kerem, 30 Ara). D: koşu bölümlerinin süreleri; act: yazılan sebebe, tekrara ya da hızlı başlangıca göre öneri.
  function brkSay(A, r, b, W = 'Bu koşuda', D = null) {
    const f = x => fmtPace(x) + '/km', v1 = 1000 / b.p1, T = r.wx && Number.isFinite(r.wx.temperature) ? r.wx.temperature : null, pre = [];
    const q = A.runs.filter(x => x.t < r.t && x.t > r.t - 120 * DAY && x.v >= v1 * 0.985 && x.dist >= b.d1 * 1.15 && !RM.mixed(A.dec[x.id]?.k)).at(-1);
    // yalnız yüksek nabız yorumlanır: kısa bölümün ortalamasını ilk dakikalar zaten aşağı çeker, düşük çıkması bir şey söylemez
    const e = A.reg ? pulseAt(A, v1, T) : null, d = e != null && b.h1 ? b.h1 - e - gapEff(A, r.t).off : null, high = d != null && d >= MODEL_D;
    const dk = D && [b.t1, ...D.slice(1)].map(x => String(Math.max(1, Math.round(x / 60)))), facts = 'İlk yürüyüşe kadar ' + num1(b.d1 / 1000) + ' km koştun, ortalama ' + f(b.p1) + '. ' + (b.n > 1 ? b.n + ' seferde toplam ' : 'Sonra ') + durS(b.walk) + ' yürüdün.' + (dk ? ' Koşu ' + dk.slice(0, -1).join(', ') + ' ve ' + dk.at(-1) + ' dakikalık bölümlere ayrıldı; intervalde bölümler birbirine yakın olur, bu yüzden interval saymadım.' : '');
    const cmp = [q && 'Benzer tempoda en son ' + new Date(q.t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) + ' günü ' + num1(q.dist / 1000) + ' km koştun.', d != null && 'İlk bölümde ortalama nabzın ' + r0(b.h1) + ' idi; ' + (high ? 'bu tempo için beklenenden ' + r0(d) + ' atım yüksek.' : 'bu tempo için beklenenin üstünde değil.')].filter(Boolean).join(' ');
    const w = A.rec && A.rec.at ? A.rec.at(lday(r.t)) : null, J = A.prefs?.journal || {}, wr = WHY[session(A, r).runs.map(x => J['run' + x.id]?.reason).filter(Boolean).at(-1)], fast = b.p0 && b.p0 <= 0.97 * b.p1;
    if (w && w.sl != null && w.sl < SLEEP_LOW) pre.push('önceki gece ' + (yeni(A) ? SA : hm)(w.sl) + ' uyumuştun');
    if (w && w.rdev != null && w.rdev >= 4) pre.push('dinlenik nabzın normalinden ' + r0(w.rdev) + ' atım yüksekti');
    const hd = A.runs.filter(x => x.t < r.t && lday(r.t) - lday(x.t) <= 2 && lday(x.t) < lday(r.t) && !isPart(A, x) && isDoneQ({ r: x, ...classify(x, A) }, A)).at(-1);
    if (hd) pre.push(['', 'bir', 'iki'][lday(r.t) - lday(hd.t)] + ' gün önce de sert koşmuştun');
    if (T != null && T >= 25) pre.push('hava ' + r0(T) + ' dereceydi');
    if (fast) pre.push('ilk kilometreyi ' + f(b.p0) + ' ile fazla hızlı açmıştın');
    const why = (q ? high ? 'Bu tempo sana yabancı değil ama kalbin bu kez daha baştan fazla çalışmış; vücudun o gün yorgunmuş.' : 'Bu tempoyu daha uzun mesafede de koştun, yani seni aşan bir tempo değildi; o gün gücün yetmemiş.' : high ? 'Kalbin daha baştan fazla çalışmış; bu tempo o gün için ağırdı.' : 'Bu tempoyu bu kadar uzun taşımaya henüz alışık değilsin; zamanla gelir.') + ' ' +
      (wr ? 'Sebep olarak ' + wr[0] + ' yazdın.' : pre.length ? cap1(pre.slice(0, 2).join(', ')) + '; bunun payı olabilir.' : 'Kayıtlarında belirgin bir sebep göremiyorum; az yemek ya da yorucu bir gün aynı tempoyu çok daha ağır hissettirebilir.');
    const n = A.runs.filter(x => x.t <= r.t && x.t > r.t - 28 * DAY && x.id !== r.id && A.dec[x.id]?.brk).length + 1;
    if (yeni(A)) { const G = (k, d, i) => N(A, 'gelisim', 'son.yarim' + k, d, i), S = (k, d, i) => N(A, 'gelisim', 'kosu.yarim.' + k, d, i); return { facts: BIR(S('olay', { d: num1(b.d1 / 1000), t: fmtPace(b.p1) }), S('yuruyus', { n: b.n, s: durS(b.walk) }, b.n > 1 ? 1 : 0), dk && S('bolum', { b: dk.slice(0, -1).join(', ') + ' ve ' + dk.at(-1) })),
      cmp: BIR(q && S('benzer', { tarih: new Date(q.t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }), km: num1(q.dist / 1000) }), d != null && S('nabiz', { n: r0(b.h1), m: r0(d) }, high ? 0 : 1)), kim: 'gelisim', obs: G('', { w: W, k: ['iki', 'üç', 'dört'][b.n - 2] || b.n }, b.n > 1 ? 1 : 0),
      why: BIR(G('.neden', {}, q ? high ? 0 : 1 : high ? 2 : 3), G('.sebep', { neden: wr && wr[0], sebepler: pre.slice(0, 2).join(', ') }, wr ? 0 : pre.length ? 1 : 2)),
      cok: n > 1, act: n > 1 ? G('.sonra', { n }, 0) : wr ? null : G('.sonra', {}, fast ? 2 : 1) }; } // sebep yazıldıysa öğüdü Eir verir (ask)
    return { facts, cmp, obs: W + ' tempoyu sonuna kadar götüremedin, ' + (b.n > 1 ? ['iki', 'üç', 'dört'][b.n - 2] + ' kez ' : '') + 'yürümen gerekti.', why, act: n > 1 ? 'Son dört haftada ' + n + ' tempo koşun yarım kaldı. Bir sonrakini kilometrede 10 saniye yavaş koş; rahat bitirirsen eski tempona dönersin.' : wr ? wr[1] : fast ? WHY.pace[1] : 'Tek koşu bir şey değiştirmez, eksik kalanı telafi etmeye çalışma. Bir dahaki tempoya tok ve dinlenmiş çık, ilk iki kilometreyi de biraz sakin aç.' };
  }
  // Önceki interval koşuları (kalıcı özetten), yeniden eskiye; same: tekrar süresi bu koşununkine en yakın olan son koşu
  function ivPast(A, r, v) {
    const L = A.runs.filter(q => q.t < r.t && A.dec[q.id]?.iv).map(q => ({ ...A.dec[q.id].iv, id: q.id, t: q.t })).reverse();
    return { rows: L.slice(0, 6), same: L.find(q => Math.abs(Math.log(q.dur / v.dur)) < 0.35) || null };
  }

  // koşudan önceki gece ve sabah. ne: 0 yalnız nabız, 1 yalnız uyku, 2 ikisi; i: sözün sırası (payı olabilir, buna rağmen, genel)
  function onceSay(A, W, ne, i) {
    const d = { u: W.sl != null ? SA(W.sl) : '', m: r0(W.rdev || 0) }, bas = [['O sabah dinlenik nabzın ' + d.m + ' atım yüksekmiş'], ['Önceki gece ' + d.u + ' uyumuşsun'], ['Önceki gece ' + d.u + ' uyumuşsun, o sabah dinlenik nabzın da ' + d.m + ' atım yüksekmiş']][ne];
    return N(A, 'gelisim', 'kosu.once.kotu', d, i).replace(/^.*?( ama |\. )/, bas + '$1');
  }
  // Nabız kaymasının yorumu: önce nabzı yükselten sebepler (en az 3 atım olanlar; hiçbiri o kadar değilken nabız 5 atımdan çok yükseldiyse 1,5 atım ve üstü), sonra mesafenin payı. say(durum, değerler, sıra) sözü verir
  const KAYMA_ATIM = 3, sicakKos = D => D.T >= KAY.SICAK && KAY.seviye(D) > 0; // çok sıcak günde tek koşudan "zorladı" hükmü çıkmaz
  function kaymaSay(D, say) {
    const lv = KAY.seviye(D), es = D.artis >= 5 && !(Math.max(D.tempo, D.yokus, D.ruzgar, D.sicak) >= KAYMA_ATIM) ? KAYMA_ATIM / 2 : KAYMA_ATIM, isi = D.sicak == null ? lv > 0 && D.T >= 24 : D.sicak >= es, B = [D.tempo >= es, D.yokus >= es, D.ruzgar >= es, isi].flatMap((x, i) => x ? [i] : []), d = { c: r0(D.T ?? 0) }, L = B.map(i => ['hızlanmanın', 'yokuşun', 'rüzgârın', 'sıcağın'][i]);
    const neden = B.length > 1 ? say('sebep', { ...d, liste: L.slice(0, -1).join(', ') + ' ve ' + L.at(-1) }, 4) : B.length ? say('sebep', d, B[0]) : D.tempo <= -KAYMA_ATIM && lv > 0 ? say('sebep', d, 5) : '';
    return BIR(neden, sicakKos(D) ? say('sicakta', d) : lv ? say(lv > 1 ? 'kotu' : 'orta', d, neden ? 1 : 0) : say('iyi', d, neden ? 2 : D.p <= -0.01 ? 0 : 1));
  }
  const KAYMA_SOZ = { // eski düzenin tek antrenörü için
    sebep: ['İkinci yarıda hızlandın, nabzın da onunla yükseldi.', 'İkinci yarıda yol daha çok tırmandı; nabzının yükselmesinde onun da payı var.', 'Rüzgâr ikinci yarıda işini zorlaştırdı; nabzındaki artışın bir kısmı ondan.', 'Hava {c} °C idi; nabzındaki artışın bir kısmı sıcaktan.', 'Nabzının ikinci yarıda yükselmesinde {liste} payı var.', 'İkinci yarıda yavaşladın ama nabzın buna göre inmedi.'],
    iyi: ['İkinci yarıda nabzın, temponun gerektirdiğinden biraz daha düşüktü. Bu uzunlukta bir koşu dayanıklılığını zorlamıyor.', 'İkinci yarıda nabzın pek yükselmedi. Bu uzunlukta bir koşu dayanıklılığını zorlamıyor.', 'Bunu ayırınca geriye pek bir şey kalmıyor; bu uzunluk dayanıklılığını zorlamıyor.'],
    orta: ['İkinci yarıda nabzın biraz yükseldi. Bu uzunluk seni biraz zorladı; koştukça hafifler.', 'Yine de bir kısmı mesafeden geliyor; bu uzunluk seni biraz zorladı.'],
    kotu: ['İkinci yarıda nabzın belirgin yükseldi. Bu uzunlukta bir koşu şu an dayanıklılığını zorluyor; uzun ve kolay koşular bunu düzeltir.', 'Bunu ayırınca da nabzın belirgin yükselmiş. Bu uzunluk şu an dayanıklılığını zorluyor; uzun ve kolay koşular bunu düzeltir.'],
    sicakta: ['Bu kadar sıcakta tek koşuya bakıp karar vermek doğru olmaz; serin bir günde aynı mesafeye yeniden bakalım.'] };
  // Tek koşu raporu: akış verisinden (s) bulgular; her bulgu önem puanlı, en önemlileri gösterilir.
  function runReport(r, s, A, ctx = {}) {
    const out = [], seed = r.id, add = (k, sc, t, tone, y, kim) => { const o = { k, s: sc, t: y && yeni(A) ? y() : Array.isArray(t) ? pick(t, seed + k) : t, tone }; if (kim && yeni(A)) { KIM = o.kim = kim; o.kt = y(); KIM = 'gelisim'; } out.push(o); }, G = (k, d, i) => N(KIM === 'gelisim' ? A : { now: r.t }, KIM, k, d, i); // aynı gün bakılan koşular aynı sözü taşımasın diye sıra koşunun gününden gelir. y: ekip açıkken aynı bulgunun sözü. t Atalanta'nın yorumunda, kt "Diğer bulgular"da konunun antrenörünün (kim) ağzından
    let KIM = 'gelisim';
    const v = s && s.velocity_smooth, time = s && s.time, z = RM.hrZones(A.lthr);
    // koşu içi olaylar: nabız sapması yerine beklenen nabız (hrC); hızlanma ve kuyruğu kolay bölge yorumunun ve nabız kaymasının dışında
    const E = s && s.heart_rate && v && time ? RM.events(time, v, s.heart_rate, { b: A.reg && A.reg.b, dist: s.distance, alt: s.altitude }) : null;
    if (E && E.hrF) s = { ...s, heart_rate: E.hrF }; // bant teması kopan bölüm: bölge, km ve tür düzeltilmiş nabızla
    // akışa göre tür inceltme; intervalde tekrarlar ve aralar olay sayılmaz (yalnız bant kopması ve tekrar aralarına denk gelmeyen duruş kalır)
    const sk = RM.streamKind(s, { cap: z[1].hi }), iv = sk && sk.iv || null, brk = (s && s.time ? sk && sk.brk : A.dec?.[r.id]?.brk) || null, c = classify(r, A, s && s.time && v ? sk && sk.k : undefined); if (sk && !brk) { c.k = sk.k; c.prog = sk.prog; }
    if (brk && E) E.ev = E.ev.filter(e => e.k === 'lo' || e.k === 'stop');
    if (iv && E) E.ev = E.ev.filter(e => e.k === 'lo' || e.k === 'stop' && !iv.recs.some(q => e.t0 < q.t1 && e.t1 > q.t0));
    const sp = s && s.time ? RM.kmSplits(s) : [], hr = s && s.heart_rate, hC = E && !iv && !brk ? E.hrC : hr;
    const zt = hC && time ? RM.zoneTime(time, hC, A.lthr) : null, ztT = zt ? zt.reduce((a, b) => a + b, 0) : 0;
    const ztE = E && E.ev.some(e => e.k === 'srg') ? RM.zoneTime(time, hC.map((h, i) => E.mask[i] ? 0 : h), A.lthr) : zt, ztET = ztE ? ztE.reduce((a, b) => a + b, 0) : 0;
    // nabız kaymasının sebepleri; akış alınamadıysa koşunun saklanan özetinden
    const ky = hr && v ? !iv && !brk && r.time >= 2400 ? KAY.ozet(s, hC, E && E.mask) : null : A.dec?.[r.id]?.ky, dec = ky ? ky.x ? ky : KAY.coz(ky, ruzW(r), A.kay) : null;
    const rm = A.runs.find(x => x.id === r.id) || r; // olaylar ayıklanmış hız (modelde kullanılan)
    const full = sp.filter(x => x.len >= 900);
    if (!brk) c.name = KIND[c.k];
    // 1) tür
    const fp = x => fmtPace(x);
    // tür cümlesi: yorumun ilk cümlesi olur, doğal bir giriş
    const hrTxt = c.f ? (c.measured ? '; ortalama nabzın, eşik nabzının ' + pcP(c.f) + ' kadardı' : '; nabız kaydı olmadığı için ne kadar yoğun geçtiğini tempondan tahmin ettim') : '';
    const KS = { rec: 'Sakin bir toparlanma koşusu', easy: 'Kolay bir koşu', long: num1(r.dist / 1000) + ' kilometrelik uzun koşu', ltempo: num1(r.dist / 1000) + ' kilometrelik tempolu uzun koşu', tempo: 'Tempo koşusu', thr: 'Eşik temposunda bir koşu', race: 'Yarış temposunda bir koşu' };
    const PM = isPart(A, r) ? mainOf(A, r) : null;
    if (PM) { const S0 = session(A, r), gap = Math.max(1, Math.round((r.t > PM.t ? r.t - (PM.t + PM.time * 1000) : PM.t - (r.t + r.time * 1000)) / 60e3));
      add('Tür', 1, 'Bu kayıt, ' + num1(PM.dist / 1000) + ' kilometrelik koşunla aynı antrenmanın parçası; aralarında ' + gap + ' dakika var. Antrenör ' + (S0.runs.length === 2 ? 'ikisini' : 'hepsini') + ' tek antrenman sayıyor: toplam ' + num1(S0.dist / 1000) + ' km.', undefined, () => G('kosu.tur.parca', { km: num1(PM.dist / 1000), g: gap, k: S0.runs.length === 2 ? 'ikisini' : 'hepsini', t: num1(S0.dist / 1000) })); }
    else if (c.k === 'prog' && c.prog) add('Tür', 1, 'Hızlanarak bitirdiğin bir koşu: ilk kilometreler ' + fp(c.prog[0]) + '/km, son kilometreler ' + fp(c.prog[1]) + '/km temposunda. Yorgun bacakla hızlanmak eşik gücünü ve yarış sonu dayanıklılığını geliştirir.', undefined, () => G('kosu.tur.prog', { t1: fp(c.prog[0]), t2: fp(c.prog[1]) }));
    else if (iv) { const V = iv.sum, S = ivSay(A, V, r.wx?.temperature);
      add('Tür', 1, 'İnterval antrenmanı: ' + V.n + ' tekrar koştun, her biri ortalama ' + durS(V.dur) + ' ve ' + fp(V.p) + '/km.' + (iv.fin ? ' Bitirirken bir de ' + durS(iv.fin.dur) + ' süren bir depar attın.' : ''), undefined, () => BIR(G('kosu.tur.int', { n: V.n, s: durS(V.dur), t: fp(V.p) }), iv.fin && G('kosu.tur.depar', { s: durS(iv.fin.dur) })));
      if (S.lows) add('Aralar', S.lowsTone ? 0.7 : 0.92, S.lows, S.lowsTone);
      if (V.n >= 3) add('Tekrarlar', S.fadeTone ? 0.72 : 0.85, S.fade + (S.tip ? ' ' + S.tip : ''), S.fadeTone); }
    else if (brk) { const B = brkSay(A, r, brk, '', brk.parts);
      add('Tür', 1, B.facts); if (B.cmp) add('Kıyas', 0.95, B.cmp); }
    else add('Tür', 1, (KS[c.k] || KRUN[c.k]) + hrTxt + '.', undefined, () => BIR(NOT.NOT.gelisim['kosu.tur.' + c.k] ? G('kosu.tur.' + c.k, { km: num1(r.dist / 1000) }) : KRUN[c.k] + '.', c.f && (c.measured ? G('kosu.nabiz', { p: yzi(c.f) }) : G('kosu.nabizsiz')))); // akışsız raporda prog/int için KS yok
    // 2) niyet / bölge
    if (zt && ztT > 600) {
      // niyet kontrolü hızlanmalar hariç (ztE); ekrana yazılan paylar bölge kartıyla aynı: her bölgenin yuvarlanmış yüzdesinin toplamı
      const easyF = ztET ? (ztE[0] + ztE[1]) / ztET : (zt[0] + zt[1]) / ztT, zp = zt.map(t => Math.round(t / ztT * 100)), easyP = (zp[0] + zp[1]) / 100, hardF = zp.slice(3).reduce((a, b) => a + b, 0) / 100, srgX = ztE !== zt;
      if (['easy', 'rec', 'long'].includes(c.k) && easyF < 0.6) {
        const dv = A.reg && A.reg.b > 0 && c.hr ? (c.hr - z[1].hi) / A.reg.b : null, dp0 = dv > 0 ? 1000 / (rm.v - dv) - 1000 / rm.v : null, dp = dp0 >= 5 ? dp0 : null; // 5 sn/km altı öneri anlamsız
        add('Bölge', 0.9, 'Kolay olması gereken bir koşuydu ama sürenin yalnız ' + pctS(easyF) + ' kadarı kolay bölgede (Z1–Z2) geçti' + (srgX ? ' (kısa hızlanmalar hariç)' : '') + ', gerisi Z3 ve üstünde.' + (dp ? ' Kolay bölgede kalmak için tempoyu kilometrede yaklaşık ' + r0(dp) + ' saniye yavaşlatman yeterdi.' : ' Nabzını biraz daha aşağıda tutmak bu koşuyu gerçekten kolay yapardı.'), 'warn', () => { const t = G('kosu.bolge.sert', { p: yz(easyF), s: dp && r0(dp) }, dp ? 0 : 1); return srgX ? t : t.replace(' (kısa hızlanmalar hariç)', ''); }, 'gece');
      } else { const zi = zt.indexOf(Math.max(...zt)), P0 = x => '%' + r0(x * 100); const zn = z[zi].name.replace(/^(Z\S+) (.+)$/, (m, a, b) => a + ' (' + b.toLocaleLowerCase('tr') + ')');
        add('Bölge', 0.35, zi >= 3 ? 'Sürenin ' + P0(hardF) + ' kadarı Z4 ve üstünde geçti, en çok da ' + zn + ' bölgesinde (' + P0(zp[zi] / 100) + '); kolay bölgede ' + P0(easyP) + '.' : zi <= 1 ? (easyP >= 1 ? 'Koşunun tamamı kolay bölgede (Z1–Z2) geçti' : 'Sürenin ' + P0(easyP) + ' kadarı kolay bölgede (Z1–Z2) geçti') + (hardF >= 0.05 ? '; Z4 ve üstünde ' + P0(hardF) + '.' : '.') : 'Sürenin çoğu ' + zn + ' bölgesinde geçti (' + P0(zp[zi] / 100) + '); kolay bölgede ' + P0(easyP) + ', Z4 ve üstünde ' + P0(hardF) + '.', undefined, () => G('kosu.bolge.dagilim', { p4: yz(hardF), pk: yz(easyP), z: z[zi].name.split(' ')[0], pz: yz(zp[zi] / 100) }, zi >= 3 ? 3 : zi > 1 ? 4 : hardF < 0.05 ? easyP >= 1 ? 0 : KIM === 'gece' && !hardF ? 5 : 2 : easyP >= 1 ? 1 : 2), 'gece'); }
    }
    // 3) model beklentisi
    if (c.measured && r.time >= 600 && !isInt(A, c, r) && A.reg && pulseAt(A,rm.v,r.wx?.temperature)!=null) { // birkaç dakikalık kayıtta nabız daha yükseliyor: ortalaması modele kıyaslanmaz
      const { gap, off } = gapEff(A, r.t);
      const T0 = r.wx && Number.isFinite(r.wx.temperature) ? r.wx.temperature : null, exp = pulseAt(A,rm.v,T0) + off, d = c.hr - exp;
      const gT = Math.abs(off) >= 0.5 ? ' (' + gap + ' gün koşmamanın sende yaptığı ' + num1(Math.abs(off)) + ' atımlık ' + (off > 0 ? 'artış' : 'düşüş') + ' bunun içinde)' : '', far = r0(Math.abs(r0(c.hr) - r0(exp))), bk = 'Bu tempoda kişisel modelin ' + r0(exp) + ' nabız bekliyordu' + gT, Yb = q => () => BIR(G('kosu.beklenen.' + q, { n0: r0(exp), n1: r0(c.hr), m: far }), gT && G('kosu.beklenen.ara', { g: gap, m: num1(Math.abs(off)) }));
      if (d <= -MODEL_D) add('Model', 0.75, bk + '; ortalama nabzın ' + r0(c.hr) + ' oldu, yani ' + far + ' atım daha düşük. Ya iyi dinlenmiştin ya da formun yükseliyor.', 'good', Yb('iyi'));
      else if (d >= MODEL_D) add('Model', 0.75, bk + '; ortalama nabzın ' + r0(c.hr) + ' oldu, yani ' + far + ' atım daha yüksek. Yorgunluk, kısa uyku, sıvı eksikliği ya da başlayan bir hastalık olabilir. Tek seferse önemsiz, tekrarlarsa birkaç gün kolay git.', 'warn', Yb('kotu'));
      else add('Model', 0.25, 'Nabzın bu tempo için beklenen düzeydeydi: ortalama ' + r0(c.hr) + ', kişisel modelin beklentisi ' + r0(exp) + gT + '.', undefined, Yb('normal'));
    }
    // 3a) koşu içi olaylar: nabız sapması (sebep tahmini bağlamdan), hızlanma, duruş
    if (E && E.ev.length) {
      const mm = t => Math.floor(t / 60), kmT = x => x != null ? ' (' + num1(x / 1000) + ' km)' : '', dur = t => t >= 90 ? Math.round(t / 60) + ' dakika' : Math.round(t) + ' saniye', cap = x => x[0].toLocaleUpperCase('tr') + x.slice(1);
      const Tw = r.wx && Number.isFinite(r.wx.temperature) ? r.wx.temperature : null, wet = !!(r.wx && ((r.wx.precip || 0) >= 0.2 || (r.wx.rain12 || 0) >= 1));
      // sebep: kesin bilinemez; tempo düşüşü, başlangıcın aniliği, hava ve yağıştan en olası bir ya da iki tanesi
      // 3 dakikadan uzun sapma irkilme sayılmaz (ani stres tepkisi 1–3 dk'da söner): o bölümde güneş, karşı rüzgâr ya da biriken yorgunluk daha olası
      const why = e => { const w = [], lng = e.t1 - e.t0 > 180;
        if (lng) w.push('birkaç dakika süren bu sapma ani bir irkilme için fazla uzun; o bölümde güneş, karşı rüzgâr ya da biriken yorgunluk daha olası');
        else if (e.on != null && e.on <= 30) w.push(wet ? 'nabız birden yükselmiş ve o gün yağış vardı; ayağın suya girmesi ya da ıslanmak en olası sebep' : 'nabız birden yükselmiş; bir irkilme ya da kısa bir stres anına benziyor (araç, köpek, ani bir ses)');
        if (e.dvp != null && e.dvp <= -0.02) w.push('o sırada tempon da biraz düşmüş, yani dikkatin başka yere kaymış olabilir (telefon, yol, biriyle konuşmak)');
        if (Tw != null && Tw <= 5 && wet && !w.length) w.push('soğuk ve ıslak havada üşümek nabzı kısa süre yükseltir');
        if (Tw != null && Tw >= 25) w.push('sıcakta güneşe çıkmak ya da susamak nabzı kısa süre yükseltir, gölgeye girince iner');
        if (!w.length) w.push('koşu dışı bir etkene benziyor; stres ya da dikkat dağılması gibi');
        return w.slice(0, 2).map(x => cap(x) + '.').join(' '); };
      const whyY = e => { const w = [], lng = e.t1 - e.t0 > 180, S = i => G('kosu.olay.sebep', {}, i); // aynı sıra, Atalanta'nın dilinde
        if (lng) w.push(0); else if (e.on != null && e.on <= 30) w.push(wet ? 1 : 2); if (e.dvp != null && e.dvp <= -0.02) w.push(3); if (Tw != null && Tw <= 5 && wet && !w.length) w.push(4); if (Tw != null && Tw >= 25) w.push(5); if (!w.length) w.push(6);
        return w.slice(0, 2).map(S).join(' '); };
      for (const e of E.ev) {
        if (e.k === 'hr') add('Olay', 0.8, mm(e.t0) + '. dakikada' + kmT(e.at) + ' tempo aynıyken nabzın ' + dur(e.t1 - e.t0) + ' boyunca beklenenden ortalama ' + r0(e.dh) + ' atım yüksek seyretti, sonra kendiliğinden indi. ' + why(e), undefined, () => BIR(G('kosu.olay', { dk: mm(e.t0), yer: kmT(e.at), s: dur(e.t1 - e.t0), m: r0(e.dh) }), whyY(e)), 'gece');
        else if (e.k === 'srg') { const easyK = ['easy', 'rec', 'long'].includes(c.k);
          add('Hızlanma', 0.75, mm(e.t0) + '. dakikada' + kmT(e.at) + ' ' + r0(e.d) + ' metre hızlandın (tempo ' + fp(1000 / e.v) + '/km, nabız en çok ' + r0(e.hm) + ').' + (easyK ? ' Kısa sürdüğü için koşunun türünü ve bölge değerlendirmesini değiştirmedi.' : ''), 'good', () => BIR(G('kosu.hizlanma', { dk: mm(e.t0), yer: kmT(e.at), m: r0(e.d), t: fp(1000 / e.v), n: r0(e.hm) }), easyK && G('kosu.hizlanma.kolay'))); }
      }
      const LO = E.ev.filter(e => e.k === 'lo');
      if (LO.length) add('Bant', 0.85, mm(LO[0].t0) + '. dakikadan sonra göğüs bandı cildinle temasını kaybetmiş: tempon değişmediği hâlde nabız ' + r0(Math.min(...LO.map(e => e.lo))) + ' atıma kadar düşük yazılmış, sonra birden yükselmiş. Toplam ' + dur(LO.reduce((a, e) => a + e.t1 - e.t0, 0)) + ' süren bu bölümü tempona uygun nabızla değiştirdim. Koşudan önce bandın elektrotlarını ıslatmak bunu önler.', 'warn', () => G('kosu.bant', { dk: mm(LO[0].t0), n: r0(Math.min(...LO.map(e => e.lo))), s: dur(LO.reduce((a, e) => a + e.t1 - e.t0, 0)) }), 'gece');
      const SP = E.ev.filter(e => e.k === 'stop');
      if (SP.length) { const tot = SP.reduce((a, e) => a + e.t1 - e.t0, 0), lg = SP.reduce((a, e) => e.t1 - e.t0 > a.t1 - a.t0 ? e : a);
        add('Duruş', 0.4, (SP.length === 1 ? mm(lg.t0) + '. dakikada' + kmT(lg.at) + ' ' + dur(lg.t1 - lg.t0) + ' durdun' : SP.length + ' kez durdun, toplam ' + dur(tot) + '; en uzunu ' + mm(lg.t0) + '. dakikada' + kmT(lg.at) + ' ' + dur(lg.t1 - lg.t0)) + '. Trafik ışığı ya da kısa bir bekleme gibi görünüyor.', undefined, () => G('kosu.durus', { n: SP.length, t: dur(tot), dk: mm(lg.t0), yer: kmT(lg.at), s: dur(lg.t1 - lg.t0) }, SP.length === 1 ? 0 : 1)); }
      // nasıl ayıklandığı tek yerde: olay cümleleri yalnız ne olduğunu ve olası sebebi söyler (runNote bunu olayların ardına ekler)
      const h0 = A.perf[r.id] && (A.perf[r.id].hrBad || A.perf[r.id].hr0), chg = h0 && Math.abs(h0 - c.hr) >= 0.5, hasS = E.ev.some(e => e.k === 'srg');
      const vOut = A.runs.some(x => x.id === r.id && x.v0 != null); // hızlanma modelden gerçekten ayıklandı mı (D.dec)
      const sS = 'hızlanma antrenman yüküne sayıldı' + (vOut ? ' ama kişisel modeline girmedi.' : '.');
      if (chg || hasS) add('Temiz', 0.5, (chg ? 'Hesaplarda bu anları saymadım; ortalama nabzın ' + r0(h0) + ' yerine ' + r0(c.hr) + ' alındı' + (hasS ? '; ' + sS : '.') : cap(sS)) + (chg || vOut ? ' Böyle anlar modelini bozmaz: koşu sırasında rahatça hızlanabilir, gerektiğinde durabilirsin.' : ''), undefined, () => BIR(chg && G('kosu.temiz', { n0: r0(h0), n1: r0(c.hr) }, 0), hasS && G('kosu.temiz', {}, vOut ? 1 : 2), (chg || vOut) && G('kosu.temiz', {}, 3)));
    }
    // 3b) koşudan önceki gece ve o sabah (Intervals.icu)
    const W0 = A.rec && A.rec.at ? A.rec.at(lday(r.t)) : null;
    if (W0 && (W0.sl != null || W0.rdev != null)) {
      const bad = [W0.sl != null && W0.sl < SLEEP_LOW ? 'önceki gece ' + hm(W0.sl) + ' uyumuşsun' : null, W0.rdev != null && W0.rdev >= 4 ? 'o sabah dinlenik nabzın normalinden ' + r0(W0.rdev) + ' atım yüksekti' : null].filter(Boolean);
      const md = out.find(i => i.k === 'Model');
      if (bad.length) { const t = bad.join(', '); add('Öncesi', md && md.tone === 'warn' ? 0.7 : 0.45, t[0].toLocaleUpperCase('tr') + t.slice(1) + '. ' + (md && md.tone === 'warn' ? 'Nabzın beklenenden yüksek çıkmasında bunun payı olabilir.' : md ? 'Buna rağmen nabzın beklenen düzeydeydi.' : 'Böyle günlerde aynı tempo daha ağır gelebilir.'), 'warn', () => { const ne = bad.length === 2 ? 2 : W0.sl != null && W0.sl < SLEEP_LOW ? 1 : 0, i = md ? md.tone === 'warn' ? 0 : 1 : 2; return KIM === 'gelisim' ? onceSay(A, W0, ne, i) : G('kosu.once.kotu', { u: ne ? SA(W0.sl) : '', m: r0(W0.rdev || 0) }, i + (ne === 2 ? 3 : 0)); }, W0.sl != null && W0.sl < SLEEP_LOW ? 'uyku' : 'gece'); }
      else add('Öncesi', 0.2, 'Koşuya dinlenmiş girdin' + (W0.sl != null ? ': önceki gece ' + hm(W0.sl) + ' uyumuşsun' : '') + (W0.rdev != null ? (W0.sl != null ? ', dinlenik nabzın da normaldi' : ': dinlenik nabzın normaldi') : '') + '.', undefined, () => G('kosu.once.iyi', { u: W0.sl != null && SA(W0.sl) }, KIM === 'gelisim' ? W0.sl == null ? 1 : W0.rdev == null ? 2 : 0 : KIM === 'uyku' && W0.rdev == null ? 1 : 0), W0.sl == null ? 'gece' : 'uyku');
    }
    // 4) nabız kayması
    if (dec && !dec.x) add('Kayma', 0.6, kaymaSay(dec, (k, d, i) => KAYMA_SOZ[k][i ?? 0].replace(/\{(\w+)\}/g, (_, q) => d[q])), sicakKos(dec) ? undefined : KAY.seviye(dec) ? 'warn' : 'good', () => kaymaSay(dec, (k, d, i) => NOT.soyle(lday(r.t), 'gelisim', 'uzun.kosu.' + k, d, i))); // sıra koşunun gününden: art arda bakılan koşular aynı sözü taşımasın
    // 5) tempo dağılımı
    if (full.length >= 4 && !brk && c.k !== 'prog' && c.k !== 'int') {
      const h = Math.floor(full.length / 2), p1 = full.slice(0, h).reduce((a, x) => a + x.pace, 0) / h, p2 = full.slice(-h).reduce((a, x) => a + x.pace, 0) / h, d = p2 - p1;
      const m = full.reduce((a, x) => a + x.pace, 0) / full.length, sd = Math.sqrt(full.reduce((a, x) => a + (x.pace - m) ** 2, 0) / full.length);
      if (d <= -0.02 * p1) add('Tempo', 0.55, 'İkinci yarıyı kilometrede ' + r0(-d) + ' saniye daha hızlı koştun; enerjini iyi dağıttın.', 'good', () => G('kosu.tempo.hizlandi', { s: r0(-d) }));
      else if (d >= 0.03 * p1) add('Tempo', 0.6, 'İkinci yarıda kilometrede ' + r0(d) + ' saniye yavaşladın (ilk yarı ' + fp(p1) + ', ikinci yarı ' + fp(p2) + '). Başlangıcı biraz daha sakin almak koşunun tamamını hızlandırır.', 'warn', () => G('kosu.tempo.yavasladi', { s: r0(d), t1: fp(p1), t2: fp(p2) }));
      else { const pf = full.map(x => x.pace); add('Tempo', 0.3, 'Tempoyu dengeli tuttun: tam kilometrelerin ' + fp(Math.min(...pf)) + '–' + fp(Math.max(...pf)) + ' arasında kaldı (koşunun ortalaması ' + fp(r.time / r.dist * 1000) + ').', undefined, () => G('kosu.tempo.dengeli', { t1: fp(Math.min(...pf)), t2: fp(Math.max(...pf)), t: fp(r.time / r.dist * 1000) })); out.at(-1).duz = true; }
    }
    if (full.length >= 3 && !iv) { const T = out.find(x => x.k === 'Tempo' && x.duz), f = full.reduce((a, x) => x.pace < a.pace ? x : a), sl = full.reduce((a, x) => x.pace > a.pace ? x : a); const pt = sp.find(x => x.len < 900 && x.len >= 100 && x.pace < f.pace), K = { k1: f.km, t1: fp(f.pace), k2: sl.km, t2: fp(sl.pace), t: fp(r.time / r.dist * 1000) }, son = pt ? ' Sondaki ' + r0(pt.len) + ' m\'lik parça ' + fp(pt.pace) + ' ile daha hızlıydı ama tam kilometre olmadığı için sayılmadı.' : '', sonY = () => pt && G('kosu.km.son', { m: r0(pt.len), t: fp(pt.pace) });
      // dengeli koşuda en hızlı ve en yavaş kilometre tempo cümlesinin içinde söylenir
      if (T) T.t = yeni(A) ? BIR(G('kosu.tempo.dengeli.km', K), sonY()) : T.t + ' En hızlısı ' + f.km + '. km, en yavaşı ' + sl.km + '. km.' + son;
      else add('Km', 0.3, 'En hızlı kilometren ' + f.km + '. km (' + fp(f.pace) + '), en yavaşı ' + sl.km + '. km (' + fp(sl.pace) + ').' + son, undefined, () => BIR(G('kosu.km', K), sonY())); }
    // 6) adım
    const cs = sp.filter(x => x.cad);
    if (cs.length >= 4 && !iv) { const n = Math.max(1, Math.floor(cs.length / 3)), c1 = cs.slice(0, n).reduce((a, x) => a + x.cad, 0) / n, c2 = cs.slice(-n).reduce((a, x) => a + x.cad, 0) / n;
      if (c2 - c1 >= 3) add('Adım', 0.3, 'Hızlandıkça adım frekansın da arttı (dakikada ' + r0(c1) + ' adımdan ' + r0(c2) + ' adıma); hızı yalnız adım boyuyla değil, frekansla da artırıyorsun.', undefined, () => G('adim.kosu', { c0: r0(c1), c1: r0(c2) }, 0));
      else if (c1 - c2 >= 3 && !brk) add('Adım', 0.45, 'Sona doğru adım frekansın düştü (dakikada ' + r0(c1) + ' adımdan ' + r0(c2) + ' adıma); bu bir yorgunluk belirtisi. Son kilometrelerde kısa ve sık adım atmayı düşün.', 'warn', () => G('adim.kosu', { c0: r0(c1), c1: r0(c2) }, 1)); }
    // 7) en iyi eforlar
    const pb = A.perf[r.id] && A.perf[r.id].be;
    if (pb) { let best = null; for (const k in pb) { const d = RM.DIST[k]; if (!d || d < 1000) continue; const prev = bestEfforts(A.runs, A.perf, 0, r.t - 1).find(e => e.k === k); const x = prev ? pb[k] / prev.s - 1 : null; if (x != null && (!best || x < best.x)) best = { k, d, x, s: pb[k], prev: prev.s }; }
      const nm = k => INC.AD[k], RK = INC.rekorlar(A.runs, A.perf, r), on = INC.onde(RK);
      if (best && best.x < 0) { const cok = RK.filter(x => x.o && x.k !== best.k && x.d >= 1000).map(x => nm(x.k)), lis = cok.length > 1 ? cok.slice(0, -1).join(', ') + ' ve ' + cok.at(-1) : cok[0];
        add('Rekor', 0.95, 'Yeni ' + nm(best.k) + ' rekoru: ' + fmtT(best.s) + '. Önceki en iyin ' + fmtT(best.prev) + ' idi.' + (lis ? ' Aynı koşuda ' + lis + (cok.length > 1 ? ' rekorların da yenilendi.' : ' rekorun da yenilendi.') : ''), 'good', () => BIR(G('rekor.yeni', { n: nm(best.k), t: fmtT(best.s), t0: fmtT(best.prev) }, 1), lis && G('rekor.cok', { l: lis }, cok.length > 1 ? 1 : 0))); }
      else if (best && best.x === 0) add('Rekor', 0.85, nm(best.k) + ' rekorunu tekrarladın. ' + fmtT(best.s) + '.', 'good', () => G('rekor.tekrar', { n: nm(best.k), t: fmtT(best.s) }));
      else if (on && on.sira <= 3 && on.fark > 0) add('Rekor', 0.72, 'Bu, en hızlı ' + on.sira + '. ' + INC.senin(on.k) + ': ' + fmtT(on.s) + '. Rekorun ' + fmtT(on.en.s) + '.', 'good', () => G('rekor.sira', { i: on.sira, n: INC.senin(on.k), t: fmtT(on.s), t0: fmtT(on.en.s), f: durS(on.fark) }));
      else if (best && best.x <= 0.03) add('Rekor', 0.5, 'Bu koşudaki ' + nm(best.k) + ' süren ' + fmtT(best.s) + '; rekorunun yalnız ' + pctS(best.x) + ' gerisinde.', undefined, () => G('rekor.yakin', { n: nm(best.k), t: fmtT(best.s), p: yz(Math.max(best.x, 0.01)) })); }
    // 7b) kadans, verimlilik ve güç: koşunun kendi değerleri, önceki koşularla karşılaştırılarak
    if (!iv && !brk) { const K = INC.kadans(A, rm); if (K && K.bek != null) { const d = { c0: r0(K.bek), c1: r0(K.c) }, e = K.tempo ? 'Bu tempoda genelde dakikada ' : 'Genelde dakikada ';
        if (d.c0 === d.c1 || !K.fark) add('Kadans', 0.2, e + d.c0 + ' adım atarsın; bu koşuda ' + d.c1 + ' attın, yani adımın olağandı.', undefined, () => G('adim.kiyas', d, 0));
        else add('Kadans', 0.52, e + d.c0 + ' adım atarsın; bu koşuda ' + d.c1 + ' attın. ' + (K.d > 0 ? 'Adımların daha kısa ve sıktı.' : 'Adımların daha uzun ve seyrekti; yorgunken sık görülür.'), undefined, () => G('adim.kiyas', d, K.d > 0 ? 1 : 2)); } }
    { const E1 = iv || brk ? null : INC.verim(A, r), iyi = out.some(i => i.k === 'Model' && i.tone === 'good'); if (E1 && E1.ort) { const d = { h: r0(E1.hr), t: fp(1000 / E1.v), t0: fp(1000 / E1.ort) };
        if (E1.en) add('Verim', iyi ? 0.45 : 0.6, 'Son üç ayın en verimli koşusu: ' + d.h + ' nabza çevrilince tempon ' + d.t + '/km ediyor. Bu sürede olağan değerin ' + d.t0 + '/km.', 'good', () => G('verim.kosu', d, 0));
        else if (d.t === d.t0) add('Verim', 0.22, 'Bu koşu ' + d.h + ' nabza çevrilince ' + d.t + '/km ediyor; son üç aydaki olağan değerin de bu.', undefined, () => G('verim.kosu', d, 1));
        else add('Verim', 0.22, 'Bu koşu ' + d.h + ' nabza çevrilince ' + d.t + '/km ediyor; son üç aydaki olağan değerin ' + d.t0 + '/km.', undefined, () => G('verim.kosu', d, E1.v > E1.ort ? 2 : 3)); } }
    const GU = INC.guc(s, ctx.kg, r.wx && Number.isFinite(r.wx.temperature) ? r.wx.temperature : undefined), gEsik = GU && !GU.olculen && A.mlss ? GU.ort / INC.watt(A.mlss, 0, ctx.kg) : null;
    // Gücün anlamı: kişinin kendi bölge güçleri (gucTrend). İnterval ve yarım kalan koşuda ortalama bir şey anlatmaz
    const GT = GU && !GU.olculen && !iv && !brk ? gucTrend(A, ctx.kg) : null, gB = GT && GT.olcek ? Math.max(0, GT.olcek.slice(1, 5).filter(x => GU.ort >= x).length) : null, gAd = gB == null ? null : ['toparlanma', 'kolay koşu', 'tempo koşusu', 'eşik altı', 'eşik üstü'][gB];
    if (GU && !iv && !brk) add('Güç', 0.24, 'Ortalama gücün ' + (GU.olculen ? '' : 'tahminen ') + r0(GU.ort) + ' watt' + (gAd ? '; bu sende ' + gAd + ' düzeyinde bir güç.' : '.'), undefined, () => G('guc.kosu', { w: r0(GU.ort), d: gAd }, GU.olculen ? 2 : gAd ? 0 : 1));
    // Aynı türden koşularla kıyas: tempo tempoyla, interval tekrarları benzer süreli tekrarlarla. Kolay ve uzun koşuda hız bir ölçü değildir, söylenmez
    { const km = INC.KUME[c.k], kc = A.kc ||= {}, v = iv && iv.sum, sv = v && INC.seriIv(A, r, v), q = v ? sv.yakin && sv.olcu.p : km === 'tempo' && !brk ? INC.seri(A, r, 'tempo', x => INC.KUME[(kc[x.id] ??= classify(x, A)).k] === 'tempo') : null, d = q && q.ort && q.y ? Math.round(q.ort) - Math.round(q.y) : 0;
      if (Math.abs(d) >= 5) add('Seri', 0.34, (v ? 'Tekrarların, süresi buna yakın önceki ' + q.n + ' interval koşunun' : 'Bu koşu, önceki ' + q.n + ' tempo koşunun') + ' ortalamasından kilometrede ' + Math.abs(d) + ' saniye ' + (d > 0 ? 'hızlı.' : 'yavaş.'), d > 0 ? 'good' : undefined, () => G(v ? 'tur.tekrar' : 'tur.tempo', { n: q.n, s: Math.abs(d) }, d > 0 ? 0 : 1)); }
    if (c.k === 'race' || (c.f >= 0.95 && r.dist >= 3000 && !iv)) { const v = RM.vdot(r.dist, r.time); if (v > 20 && !(A.V.v && v < 0.9 * A.V.v)) add('VDOT', 0.65, 'Bu koşu tek başına VDOT ' + num1(v) + ' değerinde. Daniels tablosunda bu değerin karşılığı 5K için ' + fmtT(RM.danielsTime(v, 5000)) + ', 10K için ' + fmtT(RM.danielsTime(v, 10000)) + '.' + (A.pred(5000) ? ' Bütün eforlarına bakınca bugünkü 5K tahminin ' + fmtT(A.pred(5000)) + '.' : ''), undefined, () => { const p = A.pred(5000), t = G('rekor.vdot', { v: num1(v), t5: fmtT(RM.danielsTime(v, 5000)), t10: fmtT(RM.danielsTime(v, 10000)), t: p ? fmtT(p) : '' }); return p ? t : t.replace(/ Bütün koşularına .*$/, ''); }); }
    // 8) rüzgâr ve sıcaklık (o saatin hava kaydı: Strava ya da Open-Meteo)
    if (ctx.wind) { const w = ctx.wind; if (Math.abs(w.delta) >= 15) add('Rüzgâr', 0.55, 'O saatin hava kaydına göre ' + w.dirTr + ' ' + r0(w.kmh) + ' km/sa rüzgâr esiyordu; bu rotada sana yaklaşık ' + durS(Math.abs(w.delta)) + (w.delta > 0 ? ' kaybettirdi. Durgun havada süren ' + fmtT(r.time - w.delta) + ' civarında olurdu.' : ' kazandırdı.'), undefined, () => G('kosu.ruzgar', { yon: w.dirTr, h: r0(w.kmh), s: durS(Math.abs(w.delta)), t: fmtT(r.time - w.delta) }, w.delta > 0 ? 0 : 1), 'hoca'); else add('Rüzgâr', 0.15, 'Rüzgârın süreye etkisi küçüktü (' + r0(Math.abs(w.delta)) + ' saniye).', undefined, () => G('kosu.ruzgar', { s: r0(Math.abs(w.delta)) }, KIM === 'hoca' && !r0(w.delta) ? 3 : 2), 'hoca'); }
    if (r.wx && Number.isFinite(r.wx.temperature)) { const T0 = r.wx.temperature; if (T0 >= 24) add('Sıcaklık', 0.5, 'Hava ' + T0.toFixed(0) + ' °C idi' + (A.regT && A.regT.c > 0.1 ? '; geçmiş koşularına göre bu sıcaklıkta nabzın, 15 °C\'dekinden yaklaşık ' + r0(A.regT.c * (T0 - 15)) + ' atım yüksek olur.' : '. Sıcakta aynı tempo nabzı daha çok yükseltir; böyle günlerde tempoya değil nabza bakarak koş.'), undefined, () => { const m = A.regT && A.regT.c > 0.1 ? r0(A.regT.c * (T0 - 15)) : 0; return G('kosu.sicak', { c: r0(T0), m }, m ? 0 : 1); }, 'hoca'); else if (T0 <= 4) add('Sıcaklık', 0.3, 'Hava ' + T0.toFixed(0) + ' °C idi; böyle soğukta ısınmayı uzatmak kas sakatlığı riskini azaltır.', undefined, () => G('kosu.soguk', { c: r0(T0) }), 'hoca'); }
    // 9) yük
    if  (c.hr) { const tr = A.loadOf(r), av = A.recent.map(A.loadOf).filter(Boolean); const m = av.length ? av.reduce((a, b) => a + b, 0) / av.length : null;
      add('Yük', m && Math.abs(tr / m - 1) > 0.4 ? 0.45 : 0.2, 'Bu koşunun antrenman yükü ' + r0(tr) + (m ? (Math.abs(tr / m - 1) < 0.1 ? '; son 8 haftadaki ortalama bir koşun kadar.' : '; son 8 haftadaki ortalama koşunun ' + num1(tr / m) + ' katı.') : '.') + ' Ölçü şudur: eşik nabzında bir saat koşmak 100 eder.', undefined, () => BIR(G('kosu.yuk', { y: r0(tr), k: m && num1(tr / m) }, !m ? 2 : Math.abs(tr / m - 1) < 0.1 ? 0 : 1), G('kosu.yuk.olcu')), 'yuk'); }
    return { part: PM ? { id: PM.id, after: r.t > PM.t } : null, kind: c, splits: sp, zt, dec, iv, brk, guc: GU, gEsik, hr: hr || null, ev: E ? E.ev : [], items: out.sort((a, b) => b.s - a.s) };
  }

  // Rüzgâr modelinin kendi verinle sınaması: nabzın "beklediği" süreden sapma (kalıntı) ile modelin rüzgâr etkisi karşılaştırılır.
  // Model doğruysa eğim ≈ 1. Kalıntı gürültüsü rüzgâr etkisinden çok büyükse test sonuçsuz kalır (dürüstçe söylenir).
  function windCheck(A, polyOf, mass) {
    const pts = [];
    for (const r of A.withHr) {
      if (r.t < A.now - 365 * DAY || !r.wx || !Number.isFinite(r.wx.wind_speed) || RM.compassDeg(r.wx.wind_direction) == null || !A.reg) continue;
      const p = polyOf(r.id); if (!p || p.length < 3) continue;
      const hr = A.perf[r.id].hr, T0 = Number.isFinite(r.wx.temperature) ? r.wx.temperature : 15;
      const vx = A.regT ? (hr - A.regT.a - A.regT.c * T0) / A.regT.b : (hr - A.reg.a) / A.reg.b; if (!(vx > 1.5)) continue;
      const w = RM.windRoute(RM.scaledPath(p,r.dist), { windFrom: RM.compassDeg(r.wx.wind_direction), u10: r.wx.wind_speed, T: T0, pace: r.time / r.dist * 1000, mass, z0: 0.1 });
      pts.push([w.delta, r.time - r.dist / vx]);
    }
    if (pts.length < 8) return { n: pts.length };
    const m = a => a.reduce((s, x) => s + x, 0) / a.length, res = pts.map(p => p[1]), mr = m(res);
    const sd = Math.sqrt(m(res.map(x => (x - mr) ** 2))), eff = m(pts.map(p => Math.abs(p[0]))), fit = RM.linreg(pts.map(p => p[0]), res);
    const mae0 = m(res.map(x => Math.abs(x - mr))), adj = pts.map(p => p[1] - p[0]), ma = m(adj), mae1 = m(adj.map(x => Math.abs(x - ma)));
    return { n: pts.length, eff, sd, slope: fit && fit.b, gain: 1 - mae1 / mae0 };
  }

  // Ara verme (detraining). Aynı submaksimal tempoda nabız: 14 günde +11 atım (Houmard ve ark. 1992), 2–4 haftada +%11 (Coyle 1986).
  const LIT = { hr: d => 0.11 * (1 - Math.exp(-d / 14)) };
  // Ara verme kartı: hangi değer kaç gün koşmayınca değişir. [g, y, r] gün: g'ye kadar kayıp beklenmez, y'de azalma ölçülmüş, r'de belirgin.
  // Yüzde yazılmaz: ölçümler az sayıda, çoğu çok koşan sporcudan; iki ölçümün arası bilinmiyor.
  // pv: kısa süreli antrenmanın plazma artışı 6 günde sıfırlandı (Mujika ve Padilla 2001 derlemesi), 10 günde −%5 (Thompson 1984), 14 günde −%5 (Houmard 1992),
  //   2–4 haftada −%12 (Coyle 1986). Her gün koşanda kan hacmi ilk 2 günde azalabilir (aynı derleme). hr: 7 günde fark yok (Kennesaw tezi, n = 9), 14 günde +11 atım.
  // vo2: 10 günde değişmedi (Cullinane 1986), 14 günde −%4,7, 56 günde −%16 (Coyle 1984). enz: 6 günde −%5, 10–14 günde −%25–29 (McCoy 1994, Houmard), 56 günde −%40.
  const ARA = { pv: [6, 12, 21], hr: [7, 14, 28], vo2: [10, 14, 56], enz: [5, 10, 56] };
  // Koşudan sonraki artış yalnız sert (VO2max'ın ~%85'i) koşudan sonra ölçüldü: 24 saatte +%4 ile +%10, 48 saatte +%7 (Gillen 1991, Nelson 2023, Gorini Pereira 2024);
  // aynı iş kolay tempoda yapılınca değişmedi (Gorini Pereira 2024). Maratonun 2. günü +%16 (Schmidt 1989). İlk saatlerde terle kaybedilen sıvı yerine gelir.
  const ARTIS = 48, TERLE = 3; // saat
  function araEtki(A, now) {
    const last = A.runs.at(-1), bit = r => (now - r.t - r.time * 1000) / 36e5, h = Math.max(0, bit(last)), n = h / 24, g = Math.floor(n); // süre koşunun bitişinden: takvim günü gece yarısını aşan koşuda 48 saatten 3 güne atlıyordu
    const zor = r => { const c = classify(mainOf(A, r), A), T = session(A, r).time; return T >= 150 * 60 || T >= 16 * 60 && (isQ(c) || c.f >= 0.95); };
    const evre0 = h < TERLE ? 'yeni' : A.runs.some(r => bit(r) <= ARTIS && zor(r)) ? 'artis' : null;
    const Z = { ...ARA }, pg = A.perWeek >= 5 ? 2 : Math.max(ARA.pv[0], Math.min(usualGap(A) || 0, 9)); // olağan aran kadar koşmamak senin için kayıp değil
    Z.pv = [pg, ...ARA.pv.slice(1)];
    // nabız satırı kişisel: ara ile nabız arasındaki bağ belirginse renkler kendi eğrinden, verindeki en uzun aradan sonrası araştırmalardan
    const G = gapEff(A, now), D = G.DT, sen = !!(D && D.sig && G.gap <= D.maxGap); // kişisel ölçüm takvim günüyle kuruldu, burada da öyle okunur
    if (sen) { const b = D.fit.b * G.k, z = [1, MODEL_D, 10].map((x, i) => { const q = b > 0 ? D.gMed * Math.exp(x / b) : Infinity; return q <= D.maxGap ? q : Math.max(D.maxGap, ARA.hr[i]); }); z[1] = Math.max(z[1], z[0] * 1.5); z[2] = Math.max(z[2], z[1] * 1.5); Z.hr = z; }
    const rows = Object.entries(Z).map(([k, z]) => ({ k, z, lv: n <= z[0] ? 0 : n < z[1] ? 1 : n < z[2] ? 2 : 3 }));
    const evre = evre0 || (n <= pg ? 'tam' : n < 10 ? 'plazma' : n < 14 ? 'kalp' : n < 28 ? 'vo2' : 'uzun');
    return { h, g, n, evre, erken: h < 12 || calDays(now, last.t) < 1, artis: evre0 === 'artis', nabizsiz: !A.hrOf(last), rows, D, G, sen, off: sen ? G.off : null };
  }
  // Ara etkisi: t anında, son koşudan bu yana geçen günün SENİN verindeki nabız etkisi (detraining pers, tipik arana göre).
  // Kişisel eğim belirsizliğe göre sıfıra doğru küçültülür (k = b² / (b² + se²)) ve verindeki en uzun aranın ötesine taşınmaz.
  // Model beklentisi (koşu raporu, son koşu konusu), ara konusu ve Ara verme kartı aynı değeri kullanır.
  function gapEff(A, t) {
    const DT = A._dt !== undefined ? A._dt : (A._dt = detraining(A)), prv = A.runs.filter(x => x.t < t - 36e5).pop(), gap = prv ? Math.max(1, calDays(t, prv.t)) : null;
    const k = DT && DT.fit && DT.se ? DT.fit.b ** 2 / (DT.fit.b ** 2 + DT.se ** 2) : 0;
    return { gap, k, DT, off: gap && k && gap<=DT.maxGap ? DT.pers(Math.min(gap, DT.maxGap)) * k : 0 };
  }
  // Kişisel ölçüm: her koşunun nabzı, tüm geçmişte kurulan nabız ~ hız (+ sıcaklık) modelinden ne kadar sapıyor;
  // bu sapma aradan önceki son koşuların (≤ 60 gün, en çok 5) sapmasıyla kıyaslanır. Yavaş fitness kayması böylece düşer.
  // Fark, aradaki gün sayısının logaritmasına regresyonla bağlanır.
  function detraining(A) {
    const rs = A.withHr; if (rs.length < 15) return null;
    const hr = r => A.perf[r.id].hr, tw = rs.filter(r => r.wx && Number.isFinite(r.wx.temperature));
    const fT = tw.length >= 20 ? RM.linreg2(tw.map(r => r.v), tw.map(r => r.wx.temperature), tw.map(hr)) : null, f = fT && fT.b > 0 ? fT : RM.linreg(rs.map(r => r.v), rs.map(hr));
    if (!f || !(f.b > 0)) return null;
    const Tm = fT ? mean(tw.map(r => r.wx.temperature)) : 0;
    const res = rs.map(r => hr(r) - f.a - f.b * r.v - (fT === f ? f.c * (r.wx && Number.isFinite(r.wx.temperature) ? r.wx.temperature : Tm) : 0));
    const all = A.runs, pts = []; let j = 0;
    for (let i = 1; i < rs.length; i++) {
      const r = rs[i]; while (j + 1 < all.length && all[j + 1].t < r.t) j++;
      const prev = all[j]; if (!prev || prev.t >= r.t) continue;
      const base = []; for (let k = i - 1; k >= 0 && base.length < 5 && r.t - rs[k].t <= 60 * DAY; k--) base.push(res[k]);
      if (base.length < 2) continue;
      const gap = Math.max(1, calDays(r.t, prev.t));
      pts.push({ id: r.id, t: r.t, gap, d: res[i] - mean(base) });
    }
    if (pts.length < 12) return null;
    const x = pts.map(p => Math.log(p.gap)), y = pts.map(p => p.d), fit = RM.linreg(x, y);
    const n = pts.length, mx = mean(x), sxx = x.reduce((s, v) => s + (v - mx) ** 2, 0);
    const se = fit && sxx ? Math.sqrt(y.reduce((s, v, i) => s + (v - fit.a - fit.b * x[i]) ** 2, 0) / Math.max(1, n - 2) / sxx) : null;
    const gs = pts.map(p => p.gap).sort((a, b) => a - b), gMed = gs[Math.floor(gs.length / 2)];
    const B = [[1, 3], [4, 6], [7, 13], [14, 27], [28, 999]].map(([a, b]) => { const q = pts.filter(p => p.gap >= a && p.gap <= b); return { a, b, n: q.length, d: q.length ? mean(q.map(p => p.d)) : null }; });
    const last = all[all.length - 1], now = calDays(A.now, last.t), hrE = 0.875 * A.lthr;
    const pers = g => fit ? fit.b * (Math.log(Math.max(1, g)) - Math.log(gMed)) : 0; // tipik arana göre ek nabız
    const lit = g => (LIT.hr(g) - LIT.hr(gMed)) * hrE;
    return { fitT: fT === f, pts, fit, se, sig: se ? Math.abs(fit.b / se) >= 2 : false, gMed, B, now, pers, lit, perDbl: fit ? fit.b * Math.LN2 : null, hrE, bpmPerMs: f.b, maxGap: gs[gs.length - 1] };
  }

  // Her koşudan VO2max (Runalyze'ın "efektif VO2max" fikri, kişisel modelle): koşunun hızı, kişisel nabız–hız eğimiyle
  // eşik nabzına (LTHR) taşınır; o hız Daniels'ta VO2max'ın %88'i sayılır (T temposu). Genel %HRmax→%VO2max formülü (Swain 1994)
  // yerine kişisel eğim: sentetik koşucularda genel formül 3–5 puan sapıyordu. Kişisel düzeltme katsayısı: yarış benzeri eforların
  // VDOT'u ÷ aynı koşuların ham değeri (medyan, 0,8–1,2). Son 30 günün ortalaması "form VO2max".
  function effVO2(A) {
    if (!A.reg || !(A.reg.b > 5)) return null;
    const raw = r => { const hr = A.perf[r.id].hr; if (hr < 0.75 * A.lthr) return null; const vT = r.v + (A.lthr - hr) / A.reg.b; return vT > 1.5 ? RM.vo2(vT * 60) / 0.88 : null; };
    const pts = A.withHr.map(r => ({ r, x: raw(r) })).filter(p => p.x); if (pts.length < 8) return null;
    const cal = A.race.map(e => { const p = pts.find(q => q.r.id === e.id); return p ? vdotOf(e) / p.x : null; }).filter(Boolean).sort((a, b) => a - b);
    const k = cal.length ? RM.clamp(cal[Math.floor(cal.length / 2)], 0.8, 1.2) : 1;
    const series = pts.map(p => ({ t: p.r.t, id: p.r.id, v: p.x * k })), rec = series.filter(x => x.t > A.now - 30 * DAY), prev = series.filter(x => x.t > A.now - 60 * DAY && x.t <= A.now - 30 * DAY);
    return { series, k, nCal: cal.length, n: pts.length, now: rec.length ? mean(rec.map(x => x.v)) : null, nNow: rec.length, prev: prev.length ? mean(prev.map(x => x.v)) : null };
  }
  // Model beklentisinin ay ay değişimi: her ay sonunda yalnız o güne kadarki veriyle (analyze ile aynı havuz: son 180 gün, azsa 365)
  // nabız ~ hız + sıcaklık modeli kurulur; Z2/Z3/Z4 orta nabzına BUGÜN karşılık gelen sabit tempolarda o modelin beklediği nabız.
  // Sıcaklık sabit (koşularının medyanı) tutulur, yoksa yaz ayları form kaybı gibi görünür. Sıcaklık verisi azsa yalnız hız.
  function hrTrend(A, months = 12) {
    const rs = A.withHr.filter(r=>A.prefs?.modelSport?r.sport===A.prefs.modelSport:!['TrailRun','VirtualRun'].includes(r.sport)); if (!A.lthr || rs.length < 6) return null;
    const hr = r => A.perf[r.id].hr, tOf = r => r.wx && Number.isFinite(r.wx.temperature) ? r.wx.temperature : null;
    const ts = rs.map(tOf).filter(x => x != null).sort((a, b) => a - b), Tref = A.regT ? A.Tref : ts.length >= 8 ? Math.round(ts[ts.length >> 1]) : null;
    const fitAt = end => {
      let p = rs.filter(r => r.t <= end && r.t > end - 180 * DAY); if (p.length < 10) p = rs.filter(r => r.t <= end && r.t > end - 365 * DAY);
      if (p.length < 6) return null;
      const w = Tref != null ? p.filter(r => tOf(r) != null) : [], f2 = w.length >= 8 ? RM.linreg2(w.map(r => r.v), w.map(tOf), w.map(hr)) : null;
      if (f2 && f2.b > 5) return { a: f2.a + f2.c * Tref, b: f2.b, n: p.length, T: true };
      const f = RM.linreg(p.map(r => r.v), p.map(hr)); return f && f.b > 5 ? { a: f.a, b: f.b, n: p.length, T: false } : null;
    };
    const d = new Date(A.now), rows = [];
    for (let i = months - 1; i >= 0; i--) { const t = i ? new Date(d.getFullYear(), d.getMonth() - i + 1, 1,4).getTime() - 1 : A.now; rows.push({ t: i ? t - 4 * 36e5 : t, f: fitAt(t) }); } // ay 04:00'te biter; t biten ayın içinde kalsın, yoksa ekranda bir sonraki ayın adı yazıyordu
    const cur = rows.filter(r => r.f).pop(); if (!cur) return null;
    const zones = RM.hrZones(A.lthr).slice(1, 4).map(z => { const mid = (z.lo + z.hi) / 2; return { name: z.name.split(' ')[0], lo: z.lo, hi: z.hi, mid, v: (cur.f.T && !A.regT ? null : vAtHr(A, mid)) || (mid - cur.f.a) / cur.f.b }; }).filter(z => z.v > 1.2);
    if (!zones.length) return null;
    // en çok koştuğun bölge (son 90 günün ortalama nabızları, koşu süresiyle ağırlıklı; altı ilk, üstü son bölgeye sayılır): antrenör bunu konuşur, kart bununla açılır.
    // Koşu sayısıyla sayınca iki bölge eşitken tek koşu bölgeyi değiştiriyordu (17 Ara "Z4", 20 Ara "Z2").
    const cnt = zones.map(() => 0); for (const r of rs.filter(r => r.t > A.now - 90 * DAY)) { const h = hr(r), k = zones.findIndex((z,i)=>h<[RM.EASY_MAX,.95,1][i]*A.lthr); cnt[k < 0 ? zones.length - 1 : k] += r.time / 60; }
    return { Tref, zones, main: cnt.indexOf(Math.max(...cnt)), cnt, rows: rows.map(r => ({ t: r.t, f: r.f, n: r.f ? r.f.n : 0, T:  r.f ? r.f.T : null, hr: zones.map(z => r.f ? r.f.a + r.f.b * z.v : null) })) };
  }
  const trendOf = A => A._ht !== undefined ? A._ht : (A._ht = hrTrend(A));
  // Bölgelere göre güç: aynı nabızda kaç watt ürettiği. Nabız, hrTrend'in aylık modelleriyle hıza, hız düz yolda güce çevrilir. Kilo bütün aylarda bugünkü: değişen yalnız form olsun.
  // olcek: bugünkü modelde bölge sınırlarının gücü (Z2, Z3, Z4, Z5 başı ve ölçeğin iki ucu); tek koşunun gücü bununla okunur.
  function gucTrend(A, kg) {
    const H = trendOf(A); if (!H || !(kg > 30)) return null;
    const son = H.rows.filter(r => r.f).pop().f, z = RM.hrZones(A.lthr), w = (f, h) => { const v = (h - f.a) / f.b; return v > 1.2 ? INC.watt(v, 0, kg) : null; };
    const zones = z.slice(1, 5).map((x, i) => ({ name: 'Z' + (i + 2), lo: x.lo, hi: x.hi, mid: (x.lo + x.hi) / 2, w: w(son, (x.lo + x.hi) / 2), v: ((x.lo + x.hi) / 2 - son.a) / son.b })), olcek = [0.75, 0.85, RM.EASY_MAX, 0.95, 1, 1.07].map(k => w(son, k * A.lthr));
    if (zones.some(x => !x.w)) return null;
    return { kg, zones, main: H.main, at: h => w(son, h), olcek: olcek.slice(1).every(Boolean) ? [olcek[0] || olcek[1] * 0.8, ...olcek.slice(1)] : null, rows: H.rows.map(r => ({ t: r.t, w: zones.map(x => r.f ? w(r.f, x.mid) : null) })) };
  }
  // Seçilen bölgede bir yılın ve son üç ayın değişimi; söz arayüzde ve raporda
  function gucTrendSay(G, k) {
    const ok = G && G.rows.filter(r => r.w[k] != null); if (!ok || ok.length < 2) return null;
    const a = ok[0], b = ok.at(-1); return { a, b, w0: r0(a.w[k]), w1: r0(b.w[k]), d: r0(b.w[k]) - r0(a.w[k]), ay: new Date(a.t).toLocaleDateString('tr-TR', { month: 'long' }).toLocaleLowerCase('tr') };
  }
  // Verimlilik (Kerem, 26 Ara): metre/atım kalbin büyüklüğüne ve nabız aralığına bağlı olduğu için kişiler arasında kıyaslanamaz.
  // Karvonen: nabız aralığının %75'inde kişisel modelin verdiği hız ÷ aynı paydaki dünya düzeyi hız (RM.STD.vFair; harf statın puanından). Eşik nabzı ölçüt alınmaz: aralıktaki yeri
  // kişiden kişiye değişir ve burada zaten tempodan hesaplanır. Aylara bugünkü aynı nabız sorulur (hrTrend modeli), koşuların kolay ya da sert geçmesi karışmaz.
  function fairEf(A) {
    const v = A.vFair, hr = A.hrFair, H = v && trendOf(A); if (!v) return null;
    const rows = H ? H.rows.filter(r => r.f).map(r => ({ t: r.t, v: (hr - r.f.a) / r.f.b })).filter(r => r.v > 1.2) : [];
    return { hr, v, rows, d: rows.length ? rows.at(-1).v / rows[0].v - 1 : null };
  }
  // Bir bölgenin model beklentisi yorumu: 12 ay ve son ~3 ay değişimi, en düşük ay, o tempodaki koşu sayısı. Tek paragraf olarak
  // okunsun diye cümleler birbirine bağlanır; aynı şeyi iki kez söylemez (12 ay da 3 ay da değişmediyse 3 ay cümlesi yok).
  // Analiz kartı bunu yazar; antrenör notu ve gözlemler aynı sayıları (d3, d12) kullanır. Ay adları cümle içinde küçük harf.
  function hrTrendSay(A, k) {
    const H = trendOf(A); if (!H || !H.zones[k]) return null;
    const z = H.zones[k], ok = H.rows.filter(r => r.hr[k] != null); if (ok.length < 2 || ok.at(-1) !== H.rows.at(-1)) return null;
    const yNow = new Date(A.now).getFullYear(), mon = t => new Date(t).toLocaleDateString('tr-TR', new Date(t).getFullYear() === yNow ? { month: 'long' } : { month: 'long', year: 'numeric' }).toLocaleLowerCase('tr');
    const a = ok[0], b = ok[ok.length - 1], m3 = H.rows[H.rows.length - 4] && H.rows[H.rows.length - 4].hr[k] != null ? H.rows[H.rows.length - 4] : null;
    const d12 = b.hr[k] - a.hr[k], d3 = m3 ? b.hr[k] - m3.hr[k] : null, low = ok.reduce((m, r) => r.hr[k] < m.hr[k] ? r : m, ok[0]);
    const near = A.withHr.filter(r => r.t > A.now - 180 * DAY && Math.abs(r.v / z.v - 1) <= 0.05).length; // bu tempoya ±%5 yakın koşular
    // yazılan farklar yazılan (yuvarlanmış) sayıların farkı: "170, bugün 162; 8 atım" tutarlı kalsın
    const pace = fmtPace(1000 / z.v) + '/km', L = [], dd = (x, y) => r0(x) - r0(y), D12 = dd(b.hr[k], a.hr[k]), D3 = m3 ? dd(b.hr[k], m3.hr[k]) : 0;
    L.push(z.name + ' temposunda (' + pace + ') nabzın ' + mon(a.t) + ' sonunda ' + r0(a.hr[k]) + ' olurdu, bugün ' + r0(b.hr[k]) + ' olur; ' +
      (Math.abs(d12) < 2 ? 'bu tempoda formun yerinde.' : D12 < 0 ? 'aynı tempoyu artık ' + -D12 + ' atım daha düşük nabızla koşuyorsun.' : 'aynı tempo artık ' + D12 + ' atım daha yüksek nabız istiyor.'));
    if (m3 && ok.length > 4) {
      if (Math.abs(d3) >= 2) L.push(Math.abs(d12) >= 2 && Math.sign(d3) === Math.sign(d12) && Math.abs(d3) >= 0.6 * Math.abs(d12) && Math.abs(D3) <= Math.abs(D12) ? 'Bunun ' + Math.abs(D3) + ' atımı ' + mon(m3.t) + ' sonundan bu yana oldu.' : 'Nabzın ' + mon(m3.t) + ' sonundan bu yana ise ' + Math.abs(D3) + ' atım ' + (D3 < 0 ? 'düştü.' : 'yükseldi.'));
      else if (Math.abs(d12) >= 2) L.push('Son üç ayda ise yerinde saydı; değişim daha önceki aylarda geldi.');
    }
    if (low !== b && !(low === m3 && Math.abs(d3) >= 2) && r0(low.hr[k]) < r0(a.hr[k]) && dd(b.hr[k], low.hr[k]) >= 2) L.push('En iyi olduğun zaman ' + mon(low.t) + ' sonuydu: o gün aynı tempoda nabzın ' + r0(low.hr[k]) + ' olurdu, bugünkünden ' + dd(b.hr[k], low.hr[k]) + ' atım düşük.');
    if (near < 3) L.push('Son altı ayda bu tempoya yakın ' + (near ? 'yalnız ' + near + ' koşun var' : 'hiç koşun yok') + '; buradaki sayılar başka tempolardaki koşularından tahmin edildi, o yüzden daha az kesin.');
    const why = ['Z2 aerobik tabanını gösterir: burada nabzın düşmesi kalbin her atımda daha çok kan pompaladığı anlamına gelir.', 'Z3 tempo koşularının bölgesidir: burada nabzın düşmesi tempolu koşuların sana daha hafif geldiğini gösterir.', 'Z4 eşik temposunun hemen altıdır: burada nabzın düşmesi eşik temponun hızlandığını gösterir.'][['Z2', 'Z3', 'Z4'].indexOf(z.name)] || '';
    if (yeni(A)) {
      const G = (q, d, i) => N(A, 'gelisim', 'kart.' + q, d, i), dus3 = Math.abs(d3) >= 2, pay = dus3 && Math.abs(d12) >= 2 && Math.sign(d3) === Math.sign(d12) && Math.abs(d3) >= 0.6 * Math.abs(d12) && Math.abs(D3) <= Math.abs(D12);
      return { z, k, d12, d3, a, b, m3, low, near, mon, pace, why: G('anlam', {}, Math.max(0, ['Z2', 'Z3', 'Z4'].indexOf(z.name))), text: [
        G(Math.abs(d12) < 2 ? 'ayni' : D12 < 0 ? 'iyi' : 'kotu', { bolge: z.name, tempo: fmtPace(1000 / z.v), ay: mon(a.t), n0: r0(a.hr[k]), n1: r0(b.hr[k]), m: Math.abs(D12) }),
        m3 && ok.length > 4 && (dus3 ? G('uc', { m: Math.abs(D3), ay: mon(m3.t) }, pay ? 0 : D3 < 0 ? 1 : 2) : Math.abs(d12) >= 2 && G('uc', {}, 3)),
        low !== b && !(low === m3 && dus3) && r0(low.hr[k]) < r0(a.hr[k]) && dd(b.hr[k], low.hr[k]) >= 2 && G('eniyi', { ay: mon(low.t), n: r0(low.hr[k]), m: dd(b.hr[k], low.hr[k]) }),
        near < 3 && G('az', { n: near }, near ? 0 : 1)].filter(Boolean) };
    }
    return { z, k, d12, d3, a, b, m3, low, near, mon, pace, text: L, why };
  }
  // Antrenör notu ve gözlemler için tek konu: en çok koştuğun bölgede son ~3 ayın değişimi (anlamlıysa), yoksa 12 ayın.
  function trendTopic(A) {
    const H = trendOf(A); if (!H) return null;
    const S = hrTrendSay(A, H.main); if (!S) return null;
    const most = ({ Z2: 'Rahat temponda', Z3: 'Orta temponda', Z4: 'Eşik temponda' }[S.z.name] || 'En çok koştuğun tempoda') + ' (' + S.pace + ')';
    const use3 = S.d3 != null && Math.abs(S.d3) >= 3, d = use3 ? S.d3 : S.d12; if (!use3 && Math.abs(S.d12) < 4) return null;
    const since = use3 ? S.mon(S.m3.t) + ' sonundan' : S.mon(S.a.t) + ' sonundan', good = d < 0, conf = S.near >= 3 ? 0.8 : 0.5;
    if (yeni(A)) { const G = (q, d, i) => N(A, 'gelisim', 'ay.' + q, d, i), M = G('tempo', { tempo: fmtPace(1000 / S.z.v) }, { Z2: 0, Z3: 1, Z4: 2 }[S.z.name] ?? 3), g = Math.abs(r0(S.b.hr[S.k]) - r0((use3 ? S.m3 : S.a).hr[S.k]));
      return { k: 'Model beklentisi', kim: 'gelisim', s: (use3 ? 0.5 : 0.35) + Math.min(0.25, Math.abs(d) / 20), tone: good ? 'good' : 'warn', conf, v: S.b.hr[S.k], obs: G(good ? 'iyi' : 'kotu', { most: M, since, m: g }), why: '', act: null,
        again: v0 => { const q = r0(S.b.hr[S.k]) - r0(v0), t = G('yine', { most: M, m: Math.abs(q) }, q <= -2 ? 0 : q >= 2 ? 1 : 2); return Math.abs(q) >= 2 ? t : { same: t }; } }; }
    return { k: 'Model beklentisi', s: (use3 ? 0.5 : 0.35) + Math.min(0.25, Math.abs(d) / 20), tone: good ? 'good' : 'warn', conf,
      v: S.b.hr[S.k], again: v0 => { const q = r0(S.b.hr[S.k]) - r0(v0); return q <= -2 ? most + ' nabzın geçen konuştuğumuzdan bu yana ' + -q + ' atım daha düştü.' : q >= 2 ? most + ' nabzın geçen konuştuğumuzdan bu yana ' + q + ' atım daha yükseldi.' : { same: most + ' nabzın geçen konuştuğumuz yerde duruyor.' }; },
      obs: most + ' nabzın ' + since + ' bu yana ' + Math.abs(r0(S.b.hr[S.k]) - r0((use3 ? S.m3 : S.a).hr[S.k])) + ' atım ' + (good ? 'düştü.' : 'yükseldi.'),
      why: good ? 'Tek bir iyi günün işi değil, haftalardır böyle: kalbin aynı işi daha az atımla yapıyor.' : 'Tek bir kötü günün işi değil, haftalardır böyle. Genelde koşular seyrekleşince ya da yorgunluk birikince olur.',
      act: good ? null : 'Koşuları aksatmaz, kolay günleri de gerçekten kolay koşarsan birkaç haftada geri gelir.' };
  }
  // Monotonluk ve zorlanma (Foster 1998): haftalık günlük yükün ortalaması ÷ standart sapması; zorlanma = haftalık yük × monotonluk.
  function monotony(A) {
    const byDay = new Map(); for (const r of A.runs) { const k = dayStart(r.t); byDay.set(k, (byDay.get(k) || 0) + A.loadOf(r)); }
    const d0 = dayStart(A.now), out = [];
    for (let w = 7; w >= 0; w--) {
      const L = []; for (let i = 6; i >= 0; i--) L.push(byDay.get(dayStart(d0 - (w * 7 + i) * DAY + 12 * 36e5)) || 0);
      const m = mean(L), sd = Math.sqrt(mean(L.map(x => (x - m) ** 2))), mono = sd ? m / sd : null;
      out.push({ t: d0 - w * 7 * DAY, load: m * 7, mono, strain: mono ? m * 7 * mono : m > 0 ? null : 0, days: L.filter(Boolean).length, cv: (k => k.length < 3 ? null : Math.sqrt(mean(k.map(x => (x - mean(k)) ** 2))) / mean(k))(L.filter(Boolean)) });
    }
    return out;
  }
  // Yarış hazırlığı: Runalyze'ın "maraton formu" gibi bir antrenör kuralı (bilimsel eşik değil): son 6 haftanın haftalık km'si (2/3)
  // ve son 10 haftanın en uzun 3 koşusunun ortalaması (1/3), yaygın planların zirve hedefleriyle kıyaslanır.
  const READY = [[5000, '5K', 25, 8], [10000, '10K', 35, 12], [21097.5, 'Yarı maraton', 45, 18], [42195, 'Maraton', 65, 30]];
  function readiness(A) {
    const wk = A.runs.filter(r => r.t > A.now - WIN.readyWk * DAY).reduce((s, r) => s + r.dist, 0) / (WIN.readyWk / 7 * 1000);
    const ls = A.runs.filter(r => r.t > A.now - WIN.ready * DAY && !isPart(A, r)).map(r => session(A, r).dist / 1000).sort((a, b) => b - a).slice(0, 3), lg = ls.reduce((a, b) => a + b, 0) / 3; // üçten az koşu varsa eksik olan 0 sayılır: tek uzun koşu hazır göstermesin
    return { wk, lg, rows: READY.map(([d, n, W, L]) => { const a = Math.min(1, wk / W), b = Math.min(1, lg / L); return { d, n, W, L, a, b, p: (2 * a + b) / 3 }; }) };
  }

  // Hedef yarış planı: baz → gelişim → zirve → azaltma. Haftalık km +%8, her 4. hafta toparlanma (−%20),
  // uzun koşu haftada ≤ 1,5 km artar ve (mevcut en uzunun üstünde) haftalık km'nin yarısını geçmez. Kilit antrenman evreye göre değişir.
  function racePlan(A, d, date) {
    const now=A.now, days=calDays(date,now), W=1+Math.round((weekStart(date)-weekStart(now))/(7*DAY));
    if(!Number.isFinite(W)||days<1||days>210)return null;
    const P = { 5000: [35, 12, 1, '5K', '5 × 1 km'], 10000: [45, 15, 1, '10K', '4 × 2 km'], 21097.5: [55, 19, 2, 'yarı maraton', '3 × 3 km'], 42195: [70, 32, 3, 'maraton', '16 km içinde 10 km'] }[d];
    if (!P) return null;
    const LM = limits(A), [peak0, longT, taper, nm, spec] = P, peakKm = Math.min(peak0, longT + (A.wkN - 1) * 10); // antrenör kuralı: uzun koşu + diğer koşular en çok 10'ar km
    const active=weekPlan(A), okPace=raceEvidence(A,d).supported, k0 = active.targetKm; // ilk hafta haftalık planla aynı hedef
    const pace = A.pred(d) ? fmtPace(A.pred(d) / d * 1000) : null, tp = A.mlss ? fmtPace(1000 / A.mlss) : null;
    const build = Math.max(0, W - taper), base = W >= 10 ? Math.round(build / 3) : 0, peak = build >= 6 ? 2 : build >= 3 ? 1 : 0;
    const weeks = []; let km = k0, long = Math.max(8, A.longest);
    for (let i = 0; i < W; i++) {
      const left = W - i, ph = left <= taper ? 'Azaltma' : i < base ? 'Baz' : left <= taper + peak ? 'Zirve' : 'Gelişim', rec = (ph === 'Baz' || ph === 'Gelişim') && i > 0 && (i + 1) % 4 === 0;
      if (ph !== 'Azaltma' && i > 0 && !rec) { km = Math.min(peakKm, km * 1.08); long = Math.min(longT, long + 1.5, long * 1.1); } // tek seans sıçraması: uzun koşu haftada en çok %10
      let wk = rec ? km * 0.8 : km, lg = rec ? long * 0.8 : long;
      if (ph === 'Azaltma') { wk = km * (left === 1 ? 0.5 : 0.7); lg = left === 1 ? 0 : long * 0.6; }
      if (left > 1) lg = Math.min(lg, Math.max(wk * 0.5, A.longest), wk);
      const runs = A.wkN; // seçilen haftalık koşu sayısı
      const HY = yeni(A) && ((k, i) => N(A, 'hoca', 'yaris.' + k, {}, i));
      const key = HY && left === 1 ? HY('hafta', 0) : HY && ph === 'Azaltma' ? '15 dk ısınma + 3 × 1 km yarış temposunda' + (pace ? ' (' + pace + '/km)' : '') + '. ' + HY('hafta', 1) : HY && rec ? HY('hafta', 2) : left === 1 ? 'Yarış haftası. Son iki gün dinlen veya kısa, kolay bir koşu seç.'
        : ph === 'Azaltma' ? '15 dk ısınma + 3 × 1 km yarış temposunda' + (pace ? ' (' + pace + '/km)' : '') + '. Hacim düşük, yoğunluk korunur.'
        : rec ? 'Toparlanma haftası: kalite yok, kolay koşu + 6 × 20 sn hızlanma.'
        : ph === 'Baz' ? (i % 2 ? '8 × 45 sn yokuş çıkışı, inişte yavaş koşu.' : 'Kolay koşu sonunda 6 × 20 sn hızlanma.')
        : ph === 'Gelişim' ? (i % 2 ? '2 × 12 dk eşik' : '3 × 8 dk eşik') + (tp ? ' (' + tp + '/km)' : '') + ', aralarda 2–3 dk yavaş koşu.'
        : spec + ' ' + nm + ' temposunda' + (pace ? ' (' + pace + '/km)' : '') + '.';
      const targetKm=i===0?k0:Math.floor(wk*10)/10;
      const sessions=i===0?active.n:Math.min(runs,Math.max(1,Math.floor(targetKm/3)));
      const longKm=i===0?active.ses.find(s=>s.k==='long'&&!s.opt)?.km||0:
        sessions<2||left===1||targetKm<6?0:Math.floor(Math.min(lg,targetKm-3*(sessions-1))*10)/10;
      const room=(targetKm-longKm)/Math.max(1,sessions-(longKm?1:0));
      const minKm=ph==='Zirve'?({5000:10,10000:13,21097.5:15,42195:20})[d]:ph==='Azaltma'?8:10;
      const baseText=ph==='Baz'||rec||left===1?key:
        room>=minKm&&okPace&&active.minutes&&active.minutes*room>=50?key+(HY?' '+HY('not',0):' Isınma ve soğuma ayrılan mesafenin içinde kalmalı.'):HY?HY('not',1):'Kolay koşular. Ayrıntılı tekrar planını o haftanın güncel hacmiyle belirleyeceğim.';
      const firstKey=!LM.hard?HY?HY('not',2)+' '+cap1(LM.why.join(' ve '))+'.':'Bu hafta yalnız kolay koşu. '+LM.why.join('. ')+'.':
        active.ses.filter(x=>!x.done&&!x.opt).map(x=>x.text).join(' ')||(HY?HY('not',3):'Bu hafta ek seans yok.');
      weeks.push({i:i+1,t:active.ws+i*7*DAY,ph,targetKm,km:Math.round(targetKm)||targetKm,long:longKm,runs,sessions,key:i===0?firstKey:baseText,rec});
    }
    return { W, days, weeks, nm, pred: A.pred(d), k0 };
  }

  // ---- Koşucu profili: karakterin görünüşü ve antrenörün dili buradan beslenir ----
  // Lif eğilimi biyopsi değildir: antrenman uyarımının (son 12 haftanın zaman ağırlıklı yoğunluğu) ve varsa hız rezervinin
  // (yarış benzeri eforlarda mesafe ikiye katlandıkça VDOT kaybı) bileşimi. 0 = dayanıklılık (tip I) yönü, 1 = güç (tip II) yönü.
  // Dayanıklılık antrenmanı kas liflerini oksidatif yöne, yoğun antrenman glikolitik/güç yönüne iter (Wilson ve ark. 2012).
  const median = a => { const b = a.slice().sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : null; };
  // Kadans, tek kaynak: son 20 koşunun (adım verisi olan) ortancası; prev = ondan önceki 20 koşunun ortancası (değişim için en az 10 koşu)
  function cadence(A) { const c = A.runs.filter(r => r.cad > 120).map(r => r.cad), now = c.slice(-20), pr = c.slice(-40, -20); return { now: median(now), prev: pr.length >= 10 ? median(pr) : null, n: now.length }; }
  function profile(A, dec = A.dec || {}) {
    const now = A.now, r84 = A.runs.filter(r => r.t > now - WIN.prof * DAY), M = mixOf(r84, A.measuredHr || A.hrOf, A.lthr), mix = M ? 0.5 * M[1] + M[2] : null;
    const train = mix == null ? null : RM.clamp((mix - 0.1) / 0.5, 0, 1);
    const loss = A.slope != null ? -A.slope * Math.LN2 : null, spd = loss == null ? null : RM.clamp(loss / 3, 0, 1);
    const ft = train == null ? spd : spd == null ? train : 0.8 * train + 0.2 * spd;
    // nabız kayması: son 180 günün ≥ 40 dk koşularında tempo, yokuş, rüzgâr ve sıcak ayrılınca kalan (analyze)
    const dl = A.runs.filter(r => r.t > now - 180 * DAY && dec[r.id] && dec[r.id].s).map(r => ({ r, p: dec[r.id].p, f: A.hrOf(r) / A.lthr }));
    const decN = A.runs.filter(r => r.t > now - 180 * DAY && r.time >= 2400 && (dec[r.id] === 0 || dec[r.id] && 'ky' in dec[r.id])).length; // yeniden okunmayı bekleyen eski kayıt sayılmaz
    const drift = dl.length ? { med: median(dl.map(x => x.p)), n: dl.length, list: dl, hard: median(dl.filter(x => x.f >= 0.9).map(x => x.p)) } : null;
    const cr = A.runs.filter(r => r.cad > 120).slice(-20), cad = cadence(A).now, stride = cr.length ? median(cr.map(r => r.v / (r.cad / 60))) : null;
    const last = A.runs[A.runs.length - 1], gap = last ? calDays(now, last.t) : 99, tsb = A.formAt(now).form;
    const st = Object.fromEntries(A.stats.map(s => [s.key, s.score]));
    let cls;
    // sınıf metni yoğunluk dağılımının gerçek payını söyler (Antrenör'deki yoğunluk kartıyla aynı tanım, pencere: son 12 hafta)
    const wk = WIN.prof / 7, pE = M ? Math.round(M[0] * 100) : null, pMH = M ? 100 - pE : null, mixTxt = M ? 'Son ' + wk + ' haftada koşu süresinin %' + pMH + '\'' + sfx(pMH) + ' orta ve sert, %' + pE + '\'' + sfx(pE) + ' kolay' : 'Son ' + wk + ' haftada nabızlı koşu yok';
    const cy = (o, i) => yeni(A) ? { ...o, why: i == null ? N(A, 'gelisim', 'karakter.donen', { g: gap }) : N(A, 'gelisim', 'karakter.pay', { w: wk, p1: pMH, p2: pE }, M ? 0 : 1) + ' ' + N(A, 'gelisim', 'karakter.ad', {}, i) } : o;
    if (gap >= 14) cls = { k: 'donus', name: 'Geri Dönen', why: gap + ' gündür koşmuyorsun. İlk koşularını kolay tut.' }, cls = cy(cls);
    else if (ft != null && ft >= 0.6) cls = (st.spd || 0) >= (st.thr || 0) + 3 ? cy({ k: 'hiz', name: '5K Avcısı', why: mixTxt + '. En güçlü yanın kısa mesafe hızı.' }, 0) : cy({ k: 'esik', name: 'Eşik Avcısı', why: mixTxt + '. Tempoyu uzun süre taşıyabiliyorsun.' }, 1);
    else if (ft != null && ft <= 0.35) cls = cy({ k: 'dizel', name: 'Dizel', why: mixTxt + '. Dizel motor gibi yavaş ısınır ama uzun süre gidersin.' }, 2);
    else cls = cy({ k: 'denge', name: 'Dengeli', why: mixTxt + '. Kolay ve sert koşuların dengede; hıza da uzun mesafeye de yönelebilirsin.' }, 3);
    return {
      ft, train, spd, loss, mix: M, n84: r84.length, drift, decN, cad, stride, gap, tsb, cls,
      look: { mus: ft ?? 0.5, sp: stride ? RM.clamp((stride - 0.8) / 0.6, 0, 1) : 0.5, cad: cad || 165, stride: stride || 1, fat: RM.clamp(-(tsb + 10) / 25, 0, 1), fade: gap >= 4 ? RM.clamp((gap - 3) / 25, 0, 0.7) : 0, drift: drift ? drift.med : 0, bpm: Math.round(0.85 * A.lthr) }
    };
  }

  // ---- Antrenör notu: yapay zekâ yok; olgular → kurallar → konuşma planı → Türkçe cümle ----
  // Her konu: önem (s), güven (conf), ton (good/warn/info), gözlem (obs), nedeni (why), ne yapmalı (act).
  // Son notlarda söylenen konular geri plana düşer; verilen tavsiyeye uyulup uyulmadığı bir sonraki notta konuşulur.
  const MON = ['Ocak\'taki', 'Şubat\'taki', 'Mart\'taki', 'Nisan\'daki', 'Mayıs\'taki', 'Haziran\'daki', 'Temmuz\'daki', 'Ağustos\'taki', 'Eylül\'deki', 'Ekim\'deki', 'Kasım\'daki', 'Aralık\'taki'];
  function whenTxt(t, now) {
    const cd = calDays(now, t), h = new Date(t).getHours(), part = h < 12 ? 'sabahki' : h < 17 ? 'öğleden sonraki' : h < 21 ? 'akşamki' : 'geceki';
    if (cd === 0) return 'Bugünkü'; if (cd === 1) return 'Dünkü'; if (cd < 7) { const d = dayName(t); return d[0].toLocaleUpperCase('tr') + d.slice(1) + ' ' + part; }
    return new Date(t).getDate() + ' ' + MON[new Date(t).getMonth()];
  }
  const lc1 = s => !s || /^([A-ZÇĞİÖŞÜ]{2}|[0-9"%])/.test(s) ? s : s[0].toLocaleLowerCase('tr') + s.slice(1); // VDOT, 5K, sayı ve tırnakla başlayan cümle olduğu gibi kalır
  // oranı konuşma diline çevirir: 0,22 → "dörtte biri"
  const frac = x => x < 0.08 ? 'çok azı' : x < 0.14 ? 'onda biri' : x < 0.18 ? 'altıda biri' : x < 0.23 ? 'beşte biri' : x < 0.29 ? 'dörtte biri' : x < 0.42 ? 'üçte biri' : x < 0.58 ? 'yarısı' : x < 0.71 ? 'üçte ikisi' : x < 0.86 ? 'dörtte üçü' : 'neredeyse tamamı';
  const dat = n => n + '\'' + sfx(n, true).replace(/[iü]$/, 'e').replace(/[ıu]$/, 'a'); // yönelme: 170'e, 156'ya
  const driftTxt = m => m < 0.005 ? 'neredeyse sıfır' : '%' + num1(m * 100);
  // Günlük sağlık verisinden konular (not ve gözlemler ortak kullanır). Yalnız anlamlı sonuçlar konuşulur.
  // ---------- Benzer iki söz tek sözde ----------
  // Kerem (2 Ocak 2027): "İki cümleyi tekte verebildiğimiz zaman tekte verelim." Saat iki bilgiyi de verdiyse tek söz, birini verdiyse yalnız onun sözü.
  // Yalnız sözler birleşir: konular, puanları ve plan kararları aynı kalır.
  const ikiGun = rt => rt > 3 ? 'üç günden uzun sürede' : (rt === 2 ? 'bir' : 'iki') + ' günde';
  function sertIki(A) { // sert koşudan sonra dinlenik nabız ve HRV; biri eksikse null. Analiz'deki "Koşudan sonra nabız" kartı da bunu söyler
    const R = A.rec || {}, P = R.resp, H = R.hrvResp; if (!P || !H || P.missing || H.missing) return null;
    const p = P.hard.j[1], h = H.hard.j[1], a = P.rt, b = H.rt, up = a > 1, dn = b > 1, sa = Math.max(3, a, b), d = { n: Math.min(p.n, h.n), d: SY(p.m), p: r0(Math.abs(h.m)), g: a === 2 ? 'bir' : 'iki', h: b === 2 ? 'bir' : 'iki', a: sa };
    const [k, i] = !up && !dn ? ['yok', p.m + p.ci <= 2 ? 1 : 0] : !dn ? ['yalniznabiz', a > 3 ? 1 : 0] : !up ? ['yalnizhrv', b > 3 ? 1 : 0] : a > 3 && b > 3 ? ['uzun'] : a > 3 ? ['nabizuzun'] : b > 3 ? ['hrvuzun'] : a === b ? ['kisa'] : ['ayri', a > b ? 0 : 1];
    const nS = 'dinlenik nabzın ortalama ' + num1(p.m) + ' atım yüksek', hS = 'HRV\'n %' + d.p + ' düşük';
    return yeni(A) ? { kim: 'gece', obs: N(A, 'gece', 'sert.iki.' + k, d, i), why: '', act: null } : {
      obs: (up || dn ? 'Sert koşudan sonraki sabah ' + (up && dn ? nS + ', ' + hS + ' çıkıyor; ' + (a === b ? 'ikisi de ' + ikiGun(a) : 'nabzın ' + ikiGun(a) + ', HRV\'n ' + ikiGun(b)) + ' normale dönüyor' : up ? nS + ' çıkıyor ve ' + ikiGun(a) + ' normale dönüyor; HRV\'n belirgin değişmiyor' : hS + ' çıkıyor ve ' + ikiGun(b) + ' normale dönüyor; dinlenik nabzın belirgin değişmiyor') : 'Sert koşulardan sonraki sabah dinlenik nabzın da HRV\'n de normal çıkıyor') + ' (' + d.n + ' koşu).',
      why: up || dn ? 'Sert antrenmandan sonra kalbi yavaşlatan sinir sisteminin toparlanması 24–48 saat sürer (Stanley 2013).' : 'Kalbin tek gecede toparlanıyor; kasların toparlanması daha uzun sürebilir.', act: up || dn ? 'Kalite günlerini en az ' + sa + ' gün arayla koy.' : null };
  }
  // Notta yan yana gelebilecek konular: [konular, söz]. Söz yoksa ilk konunun kendi sözü ötekini de anlatıyordur
  function birlesik(A, L) {
    const R = A.rec || {}, h = R.rhr || {}, H = R.hrv || {}, PF = R.perf || {}, Q = R.dose, HS = R.hrvSleep, has = k => L.some(t => t.k === k), out = [], B = (ks, say) => { const v = ks.filter(has); if (v.length > 1) out.push({ ks: v, say }); };
    const Y = (kim, k, d, i) => ({ kim, obs: N(A, kim, k, d, i), why: '', act: null });
    B(['Toparlanma süresi', 'HRV ve sert koşu'], () => sertIki(A));
    B(['Uyku etkisi', 'Dinlenik nabız etkisi', 'HRV etkisi'], () => {
      const u = has('Uyku etkisi') && PF.sleep, e = has('Dinlenik nabız etkisi') && PF.rhr, v = has('HRV etkisi') && PF.hrv, n = Math.min(...[u, e, v].filter(Boolean).map(x => x.n)), d = { n, u: u && SY(-u.b), e: e && SY(e.b), h: v && SY(-v.b * 10) };
      return yeni(A) ? Y('gece', 'etki.iki.' + (u && e && v ? 'hepsi' : u ? e ? 'uykunabiz' : 'uykuhrv' : 'nabizhrv'), d) : { obs: 'Aynı tempoda koşu nabzın ' + [u && 'bir saat az uyuduğunda ' + num1(-u.b) + ' atım', e && 'dinlenik nabzındaki her atım için ' + num1(e.b) + ' atım', v && 'HRV\'n %10 düşükken ' + num1(-v.b * 10) + ' atım'].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' ve $1') + ' yüksek çıkıyor (' + n + ' koşu).', why: 'Yani uykun ve sabah ölçülerin o günün formunu önceden haber veriyor.', act: 'Böyle günlerde tempo hedefi yerine nabız hedefiyle koş.' };
    });
    B(['Uyku ve nabız', 'Uyku ve HRV'], () => yeni(A) ? Y('uyku', 'not.kalp', { n: Math.min(Q.n, HS.n), b: SY(-Q.b), h: SY(HS.b) }) : { obs: 'Bir saat az uyuduğun gecenin ertesinde dinlenik nabzın ortalama ' + num1(-Q.b) + ' atım yüksek, bir saat fazla uyuduğun gecelerde HRV\'n %' + num1(HS.b) + ' yüksek çıkıyor.', why: 'Uyku süresi ikisini de etkileyen başlıca şeylerden (Reichenberger 2023).', act: null });
    // haftalık nabız ve HRV yalnız aynı yönü gösterirse birleşir; ters yöndeyse iki ayrı bilgidir
    const hafta = haftaIki(A), hk = { obs: hafta && N(A, 'gece', hafta.k, hafta.d, hafta.i), kim: 'gece', why: '', act: null };
    if (H.both) B(['HRV', 'HRV düşüşü', 'Nabız ve HRV', 'Dinlenik nabız'], hafta && yeni(A) ? () => hk : null);
    else if (hafta) B(['HRV', 'Dinlenik nabız'], () => yeni(A) ? hk : { obs: 'Bu hafta dinlenik nabzın normalinin ' + num1(-h.d7) + ' atım altında, HRV\'n ' + (hafta.i ? 'de yükselişte.' : 'de ' + r0(H.r7) + ' ms ile normalinin üstünde.'), why: 'İki ölçü de iyi toparlandığını gösteriyor.', act: null });
    B(['Yük', 'Hacim'], () => { const k = kmIki(A); return k && (yeni(A) ? Y('yuk', 'km.iki', k.d, k.i) : { obs: 'Son 14 günde ' + k.d.k + ' km, son dört haftada ' + k.d.k1 + ' km koştun; ikisi de alıştığının üstünde (önceki en dolu iki haftan ' + k.d.t + ' km, önceki dört haftan ' + k.d.k0 + ' km idi).', why: 'Kalp ve kaslar bu artışa hızlı uyar, tendon ve bağlar daha yavaş.', act: 'Bu yüzden birkaç gün kalite ve uzun koşu koymuyorum; plana fazladan koşu ekleme.' }); });
    return out;
  }
  // haftalık dinlenik nabız ve HRV aynı yöndeyse sözü; değilse null
  function haftaIki(A) {
    const h = A.rec && A.rec.rhr, H = A.rec && A.rec.hrv; if (!h || !H || H.base == null || H.r7 == null || H.drop) return null;
    const d = { d: SY(Math.abs(h.d7)), r: r0(H.r7), b: r0(H.base), lo: r0(H.lo), hi: r0(H.hi) };
    return h.trend === 1 && H.st7 === -1 ? { k: 'hafta.iki.kotu', d } : h.trend === -1 && !h.up && (H.st7 === 1 || H.rise) && !(H.z != null && H.z <= -1) ? { k: 'hafta.iki.iyi', d, i: H.st7 === 1 ? 0 : 1 } : null;
  }
  // iki haftalık ve dört haftalık kilometre aynı yöndeyse sözün sayıları: arttı 0 (Atlas bir şey istediyse 1), azaldı 2
  function kmIki(A) {
    const L = load14(A), km = (a, b) => A.runs.filter(r => r.t > A.now - a * DAY && r.t <= A.now - b * DAY).reduce((s, r) => s + r.dist, 0) / 1000, k1 = km(28, 0), k0 = km(56, 28), c = k0 > 5 && k1 > 0 ? k1 / k0 - 1 : 0;
    const i = L.spike && c >= 0.1 ? istedi(A, 'yuk') ? 1 : 0 : L.kBase > 5 && L.kNow < L.kBase * 0.6 && c <= -0.1 ? 2 : null;
    return i == null ? null : { i, d: { k: r0(L.kNow), t: r0(L.kBase), k0: r0(k0), k1: r0(k1), n: A.wkN } };
  }
  function wTopics(A) {
    const R = A.rec, out = [], T = (k, s, tone, conf, obs, why, act, y) => out.push(y && yeni(A) ? { k, s, tone, conf, ...y() } : { k, s, tone, conf, obs, why, act }); // y: ekip açıkken aynı durumun sözü
    const Y = (kim, k, d, i) => () => ({ kim, obs: N(A, kim, k, d, i), why: '', act: null });
    if (!R) return out;
    const h = R.rhr, sl = R.sleep, RP = R.resp, PF = R.perf, N_ = R.night;
    if (h && h.trend === 1) T('Dinlenik nabız', 0.72, 'warn', 0.8, 'Dinlenik nabzın bir haftadır normalinin ' + num1(h.d7) + ' atım üstünde (bu hafta ' + r0(h.r7) + ', normalde ' + r0(h.base) + ').', 'Tek gecelik yükselme önemsiz; birkaç gün sürünce genelde biriken yorgunluk, az uyku, sıcak ya da başlayan bir hastalık vardır (Buchheit 2014).', 'Bu hafta sert antrenmanı bir iki gün ertele, uykuya öncelik ver.', Y('gece', 'nabiz.hafta', { d: SY(h.d7), r: r0(h.r7), b: r0(h.base) }));
    else if (h && h.trend === -1 && !h.up) T('Dinlenik nabız', 0.4, 'good', 0.75, 'Dinlenik nabzın bu hafta normalinin ' + num1(-h.d7) + ' atım altında.', 'İyi toparlanıyorsun; aerobik gelişim de dinlenik nabzı zamanla düşürür.', null, Y('gece', 'nabiz.dusuk7', { d: SY(-h.d7) }));
    if (sl && sl.avg7 != null && sl.avg7 < SLEEP_LOW) T('Uyku', 0.5 + Math.min(0.3, (SLEEP_LOW - sl.avg7) * 0.3), 'warn', 0.7, 'Son ' + sl.n7 + ' gecede ortalama ' + hm(sl.avg7) + ' uyumuşsun.', 'Uyku eksiği fark edilmeden birikir: bir deneyde iki hafta boyunca gecede 6 saat uyuyanların dikkati, iki gece hiç uyumayanlar kadar bozuldu; üstelik kendileri yorgun hissetmiyordu (Van Dongen 2003).', 'Bu hafta yatışı yarım saat öne çek; sert antrenmanı iyi uyuduğun gecenin ertesine koy.', Y('uyku', 'not.uyku.az', { n: sl.n7, a: SA(sl.avg7) }, istedi(A, 'uyku') ? 1 : 0));
    else if (sl && sl.avg7 >= 7.5) T('Uyku', 0.3, 'good', 0.7, 'Bu hafta uykun iyi: gecede ortalama ' + hm(sl.avg7) + '.', 'Toparlanmanın en ucuz yolu bu.', null, Y('uyku', 'not.uyku.iyi', { a: SA(sl.avg7) }));
    if (RP && !RP.missing && RP.hard.n >= 5 && RP.hard.j[1].n >= 5) {
      const m1 = RP.hard.j[1], up = m1.m - m1.ci > 0, days = RP.rt - 1;
      T('Toparlanma süresi', 0.36, 'info', 0.75, up ? 'Senin verinde sert koşulardan sonra dinlenik nabzın ' + (RP.rt > 3 ? 'üç sabahtan uzun' : days === 1 ? 'yalnız ertesi sabah' : days + ' sabah') + ' yüksek kalıyor (ertesi sabah +' + num1(m1.m) + ' atım, ' + RP.hard.n + ' koşu).' : 'Sert koşulardan sonraki sabah bile nabzın normal çıkıyor (' + RP.hard.n + ' koşu).',
        up ? (days <= 2 ? 'Sert antrenmandan sonra kalbi yavaşlatan sinir sisteminin toparlanması 24–48 saat sürer (Stanley 2013); seninki bu aralıkta.' : 'Araştırmalarda bu süre 24–48 saat (Stanley 2013); seninki daha uzun, sert günleri seyrek tutman doğru.') : 'Toparlanman hızlı; koşuların seni tek gecede toparlanamayacak kadar yormuyor.',
        up ? 'Kalite günlerini en az ' + Math.max(3, RP.rt) + ' gün arayla koy.' : null,
        Y('gece', !up ? m1.m + m1.ci <= 2 ? 'sert.nabiz.kesin' : 'sert.nabiz.yok' : RP.rt > 3 ? 'sert.nabiz.uzun' : 'sert.nabiz.kisa', { n: m1.n, d: SY(m1.m), a: Math.max(3, RP.rt), g: days === 1 ? 'bir gün' : 'iki gün' }));
    }
    if (PF && PF.sleep && PF.sleep.sig && PF.sleep.b < 0) T('Uyku etkisi', 0.5, 'info', 0.75, 'Bir saat az uyuduğun gecenin ertesinde aynı tempoda nabzın ortalama ' + num1(-PF.sleep.b) + ' atım yüksek çıkıyor (' + PF.sleep.n + ' koşu).', 'Uykusuzluktan sonra aynı tempo daha ağır gelir (Fullagar 2015); bunu artık kendi verinde de görüyoruz.', 'Kısa uykudan sonra tempo hedefi yerine nabız hedefiyle koş.', Y('uyku', 'not.etki', { n: PF.sleep.n, b: SY(-PF.sleep.b) }));
    if (PF && PF.rhr && PF.rhr.sig && PF.rhr.b > 0) T('Dinlenik nabız etkisi', 0.45, 'info', 0.75, 'Dinlenik nabzın normalinden yüksek olduğu günlerde koşu nabzın da yüksek çıkıyor: sabahki her 1 atım, koşuya ortalama ' + num1(PF.rhr.b) + ' atım olarak yansıyor (' + PF.rhr.n + ' koşu).', 'Yani dinlenik nabzın o günün formunu önceden haber veriyor.', null, Y('gece', 'etki.nabiz', { n: PF.rhr.n, e: SY(PF.rhr.b) }));
    // HRV konuları (gece ortalaması, elle girilen). Yöntem hrvState'te.
    const Hv = R.hrv, HQ = R.hrvResp, HS = R.hrvSleep;
    if (Hv && Hv.base != null && Hv.r7 != null) {
      const HV = { v: r0(Hv.now), b: r0(Hv.base), r: r0(Hv.r7), lo: r0(Hv.lo), hi: r0(Hv.hi), p: Math.abs(r0(Hv.pct7)) };
      if (Hv.drop) T('HRV düşüşü', Hv.both ? 0.9 : 0.8, 'warn', 0.8, (Hv.drop === 'two' ? 'HRV\'n son iki gecedir normalinin belirgin altında' : 'Bu sabah HRV\'n normalinin çok altında') + ' (' + r0(Hv.now) + ' ms, normalde ' + r0(Hv.base) + ' ms).' + (Hv.both ? ' Dinlenik nabzın da yükselmiş.' : ''),
        'Böyle ani düşüş genelde vücudun toparlanamadığını gösterir: ağır yük, kısa ya da bölünmüş uyku, stres. ' + (Hv.both ? 'HRV düşerken dinlenik nabzın da yükselmesi başlayan bir hastalığın erken işareti olabilir; saat verisinde bu ikili belirtilerden birkaç gün önce görülebiliyor (Mishra 2020; Hirten 2021).' : 'Birkaç gün sürer ve dinlenik nabız da yükselirse başlayan bir hastalık olabilir (Hirten 2021).'),
        Hv.both ? 'Bugün koşma ya da çok hafif yürü; halsizlik, ateş, boğaz ağrısı varsa tamamen dinlen.' : 'Bugün kolay koş ya da dinlen, bu gece erken yat.', Hv.both ? Y('gece', 'hrv.dusus.ikili', HV) : Y('gece', 'hrv.dusus', HV, Hv.drop === 'two' ? 0 : 1));
      else if (Hv.st7 === -1) T('HRV', Hv.both ? 0.86 : 0.78, 'warn', 0.8, 'Son ' + Hv.n7 + ' gecenin HRV ortalaması ' + r0(Hv.r7) + ' ms; normal aralığın ' + r0(Hv.lo) + '–' + r0(Hv.hi) + ' ms.' + (Hv.both ? ' Dinlenik nabzın da yüksek, iki gösterge aynı şeyi söylüyor.' : ''), 'Tek gecenin HRV\'si çok oynar, haftalık ortalaması ise güvenilirdir. Ortalama normal aralığın altına inince vücudun yükü henüz karşılayamıyor demektir; böyle haftalarda kolay koşanlar plana bağlı kalanlardan daha çok gelişti (Javaloyes 2019).' + (Hv.both ? ' HRV düşerken dinlenik nabzın yükselmesi yorgunluğun en net işaretidir (Buchheit 2014).' : ''), 'HRV normal aralığına dönene kadar yalnız kolay koş, uykuya öncelik ver.', Y('gece', 'hrv.hafta', HV, Hv.both ? 2 : gunde(A, 2)));
      else if (Hv.both && h.up) T('Nabız ve HRV', 0.84, 'warn', 0.8, 'Bugün dinlenik nabzın yüksek (' + r0(h.now) + ', normalde ' + r0(h.base) + '), HRV\'n de düşük (' + r0(Hv.now) + ' ms, normalde ' + r0(Hv.base) + ' ms).', 'İkisi de tek başına günden güne oynar; aynı gün birlikte bozulmaları vücudunun bir şeyle uğraştığını gösterir (Buchheit 2014).', 'Bugün kendini zorlama, bu gece erken yat. Halsizlik ya da boğaz ağrısı başlarsa koşma.', Y('gece', 'not.ikisi', { h: r0(h.now), hb: r0(h.base), ...HV }, istedi(A, 'gece') ? 0 : 1));
      else if (Hv.cvUp && Hv.d14 != null && Hv.d14 <= -3) T('HRV dalgalanması', 0.56, 'warn', 0.7, 'HRV\'n son bir haftada her zamankinden çok oynuyor, ortalaması da iki hafta öncesine göre %' + r0(-Hv.d14) + ' düşük.', 'Ortalama düşerken geceden geceye oynamanın artması, yorgunluğun birikmeye başladığının erken işaretidir (Plews 2012).', 'Bu hafta yükü artırma; birkaç gün kolay koş ve HRV\'nin oturmasını bekle.', Y('gece', 'hrv.oynama.dusus', { p: r0(-Hv.d14) }));
      else if (Hv.rise && Hv.st7 !== 1) T('HRV', 0.34, 'good', 0.7, 'HRV\'n son gecelerde yükselişte (' + Hv.rise.map(r0).join(', ') + ' ms; normal aralığın ' + r0(Hv.lo) + '–' + r0(Hv.hi) + ' ms).', 'İyi uyku ve dinlenme HRV\'yi yükseltir; geceden geceye oynamanın artması bu yükselişten, kötü bir işaret değil (Flatt ve Esco 2016).', null, Y('gece', 'hrv.yukselis', { u: Hv.rise.map(r0).join(', ').replace(/, (\d+)$/, ' ve $1') }));
      else if (Hv.st7 === 1) T('HRV', 0.34, 'good', 0.7, 'HRV\'n bu hafta normalinin üstünde: son ' + Hv.n7 + ' gecenin ortalaması ' + r0(Hv.r7) + ' ms, normalde ' + r0(Hv.base) + ' ms.', 'Vücudun yükü rahat karşılıyor; sert antrenman için iyi bir hafta.', null, Y('gece', 'hrv.yuksek7', HV));
      else if (Hv.cvUp) T('HRV dalgalanması', 0.36, 'info', 0.65, 'HRV ortalaman normal ama geceden geceye her zamankinden çok oynuyor.', 'Kısa ya da geç uyku ve stres o gecenin HRV\'sini düşürür; ortalama yerinde kaldıkça sorun değil (Plews 2012).', null, Y('gece', 'hrv.oynama'));
    }
    if (HQ && !HQ.missing && HQ.hard.n >= 5 && HQ.hard.j[1].n >= 5) {
      const m1 = HQ.hard.j[1], dn = m1.m + m1.ci < 0, on = ['', 'ertesi sabah', 'ikinci sabah', 'üçüncü sabah'][HQ.rt];
      T('HRV ve sert koşu', 0.34, 'info', 0.7, dn ? 'Senin verinde sert koşudan sonraki sabah HRV normalinin ortalama %' + r0(-m1.m) + ' altında ve ' + (HQ.rt > 3 ? 'üç sabah sonra bile normale dönmemiş' : on + ' normale dönüyor') + ' (' + HQ.hard.n + ' koşu).' : 'Sert koşulardan sonraki sabah bile HRV\'n normal düzeyde (' + HQ.hard.n + ' koşu).',
        dn ? (HQ.rt <= 3 ? 'Sert antrenmandan sonra kalbi yavaşlatan sinir sisteminin toparlanması 24–48 saat sürer (Stanley 2013); seninki bu aralıkta.' : 'Araştırmalarda bu süre 24–48 saat (Stanley 2013); seninki daha uzun.') : 'Koşuların seni bir gecede toparlanamayacak kadar yormuyor.', dn && HQ.rt >= 3 ? 'Kalite günlerini en az ' + HQ.rt + ' gün arayla koy.' : null,
        Y('gece', !dn ? 'sert.hrv.yok' : HQ.rt > 3 ? 'sert.hrv.uzun' : 'sert.hrv.kisa', { p: r0(Math.abs(m1.m)), n: m1.n, a: Math.max(3, HQ.rt), g: HQ.rt === 2 ? 'bir günde' : 'iki günde' }));
    }
    if (PF && PF.hrv && PF.hrv.sig && PF.hrv.stable !== false && PF.hrv.b < 0) T('HRV etkisi', 0.48, 'info', 0.75, 'HRV\'nin normalinden %10 düşük olduğu sabahlardan sonra aynı tempoda koşu nabzın ortalama ' + num1(-PF.hrv.b * 10) + ' atım yüksek çıkıyor (' + PF.hrv.n + ' koşu).', 'Yani sabahki HRV o günün formunu önceden haber veriyor.', 'HRV\'n düşük olduğu günlerde tempo hedefi yerine nabız hedefiyle koş.', Y('gece', 'etki.hrv', { n: PF.hrv.n, e: SY(-PF.hrv.b * 10) }));
    if (HS && HS.sig && HS.b > 0) T('Uyku ve HRV', 0.3, 'info', 0.65, 'Bir saat fazla uyuduğun gecelerde HRV\'n ortalama %' + num1(HS.b) + ' yüksek çıkıyor (' + HS.n + ' gece).', 'Uyku süresi gece HRV\'sini etkileyen başlıca şeylerden.', null, Y('uyku', 'not.hrv', { b: SY(HS.b), n: HS.n }));
    const E = R.late, Q = R.dose, G = sl && sl.reg;
    if (E && E.sig && E.b <= -5) T('Geç koşu', 0.46, 'warn', 0.75, 'Akşam koşuların bir saat geç bittikçe o gece ortalama ' + r0(-E.b) + ' dakika daha az uyuyorsun (' + E.nE + ' koşu).', 'Dört milyon geceyi izleyen bir çalışmada da geç ve sert koşular uykuyu kısalttı; yatmaya dört saatten fazla kala bitenlerin etkisi yoktu (Leota 2025).', 'Sert koşuları günün erken saatine al; geç kaldığın akşam kolay koş.', Y('uyku', 'not.gec', { n: E.nE, m: r0(-E.b) }));
    if (Q && Q.sig && Q.b < 0) T('Uyku ve nabız', 0.38, 'info', 0.7, 'Bir saat az uyuduğun gecenin ertesinde dinlenik nabzın ortalama ' + num1(-Q.b) + ' atım yüksek çıkıyor (' + Q.n + ' gün).', 'Uykusuz geçen gecelerin yükünü kalp ertesi gün taşıyor; birkaç kısa gece üst üste gelince iki uzun gece bile yetmeyebiliyor (Reichenberger 2023).', null, Y('uyku', 'not.nabiz', { n: Q.n, b: SY(-Q.b) }));
    if (G && G.c >= 2) T('Uyku düzeni', 0.4, 'warn', 0.7, 'Uyku süren geceden geceye ortalama ' + r0(G.sd) + ' dakika oynuyor.', 'Yaşlı yetişkinlerde, uykusu en çok oynayanların kalp hastalığı riski en düzenli uyuyanların iki katından fazla bulundu; toplam süre aynı olsa bile (Huang 2020).', 'Yatış ve kalkış saatini her gün birbirine yaklaştır; hafta sonu en çok bir iki saat fazla uyu.', Y('uyku', 'not.duzen', { m: r0(G.sd) }));
    if (N_ && Math.abs(N_.d) > N_.ci && N_.d < -0.25 && !(E && E.sig && E.b <= -5)) T('Koşu gecesi', 0.42, 'warn', 0.7, 'Koştuğun gecelerde ortalama ' + r0(-N_.d * 60) + ' dakika daha az uyuyorsun (' + N_.nRun + ' koşu gecesi, ' + N_.nRest + ' koşusuz gece).', 'Kolay akşam koşusu uykuyu genelde bozmaz (Stutz 2019); sert koşu yatmaya dört saatten az kala biterse uykuyu geciktirip kısaltabiliyor (Leota 2025).', 'Sert koşuları günün erken saatine al.', Y('uyku', 'not.kosugecesi', { m: r0(-N_.d * 60), n: N_.nRun, n0: N_.nRest }));
    return out;
  }
  // Öğüt boşta kalmasın: takvimdeki sıradaki uygun koşunun adıyla söylenir ("cuma günkü kolay koşuda")
  function nextIn(A, kinds) {
    const NM = { easy: 'kolay koşuda', rec: 'toparlanma koşusunda', long: 'uzun koşuda' }, X = contextOf(A), days = calendar(A, weekPlan(A)).days, i = days.findIndex((d, j) => kinds.includes(d.k) && (j || !X.soft)), x = days[i];
    return (i < 0 || i && serbest(A) ? 'bir dahaki' : i === 0 ? 'bugünkü' : i === 1 ? 'yarınki' : CAL_DOW[x.dow] + ' günkü') + ' ' + NM[x ? x.k : kinds[0]];
  }
  function topics(A, A30, P, ctx) {
    // v: konunun sayısı, again(v0): aynı konu günler sonra yeniden açılınca ne değiştiğini söyleyen cümle (not bunu hafızadaki v ile çağırır)
    const now = A.now, out = [], T = (k, s, tone, conf, obs, why, act, id, y) => { const t = y && yeni(A) ? { k, s, tone, conf, why: '', act: null, id, ...y() } : { k, s, tone, conf, obs, why, act, id }; out.push(t); return t; }; // y: ekip açıkken aynı durumun sözü
    const Y = (kim, k, d, i) => () => ({ kim, obs: N(A, kim, k, d, i) }), H = (k, d, i) => N(A, 'hoca', 'uyum.' + k, d, i);
    let nxE, nxL; const NE = () => cap1(nxE ||= nextIn(A, ['easy', 'rec'])), NL = () => cap1(nxL ||= nextIn(A, ['long']));
    // 5.3 aynı konu için birden çok kalıp: gün sırasına göre döner, art arda iki günde aynı kalıp çıkmaz
    const dI = Math.round(dayStart(now) / DAY), V = (k, arr) => arr[(dI + hash(k) % 7) % arr.length];
    const last = lastRun(A), cd = last ? calDays(now, last.t) : 99, z = RM.hrZones(A.lthr), e2 = easyHi(A);
    // uyum: dünkü/bugünkü tavsiyeye uyuldu mu?
    const sinceD = (t, d) => Math.round((dayStart(t) - d) / DAY); // a.d zaten gün başı: calDays'e verilirse dayStart iki kez uygulanıp bir gün kayıyordu
    const madv = ctx.mem && ctx.mem.adv || [], adv = last && (advOn(madv, last.t) || advOn(madv, dayStart(last.t) - 1)); // koşudan önceki son öneri; o gün uygulama açılmadıysa bir gün öncesininki
    const told = last && (ctx.mem && ctx.mem.judged || []).some(j => j.id === last.id && j.d < dayStart(now)), dv = last && cd <= 2 && !told ? offPlan(A, last, madv, ['Bugün', 'Dün'][cd] || 'Geçen sefer') : null;
    if (dv) { const EP = dv.what === 'hard' && easyPattern(A, madv); Object.assign(T('Uyum', 0.9, EP ? 'warn' : dv.tone, 0.9, dv.obs + (EP ? EP.obs : ''), EP && dv.tone !== 'warn' ? 'Arada bir olsa sorun etmezdim; üst üste gelince kolay günlerin faydası kayboluyor, sert günlere de yorgun giriyorsun.' : dv.why, EP ? EP.act : dv.act, last.id, () => ({ kim: 'hoca', obs: dv.obs + (EP ? EP.obs : ''), why: EP && dv.tone !== 'warn' ? '' : dv.why, act: EP ? EP.act : dv.act })), { dv }); }
    else if (adv && last && cd <= 2 && !told) {
      const c = classify(last, A), easyK = ['easy', 'rec'].includes(adv.kind), ok = easyK ? (c.measured ? !easyOver(A, adv, c.hr) : null) : adv.kind === 'long' ? isL(c) : ['thr', 'int', 'spd'].includes(adv.kind) ? isQ(c) : null;
      const ref = ['Bugün', 'Dün'][sinceD(now, adv.d)] || 'Geçen sefer', typ = CAL_SES_NAME[adv.kind] || lc1(adv.type);
      const S0 = session(A, last), EP = easyPattern(A, ctx.mem.adv);
      // kısa kalite seansı yerine baştan sona yarış eforu: yapılmış sayılır ama yük planlanandan ağır
      if (ok === true && ['thr', 'int', 'spd'].includes(adv.kind) && c.k === 'race') T('Uyum', 0.66, 'info', 0.9, ref + ' ' + typ + ' demiştim; sen ' + num1(S0.dist / 1000) + ' km\'yi baştan sona yarış gibi koştun.', 'Sert gün yapılmış sayılır, ama planladığım kısa tekrarlardan epey ağır oldu; sonraki günlerin kolay geçmesi bu yüzden daha önemli.', null, last.id, () => ({ kim: 'hoca', obs: H('yaris', { ref, tur: typ, km: num1(S0.dist / 1000) }) }));
      else if (ok === true && adv.kind === 'long' && c.measured && easyOver(A, adv, c.hr)) T('Uyum', 0.62, 'warn', 0.85, ref + ' uzun koşuyu tamamladın, mesafe yerinde. Yalnız nabız ortalaman ' + r0(c.hr) + ' çıktı; ben ' + easyCap(A, adv) + ' altını istemiştim.' + (EP ? EP.obs : ''), 'Uzun koşuyu hızlı koşunca yorgunluğu artar, faydası artmaz.', EP ? EP.act : NL() + ' bilerek yavaş başla; nabız ' + acc(e2) + ' geçince yavaşla.', last.id, () => ({ kim: 'hoca', obs: H('uzun.hizli', { ref, n: r0(c.hr), cap: easyCap(A, adv) }, 0) + (EP ? EP.obs : ''), act: EP ? EP.act : H('uzun.hizli', { sonra: NL(), hiyi: acc(e2) }, 1) }));
      else if (ok === true && !c.brk) T('Uyum', 0.7, 'good', 0.9, easyK ? ref + ' kolay koş demiştim, nabzı ' + r0(c.hr) + ' civarında tutmuşsun.' : ref + ' ' + typ + ' demiştim, yapmışsın.', easyK ? (c.hr <= easyCap(A, adv) ? V('Uyum.k', ['Tam istediğim buydu.', 'Kolay gün böyle geçince sert günlere taze girersin.', 'Yormadan süre biriktirmek tam olarak bu.']) : 'Sınırın ' + r0(c.hr - easyCap(A, adv)) + ' atım üstünde ama yeterince kolay geçmiş.') : V('Uyum.q', ['Eline sağlık. Haftanın en değerli koşularından biriydi.', 'Güzel. Planı tutturmak gelişimin yarısı.']), null, last.id, () => ({ kim: 'hoca', obs: easyK ? H('kolay.iyi', { ref, n: r0(c.hr), m: r0(c.hr - easyCap(A, adv)) }, r0(c.hr - easyCap(A, adv)) > 0 ? 3 : gunde(A, 3)) : H('sert.iyi', { ref, tur: typ }) }));
      else if (ok === false) T('Uyum', 0.62, 'warn', 0.85, easyK ? ref + ' kolay koş demiştim ama nabız ' + dat(r0(c.hr)) + ' çıkmış; ben ' + easyCap(A, adv) + ' altını istemiştim.' + (EP ? EP.obs : '') : ref + ' ' + typ + ' demiştim, sen ' + lc1(krun(c)) + ' yaptın.', easyK ? 'Kolay gün kolay geçmeyince sert güne yorgun giriyorsun, ikisi de yarım kalıyor.' : 'Sorun değil; haftanın dengesi bozulmasın yeter.', easyK ? EP ? EP.act : NE() + ' saate değil nabza bak; ' + acc(e2) + ' geçince yavaşla, gerekirse yürü.' : null, last.id, () => easyK ? { kim: 'hoca', obs: H('kolay.hizli', { ref, n: r0(c.hr), cap: easyCap(A, adv) }, 0) + (EP ? EP.obs : ''), act: EP ? EP.act : H('kolay.hizli', { sonra: NE(), hiyi: acc(e2) }, 1) } : { kim: 'hoca', obs: H('baska', { ref, tur: typ, tur2: lc1(krun(c)) }) });
    }
    // son koşu: kişisel nabız modeline göre
    if (last && cd <= 4) {
      const c = classify(last, A), W = whenTxt(last.t, now) + ' koşunda';
      const T0 = last.wx && Number.isFinite(last.wx.temperature) ? last.wx.temperature : null, e0 = c.measured && last.time >= 600 && !isInt(A, c, last) && !(adv && CAL_Q.includes(adv.kind) && adv.d === dayStart(last.t)) ? pulseAt(A, last.v, T0) : null; // koşu incelemesiyle aynı beklenti (pulseAt) ve eşikler
      if (e0 != null) {
        const d = c.hr - e0 - gapEff(A, last.t).off, conf = A.regMAE ? Math.min(0.95, Math.abs(d) / A.regMAE / 2.5) : 0.6;
        const PR = peers(A, last), same = sg => PR && PR.n >= 3 && Math.sign(PR.d) === sg && Math.abs(PR.d) >= 3 ? W + ' nabzın ' + r0(c.hr) + ' çıktı; bu tempoda ve mesafede genelde ' + r0(PR.mid) + ' civarında koşuyordun.' : null;
        const sameY = sg => same(sg) && N(A, 'gelisim', 'son.benzer', { w: W, n: r0(c.hr), o: r0(PR.mid) });
        if (d <= -MODEL_D) T('Son koşu', 0.62, 'good', conf, same(-1) || W + ' nabzın, o tempo için beklediğimden ' + r0(-d) + ' atım düşüktü.', pick(['Ya iyi dinlenmiştin ya da form yükseliyor; ikisi de iyi haber.', 'Aynı hızı daha az atımla taşımak, aerobik motorun büyüdüğünü gösterir.'], last.id), null, last.id, () => ({ kim: 'gelisim', obs: sameY(-1) ? BIR(sameY(-1), N(A, 'gelisim', 'son.iyi', {}, 1)) : N(A, 'gelisim', 'son.iyi', { w: W, m: r0(-d) }, 0) }));
        else if (d >= MODEL_D) T('Son koşu', 0.7, 'warn', conf, same(1) || W + ' nabzın beklediğimden ' + r0(d) + ' atım yüksekti.', 'Tek seferse genelde uyku, sıvı ya da sıcaklıktandır; birkaç gün sürerse yorgunluk birikiyor demektir.', 'Bir dahakinde de böyle çıkarsa araya fazladan bir dinlenme günü koyarız.', last.id, () => { const t = N(A, 'gelisim', 'son.kotu', { w: W, m: r0(d) }), b = sameY(1); return { kim: 'gelisim', obs: b ? b + ' ' + t.replace(/^.+?\. /, '') : t }; });
        else T('Son koşu', 0.3, 'info', 0.8, W + V('Son.o', [' nabzın tam beklediğim yerdeydi.', ' nabzın temponla uyumluydu.']), V('Son.w', ['Sürpriz yok, form yerinde.', 'Yorgunluk izi yok.']), null, last.id, Y('gelisim', 'son.normal', { w: W }));
      }
    }
    if (last && cd <= 2 && A.dec[last.id]?.brk) { const B = brkSay(A, last, A.dec[last.id].brk, whenTxt(last.t, now) + ' koşunda'); T('Son koşu', 0.95, 'warn', 0.9, B.obs, B.why, B.act, last.id, () => ({ kim: 'gelisim', obs: B.obs, why: B.why, act: cd && !B.cok ? null : B.act })); }
    const IV = last && cd <= 2 && A.dec[last.id]?.iv;
    if (IV && !(dv && dv.what === 'reps')) { const q = ivSay(A, IV).note; T('Son koşu', q.tired ? 0.66 : 0.6, q.tone, 0.9, whenTxt(last.t, now) + ' koşunda ' + IV.n + ' tekrarlık bir interval çıkardın.', q.why, q.act, last.id, () => ({ kim: 'gelisim', obs: N(A, 'gelisim', 'son.interval', { w: whenTxt(last.t, now) + ' koşunda', n: IV.n }), why: q.why, act: q.act })); }
    // hafta: pazartesi–çarşamba, geçen haftanın planı (hedef km ve koşu sayısı, aynı weekKm kuralı) ile yapılan
    const WR = weekReview(A); if (WR) T('Hafta', WR.s, WR.tone, 0.9, WR.obs, WR.why, WR.act, undefined, () => ({ kim: 'hoca', obs: WR.obs, why: WR.why, act: WR.act }));
    const SW = statWhy(A, A30); if (SW) T(SW.k, SW.s, SW.tone, SW.conf, SW.obs, SW.why, SW.act, undefined, () => ({ kim: 'gelisim', obs: SW.obs }));
    // his: son koşuya verdiğin efor puanı (1–10, Borg CR-10) nabızla birlikte okunur (Foster 2001 seans eforu)
    const J = A.prefs && A.prefs.journal || {}, jn = last && session(A, last).runs.map(r => J['run' + r.id]).filter(x => x && +x.effort).at(-1), ef = jn && +jn.effort; // efor antrenmanın herhangi bir parçasına girilmiş olabilir
    if (ef && !jn.chat && cd <= 3) {
      const c = classify(last, A), W = whenTxt(last.t, now) + ' koşuna', hard = c.f >= 0.95 || isQ(c) || c.k === 'int', why = WHY[jn.reason];
      if (ef >= 7 && c.measured && !hard) T('His', 0.72, 'warn', 0.8, W + ' ' + ef + ' puan verdin; nabız ortalaman ise ' + r0(c.hr) + ', yani kolay bölgedeydi' + (why ? '. Sebep olarak ' + why[0] + ' yazdın.' : '.'), why ? why[1] : 'Nabız düşükken koşunun zor gelmesi genelde birikmiş yorgunluk, az uyku ya da sıcaktandır. His çoğu zaman nabızdan önce haber verir.', 'Bir dahaki koşuda saate değil hisse göre koş; yine zor gelirse kısa tut.', last.id, Y('beden', 'his.not.zor', { w: W, e: ef, n: r0(c.hr), s: why && why[0] }, why ? 0 : 1));
      else if (ef >= 8 && hard) T('His', why ? 0.62 : 0.4, 'info', 0.8, W + ' ' + ef + ' puan verdin; nabız da sert bir koşu olduğunu söylüyor' + (why ? '. Sebep olarak ' + why[0] + ' yazdın.' : '.'), 'Sert günü sert hissetmen normal. Önemli olan ertesindeki kolay günün gerçekten kolay geçmesi.', why ? why[1] : null, last.id, () => ({ kim: 'beden', obs: N(A, 'beden', 'his.not.sert', { w: W, e: ef }), act: why && !cd ? nedenSoz(A, why) : null })); // sebebin öğüdü koşunun gününde kalır (Kerem, 30 Ara)
      else if (ef <= 4 && c.measured && hard) T('His', 0.55, 'good', 0.7, W + ' yalnız ' + ef + ' puan verdin ama nabız ortalaman ' + r0(c.hr) + ', eşiğe yakın.', 'Sert bir tempoyu rahat hissetmek formun yükseldiğini gösterebilir. Bu sık tekrarlanırsa eşik nabzını yeniden ölçmek gerekir.', null, last.id, Y('beden', 'his.not.rahat', { w: W, e: ef, n: r0(c.hr) }));
      else if (ef <= 4 && c.measured && !hard) T('His', 0.38, 'good', 0.8, W + ' ' + ef + ' puan verdin, nabız da kolay bölgedeydi. His ve nabız aynı şeyi söylüyor.', 'Kolay gün tam olması gerektiği gibi geçmiş.', null, last.id, Y('beden', 'his.not.uyum', { e: ef }));
    }
    // ara (olağan arası 3–4 gün olan için 4. gün haber değil)
    if (cd >= gapAlert(A) && cd < 99) {
      // nabız etkisi kişisel veriden (gapEff, model beklentisiyle aynı); verindeki en uzun aradan uzunsa literatür
      const G = gapEff(A, now), me = G.k>0 && G.DT && cd <= G.DT.maxGap ? G.off : null, small = me != null && me < 1, lit = LIT.hr(cd) * 0.875 * A.lthr;
      const why = (me == null ? 'Bu kadar arada kan hacmi biraz azalır; ilk koşuda nabzın aynı tempoda ' + r0(lit) + ' atım kadar yüksek çıkabilir.' : small ? 'Şimdiye kadar böyle aralar nabzını pek etkilemedi, telaşlanacak bir şey yok.' : 'Önceki aralarına bakınca ilk koşuda nabzın ' + r0(me) + ' atım kadar yüksek çıkabilir; bu geçici.') + (cd >= 14 ? ' İki haftayı geçince VO2max da düşmeye başlıyor.' : '');
      T('Ara', (0.6 + Math.min(0.35, cd / 40)) * (small && cd < 14 ? 0.8 : 1), 'warn', 0.8, cd + ' gündür koşmadın.', why,
        cd >= 14 ? 'Bu hafta sadece kolay koş; ilk koşu 30 dakika yeter, tempoyu gelecek haftaya bırak.' : 'Dönüşü kolay bir koşuyla yap; birkaç günde yerine oturur.', undefined, () => ({ kim: 'yuk', obs: istedi(A, 'yuk') ? N(A, 'yuk', cd >= 14 ? 'ara.not.uzun' : 'ara.not.kisa', { d: cd }, 0) : cd + ' gündür koşmadın.', why: BIR(N(A, 'yuk', 'ara.nabiz', { m: r0(me == null ? lit : me) }, me == null ? 0 : small ? 1 : 2), cd >= 14 && N(A, 'yuk', 'ara.nabiz', {}, 3)) }));
    }
    const es = A.easyShare;
    if (es != null && es < 0.6) T('Yoğunluk', 0.55 + (0.6 - es) * 0.5, 'warn', 0.85, (es < 0.03 ? 'Son iki ayda kolay sayılacak koşun yok denecek kadar az; hemen hepsi orta ya da sert geçmiş.' : (es < 0.5 ? 'Koşularının çoğu fazla hızlı geçiyor.' : 'Kolay koşuların payı hâlâ düşük.') + ' Son iki ayda sürenin ancak ' + frac(es) + ' kolay koşularda geçti.'), V('Yoğunluk.w', ['İyi koşucular sürenin beşte dördünü kolay koşar. Kolay koşu boşa geçen zaman değil; kalp ve kılcal damarlar en çok orada gelişir.', 'Sert günlerin işe yaraması için aradaki günlerin gerçekten kolay olması gerekiyor; hedefimiz sürenin beşte dördü.']), V('Yoğunluk.a', [NE() + ' saate değil nabza bak; ' + acc(e2) + ' geçince yavaşla.', NE() + ' nabız ' + acc(e2) + ' geçerse yavaşla, gerekirse yürü. İlk haftalarda bu sana fazla yavaş gelecek, normal.']), undefined, () => ({ kim: 'yuk', obs: N(A, 'yuk', es < 0.03 ? 'denge.yok' : 'denge.dusuk', { p: yz(es), pi: yzi(es) }), why: N(A, 'yuk', 'denge.neden'), act: N(A, 'yuk', 'denge.nasil', { e: acc(e2) }) })), out.at(-1).v = es, out.at(-1).again = yeni(A) ? v0 => { const q = es - v0, t = N(A, 'yuk', 'denge.yeniden', { x: r0(v0 * 100), y: r0(es * 100), pi: yzi(es) }, q >= 0.03 ? 0 : q <= -0.03 ? 1 : 2); return Math.abs(q) >= 0.03 ? t : { same: t }; } : v0 => es - v0 >= 0.03 ? 'Kolay koşuların payı toparlanıyor: geçen konuştuğumuzda %' + r0(v0 * 100) + ' idi, şimdi %' + r0(es * 100) + '. Böyle devam.' : v0 - es >= 0.03 ? 'Kolay koşuların payı yine düştü: geçen konuştuğumuzda %' + r0(v0 * 100) + ' idi, şimdi %' + r0(es * 100) + '.' : { same: 'Kolay günler konusunda henüz yol alamadık; sürenin hâlâ ancak ' + frac(es) + ' kolay geçiyor.' };
    else if (es != null && es >= 0.75) T('Yoğunluk', 0.3, 'good', 0.85, 'Kolay ve sert koşu dengen yerinde; koşu sürenin ' + frac(es) + ' kolay koşulardan.', V('Yoğunluk.g', ['Sert antrenmanlar bu tabanın üstüne oturuyor.', 'Bu denge, sert günlerden toparlanmanı kolaylaştırıyor.']), null, undefined, Y('yuk', es >= 0.795 ? 'denge.iyi' : 'denge.yakin', { pi: yzi(es) }));
    if (A.perWeek < goal8(A) - 0.5) T('Sıklık', 0.5 + (goal8(A) - A.perWeek) * 0.1, 'warn', 0.9, 'Son sekiz haftada ortalama ' + num1(A.perWeek) + ' koşu yaptın; hedefin haftada ' + num1(goal8(A)) + ' idi.', V('Sıklık.w', ['Vücut iki üç gün içinde yeniden uyarılmazsa kazandığını bırakmaya başlıyor; seyrek ama uzun koşmak bu yüzden daha az işe yarıyor.', 'Aynı mesafeyi daha çok güne yayınca her koşu daha az yorar, gelişim de daha düzenli birikir.']), V('Sıklık.a', ['Bu hafta plandaki ' + A.wkN + ' koşunun hepsini yapmaya çalış; biri yarım saatlik kısa bir kolay koşu olsa da sayılır.', 'Koşuları uzatmak yerine plandaki ' + A.wkN + ' güne yay; kısa bir koşu da sayılır, tempo önemli değil.']), undefined, Y('yuk', 'sik.az', { n: num1(A.perWeek), h: num1(goal8(A)), w: A.wkN })), out.at(-1).v = A.perWeek, out.at(-1).again = yeni(A) ? v0 => { const q = A.perWeek - v0, t = N(A, 'yuk', 'sik.yeniden', { x: num1(v0), y: num1(A.perWeek) }, q >= 0.2 ? 0 : q <= -0.2 ? 1 : 2); return Math.abs(q) >= 0.2 ? t : { same: t }; } : v0 => A.perWeek - v0 >= 0.2 ? 'Daha sık koşmaya başladın: haftalık ortalaman ' + num1(v0) + ' koşudan ' + num1(A.perWeek) + ' koşuya çıktı.' : v0 - A.perWeek >= 0.2 ? 'Koşuların yine seyrekleşti; haftalık ortalaman ' + num1(v0) + ' koşudan ' + num1(A.perWeek) + ' koşuya indi.' : { same: 'Sıklıkta henüz değişen bir şey yok; haftada ortalama ' + num1(A.perWeek) + ' koşudasın.' };
{ const L14 = load14(A); if (L14.spike && !(dv && dv.load)) T('Yük', 0.8, 'warn', 0.85, 'Son 14 günde ' + r0(L14.kNow) + ' km koştun; ondan önceki altı haftada iki haftalık en yüksek toplamın ' + r0(L14.kBase) + ' km idi.', yeni(A) ? 'Toplamın artması tek başına sakatlık habercisi çıkmadı (Frandsen 2025), ama yorgunluk biriktirir.' : 'Kaslar buna çabuk uyar ama tendon ve bağlar daha yavaş; ani artışlar sakatlıkların en sık sebebi.', yeni(A) ? 'Birkaç gün tempoya değil nabza bak.' : 'Bu yüzden birkaç gün kalite ve uzun koşu koymuyorum.', undefined, Y('yuk', 'km.sicrama', { k: r0(L14.kNow), t: r0(L14.kBase) }, istedi(A, 'yuk') ? 2 : gunde(A, 2))); } // limits ile aynı kural (akut/kronik oran sakatlığı öngörmedi, Impellizzeri 2020)
    const km = (a, b2) => A.runs.filter(r => r.t > now - a * DAY && r.t <= now - b2 * DAY).reduce((x, r) => x + r.dist, 0) / 1000, k1 = km(28, 0), k0 = km(56, 28);
    if (k0 > 5 && k1 > 0) { const c = k1 / k0 - 1; if (c >= 0.3) T('Hacim', 0.55, 'warn', 0.9, 'Son dört haftada ' + r0(k1) + ' km koştun; öncekinden ' + pctS(c) + ' fazla.', 'Kalp ve kaslar bu artışa hızlı uyar, tendon ve kemik daha yavaş.', 'Haftalık planı bu artışı taşıyacak kadar kurdum; üstüne fazladan koşu ekleme.', undefined, Y('yuk', 'km.cok', { k0: r0(k0), k1: r0(k1), p: yz(c), n: A.wkN })); else if (c >= 0.12) T('Hacim', 0.35, 'good', 0.9, 'Kilometren acele etmeden artıyor: önceki dört haftada ' + r0(k0) + ' km, son dört haftada ' + r0(k1) + ' km.', 'Vücudun bu artışa rahatça ayak uydurur.', null, undefined, Y('yuk', 'km.artis', { k0: r0(k0), k1: r0(k1), p: yz(c), n: A.wkN })); else if (c <= -0.3) T('Hacim', 0.5, 'warn', 0.9, 'Son dört haftada ' + r0(k1) + ' km koştun; öncekinin ' + pctS(c) + ' altında.', 'Kondisyon bir haftada kaybolmaz ama böyle sürerse yavaş yavaş geriler.', 'Plandaki ' + A.wkN + ' koşuyu aksatmamak düşüşü durdurmaya yeter.', undefined, Y('yuk', 'km.azalma', { k0: r0(k0), k1: r0(k1), p: yz(c), n: A.wkN })); }
    // model beklentisi eğilimi (Analiz kartıyla aynı sayılar); varsa 30 günlük kolay tempo konusu aynı şeyi söyleyeceği için atlanır
    const TT = trendTopic(A); if (TT) Object.assign(T(TT.k, TT.s, TT.tone, TT.conf, TT.obs, TT.why, TT.act, undefined, () => ({ kim: 'gelisim', obs: TT.obs })), { v: TT.v, again: TT.again });
    if (!TT && A30 && A.vEasy && A30.vEasy) { const c = A.vEasy / A30.vEasy - 1; if (Math.abs(c) >= 0.02) T('Gelişim', 0.6, c > 0 ? 'good' : 'warn', 0.7, c > 0 ? 'Aynı kolay nabızda artık ' + fmtPace(1000 / A.vEasy) + '/km koşuyorsun; bir ay önce ' + fmtPace(1000 / A30.vEasy) + '/km idi.' : 'Aynı kolay nabızdaki tempon bir ayda ' + fmtPace(1000 / A30.vEasy) + '/km\'den ' + fmtPace(1000 / A.vEasy) + '/km\'ye yavaşladı.', c > 0 ? 'Aerobik motorun büyüyor: kalp aynı işi daha az atımla yapıyor.' : 'Yorgunluk, sıcaklık ya da ara etkisi olabilir; tek başına alarm değil.', null, undefined, Y('gelisim', c > 0 ? 'ay.hiz.iyi' : 'ay.hiz.kotu', { t0: fmtPace(1000 / A30.vEasy), t1: fmtPace(1000 / A.vEasy) })); }
    if (A30 && A30.V.v && A.V.v && Math.abs(A.V.v - A30.V.v) >= 0.8) { const up = A.V.v > A30.V.v; T('VDOT', 0.55, up ? 'good' : 'info', 0.8, 'VDOT değerin bir ay önce ' + num1(A30.V.v) + ' iken şimdi ' + num1(A.V.v) + '.', up ? 'Tempo bölgelerini buna göre hızlandırdım.' : 'Son dönemde az sert koştun; değer biraz da bu yüzden düşük görünüyor.', up ? null : 'Fırsat bulunca bir 5K test koşusu yap, değeri tazeleyelim.', undefined, Y('gelisim', up ? 'hiz.vdot.iyi' : 'hiz.vdot.kotu', { v0: num1(A30.V.v), v1: num1(A.V.v) })); }
    const Pf = ctx.prof, Pp = ctx.prev;
    if (Pf && Pf.drift && Pf.drift.n >= 2) { const m = Pf.drift.med, cf = Math.min(0.9, 0.4 + Pf.drift.n * 0.1); if (m < KAY.RAHAT) T('Kayma', 0.42, 'good', cf, 'Uzun koşularında nabzın sona kadar sakin kalıyor (son ' + Pf.drift.n + ' koşuda kayma ' + driftTxt(m) + ').', 'Yani bu uzunluk seni zorlamıyor.', null, undefined, Y('gelisim', 'uzun.iyi', { n: Pf.drift.n, p: m < 0.005 ? 'neredeyse sıfır' : 'yüzde ' + num1(m * 100) })); else if (m >= KAY.ZOR) T('Kayma', 0.55, 'warn', cf, 'Uzun koşuların ikinci yarısında nabzın ' + driftTxt(m) + ' yukarı kayıyor; tempo ve hava bunun dışında.', 'Yani bu uzunluk seni şu an biraz zorluyor.', 'Uzun koşuları biraz daha yavaş koş; nabzın sona kadar sakin kalınca süreyi uzat.', undefined, Y('gelisim', 'uzun.kotu', { p: 'yüzde ' + num1(m * 100) })); }
    if (Pf && Pp && Pp.cls && Pf.cls.k !== Pp.cls.k) T('Karakter', 0.5, 'info', 0.7, 'Son bir ayda karakterin "' + Pp.cls.name + '" iken "' + Pf.cls.name + '" oldu.', Pf.cls.why, null, undefined, () => ({ kim: 'gelisim', obs: N(A, 'gelisim', 'karakter.degisti', { a: Pp.cls.name, b: Pf.cls.name }), why: Pf.cls.why }));
    else if (Pf && Pp && Pf.ft != null && Pp.ft != null && Math.abs(Pf.ft - Pp.ft) >= 0.1) T('Karakter', 0.4, 'info', 0.7, 'Antrenmanın son ay ' + (Pf.ft > Pp.ft ? 'güç' : 'dayanıklılık') + ' yönüne kaydı; karakterinin bacakları da buna göre değişti.', Pf.ft > Pp.ft ? 'Sert koşuların payı arttıkça kaslar güce ve hıza uyum sağlar.' : 'Kolay koşular arttıkça kaslar uzun süre yorulmadan çalışmaya uyum sağlar.', null, undefined, Y('gelisim', 'karakter.kaydi', {}, Pf.ft > Pp.ft ? 0 : 1));
    if (Pf && Pf.cad && Pf.cad < 160) T('Adım', 0.38, 'info', 0.8, 'Adım frekansın dakikada ' + r0(Pf.cad) + '.', 'Biraz daha kısa ve sık adım, her adımda dize binen yükü azaltır (Heiderscheit 2011).', 'Kolay koşularda adımını %5 kadar sıklaştırmayı dene; hız aynı kalsın.', undefined, Y('gelisim', 'adim.az', { c: r0(Pf.cad) }));
    for (const [k, n] of [['Fastest5k', '5K'], ['Fastest10k', '10K']]) { const all = bestEfforts(A.runs, A.perf, 0, now).find(e => e.k === k), rec = bestEfforts(A.runs, A.perf, now - 21 * DAY, now).find(e => e.k === k); if (all && rec && rec.s === all.s) { const dR = calDays(now, rec.t); T('Rekor', dR <= 3 ? 0.9 : Math.max(0.3, 0.9 - 0.035 * (dR - 3)), 'good', 1, 'Yeni ' + n + ' rekorun var: ' + fmtT(rec.s) + (dR >= 2 ? ' (' + dR + ' gün önce)' : '') + '.', V('Rekor', ['Antrenmanın işe yaradığının en net kanıtı.', 'Bu, kalan antrenmanlar için de sağlam bir başlangıç noktası.']), null, undefined, () => rekorSay(A, k, n, rec)); break; } }
    for (const t of wTopics(A)) T(t.k, t.s, t.tone, t.conf, t.obs, t.why, t.act, undefined, () => t);
    // Takip: son koşu bir önerinin sonucunu gösteriyorsa ya da yeni bir öneri doğurduysa; aynı koşunun Uyum ve kayma konuları onunla söylenir
    const FT = last && cd <= 3 && ctx.mem && ctx.mem.fu ? fuSay(A, ctx.mem.fu, last) : null;
    // öneri dışı koşu (dv) kalır; sınır aşımını o söylüyorsa yeni açılan 'hot' maddesi yinelenmez
    if (FT && !(dv && FT.fk === 'hot' && FT.made)) { for (let i = out.length - 1; i >= 0; i--) if (out[i].k === 'Uyum' && out[i].id === last.id && !dv || FT.fk === 'drift' && out[i].k === 'Kayma' || FT.fk === 'hot' && FT.tone === 'warn' && out[i].k === 'Yoğunluk' && out[i].tone === 'good') out.splice(i, 1); out.push(FT); }
    if (out.some(t => t.tone === 'warn' && t.id && t.id === (last || {}).id)) { const i = out.findIndex(t => t.k === 'Son koşu' && t.tone === 'info'); if (i >= 0) out.splice(i, 1); }
    if (ctx.goal && ctx.goal.d && ctx.goal.t) { const W = Math.ceil((ctx.goal.t - now) / (7 * DAY)), R = readiness(A).rows.find(x => x.d === ctx.goal.d); if (W >= 1 && W <= 30 && R) T('Hedef', 0.45, R.p >= 0.7 ? 'good' : 'info', 0.6, R.n + ' yarışına ' + W + ' hafta kaldı; hazırlığın %' + r0(R.p * 100) + '.', R.p >= 0.7 ? 'Haftalık kilometren ve uzun koşun yarış için yeterliye yakın.' : 'Haftalık kilometren ya da uzun koşun yarış için henüz az; ikisi de birkaç haftada artar.', null, undefined, () => ({ kim: 'hoca', obs: N(A, 'hoca', 'yaris.hazirlik', { mesafe: R.n, w: W, p: r0(R.p * 100) }, R.p >= 0.7 ? 0 : 1) })); }
    return out;
  }
  // ---- Takip: koşudan sonra ölçülebilir tek öneri, sonraki uygun koşuda sonucuna bakılır (ChatGPT incelemesi, 19 Ara) ----
  // Akış özetinden (A.dec): h = ikinci yarı süresi ÷ ilk yarı − 1, p = nabız kayması (≥ 40 dk; tempo, yokuş, rüzgâr ve sıcak ayrılınca kalan), l = son 1000 m ÷ ortalama tempo − 1.
  // fade: ikinci yarı ≥ %4 yavaş (hızlı başlangıç). drift: kayma ≥ %5, çok sıcak gün sayılmaz. hot: kolay ya da uzun koşu önerdiğim gün
  // ortalama nabız sınırı 3+ atım geçti ya da son km ortalamadan ≥ %8 hızlı (son 2 km'yi hızlı bitir önerisi varsa sayılmaz).
  // Liste: {k, id, t, b (başlangıç değeri), dist, time, cap, type, res: {id, t, v, ok: yes|better|no}}. Her türden en çok bir açık madde;
  // 35 gün içinde uygun koşu gelmezse sessizce düşer. Saf işlev: aynı girdiyle tekrar çağrılınca sonuç değişmez.
  const FU_DAYS = 35;
  function advOn(adv, t) { return (adv || []).filter(a => a.d === dayStart(t) && (!a.at || a.at <= t)).at(-1) || null; }
  // ---- Öneri dışı koşu: koşudan önceki son öneriyle yapılan karşılaştırılır (mesafe, süre, tekrar sayısı, dinlenme günü, kolay günde sert koşu).
  // Sapmanın kendisi iyi ya da kötü sayılmaz; o günün koşullarına bakılır: dünkü sert koşu, tek koşuda sıçrama (Frandsen 2025), iki haftalık yük, yarış, nabız, his.
  // Mesafede hem %20 hem 1 km, sürede hem %20 hem 5 dk aşılmadıkça sapma sayılmaz (genel antrenörlük payı: turu tamamlamak için uzayan koşu).
  const offBy = (x, p, m) => x > Math.max(p * 1.2, p + m) ? 1 : x < Math.min(p * 0.8, p - m) ? -1 : 0;
  // Önerideki tekrarlar: "4:39/km ile 2 kez 3 dakika koş" (Bugün kartı) ya da "2 × 3 dk VO2max temposu (4:39/km)" (plan satırı)
  function doseOf(text) {
    const m = /(\d+) (?:kez|×) (\d+) (dakika|dk|kilometre|km)/.exec(text || ''), p = m && /(\d+):(\d\d)\/km/.exec(text), pace = p ? +p[1] * 60 + +p[2] : null;
    return m && { pace, sec: m[3][0] === 'd' ? m[1] * m[2] * 60 : pace ? m[1] * m[2] * pace : null, say: m[1] + ' kez ' + m[2] + (m[3][0] === 'd' ? ' dakika' : ' kilometre') };
  }
  // ref: cümlenin başı ("Dün"). what: more | less | rest | hard | reps; load: gerekçe iki haftalık yük; short: "Koşu tamam" kartındaki parantez.
  function offPlan(A, r, adv, ref, iv = A.dec?.[r.id]?.iv) {
    const a = !isPart(A, r) && advOn(adv, r.t); if (!a || a.type === 'Yarış günü') return null;
    const k = lday(r.t), J = A.prefs?.journal || {}, c = classify(r, A), S0 = session(A, r), t1 = S0.runs.at(-1).t, own = S0.dist / 1000, Q = CAL_Q.includes(a.kind), rest = a.kind === 'rest', long = a.kind === 'long';
    const day = A.runs.filter(q => lday(q.t) === k && q.t <= t1), km = day.reduce((x, q) => x + q.dist, 0) / 1000, min = day.reduce((x, q) => x + q.time, 0) / 60, two = day.length > S0.runs.length ? 'gün içinde toplam ' : '';
    const M = a.min || +(/En fazla (\d+) dk/.exec(a.text || '') || [])[1] || null, hr = c.measured ? r0(c.hr) : null, hot = !!hr && !Q && easyOver(A, a, c.hr), D = Q && iv && doseOf(a.text), q = D && D.sec ? iv.hiz / D.sec : null;
    const d = a.km ? offBy(km, a.km, 1) : M ? Math.max(0, offBy(min, M, 5)) : 0;
    const what = rest ? 'rest' : !Q && (c.k === 'int' || hot && ['thr', 'race', 'prog', long ? '' : 'ltempo'].includes(c.k)) ? 'hard' : q ? (q >= 1.35 || q <= 0.7) && 'reps' : Q && (c.k === 'race' || !isQ(c)) ? null : d > 0 ? 'more' : d < 0 && !Q && 'less';
    if (!what) return null;
    const typ = CAL_SES_NAME[a.kind] || lc1(a.type), plan = a.km ? num1(a.km) + ' km ' + typ : M ? 'en fazla ' + M + ' dakika' : typ, hi = easyCap(A, a), ef = Math.max(0, ...S0.runs.map(x => +(J['run' + x.id] || {}).effort || 0)), jd = J['day' + k] || {};
    const y1 = yeni(A), H = (k, d, i) => N(A, 'hoca', 'uyum.' + k, d, i); // ekip açıkken Kheiron'un sözleri
    const sayY = () => { const d = { ref, km: (two || '') + num1(rest || a.km ? km : own), n: hr, tur: plan, tur2: lc1(krun(c)), cap: hi, t: D && D.say, k: iv && iv.n, sure: iv && durS(iv.dur), d: M, d2: r0(min) }, i = rest ? 0 : what === 'hard' ? 1 : what === 'reps' ? 2 : a.km ? 3 : 4, t = H('fark', { ...d, km: what === 'hard' ? num1(own) : d.km, n: hr || 0 }, i);
      return i === 1 && !(hr && S0.runs.length < 2) ? t.replace(/, nabzın ortalama \d+/, '') : i === 0 && !hr || i === 3 && !hot ? t.replace(/ Nabzın ortalama .*$/, '') : i === 4 && hot ? t + ' Nabzın ortalama ' + hr + ', sınırım ' + hi + ' atımdı.' : t; };
    const say = { rest: ' dinlenme günüydü; sen ' + two + num1(km) + ' km koştun.' + (hot ? ' Nabız ortalaman da ' + hr + ' oldu.' : ''), hard: ' ' + plan + ' demiştim; sen ' + num1(own) + ' km ' + lc1(krun(c)) + ' yaptın' + (hr && S0.runs.length < 2 ? ', nabız ortalaman ' + hr + ' oldu.' : '.'), reps: D && ' ' + D.say + ' sert koş demiştim; sen ' + iv.n + ' kez ' + durS(iv.dur) + ' koştun.' }[what] ||
      ' ' + plan + ' demiştim; sen ' + two + (a.km ? num1(km) + ' km' : r0(min) + ' dakika') + ' koştun.' + (hot ? ' Nabız ortalaman da ' + hr + ' oldu, sınır ' + hi + ' atımdı.' : '');
    // fact: koşu sayfasının ölçü cümlesi; değerlendirme (obs, why, act) yalnız antrenörün notunda
    const fact = (rest ? 'o gün için dinlenme planlanmıştı' : 'planda ' + (what === 'reps' ? D.say + ' sert bölüm' : plan) + ' vardı') + '; ' + (what === 'reps' ? iv.n + ' kez ' + durS(iv.dur) + ' koştun.' : two + (what === 'hard' ? num1(own) + ' km ' + lc1(krun(c)) + ' yaptın' : (a.km || rest ? num1(km) + ' km' : r0(min) + ' dakika') + ' koştun') + (hr ? ', nabız ortalaması ' + hr + '.' : '.'));
    const out = (tone, why, act = null, load = false) => ({ fact, what, tone, load, kim: 'hoca', obs: y1 ? sayY() : ref + say, why, act, short: rest ? 'planda dinlenme vardı' : 'planda ' + (what === 'reps' ? D.say : what === 'hard' ? typ : a.km ? num1(a.km) + ' km' : 'en fazla ' + M + ' dakika') + ' vardı' });
    if (what === 'less' || what === 'reps' && q <= 0.7) {
      const unwell = a.body || jd.state === 'tired' || jd.state === 'stop' || +jd.pain >= 2 || ['up', 'down'].includes(jd.ill);
      if (unwell || ef >= 7) return out('good', y1 ? H('az', {}, unwell ? 0 : 1) : unwell ? 'İyi hissetmediğin bir günde kısa kesmek doğru karar.' : 'Zor gelen bir günde kısa kesmek doğru karar; bir koşu eksik kaldı diye form gerilemez.');
      if (y1) return out('info', H('az', {}, what === 'reps' ? 2 : long ? 3 : 4));
      return what === 'reps' ? out('info', 'Tam tempoda az tekrar, yavaşlayarak yapılan çok tekrardan iyidir; eksik kalanları başka güne ekleme.') :
        long ? out('info', 'Uzun koşunun kazancı süreyle birikir, bu kez biraz eksik kaldı. Tek sefer için önemi yok; eksik kilometreyi başka bir koşuya ekleme.') : out('info', 'Kolay günde kısa kesmek bir şey kaybettirmez; koşuya çıkmış olman yeter.');
    }
    // fazlasının o gün neden sorun olduğu, önem sırasıyla (en çok ikisi söylenir)
    const past = A.runs.filter(x => x.t < S0.runs[0].t && x.t > r.t - 42 * DAY && !isPart(A, x)).map(x => ({ r: x, ...classify(x, A) })), y = past.filter(x => lday(x.r.t) === k - 1), yq = y.some(x => isDoneQ(x, A)), hd = past.filter(x => isDoneQ(x, A)).at(-1), gap = hd ? k - lday(hd.r.t) : null;
    const L30 = past.reduce((m, x) => x.r.t >= r.t - 30 * DAY ? Math.max(m, session(A, x.r).dist / 1000) : m, 0), L14 = load14(A, t1), spike = L14.spike && (A.now - t1 > 3 * DAY || load14(A).spike), G = goalContext(A), left = G ? calDays(G.t, r.t) : 0, bad = [];
    if (a.body) bad.push(y1 ? H('dinlenme.kosu', {}, rest ? 0 : 1) : rest ? 'Dinlenmeyi toparlanman için koymuştum; araya giren koşu toparlanmayı geciktirir.' : 'Koşuyu toparlanman için kısa tutmuştum; fazlası toparlanmayı geciktirir.');
    if (yq || y.some(isL)) bad.push(y1 ? H('arka', {}, yq ? 0 : 1) : 'Bir gün önce ' + (yq ? 'sert' : 'uzun') + ' koşmuştun; bacaklar toparlanmadan eklenen yük sonraki sert koşunun verimini düşürür.');
    else if (what === 'hard' && gap <= 2 && gap != null) bad.push(y1 ? H('arka', { g: gap }, 2) : 'Son sert koşunun üstünden yalnız ' + gap + ' gün geçmişti; iki sert koşunun arasında en az üç gün olsun istiyorum.');
    if (L30 >= 3 && own > L30 * 1.1) bad.push(y1 ? H('tekuzun', { km0: num1(L30), p: r0((own / L30 - 1) * 100) }) : 'Bu koşu son 30 günün en uzunundan (' + num1(L30) + ' km) %' + r0((own / L30 - 1) * 100) + ' uzundu; tek koşuda %10\'u aşan sıçramalar sakatlık riskini artırıyor (Frandsen 2025).');
    if (spike) bad.push(y1 ? H('yuk', { k1: r0(L14.kNow), k0: r0(L14.kBase) }) : 'Son 14 günün toplamı bununla ' + r0(L14.kNow) + ' km oldu; ondan önceki altı haftada iki haftalık en yüksek toplamın ' + r0(L14.kBase) + ' km idi. Tendon ve bağlar böyle bir artışa kaslardan yavaş uyar' + (A.now - t1 > 3 * DAY ? '.' : yeni(A) ? '; birkaç gün tempoya değil nabza bak.' : '; bu yüzden birkaç gün kalite ve uzun koşu koymuyorum.'));
    if (left > 0 && left <= 7) bad.push(y1 ? H('yarisyakin', { g: left }) : 'Yarışa ' + left + ' gün kala eklenen kilometre form kazandırmaz, yalnız yorar.');
    if (what === 'more' && ef >= 7) bad.push(y1 ? H('zor', { e: ef }) : 'Koşuya 10 üzerinden ' + ef + ' zorluk vermişsin; fazlası seni yormuş.');
    if (!bad.length && hot && what !== 'hard') bad.push(y1 ? H('sicak', { cap: hi, tur: typ }, rest ? 0 : 1) : rest ? 'Dinlenme gününde koşacaksan nabzın ' + hi + ' altında kalmalı; yoksa haftaya bir sert gün daha eklenmiş olur.' : 'Hem uzayıp hem hızlanan ' + typ + ' sert bir güne döner; sonraki sert koşuya yorgun girersin.');
    const load = spike && bad.slice(0, 2).some(x => /^(Son 14|Bununla son on dört)/.test(x)), slow = what === 'reps' ? r0(iv.p2) - r0(iv.p1) : 0;
    // hot: sonraki kolay koşuda ne istediğim söylenir (COACH.follow aynı sözü takip eder)
    const slowDown = what === 'hard' || hot ? y1 ? H('bidahaki', { hiyi: acc(easyHi(A)) }, long ? 0 : 1) : 'Bir dahaki ' + (long ? 'uzun' : 'kolay') + ' koşuda nabız ' + acc(easyHi(A)) + ' geçince yavaşla, gerekirse yürü.' : null;
    if (y1 && bad.length) return out('warn', BIR(what === 'more' && hr && !hot && !Q && c.hr <= hi ? H('nabziyi', { n: hr, yalniz: 'yalnız ' + lc1(bad[0]) }) : bad[0], bad[1]), slowDown || (load ? null : what === 'rest' ? H('yenidendizdim') : H('bidahaki', {}, what === 'reps' ? 2 : long ? 3 : 4)), load);
    if (bad.length) return out('warn', (what === 'more' && hr && !hot && !Q && c.hr <= hi ? 'Nabzını ' + hr + ' ortalamayla kolay bölgede tutmuşsun, orası iyi. Yalnız ' + lc1(bad[0]) : bad[0]) + (bad[1] ? ' ' + bad[1] : ''),
      slowDown || (load ? null : what === 'rest' ? 'Planı buna göre yeniden kurdum.' : what === 'reps' ? 'Bir dahakine önerdiğim tekrar sayısında bırak.' : long ? 'Uzun koşuyu her seferinde en çok %10 uzat.' : 'Canın daha fazla koşmak isterse fazlasını uzun koşu gününe sakla.'), load);
    if (y1 && what === 'rest') return out('info', H('zararsiz', {}, hr ? 0 : 1), H('yenidendizdim'));
    if (what === 'rest') return out('info', hr ? 'Kolay tempoda kalmışsın, bir gün önce de sert ya da uzun koşmamıştın; bunun bir zararı yok.' : 'Bir gün önce sert ya da uzun koşmadığın için bunun bir zararı yok.', 'Planı buna göre yeniden kurdum.');
    if (y1 && what === 'hard') { const t = H('surpriz.sert', { g: gap }, gap ? 0 : 1); return out('info', gap || long ? t : t.replace(/ Yalnız bu, .*$/, ''), slowDown); }
    if (what === 'hard') return out('info', (gap ? 'Son sert koşunun üstünden ' + gap + ' gün geçmişti' : 'Bir aydan uzun süredir sert koşmamıştın') + '; ' + pick(['dinlenmiş bacakla sert koşmak sorun değil', 'bacakların bunu taşıyacak kadar dinlenmişti'], r.id) + (long ? ', yalnız uzun koşunun yerini tutmaz.' : '.') + ' Önemli olan önümüzdeki iki günün gerçekten kolay geçmesi.', slowDown);
    if (y1 && (what === 'reps' || Q)) return what === 'reps' && slow >= 8 ? out('warn', H('tekrar.cok', { s: slow }, 0)) : out('info', H('tekrar.cok', { k: num1(q || 1) }, what === 'reps' ? 1 : 2));
    if (what === 'reps') return slow >= 8 ? out('warn', 'Son tekrarların kilometrede ' + slow + ' saniye yavaşlamış; tempo düştükten sonra eklenen tekrar yalnız yorar.', 'Bir dahakine tempon düştüğü an bırak.') :
      out('info', 'Temponu sonuna kadar korumuşsun, demek ki taşıyabiliyorsun. Yine de hızlı koştuğun toplam süre planın ' + num1(q) + ' katı; önümüzdeki iki günü gerçekten kolay geçir.');
    if (Q) return out('info', 'Sert günün kazancı hızlı bölümlerden gelir; fazladan kilometre onu artırmaz, yalnız toparlanmayı uzatır.');
    const z = A.dec?.[r.id], tired = z && (z.s === 1 && z.p >= KAY.ZOR && r.time >= 2400 || z.h >= 0.04 && r.dist >= 4000);
    if (y1) {
      if (!hr) return out('info', H('nabizyok'));
      const sinirda = t => c.hr <= hi ? t : t.replace('kolay bölgede kalmış', 'kolay sınırına çok yakın kalmış'), u0 = sinirda(H('uzamis', { n: hr }, 0));
      return tired ? out('info', long ? u0.replace(/ Bu kadar uzunu .*$/, '') : u0) : out('good', own <= L30 ? sinirda(H('uzamis', { n: hr }, 1)) : sinirda('Nabzın ortalama ' + hr + ', kolay bölgede kalmış. ') + H('uzamis', {}, 2));
    }
    if (!hr) return out('info', 'Nabız kaydı olmadığı için seni ne kadar yorduğunu göremiyorum.');
    const in2 = 'Nabzın ' + hr + (c.hr <= hi ? ' ortalamayla kolay bölgede kalmış' : ' ortalamayla kolay sınırına çok yakın kalmış');
    return tired ? out('info', in2 + ' ama ikinci yarı seni zorlamaya başlamış.', long ? null : 'Bu kadar uzun koşmayı şimdilik uzun koşu gününe saklayalım.') :
      out('good', in2 + (own <= L30 ? ', mesafe de son bir ayın en uzun koşusunu geçmiyor' : '') + '. ' + pick(['Bacakların bunu rahat taşımış; iyi gününde böyle uzatmanın sakıncası yok.', 'Yormadan eklenen kilometre dayanıklılığına yarar; bu kez iyi olmuş.'], r.id));
  }
  function fuMeasure(A, r, adv) {
    const q = A.dec && A.dec[r.id], c = classify(r, A), h = A.perf[r.id] && A.perf[r.id].hr, a = advOn(adv, r.t);
    if (!q || c.k === 'int' || c.k === 'race' || RM.mixed(q.k)) return null;
    const easyDay = a && ['easy', 'rec', 'long'].includes(a.kind) && !/maraton temposunda|bitirebilirsin/.test(a.text || '');
    const cap = easyDay ? easyCap(A, a) : null;
    return { q, c, h, a, easyDay, cap };
  }
  // Öneri ve sonuç anında ayrı kopyalar sakla. Sıfır gerçek bir ölçüm olabilir.
  function fuContext(r) {
    const value = x => Number.isFinite(x) ? x : null;
    return { T: value(r.wx?.temperature), w: value(r.wx?.wind_speed), el: value(r.elev) };
  }
  function fuConditions(a, b) {
    if (!a || !b) return null; // Eski kl.cm.fu kayıtlarında koşullar yok.
    const parts = [];
    const diff = k => Number.isFinite(a[k]) && Number.isFinite(b[k]) ? b[k] - a[k] : null;
    const temp = diff('T'), wind = diff('w'), climb = diff('el');
    // Genel antrenörlük kuralları. Küçük oynamaları yorumlama, nabza sayısal düzeltme uygulama.
    // 8 derece belirgin bir sıcaklık değişimi, 15 km/sa ise belirgin rüzgâr farkı.
    if (temp != null && Math.abs(temp) >= 8)
      parts.push({ easier: temp < 0, text: 'hava ' + num1(Math.abs(temp)) + ' derece daha ' + (temp < 0 ? 'serindi' : 'sıcaktı') });
    // wxHistory rüzgârı m/s verir. Eşikte yalnız kayan nokta yuvarlama hatasına pay bırak.
    if (wind != null && Math.abs(wind) * 3.6 >= 15 - 1e-9)
      parts.push({ easier: wind < 0, text: 'rüzgâr ' + num1(Math.abs(wind) * 3.6) + ' km/sa daha ' + (wind < 0 ? 'hafifti' : 'sert esti') });
    // Düz parkurda birkaç metrenin ikiye katlanması yanıltır. Hem iki kat hem 40 m fark ara.
    if (climb != null && Math.abs(climb) >= 40 && Math.max(a.el, b.el) >= 2 * Math.min(a.el, b.el))
      parts.push({ easier: climb < 0, text: 'toplam tırmanış ' + num1(Math.abs(climb)) + ' metre ' + (climb < 0 ? 'azaldı' : 'arttı') });
    if (!parts.length) return null;
    const words = parts.map(p => p.text), last = words.pop();
    return { kosul: (words.length ? words.join(', ') + ' ve ' : '') + last, easier: parts.some(p => p.easier), harder: parts.some(p => !p.easier),
      text: 'Bu kez ' + (words.length ? words.join(', ') + ' ve ' : '') + last + '.' };
  }
  function fuMake(A, r, adv, kinds) {
    const m = fuMeasure(A, r, adv); if (!m) return null; const { q, h, easyDay, cap, a } = m;
    const run = { id: r.id, t: r.t, dist: r.dist, time: r.time, cx: fuContext(r) };
    if (!kinds.includes('hot') && easyDay && h && (easyOver(A, a, h) || q.l != null && q.l <= -0.08 && h > cap)) return { ...run, k: 'hot', b: q.l, hr: h, cap, type: a.kind === 'long' ? 'long' : 'easy' };
    if (!kinds.includes('drift') && q.s === 1 && q.p >= KAY.ZOR && r.time >= 2400 && !(r.wx?.temperature >= KAY.SICAK)) return { ...run, k: 'drift', y: 1, b: q.p };
    if (!kinds.includes('fade') && q.h != null && q.h >= 0.04 && r.dist >= 4000) return { ...run, k: 'fade', b: q.h };
    return null;
  }
  // madde için uygun mu ve sonuç ne
  function fuCheck(A, it, r, adv) {
    const m = fuMeasure(A, r, adv); if (!m) return null; const { q, h, easyDay, cap } = m;
    if (it.k === 'fade') { if (q.h == null || r.dist < 0.6 * it.dist) return null; return { v: q.h, ok: q.h <= 0.015 ? 'yes' : q.h <= it.b - 0.02 ? 'better' : 'no' }; }
    if (it.k === 'drift') { if (q.s !== 1 || q.p == null || r.time < Math.max(2400, 0.8 * it.time)) return null; return { v: q.p, ok: q.p < KAY.RAHAT ? 'yes' : q.p < KAY.ZOR || q.p <= it.b - 0.02 ? 'better' : 'no' }; }
    if (it.k === 'hot') { if (!easyDay || !h) return null; const fast = q.l != null && q.l <= -0.08; return { v: q.l, hr: h, cap, ok: !easyOver(A, m.a, h) && !fast ? 'yes' : h < it.hr - 3 ? 'better' : 'no' }; }
    return null;
  }
  // eski kayma hesabıyla açılmış maddeler (y yok) yeni sayılarla kıyaslanamaz, düşer
  const fuGecer = fu => (fu || []).filter(x => x.k !== 'drift' || x.y);
  function follow(A, fu = [], adv = []) {
    const out = fuGecer(fu).map(x => ({ ...x })), last = lastRun(A);
    for (const it of out) {
      if (it.res) continue;
      // yalnız süresi içinde (açık madde ve hatırlatmayla aynı sınır) ve aynı türde koşu (yol ↔ patika ↔ sanal kıyaslanmaz)
      const sp = (A.runs.find(r => r.id === it.id) || {}).sport;
      const nx = A.runs.filter(r => r.t > it.t && r.t - it.t < FU_DAYS * DAY && r.t <= A.now && !isPart(A, r) && (!sp || r.sport === sp)).map(r => ({ r, c: fuCheck(A, it, r, adv) })).find(x => x.c);
      if (nx) it.res = { id: nx.r.id, t: nx.r.t, cx: fuContext(nx.r), ...nx.c };
    }
    // açık madde: sonucu yok ve süresi dolmamış
    const open = out.filter(x => !x.res && A.now - x.t < FU_DAYS * DAY).map(x => x.k);
    if (last && A.now - last.t < 7 * DAY && !out.some(x => x.id === last.id)) { const it = fuMake(A, last, adv, open); if (it) out.push(it); }
    return out.filter(x => A.now - (x.res ? x.res.t : x.t) < 60 * DAY).slice(-20);
  }
  // son koşuyla ilgili takip konusu: not obs/why/act, koşu incelemesi yalnız ölçüyü söyleyen page cümlesini kullanır
  function fuSay(A, fu, r) {
    fu = fuGecer(fu); const res = fu.find(x => x.res && x.res.id === r.id), made = fu.find(x => x.id === r.id && !x.res), W = whenTxt(r.t, A.now) + ' koşunda';
    const pc = x => '%' + num1(Math.abs(Math.round(x * 1000) / 10)), dRef = t => { const d = calDays(A.now, t); return d === 0 ? 'Bugün' : d === 1 ? 'Dün' : cap1(dayName(t)) + ' günü'; };
    const MK = {
      fade: x => ({ obs: W + ' ikinci yarıyı ilk yarıdan ' + pc(x.b) + ' yavaş koştun.', why: 'Hızlı başlayınca enerji erken harcanır ve son bölüm zorlaşır; eşit tempoda koşmak aynı süreyi daha az zorlanmayla getirir (Abbiss ve Laursen 2008).', act: 'Bir sonraki benzer koşunda ilk iki kilometreyi bilerek biraz yavaş başla. İkinci yarıda tempon düşmezse işe yaramış demektir, sonra birlikte bakacağız.' }),
      drift: x => ({ obs: W + ' nabzın ikinci yarıda ' + pc(x.b) + ' yukarı kaydı; tempo ve hava bunun dışında.', why: 'Kayma bu kadar yüksekse bu süre seni şimdilik zorluyor demektir.', act: 'Bir sonraki uzun koşuyu kilometrede 10–15 saniye daha yavaş koş. Nabzın sona kadar sakin kalırsa süreyi birlikte uzatırız.' }),
      hot: x => ({ obs: dRef(x.t) + ' ' + (x.type === 'long' ? 'uzun koşu' : 'kolay koşu') + ' demiştim; ' + (x.b != null && x.b <= -0.08 ? 'son kilometrede hızlanmışsın, ' : '') + 'nabız ortalaman ' + r0(x.hr) + ' oldu, sınır ' + x.cap + ' atımdı.', why: 'Kolay ve uzun koşunun kazancı (kılcal damar, atım hacmi, yağ kullanımı) sınırın altında kalınca gelir. Sondaki sert bölüm koşuyu orta zorlukta bir güne çevirir ve toparlanmayı uzatır (Seiler 2010).', act: 'Bir sonraki ' + (x.type === 'long' ? 'uzun' : 'kolay') + ' koşuda sona kadar nabız ' + x.cap + ' altında kal; hızlanma isteğini kalite gününe sakla. Sonra nasıl geçtiğine birlikte bakacağız.' })
    };
    if (yeni(A)) return fuEkip(A, r, res, made, W, dRef);
    if (res) {
      const x = res, v = x.res, ok = v.ok, T0 = { fade: 'ilk yarıyı sakin başla', drift: 'uzun koşuyu biraz yavaş koş', hot: (x.type === 'long' ? 'uzun' : 'kolay') + ' koşuyu sona kadar sınırın altında tut' }[x.k];
      const now = x.k === 'fade' ? (v.v <= 0 ? 'ikinci yarın ilk yarıdan ' + pc(v.v) + ' hızlıydı' : 'ikinci yarı ' + pc(v.v) + ' yavaştı') + ' (geçen sefer ' + pc(x.b) + ' yavaş)' :
        x.k === 'drift' ? 'nabız kayması ' + pc(v.v) + ' (geçen sefer ' + pc(x.b) + ')' : 'nabız ortalaman ' + r0(v.hr) + ' (sınır ' + v.cap + ', geçen sefer ' + r0(x.hr) + ')' + (v.v != null && v.v <= -0.08 ? ', son kilometre yine hızlı' : '');
      const change = fuConditions(x.cx, v.cx);
      const page = { yes: 'geçen seferki önerim tuttu', better: 'geçen seferden iyi ama henüz hedefte değil', no: 'geçen seferki önerim bu koşuda tutmadı' }[ok] + '; ' + now + '.';
      const obs = 'Geçen sefer ' + T0 + ' demiştim. Bu koşuda ' + now + '.' + (change ? ' ' + change.text : '');
      if (change && (ok === 'no' ? change.harder : change.easier)) {
        const why = change.harder && change.easier ? 'Koşullar farklı yönlerde değişti. Benzer bir günde tekrar bakalım.'
          : ok === 'no' ? 'Bu fark koşuyu zorlaştırmış olabilir. Aynı planı benzer koşullarda tekrar deneyelim.'
          : 'Bu fark işini kolaylaştırmış olabilir. Benzer koşullarda bir kez daha görelim.';
        return { k: 'Takip', fk: x.k, s: ok === 'yes' ? 0.88 : ok === 'better' ? 0.85 : 0.86, tone: 'info', conf: 0.8, obs, page, why, act: null, id: r.id };
      }
      if (ok === 'yes') return { k: 'Takip', fk: x.k, s: 0.88, tone: 'good', conf: 0.9, obs, page, why: { fade: 'Başlangıçtaki küçük fren sondaki kaybı kapattı; tempo böyle korunur.', drift: 'Bu süre artık seni zorlamıyor. Bir sonraki uzun koşuyu biraz uzatabiliriz.', hot: 'Tam istediğim buydu; bu günün kazancı da tam bu yüzden gelir.' }[x.k], act: null, id: r.id };
      if (ok === 'better') return { k: 'Takip', fk: x.k, s: 0.85, tone: 'good', conf: 0.8, obs, page, why: 'Doğru yöndesin ama henüz hedefte değil.', act: { fade: 'Bir sonraki koşuda da aynı başlangıcı dene, ilk kilometreyi biraz daha sakin geç.', drift: 'Bir sonraki uzun koşuyu da aynı tempoda koş, süreyi henüz uzatma.', hot: 'Bir sonraki ' + (x.type === 'long' ? 'uzun' : 'kolay') + ' koşuda son kilometrelerde de nabız ' + v.cap + ' altında kalmayı dene.' }[x.k], id: r.id };
      const again = made && made.k === x.k ? MK[x.k](made) : null;
      return { k: 'Takip', fk: x.k, s: 0.86, tone: 'warn', conf: 0.85, obs, page, why: { fade: 'Başlangıç hâlâ hızlı ya da bu mesafe bu tempo için henüz uzun.', drift: 'Tempo bu süre için hâlâ biraz hızlı.', hot: 'Kolay günün kolay geçmemesi, sert günlerin verimini de düşürür.' }[x.k], act: again ? again.act : { fade: 'Bir dahaki sefere ilk kilometreyi nabız ' + easyHi(A) + ' altında geç.', drift: 'Bir sonraki uzun koşuyu kilometrede 15–20 saniye daha yavaş dene.', hot: 'Saate değil nabza bak; sınırı geçince yavaşla, gerekirse kısa yürü.' }[x.k], id: r.id };
    }
    if (made) { const t = MK[made.k](made), EP = made.k === 'hot' ? easyPattern(A, A.adv) : null; if (EP) { t.obs += EP.obs; t.act = EP.act; } return { k: 'Takip', fk: made.k, made: true, s: calDays(A.now, r.t) <= 1 ? 0.74 : 0.62, tone: 'warn', conf: 0.85, ...t, page: { fade: 'ikinci yarı ' + pc(made.b) + ' yavaştı', drift: 'nabız kayması ' + pc(made.b), hot: 'ortalama nabız ' + r0(made.hr) + ', kolay koşu sınırın ' + made.cap }[made.k] + '; bir sonraki benzer koşuda buna yeniden bakacağım.', id: r.id }; }
    return null;
  }
  // aynı takip, Kheiron'un dilinde (koşullar ve puanlar fuSay ile aynı)
  function fuEkip(A, r, res, made, W, dRef) {
    const H = (k, d, i) => N(A, 'hoca', 'takip.' + k, d, i), pc = x => num1(Math.abs(Math.round(x * 1000) / 10)), hizli = x => x.b != null && x.b <= -0.08;
    const MK = {
      fade: x => ({ obs: H('fade', { w: W, p: pc(x.b) }, 0), act: H('fade', {}, 1) }), drift: x => ({ obs: H('drift', { w: W, p: pc(x.b) }, 0), act: H('drift', {}, 1) }),
      hot: x => { const L = x.type === 'long', a = H('hot', { ref: dRef(x.t), n: r0(x.hr), cap: x.cap }, hizli(x) ? 1 : 0); return { obs: L ? a.replace('kolay koşu', 'uzun koşu') : a.replace('uzun koşu', 'kolay koşu'), why: H('hot', {}, 2), act: H('hot', { cap: x.cap }, L ? 4 : 3) }; } };
    if (res) {
      const x = res, v = x.res, ok = v.ok, L = x.type === 'long', oneri = { fade: 'ilk iki kilometreyi yavaş aç', drift: 'uzun koşuyu biraz yavaş koş', hot: (L ? 'uzun' : 'kolay') + ' koşuyu sonuna kadar sınırın altında tut' }[x.k];
      const sonuc = x.k === 'fade' ? (v.v <= 0 ? 'ikinci yarı ilkinden yüzde ' + pc(v.v) + ' hızlıydı' : 'ikinci yarı yüzde ' + pc(v.v) + ' yavaştı') + ', geçen sefer yüzde ' + pc(x.b) + ' yavaştı'
        : x.k === 'drift' ? 'nabzın yüzde ' + pc(v.v) + ' kaydı, geçen sefer yüzde ' + pc(x.b) + ' kaymıştı' : 'nabzın ortalama ' + r0(v.hr) + ' oldu, geçen sefer ' + r0(x.hr) + ' idi, sınırım ' + v.cap + (v.v != null && v.v <= -0.08 ? ', son kilometren yine hızlı' : '');
      const change = fuConditions(x.cx, v.cx), o = { k: 'Takip', fk: x.k, kim: 'hoca', id: r.id, act: null, page: H('sayfa', { olcu: sonuc }, { yes: 0, better: 1, no: 2 }[ok]), obs: BIR(H('sonuc', { oneri, sonuc }), change && H('kosullar', { kosul: change.kosul }, 0)) };
      if (change && (ok === 'no' ? change.harder : change.easier)) return { ...o, s: ok === 'yes' ? 0.88 : ok === 'better' ? 0.85 : 0.86, tone: 'info', conf: 0.8, why: H('kosullar', {}, change.harder && change.easier ? 1 : ok === 'no' ? 2 : 3) };
      const i = ['fade', 'drift', 'hot'].indexOf(x.k);
      if (ok === 'yes') return { ...o, s: 0.88, tone: 'good', conf: 0.9, why: H('oldu', {}, i) };
      if (ok === 'better') return { ...o, s: 0.85, tone: 'good', conf: 0.8, why: H('yolda', {}, 0), act: H('yolda', { cap: v.cap }, x.k === 'hot' ? L ? 4 : 3 : i + 1) };
      return { ...o, s: 0.86, tone: 'warn', conf: 0.85, why: H('olmadi', { hi: easyHi(A) }, i), act: made && made.k === x.k ? MK[x.k](made).act : null };
    }
    if (!made) return null;
    const t = MK[made.k](made), EP = made.k === 'hot' ? easyPattern(A, A.adv) : null; if (EP) { t.obs += EP.obs; t.act = EP.act; }
    const olcu = { fade: 'ikinci yarı yüzde ' + pc(made.b) + ' yavaştı', drift: 'nabzın ikinci yarıda yüzde ' + pc(made.b) + ' kaydı', hot: 'nabzın ortalama ' + r0(made.hr) + ', kolay koşu sınırın ' + made.cap }[made.k];
    return { k: 'Takip', fk: made.k, kim: 'hoca', made: true, s: calDays(A.now, r.t) <= 1 ? 0.74 : 0.62, tone: 'warn', conf: 0.85, why: '', ...t, page: H('sayfa', { olcu }, 3), id: r.id };
  }
  // Statların tek cümlelik özeti: herkesin, seçkin koşucunun da, geride kalan yanı söylenir
  function statSay(A) {
    const s = A.stats.filter(x => x.score != null).sort((a, b) => a.score - b.score); if (s.length < 3) return null;
    return s.at(-1).score - s[0].score < 5 ? 'Statların birbirine yakın, belirgin bir eksiğin yok.' : 'En geride kalan yanın ' + s[0].name.toLocaleLowerCase('tr') + ', ' + s[0].score + ' puan.';
  }
  // Stat değişiminin sebebi (Karakter'deki 30 günlük oklarla aynı karşılaştırma: A ↔ A30). Puanın dayandığı koşu pencereden çıktıysa
  // bu takvim etkisidir, form kaybı değil; yeni bir koşu yükselttiyse gerçek gelişme. Yalnız en büyük (≥ 2 puan) değişim konuşulur;
  // ölçüm eksikse (puan yok) konuşulmaz.
  function statWhy(A, A30) {
    if (!A30) return null;
    const MN = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'], dd = t => new Date(t).getDate() + ' ' + MN[new Date(t).getMonth()], km = d => num1(Math.round(d / 100) / 10);
    const ch = A.stats.map((s, i) => ({ s, p: A30.stats[i], d: s.score != null && A30.stats[i].score != null ? s.score - A30.stats[i].score : null })).filter(x => x.d != null && Math.abs(x.d) >= 2 && ['aero', 'end', 'spd', 'fit'].includes(x.s.key)).sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0];
    if (!ch) return null;
    const { s, p, d } = ch, up = d > 0, H = s.name + ' puanın bir ay önce ' + p.score + ' iken şimdi ' + s.score + '. ';
    const Y = (o, k, d, i) => yeni(A) ? { ...o, kim: 'gelisim', obs: BIR(N(A, 'gelisim', 'hiz.stat', { ad: s.name, a: p.score, b: s.score }), N(A, 'gelisim', 'hiz.stat.' + k, d, i)), why: '', act: null } : o, MES = e => KNAME[e.k] || km(e.d) + ' km';
    if (s.key === 'aero' || s.key === 'spd') {
      const e0 = s.key === 'aero' ? A30.V.e : null, e1 = s.key === 'aero' ? A.V.e : null;
      if (s.key === 'aero' && e0 && e1 && e0.id !== e1.id) {
        if (!up && e0.t < A.now - A.effWin * DAY) return Y({ k: 'Stat', s: 0.5, tone: 'info', conf: 0.9, obs: H + dd(e0.t) + ' tarihli en iyi eforun (' + (KNAME[e0.k] || km(e0.d) + ' km') + ') eskidi; ' + A.effWin + ' günü geçen eforun payı her hafta biraz azalıyor.', why: 'Yani formunun düştüğünü gösteren bir ölçüm yok; yalnız son en iyi eforun eskiyor.', act: 'Fırsat bulunca bir 5K test koşusu yap, değeri tazeleyelim.' }, 'eski', { tarih: dd(e0.t), g: A.effWin });
        if (up && e1.t > A30.now && e1.t > A.now - 10 * DAY) return Y({ k: 'Stat', s: 0.62, tone: 'good', conf: 0.9, obs: H + dd(e1.t) + ' koşun yeni en iyi eforun oldu (' + (KNAME[e1.k] || km(e1.d) + ' km') + ').', why: (Math.abs(e0.d - e1.d) <= e0.d * 0.02 ? 'Bu gerçek bir gelişme: aynı mesafede önceki en iyin ' + fmtT(e0.s) + ', bu koşu ' + fmtT(e1.s) + '.' : 'Bu gerçek bir gelişme: yeni eforun (' + (KNAME[e1.k] || km(e1.d) + ' km') + ', ' + fmtT(e1.s) + '), önceki en iyi eforundan (' + (KNAME[e0.k] || km(e0.d) + ' km') + ', ' + fmtT(e0.s) + ') daha yüksek bir VDOT veriyor.') + ' Tempo bölgelerini buna göre hızlandırdım.', act: null }, 'yeni', { tarih: dd(e1.t), mesafe: MES(e1), mesafe0: MES(e0), t0: fmtT(e0.s), t1: fmtT(e1.s) }, Math.abs(e0.d - e1.d) <= e0.d * 0.02 ? 0 : 1);
      }
      return null;
    }
    if (s.key === 'end') {
      const lg = X => X.runs.filter(r => r.t > X.now - WIN.recent * DAY && r.t <= X.now).sort((a, b) => b.dist - a.dist)[0], l0 = lg(A30), l1 = lg(A);
      if (!up && l0 && (!l1 || l1.dist < l0.dist * 0.95) && l0.t < A.now - WIN.recent * DAY && l0.t > A.now - 2 * WIN.recent * DAY) { const o = Y({ k: 'Stat', s: 0.5, tone: 'info', conf: 0.9, obs: H + dd(l0.t) + ' tarihli ' + km(l0.dist) + ' km\'lik koşunun payı azalıyor, çünkü en uzun koşu ' + WIN.recent / 7 + ' hafta tam sayılıyor' + (l1 ? '; şimdi en uzunu ' + km(l1.dist) + ' km.' : '.'), why: 'Yani puan, dayanıklılığın birden azaldığı için değil, o koşu eskidiği için iniyor.', act: 'Puan, uzun koşuların yeniden uzadıkça geri gelir; acele etme, plan uzun koşuyu adım adım uzatıyor.' }, 'uzun.eski', { tarih: dd(l0.t), km: km(l0.dist), w: WIN.recent / 7, km1: l1 ? km(l1.dist) : '' }); return l1 ? o : { ...o, obs: o.obs.replace(/ Şimdi en uzunun .*? km\./, '') }; }
      if (up && l1 && l1.t > A30.now && l1.t > A.now - 10 * DAY && (!l0 || l1.dist > l0.dist)) return Y({ k: 'Stat', s: 0.55, tone: 'good', conf: 0.9, obs: H + dd(l1.t) + ' günü ' + km(l1.dist) + ' km koştun; son ' + WIN.recent / 7 + ' haftanın en uzunu bu.', why: 'Uzun koşu dayanıklılığın temeli: kas lifleri ve enerji depoları uzun sürede uyum yapar.', act: null }, 'uzun.yeni', { tarih: dd(l1.t), km: km(l1.dist), w: WIN.recent / 7 });
      return null;
    }
    if (s.key === 'fit') {
      const w6 = X => X.runs.filter(r => r.t > X.now - 42 * DAY && r.t <= X.now).reduce((a, r) => a + r.dist, 0) / 6000, k0 = w6(A30), k1 = w6(A);
      if (!(k0 > 0) || Math.abs(k1 / k0 - 1) < 0.15 || (k1 > k0) !== up) return null; // km farkı puanı açıklamıyorsa (yük yoğunluktan değişti) konuşma
      return Y({ k: 'Stat', s: 0.45, tone: up ? 'good' : 'info', conf: 0.85, obs: H + 'Son altı haftanın ortalaması haftada ' + num1(Math.round(k1 * 10) / 10) + ' km; bir ay önce ' + num1(Math.round(k0 * 10) / 10) + ' km idi.', why: up ? 'Kondisyon son altı haftanın yükünden geliyor; düzenli koşu onu yavaş ama sağlam büyütür.' : 'Kondisyon son altı haftanın yükünden geliyor; koşu azalınca yavaş yavaş geriler.', act: up ? null : 'Plandaki ' + A.wkN + ' koşuyu aksatmamak düşüşü durdurmaya yeter.' }, 'kondisyon', { k1: num1(k1), k0: num1(k0), n: A.wkN }, up ? 0 : 1);
    }
    return null;
  }
  // Geçen haftanın değerlendirmesi (yalnız yeni haftanın ilk üç günü). Hedef o haftanın kuralıyla yeniden hesaplanır (weekKm geçmiş koşulardan).
  function weekReview(A) {
    const ws = weekStart(A.now), dIn = lday(A.now) - lday(ws + 36e5 * 4); if (dIn < 0 || dIn > 2 || yeni(A) && (A.prefs.ara || EIR.araHafta(A, lday(ws + 12 * 36e5) - 7))) return null;
    const pw = ws - 7 * DAY, WP0 = weekPlan({ ...A, now: pw + 12 * 36e5, wkN: weekN(A, pw + 12 * 36e5), rec: null }), P = { km: WP0.targetKm }, n = WP0.n; // o haftanın planıyla aynı hedef
    const rs = A.runs.filter(r => dayStart(r.t) >= pw && dayStart(r.t) < ws), km = rs.reduce((a, r) => a + r.dist, 0) / 1000;
    if (!rs.length && !A.runs.some(r => r.t < pw && r.t > pw - 28 * DAY)) return null; // uzun süredir koşu yoksa Ara konusu konuşur
    const ss = rs.filter(r => !isPart(A, r)), cs = ss.map(r => classify(r, A)), q = cs.filter(c => isQ(c) || c.k === 'int').length, l = cs.filter(isL).length, f = km / (P.km || 1);
    const obs = 'Geçen hafta ' + n + ' koşu ve ' + num1(P.km) + ' km planlamıştık; ' + (rs.length ? ss.length + ' koşuda ' + num1(Math.round(km * 10) / 10) + ' km yaptın.' : 'hiç koşamadın.');
    const det = rs.length && n >= 2 ? (q && l ? ' Sert koşu da uzun koşu da tamam.' : q ? ' Sert koşu tamam, uzun koşu kaldı.' : l ? ' Uzun koşu tamam, sert koşu kaldı.' : '') : '';
    // koşu sayısı tutan art arda hafta (geçen hafta dahil, en çok 6)
    let streak = 0; while (streak < 6) { const t0 = pw - streak * 7 * DAY; if (A.runs.filter(r => dayStart(r.t) >= t0 && dayStart(r.t) < t0 + 7 * DAY && !isPart(A, r)).length < Math.max(2, weekN(A, t0 + 12 * 36e5))) break; streak++; }
    const s = 0.7 - dIn * 0.1; // pazartesi önde: haftalık değerlendirme antrenörün hafta başı konuşması
    if (yeni(A)) {
      const H = (k, d, i) => N(A, 'hoca', 'ozet.' + k, d, i), SAY = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı'], o = BIR(H('sayi', { k: n, km: num1(P.km), k2: ss.length, km2: num1(Math.round(km * 10) / 10) }, rs.length ? 0 : 1), det && H('sertuzun', {}, q && l ? 0 : q ? 1 : 2));
      if (!rs.length) return { s, tone: 'warn', obs: o, why: '', act: H('hic') };
      if (f > 1.15) return { s, tone: 'info', obs: o, why: H('cok', { p: r0((f - 1) * 100) }, 0), act: H('cok', {}, 1) };
      if (f >= 0.9) return { s, tone: 'good', obs: o, why: ss.length < n ? H('azgun', { k: SAY[n - ss.length] || n - ss.length }) : streak >= 2 ? H('tam', { k: SAY[streak] }, 1) : H('tam', {}, 0), act: null };
      return { s, tone: 'info', obs: o, why: H('az', {}, f < 0.4 ? 0 : f < 0.6 ? 1 : f < 0.8 ? 2 : 3), act: H('az', {}, 4) };
    }
    if (!rs.length) return { s, tone: 'warn', obs, why: 'Bir hafta arada kondisyon pek değişmez, ama ikinci hafta kayıp başlar.', act: 'Bu hafta ilk koşuyu kolay tut; geçen haftayı telafi etmeye çalışma.' };
    if (f > 1.15) return { s, tone: 'info', obs: obs + det, why: 'Hedefi %' + r0((f - 1) * 100) + ' aştın. Fazlası iyi niyetli ama tendon ve kemik yükü kaslardan yavaş kaldırır.', act: 'Bu haftanın planında da hiçbir koşu son 30 günün en uzununu %10\'dan fazla aşmıyor; fazladan yapılan km hedefi bir anda büyütmesin.' };
    if (f >= 0.9) return { s, tone: 'good', obs: obs + det, why: ss.length < n ? 'Mesafe tamam ama ' + (n - ss.length === 1 ? 'bir' : n - ss.length) + ' koşu eksik; aynı mesafeyi daha çok güne yaymak bacakları daha az yorar.' : streak >= 2 ? 'Üst üste ' + ['iki', 'üç', 'dört', 'beş', 'altı'][streak - 2] + ' haftadır koşu sayını tutturuyorsun. Gelişim tam da bu düzenden gelir.' : 'Eline sağlık, planı tutturdun.', act: null };
    return { s, tone: 'info', obs: obs + det, why: f < 0.4 ? 'Hedefin epey gerisinde kaldın; tek bir hafta için sorun değil, iki hafta üst üste olursa kondisyon geriler.' : f < 0.6 ? 'Hedefin yarısı civarında kaldın; tek bir hafta için sorun değil.' : f < 0.8 ? 'Hedefin biraz gerisinde kaldın; tek bir hafta için sorun değil.' : 'Hedefe yakın kaldın.', act: 'Eksik kalanı bu haftaya eklemiyorum, temiz bir sayfa açıyoruz.' };
  }
  // konuşma planı: önce asıl konu (gözlem + neden), sonra ne yapmalı ve bugünün planı; ikinci konu "Başka neler var?" altında
  // ayrı durduğu için bağlaçla başlamaz (yalnız asıl konuya bağlıysa "Son koşun da bunun bir örneği").
  // Kalıp açılış cümlesi yok; emin olunmayan konuda "galiba", "bence" gibi ifadeler.
  // Söylenecek yeni bir şey olmayan günde, o günün koşu türüne uygun kısa ipucu (gün sırasıyla döner)
  const TIPS = {
    easy: ['Kolay koşuda yanındakiyle tam cümlelerle konuşabiliyorsan tempo doğrudur; nefesin cümleyi bölüyorsa yavaşla.', 'İlk 10 dakikada nabız geriden gelir. Saat düşük gösteriyor diye hızlanma; asıl tempon ikinci kilometreden sonra belli olur.', 'Yokuşta tempoyu değil nabzı sabit tut; kaybettiğin sürenin bir kısmı inişte geri gelir.', 'Bugünün işi hız değil, bacakta süre. Sıkılırsan sevdiğin bir şeyi dinle, aklın tempodan uzaklaşsın.', 'Kendini iyi hissetsen de bugün hızlanma; o enerjiyi sert güne sakla.', 'Rüzgâr varsa gidişte karşına al; dönüşte arkandan gelsin, terliyken üşümezsin.'],
    q: ['İlk tekrarı bilerek biraz yavaş koş. Son tekrar ilkiyle aynı tempoda bitiyorsa doğru ayarlamışsındır.', 'Tekrar aralarında durma, çok yavaş koş; laktat böyle daha çabuk temizlenir.', 'İlk tekrarda nabız geriden gelir; başta tempoya bak, nabız ikinci tekrarda yetişir.', 'Isınmayı kısa kesme; soğuk bacakla girilen ilk tekrar hem ağır gelir hem kasları zorlar.', 'Tekrarları düz ve aydınlık bir yerde koş; yokuş ve kavşak tempoyu böler.', 'İyi bir sert koşudan sonra bir tekrar daha yapabilirim dersin. Tükenerek bitirmek zorunda değilsin.'],
    long: ['Uzun koşuya kolay temponun yavaş ucunda başla; ilk kilometrelerde kazandığın saniyeler sonda dakikaya dönüşür.', 'Rahat bir uzun koşuda jel gerekmez; su ve koşudan iki üç saat önce hafif bir öğün yeter.', 'Son kilometrelerde adımını kısa ve sık tut; yorgun bacakla uzun adım dize fazla yük bindirir.', 'Rotayı eve yakın geçecek gibi kur; su almak ya da erken bitirmek istersen elin rahat olur.', 'Sıkıldığın an çoğu zaman yorgunluk değildir; ağrın yoksa on dakika daha ver, geçer.', 'Bitince bir saat içinde karbonhidrat ve protein içeren bir öğün ye; bacakların depoları en hızlı o arada dolar.'],
    rest: ['Toparlanmanın en güçlü aracı uyku; bu gece yarım saat erken yatmayı dene.', 'Öğünlere yayılmış protein (yumurta, yoğurt, baklagil, et) kasların onarımına yardım eder; dinlenme günü de bunun parçası.', 'Yarım saatlik bir yürüyüş bacakları açar ve toparlanmayı bozmaz.', 'Koşmadığın için bir şey kaybetmiyorsun; gelişim koşarken değil, dinlenirken oluyor.', 'Ayakkabılarının tabanına bir bak; bir yandan aşınmışsa yenisini düşünme zamanı.', 'Bacakların sertse on dakika hafif esnet; zorlamadan, ağrı sınırına gelmeden.'] };
  function note(A, A30, ctx = {}) {
    const now = A.now, seed = dayStart(now), w = coach(A), saidX = (ctx.mem && ctx.mem.said || []).filter(x => x.t < dayStart(now) && now - x.t < 7 * DAY), said = saidX.map(x => x.k), said2 = saidX.filter(x => now - x.t < 2 * DAY).map(x => x.k), said5 = saidX.filter(x => now - x.t < 5 * DAY).map(x => x.k);
    // haftalar içinde değişen konular (eğilim, kolay payı, sıklık, hacim) haftada bir konuşulur: her gün aynı cümle robot gibi okunuyordu
    const SLOW = ['Model beklentisi', 'Yoğunluk', 'Sıklık', 'Hacim', 'Kayma', 'Gelişim'];
    const { t: lastT = 0, id: lastId } = lastRun(A) || {}, dI = Math.round(dayStart(now) / DAY);
    // Yeni düzende koşunun yorumu o günde kalır: önceki bir günde okunan konu ertesi gün söylenmez, okunmadıysa bir kez söylenir; koşu konuşulduysa ertesi güne yalnız söylenmemiş uyarı geçer (Kerem, 30 Ara). gor: {id, k: {konu: ilk okunduğu günün başı}}
    const gor = yeni(A) && ctx.mem && ctx.mem.gor && ctx.mem.gor.id === lastId ? ctx.mem.gor.k : {}, bayat = t => yeni(A) && t.id && t.id === lastId && calDays(now, lastT) >= 1 && ([t.k, { Takip: 'Uyum', Uyum: 'Takip' }[t.k]].some(k => gor[k] < seed) || saidX.some(x => x.k === t.k && x.t > lastT) || t.tone !== 'warn' && Object.values(gor).some(d => d < seed));
    const gorKap = L => ({ gor: { id: lastId, k: { ...Object.fromEntries(L.filter(t => t && t.id && t.id === lastId).map(t => [t.k, seed])), ...gor } } });
    const fresh = t => +(!!t.id && t.id === lastId && calDays(now, lastT) <= 1 && !Object.values(gor).some(d => d < seed));
    // ekip açıkken: Bugün kartında açık duran uyarının sahibi aynı gün aynı konuyu notta bir daha anlatmaz
    const ekA = yeni(A) ? ekipSoz(weekPlan(A)).satir.filter(r => r.acik).map(r => r.kim) : [], GUNLUK = ['Dinlenik nabız', 'Uyku', 'HRV', 'HRV düşüşü', 'Nabız ve HRV', 'HRV dalgalanması', 'Yük', 'Ara'];
    const konular = topics(A, A30, null, ctx), cand = konular.filter(t => !bayat(t) && !(ekA.includes(t.kim) && GUNLUK.includes(t.k))).map(t => ({ ...t, s: t.s * (t.dv || t.s >= 0.85 && t.tone === 'warn' ? 1 : 0.5 ** Math.min(3, said.filter(k => k === t.k).length) * (said2.includes(t.k) ? 0.6 : 1) * (SLOW.includes(t.k) && said5.includes(t.k) ? 0.2 : 1) * (['Son koşu', 'His', 'Takip'].includes(t.k) && saidX.some(x => x.k === t.k && x.t > lastT) ? 0.1 : 1)) })) /* 5.3 son 4 günde kaç kez konuşulduysa o kadar geri; yüksek puanlı iyi haber (Rekor) de muaf değil. Öneri dışı koşu (dv) her koşuda yeni haberdir */.filter(t => t.s >= 0.28)
      // koştuğun günün ve ertesinin notu önce o koşuyu konuşur
      .sort((a, b) => fresh(b) - fresh(a) || b.s - a.s)
      // aynı konu yeniden açılınca baştan anlatılmaz: son konuşmadan (3–35 gün önce) bu yana ne değişti
      .map(t => { const p = t.again && (ctx.mem && ctx.mem.said || []).filter(x => x.k === t.k && x.v != null && x.t < dayStart(now) - 2 * DAY && now - x.t < 35 * DAY).at(-1); if (!p) return t; const g = t.again(p.v); return g.same && now - p.t < 14 * DAY ? null : { ...t, obs: g.same || g, why: '' }; }).filter(Boolean);
    // benzeri de olan konu onunla tek sözde söylenir, açılan yere sıradaki konu gelir
    const tek = birlesik(A, konular).reduce((L, b) => { const i = L.findIndex(t => b.ks.includes(t.k)); return i < 0 ? L : L.map((t, j) => j === i ? { ...t, ...(b.say && b.say()), ks: b.ks } : t).filter((t, j) => j === i || !b.ks.includes(t.k)); }, cand), dedi = t => t ? t.ks || [t.k] : [];
    const m = tek[0], sec = tek.find(t => t !== m && t.k !== m.k), good = m && m.tone !== 'good' && (!sec || sec.tone !== 'good') ? tek.find(t => t.tone === 'good' && t !== m && t !== sec) : null;
    const P = (arr, k) => pick(arr, seed + (ctx.slot || 0) + k), hedge = (t, s) => s && t.conf < 0.55 ? s + P([' Yine de tek koşudan kesin konuşmak zor.', ' Bunu birkaç koşu daha izleyelim.'], t.k) : s;
    // Bugünkü planı değiştiren etken (his, efor, ayırılan süre, toparlanma) notun başında: sporcu planın neden değiştiğini önce okur (ChatGPT incelemesi 2)
    const o = w.cut && w.why ? weekPlan(A).ses[w.ses] : null, oph = o && { thr: 'eşik antrenmanını', int: 'interval antrenmanını', spd: '5K temposu antrenmanını', long: 'uzun koşuyu' }[o.k];
    const wy = w.cut && w.why ? w.why.split(/(?<=\.) /) : [], lead = wy.length ? wy[0] + ' ' + (oph ? 'Bu yüzden planındaki ' + oph + ' bugün kaldırdım; yerine en fazla ' + w.cap + ' dakikalık rahat bir koşu koydum.' : 'Bu yüzden bugünkü koşuyu en fazla ' + w.cap + ' dakikalık rahat bir koşuya indirdim.') + (wy.length > 1 ? ' ' + wy.slice(1).join(' ') : '') + (/yorgun|zorlukta|zor buldun|efor puanı/.test(w.why) && !/bitir/.test(w.why) ? ' İlk birkaç dakika nasıl hissettiğine bak; ağır gelirse erken bitirmek de olur.' : '') : null;
    if (lead && !yeni(A)) return { lead, paras: [lead, m && [m.obs, hedge(m, m.why), m.act].filter(Boolean).join(' ')].filter(Boolean), said: dedi(m), vals: m && m.v != null ? { [m.k]: m.v } : {}, judged: m && m.k === 'Uyum' ? m.id || null : null, topics: cand, main: m || null, cut: true };
    if (yeni(A)) { // her söz sahibinin adıyla: asıl konu açık, ötekiler kapalı (önemli uyarı açık); aynı kişinin ikinci sözü ayrı kutu açmaz
      if (!m) { const nx = gunde(A, 5) < 2 && !(goalContext(A)?.left <= 2) && calendar(A, weekPlan(A)).days.slice(1).find(d => d.si != null), sira = nx ? 'sira.' + (CAL_Q.includes(nx.k) ? 'sert' : nx.k === 'long' ? 'uzun' : 'kolay') : 'dinlenme'; // dinlenme gününün öğüdü beş günde iki kez sıradaki koşuya göre
        const t = w.health || w.rec ? N(A, 'hoca', 'ogut.iyiles', {}, w.health ? 0 : 1) : N(A, 'hoca', 'ogut.' + (gecBitti(A) ? 'gece' : { done: 'bitti', rest: sira, long: 'uzun', thr: 'sert', int: 'sert', spd: 'sert' }[w.kind] || 'kolay'));
        return { lead: t, paras: [t], kutu: [{ kim: 'hoca', t: [t], ac: true }], said: [], judged: null, topics: [], main: null }; }
      const temkin = t => t.conf < 0.55 && t.k !== 'Son koşu' ? N(A, 'hoca', 'ogut.temkin') : null, say = t => [BIR(t.obs, t.why, temkin(t)), t.act].filter(Boolean), kutu = [{ kim: m.kim, t: say(m), ac: true }];
      for (const t of [sec, good]) if (t) { const e = kutu.find(b => b.kim === t.kim); if (e) e.t.push(t === good ? N(A, 'hoca', 'ogut.ornek', { metin: lc1(t.obs) }, 1 + gunde(A, 2)) : BIR(t.obs, t.s >= 0.55 && t.why)); else kutu.push({ kim: t.kim, t: say(t), ac: t.tone === 'warn' && t.s >= 0.6 }); }
      return { lead: m.obs, paras: kutu.map(b => b.t.join(' ')), kutu, said: [...dedi(m), m.dv && m.dv.load && 'Yük', ...dedi(sec), ...dedi(good)].filter(Boolean), vals: Object.fromEntries([m, sec, good].filter(t => t && t.v != null).map(t => [t.k, t.v])), judged: [m, sec].find(t => t && t.k === 'Uyum')?.id || null, topics: cand, main: m, ...gorKap([m, sec, good]) }; }
    if (!m) { const k = w.kind === 'done' ? 'rest' : ['thr', 'int', 'spd'].includes(w.kind) ? 'q' : TIPS[w.kind] ? w.kind : 'easy', o = w.health ? 'Bugün tek işin iyileşmek; plan seni bekler.' : w.rec ? 'Bugün vücudunu dinle, acelemiz yok.' : TIPS[k][dI % 6];
      return { lead: o, paras: [o], said: [], judged: null, topics: [], main: null }; }
    const p1 = [m.obs, hedge(m, m.why)].filter(Boolean).join(' ');
    let p2 = '';
    // "Son koşun da bunun bir örneği" yalnız ikinci konu son koşunun kendisiyse (Hacim gibi konular koşu değil)
    if (sec) { const rel = m.tone === sec.tone && ({ Yoğunluk: ['Uyum', 'Son koşu', 'Takip'], Ara: ['Son koşu'] }[m.k] || []).includes(sec.k); p2 = (rel ? 'Son koşun da bunun bir örneği: ' + lc1(sec.obs) : sec.obs) + (sec.s >= 0.55 && !rel && sec.why ? ' ' + sec.why : '') + (!m.act && sec.act ? ' ' + sec.act : ''); }
    if (good) p2 += (p2 ? ' ' : '') + P(['İyi haber de var: ', 'Bu arada, '], 'g') + lc1(good.obs);
    return { lead: m.obs, paras: [p1, p2, m.act].filter(Boolean), said: [...dedi(m), m.dv && m.dv.load && 'Yük', ...dedi(sec), ...dedi(good)].filter(Boolean), vals: Object.fromEntries([m, sec, good].filter(t => t && t.v != null).map(t => [t.k, t.v])), judged: [m, sec].find(t => t && t.k === 'Uyum')?.id || null, topics: cand, main: m, side: p2 && !(sec && sec.tone === 'warn' && sec.s >= 0.6) ? p2 : null }; // side: "Başka neler var?" altına gidecek ikinci konu; önemli bir uyarıysa notta açık durur
  }
  // koşu sonrası yorum: bulguları bir antrenör konuşması gibi bağlar
  // Koşu yorumu: tür cümlesi + en önemli iki bulgu, kalıp açılış ve rastgele bağlaç yok; önce iyi haber, düzeltme en sonda.
  // Kullanılan bulgular rep.lead'e yazılır: ayrıntı listesi yalnız geri kalanları gösterir (aynı cümle iki kez yazılmaz).
  function runNote(rep, r) {
    const tur = rep.items.find(i => i.k === 'Tür'), skip = ['Tür', 'Km', 'Yük', 'Temiz'], EV = ['Bant', 'Olay', 'Hızlanma', 'Duruş'];
    let top = rep.items.filter(i => !skip.includes(i.k) && i.s >= 0.5).slice(0, 2);
    if (!top.length) top = rep.items.filter(i => !skip.includes(i.k) && i.s >= 0.25).slice(0, 1);
    // koşu içi olaylar bir bütün: biri öndeyse hepsi ve "nasıl ayıklandı" cümlesi birlikte anlatılır, yanına en çok bir başka bulgu
    const ev = top.some(i => EV.includes(i.k)) ? rep.items.filter(i => EV.includes(i.k)).concat(rep.items.filter(i => i.k === 'Temiz')) : [];
    const rest = top.filter(i => !EV.includes(i.k)).slice(0, ev.length ? 1 : 2).sort((a, b) => (a.tone === 'warn') - (b.tone === 'warn'));
    const L = [tur, ...rest.filter(i => i.tone !== 'warn'), ...ev, ...rest.filter(i => i.tone === 'warn')].filter(Boolean);
    rep.lead = L;
    // "Öte yandan" yalnız iyi bir haberin ardından gelen uyarıda; nötr cümleden sonra karşıtlık yok
    return L.map((x, i) => i > 0 && x.tone === 'warn' && L[i - 1].tone === 'good' ? 'Öte yandan ' + lc1(x.t) : x.t).join(' ');
  }


  // 5.4 Koşu incelemesi (koşu raporunun yanında, saf): tekrarlar tablosu, plana uyum, nabız kayması, benzer koşular,
  // bölge grubuna göre uyaran ve sonraki koşu. ctx.adv: o günlerin önerileri ({d: gün başı, kind, type}).
  function runReview(r, s, rep, A, ctx = {}) {
    const out = {}, time = s && s.time, hr = s && s.heart_rate;
    // (a) interval: cümleler, eşik nabzının üstünde geçen süre ve önceki interval koşuları
    // "azami nabzın %90'ı" kullanılmadı: eşiği azaminin %94'ünde olan koşucuda o sınır eşiğin altında kalıyor, tempo koşusu da geçiyor
    const iv = rep.iv;
    if (iv) { const above = hr ? time.reduce((a, t, i) => a + (i && hr[i - 1] >= A.lthr ? Math.min(30, t - time[i - 1]) : 0), 0) : 0; out.iv = { ...iv, say: ivSay(A, iv.sum, r.wx?.temperature), above, past: ivPast(A, r, iv.sum) }; }
    // (b) plana uyum: koşunun antrenman gününe (04:00 sınırı) verilmiş öneri
    const adv = !isPart(A, r) && advOn(ctx.adv, r.t); // antrenmanın parçası plana ana kayıtla uyar
    if (adv) { const k = rep.kind.k, easyK = ['easy', 'rec'].includes(adv.kind), ok = adv.kind === 'rest' ? false : easyK ? (A.perf[r.id]?.hr ? !easyOver(A, adv, A.perf[r.id].hr) : null) : adv.kind === 'long' ? isL({ k }) : isQ({ k }) && !rep.brk;
      out.plan = { said: adv.kind === 'rest' ? 'dinlenme günü' : lc1(KRUN[adv.kind] || adv.type), did: lc1(krun(rep.kind) || rep.kind.name), ok };
      // uzun koşu önerisinin nabız sınırı da var: mesafe tuttu ama ortalama sınırı 3+ atım geçtiyse uyum tam değil
      const hh = A.perf[r.id] && A.perf[r.id].hr, cap = easyCap(A, adv);
      if (adv.kind === 'long' && ok && easyOver(A, adv, hh) && !/maraton temposunda/.test(adv.text || '')) out.plan = { ...out.plan, ok: false, did: 'uzun koşuyu sınırın (' + cap + ') üstünde bir nabızla (' + r0(hh) + ')' };
      const dv = offPlan(A, r, ctx.adv, 'o gün', iv && iv.sum); if (dv) Object.assign(out.plan, { ok: false, say: yeni(A) ? dv.obs : dv.fact }); }
    // plandaki tekrarlar tutuyorsa sayıları yan yana (belirgin fark offPlan'dan söylendi)
    const D = iv && out.plan && !out.plan.say && CAL_Q.includes(adv.kind) && doseOf(adv.text);
    if (D && yeni(A)) out.plan.more = N(A, 'hoca', 'uyum.rapor.tekrar', { t: D.say, tempo: D.pace && fmtPace(D.pace), k: iv.sum.n, sure: durS(iv.sum.dur) }, D.pace ? 1 : 0).replace(D.sec ? '' : / Hızlı koştuğun toplam süre .*$/, '') + (D.pace && D.sec ? ' Hızlı koştuğun toplam süre istediğime yakın.' : '');
    else if (D) out.plan.more = 'Planda ' + (D.pace ? fmtPace(D.pace) + '/km ile ' : '') + D.say + ' vardı; sen ' + iv.sum.n + ' kez ' + durS(iv.sum.dur) + ' koştun.' + (D.sec ? ' Hızlı koştuğun toplam süre plana yakın.' : '');
    // (c) nabız kaymasının payları (KAYMA.coz) ve km bazında verim (m/atım)
    // km verimi (grafik) kaymadan bağımsız: kısa ya da değişken tempolu koşuda da çizilir
    out.km = iv || rep.brk ? [] : (rep.splits || []).filter(x => x.len >= 500 && x.hr).map(x => ({ km: x.km, ef: 1000 / x.pace * 60 / x.hr }));
    if (rep.dec) out.drift = rep.dec;
    // (d) benzer koşular: mesafe ±%20, tempo ±%6, nabızlı; nabız bu koşunun temposuna kişisel modelin eğimiyle düzeltilir
    const mhr = x => A.perf[x.id] && A.perf[x.id].hr || null, h0 = mhr(r), b = A.reg && A.reg.b > 0 ? A.reg.b : null; // yalnız ölçülmüş nabız
    if(h0 && !iv) out.similar = peers(A,r);

    // (e) uyaran: koşunun dakikaları piramidin dört katında
    const P = kisi(A), kt = s && s.time && (s.heart_rate || s.distance) ? PIR.katlar(s, P) : A.dec?.[r.id]?.kt;
    if (kt && kt.some(x => x > 0)) { const q = PIR.puan(kt); out.gain = { min: kt, dolu: PIR.dolu(kt), main: q.indexOf(Math.max(...q)) }; }
    // (f) sonraki koşu: yalnız son koşuda, bugünün kararından
    if (ctx.next) out.next = ctx.next;
    return out;
  }

  function fmtPace(s) { if (!isFinite(s)) return '–'; s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }


  // Geçmişte zor bir günün ardından bildirilen efor: aynı kolay koşuya yakın,
  // tekrar kullanılmayan başka günlerle eşleştir. Koşu günü başına tek örnek.
  function responsePattern(A) {
    const j=A.prefs?.journal||{}, today=lday(A.now), high=new Set(), attempted=new Set(), days=new Map();
    for(const r of A.runs){
      const k=lday(r.t);if(k<today-121||k>today)continue;
      const note=j['run'+r.id], e=+note?.effort, h=A.perf[r.id]?.hr;
      if(e>=8||!isPart(A,r)&&(h>=.95*A.lthr||A.dec?.[r.id]?.k==='int')||note?.reason==='race')high.add(k);
      if(attempted.has(k)){days.delete(k);continue}
      attempted.add(k);
      if(k<today-120||!(e>=1&&e<=10&&r.time>=900&&h>0&&h<A.lthr*RM.EASY_MAX&&r.v>0)||note.reason)continue;
      days.set(k,{k,r,e});
    }
    const slow=[],controls=[];
    for(const x of days.values()){
      if(high.has(x.k-1))slow.push(x);
      else if(!high.has(x.k-2))controls.push(x);
    }
    const pairs=[];
    for(const a of slow.reverse()){
      let i=-1,best=Infinity;
      controls.forEach((b,n)=>{
        const x=a.r,y=b.r,dt=Math.abs(a.k-b.k);
        if(x.sport!==y.sport||dt>42||Math.abs(x.time/y.time-1)>.2||Math.abs(x.v/y.v-1)>.06)return;
        const heat=Math.abs(x.wx?.temperature-y.wx?.temperature);
        if(heat>6)return;
        const loss=dt/42+5*Math.abs(x.time/y.time-1)+16*Math.abs(x.v/y.v-1);
        if(loss<best){i=n;best=loss}
      });
      if(i!==-1){const b=controls.splice(i,1)[0];pairs.push({a:a.k,b:b.k,d:a.e-b.e,min:a.r.time/60})}
    }
    const n=pairs.length, mid=n?median(pairs.map(x=>x.d)):null, count=pairs.filter(x=>x.d>=1).length;
    const reliable=n>=4 && mid>=2 && count/n>=.75 && pairs[0].a>=today-35;
    return {n,mid,count,pairs,active:reliable&&high.has(today-1),reliable,
      cap:reliable?Math.max(10,Math.min(30,Math.floor(median(pairs.map(x=>x.min))*.8))):null};
  }

  // İleri doğrulama. Aynı günün bütün koşuları tahmin katında birlikte tutulur.
  function validatePulse(pool, perf) {
    const samples=pool.filter(r=>Number.isFinite(r.wx?.temperature) && Number.isFinite(perf[r.id]?.hr));
    const errors=[], warm=12;
    for(let i=Math.max(warm,samples.length-60);i<samples.length;i++){
      const r=samples[i], past=samples.slice(0,i).filter(q=>lday(q.t)<lday(r.t));
      if(past.length<warm)continue;
      const v=past.map(q=>q.v),t=past.map(q=>q.wx.temperature),h=past.map(q=>perf[q.id].hr);
      if(r.v<Math.min(...v)||r.v>Math.max(...v))continue;
      const f=RM.linreg(v,h),g=RM.linreg2(v,t,h);
      if(!f||f.b<=0||!g||g.b<=0||!Number.isFinite(g.c))continue;
      const base=f.a+f.b*r.v, extrap=g.a+g.b*r.v+g.c*r.wx.temperature;
      const est=inBand(r.wx.temperature,[Math.min(...t),Math.max(...t)])?extrap:base;
      errors.push([base-perf[r.id].hr,extrap-perf[r.id].hr,est-perf[r.id].hr]);
    }
    const metric=i=>{const x=errors.map(y=>y[i]);return x.length?{mae:mean(x.map(Math.abs)),bias:mean(x),median:median(x.map(Math.abs))}:null};
    const simple=metric(0),weather=metric(1);
    return {n:errors.length,simple,weather,guarded:metric(2),prefer:errors.length>=6 && weather.mae+.2<simple.mae && metric(2).mae<=simple.mae+.2, // hava tek yönde soğurken her koşu görülmüş aralığın dışındadır, son ölçü basit modele eşit çıkar: küçük fark kararı çevirmesin
     
      v:pool.length?[Math.min(...pool.map(r=>r.v)),Math.max(...pool.map(r=>r.v))]:null,
      temp:samples.length?[Math.min(...samples.map(r=>r.wx.temperature)),Math.max(...samples.map(r=>r.wx.temperature))]:null};
  }
  // Kolay tempo ileri sınaması: kolay nabızla (Z2 üst sınırı ve altı) koşulmuş her koşuda, yalnız ondan önceki 180 günün
  // nabız–hız modeliyle o nabızdaki tempo tahmin edilir. bias > 0: model gerçeğinden yavaş (sn/km).
  // shortcut: sıcaklıksız basit model (vAtHr'nin çoğu zaman kullandığı); regT seçiliyse onu da sınamak gerekir.
  function easyCheck(A) {
    const hi = RM.hrZones(A.lthr)[1].hi, sp = A.prefs && A.prefs.modelSport, H = r => A.perf[r.id].hr;
    const ok = r => sp ? r.sport === sp : r.sport !== 'VirtualRun' && r.sport !== 'TrailRun', W = (A.withHr || []).filter(ok), out = [];
    for (const r of W) {
      if (H(r) > hi) continue;
      const past = W.filter(q => q.t > r.t - WIN.model * DAY && lday(q.t) < lday(r.t));
      if (past.length < 8) continue;
      const f = RM.linreg(past.map(q => q.v), past.map(q => H(q)));
      if (!f || !(f.b > 5) || !(f.r2 > 0.3)) continue;
      const v = Math.max(1.2, (H(r) - f.a) / f.b);
      out.push({ id: r.id, t: r.t, hr: H(r), pace: 1000 / r.v, pred: 1000 / v, err: 1000 / v - 1000 / r.v });
    }
    return out.length ? { n: out.length, bias: mean(out.map(x => x.err)), mae: mean(out.map(x => Math.abs(x.err))), list: out } : { n: 0 };
  }
  // Her spor gününde ilk uygun koşu ve o koşu başlarken geçerli olan son öneri.
  // A.runs eskiden yeniye sıralıdır. Sonradan değişen eşik ve model geçmişe uygulanmaz.
  function advCheck(A, adv = []) {
    const today = lday(A.now), days = new Set(), errors = [];
    let inHr = 0, above = 0;
    for (const r of A.runs) {
      const day = lday(r.t);
      if (r.t > A.now || today - day >= 180 || days.has(day) || !(r.time >= 900)) continue;
      const p = A.perf?.[r.id], hr = p?.hr0 ?? p?.hr;
      if (!Number.isFinite(hr) || hr <= 0) continue;
      const a = advOn(adv, r.t);
      if (!a || (a.kind && !['easy', 'rec', 'long'].includes(a.kind)) || !Number.isFinite(a.hrLo) || !Number.isFinite(a.hrHi) || a.hrLo > a.hrHi) continue;
      days.add(day);
      if (hr > a.hrHi) { above++; continue; }
      if (hr < a.hrLo) continue;
      inHr++;
      const v = r.v0 ?? r.v ?? r.dist / r.time;
      if (![a.vLo, a.vHi, v].every(x => Number.isFinite(x) && x > 0)) continue;
      // Hızların değil, iki uçtaki kilometre sürelerinin ortası. Artı değer tahminin daha yavaş olduğunu gösterir.
      const err = (1000 / a.vLo + 1000 / a.vHi) / 2 - 1000 / v;
      if (Number.isFinite(err)) errors.push(err);
    }
    const paceErr = { n: errors.length, bias: errors.length ? mean(errors) : null,
      mae: errors.length ? mean(errors.map(Math.abs)) : null };
    return { n: days.size, inHr, above, paceErr };
  }
  const inBand=(x,b)=>Number.isFinite(x)&&(!b||(x>=b[0]&&x<=b[1]));
  const MODEL_D = 4; // beklenen nabızdan sapma ancak modelin olağan hatasını (3–4 atım) aşınca söylenir
  function pulseAt(A,v,t) {
    if(!inBand(v,A.validation?.v))return null;
    const temp=A.regT&&inBand(t,A.validation?.temp), f=temp?A.regT:A.reg;
    if(!f||!(f.b>0))return null;
    const h=f.a+f.b*v+(temp?f.c*t:0);
    return h>A.rest && h<=A.hrmax?h:null;
  }
  // Yarış tahmininin olası aralığı: geçmiş sınamaların (backtest) hata büyüklüğü (karesel ortalama ≈ üçte iki olasılık).
  // En uzun sınanan mesafenin 1,5 katından uzağı için aralık yok: kısa eforlardan maraton tahmini sistematik iyimser (Vickers ve Vertosick 2016).
  function predRange(bt, d, t) {
    const e = (bt || []).filter(x => Number.isFinite(x.err)); if (e.length < 3 || !(t > 0) || d > 1.5 * Math.max(...e.map(x => x.d))) return null;
    const s = Math.sqrt(mean(e.map(x => x.err ** 2))); return { n: e.length, s, lo: t * (1 - s), hi: t * (1 + s) };
  }
  // Dakika dakika yoğunluk: 30 sn'lik nabız dizisi olan koşularda her dilim kendi bölgesine; dizi yoksa koşu ortalaması
  function timeMix(A) {
    const b = [0, 0, 0], put = (h, s) => { b[h < RM.EASY_MAX * A.lthr ? 0 : h < 0.95 * A.lthr ? 1 : 2] += s; }; let n = 0, all = 0;
    for (const r of A.recent) { const hs = A.hsOf(r), h = A.measuredHr(r); if (hs) { n++; all++; hs.forEach(x => put(x, r.time / hs.length)); } else if (h) { all++; put(h, r.time); } }
    const T = b[0] + b[1] + b[2]; return n && n >= all / 2 ? { mix: b.map(x => x / T), n, all } : null;
  }
  function raceEvidence(A,d,bt=[]) {
    const rows=A.runs.filter(r=>r.t>A.now-365*DAY && r.sport!=='VirtualRun'&& r.dist>=.8*d && r.dist<=1.2*d);
    const err=bt.filter(x=>Math.abs(x.d/d-1)<.03 && Number.isFinite(x.err));
    const pred=A.pred(d),supported=!!pred && (rows.length>0 || A.eff.some(e=>e.d>=.8*d&&e.d<=1.2*d));
    return {supported, n:rows.length, last:rows.at(-1)?.t, count:err.length,
      mae:err.length>=3?mean(err.map(x=>Math.abs(x.err))):null,
      text: (rows.length?'Son bir yılda bu mesafeye yakın '+rows.length+' koşun var; sonuncusu '+new Date(rows.at(-1).t).toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric'})+'. ':'Son bir yılda bu mesafeye yakın koşun yok. ')+
        (err.length>=3 ? 'Bu mesafede geçmişteki '+err.length+' süre ortalama %'+num1(mean(err.map(x=>Math.abs(x.err)))*100)+' farkla tahmin edildi.' : 'Tahminin bu mesafede ne kadar tuttuğunu görmek için en az üç hızlı koşu gerekiyor.')};
  }

  // Yarış tarihine bağlanan haftalık tavan. Geçmiş yüklerden bağımsız bir ek plan yaratmaz.
  function goalContext(A) {
    const s=A.prefs||{}, d=+s.goalD, t=Date.parse(s.goalT+'T09:00:00+03:00');
    const left=calDays(t,A.now);
    if(![5000,10000,21097.5,42195].includes(d)||!Number.isFinite(t)||left<0||left>210)return null;
    const span=d>=42000?21:d>=21000?14:7;
    const phase=left===0?'Yarış günü':left<=span?'Azaltma':left<=span+14?'Yarışa hazırlık':'Temel dönem';
    return {d,t,left,phase,scale:left<=6?.5:left<span?.7:1};
  }
  // Zor geçen koşunun sporcunun yazdığı sebebe göre gerekçesi; sebep yazılmadıysa sebep uydurulmaz
  const WHY = {hill:['yokuş','Yokuşta tempo düşmesi normal; bir sonraki yokuşlu koşuda tempoya değil nabza bak.'],
    wind:['rüzgâr','Rüzgârda aynı tempo daha pahalıdır; bugün tempoyu değil nabzı sabit tut.'],
    heat:['sıcak','Sıcakta nabız yükselir; bugün nabzı sabit tut, temponun düşmesine izin ver.'],
    sleep:['uykusuzluk','Uykusuzken rahat tempo bile ağır gelebilir; ilk dakikalar zor geçerse erken bitir.'],
    stop:['mola','Molalar ritmi bozar; bir sonraki koşuda mümkünse kesintisiz koş.'],
    race:['yarış','Yarış eforundan sonra birkaç gün kolay koşmak normaldir.'],
    food:['az yemek','Sert koşacağın gün koşudan iki üç saat önce makarna, pilav ya da ekmek gibi karbonhidratlı bir şey ye; yiyemediysen o gün kolay koş, tempoyu başka güne bırak.'],
    tired:['yorgunluk','Yorgun geçen günün akşamında tempoyu bir iki gün ertele; aynı koşu dinlenmişken hem daha iyi gider hem daha çok kazandırır.'],
    full:['tok karnına koşmak','Bir dahakine öğünle koşunun arasını en az iki saat aç.'],
    stitch:['yan sancısı','Yan tarafına sancı girince yavaşla ya da dur; durunca geçmezse bir doktora görün. Ağrı göğsüne yayılır ya da nefes darlığıyla gelirse hemen acile git.'],
    pace:['hızlı başlamak','Bir dahaki tempoda ilk iki kilometreyi kilometrede 5–10 saniye yavaş aç; gücün kalırsa sonra hızlan.']};
  // yazılan sebebin Eir'deki sözü (WHY'ın aynısı)
  const NEDEN = { hill: 'yokus', wind: 'ruzgar', heat: 'sicak', sleep: 'uyku', stop: 'mola', race: 'yaris', food: 'yemek', tired: 'yorgun', pace: 'hizli', full: 'tok', stitch: 'sanci' }, nedenK = w => 'neden.' + NEDEN[Object.keys(WHY).find(k => WHY[k] === w)];
  // Eir'in öğüdü: yemek ve yan sancısı son iki ayda üçüncü kez yazılıyorsa bunu fark ettiğini söyler. Yan sancısı ağrı girişi sayılmaz, planı değiştirmez.
  const nedenSoz = (A, w) => { const k = nedenK(w), J = A.prefs?.journal || {}, n = ['yemek', 'tok', 'sanci'].includes(k.slice(6)) ? A.runs.filter(r => r.t <= A.now && A.now - r.t < 60 * DAY && WHY[J['run' + r.id]?.reason] === w).length : 0; return N(A, 'beden', n >= 3 ? k + '.sik' : k === 'neden.yemek' && gecBitti(A) ? k + '.gece' : k, { n }); };
  const hardWhy = (r, e, why, today) => { const d = today - lday(r.t), w = WHY[why];
    return ['Bugünkü', 'Dünkü', 'İki gün önceki'][d] + ' koşunu 10 üzerinden ' + e + ' zorlukta buldun' + (w ? ', sebep olarak ' + w[0] + ' yazdın. ' + w[1] : '.'); };
  // Ağrı ve hastalık (günlük girişten). Ağrı: 1 koşarken geçen sızı, 2 koşuda artan ya da ertesi sabaha kalan, 3 topallatan.
  // Ağrı izleme modeli (Silbernagel 2007): koşu sırasında 10 üzerinden en çok 2–3 ve ertesi sabah eski hâline dönen ağrıyla yüklenmeye devam edilebilir.
  // Hastalık "boyun kontrolü" (Eichner 1993; Halle 2020): boyun üstü belirtide kısa kolay koşu, boyun altı (ateş, öksürük, kas ağrısı) belirtide antrenman yok;
  // dönüşte hasta geçen gün sayısı kadar (en az 2) gün kolay. Dün 2+ ağrı yazılıp bugün giriş yoksa bir gün temkinli kalınır.
  function health(A, notes, today) {
    const day = k => notes['day' + k] || {}, c = day(today), pain = +c.pain || 0, ill = c.ill === 'up' || c.ill === 'down' ? c.ill : '';
    const painDays = [0, 1, 2, 3, 4, 5, 6].filter(i => +day(today - i).pain >= 2).length;
    const carry = !('pain' in c) && +day(today - 1).pain >= 2;
    const down = []; for (let i = 1; i <= 14; i++) if (day(today - i).ill === 'down') down.push(today - i);
    const need = Math.max(2, down.length), since = down.length ? today - down[0] : 99, postIll = !ill && since <= need ? { day: since, need } : null;
    const doc = painDays >= 3 ? ' Ağrıyı son bir haftada ' + painDays + ' gün yazdın; birkaç gün içinde geçmezse bir hekime ya da fizyoterapiste görün.' : '';
    const reason = ill === 'down' ? '' : pain >= 3 ? '' :
      pain === 2 ? 'Koşuda artan ya da ertesi sabaha kalan bir ağrı yazdın. Koşarken ağrı artarsa ya da adımın bozulursa dur; ağrı 10 üzerinden 2–3\'ü geçmiyor ve ertesi sabah eski hâline dönüyorsa yüklenmeye devam edebilirsin.' + doc :
      ill === 'up' ? 'Burun akıntısı ya da hafif boğaz gibi boyun üstü belirtiler yazdın. Bu durumda kısa ve kolay bir koşu genelde sorun olmaz; ilk 10 dakikada kendini kötü hissedersen bırak.' :
      postIll ? 'Hastalıktan sonraki ' + postIll.day + '. gün. Ateşli bir hastalıktan sonra hasta geçen gün sayısı kadar kolay koşmak, yeniden hastalanmayı ve aşırı yorulmayı önler; ' + (postIll.need - postIll.day + 1 > 1 ? 'bugünle birlikte ' + (postIll.need - postIll.day + 1) + ' gün kolay gidiyoruz.' : 'bugün son kolay gün.') :
      carry ? 'Dün ağrı yazmıştın, bugün nasıl olduğunu girmedin; temkinli gidiyorum. Ağrı geçtiyse aşağıdaki “Bugünkü planı hâline göre ayarla” kısmında “Yok” seçip kaydet, plana dönerim.' : '';
    let illDays = 0; if (ill === 'down') { illDays = 1; while (day(today - illDays).ill === 'down') illDays++; }
    const illCarry = !('ill' in c) && day(today - 1).ill === 'down';
    return { pain, ill, painDays, illDays, illCarry, carry, postIll, doc, soft: !!reason, cap: pain === 2 || carry ? 20 : 30, reason };
  }
  function contextOf(A) {
    const last=lastRun(A), today=lday(A.now), notes=eirKayit(A);
    const check=notes['day'+today]||{}, recent=A.runs.filter(r=>today-lday(r.t)<14);
    const effort=r=>+notes['run'+r.id]?.effort||0;
    const heavy=recent.filter(r=>effort(r)>=8 && today-lday(r.t)<=2);
    const easy=recent.filter(r=>A.perf[r.id]?.hr>0 && A.perf[r.id].hr<A.lthr*RM.EASY_MAX && effort(r)>0);
    const strain=easy.slice(-2).filter(r=>effort(r)>=7);
    const pattern=responsePattern(A), H=health(A,notes,today), soft=pattern.active||check.state==='tired'||heavy.length>0||strain.length>=2||H.soft;
    return {...H,pattern,check,soft,limit:check.minutes>0?+check.minutes:null,goal:goalContext(A),
      reason:H.reason?H.reason:check.state==='stop'?'Bugün dinlenmek istediğini kaydettin.':check.state==='tired'?'Bugün yorgun hissettiğini söyledin.':heavy.length?hardWhy(heavy.at(-1),effort(heavy.at(-1)),notes['run'+heavy.at(-1).id]?.reason,today):pattern.active?'Zor günlerden sonra benzer koşulara daha yüksek efor puanı verdin.':strain.length>=2?'Nabzın düşük kalsa da son iki kolay koşuyu zor buldun.':''};
  }
  // Isınma (10 dk) + soğuma (8 dk) + n tekrar + aralar (2 dk) km olarak; pace dk/km
  function qualCost(A,kind,pace){
    const t=kind==='thr'?8:kind==='int'?3:(A.pred(5000)||1500)/300;
    const fast=kind==='thr'&&A.mlss?Math.min(pace,1000/A.mlss/60):kind==='spd'?t:pace*.8;
    return {t,cost:n=>18/pace+(kind==='spd'?n:t*n/fast)+Math.max(0,n-1)*2/pace};
  }
  const qualNeed=(A,kind,pace)=>qualCost(A,kind,pace).cost(2);
  function fitSession(A,s,minutes,maxN) {
    const pace=minutes||6.5, room=pace*s.km;
    if(!['thr','spd','int'].includes(s.k))return;
    const {t,cost}=qualCost(A,s.k,pace);
    let count=Math.min(maxN||9,yeni(A)&&EIR.etki(A).tekrar||9,s.k==='thr'?3:4); // haftada 15–35 km koşanda VO2max ≤ 4 × 3 dk, 5K temposu ≤ 4 × 1 km (Gemini denetimi kural 5)
    while(count && cost(count)>s.km)count--;
    if(count<2||!minutes||room<20) {
      s.k='easy';s.name='Kolay';s.text=num1(s.km)+' km konuşabilecek kadar rahat. Isınma ve tekrarlar bu mesafeye sığmıyor.';return;
    }
    s.dose={count,km:cost(count),minutes:18+count*t+2*(count-1)};
    const zone=RM.hrZones(A.lthr)[3];
    const pz=A.V.v?RM.paceZones(A.V.v):null, p5=A.pred(5000)?fmtPace(A.pred(5000)/5)+'/km, ':'';
    const unit=s.k==='thr'?'8 dk eşik temposu ('+(A.mlss?fmtPace(1000/A.mlss)+'/km, ':'')+'nabız '+zone.lo+'–'+zone.hi+')':s.k==='spd'?'1 km 5K temposu'+(p5?' ('+p5.slice(0,-2)+')':''):'3 dk VO2max temposu'+(pz?' ('+fmtPace(1000/pz[3].slow)+'/km)':'');
    const pc=s.k==='thr'?A.mlss&&1000/A.mlss:s.k==='spd'?A.pred(5000)&&A.pred(5000)/5:pz&&1000/pz[3].slow;
    s.say='Önce 10 dakika rahat ısın. Sonra '+(pc?fmtPace(pc)+'/km ile ':{thr:'eşik temposunda ',int:'VO2max temposunda ',spd:'5K temposunda '}[s.k])+count+' kez '+(s.k==='spd'?'1 kilometre':t+' dakika')+' koş'+(s.k==='thr'?' (nabız '+zone.lo+'–'+zone.hi+')':'')+', aralarda 2 dakika çok yavaşla. 8 dakika soğumayla bitir.';
    s.text=num1(s.km)+' km: 10 dk rahat ısınma, '+count+' × '+unit+', aralarda 2 dk çok yavaş koşu, sonra 8 dk soğuma.';
    if(yeni(A))EIR.yazim(A,s); // tempo istenmeyen dönemde (kan bağışı, sıcak, tempoyu tutturamayan) zorlukla yazılır
  }

  // Dün koşu önermiştim ve koşu yoksa söylenir (telafi istenmez): plan sessizce değişince sporcu neyin kaybolduğunu anlamıyordu.
  // Üst üste kaçırılan günlerde yalnız ilkinde söylenir.
  const serbest = A => yeni(A) && EIR.serbest(A.prefs); // koşularını güne bağlamak istemeyen
  function missed(A) {
    A = sozlu(A); if (serbest(A)) return null; // koşu güne bağlı değilse kaçan gün de yoktur
    const k = lday(A.now) - 1, miss = k => { const a = (A.adv || []).filter(x => lday(x.d + 12 * 36e5) === k).at(-1); return a && !['rest', 'done'].includes(a.kind) && !A.runs.some(r => lday(r.t) === k) && !(yeni(A) && EIR.tasindi(A, k)) ? a : null; };
    const a = miss(k); return a && !miss(k - 1) ? a : null;
  }
  function missedTxt(A, s) {
    const a = missed(A); if (!a) return '';
    const nm = CAL_SES_NAME[a.kind] || lc1(a.type);
    return dayStart(A.now) === weekStart(A.now) ? (yeni(A) ? 'Dünkü ' + nm + ' olmadı, yeni haftaya taşımıyorum. ' : 'Dünkü ' + nm + ' olmadı; yeni haftaya eklemiyorum. ') : s && s.k === a.kind ? 'Dünkü ' + nm + ' olmadı, bugüne aldım. ' : 'Dünkü ' + nm + (yeni(A) ? ' olmadı. Telafi istemiyorum, kalan günleri yeniden dizdim. ' : ' olmadı. Telafi etmene gerek yok; kalan günleri yeniden dizdim. ');
  }
  // Kuvvet antrenmanı: haftada 2 kısa seans aşırı kullanım sakatlıklarını azaltır (Lauersen ve ark. 2014) ve koşu ekonomisini iyileştirir
  // (Blagrove ve ark. 2018). Yalnız sağlıklı dinlenme gününde, sert ya da uzun koşunun ertesinde ve öncesinde değil, haftada en çok 2 kez, art arda değil.
  const STR_TXT = ' İstersen 20 dk kuvvet çalış: 3 tur 10 çömelme, her bacağa 8 geri adım hamle, 15 parmak ucunda yükselme ve 30 sn plank.';
  function strengthOk(A, out, x) {
    if (yeni(A) && EIR.etki(A).kuvvetYok) return false; // zaten çalışan ya da öneri istemeyen
    if (out.kind !== 'rest' || out.health || yeni(A) && (x.check || {}).state === 'stop' || out.type === 'Yarış günü' || (x.goal && x.goal.left <= 2) || out.rec || x.ill || x.postIll || x.pain >= 2 || x.carry || (A.rec && A.rec.level >= 2) || out.ekip || A.L.tsb < -25) return false;
    const k = lday(A.now), ws = weekStart(A.now), adv = A.adv || [];
    if (adv.some(a => lday(a.d + 12 * 36e5) === k - 1 && /kuvvet çalış/.test(a.text || '')) || adv.filter(a => a.d >= ws && lday(a.d + 12 * 36e5) < k && /kuvvet çalış/.test(a.text || '')).length >= 2) return false;
    const y = A.runs.find(r => lday(r.t) === k - 1 && !isPart(A, r)); if (y) { const c = classify(y, A); if (isQ(c) || isL(c)) return false; }
    const cal = calendar(A, weekPlan(A)), t1 = cal.days.find(d => d.d === k + 1); return !(t1 && t1.k && HARD.includes(t1.k));
  }
  function decision(A, preview=false) {
    A = sozlu(A);
    const out = decisionCore(A, preview); if (yeni(A) && !preview) { const K = ekipSoz(weekPlan(A)); out.hoca = K.metin; out.sebep = K.adim ? K.sebep.map(r => cap1(r.kisa) + '.').join(' ') : ''; } // Kheiron'un sözü; sebep: rapor dosyası için ölçülen neden (kartta alt antrenör söyler)
    const x = contextOf(A), R = A.rec; if (yeni(A) && !preview) { if (out.health) out.text = 'Bugün koşu yok.'; if (out.health) out.why = ''; else if (x.reason) out.why = (out.why || '').replace(x.reason, '').trim(); }
    if (out.kind === 'done') return out; let w = out;
    if (x.pain === 1 && !yeni(A)) w = { ...w, why: w.why + ' Hafif bir sızı yazdın; koşarken artarsa ya da adımını bozarsa dur.' };
    // Dinlenik nabız sıçraması ya da HRV düşüşü: hastalık başlangıcı olabilir, sporcuya sorulur (bugün hastalık girişi yoksa; yükselmeyi yeni sert koşu açıklıyorsa sorulmaz)
    if (!('ill' in (x.check || {})) && R && (R.hrv && (R.hrv.drop || R.hrv.both) || R.rhr && R.rhr.up && !(R.cause && R.cause.k === 'run'))) w = { ...w, why: w.why + (yeni(A) ? w.rec ? '' : ' ' + N(A, 'hoca', 'gun.belirti') /* dinlenme metni belirtileri zaten soruyor */ : ' Halsizlik, boğaz ağrısı ya da ateş var mı? Varsa aşağıdaki “Bugünkü planı hâline göre ayarla” kısmından yaz; planı ona göre değiştiririm.'), ask: 'ill' };
    if (!preview && strengthOk(A, w, x)) w = { ...w, text: w.text + STR_TXT, why: w.why + (yeni(A) ? ' ' + N(A, 'hoca', 'gun.kuvvet') : ' Koşusuz günlerde haftada iki kısa kuvvet seansı aşırı kullanım sakatlıklarını azaltır ve koşu ekonomisini iyileştirir.'), str: true };
    return w;
  }
  // Bugün kartı haftalık takvimin bugüne koyduğu oturumu söyler; oturum yoksa dinlenme ve sıradaki koşu. Plan kartı, not ve akşam bildirimi aynı
  // oturumu okur (önce kart planın listesinden kendi sırasıyla seçiyor, takvimin "yarın interval" dediği gün "kolay koşu" diyordu).
  function decisionCore(A, preview=false) {
    const x=contextOf(A), plan=weekPlan(A), cal=calendar(A,plan), st=lastState(A), seed=dayStart(A.now), R=A.rec;
    if(st.cd===0){
      const S0=session(A,st.last.r), dv=offPlan(A,st.last.r,A.adv,''), nS=S0.runs.length, hS=S0.hr||st.last.hr, tomorrow=forecast(A,dayStart(A.now)+DAY+12*36e5);
      return {type:'Koşu tamam',kind:'done',text:num1(S0.dist/1000)+' km '+krun(st.last).toLocaleLowerCase('tr')+' tamam'+(dv?' ('+dv.short+')':'')+(hS?(yeni(A)?', ortalama nabzın ':', ortalama nabız ')+r0(hS):'')+'.'+(yeni(A)&&nS<2?'':' ')+(nS>1?(['','','İki','Üç'][nS]||nS)+(yeni(A) ? ' kaydı tek koşu saydım.' : ' kaydı tek antrenman saydım. '):'')+(yeni(A) ? '' : (A.now-dayStart(A.now)>=20*36e5?'Bu gece':'Bugünün geri kalanında')+' bol su ve uyku.'),tomorrow,
        // yarının "Bugün dinlen" metni bugünün kartında "bugün dinlen" gibi okunuyordu (Gemini günlük okuması, 20 Ara)
        why:serbest(A)?(n=>n?calSay(cal,n.d)+' '+N(A,'hoca','gun.serbest'):N(A,'hoca','gun.haftatamam',{},1))(cal.days.find(d=>d.si!=null)):tomorrow.kind==='rest'?(yeni(A) ? N(A,'hoca','gun.yarin',{},0) : 'Yarın dinlenme günü; bacaklar toparlansın.'):(yeni(A) ? 'Yarın '+(CAL_Q.includes(tomorrow.kind)?lc1(tomorrow.type)+': ':'') : 'Yarın için planım '+lc1(tomorrow.type)+': ')+lc1(tomorrow.text)};
    }
    const K=plan.ekip;
    const day=cal.days[0], nx=cal.days.slice(1).find(d=>d.si!=null), nxt=nx?' '+calSay(cal,nx.d):'';
    const rest=(why,text)=>({kind:'rest',type:'Dinlenme günü',text:(yeni(A) ? text||nxt.trim()||'Bugün koşu yok.' : text||pick(['Bugün koşu yok.','Bugün dinlen.','Bugün bacakların dinlensin.'],seed+'r')+nxt),why});
    const EY=eirNe(A);if(EY&&EY.yok)return {...rest('','Bugün koşu yok.'),health:true}; // sağlık durdurması ve ara: sözü Kheiron'un kartında
    if(EY&&EY.tavan&&cal.days[0]?.si!=null)x.limit=Math.min(x.limit||EY.tavan,EY.tavan); // yoldayken en çok 30 dakika
    if(x.check.state==='stop')return rest(x.reason);
    if(x.ill==='down')return {...rest('Ateş, öksürük ya da kas ağrısı gibi boyun altı belirtilerle koşmak iyileşmeyi uzatır ve nadir de olsa kalp kası iltihabı riskini artırır. Spor hekimlerinin “boyun kontrolü” kuralı: belirti boyun altındaysa antrenman yok.','Bugün koşu yok, tam dinlen. Ateş düşüp belirtiler geçince kısa ve kolay koşularla döneriz.'),health:true};
    if(x.pain>=3)return {...rest('Topallatan ya da yük vermeyi zorlaştıran ağrıyla koşmak küçük bir zorlanmayı sakatlığa çevirebilir.'+(x.doc||' İki üç günde geçmezse bir hekime ya da fizyoterapiste görün.'),'Bugün koşu yok. Ağrıyan yere yük bindirmeyen bir hareket (yüzme, bisiklet) ağrı yapmıyorsa olur.'),health:true};
    if(A.L.tsb < -25)return {...rest((yeni(A) ? N(A,'hoca','gun.asiri',{},0) : 'Son haftaların yükü alışık olduğunun çok üstünde; böyle günlerde koşmak sakatlık riskini artırır.'),(yeni(A) ? N(A,'hoca','gun.asiri',{},1) : 'Bugün tam dinlen. İstersen 20–30 dk yürüyüş ya da hafif esneme.')),type:'Dinlen'};
    if(yeni(A)&&x.goal?.left===0)return {...rest(N(A,'hoca','yaris.gun',{},1),N(A,'hoca','yaris.gun',{},0).replace(/^Bugün yarış günün\. /,'')),type:'Yarış günü'};
    if(yeni(A)&&R&&R.hrv&&R.hrv.drop&&R.hrv.both)return {...rest(N(A,'hoca','gun.ikili',{},0),N(A,'hoca','gun.ikili',{},1)),type:'Dinlen',rec:true};
    if(x.goal?.left===0)return {...rest('Yarışa ek bir antrenman koymadım. Yeni ayakkabı, yeni yiyecek ya da yeni tempo denemenin günü değil; alıştığın gibi yap.','Bugün yarış günü. 10–15 dk çok yavaş koşuyla ısın, sonunda 3–4 kez 20 saniyelik hızlanma yap. İlk kilometreyi hedef temponun birkaç saniye yavaşında aç, son üçte birde hızlan.'),type:'Yarış günü'};
    // HRV ani düşüşü + dinlenik nabız yükselmesi: toparlanamama ya da başlayan hastalık (Hirten 2021; Mishra 2020)
    if(R&&R.hrv&&R.hrv.drop&&R.hrv.both)return {...rest((R.hrv.drop==='two'?'HRV\'n son iki gecedir normalinin belirgin altında':'HRV\'n bu sabah normalinin çok altında')+' ('+r0(R.hrv.now)+' ms, normalde '+r0(R.hrv.base)+') ve dinlenik nabzın yükseldi. Bu ikili toparlanamadığını, bazen de başlayan bir hastalığı gösterir (Hirten 2021; Mishra 2020). Bir gün dinlenmek bir şey kaybettirmez; hastayken antrenman iyileşmeyi uzatır.','Bugün koşu yok. Hafif yürüyüş olur; halsizlik, ateş ya da boğaz ağrısı varsa tamamen dinlen.'),type:'Dinlen',rec:true};
    if(EY&&EY.kolay&&!preview)return {kind:'easy',type:'Kolay koşu',text:'En fazla '+EY.kolay+' dakika rahat koş, nabzın '+easyHi(A)+' altında kalsın. Süreyi doldurmak zorunda değilsin.',ses:-1,cut:true,cap:EY.kolay,min:EY.kolay,why:''}; // Kheiron'un kartında seçilen kısa koşu
    if(x.limit && x.limit<10)return rest((yeni(A) ? 'Bugün yalnız '+x.limit+' dakikan var. Koşuyu buna sıkıştırmayalım, bir gün dinlen.' : 'Ayırabildiğin süre '+x.limit+' dakika. Plandaki seansı sıkıştırmayalım.'));
    const open=cal.days.filter(d=>d.si!=null), hardY=st.cd===1&&st.hard;
    // takvimin boş gününde süre yazan sporcu koşmak istiyor demektir: sıradaki kolay oturum (yoksa ilk oturum) kısa ve rahat bugüne gelir
    const extra=day.si==null&&x.limit&&!(hardY&&A.wkN<=4)&&open.length?open.find(d=>['easy','rec'].includes(d.k))||open[0]:null, s=plan.ses[(extra||day).si];
    // kolay ya da uzun önerdiğim günde sert koştuysan o koşu haftanın sert seansı sayılır (weekPlan); ertesi gün bir kez söylenir
    const a1=st.cd===1&&advOn(A.adv,st.last.r.t), swap=a1&&['easy','rec','long'].includes(a1.kind)&&st.last.measured&&isDoneQ(st.last,A)?' Dün '+(CAL_SES_NAME[a1.kind]||lc1(a1.type))+(yeni(A) ? ' vermiştim, sert koştun. O koşuyu bu haftanın sert koşusu saydım, ikincisini koymuyorum.' : ' demiştim; sert geçtiği için o koşuyu bu haftanın sert koşusu saydım.'):'';
    if(!s){
      const left=plan.ses.filter(q=>!q.done&&!q.opt).length, done=plan.ses.filter(q=>q.done).length;
      if(K&&(K.kay||plan.lim.bos===day.d))return {...rest(K.kay?'Haftanın planı duruyor, yalnız '+K.d.ad+' gün değiştirdi.':'',K.kay?'Koşmak istersen en fazla '+EKA.kisaDk.alt+' dakika, çok hafif.'+nxt:undefined),ekip:true,cal:!!nx};
      const GK=yeni(A)&&hardY?gunKos(A,lday(st.last.r.t)):{n:1}, why=hardY?(GK.n>1?'Dün '+ciftSay(GK.n)+' koşuda toplam '+num1(GK.km)+' km koştun. ':'Dün '+num1(session(A,st.last.r).dist/1000)+' km '+kosAd(A,st.last))+(GK.n>1?'':yeni(A) ? ' yaptın'+(st.last.hr?', nabzın '+r0(st.last.hr)+' civarındaydı':'')+'. ' : ' yaptın'+(st.last.hr?' (nabız '+r0(st.last.hr)+', eşiğin '+pcP(st.last.f)+')':'')+'. ')+pick(isDoneQ(st.last,A)?(yeni(A) ? [N(A,'hoca','gun.ertesi.sert')] : ['Sert koşunun ertesi dinlenme günü; vücut asıl gelişimi dinlenirken yapar.','Yüksek efordan sonra bir gün koşusuz geçsin; kazanım dinlenirken gelir.']):(yeni(A) ? [N(A,'hoca','gun.ertesi.uzun')] : ['Uzun koşunun ertesi bacakları dinlendir; tendonlar uzun yükü 36–72 saatte toparlar.','Uzun koşudan sonra bir gün ara veriyoruz; kaslar depolarını doldursun.']),seed+'rw')+swap:
        x.soft?(yeni(A) ? x.reason+' Bugün zaten koşu koymamıştım, iyi denk geldi. Günü sakin geçir.' : x.reason+' Bugün zaten koşu yoktu, dinlenmeye bak.'):
        nx?((yeni(A) ? !day.bos : !/^(Dinlenme günü|Bu haftanın)/.test(day.why))?day.why+' ':A.wkN<=4?(yeni(A) ? (plan.n>1?N(A,'hoca','gun.arabos',{n:plan.n}):N(A,'hoca','gun.tek'))+' ' : 'Haftadaki '+plan.n+' koşuyu, aralarında boş gün kalacak şekilde dağıtıyorum. '):'')+(yeni(A) ? nx.uzak||nx.why : 'Koşuyu '+(nx.d-day.d===1?'yarına':CAL_DAT[nx.dow])+' koydum: '+lc1(nx.why)):
        left?(yeni(A) ? 'Kalan koşu bu haftaya sığmıyor. Zorla sığdırmıyorum, yeni haftaya da eklemiyorum.' : 'Kalan koşu bu haftaya sığmıyor; yeni haftaya da eklemiyorum.'):
        plan.doneKm>=plan.targetKm&&done<plan.n?(yeni(A) ? N(A,'hoca','gun.haftatamam',{},0) : 'Haftanın mesafe hedefine ulaştın; kalan günler dinlenme.'):(yeni(A) ? N(A,'hoca','gun.haftatamam',{},1) : 'Bu haftanın koşularını tamamladın.');
      return {...rest((preview?'':missedTxt(A))+why+(plan.lim.ret&&!nx&&!left?(plan.lim.ret.sik?' Sıradaki koşun da kolay':' Aradan sonraki '+(plan.lim.ret.n+1)+'. koşun da kolay')+(yeni(A) ? ' olacak.' : ' olsun.'):'')),cal:!!nx};
    }
    const ses=plan.ses.indexOf(s), maxTime=plan.minutes?Math.floor(plan.minutes*s.km):null, near=x.goal?.left<=2, low=K?K.kes:R?.level>=2;
    if(extra||x.soft||near||low||x.limit&&(!maxTime||x.limit<maxTime||s.dose?.minutes>x.limit)){
      const cap=Math.min(x.limit||35,x.pattern.active?x.pattern.cap:35,maxTime??30,near?20:30,K&&K.kes?K.cap:30,x.reason&&x.soft&&x.cap||30);
      if(cap<10)return rest((x.reason?x.reason+' ':'')+(yeni(A) ? 'Bugünkü koşu zaten çok kısaydı, onu da kaldırdım. Dinlenmek sana daha çok yarar.' : 'Plandaki koşu zaten çok kısaydı; bugün onu da bırakıp dinlenmek daha iyi.'));
      // ses: haftalık planda bugünün yerine geçtiği seans; cut: o seans bugün kısaltıldı (plan kartı aynı kararı gösterir)
      return {kind:'easy',type:'Kolay koşu',text:'En fazla '+cap+(yeni(A)?' dakika rahat koş, nabzın '+easyHi(A)+' altında kalsın':' dk rahat koş, nabız '+easyHi(A)+' altında')+'. Süreyi doldurmak zorunda değilsin.',ses,cut:true,cap,min:cap,body:!!(x.reason||near||low),
        why:x.reason||(near?'Yarışa '+x.goal.left+(yeni(A) ? ' gün kaldı. Bugün yalnız bacaklarını açık tutuyoruz.' : ' gün kaldı; bacaklar taze kalsın.'):
          K&&K.kes?K.karar==='kisa'?'':N(A,'hoca','gun.kisalt.toparlanma'):
          low?'Toparlanma göstergelerin düşük: '+R.flags.slice(0,-1).join(', ')+(R.flags.length>1?' ve ':'')+R.flags.at(-1)+'. '+(R.hrv&&(R.hrv.low7||R.hrv.both||R.hrv.z<=-1)?'HRV düşükken kolay, normalken planlı antrenman yapan koşucular aynı sürede daha çok gelişti (Kiviniemi ve ark. 2007).':'Vücut toparlanmamışken sert antrenman hem daha ağır gelir hem de karşılığını tam vermez; bugün kolay koşmak bir şey kaybettirmez.'):
          extra?(yeni(A) ? 'Bugün boş gündü, vakit ayırdığın için kısa ve rahat bir koşu koydum.' : 'Takvimde bugün koşu yoktu; vakit ayırdığın için kısa ve rahat bir koşu koydum.'):(yeni(A) ? 'Bugün '+x.limit+' dakikan var. Asıl koşuyu buna sıkıştırmıyorum, rahat bir koşu yeter.' : 'Bugün '+x.limit+' dakika ayırdın. Tam seansı bu süreye sıkıştırmıyorum.'))};
    }
    const out=sessionCard(A,plan,s,st), dow=dowOf(lday(A.now));
    out.why=(preview?'':missedTxt(A,s))+out.why.trim()+swap;
    if(!K&&R&&R.level===1)out.why+=' Yalnız '+R.flags[0]+'; ısınmada kendini dinle, ağır gelirse kolaya çevir.';
    // hedef yarış: temel dönemde yalnız pazartesi, sonra her koşu günü bir cümle (azaltmadaki kalite gerekçesi bunu zaten söylüyor)
    if(x.goal&&(x.goal.phase!=='Temel dönem'||!dow)&&!(x.goal.phase==='Azaltma'&&CAL_Q.includes(s.k)))out.why='Yarışına '+x.goal.left+(yeni(A) ? ' gün var'+({'Azaltma':', mesafeyi azaltıyorum. ','Yarışa hazırlık':', artık yarış temposuna yakın çalışıyoruz. '}[x.goal.phase]||'. Önce düzeni ve mesafeyi kuruyoruz, hız sonra. ') : ' gün var; '+({'Azaltma':'mesafeyi azaltıyoruz','Yarışa hazırlık':'artık yarış temposuna yakın çalışıyoruz'}[x.goal.phase]||'önce düzen ve mesafe')+'. ')+out.why;
    if(cal.serbest&&!preview)out.why+=' '+N(A,'hoca','gun.serbest.bugun');
    const rm=fuToday(A,out.kind); if(rm)out.text+=' '+rm;
    return {...out,ses:out.kind===s.k?ses:-1};
  }
  // Açık takip maddesi bugünkü seansa uyuyorsa bir cümlelik hatırlatma (Bugün kartı ve bildirim aynı metni okur)
  function fuToday(A, kind) {
    const pc = x => '%' + num1(Math.abs(Math.round(x * 1000) / 10));
    const it = fuGecer(A.fu).filter(x => !x.res && A.now - x.t < FU_DAYS * DAY && A.now > x.t).find(x => x.k === 'hot' ? (x.type === 'long' ? kind === 'long' : ['easy', 'rec'].includes(kind)) : x.k === 'drift' ? kind === 'long' : ['easy', 'long', 'rec'].includes(kind));
    if (!it) return null;
    if (yeni(A)) return N(A, 'hoca', 'kosu.hatirla', { n0: it.hr && r0(it.hr), cap: it.cap, p: num1(Math.abs(Math.round((it.b || 0) * 1000) / 10)) }, it.k === 'hot' ? it.type === 'long' ? 0 : 1 : it.k === 'drift' ? 2 : 3);
    return it.k === 'hot' ? 'Geçen ' + (it.type === 'long' ? 'uzun' : 'kolay') + ' koşunda nabız ortalaman ' + r0(it.hr) + ' olmuştu; bugün sona kadar ' + it.cap + ' altında kal.' :
      it.k === 'drift' ? 'Geçen uzun koşuda nabzın ikinci yarıda ' + pc(it.b) + ' kaymıştı; bugün kilometrede 10–15 saniye daha yavaş başla.' :
      'Geçen benzer koşuda ikinci yarı ' + pc(it.b) + ' yavaştı; bugün ilk iki kilometreyi bilerek sakin geç.';
  }
  function coach(A){return decision(A);}
  function forecast(A,t) {
    if(lday(t)===lday(A.now))return decision(A);
    return {...decision(snapAt(A,t),true),provisional:true};
  }
  // o güne kadar hiç koşulmamış gibi ileri bir an
  function snapAt(A,t) {
    const addDays=lday(t)-lday(A.now),L={...A.L};
    for(let i=0;i<addDays;i++){L.tsb=L.ctl-L.atl;L.ctl*=Math.exp(-1/42);L.atl*=Math.exp(-1/7)}
    return {...A,now:t,ileri:true,L,rec:null,kg:null,ekH:yeni(A)&&weekStart(t)===weekStart(A.now)?ekipHafta(A):null,nextWk:addDays>1&&weekStart(t)!==weekStart(A.now),recent:A.runs.filter(r=>r.t>dayStart(t)+DAY-1-WIN.recent*DAY)};
  }

  // ---- Sohbet: antrenörün günde tek sorusu, tek dokunuşluk cevaplar ve cevaba göre sözü (22 Ara) ----
  // Koşudan sonra nasıl geldiği (cevap efor puanıdır, planı ve sonraki yorumları besler), kaçan koşudan sonra ne olduğu sorulur.
  // chat: 1 cevabın sohbetten verildiğini gösterir; o zaman not aynı şeyi "His" konusuyla yeniden söylemez.
  const ASK_RUN = [[3, 'Rahattı'], [5, 'Normal'], [7, 'Zordu'], [9, 'Çok zordu']], ASK_MISS = [['time', 'Vakit olmadı'], ['tired', 'Yorgundum'], ['mood', 'Canım istemedi'], ['ill', 'Ağrım vardı ya da hastaydım']];
  const ASK_BRK = [['food', 'Az yemiştim'], ['tired', 'Yorgundum'], ['sleep', 'Uykusuzdum'], ['pace', 'Hızlı başladım'], ['heat', 'Sıcaktı'], ['unk', 'Bilmiyorum']]; // yarım kalan tempodan sonra efor yerine sebep sorulur
  const askBrk = A => yeni(A) ? [ASK_BRK[0], ['full', 'Tok karnına koştum'], ...ASK_BRK.slice(1, -1), ['stitch', 'Yan tarafıma sancı girdi'], ASK_BRK.at(-1)] : ASK_BRK;
  function ask(A) {
    const J = A.prefs && A.prefs.journal || {}, last = lastRun(A), cd = last ? calDays(A.now, last.t) : 99, E = (k, d, i) => N(A, 'beden', k, d, i);
    // yeni düzende cevabın karşılığı verildiği günde görünür, gün değişince soru kapanır (gun: cevabın günü; yoksa koşu sayfasından ya da eski düzende yazılmıştır, koşunun günü sayılır)
    const eski = j => yeni(A) && j && (j.gun ? j.gun !== lday(A.now) : cd > 0);
    if (last && cd <= 1) {
      const why = A.dec[last.id]?.brk && (J['run' + last.id]?.reason || '');
      if (why != null && (!why || askBrk(A).some(o => o[0] === why))) { const q = { key: 'run' + last.id, f: 'reason', q: (cd ? 'Dünkü' : 'Bugünkü') + ' tempo neden yarım kaldı?', opts: askBrk(A) }; if (why && eski(J['run' + last.id])) return null; if (yeni(A)) q.q = E('soru.yarim', { gun: cd ? 'dünkü' : 'bugünkü' });
        return why ? { ...q, a: why, say: yeni(A) ? E('cevap.yarim', { ogut: why !== 'unk' && nedenSoz(A, WHY[why]) }, why === 'unk' ? 1 : 0) : why === 'unk' ? 'Olur öyle. Bir sonrakinde de tekrarlanırsa tempoyu birlikte gözden geçiririz.' : 'Anladım. Yukarıdaki notumu buna göre değiştirdim.' } : q; }
      const S0 = session(A, last), j = S0.runs.map(r => ({ key: 'run' + r.id, ...J['run' + r.id] })).filter(x => +x.effort).at(-1);
      if (j && (!j.chat || eski(j))) return null; // efor koşu sayfasından yazılmış: sormaya gerek yok, not onu "His" konusunda okur
      const out = { key: j ? j.key : 'run' + last.id, f: 'effort', q: (cd ? 'Dünkü ' : 'Bugünkü ') + num1(S0.dist / 1000) + ' km sana nasıl geldi?', opts: ASK_RUN }; if (yeni(A)) out.q = E('soru.kosu', { gun: cd ? 'dünkü' : 'bugünkü', km: num1(S0.dist / 1000) });
      return j ? { ...out, a: +j.effort, say: runSay(A, last, +j.effort) } : out;
    }
    const a = missed(A); if (!a) return null;
    const key = 'day' + lday(A.now), v = (J[key] || {}).miss, out = { key, f: 'miss', q: 'Dün ' + (CAL_SES_NAME[a.kind] || 'koşu') + ' olmadı. Ne oldu?', opts: ASK_MISS }; if (yeni(A)) out.q = E('soru.kacan', { a: CAL_SES_NAME[a.kind] || 'koşu' });
    return v ? { ...out, a: v, say: missSay(A, v) } : out;
  }
  // ---- Kilo sorusu (Kerem, 29 Ara): belirgin değişimde sebep sorulur, cevap analizi ve gerekirse haftayı değiştirir ----
  // A.kg: weight() çıktısı (app.js recompute). Cevap journal['kilo'+gün].dn | .up; 28 gün aynı değişimin cevabı sayılır.
  const KG_OPT = { move: 'Daha çok hareket ettim', diet: 'Bilerek az yiyorum', app: 'İştahım azaldı', ill: 'Hastaydım', eat: 'Daha çok yedim', less: 'Daha az hareket ettim', gym: 'Ağırlık çalışıyorum', dry: 'Susuz tartıldım', salt: 'Tuzlu ya da çok yedim', scale: 'Tartı farklıydı', unk: 'Bilmiyorum' };
  const KG_ASK = { dn: ['diet', 'move', 'app', 'ill', 'scale', 'unk'], up: ['eat', 'less', 'gym', 'scale', 'unk'], jdn: ['dry', 'diet', 'app', 'ill', 'scale', 'unk'], jup: ['salt', 'scale', 'unk'] };
  function kgEvent(A) { // son iki haftada 1,5 kg ve üstü sıçrama ya da dört haftada vücut ağırlığının %2'si ve üstü gidiş
    const W = A.kg; if (!W || calDays(A.now, W.last.x) > 14) return null; const j = W.jump;
    // tek ölçümle görülen sıçrama 2 kg'dan sorulur, sonraki ölçümde sürüyorsa 1,5 kg'dan; süregiden düşüşün bir parçasıysa sıçrama değildir
    if (j && calDays(A.now, j.x) <= 14 && j.back < 0.5 && (Math.abs(j.d) >= 2 || W.last.x > j.x) && !(W.dir && Math.abs(W.tot) >= 1.5 * Math.abs(j.d))) return { f: j.d < 0 ? 'dn' : 'up', kg: Math.abs(j.d), days: j.days, jump: true };
    return W.dir && Math.abs(W.tot) >= 0.02 * W.last.y ? { f: W.dir < 0 ? 'dn' : 'up', kg: Math.abs(W.tot), days: W.span, fast: W.fast } : null;
  }
  function kgAns(A, f) {
    const J = A.prefs && A.prefs.journal || {}, d = lday(A.now);
    for (let i = 0; i < 28; i++) { const v = (J['kilo' + (d - i)] || {})[f]; if (v) return { key: 'kilo' + (d - i), v, age: i }; }
    return null;
  }
  function kgAsk(A) {
    const e = kgEvent(A); if (!e) return null; const a = kgAns(A, e.f), opts = KG_ASK[(e.jump ? 'j' : '') + e.f];
    const out = { key: a ? a.key : 'kilo' + lday(A.now), f: e.f, q: 'Kilon ' + e.days + ' gün içinde ' + num1(e.kg) + ' kg ' + (e.f === 'dn' ? 'düştü' : 'arttı') + '. Sence sebebi ne?', opts: (a && !opts.includes(a.v) ? [...opts, a.v] : opts).map(k => [k, KG_OPT[k]]) };
    if (yeni(A)) out.q = N(A, 'beden', 'soru.kilo', { d: e.days, kg: num1(e.kg) });
    if (!a) return out; const S = kgSay(A, e, a);
    return { ...out, a: a.v, age: a.age, say: S.filter(Boolean).join(' '), an: S };
  }
  const kgReal = v => v !== 'dry' && v !== 'scale', kgWant = v => v === 'diet' || v === 'move'; // su ya da tartı farkı gerçek değişim değil; isteyerek verilen kilo planı kısıtlamaz (Kerem, 29 Ara)
  // Haftanın sert ve uzun koşularını kaldıran kilo sebebi. Cevap yoksa plan değişmez: sebebi bilmeden kısıtlamıyoruz.
  function kgWhy(A) {
    const a = kgAns(A, 'dn'); if (!a) return '';
    if (a.v === 'ill' && a.age < 7) return 'hastalıkta kilo kaybettin'; // antrenör kuralı: cevaptan sonra bir hafta kolay
    const e = kgEvent(A); return e && e.f === 'dn' && e.fast && kgReal(a.v) && !kgWant(a.v) ? 'kilon hızlı düşüyor' : '';
  }
  // Cevaba göre [analiz, plana etkisi]
  function kgSay(A, e, { v, age }) {
    const W = A.kg, dn = e.f === 'dn', fast = dn && e.fast && kgReal(v), dk = W.km != null ? W.km - W.km0 : 0, far = Math.abs(dk) >= 3 && Math.abs(dk) >= 0.2 * Math.max(W.km, W.km0), sinir = num1(W.last.y * 0.01);
    const km = far && (dk > 0) === (v === 'move') ? ' Koşuların da bunu söylüyor: önceki dört haftada haftada ' + r0(W.km0) + ' km, son dört haftada ' + r0(W.km) + ' km koştun.' : '';
    const hizli = 'Haftada yaklaşık ' + num1(-W.rate) + ' kg gidiyor. Bu hızda yağla birlikte kas da kaybedilebilir. ', plan = v === 'ill' && age < 7 ? 'Bir hafta boyunca yalnız kolay koşu veriyorum. Hâlâ hastaysan Antrenör\'deki “Bugünkü planı hâline göre ayarla” kısmında belirtini seç.' :
      fast && !kgWant(v) ? 'Kilon bu hızla düşerken yalnız kolay koşu veriyorum. Düşüş haftada ' + sinir + ' kg altına inince sert ve uzun koşular geri gelir.' : '';
    const doc = W.p6 <= -5 ? ' Son altı ayda vücut ağırlığının %' + r0(-W.p6) + ' kadarı gitti; isteyerek vermediysen bir doktora görün.' : ' Düşüş iki hafta daha sürerse bir doktora görün.';
    if (yeni(A)) { // aynı cevaplar, Eir'in dilinde: [analiz, plana etkisi]
      const K = (k, d, i) => N(A, 'beden', 'kilo.' + k, d, i), hz = fast && K('hizli', { r: num1(-W.rate) }), dr = K('doktor', { p: r0(-(W.p6 || 0)) }, W.p6 <= -5 ? 0 : 1), pl = v === 'ill' && age < 7 ? K('hasta.plan', {}, 0) : fast && !kgWant(v) ? K('hizli.plan', { s: sinir }, 0) : null, ayni = K('plan.ayni');
      const kmli = t => km ? t.replace('. ', '. Haftada ' + r0(W.km0) + ' km yerine ' + r0(W.km) + ' km koşmuşsun. ') : t;
      return v === 'scale' ? [K('tarti'), ayni] : dn ? (v === 'dry' ? [K('susuz'), ayni] : v === 'diet' ? [e.jump ? K('bilerek.sicrama') : fast ? BIR(hz, K('bilerek.hizli')) : K('bilerek.yavas'), K('bilerek.plan')] : v === 'move' ? [BIR(hz, kmli(K('hareket'))), K('hareket.plan')] :
        v === 'app' ? [BIR(hz, K('istah'), dr), pl || K('istah.plan')] : v === 'ill' ? [K('hasta'), pl || K('hasta.plan', {}, 1)] : [BIR(hz, K('bilinmiyor'), dr), pl || ayni]) :
        v === 'salt' ? [K('tuz'), ayni] : v === 'less' ? [kmli(K('azhareket')), null] : v === 'gym' ? [K('agirlik'), ayni] : v === 'eat' ? [K('cokyemek'), ayni] : [K('artis', {}, e.jump ? 0 : 1), ayni];
    }
    if (v === 'scale') return ['O zaman bu farkı gerçek kilo değişimi saymıyorum. Hep aynı tartıda, sabah aç karnına tartılırsan gidişi doğru görürüz.', 'Planın aynı kalıyor.'];
    if (dn) return v === 'dry' ? ['Öyleyse giden yağ değil, su. Birkaç ölçüm içinde geri gelmesini beklerim. Susuz koşmak aynı tempoyu ağırlaştırır; koşudan önce suyunu iç.', 'Planın aynı kalıyor.'] :
      v === 'diet' ? [e.jump ? 'Birkaç günde giden kilonun çoğu su ve kaslarındaki karbonhidrattır; yağ daha yavaş gider. Asıl gidişi sonraki ölçümler gösterir.' : fast ? hizli + 'Kasını korumak için her öğünde protein ye.' : 'Hızın yerinde; bu tempoda kasını koruyarak kilo verebilirsin.', 'Kilo verdiğin için planını kolaylaştırmıyorum. Az yemeyi kolay günlere bırak, sert koşudan önce ve sonra öğün atlama.'] :
      v === 'move' ? [(fast ? hizli : '') + 'Daha çok harcayıp aynı kadar yemişsin.' + km + ' Koştuğun günlerde bir öğün daha ekle, yoksa toparlanman gecikir.', 'Kilo verdiğin için planını kolaylaştırmıyorum.'] :
      v === 'app' ? [(fast ? hizli : '') + 'Az yediğin günlerde vücut koşunun yıprattığını onarmakta zorlanır. Az ama sık yemeyi dene.' + doc, plan || 'Planın aynı kalıyor. Aç hissettiğin bir günde sert koşuyu yapma, kolay koş.'] :
      v === 'ill' ? ['Geçmiş olsun. Hastalıkta giden kilonun bir kısmı su ve kastır; iştahın dönünce büyük kısmı geri gelir.', plan || 'Kolay geçen haftan bitti, plan eski hâline döndü.'] :
      [(fast ? hizli : '') + 'Sebebi belli değilse izleyelim: haftada iki kez, sabah aç karnına tartıl.' + doc, plan || 'Planın aynı kalıyor.'];
    return v === 'salt' ? ['Öyleyse artışın çoğu su ve yemektir. Tuz ve karbonhidrat vücutta su tutar; birkaç gün içinde inmesini beklerim.', 'Planın aynı kalıyor.'] :
      v === 'less' ? ['Az hareket ettiğin dönemde aynı kadar yiyince kilo artar.' + km, 'Kilometreni bir anda artırma; planındaki artış yeter.'] :
      v === 'gym' ? ['Öyleyse artışın bir kısmı kas ve kasta tutulan su olabilir. Tartı kası yağdan ayıramaz; aynı nabızdaki tempon bozulmuyorsa sorun yok.', 'Planın aynı kalıyor. Bacak çalışmasını sert koşudan önceki güne koyma.'] :
      v === 'eat' ? ['Fazla yenen günlerde alınan kilonun bir kısmı sudur, kalanı yavaş gider. Kalan kısım aynı tempoyu biraz ağırlaştırır; yokuşta daha çok hissedersin.', 'Planın aynı kalıyor. Bunu daha çok koşarak kapatmaya çalışma; birden artan kilometre sakatlık riskini büyütür.'] :
      [e.jump ? 'Bu kadar kısa sürede artan kilonun çoğu genelde su ve yemektir. Sonraki birkaç ölçümde iniyorsa üzerinde durma.' : 'Sebebi belli değilse yediklerine ve gün içindeki hareketine bir hafta dikkat et; küçük bir fark bile dört haftada birikir.', 'Planın aynı kalıyor.'];
  }
  // takvimde bugünden sonraki ilk koşu: "Yarın 3 km kolay koşu var."
  function nextSay(A) {
    const days = calendar(A, weekPlan(A)).days, i = days.findIndex((d, j) => j && d.si != null), x = days[i];
    return x ? serbest(A) ? 'Sıradaki koşun ' + num1(x.km) + ' km ' + CAL_SES_NAME[x.k] + '.' : (i === 1 ? 'Yarın ' : cap1(CAL_DOW[x.dow]) + ' günü ') + num1(x.km) + ' km ' + CAL_SES_NAME[x.k] + ' var.' : '';
  }
  function runSay(A, last, e) {
    // kolay önerilen günde ortalaması tempoya kaçan koşu sert gün değil, hızlı kaçmış kolay gündür
    const c = classify(last, A), av = advOn(A.adv, last.t), slip = c.k === 'tempo' && av && ['easy', 'rec'].includes(av.kind), hard = !slip && (c.f >= 0.95 || isQ(c) || c.k === 'int'), hi = easyHi(A), over = c.measured && c.hr > hi + 3, uz = offPlan(A, last, A.adv, '')?.what === 'more', nx = nextSay(A), end = x => x + (nx ? ' ' + nx : '');
    if (yeni(A)) { const K = (k, d, i) => N(A, 'beden', 'cevap.' + k, d, i), d = { n: c.hr && r0(c.hr), h: hi };
      return e >= 9 ? K('cokzor', {}, hard ? 0 : uz ? 1 : 2) : end(hard ? K('sert.' + (e >= 7 ? 'zor' : e >= 5 ? 'orta' : 'rahat')) : e >= 7 ? K(uz ? 'zor.uzun' : c.measured && !over ? 'zor.sakin' : 'zor') : e >= 5 ? K('orta', d, over ? 0 : 1) : K('rahat', d, over ? 0 : c.measured ? 1 : 2)); }
    if (e >= 9) return (hard ? 'Sonuna kadar gitmişsin, eline sağlık.' : uz ? 'Önerdiğimden uzun koşunca böyle gelmesi normal.' : 'Bu kadar zorlanmanı beklemiyordum; genelde uykusuzluktan ya da birikmiş yorgunluktan olur.') + ' İki gün boyunca yalnız kısa ve rahat koşu veririm. Bu gece uykuna özen göster.';
    if (hard) return e >= 7 ? end('Sert gün zor gelir, doğrusu bu. Şimdi iş toparlanmada.') : e >= 5 ? end('Tam ayarında: sert günde kontrolü bırakmamışsın.') : end('Sert bir koşuyu rahat bulmak güzel işaret. Birkaç kez üst üste böyle gelirse formun yükseliyor demektir.');
    if (e >= 7) return end(uz ? 'Önerdiğimden uzun koştun, zor gelmesi büyük ölçüde bundan. Bir dahakine önerdiğim yerde bırak.' : c.measured && !over ? 'Nabzın sakinmiş ama bacakların öyle dememiş. His çoğu zaman nabızdan önce haber verir; bu gece iyi uyu, bir dahakine daha yavaş başla.' : 'Kolay günün zor gelmesini istemeyiz. Bir dahakine ilk iki kilometreyi bilerek ağır al.');
    if (e >= 5) return end(over ? 'Fena değil. Yalnız nabzın ' + r0(c.hr) + ' olmuş; kolay günde ' + hi + ' altı daha çok işimize yarar.' : 'Güzel, sıradan bir gün. Bunlardan ne kadar çok biriktirirsek o kadar iyi.');
    return end(over ? 'Rahat hissetmen güzel. Nabzın yine de ' + r0(c.hr) + ' olmuş; bir tık daha yavaşlarsan ertesi güne daha taze kalkarsın.' : c.measured ? 'Harika. Nabzın da aynısını söylüyor; kolay gün tam böyle olmalı.' : 'Harika, kolay gün tam böyle olmalı.');
  }
  function missSay(A, v) {
    const J = A.prefs && A.prefs.journal || {}, d = lday(A.now), n = [...Array(28).keys()].filter(i => (J['day' + (d - i)] || {}).miss === v).length, w = coach(A), run = !['rest', 'done'].includes(w.kind), nx = run ? 'Bugün ' + (w.cut ? 'kısa bir koşu' : CAL_SES_NAME[w.kind]) + ' var.' : nextSay(A), end = x => x + (nx ? ' ' + nx : '');
    if (yeni(A)) { const K = (k, d, i) => N(A, 'beden', 'kacan.' + k, d, i); return v === 'time' ? end(K(n >= 3 ? 'vakit.cok' : 'vakit', { n })) : v === 'tired' ? run ? K('yorgun', {}, 1) : end(K('yorgun', {}, 0)) : v === 'mood' ? end(K('canim')) : K('hasta'); }
    if (v === 'time') return end(n >= 3 ? 'Son bir ayda ' + ['üçüncü', 'dördüncü', 'beşinci'][Math.min(n, 5) - 3] + ' kez vakit bulamadın. Böyle günlerde 20 dakika da sayılır: aşağıya ayırabildiğin süreyi yaz, koşuyu ona göre kısaltayım.' : 'Olur öyle, canını sıkma.');
    if (v === 'tired') return run ? 'Dinlenmen doğru karar. Bugün hâlâ yorgunsan aşağıya yaz, koşuyu hafifleteyim.' : end('Dinlenmen doğru karar. Bugün de koşu yok, iyice toparlan.');
    if (v === 'mood') return end('Herkesin öyle günü olur. Bir dahakine kendine yalnız on dakika sözü ver; çoğu zaman gerisi kendiliğinden gelir.');
    return 'Geçmiş olsun. Aşağıdaki “Bugünkü planı hâline göre ayarla” kısmında neyin olduğunu seç, planı hemen ona göre değiştireyim.';
  }

  // ---- Telefon bildirimleri: antrenörün önümüzdeki günlerde yazacağı mesajlar (saf; app.js notify telefona kurar) ----
  // Uygulama her açıldığında yeniden kurulur. Uygulama açılmadan okunacak her cümle, o arada koşulup koşulmadığını bilmeden de doğru olmalı:
  // ilk planlı koşudan sonraki mesajlar bu yüzden soru sorar ya da "son koşunu plana daha işlemedim" der. Dinlenme gününde boş yere mesaj yok.
  // hm: Ayarlar'da seçilen sabit saat; yoksa koşudan iki saat önce (sabah koşana akşamdan), 08:00–21:30 arasında.
  function pings(A, o = {}) {
    A = sozlu(A);
    if (yeni(A) && EIR.etki(A).yok) return []; // sağlık durdurması ve ara: hatırlatma yok
    const d0 = lday(A.now), HR = 36e5, hm = /^\d\d:\d\d$/.test(o.hm || '') ? +o.hm.slice(0, 2) + +o.hm.slice(3) / 60 : null, nm = o.name ? o.name + ', ' : '', hi = easyHi(A), w0 = coach(A), G = goalContext(A), out = [];
    const add = (i, h, k, title, body) => { const at = dayStart(ldayT(d0 + i)) + Math.min(21.5, Math.max(8, hm ?? h)) * HR; if (at > A.now + 5 * 6e4 && !out.some(x => Math.abs(x.at - at) < 2 * HR)) out.push({ at, k, title, body }); }; // k: run hatırlatma, ask ertesi gün sorusu (arka plan görevi koşuyu görünce bu ikisini iptal eder), msg diğerleri
    const P0 = weekPlan(A), nx = snapAt(A, ldayT(d0 + 7 - dowOf(d0)) + 8 * HR), P1 = weekPlan(nx), rowsOf = (X, P) => calendar(X, P).days.map(x => ({ ...x, s: x.si != null ? P.ses[x.si] : null }));
    const W1 = rowsOf(nx, P1), rows = [...rowsOf(A, P0), ...W1].slice(0, 7);
    if (['rest', 'done'].includes(w0.kind)) rows[0].s = null;
    const SH = { easy: 'kolay koşu', rec: 'toparlanma koşusu', long: 'uzun koşu', thr: 'eşik antrenmanı', int: 'interval', spd: '5K temposu' }, seed = i => dayStart(A.now) + i;
    // ekip açıkken metinler Kheiron'un: ilk cümle başlık olur
    const HB = yeni(A) && ((g, k, d, i) => NOT.soyle(d0 + g, 'hoca', 'bildirim.' + k, d, i)), iki = (t, ad) => { const m = /^(.+?[.?!]) (.+)$/s.exec(t); return [m[1].replace(/\.$/, ''), ad && nm ? nm + lc1(m[2]) : m[2]]; };
    const SR = serbest(A), sonG = Math.max(...A.runs.filter(r => r.t <= A.now).map(r => lday(r.t)), -1e9), araG = sonG + Math.ceil(7 / Math.max(1, A.wkN || 3)) + 1; // günden güne değişen: koşu günü hatırlatması yok, ara uzayınca bir kez
    const say = { n: 0, havasiz: o.havasiz }; let seen = !!o.stale; // eşitleme eskiyse yapılmış koşu görünmüyor olabilir
    rows.forEach((x, i) => {
      if (G && G.left === i) { if (HB) add(i, 8, 'msg', ...iki(HB(i, 'yaris', {}, 0), 1)); else add(i, 8, 'msg', 'Bugün yarış günün', nm + 'yeni bir şey deneme, alıştığın gibi yap. İlk kilometreyi hedefinden biraz yavaş aç, son üçte birde hızlan. Kolay gelsin!'); seen = true; return; }
      if (G && G.left === i + 1) { if (i && HB) add(i, 20, 'msg', ...iki(HB(i, 'yaris', {}, 1))); else if (i) add(i, 20, 'msg', 'Yarın yarış var', 'Eşyalarını bu akşamdan hazırla, erken yat. Bugün yapılacak başka bir şey kalmadı.'); return; }
      if (w0.health && i < 3) { if (i === 1 && HB) add(i, 11, 'msg', ...iki(HB(i, 'iyimisin'))); else if (i === 1) add(i, 11, 'msg', 'Bugün nasılsın?', 'Dün iyi değildin. Uygulamaya bugünkü durumunu yaz; geçtiyse koşulara yavaş yavaş döneriz.'); return; }
      if (SR && !(i && x.dow === 0)) { if (d0 + i === araG && !o.stale && EIR.etki(A).hatirlat !== 'yok') { const y = serbestGunler(A)[i].s; if (y) add(i, Math.max(9, x.at < 4 ? 21 : x.at - 2), 'run', ...iki(HB(i, 'serbest', { g: araG - sonG, km: num1(y.km), tur: SH[y.k] }), 1)); } return; }
      if (x.s && !SR) {
        // koşu günü sorusu: geç koşana hatırlatmanın yerine, ötekilere koşu saatinden sonra; sonraki günlerde de kurulur çünkü uygulama açılmayabilir
        const EB = HB && o.eir && EIR.gunBildirim(A, i, x, x.s, say), eb = (an, y) => { const at = dayStart(ldayT(d0 + i)) + an * HR; if (at > A.now + 5 * 6e4) out.push({ at, k: 'run', title: EKA.ad.beden, body: y.metin, eir: { q: y.q, si: y.si, d: d0 + i, sor: y.sor ? 1 : 0 } }); };
        if (EB && EB.sus) { seen = true; return; } if (EB && EB.q && EB.sor !== undefined && !EB.yerine) eb(EB.an, EB); if (EB && EB.yerine) { eb(Math.max(8, EB.an), EB); seen = true; return; }
        const cut = i === 0 && w0.cut, k = cut ? 'easy' : x.s.k, h = x.at < 4 ? x.at + 24 : x.at, HT = HB && hm == null ? EIR.etki(A).hatirlat : null, on = HT === 1 ? 1 : HT === 'sabah' ? Math.max(1, h - 9) : 2, dawn = hm == null && h - on < 8; if (HT === 'yok') { seen = true; return; } // hatırlatma istemeyen; koşu günü sorusu ve öteki mesajlar kalır
        const when = dawn ? 'Yarın sabah' : hm > h ? 'Bugün' : h >= 21 ? 'Bu gece' : h >= 17 ? 'Bu akşam' : h < 11 ? 'Bu sabah' : 'Bugün', km = num1(x.s.km);
        const body = cut ? w0.text : CAL_Q.includes(k) ? x.s.say || x.s.text : HB ? HB(i, 'kosu', { hi, hiyi: acc(hi) }, k === 'long' ? (d0 + i) % 2 : 2 + (d0 + i) % 3) : k === 'long' ? pick(['Başta kendini tut, nabız ' + hi + ' altında kalsın. Yanına su al.', 'Baştan sona aynı rahatlıkta; nabız ' + acc(hi) + ' geçerse yavaşla. Çıkmadan iki üç saat önce hafif bir şey ye.'], seed(i)) :
          pick(['Acelemiz yok, nabız ' + hi + ' altında kalsın.', 'Konuşabiliyorsan tempo doğru. Nabız ' + acc(hi) + ' geçerse yavaşla.', 'Bugün hız aramıyoruz; nabız ' + hi + ' altında, rahat rahat.'], seed(i));
        (EB && EB.sonra ? (i, h, k, t, b) => out.push({ at: dayStart(ldayT(d0 + i)) + EB.an * HR, k, title: t, body: b }) : add)(dawn ? i - 1 : i, dawn ? 20 : h - on, dawn ? 'msg' : 'run', when + ' ' + (CAL_Q.includes(k) || cut ? '' : km + ' km ') + SH[k] + ' var', body + (seen && HB ? ' ' + HB(i, 'islenmedi') : seen ? ' Son koşunu plana daha işlemedim; koştuysan uygulamayı aç, güncelleyeyim.' : ''));
        seen = true; return;
      }
      const prev = i && rows[i - 1].s, mon = i && x.dow === 0;
      if (mon) { const L = W1.filter(y => y.s); if (HB) add(i, 11, 'msg', ...iki(HB(i, 'hafta', { k: L.length, km: num1(L.reduce((a, y) => a + y.s.km, 0)) }, L.length ? 0 : 1))); else add(i, 11, 'msg', 'Yeni hafta başladı', (L.length ? 'Bu hafta ' + L.map(y => CAL_DOW[y.dow] + ' ' + SH[y.s.k]).join(', ') + ' var; toplam ' + num1(L.reduce((a, y) => a + y.s.km, 0)) + ' km.' : 'Bu haftanın planını birlikte kuralım.') + (seen ? ' Uygulamayı aç, önce geçen haftaya bir bakayım.' : '')); }
      else if (prev && HB) add(i, 12, 'ask', ...iki(HB(i, 'dun', { tur: SH[prev.k] }), 1));
      else if (prev) add(i, 12, 'ask', 'Dünkü ' + SH[prev.k] + ' nasıl geçti?', nm + 'uygulamayı aç, koşuna bakayım. Olmadıysa dert değil, haftayı yeniden dizerim.');
    });
    if (HB && o.eir !== undefined) for (let i = 0; i < 7; i++) { const y = EIR.pazarBildirim(A, i), at = y && dayStart(ldayT(d0 + i)) + y.sa * HR; if (y && at > A.now + 5 * 6e4 && out.filter(x => lday(x.at) === d0 + i).length < 2 /* pazar koşusu olana o konuşma bitince sorulur */) out.push({ at, k: 'msg', title: EKA.ad.beden, body: y.metin, eir: { q: 'pazar', si: y.si, d: y.d } }); }
    if (HB) { add(9, 19, 'msg', ...iki(HB(9, 'sessiz', {}, 0))); add(16, 19, 'msg', ...iki(HB(16, 'sessiz', {}, 1))); }
    if (!HB) add(9, 19, 'msg', 'Bir haftadan fazladır haberleşmedik', nm + 'nasılsın? Dönüş için 20–25 dakikalık rahat bir koşu yeter. Uygulamayı aç, planı bugüne göre kurayım.');
    if (!HB) add(16, 19, 'msg', 'İki haftayı geçti', 'Geçen zamanı telafi etmeye çalışma. İlk koşu kısa ve kolay olsun, gerisini birlikte kurarız.');
    const kay = HB ? EIR.saatKay(A) * HR : 0; // başka saat diliminde: bildirim oranın saatine göre
    return out.map(x => ({ ...x, at: x.at - kay, body: x.body[0].toLocaleUpperCase('tr') + x.body.slice(1) })).filter(x => !kay || x.at > A.now + 5 * 6e4).sort((a, b) => a.at - b.at);
  }
  // Önümüzdeki 7 günün önerileri, öneri kaydı (kl.cm.adv) biçiminde: uygulama o gün hiç açılmadıysa sporcunun bildirimde ve planda gördüğü budur
  function upcoming(A) {
    if (serbest(A)) return serbestGunler(A).slice(1).map(x => ({ d: dayStart(ldayT(x.d)), at: A.now, kind: x.k || 'rest', type: x.s ? x.s.name : 'Dinlenme günü', text: x.s ? x.s.text : '', e2: easyHi(A), km: x.km }));
    const nx = snapAt(A, ldayT(lday(A.now) + 7 - dowOf(lday(A.now))) + 8 * 36e5);
    return [A, nx].flatMap(X => { const P = weekPlan(X); return calendar(X, P).days.map(x => { const s = P.ses[x.si]; return { d: dayStart(ldayT(x.d)), at: A.now, kind: x.k || 'rest', type: s ? s.name : 'Dinlenme günü', text: s ? s.text : '', e2: easyHi(A), km: x.km }; }); }).slice(1, 8);
  }
  // Koşu Strava'ya düşünce arka planda atılacak mesajların taslağı (APK 1.12, KosuJob.java): Java yalnız türü seçip {km} ve {hr} yazar.
  // days: koşu gününe (04:00 sınırı) göre önerim; listede olmayan gün "other". cap: kolay günün nabız sınırı (3 atım pay, easyOver ile aynı).
  function runPings(A) {
    const P = weekPlan(A), nx = snapAt(A, ldayT(lday(A.now) + 7 - dowOf(lday(A.now))) + 8 * 36e5), G = k => k === 'long' ? 'long' : CAL_Q.includes(k) ? 'hard' : k ? 'easy' : 'rest', days = {};
    for (const x of serbest(A) ? serbestGunler(A) : [...calendar(A, P).days, ...calendar(nx, weekPlan(nx)).days]) days[new Date(dayStart(ldayT(x.d)) + 12 * 36e5).toLocaleDateString('sv-SE')] = G(x.k);
    const today = new Date(dayStart(A.now) + 12 * 36e5).toLocaleDateString('sv-SE'), w = coach(A); if (days[today]) days[today] = w.kind === 'done' ? 'rest' : G(w.kind === 'rest' ? null : w.kind);
    const hi = easyHi(A), aç = ' Uygulamayı aç, nasıl geldiğini söyle.';
    if (yeni(A)) { const B = (k, i) => N(A, 'hoca', 'bildirim.' + k, { n: '{hr}', cap: hi }, i); // {n} yerine Java'nın dolduracağı {hr} yazılır
      return { days, cap: hi, t: { easy: ['{km} km tamam, nabzın yerinde', B('kosudan', 0)], easyHot: ['{km} km tamam, biraz hızlı kaçmış', B('sonra', 1)], long: ['{km} km uzun koşu tamam', B('kosudan', 1)], longHot: ['{km} km uzun koşu tamam', 'Ayağına sağlık. ' + B('sonra', 2)],
        hard: ['Sert gün tamam: {km} km', B('kosudan', 2)], rest: ['Koşunu gördüm: {km} km', B('sonra', 3)], other: ['{km} km tamam', B('sonra', 4)] } }; }
    return { days, cap: hi, t: {
      easy: ['{km} km tamam, nabzın yerinde', 'Nabız ortalaman {hr}; kolay gün böyle olmalı.' + aç], // mesafeyi Java karşılaştıramaz: yalnız nabız övülür
      easyHot: ['{km} km tamam, biraz hızlı kaçmış', 'Nabız ortalaman {hr} olmuş, ben ' + hi + ' altını istemiştim. Uygulamayı aç, nerede hızlandığına bakalım.'],
      long: ['{km} km uzun koşu tamam', 'Eline sağlık. Nabız ortalaman {hr}, sınırın altında kalmışsın. Şimdi bir şeyler ye, su iç.' + aç],
      longHot: ['{km} km uzun koşu tamam', 'Eline sağlık. Nabız ortalaman {hr} olmuş, ben ' + hi + ' altını istemiştim; yarın iyice dinlen.' + aç],
      hard: ['Sert gün tamam: {km} km', 'Eline sağlık. Nabız ortalaman {hr}.' + aç],
      rest: ['Koşunu gördüm: {km} km', 'Bugün planda koşu yoktu ama sorun değil. Uygulamayı aç, haftayı ona göre düzenleyeyim.'],
      other: ['{km} km tamam', 'Eline sağlık. Uygulamayı aç, birlikte bakalım.'] } };
  }

  // Her karşılaştırma yalnız ilgili koşudan önceki örneklere bakar.
  function peers(A,r) {
    const raw=x=>A.perf[x.id]?.hr0||A.perf[x.id]?.hr;
    const km=x=>x.dist/1000, date=x=>new Date(x.t).toLocaleDateString('tr-TR');
    if(RM.mixed(A.dec?.[r.id]?.k))return null;
    const pool=A.runs.filter(q=>q.t<r.t && q.t>=r.t-180*DAY && !RM.mixed(A.dec?.[q.id]?.k) && lday(q.t)!==lday(r.t) && q.sport===r.sport && raw(q)>0);
    const seen=new Set(), group=[];
    for(const q of pool.slice().reverse()){
      if(seen.has(lday(q.t))||Math.abs(q.dist/r.dist-1)>.2||Math.abs(q.v/r.v-1)>.06)continue;
      if(Number.isFinite(q.elev)&&Number.isFinite(r.elev)&&Math.abs(q.elev/km(q)-r.elev/km(r))>5)continue;
      if(Number.isFinite(q.wx?.temperature)&&Number.isFinite(r.wx?.temperature)&&Math.abs(q.wx.temperature-r.wx.temperature)>5)continue;
      seen.add(lday(q.t));group.unshift(q);
    }
    if(group.length<2||!(raw(r)>0))return null;
    const fit=pool.length>=6?RM.linreg(pool.map(q=>q.v),pool.map(raw)):null;
    const b=fit?.b>0&&fit.r2>.3&&inBand(r.v,[Math.min(...pool.map(x=>x.v)),Math.max(...pool.map(x=>x.v))])?fit.b:0;
    const rows=group.concat(r).map(q=>({id:q.id,t:q.t,pace:1000/q.v,hr:raw(q),adj:raw(q)+b*(r.v-q.v)}));
    const old=rows.slice(0,-1).map(q=>q.adj),mid=median(old),mad=median(old.map(v=>Math.abs(v-mid))),d=raw(r)-mid;
    const env=group.filter(x=>Number.isFinite(x.wx?.temperature)&&Number.isFinite(r.wx?.temperature)).length;
    return {rows,d,mid,mad,n:group.length,env,adjusted:!!b,from:date(group[0]),to:date(group.at(-1)),
      marked:group.length>=4&&Math.abs(d)>=Math.max(3,2*mad)};
  }

  // ---- Haftalık takvim (Aşama 4): alışkanlık günleri/saatleri + dinlenme kuralları + hava tahmini ile en düşük maliyetli atama ----
  const CAL_DOW = ['pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi', 'pazar'];
  const CAL_DAT = ['pazartesiye', 'salıya', 'çarşambaya', 'perşembeye', 'cumaya', 'cumartesiye', 'pazara'];
  const CAL_Q = ['thr', 'int', 'spd'];
  const CAL_SKIP = { long: 16, thr: 14, int: 14, spd: 14, easy: 10, rec: 8 }; // iki komşu koşu gününün cezasından (6) büyük: sığan oturum atlanmaz
  const CAL_SES_NAME = { easy: 'kolay koşu', rec: 'toparlanma koşusu', long: 'uzun koşu', thr: 'eşik antrenmanı', int: 'interval antrenmanı', spd: '5K temposu antrenmanı' };
  const dowOf = k => ((k + 3) % 7 + 7) % 7;

  // Hava maliyeti eşikleri (yalnız sert oturumlar için):
  // - Yağış olasılığı ≥ %60 → +3: genel antrenörlük kuralı (ıslak zeminde kayma ve tempo kaybı riski).
  // - Rüzgâr ≥ 30 km/sa ya da hamle ≥ 45 km/sa → +2: genel antrenörlük kuralı (kuvvetli rüzgârda eşik/interval hedefleri bozulur).
  // - Hissedilen sıcaklık ≥ 28 °C ya da ≤ −5 °C → +2: sıcak ortamda dayanıklılık performansı belirgin düşer (Ely ve ark. 2007; Racinais ve ark. 2015), ≤ −5 °C genel antrenörlük kuralı (soğukta hızlı eforun kas ve solunum yükü artar).
  function calWxCost(w) {
    if (!w) return 0;
    let c = 0;
    if (Number.isFinite(w.rain) && w.rain >= 60) c += 3;
    if ((Number.isFinite(w.kmh) && w.kmh >= 30) || (Number.isFinite(w.gust) && w.gust >= 45)) c += 2;
    const f = Number.isFinite(w.feel) ? w.feel : w.temp;
    if (Number.isFinite(f) && (f >= 28 || f <= -5)) c += 2;
    return c;
  }
  function calWxWhy(w, dow) {
    if (!w) return null;
    const dn = cap1(CAL_DOW[dow]);
    if (Number.isFinite(w.rain) && w.rain >= 60) return dn + ' yağmur olasılığı %' + r0(w.rain);
    if (Number.isFinite(w.kmh) && w.kmh >= 30) return dn + ' rüzgâr ' + r0(w.kmh) + ' km/sa';
    if (Number.isFinite(w.gust) && w.gust >= 45) return dn + ' rüzgâr hamlesi ' + r0(w.gust) + ' km/sa';
    const f = Number.isFinite(w.feel) ? w.feel : w.temp;
    if (Number.isFinite(f) && (f >= 28 || f <= -5)) return dn + ' hissedilen sıcaklık ' + sg0(f) + ' °C';
    return null;
  }

  function calendar(A, WP, opt = {}) {
    A = sozlu(A); const wp = WP || weekPlan(A);
    const now = A.now, todayD = lday(now), todayDow = dowOf(todayD), monD = todayD - todayDow;
    const runs = A.runs || [];

    const SR = serbest(A); // günü günden güne değişen: koşu güne bağlanmaz, bugün koşulabiliyorsa sıradaki koşu bugündür; yalnız dinlenme kuralları geçerli
    const HF = yeni(A) && ((k, d, i) => N(A, 'hoca', 'hafta.' + k, d, i)); // ekip açıkken gerekçeler Kheiron'un dilinde
    // 1. Alışkanlık (son 84 gün, parça olmayan koşular)
    const EY = eirNe(A), TER = EY && EY.tercih || {}; // Eir'in defterinden: kapalı günler, başka güne alınan koşu, alışığın yerine seçilen gün
    const hRuns = runs.filter(r => r.t <= now && r.t > dayStart(now) + DAY - 1 - 84 * DAY && !isPart(A, r));
    const dows = [0, 0, 0, 0, 0, 0, 0], hrsByDow = Array.from({ length: 7 }, () => []), allHrs = [];
    const longCnt = [0, 0, 0, 0, 0, 0, 0], longLast = [-1, -1, -1, -1, -1, -1, -1];
    const hardCnt = [0, 0, 0, 0, 0, 0, 0], hardLast = [-1, -1, -1, -1, -1, -1, -1];
    let longTot = 0, hardTot = 0;
    for (const r of hRuns) {
      const w = dowOf(lday(r.t));
      dows[w]++;
      const h = hourOf(r);
      if (Number.isFinite(h)) {
        const th = h < 4 ? h + 24 : h; // 04:00 gün sınırı: gece 00–03 saatleri önceki günün sonu olarak ortancaya girer
        hrsByDow[w].push(th);
        allHrs.push(th);
      }
      const c = { r, ...classify(r, A) };
      if (isL(c)) { longCnt[w]++; longTot++; if (r.t > longLast[w]) longLast[w] = r.t; }
      if (isDoneQ(c, A)) { hardCnt[w]++; hardTot++; if (r.t > hardLast[w]) hardLast[w] = r.t; }
    }
    const topDow = (cnt, last, tot) => {
      if (tot < 2) return null;
      let best = 0;
      for (let w = 1; w < 7; w++) if (cnt[w] > cnt[best] || (cnt[w] === cnt[best] && last[w] > last[best])) best = w;
      return best;
    };
    const cokKos = hRuns.length >= 6, hasHabit = !SR && cokKos;
    const allMed = allHrs.length ? Math.round(median(allHrs)) % 24 : 18;
    const hour = hasHabit
      ? hrsByDow.map(a => a.length >= 2 ? Math.round(median(a)) % 24 : allMed)
      : Array(7).fill(SR && cokKos ? allMed : 18);
    // saati değişen: son 4 koşunun 3'ü ortancadan 2 saat ve daha çok ayrıysa bu dördünün ortancası (yoksa yeni saate altı haftada yetişiyor)
    if (yeni(A) && cokKos) { const S4 = allHrs.slice(-4), m = median(allHrs); if (S4.length === 4 && S4.filter(h => Math.abs(h - m) >= 2).length >= 3) hour.fill(Math.round(median(S4)) % 24); }
    if (EY && EY.saatHep != null) hour.fill(EY.saatHep); if (EY && EY.kolayGun) for (const w of EY.kolayGun) if (dows[w]) dows[w] = Math.max(...dows) + 1; if (EY && EY.biri != null) dows[EY.biri] = Math.max(...dows) + 2;
    const longDow0 = TER.long != null ? TER.long : hasHabit ? topDow(longCnt, longLast, longTot) : 6, longDow = SR ? null : EY && EY.gunsec === 'son' && TER.long == null && !(longDow0 > 4) ? (dows[5] > dows[6] ? 5 : 6) : longDow0; // hafta sonu rahat koşan
    const hardDow0 = TER.q != null ? TER.q : hasHabit ? topDow(hardCnt, hardLast, hardTot) : 2, hardDow = SR ? null : EY && EY.gunsec === 'ici' && TER.q == null && hardDow0 > 4 ? [1, 2, 3, 4, 0].reduce((a, w) => dows[w] > dows[a] ? w : a) : hardDow0;
    const habit = { dows, hour, longDow, hardDow, n: hRuns.length };

    // 2. Hava tahmini eşleşmesi (her günün alışık saatine en yakın dilim)
    const wxList = Array.isArray(opt && opt.wx) ? opt.wx : Array.isArray(A.wxFc) ? A.wxFc : null; // A.wxFc: uygulamanın son hava tahmini (Bugün kartı ve plan aynı takvimi görsün)
    const wxForDay = (d, h) => {
      if (!wxList || !wxList.length) return null;
      const targetT = dayStart(ldayT(d)) + (h < 4 ? h + 24 : h) * 36e5;
      let pickS = null, bestDiff = Infinity;
      for (const s of wxList) {
        if (!s || !Number.isFinite(s.t) || lday(s.t) !== d) continue;
        const diff = Math.abs(s.t - targetT);
        if (diff < bestDiff || (diff === bestDiff && s.t < pickS.t)) { pickS = s; bestDiff = diff; }
      }
      return pickS;
    };
    const wxByDow = Array(7).fill(null);
    for (let w = todayDow; w < 7; w++) wxByDow[w] = wxForDay(monD + w, hour[w]);

    // 3. Bu hafta ve geçen haftadaki sert/uzun koşular ile bugün koşu kontrolü
    const ranToday = runs.some(r => r.t <= now && lday(r.t) === todayD);
    const pastQ = [], pastL = [];
    for (const r of runs) {
      if (r.t > now || isPart(A, r)) continue;
      const rk = lday(r.t);
      if (rk < monD - 7 || rk > todayD) continue;
      const c = { r, ...classify(r, A) };
      if (isDoneQ(c, A)) pastQ.push(rk);
      if (isL(c)) pastL.push(rk);
    }

    const avail = [];
    for (let w = todayDow; w < 7; w++) if (!(w === todayDow && ranToday)) avail.push(w);
    const todo = (wp.ses || []).map((s, si) => ({ s, si, k: s.k })).filter(x => !x.s.done && !x.s.opt);

    const maxDow = Math.max(0, ...dows);
    const placeCost = (k, w) => {
      let c = 0;
      if (k === 'long') {
        if (longDow != null) c += Math.abs(w - longDow) * 2;
        else if (hasHabit) c += dows[w] === 0 ? 1 : maxDow ? 0.5 * (1 - dows[w] / maxDow) : 0;
      } else if (CAL_Q.includes(k)) {
        if (hardDow != null) c += Math.abs(w - hardDow) * 2;
        else if (hasHabit) c += dows[w] === 0 ? 1 : maxDow ? 0.5 * (1 - dows[w] / maxDow) : 0;
      } else if (!SR && TER.easy === w) {
        c -= 1;
      } else if (hasHabit) {
        c += dows[w] === 0 ? 1 : maxDow ? 0.5 * (1 - dows[w] / maxDow) : 0;
      }
      if (HARD.includes(k)) c += calWxCost(wxByDow[w]) + (EY && EIR.sevmez(EY.hava, wxByDow[w]) ? 2 : 0) + (EY && EY.sicakZor && EIR.sevmez('sicak', wxByDow[w]) ? 2 : 0);
      return c;
    };

    const G = goalContext(A), raceD = G ? lday(G.t) : null;
    const canPlace = (k, w, cur) => {
      const d = monD + w;
      // yarış günü koşu yok, son 2 gün ve yarıştan sonra (o hafta) sert seans yok, yarıştan sonraki 2 gün koşu yok
      if (raceD != null && (d === raceD || d > raceD && d - raceD <= 2 || HARD.includes(k) && (d > raceD || raceD - d <= 2))) return false;
      if (wp.lim?.bekle?.yaris?.hedef && d - wp.lim.bekle.yaris.gun <= 2) return false; // yarıştan önce söylenen 'iki gün koşu yok' yarıştan sonra da sürer
      if (wp.lim && wp.lim.bos === d) return false; // ekip bugün dinlen dedi
      if (EY && !EIR.konur(EY, d, w, todo[cur.length])) return false; // durdurma, kapalı gün, başka güne alınan koşu
      if (opt.bos && opt.bos.includes(d) || opt.kapali && opt.kapali.includes(w) || opt.zor && opt.zor.si === todo[cur.length].si && opt.zor.d !== d) return false; // erteleme hesabı (ekip/ertele.js): bu koşu şu güne konsa
      const q = CAL_Q.includes(k), l = k === 'long';
      if ((q || l) && wp.lim && wp.lim.from != null && d < wp.lim.from) return false; // yük normale dönene kadar bekler (limits)
      // haftada 4 ve altı koşanda sert ya da uzun koşunun ertesi koşu yok (Bugün kartı da o gün dinlenme der)
      if (A.wkN <= 4 && (pastQ.includes(d - 1) || pastL.includes(d - 1) || cur.some((cw, i) => cw >= 0 && (cw === w - 1 && HARD.includes(todo[i].k) || cw === w + 1 && (q || l))))) return false;
      if (q || l) {
        for (const pq of pastQ) if (d - pq < (q ? 3 : 2)) return false;
        for (const pl of pastL) if (d - pl < 2) return false;
        for (let i = 0; i < cur.length; i++) {
          const cw = cur[i];
          if (cw < 0) continue;
          const ck = todo[i].k, cq = CAL_Q.includes(ck), cl = ck === 'long';
          if (cq || cl) {
            const minGap = (q && cq) ? 3 : 2;
            if (Math.abs(w - cw) < minGap) return false;
          }
        }
      }
      return true;
    };

    // Art arda iki koşu günü cezalı (Kerem 22 Ara: boş günler varken arka arkaya koşu verme; zorundaysa ver): komşu her koşu günü 3 puan,
    // alışkanlık ve hava farkından ağır; yasak değil, sığmıyorsa yine art arda koyar
    const ranD = new Set(runs.filter(r => r.t <= now && !isPart(A, r)).map(r => lday(r.t)));
    // haftada 5 koşanda toparlanma koşusunun yeri sert ya da uzun koşunun ertesi: o komşuluk toparlanmaya cezasız, kolay koşuya biraz daha pahalı
    const after = (w, cur) => (pastQ.includes(monD + w - 1) || pastL.includes(monD + w - 1) || cur.some((cw, i) => cw >= 0 && cw === w - 1 && HARD.includes(todo[i].k)));
    const adj = (w, cur, k) => 3 * (({ rec: -1, easy: 0.5 }[k] || 0) * after(w, cur) + cur.filter(cw => cw >= 0 && Math.abs(cw - w) === 1).length + (ranD.has(monD + w - 1) ? 1 : 0) + (ranD.has(monD + w + 1) ? 1 : 0)) * (EY && EY.ardi ? 1.5 : 1) + (EY && EY.topar && after(w - 1, cur) ? 2 : 0); // ardi, topar: koşucunun kendi nabzında görülen (eir-gordu.js)
    let best = null;
    const used = Array(7).fill(false);
    const cur = [];
    const better = (cost, skips, sum, assign) => {
      if (!best) return true;
      if (cost < best.cost - 1e-9) return true;
      if (cost > best.cost + 1e-9) return false;
      if (skips !== best.skips) return skips < best.skips;
      if (sum !== best.sum) return sum < best.sum;
      for (let i = 0; i < assign.length; i++) {
        const a = assign[i] < 0 ? 99 : assign[i], b = best.assign[i] < 0 ? 99 : best.assign[i];
        if (a !== b) return a < b;
      }
      return false;
    };
    // uzun aradan dönüşte ilk koşu alışık gün beklenmeden bugüne
    const back = wp.lim && wp.lim.ret && !wp.lim.ret.n && !ranToday;
    // son koşudan bu yana olağan aralık geçildiyse alışık gün beklenmez (Kerem, 29 Ara: "4 gün ara vermişim ama hâlâ dinlenme günü diyor"):
    // haftada 3 koşanda 4, 2 koşanda 5. günden sonra ilk koşuyu geciktiren her gün 4 puan. Sert günü bir iki gün öne alır, uzun koşuyu pazardan salıya taşımaz
    const lastD = ranD.size ? Math.max(...ranD) : null, gapMax = Math.ceil(7 / Math.max(1, A.wkN || 3)) + 1;
    const late = () => { if (lastD == null || A.nextWk) return 0; const w = Math.min(7, ...cur.filter(x => x >= 0)); return 4 * Math.max(0, monD + w - lastD - gapMax); };
    function search(idx, cost, skips, sum) {
      if (best && cost > best.cost + 1e-9) return;
      if (idx === todo.length) {
        if (back && !used[todayDow]) cost += 50;
        if (SR && !used[todayDow] && !ranToday) cost += 2; // dün koşulduysa (3 puan) yine boş kalır
        cost += late();
        if (better(cost, skips, sum, cur)) best = { cost, skips, sum, assign: cur.slice() };
        return;
      }
      const k = todo[idx].k;
      for (const w of avail) {
        if (used[w] || !canPlace(k, w, cur)) continue;
        used[w] = true;
        cur.push(w);
        search(idx + 1, cost + placeCost(k, w) + adj(w, cur.slice(0, -1), k), skips, sum + (w - todayDow));
        cur.pop();
        used[w] = false;
      }
      cur.push(-1);
      search(idx + 1, cost + (CAL_SKIP[k] ?? 6), skips + 1, sum);
      cur.pop();
    }
    search(0, 0, 0, 0);

    const byDow = new Map();
    const skip = [];
    for (let i = 0; i < todo.length; i++) {
      const w = best.assign[i];
      if (w >= 0) byDow.set(w, todo[i]);
      else {
        const { si, k } = todo[i];
        const why = HF ? HF('sigmaz', {}, !avail.length ? 0 : HARD.includes(k) ? 1 : 2) : !avail.length
          ? 'Bu hafta uygun gün kalmadı; sonraki haftaya aktarılmaz.'
          : HARD.includes(k)
            ? 'Kalan günlerde sert oturumlar arası dinlenme kuralına uyan yer kalmadı; sonraki haftaya aktarılmaz.'
            : 'Haftanın kalan günlerine sığmadı; sonraki haftaya aktarılmaz.';
        skip.push({ si, k, why });
      }
    }

    const pastQSet = new Set(pastQ), pastLSet = new Set(pastL);
    const days = [];
    for (let w = todayDow; w < 7; w++) {
      const d = monD + w, at = EY && EY.saat && EY.saat[d] != null ? Math.floor(EY.saat[d]) : hour[w], wx = wxByDow[w], item = byDow.get(w) || null;
      let why, uzak = null, bos = false; // uzak: aynı gerekçenin, o gün gelmeden Bugün kartında söylenen hâli.
      // bos: sebebi başka bir koşu olmayan boş gün (ekip)
      if (item) {
        const k = item.k, q = CAL_Q.includes(k), l = k === 'long', hard = q || l;
        const pref = l ? longDow : q ? hardDow : null;
        const label = CAL_SES_NAME[k] || lc1(item.s.name);
        let wxShift = null;
        if (hard && wxList && wxList.length) {
          const checkW = pref != null && pref >= todayDow && pref !== w
            ? pref
            : pref != null && pref < todayDow && w > todayDow && !ranToday
              ? todayDow
              : null;
          if (checkW != null && calWxCost(wxByDow[checkW]) > calWxCost(wx)) wxShift = calWxWhy(wxByDow[checkW], checkW);
        }
        const wait = d - (lastD ?? d), first = !days.some(x => x.si != null), sikGun = dows[w] >= 2 && dows[w] >= maxDow / 2;
        if (HF && !SR && w > todayDow) { const G1 = { gun: d === todayD + 1 ? 'yarın' : CAL_DOW[w] + ' günü', g: wait }, say = i => N(A, 'hoca', 'gun.sirada', G1, i); uzak = (hard ? pref == null || pref !== w : true) && first && !A.nextWk && wait >= gapMax && (hard ? pref != null && pref > w : hasHabit && !dows[w]) ? say(2) : !hasHabit && !(l && w === 6) && !(q && w === 2) ? say(3) : hasHabit && !(hard && pref != null) ? say(sikGun ? 0 : 1) : null; }
        if (SR && !(back && w === todayDow)) why = '';
        else if (back && w === todayDow) why = HF ? wp.lim.ret.sik ? HF('gun', {}, 1) : HF('ilkfirsat') : 'Uzun bir ara oldu; ilk fırsatta kısa ve kolay bir koşu.';
        else if (wxShift) why = wxShift + '.';
        else if (first && !A.nextWk && wait >= gapMax && (hard ? pref != null && pref > w : hasHabit && !dows[w])) why = HF ? HF('bekleme', { g: wait }) : 'Son koşunun üzerinden ' + wait + ' gün geçti; alıştığın günü beklemeyelim.';
        else if (hard && wp.lim && wp.lim.bk != null && wp.lim.bk === d) why = HF('bekle.' + wp.lim.bkAd);
        else if (hard && wp.lim && wp.lim.from === d) why = yeni(A) ? 'Bugünden buraya aldım, çünkü ' + lc1(wp.lim.wait).replace(/; /g, ' ve ') + '.' : 'Son 14 günün kilometresi yüksekti; yük o gün normale dönüyor.';
        else if (HF && !hasHabit) why = HF('taninmadi', {}, l && w === 6 ? 0 : q && w === 2 ? 1 : 2);
        else if (HF && hard && pref === w) why = HF('alisik', { gun: CAL_DOW[w] }, l ? 0 : 1);
        else if (!hasHabit) {
          if (l && w === 6) why = 'Alışkanlığını öğrenecek kadar koşu yok henüz; uzun koşu için pazarı seçtim.';
          else if (q && w === 2) why = 'Alışkanlığını öğrenecek kadar koşu yok henüz; kalite için çarşambayı seçtim.';
          else why = 'Alışkanlığını öğrenecek kadar koşu yok henüz; haftanın uygun bir günü.';
        } else if (l && longDow === w) why = 'Uzun koşunu çoğunlukla ' + CAL_DOW[w] + ' yapıyorsun.';
        else if (q && hardDow === w) why = 'Sert koşularını çoğunlukla ' + CAL_DOW[w] + ' yapıyorsun.';
        else if (hard && pref != null && pref !== w) {
          const habitTxt = (l ? 'Uzun koşunu' : 'Sert koşularını') + ' çoğunlukla ' + CAL_DOW[pref] + ' yapıyorsun';
          // alışık gün neden olmadı: yanındaki sert/uzun oturum ya da son sert koşu
          const clash = [...byDow].find(([ww, it]) => it !== item && HARD.includes(it.k) && Math.abs(ww - pref) < (q && CAL_Q.includes(it.k) ? 3 : 2));
          const HK = i => HF('kaydi', { gun: CAL_DOW[pref], gun2: clash && CAL_DOW[clash[0]], tur: clash && (CAL_SES_NAME[clash[1].k] || lc1(clash[1].s.name)) }, i);
          if (HF) why = pref < todayDow ? HK(l ? 0 : 5) : pref === todayDow && ranToday ? HK(l ? 6 : 1) : clash ? HK(l ? 2 : CAL_Q.includes(clash[1].k) ? 3 : 7) : HK(l ? 4 : 8);
          else if (pref < todayDow) why = habitTxt + '; bu hafta o gün geçti.';
          else if (pref === todayDow && ranToday) why = habitTxt + ', ama bugün zaten koştun.';
          else if (clash) why = habitTxt + ', ama ' + CAL_DOW[clash[0]] + ' ' + (CAL_SES_NAME[clash[1].k] || lc1(clash[1].s.name)) + ' var; ikisinin arasında ' + (q && CAL_Q.includes(clash[1].k) ? 'iki' : 'bir') + ' gün olsun.';
          else why = habitTxt + ', ama o gün son sert ya da uzun koşuna çok yakın; arada dinlenme kalsın.';
        } else if (HF) why = HF('gun', {}, sikGun ? 0 : 1);
        else if (dows[w] > 0) why = 'Çoğunlukla koştuğun günlerden biri.';
        else why = 'Haftanın programına en uygun boş gün.';
      } else {
        const prevD = d - 1, prevW = w - 1;
        const prevPlanned = prevW >= todayDow ? byDow.get(prevW) : null;
        const prevWasQ = pastQSet.has(prevD) || (prevPlanned && CAL_Q.includes(prevPlanned.k));
        const prevWasL = pastLSet.has(prevD) || (prevPlanned && prevPlanned.k === 'long');
        const prev2WasQ = pastQSet.has(d - 2) || (w - 2 >= todayDow && byDow.get(w - 2) && CAL_Q.includes(byDow.get(w - 2).k));
        bos = HF && !(w === todayDow && ranToday || prevWasQ || prevWasL || prev2WasQ && byDow.get(w + 1) && CAL_Q.includes(byDow.get(w + 1).k));
        if (HF) why = HF('bosgun', { gun: CAL_DOW[dowOf(prevD)] }, w === todayDow && ranToday ? 0 : prevWasQ ? 1 : prevWasL ? 2 : prev2WasQ && byDow.get(w + 1) && CAL_Q.includes(byDow.get(w + 1).k) ? 3 : !todo.length ? 4 : 5);
        else if (w === todayDow && ranToday) why = 'Bugün koşunu tamamladın.';
        else if (prevWasQ) why = cap1(CAL_DOW[dowOf(prevD)]) + ' günkü sert koşudan sonra en az bir gün dinlenme.';
        else if (prevWasL) why = cap1(CAL_DOW[dowOf(prevD)]) + ' günkü uzun koşudan sonra en az bir gün dinlenme.';
        else if (prev2WasQ && byDow.get(w + 1) && CAL_Q.includes(byDow.get(w + 1).k)) why = 'İki sert seansın arasına en az 72 saat koyuyorum.';
        else if (!todo.length) why = 'Bu haftanın planlı koşuları tamam; dinlenme günü.';
        else why = 'Dinlenme günü.';
      }
      days.push({ d, dow: w, ...(HF && bos && { bos }), ...(uzak && { uzak }), at, si: item ? item.si : null, k: item ? item.k : null, name: item ? item.s.name : null, km: item ? item.s.km : null, why, wx });
    }
    return { habit, days, skip, ...(HF && { yeni: true }), ...(SR && { serbest: true }) };
  }

  // Günden güne değişenin önündeki yedi günü: o güne kadar hiç koşmamış gibi, her gün sıradaki koşu
  const serbestGunler = A => Array.from({ length: 7 }, (_, i) => { const X = i ? snapAt(A, dayStart(ldayT(lday(A.now) + i)) + 8 * 36e5) : A, P = weekPlan(X), x = calendar(X, P).days[0]; return { ...x, s: x.si != null ? P.ses[x.si] : null }; });
  function calSay(cal, d) {
    if (!cal || !Array.isArray(cal.days) || !cal.days.length) return '';
    const d0 = cal.days[0].d;
    const key = d == null ? (cal.days[1] ? cal.days[1].d : d0) : d > 1e8 ? lday(d) : d;
    const diff = key - d0;
    const row = cal.days.find(x => x.d === key);
    const when = diff === 0 ? 'Bugün' : diff === 1 ? 'Yarın' : cap1(CAL_DOW[row ? row.dow : dowOf(key)]);
    if (!row) return when + (cal.yeni ? ' için yeni haftayı pazar akşamı kurarım.' : ' için yeni hafta planı hazırlanacak.');
    if (row.si == null) return when + ' dinlenme günü.';
    if (cal.serbest) return 'Sıradaki koşun ' + (Number.isFinite(row.km) && row.km > 0 ? num1(row.km) + ' km ' : '') + (CAL_SES_NAME[row.k] || 'koşu') + '.';
    const hh = String(row.at).padStart(2, '0') + ':00';
    const label = CAL_SES_NAME[row.k] || lc1(String(row.name || 'koşu').replace(/\//g, ' '));
    return when + ' ' + hh + ' civarı ' + (Number.isFinite(row.km) && row.km > 0 ? num1(row.km) + ' km ' : '') + label + ' var.';
  }

  /* ---------- Kilo: son dört haftanın gidişi, 5K'ya etkisi, koşulan km ile ilişkisi ----------
     pts: [{x: ms, y: kg}] eskiden yeniye; d: uzun dönem farkı (kg). Her sonuç ölçümün kendi oynamasını aşarsa söylenir. */
  const KG_HIZ = 0.0057; // ağırlık %1 değişince hız %0,57 değişir: %15 ek yük 12 dk koşu hızını %8,6 düşürdü (Cureton 1978)
  function weight(pts, A, d, now = Date.now()) {
    const n = pts.length; if (!n) return null; const last = pts[n - 1], o = { last, old: calDays(now, last.x) }, D28 = 28 * DAY;
    const w = pts.filter(p => p.x > last.x - D28), kmIn = (a, b) => A ? A.runs.reduce((s, r) => s + (r.t > a && r.t <= b ? r.dist / 1000 : 0), 0) / ((b - a) / (7 * DAY)) : null;
    o.n28 = w.length;
    if (w.length >= 5 && last.x - w[0].x >= 14 * DAY) { // doğrusal eğilim, haftalık kg; anlamlılık için t ≥ 2,6 (5–6 serbestlikte %5) ve dönemde en az 0,6 kg
      const X = w.map(p => (p.x - last.x) / (7 * DAY)), mx = mean(X), my = mean(w.map(p => p.y)), sx = X.reduce((s, x) => s + (x - mx) ** 2, 0), b = w.reduce((s, p, i) => s + (X[i] - mx) * (p.y - my), 0) / sx;
      const sd = Math.sqrt(w.reduce((s, p, i) => s + (p.y - my - b * (X[i] - mx)) ** 2, 0) / (w.length - 2));
      o.rate = b; o.sd = sd; o.tot = -b * X[0]; o.span = calDays(last.x, w[0].x); o.pct = b / last.y * 100; o.dir = Math.abs(b) * Math.sqrt(sx) >= 2.6 * sd && Math.abs(b * X[0]) >= 0.6 ? Math.sign(b) : 0;
      // haftada %1 ve üstü kayıp: kas korunmuyor (Garthe 2011). Geçici bir sıçramanın geri inmesi kayıp değildir: önceki dönemin de altına inmiş olmalı
      const old = pts.filter(p => p.x <= last.x - D28 && p.x > last.x - 2 * D28).map(p => p.y), son = mean(w.slice(-2).map(p => p.y));
      o.fast = o.dir < 0 && o.pct <= -1 && (!old.length || median(old) - son >= 0.015 * last.y);
      if (A) { o.km = kmIn(last.x - D28, last.x); o.km0 = kmIn(last.x - 2 * D28, last.x - D28); }
    }
    // birkaç günde olan sıçrama (son dört haftada): en az 1,5 kg ve tartının her zamanki oynamasının 3 katı. geri: sonradan geri dönen kısım
    if (n >= 10) {
      const sd = median(pts.slice(1).map((p, i) => Math.abs(p.y - pts[i].y))) / 0.6745, lim = Math.max(1.5, 3 * sd);
      for (const q of w) for (const p of pts) if (p.x < q.x && q.x - p.x <= 10 * DAY && Math.abs(q.y - p.y) >= lim && (!o.jump || Math.abs(q.y - p.y) > Math.abs(o.jump.d))) o.jump = { d: q.y - p.y, x: q.x, days: calDays(q.x, p.x), back: (q.y - last.y) / (q.y - p.y) };
    }
    const y6 = pts.filter(p => p.x > last.x - 183 * DAY); if (y6.length >= 10) { const a = mean(y6.slice(0, 3).map(p => p.y)); o.p6 = (mean(y6.slice(-3).map(p => p.y)) - a) / a * 100; } // altı aylık değişim, %
    const t5 = A && A.pred(5000); if (t5 && d != null && Math.abs(d) >= 1) o.s5 = Math.round(Math.abs(t5 * KG_HIZ * d / last.y * 100) / 5) * 5;
    if (A && A.runs.length) { // art arda 28 günlük dönemler: kilo değişimi ile haftalık km
      const at = t => { const q = pts.filter(p => Math.abs(p.x - t) <= 10 * DAY); return q.length >= 2 ? mean(q.map(p => p.y)) : null; }, B = [];
      for (let k = 0; k < 13; k++) { const b = last.x - k * D28, a = b - D28; if (a < A.runs[0].t) break; const y1 = at(b), y0 = at(a); if (y1 != null && y0 != null) B.push({ dk: y1 - y0, km: kmIn(a, b) }); }
      const up = B.filter(x => x.dk >= 0.3), dn = B.filter(x => x.dk <= -0.3);
      if (B.length >= 8 && up.length >= 2 && dn.length >= 2) {
        const mk = mean(B.map(x => x.km)), md = mean(B.map(x => x.dk)), S = f => B.reduce((s, x) => s + f(x), 0), r = S(x => (x.km - mk) * (x.dk - md)) / (Math.sqrt(S(x => (x.km - mk) ** 2) * S(x => (x.dk - md) ** 2)) || 1);
        o.rel = { n: B.length, r, up: mean(up.map(x => x.km)), dn: mean(dn.map(x => x.km)), sig: r < 0 && -r * Math.sqrt((B.length - 2) / Math.max(1e-9, 1 - r * r)) >= 2.3 };
      }
    }
    return o;
  }

  const api = { kisi, piramit, piramitSay, kaymaSay, KAYMA_SOZ, gucTrend, gucTrendSay, eir: EIR, N, guc, gunde, istedi, suredeDe, krun, brkSay, besin, besinGun, ekip, ekipDurum, ekipGirdi, ekipGunler, ekipKiyas, weight, levels, XP, causeSay, ask, kgAsk, durS, ivSay, pings, runPings, calendar, calSay, load14, easyHi, easyLo, usualGap, gapAlert, araEtki, session, lastRun, planView, easyCheck, advCheck, statSay, statWhy, weekReview, follow, fuSay, offPlan, upcoming, responsePattern, contextOf, peers, forecast, pulseAt, raceEvidence, predRange, timeMix, weekStart, weekKm, qualKind, classes, abilities, ABIL, hrTrend, hrTrendSay, trendTopic, fairEf, gapEff, hm, recovery, wellness, sertIki, haftaIki, lday, ldayT, awake, setLate, lastHard, weekPlan, toplu, limits, SLEEP_LOW, dayStart, WIN, mixOf, cadence, vAtHr, easyZone, profile, note, runNote, topics, effVO2, monotony, readiness, detraining, LIT, racePlan, windCheck, sfx, analyze, backtest, coach, insights, runReport, runReview, classify, KIND, KRUN, bestEfforts, maxVdot, fmtPace, fmtT };
  // from ve sonrasında planın ilk koşusu: {yeni: haftanın günü, yarin}
  const ilkGun = (A, from) => { if (serbest(A)) return {}; const t = lday(A.now), S1 = snapAt(A, ldayT(t + 7 - dowOf(t)) + 8 * 36e5), x = [A, S1].flatMap(X => calendar(X, weekPlan(X)).days).find(x => x.si != null && x.d >= from); return x ? { yeni: x.dow, yarin: x.d === t + 1 } : {}; };
  EIR.kur({ ...api, isPart, dowOf, gecBitti, snapAt, ilkGun, serbest, isDoneQ, isL, goalContext, hourOf, etkenOf, aralik, advOn, missed, isQ, sozlu, ekli, HARD, CAL_Q, BEKLE: EKA.bekle });
  if (typeof module !== 'undefined') module.exports = api; else root.COACH = api;
})(this);

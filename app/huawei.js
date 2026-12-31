// Huawei Health'in "Verilerinizi isteyin" dosyaları → Intervals.icu'nun vermediği eski günler. Saf hesap, ekran app.js'te.
// Biçim Huawei'de belgeli değil; açık kaynak okuyucuların anlattığına göre: her dosya bir kayıt dizisi, kaydın içinde samplePoints: [{key, value (metin ya da JSON), startTime, endTime (ms)}].
// Aynı bilgi birkaç anahtarla gelebildiği için hepsi aday tutulur; telefonda zaten olan günlerle en iyi uyuşan aday seçilir, hiçbiri uyuşmuyorsa o bilgi alınmaz.
(function (root) {
  'use strict';
  const GEREK = /REST_HEARTRATE|RESTING_HEART_RATE|PROFESSIONAL_SLEEP_|WEIGHT_BODYFAT|700013/, UYKU = /^PROFESSIONAL_SLEEP_(SHALLOW|DREAM|DEEP)$/, H = 36e5;
  const SINIR = { rhr: [25, 130], sl: [1, 16], ss: [1, 100], shr: [25, 150], hrv: [5, 250], kg: [30, 250] }, PAY = { rhr: 3, sl: 0.6, ss: 4, shr: 4, hrv: 6, kg: 1 }; // PAY: ortanca fark bundan büyükse aday uyuşmuyor
  const json = v => { if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch (e) { return null; } };
  const ms = t => (t = +t, t > 1e15 ? t / 1e6 : t > 1e11 ? t : t * 1000); // ns, ms ya da sn
  const gun = (t, tz) => { const z = /^(?:GMT|UTC)?([+-])(\d\d):?(\d\d)$/.exec(tz || ''); return z ? new Date(t + (z[1] === '-' ? -1 : 1) * (+z[2] * 60 + +z[3]) * 6e4).toISOString().slice(0, 10) : new Date(t).toLocaleDateString('sv-SE'); };
  const yeni = () => ({ ad: {}, uyku: new Map(), kayit: 0 });
  function koy(T, k, ad, d, v, t) { v = +v; if (!(v >= SINIR[k][0] && v <= SINIR[k][1]) || !(t > 0) || !/^20\d\d-/.test(d)) return; const m = ((T.ad[k] ||= {})[ad] ||= {}), x = m[d]; if (!x || t >= x[1]) m[d] = [v, t]; } // günün son değeri
  function kayit(T, metin) {
    if (!GEREK.test(metin)) return; const r = json(metin); if (!r || typeof r !== 'object') return; T.kayit++; const tz = r.timeZone;
    if (+r.type === 700013) { const s = json(r.summaryData) || {}, a = ms(s.fallAsleepTime), b = ms(s.wakeupTime); if (b > a && a > 0) { const d = gun(b, tz), ek = (k, v) => koy(T, k, 'ozet', d, v, b - a); ek('sl', (b - a) / H); ek('ss', s.sleepScore); ek('shr', s.avgHeartrate); ek('hrv', s.avgHrv); } } // aynı güne iki uyku düşerse uzun olan
    for (const p of Array.isArray(r.samplePoints) ? r.samplePoints : []) { if (!p) continue; const k = String(p.key), a = ms(p.startTime), b = ms(p.endTime || p.startTime), v = json(p.value);
      if (UYKU.test(k)) { if (b > a && b - a < 12 * H && !(T.uyku.get(a)?.[0] >= b)) T.uyku.set(a, [b, tz]); }
      else if (/REST_HEARTRATE$|^RESTING_HEART_RATE$/.test(k)) koy(T, 'rhr', k, gun(a, tz), v && typeof v === 'object' ? v.restBpm ?? v.oldRestBpm : v, b);
      else if (/^WEIGHT_BODYFAT/.test(k) && v && typeof v === 'object') koy(T, 'kg', 'tarti ' + (r.subUser ?? r.extendAttribute ?? ''), gun(a, tz), v.bodyWeight, a); }
  }
  // Dosya yüzlerce MB olabilir: bütünü belleğe alınmaz, dizideki kayıtlar parça parça ayrılır
  async function oku(T, parcalar) {
    let kalan = '', i = 0, bas = -1, der = 0, tir = false, kac = false;
    for await (const p of parcalar) { kalan += p;
      for (; i < kalan.length; i++) { const c = kalan.charCodeAt(i);
        if (tir) { if (kac) kac = false; else if (c === 92) kac = true; else if (c === 34) tir = false; }
        else if (c === 34) tir = der > 0; else if (c === 123) { if (!der++) bas = i; } else if (c === 125 && der && !--der) { kayit(T, kalan.slice(bas, i + 1)); bas = -1; } }
      if (bas < 0) { kalan = ''; i = 0; } else if (bas > 0) { kalan = kalan.slice(bas); i -= bas; bas = 0; } }
    if (der) throw Error('Dosya yarım kalmış görünüyor. Yeniden indirip dene.');
    return T;
  }
  const dosyaParca = async function* (f) { const o = f.stream().getReader(), d = new TextDecoder(); for (;;) { const { done, value } = await o.read(); if (done) break; yield d.decode(value, { stream: true }); } yield d.decode(); };
  // Uyku evreleri: çakışan kayıtlar bir kez sayılır, 2 saatten kısa aralar aynı uykudur, uyku uyanılan güne yazılır
  function geceler(T) { let s = null; const bitir = () => { if (s) { const d = gun(s.b, s.tz), m = ((T.ad.sl ||= {}).evre ||= {}), v = (m[d] ? m[d][0] : 0) + s.sure / H; if (v <= SINIR.sl[1]) m[d] = [v, s.b]; } };
    if (T.ad.sl) delete T.ad.sl.evre;
    for (const [a, [b, tz]] of [...T.uyku].sort((x, y) => x[0] - y[0])) { if (!s || a - s.b > 2 * H) { bitir(); s = { b: a, sure: 0, tz }; } if (b > s.b) { s.sure += b - Math.max(a, s.b); s.b = b; s.tz = tz; } } bitir();
    for (const [d, x] of Object.entries(T.ad.sl?.evre || {})) if (x[0] < SINIR.sl[0]) delete T.ad.sl.evre[d]; }
  // days: telefondaki günler. Dolu alan değişmez, yalnız boş kalan yazılır. Dönen: yeni günler, alan başına eklenen gün sayısı, uyuşmadığı için alınmayanlar
  function birlestir(days, T, bugun) {
    geceler(T); const m = new Map(days.map(x => [x.d, x])), n = {}, yok = [], gunler = new Set();
    for (const k in SINIR) { const A = Object.entries(T.ad[k] || {}).map(([ad, g]) => { const f = Object.entries(g).filter(([d]) => d !== bugun && m.get(d)?.[k] != null).map(([d, x]) => Math.abs(x[0] - m.get(d)[k])).sort((a, b) => a - b); return { ad, g, say: Object.keys(g).length, ortak: f.length, fark: f.length ? f[f.length >> 1] : null }; }).filter(a => a.say); if (!A.length) continue;
      const S = A.filter(a => a.ortak >= 5), uy = S.filter(a => a.fark <= PAY[k]).sort((a, b) => b.say * (1 - b.fark / PAY[k] / 2) - a.say * (1 - a.fark / PAY[k] / 2)); // çok gün ve az fark birlikte
      // karşılaştıracak gün yoksa: kilo yalnız tartıyı tek kişi kullanıyorsa, HRV hiç alınmaz
      const sec = uy[0] || (!S.length && k !== 'hrv' && !(k === 'kg' && A.length > 1) ? A.sort((a, b) => (b.ad === 'evre') - (a.ad === 'evre') || b.say - a.say)[0] : null);
      if (!sec) { yok.push(k); continue; }
      for (const [d, [v]] of Object.entries(sec.g)) { if (d >= bugun || m.get(d)?.[k] != null) continue; m.set(d, { ...(m.get(d) || { d }), [k]: v }); n[k] = (n[k] || 0) + 1; gunler.add(d); } }
    const s = [...gunler].sort(); return { days: [...m.values()].sort((a, b) => a.d < b.d ? -1 : 1), n, yok, gun: s.length, ilk: s[0], son: s[s.length - 1] };
  }
  root.HUAWEI = { yeni, oku, dosyaParca, birlestir };
  if (typeof module !== 'undefined') module.exports = root.HUAWEI;
})(typeof window !== 'undefined' ? window : globalThis);

// Dosyadan koşu: FIT, GPX, TCX (gz ya da zip içinde de), Strava ve Garmin arşivi, Samsung Health'in "kişisel verileri indir" klasörü. Saf okuma, ekran app.js'te.
// Her koşu: {t (ms), ad, sport, mesafe (m, dosyanın toplamı ya da null), sure (sn, saatin durdurulmamış süresi ya da null), akis: [{type, data, data2}]}.
// akis, Intervals.icu'nun biçimidir: boşluk doldurma, kadans ve konum denetimi tek yerde yapılsın diye DATA.icuAkis'ten geçer.
(function (root) {
  'use strict';
  const KOSU = /run|koşu|kosu|^9$/i, rad = Math.PI / 180;
  const uzak = (a, b, c, d) => 6371008.8 * 2 * Math.asin(Math.sqrt(Math.sin((c - a) * rad / 2) ** 2 + Math.cos(a * rad) * Math.cos(c * rad) * Math.sin((d - b) * rad / 2) ** 2));
  const sayi = x => x != null && x !== '' && Number.isFinite(+x) ? +x : null;

  const sonu = D => D.reduce((a, x) => x > a ? x : a, 0); // toplam mesafe; son dakikalarda mesafe yazılmamış olabilir

  // Nokta listesi [{t (ms), la, lo, el, hr, cad, v, w, d}] → koşu. Mesafe yoksa konumdan: tek tek noktalar titrediği için yol ±2 noktanın ortalamasından ölçülür
  function kur(P, ust) {
    const L = []; for (const p of P.filter(p => p.t > 0).sort((a, b) => a.t - b.t)) { const o = L[L.length - 1]; if (!o || p.t > o.t) L.push({ ...p }); else for (const k in p) o[k] ??= p[k]; } // Suunto konumu, nabzı ve hızı aynı saniyeye ayrı ayrı yazar
    P = L; if (P.length < 10) return null;
    const t0 = P[0].t, T = P.map(p => (p.t - t0) / 1000), al = k => P.some(p => p[k] != null) ? P.map(p => p[k] ?? null) : null;
    let D = al('d'); if (D && !sonu(D)) D = null;
    const K = P.map((p, i) => i).filter(i => P[i].la != null);
    if (!D && K.length < 10) { if (!P.some(p => p.v > 0)) return null; let m = 0, v = 0; D = P.map((p, i) => { if (i) m += Math.min(T[i] - T[i - 1], 15) * (v + (p.v ?? v)) / 2; v = p.v ?? v; return m; }); } // ne mesafe ne konum: bantta yalnız hız yazan saat
    if (!D) {
      const or = (i, k) => { let s = 0, n = 0; for (let q = Math.max(0, i - 2); q <= Math.min(K.length - 1, i + 2); q++) if (Math.abs(T[K[q]] - T[K[i]]) <= 3) { s += P[K[q]][k]; n++; } return s / n; };
      D = P.map(() => null); let m = 0, a = null; K.forEach((x, i) => { const b = [or(i, 'la'), or(i, 'lo')]; if (a) m += uzak(a[0], a[1], b[0], b[1]); a = b; D[x] = m; }); }
    if (T[T.length - 1] < 60 || !(sonu(D) >= 200)) return null; // yanlışlıkla başlatılan kayıt
    const akis = [{ type: 'time', data: T }, { type: 'distance', data: D }], ekle = (type, k) => { const d = al(k); if (d) akis.push({ type, data: d }); };
    ekle('velocity_smooth', 'v'); ekle('heartrate', 'hr'); ekle('cadence', 'cad'); ekle('altitude', 'el'); ekle('watts', 'w'); const la = al('la'); if (la) akis.push({ type: 'latlng', data: la, data2: al('lo') });
    return { t: t0, ad: '', sport: 'Run', mesafe: null, sure: null, ...ust, akis };
  }

  /* ---- FIT (ikili). Kayıt: başlık baytı, tanım iletisi alanların yerini söyler, veri iletisi o sırayla gelir ---- */
  const FIT0 = 631065600; // FIT saati 31 Aralık 1989'dan başlar
  function fit(buf) {
    const b = new DataView(buf), bas = b.getUint8(0), son = Math.min(buf.byteLength, bas + b.getUint32(4, true)), tan = {}, rec = [], ses = []; let p = bas, ts = 0, tur = null, yol = 0, sik = 0, spor = null;
    const oku = (i, tip, n, le) => { switch (tip & 31) {
      case 0: case 2: case 10: { const v = b.getUint8(i); return v === (tip === 10 ? 0 : 255) ? null : v; } case 1: { const v = b.getInt8(i); return v === 127 ? null : v; }
      case 3: { const v = b.getInt16(i, le); return v === 32767 ? null : v; } case 4: case 11: { const v = b.getUint16(i, le); return v === ((tip & 31) === 11 ? 0 : 65535) ? null : v; }
      case 5: { const v = b.getInt32(i, le); return v === 2147483647 ? null : v; } case 6: case 12: { const v = b.getUint32(i, le); return v === ((tip & 31) === 12 ? 0 : 4294967295) ? null : v; }
      case 7: { let s = ''; for (let q = 0; q < n && b.getUint8(i + q); q++) s += String.fromCharCode(b.getUint8(i + q)); try { return decodeURIComponent(escape(s)); } catch (e) { return s; } } case 8: { const v = b.getFloat32(i, le); return Number.isFinite(v) ? v : null; } default: return null; } };
    while (p < son) { const h = b.getUint8(p++);
      if (!(h & 128) && h & 64) { const le = !b.getUint8(p + 1), g = b.getUint16(p + 2, le), n = b.getUint8(p + 4), A = []; p += 5; let boy = 0; for (let q = 0; q < n; q++, p += 3) { A.push([b.getUint8(p), boy, b.getUint8(p + 1), b.getUint8(p + 2)]); boy += b.getUint8(p + 1); }
        if (h & 32) { const m = b.getUint8(p++); for (let q = 0; q < m; q++, p += 3) boy += b.getUint8(p + 1); } tan[h & 15] = { g, le, A, boy }; continue; }
      const d = tan[h & 128 ? h >> 5 & 3 : h & 15]; if (!d) throw Error('FIT'); if (p + d.boy > son) break; // yarım kalan kayıt: buraya kadarı okunur
      if (h & 128) { const o = h & 31; ts = (ts & ~31) + o + (o < (ts & 31) ? 32 : 0); }
      if (d.g === 20 || d.g === 18 || d.g === 12 || d.g === 0) { const x = {}; for (const [no, yer, n, tip] of d.A) x[no] = oku(p + yer, tip, n, d.le); if (x[253] != null) ts = x[253];
        if (d.g === 20 && x[5] == null) { const q = d.A.find(a => a[0] === 8 && a[2] === 3); if (q) { const [a, c, e] = [0, 1, 2].map(i => b.getUint8(p + q[1] + i)); if (a + c + e < 765) { const m = c >> 4 | e << 4; yol += m - sik & 4095; sik = m; x[5] = yol * 6.25; x[6] ??= (a | (c & 15) << 8) * 10; } } } // eski Garmin: hız ve mesafe üç bayta sıkışık, mesafe 256 m'de bir başa döner
        if (d.g === 0) { tur = x[0]; if (tur != null && tur !== 4) return []; } // 4: etkinlik. Garmin arşivindeki uyku, ayar ve nabız dosyaları atlanır
        else if (d.g === 18) ses.push(x); else if (d.g === 12) spor = x[0];
        else { const el = x[78] ?? x[2], v = x[73] ?? x[6], ll = x[0] != null && x[1] != null; rec.push({ t: (ts + FIT0) * 1000, la: ll ? x[0] * 180 / 2 ** 31 : null, lo: ll ? x[1] * 180 / 2 ** 31 : null, el: el == null ? null : el / 5 - 500, hr: x[3] || null, cad: x[4] == null ? null : x[4] + (x[53] || 0) / 128, d: x[5] == null ? null : x[5] / 100, v: v == null ? null : v / 1000, w: x[7] ?? null }); } }
      p += d.boy; }
    const S = ses.length ? ses : [{ 5: spor }]; // kaydı yarım kalan dosyada tür ayrı satırdadır
    return S.map(s => { const a = s[2] != null && S.length > 1 ? (s[2] + FIT0) * 1000 : 0, c = a ? a + (s[7] || 0) + 2000 : Infinity, R = rec.filter(r => r.t >= a && r.t <= c), d0 = R.find(r => r.d != null)?.d || 0; // triatlon: her bölüm kendi kaydıyla
      if (s[5] != null && s[5] !== 1) return 'baska'; if (S.length > 1) for (const r of R) if (r.d != null) r.d -= d0;
      return kur(R, { mesafe: s[9] ? s[9] / 100 : null, sure: s[8] ? s[8] / 1000 : null, sport: s[6] === 3 ? 'TrailRun' : s[6] === 58 ? 'VirtualRun' : 'Run', belirsiz: s[5] == null, ad: typeof s[110] === 'string' ? s[110] : '' }); });
  }

  /* ---- GPX ve TCX (metin) ---- */
  const cz = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&(lt|gt|quot|apos|amp);/g, (_, k) => ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' })[k]).trim();
  const et = (x, ad) => { const m = new RegExp('<(?:[\\w-]+:)?(?:' + ad + ')(?:\\s[^>]*)?>([^<]*)<', 'i').exec(x); return m ? m[1].trim() : null; };
  const bolum = (x, ad) => x.split(new RegExp('<' + ad + '[\\s>]', 'i')).slice(1);
  function gpx(x) {
    return bolum(x, 'trk').map(k => { const ust = k.split(/<trkseg/i)[0], tip = et(ust, 'type'), ad = cz((/<name[^>]*>([\s\S]*?)<\/name>/i.exec(ust) || [])[1] || '');
      if (tip && !KOSU.test(tip)) return 'baska'; // Strava'nın eski dosyalarında tür sayıyla yazar, 9 koşudur
      return kur(bolum(k, 'trkpt').map(p => { const a = ad => sayi((new RegExp('\\b' + ad + '\\s*=\\s*["\']([^"\']+)').exec(p) || [])[1]); return { t: Date.parse(et(p, 'time')), la: a('lat'), lo: a('lon'), el: sayi(et(p, 'ele')), hr: sayi(et(p, 'hr|heartrate')) || null, cad: sayi(et(p, 'cad|cadence')), v: sayi(et(p, 'speed')), w: sayi(et(p, 'power|watts')), d: null }; }), { ad, belirsiz: !tip, sport: /trail/i.test(tip || '') ? 'TrailRun' : /virtual/i.test(tip || '') ? 'VirtualRun' : 'Run' }); });
  }
  function tcx(x) {
    return bolum(x, 'Activity').map(k => { const spor = (/^[^>]*Sport\s*=\s*["']([^"']*)/i.exec(k) || [])[1]; if (spor && !KOSU.test(spor) && !/other/i.test(spor)) return 'baska';
      const P = bolum(k, 'Trackpoint').map(p => { const q = /<HeartRateBpm[\s\S]*?<Value>\s*([\d.]+)/i.exec(p), cad = sayi(et(p, 'RunCadence')) ?? sayi(et(p, 'Cadence')); return { t: Date.parse(et(p, 'Time')), la: sayi(et(p, 'LatitudeDegrees')), lo: sayi(et(p, 'LongitudeDegrees')), el: sayi(et(p, 'AltitudeMeters')), hr: q ? +q[1] || null : null, cad, v: sayi(et(p, 'Speed')), w: sayi(et(p, 'Watts')), d: sayi(et(p, 'DistanceMeters')) }; });
      let sure = 0, mesafe = 0; for (const l of bolum(k, 'Lap')) { const u = l.split(/<Track[\s>]/i)[0]; sure += sayi(et(u, 'TotalTimeSeconds')) || 0; mesafe += sayi(et(u, 'DistanceMeters')) || 0; }
      return kur(P, { sure: sure || null, mesafe: mesafe || null, belirsiz: !spor || /other/i.test(spor), ad: '' }); });
  }

  /* ---- ZIP: yalnız içindekiler listesi ve istenen dosya okunur, arşivin bütünü belleğe alınmaz ---- */
  const ac = async (blob, tur) => { if (typeof DecompressionStream === 'undefined') throw Error('Telefonundaki Android System WebView eski olduğu için sıkıştırılmış dosya açılamıyor. Play Store\'dan güncelleyip yeniden dene.'); return new Response(blob.stream().pipeThrough(new DecompressionStream(tur))).arrayBuffer(); };
  async function zip(blob) {
    const bayt = async (a, b) => new DataView(await blob.slice(a, b).arrayBuffer()), u64 = (v, i) => Number(v.getBigUint64(i, true)), K = await bayt(Math.max(0, blob.size - 66000), blob.size);
    let e = K.byteLength - 22; while (e >= 0 && K.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw Error('ZIP dosyası yarım kalmış görünüyor. Yeniden indirip dene.');
    let n = K.getUint16(e + 10, true), boy = K.getUint32(e + 12, true), yer = K.getUint32(e + 16, true);
    if (e >= 20 && K.getUint32(e - 20, true) === 0x07064b50) { const a = u64(K, e - 12), z = await bayt(a, a + 56); n = u64(z, 32); boy = u64(z, 40); yer = u64(z, 48); } // 4 GB'tan büyük ya da 65 binden çok dosyalı arşiv
    const D = await bayt(yer, yer + boy), L = [];
    for (let q = 0, p = 0; q < n && p + 46 <= boy && D.getUint32(p, true) === 0x02014b50; q++) {
      const sifreli = !!(D.getUint16(p + 8, true) & 1), yontem = D.getUint16(p + 10, true), ham = D.getUint32(p + 24, true), a = D.getUint16(p + 28, true), x = D.getUint16(p + 30, true), ad = new TextDecoder().decode(new Uint8Array(D.buffer, p + 46, a)); let kb = D.getUint32(p + 20, true), ko = D.getUint32(p + 42, true);
      for (let i = p + 46 + a, s = i + x; i + 4 <= s; i += 4 + D.getUint16(i + 2, true)) if (D.getUint16(i, true) === 1) { let o = i + 4; if (ham === 0xffffffff) o += 8; if (kb === 0xffffffff) { kb = u64(D, o); o += 8; } if (ko === 0xffffffff) ko = u64(D, o); }
      if (!ad.endsWith('/')) L.push({ ad, sifreli, blob: async () => { const h = await bayt(ko, ko + 30), b = ko + 30 + h.getUint16(26, true) + h.getUint16(28, true), v = blob.slice(b, b + kb); return yontem ? new Blob([await ac(v, 'deflate-raw')]) : v; } });
      p += 46 + a + x + D.getUint16(p + 32, true); }
    return L;
  }

  /* ---- Samsung Health klasörü: exercise.csv koşuları, jsons klasörü saniye saniye kaydı taşır. Biçim belgeli değil, açık kaynak okuyucuların anlattığına göre ---- */
  function csv(x) { const L = []; let r = [], h = '', t = false; for (let i = 0; i < x.length; i++) { const c = x[i]; if (t) { if (c !== '"') h += c; else if (x[i + 1] === '"') { h += c; i++; } else t = false; } else if (c === '"') t = true; else if (c === ',') { r.push(h); h = ''; } else if (c === '\n') { r.push(h.replace(/\r$/, '')); L.push(r); r = []; h = ''; } else h += c; } if (h || r.length) { r.push(h); L.push(r); } return L; }
  const SKOSU = { 1002: 'Run', 15005: 'Run' }; // 15005: koşu bandı
  async function samsung(L, her, n) {
    const E = L.find(f => /com\.samsung\.shealth\.exercise\.\d+\.csv$/.test(f.ad)), J = new Map(L.filter(f => /\.(live_data|location_data)\.json$/.test(f.ad)).map(f => [f.ad.split('/').pop(), f])), T = csv(await (await E.blob()).text()), b = T.findIndex(r => r.some(k => /(^|\.)exercise_type$/.test(k))); if (b < 0) { n.bozuk++; return; }
    const B = T[b].map(k => k.replace(/^com\.samsung\.health\.exercise\./, '')), json = async (r, k) => { const f = J.get(r[k]) || J.get(r.datauuid + '.com.samsung.health.exercise.' + k + '.json') || J.get(r.datauuid + '.' + k + '.json'); if (!f) return []; try { const v = JSON.parse(await (await f.blob()).text()); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
    for (const s of T.slice(b + 1)) { const r = Object.fromEntries(B.map((k, i) => [k, s[i]])); if (!r.start_time) continue; n.dosya++; if (!SKOSU[r.exercise_type]) { n.baska++; continue; }
      const M = new Map(), top = sayi(r.distance), koy = (x, k) => { const t = Math.round(x.start_time / 1000) * 1000; if (t > 0) M.set(t, { ...M.get(t), ...k, t }); }, L0 = (await json(r, 'live_data')).filter(x => x && x.start_time > 0).sort((a, b) => a.start_time - b.start_time);
      // mesafe kimi sürümde o ana kadarki toplam, kimi sürümde iki kayıt arası: koşunun toplamıyla tutan okunur, hiçbiri tutmuyorsa konumdan ölçülür
      const m = L0.map(x => sayi(x.distance) || 0), son = Math.max(0, ...m), hep = m.reduce((a, x) => a + x, 0), tut = x => top > 0 && Math.abs(x / top - 1) < 0.1, kum = tut(son) ? 1 : tut(hep) ? 2 : 0; let y = 0;
      L0.forEach((x, i) => { if (kum === 1) y = Math.max(y, m[i]); else y += m[i]; koy(x, { ...(sayi(x.heart_rate) > 0 ? { hr: +x.heart_rate } : {}), ...(sayi(x.cadence) > 0 ? { cad: +x.cadence } : {}), ...(kum && x.distance != null ? { d: y } : {}), ...(sayi(x.speed) != null ? { v: +x.speed } : {}) }); });
      for (const x of await json(r, 'location_data')) if (x && sayi(x.latitude) != null) koy(x, { la: +x.latitude, lo: +x.longitude, ...(sayi(x.altitude) != null ? { el: +x.altitude } : {}) });
      const k = kur([...M.values()], { mesafe: top || null, sure: sayi(r.duration) ? r.duration / 1000 : null }); if (k) { n.kosu++; await her(k); } else n.bos++; }
  }

  // Yolun onda birinden çoğunu 7 m/s'den (2:23/km) hızlı giden kayıt koşu değildir: ortalaması düşük çıkan bisiklet ve araba
  const hizli = (T, D) => { let j = 0, m = 0; for (let i = 1; i < T.length; i++) if (D[i] != null && D[j] != null && T[i] - T[j] >= 15) { const d = D[i] - D[j]; if (d > 7 * (T[i] - T[j])) m += d; j = i; } else if (D[j] == null) j = i; return m > 0.1 * sonu(D); };

  // Seçilen dosyaların hepsini okur; her(kosu) her koşu için bir kez çağrılır. Dönen: {dosya, kosu, baska: koşu olmayan, bos: saniyelik kaydı olmayan, bozuk, sifreli}
  async function tara(dosyalar, her, ilerle) {
    const n = { dosya: 0, kosu: 0, baska: 0, bos: 0, bozuk: 0, sifreli: 0 }, ISE = /\.(fit|gpx|tcx)(\.gz)?$/i;
    const tek = async blob => { let buf = await blob.arrayBuffer(), b = new Uint8Array(buf); if (b[0] === 31 && b[1] === 139) { buf = await ac(new Blob([buf]), 'gzip'); b = new Uint8Array(buf); }
      if (b.length > 14 && String.fromCharCode(...b.slice(8, 12)) === '.FIT') return fit(buf); const x = new TextDecoder().decode(b); if (/<gpx[\s>]/i.test(x.slice(0, 4000))) return gpx(x); if (/<TrainingCenterDatabase[\s>]/i.test(x.slice(0, 4000))) return tcx(x); throw Error('biçim'); };
    const isle = async blob => { n.dosya++; let L; try { L = await tek(blob); } catch (e) { if (/WebView/.test(e.message)) throw e; n.bozuk++; return; }
      for (const k of L) { if (k === 'baska') { n.baska++; continue; } if (!k) { n.bos++; continue; } const T = k.akis[0].data, D = k.akis[1].data, v = (k.mesafe || sonu(D)) / (k.sure || T[T.length - 1]);
        if (k.belirsiz && !(v > 1.5 && v < 6.5 && !hizli(T, D))) { n.baska++; continue; } delete k.belirsiz; n.kosu++; await her(k); } }; // türü yazmayan dosya hızından anlaşılır: yürüyüş ve bisiklet alınmaz
    const arsiv = async (blob, d) => { const L = await zip(blob); if (L.some(f => f.sifreli)) { n.sifreli++; return; } if (L.some(f => /com\.samsung\.shealth\.exercise\.\d+\.csv$/.test(f.ad))) return samsung(L, her, n);
      const S = L.filter(f => ISE.test(f.ad) || d < 2 && /\.zip$/i.test(f.ad)); for (const [i, f] of S.entries()) { if (ilerle) ilerle(i + 1, S.length, n.kosu); const q = await f.blob(); /\.zip$/i.test(f.ad) ? await arsiv(q, d + 1) : await isle(q); } };
    for (const [i, f] of dosyalar.entries()) { if (ilerle) ilerle(i + 1, dosyalar.length, n.kosu); const b = new Uint8Array(await f.slice(0, 4).arrayBuffer()); if (b[0] === 80 && b[1] === 75) await arsiv(f, 0); else await isle(f); }
    return n;
  }
  root.DOSYA = { tara, fit, gpx, tcx, zip, kur, uzak };
  if (typeof module !== 'undefined') module.exports = root.DOSYA;
})(typeof window !== 'undefined' ? window : globalThis);

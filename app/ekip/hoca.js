// Ana antrenör: raporları puanlar, günün adımını ve haftanın kararını verir. Saf: girdi düz nesne (coach.js ekipGirdi), çıktı düz nesne.
(function (root) {
  const E = root.EKIP, AY = E ? E.ayar : require('./ayar.js'), { clamp, r1 } = E ? E.ortak : require('./ortak.js');
  const SOZ = E ? E.soz : require('./soz.js');
  const EKIP = E || { uyku: require('./uyku.js'), gece: require('./gece.js'), yuk: require('./yuk.js'), beden: require('./beden.js'), gelisim: require('./gelisim.js') };
  const SERT = ['thr', 'int', 'spd'], turOf = s => SERT.includes(s) ? 'sert' : s === 'long' ? 'long' : 'kolay';
  // kişinin kendi verisinde bu gösterge koşuyu gerçekten etkiliyorsa (yeterli koşu, anlamlı, iki yarıda aynı yön) puanı artar
  function kisisel(g, r) {
    const e = g.etki || {}, nb = r.sinyal.startsWith('nabiz'), a = r.kim === 'uyku' ? e.uyku : nb ? e.nabiz : r.sinyal.startsWith('hrv') ? e.hrv : null;
    return a && a.n >= AY.kisisel.n && a.sig && a.stable === true && Math.sign(a.b) === (nb ? 1 : -1) ? AY.kisisel.kat : 1;
  }
  // hoca puanı = önem × güven × ilgi × kişisel etki. ilgi yalnız uyku ve gecede: sert günde tam, kolay günde az önemli. Haftalık bakışta 1.
  function puanla(g, ilgi) {
    const X = AY.sira.flatMap(k => EKIP[k](g)).map(r => ({ ...r })), kotuVar = k => X.some(r => r.kim === k && r.yon < 0 && r.sinyal !== 'donus'); // aradan dönen yorgun değildir
    for (const r of X) r.hoca = r1(clamp(r.onem * r.guven * (['uyku', 'gece'].includes(r.kim) ? ilgi * kisisel(g, r) : 1) * (r.kim === 'uyku' && r.sinyal === 'gece' && g.uyku.pay || 1), 0, 10));
    // yük çok artmışken ya da nabız ağırlaşmışken yükselen HRV iyi haber değildir (Le Meur 2013)
    if (kotuVar('yuk') || kotuVar('gelisim')) for (const r of X) if (r.kim === 'gece' && r.yon > 0) r.hoca = 0;
    const iyi = X.filter(r => r.yon > 0 && r.onem >= AY.yumusat.enAz && ['gece', 'gelisim'].includes(r.kim)).sort((a, b) => b.hoca - a.hoca)[0] || null, indirim = iyi ? Math.min(AY.yumusat.enCok, AY.yumusat.pay * iyi.hoca) : 0;
    for (const r of X) r.net = r.yon < 0 && !r.bilgi ? Math.max(0, r1(r.hoca - (r.yumusar ? indirim : 0))) : 0;
    return { X, iyi, indirim };
  }
  // aynı antrenörün iki uyarısı bir sayılır (güçlü olan); aynı kökten iki antrenör tek hikâyedir (en yükseği + tanık payı); ayrı kökler 1, ½, ¼ ile toplanır
  function topla(list, alan) {
    const enB = {}; for (const r of list) if (!enB[r.kim] || r[alan] > enB[r.kim][alan]) enB[r.kim] = r;
    const kok = {}; for (const r of Object.values(enB)) if (r[alan] > 0) (kok[r.kok] ||= []).push(r[alan]);
    const s = Object.values(kok).map(a => Math.max(...a) + (a.length > 1 ? AY.tanik : 0)).sort((a, b) => b - a);
    return { net: r1(clamp(s.reduce((t, x, i) => t + x * 0.5 ** i, 0), 0, 10)), kok: s.length, konusan: Object.values(enB).filter(r => r[alan] > 0).sort((a, b) => b[alan] - a[alan]) };
  }
  const adimOf = (net, kok) => { const [a, b, c, d] = AY.adim; return net < a ? 0 : net < b ? 1 : net < c ? 2 : net < d || kok < AY.dinlenKok ? 3 : 4; };
  const haftalikMi = r => r.yon < 0 && r.kapsam === 'hafta' && r.net >= AY.hafta;
  // Haftanın kararı: uyku ve gece antrenörünün haftalık uyarıları. Yük, ağrı, hastalık, kilo ve ara coach.js limits'te zaten yazar.
  const hafta = g => puanla(g, 1).X.filter(r => ['uyku', 'gece'].includes(r.kim) && haftalikMi(r));
  // Toparlanma göstergesi (kartlardaki iyi / orta / eksik): yalnız uyku ve gece, seanstan bağımsız
  function toparlanma(g) {
    const X = puanla(g, 1).X.filter(r => ['uyku', 'gece'].includes(r.kim) && r.yon < 0 && !r.bilgi), T = topla(X, 'net');
    return { seviye: X.some(r => r.fren) || T.net >= AY.adim[2] ? 2 : T.net >= AY.adim[0] ? 1 : 0, flags: X.sort((a, b) => b.net - a.net).map(r => r.kisa) };
  }
  // Günün kararı. seans: bugün planlanan tür (yoksa null). g.once = {adim, net}: bugün daha önce, ağrı ya da hastalık yokken verilen karar.
  function karar(g, seans) {
    const { X, iyi, indirim } = puanla(g, AY.ilgi[turOf(seans)]), kotu = X.filter(r => r.yon < 0 && !r.bilgi); // bilgi: yalnız söylenir, karara girmez
    const H = puanla(g, 1).X.filter(haftalikMi); for (const r of X) r.haftalik = H.some(q => q.kim === r.kim && q.sinyal === r.sinyal); // haftalık bakışta seansın türü önemsiz; haftaya uygulanan uyarı güne bir daha sayılmaz
    const gun = kotu.filter(r => !r.haftalik), T = topla(gun, 'net'), fren = kotu.find(r => r.fren === 'dinlen') || kotu.find(r => r.fren);
    const ham = topla(gun, 'hoca'), hamAdim = adimOf(ham.net, ham.kok);
    let adim = Math.max(adimOf(T.net, T.kok), Math.min(1, hamAdim)), net = T.net; // iyi haber uyarıyı hafifletir ama silmez: en az nabza göre
    // öneri gün içinde küçük oynamalarla değişmez. Ağrı, hastalık ya da 'dinleneceğim' varken verilen karar tutulmaz (sabit: null), geri alınınca gün yeniden hesaplanır. Uyarı kalmadıysa tutacak bir şey de yoktur
    if (g.once && !(g.uyku && g.uyku.pay) && !fren && ham.konusan.length && Math.abs(net - g.once.net) < AY.gunPay) { adim = g.once.adim; net = g.once.net; }
    const sabit = fren ? null : adim;
    if (fren) adim = fren.fren === 'dinlen' ? 4 : Math.max(adim, 3);
    const sebep = (fren && !ham.konusan.includes(fren) ? [fren, ...ham.konusan.filter(r => r.kim !== fren.kim)] : ham.konusan).slice(0, 2);
    // iyi gün: hiç uyarı yok, en az iki antrenör iyi haber veriyor, biri güçlü (HRV yükselişte ya da nabız aynı tempoda düşmüş). Yalnız öneri, plan değişmez
    const iyiler = X.filter(r => r.yon > 0), arti = !adim && !kotu.length && new Set(iyiler.map(r => r.kim)).size >= AY.arti.antrenor && iyiler.some(r => r.onem >= AY.arti.guclu);
    return { adim, net, sabit, arti, sebep, hafifleten: iyi && indirim > 0 && !fren && adim < hamAdim && hamAdim > 1 ? iyi.kim : null, hamAdim, fren: fren ? fren.kim : null, raporlar: X };
  }
  // Alt antrenörlerin sözleri: her antrenörün en ağır sinyali konuşur. Dönen satırlar kartta, kayit gecmis'e yazılacak hâldedir
  function satirlar(raporlar, g, kosu, K = {}) {
    // istek sözü (soz.js, '!') yalnız rapor Kheiron'un kararını gerçekten etkilediyse söylenir; günde bir, iki gün arayla
    const yakinda = (g.gecmis || []).some(q => q.k < g.gun && q.k >= g.gun - 2 && q.a.some(SOZ.istekMi)), ilk = K.sebep && K.sebep[0];
    const istek = r => !yakinda && !!ilk && r.kim === ilk.kim && r.yon < 0 && (r.fren ? K.karar !== 'bitti' && (r.fren === 'dinlen' || !!kosu) : !!r.haftalik || !!kosu && K.adim > 0 && r.hoca >= AY.adim[0]);
    g = { ...g, soylenen: new Set([...(K.konu || []), ...(/yarın/i.test(K.metin || '') ? ['yarin'] : [])]) };
    return AY.sira.map(k => {
      let r = raporlar.filter(x => x.kim === k).sort((a, b) => a.yon - b.yon || b.hoca - a.hoca)[0]; if (r.sinyal === 'uzun' && UZUNSUZ.includes(K.karar)) r = { ...r, sinyal: r.sakin };
      const supheli = r.sinyal === 'yukselis' && !r.hoca, celiski = r.sinyal === 'yukselis' && raporlar.some(x => x.kim === 'uyku' && x.yon < 0);
      const s = SOZ.sec(k, r.sinyal, supheli ? 'supheli' : celiski ? 'celiski' : SOZ.baglam(r, g), r.d, g, kosu && !['dinlen', 'ertele'].includes(K.karar) /* koşu kalktıysa ısınma, tempo sözü söylenmez */, istek(r));
      return { kim: k, ad: AY.ad[k], is: AY.is[k], sinyal: r.sinyal, yon: r.yon, puan: r.hoca, acik: r.yon < 0 && (!!r.fren || !!r.haftalik || r.onem * r.guven >= AY.acik), olc: r.olc, metin: s.metin, key: s.key };
    });
  }
  // Kheiron'un sözü. karar: SOZ.hoca başlığı; d: yer tutucular; bak: uyan bakış başlıkları [[ad, d]], önceliğe göre
  const UZUNSUZ = ['uzunAz', 'ertele', 'erteleKolay', 'sigmadi', 'dinlen', 'kisa'];
  const TEKRAR = ['ertele', 'erteleKolay', 'dinlen', 'hafta', 'donus'];
  // Kheiron'un duruma özel başlığı: yarım kalan tempo, dinlen denen ya da boş günde koşulan, yazılandan çok uzun koşu, sık koşanın boş günü, hiç koşmamış, dinlenmeyen öğüt
  function ozel(K, g, karar) {
    const L = g.gecmis || [], sabah = L.find(q => q.k === g.gun), ilk = g.gec ? 'gece' : 'ilk'; // gece geç biten koşu: Kheiron uykuya yollar
    if (karar === 'bitti') return K.yarim ? 'yarim' : K.yaris ? 'yaris' : !sabah || g.izinli ? ilk : sabah.h === 'dinlen' ? 'dinlenmedi' : sabah.p && g.bugunKm >= Math.max(1.5 * sabah.p, sabah.p + 4) ? 'uzadi' : ['bos', 'bosUyari'].includes(sabah.h) && !L.some(q => q.k < g.gun && q.k >= g.gun - AY.fazlaGun && q.a.some(a => a.startsWith('hoca:bitti.fazla'))) ? 'fazla' : ilk;
    if (karar === 'bos' && K.fazla) return 'fazla';
    if (karar === 'plan' && g.hicKosu) return 'baslangic';
    return karar === 'kolayNabiz' && L.filter(q => q.k < g.gun && q.k >= g.gun - AY.inat.gun && q.h === karar).length >= AY.inat.kez ? 'surekli' : 'ilk';
  }
  function hocaSozu(K, g, { karar, d, kosu, bak = [] }) {
    g = { ...g, soylenen: new Set() };
    if (g.gec === 2) { const x = SOZ.sec('hoca', 'bitti', 'gece', d, g, false); return { metin: x.metin, keys: [x.key], konu: [...g.soylenen] }; } // 04:00'e doğru biten koşu: yeni günün işi sabah konuşulur
    const dun = (g.gecmis || []).find(q => q.k === g.gun - 1), L = K.sebep, ilkSebep = L.length ? L[0].kim + '.' + L[0].sinyal : null;
    let n = 0; while (ilkSebep && (g.gecmis || []).some(q => q.k === g.gun - 1 - n && q.r === ilkSebep)) n++; // aynı sebep kaç gündür sürüyor
    const D = { ...d, ...(n ? SOZ.suren(L[0].kim, n) : L.length ? { neden: SOZ.neden(L), olay: SOZ.olay(L) } : { neden: null, olay: null }) };
    const bag = karar === 'donus' && K.raporlar.some(r => r.sinyal === 'donus' && /^sik/.test(r.bag)) ? 'sik' : TEKRAR.includes(karar) && (g.gecmis || []).some(q => q.h === karar && q.k < g.gun && q.k >= g.gun - (['hafta', 'donus'].includes(karar) ? 5 : 1)) ? (karar === 'donus' && K.raporlar.some(r => r.kim === 'yuk' && r.sinyal === 'donus' && !r.bag) ? 'bekle' : 'tekrar') /* bekle: aradan sonra daha hiç koşmadı, 'bir koşu daha' denmez */ : ['plan', 'bos'].includes(karar) && dun && dun.n && dun.n[0] >= 2 && (karar === 'plan' || ['dinlen', 'ertele'].includes(dun.h) /* 'dün seni durdurmuştum' yalnız koşu kalktıysa doğrudur */) && !K.raporlar.some(r => r.yon < 0) ? 'donus' : ozel(K, g, karar), out = [SOZ.sec('hoca', karar, bag === 'ilk' && karar === 'dinlen' && L.length && L[0].kim === 'beden' ? { hasta: 'saglik', topal: 'saglik', hastaSordu: 'sordu', dur: 'istedi' }[L[0].sinyal] || bag : bag, D, g, kosu)];
    const dunVar = on => !!dun && dun.a.some(x => x.startsWith('hoca:' + on));
    // bir alt antrenörün adı yalnız kararı o değiştirdiyse geçer, üst üste iki gün geçmez; yanına bakış eklenmez
    if (K.hafifleten && !dunVar('hafifletti')) out.push(SOZ.sec('hoca', 'hafifletti', 'ilk', { kim: AY.ad[K.hafifleten], iyi: K.hafifleten === 'gelisim' ? 'formunun iyi olduğunu' : 'iyi toparlandığını', yoksa: [, , 'koşuyu kısaltacaktım', 'koşuyu başka güne alacaktım', 'bugün dinlen diyecektim'][K.hamAdim] }, g, kosu));
    else if (bak.length && karar !== 'dinlen' && bag !== 'bekle' && !dunVar('bak') && !out[0].key.startsWith('hoca:olgu.')) out.push(SOZ.sec('hoca', bak[0][0], 'ilk', bak[0][1], g, kosu));
    return { metin: out.map(x => x.metin).join(' '), keys: out.map(x => x.key), konu: [...g.soylenen] };
  }
  // Günün kaydı (gecmis): ertesi günlerin sözü ve gün içi kararlılık bunu okur
  const kayit = (K, g, satir, soz, karar) => ({ k: g.gun, h: karar, ...(K.km && { p: K.km }) /* bugün yazılan km */, r: K.sebep.length ? K.sebep[0].kim + '.' + K.sebep[0].sinyal : null, n: [K.adim, K.net, K.sabit] /* gün içinde tutulacak adım */, s: Object.fromEntries(satir.map(r => [r.kim, [r.sinyal, (r.yon < 0 ? -1 : 1) * r.puan, r.olc]])), a: [...new Set([...soz.keys, ...satir.map(r => r.key), ...((g.gecmis || []).find(q => q.k === g.gun) || { a: [] }).a.filter(SOZ.istekMi)])] /* sabah söylenen istek akşam kaydı yenilenince unutulmaz */ });
  // Kaydı saklanan listeye işler. Koşu bitince sabahki karar kalır, akşam söylenen sözler ona eklenir: ertesi gün aynı söz yinelenmesin
  const isle = (L, y) => { if (!y) return L; const q = y.h === 'bitti' && L.find(x => x.k === y.k); return [...L.filter(x => x.k !== y.k && x.k >= y.k - AY.hafizaGun), q ? { ...q, a: [...new Set([...q.a, ...y.a])] } : y]; };
  const api = { isle, karar, hafta, toparlanma, satirlar, hocaSozu, kayit };
  if (typeof module !== 'undefined') module.exports = api; else E.hoca = api;
})(this);

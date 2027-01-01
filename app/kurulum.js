// İlk kurulum ve "saatini bağla" ekranları: karşılama → saat → bağlama → gelen koşular → sen. Adımlar adres çubuğunda durur (#kurulum/…), telefonun geri tuşu bir adım geri gider.
// Dosyadan koşu ekleme ve Health Connect okuması da buradadır. KURULUM(U): U, app.js'in verdiği işlevler.
// Intervals.icu'ya giriş tek yerde, icuAdim'da: "Intervals.icu ile giriş yap" düğmesi gelince yalnız o işlevdeki 3. adım değişir, sonrası U.icuBagla'dan sonra aynıdır.
const KURULUM = U => {
  'use strict';
  const { $, esc, num, LS, st, PS, HC, S, NATIVE, DATA, SAAT, DOSYA } = U, DAY = 864e5, kutu = $('kurulum'), P = () => NATIVE && window.Capacitor?.isPluginAvailable?.('Saglik') && Capacitor.Plugins.Saglik || null;
  const ADIM = ['', 'saat', 'bagla', 'geldi', 'sen'], dug = (ad, is, sinif = 'go') => '<button type="button" class="' + sinif + '" data-kur="' + is + '">' + ad + '</button>', git = h => { location.hash = h ? 'kurulum/' + h : 'kurulum'; };
  let su = null, mesaj = {}, yol = null, H = null, son = '', nereden; // su: açık adım, mesaj: {at: hangi adımda, t: söz}, yol: seçilen yol, H: Health Connect'in durumu
  const msj = () => mesaj.at === su && mesaj.t ? '<p class="kuyar" role="status">' + esc(mesaj.t) + '</p>' : '', soyle = (at, t) => { mesaj = {at, t}; };
  const marka = () => SAAT.bul(S.saat) || null, tarih = t => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  const ust = (n, geri) => '<div class="kust">' + (geri ? '<button type="button" class="kgeri" data-kur="geri" aria-label="Geri"></button>' : '<span></span>') + '<div class="knok" role="img" aria-label="Adım ' + n + ', toplam 4">' + [1, 2, 3, 4].map(i => '<i' + (i <= n ? ' class="on"' : '') + '></i>').join('') + '</div>' + (st.runs.length || U.bagli() ? '<button type="button" class="kgec" data-kur="kapat">Kapat</button>' : '<button type="button" class="kgec" data-kur="gec">Şimdilik geç</button>') + '</div>';
  const gelen = g => '<div class="kgel">' + g.map((v, i) => '<div class="' + ['yok', '', 'bil'][v] + '" data-ik="' + ['kosu', 'kalp', 'yol', 'ay', 'bekle', 'atim'][i] + '"><span>' + SAAT.AD[i] + '<small>' + ['gelmez', 'gelir', 'bilinmiyor'][v] + '</small></span></div>').join('') + '</div>';

  /* ---- ekranlar ---- */
  const karsila = () => '<div class="sahne"><img src="medya/' + (document.body.classList.contains('gunduz') ? 'gunduz' : 'gece') + '-kos.webp" width="780" height="1720" alt="Yürüyüş yolunda koşan iki kişi"></div><div class="khos"><h1>K.A.U’ya hoş geldin</h1><p>Koşularını okur, seni tanıdıkça planını sana göre kurar ve her gün ne koşacağını söyler.</p>' + dug('Başlayalım', 'saat') + dug('Yedeğimi geri yükle', 'yedek', 'ghost') + msj() +
    '<p class="sub">Koşuların ve sağlık kayıtların bu telefonda kalır. K.A.U tıbbi bir araç değildir. Bir hastalığın varsa ya da koşarken göğsün ağrıyor, başın dönüyorsa koşmaya devam etmeden önce doktoruna danış.</p></div>';
  const saatler = () => ust(1, !st.runs.length) + '<h1>Koşarken ne takıyorsun?</h1><p class="ksoz">Koşularının nereden geleceğini buna göre ayarlayacağız.</p>' + msj() + '<div class="kmar">' + SAAT.L.map(x => '<button type="button" class="' + (x.genis ? 'genis' : '') + '" data-kur="m:' + x.k + '" aria-pressed="' + (S.saat === x.k) + '">' + esc(x.ad) + '</button>').join('') + '</div>';
  const YOL = { icu: 'Intervals.icu üzerinden', hc: 'Health Connect üzerinden', dosya: 'Dosyadan', strava: 'Strava’ya bağlanarak' };
  const adim = (L) => '<ol class="adim kadim">' + L.map(([b, s, d]) => '<li><b>' + b + '</b>' + (s ? '<p>' + s + '</p>' : '') + (d || '') + '</li>').join('') + '</ol>';
  function icuAdim(m) { const u = m.uyg || 'saatinin uygulaması', k = m.k === 'baska' ? 'saatinin markasını' : m.ad.split(',')[0] + ' kutusunu';
    return adim([['Intervals.icu’da hesap aç', 'Koşuları saatlerden toplayan ücretsiz bir site. K.A.U koşularını, uykunu ve nabzını oradan okur.', '<button type="button" class="ghost" data-ac="https://intervals.icu">Siteyi aç</button>'],
      ['Saatini oraya bağla', 'Ayarlar (Settings) sayfasında ' + esc(k) + ' bul, bağlan ve ' + (m.uyg ? esc(u) + ' hesabınla' : 'saatinin hesabıyla') + ' giriş yap. Eski koşuların da gelsin diye aynı kutudaki “Download old data” düğmesine bas.', '<button type="button" class="ghost" data-ac="https://intervals.icu/settings">Ayarlar sayfasını aç</button>'],
      ['Anahtarını buraya yapıştır', 'Aynı sayfanın en altındaki “Developer Settings” bölümünde “API Key” yazar. O anahtarı kopyala.', '<label>API key<input id="kKey" type="password" autocomplete="off"></label><button type="button" class="go" id="kGo" data-kur="icu">Bağlan</button><p id="kMsg" class="kmsg" role="status"></p>']]); }
  function hcAdim(m) {
    if (!P()) return '<p class="kuyar">Bu yol için uygulamanın yeni sürümü gerekiyor. GitHub sayfasındaki son APK’yı kurunca burada açılır. O zamana kadar koşularını dosyadan ekleyebilirsin.</p>';
    if (H && !H.var) return '<p class="kuyar">Bu yol Android 14 ve üstünde çalışıyor, telefonunun sürümü daha eski. Koşularını dosyadan ekleyebilirsin.</p>';
    return adim([[esc(m.uyg || 'Saatinin uygulaması') + ' verisini paylaşsın', 'Health Connect, telefonundaki sağlık uygulamalarının ortak defteridir. ' + esc(m.uyg || 'Saatinin uygulaması') + ' ayarlarında Health Connect’i aç; egzersiz, mesafe, hız, nabız ve uyku için izin ver.'],
      ['K.A.U’ya okuma izni ver', 'Açılan pencerede hepsine izin verirsen koşuların uykunla birlikte gelir. K.A.U oraya hiçbir şey yazmaz.', '<button type="button" class="go" data-kur="hc">Health Connect’i bağla</button><p id="kMsg" class="kmsg" role="status"></p>']]);
  }
  const dosyaAdim = m => '<p class="ksoz">' + (m.dos || (m.uyg ? esc(m.uyg) + ' uygulamasında' : 'Koşu uygulamanda') + ' koşunu FIT, TCX ya da GPX dosyası olarak dışa aktar.') + '</p><button type="button" class="go" data-kur="dosya">Dosyaları seç</button><p id="kDos" class="kmsg" role="status">Bir seferde birden çok dosya ya da bir ZIP seçebilirsin. Dosyalar telefonundan dışarı çıkmaz. Yeni koşularını da sonra Ayarlar › Bağlantılar bölümünden aynı yolla eklersin.</p>';
  const stravaAdim = () => '<p class="ksoz">Strava bunu yalnız ücretli üyelere açıyor. <a href="https://www.strava.com/settings/api" data-ac="https://www.strava.com/settings/api">strava.com/settings/api</a> sayfasında bir uygulama oluştur, “Authorization Callback Domain” alanına <b>localhost</b> yaz ve sayfadaki iki değeri buraya gir.</p><label>Client ID<input id="cId" inputmode="numeric" autocomplete="off" value="' + esc(U.AUTH.c.id || '') + '"></label><label>Client Secret<input id="cSec" type="password" autocomplete="off" value="' + esc(U.AUTH.c.secret || '') + '"></label><button type="button" class="go" id="cGo" data-kur="strava">Strava ile bağlan</button>';
  function bagla() {
    const m = marka(); if (!m) return saatler(); const y = m.yol.includes(yol) ? yol : m.yol[0], g = y === 'hc' && m.hc || m.gel, A = { icu: icuAdim, hc: hcAdim, dosya: dosyaAdim, strava: stravaAdim }, oteki = m.yol.filter(x => x !== y);
    return ust(2, 1) + '<h1>' + (m.k === 'strava' ? 'Strava’daki koşuların' : m.k === 'baska' ? 'Koşularını getirelim' : esc(m.ad.split(',')[0]) + ' saatini bağla') + '</h1>' + msj() + (y === 'dosya' || y === 'strava' ? '' : gelen(g)) + (m.not && !(m.k === 'samsung' && y === 'dosya') ? '<p class="sub">' + esc(m.not) + '</p>' : '') + (m.dene === 0 && y !== 'dosya' && m.k !== 'baska' ? '<p class="sub">' + esc(m.ad) + ' ile bu yolu henüz gerçek bir saatte denemedik. Bir şey eksik gelirse GitHub sayfasından bize yazabilirsin.</p>' : '') +
      '<div class="kyol">' + A[y](m) + '</div>' + (oteki.length ? '<h3>Başka yollar</h3><div class="kmar">' + oteki.map(x => '<button type="button" class="genis" data-kur="y:' + x + '">' + YOL[x] + '</button>').join('') + '</div>' : '');
  }
  // Son 12 ayın koşu sayıları, çubuk çubuk
  function aylar() { const n = new Date(), B = Array.from({ length: 12 }, (_, i) => new Date(n.getFullYear(), n.getMonth() - 11 + i, 1)), N = B.map((b, i) => st.runs.filter(r => r.t >= +b && r.t < +(B[i + 1] || Infinity)).length), mx = Math.max(1, ...N);
    return '<div class="kay" role="img" aria-label="Son 12 ayda koşu sayısı: ' + N.map((x, i) => B[i].toLocaleDateString('tr-TR', { month: 'long' }) + ' ' + x).join(', ') + '">' + N.map((x, i) => '<div><b>' + (x || '') + '</b><i style="height:' + Math.round(64 * x / mx) + 'px"></i><span>' + B[i].toLocaleDateString('tr-TR', { month: 'short' }) + '</span></div>').join('') + '</div>'; }
  let NEDEN = null; // Intervals.icu'da ne bulundu: {n, strava, garmin}
  function geldi() {
    const n = st.runs.length, t = n ? st.runs.reduce((a, r) => Math.min(a, r.t), Infinity) : 0, N = NEDEN || {}, hr = n ? st.runs.filter(r => st.perf[r.id]?.hr).length : 0;
    const str = N.strava ? '<p class="kuyar">Intervals.icu’daki ' + N.strava + ' kayıt oraya Strava’dan gitmiş. Intervals.icu bunları başka uygulamalara vermiyor. ' + (n ? 'İstersen' : 'Saatini Intervals.icu’ya doğrudan bağla ya da') + ' Strava arşivini dosyadan ekle.</p>' : '', gar = N.garmin ? '<p class="kuyar">Intervals.icu’daki ' + N.garmin + ' Garmin koşusu Garmin’in kuralları yüzünden başka uygulamalara verilmiyor. Garmin için Health Connect’i ya da dosyayı kullan.</p>' : '';
    if (!n) { const bek = U.mesgul() || H?.oku; return ust(3, 1) + '<h1>' + (bek ? 'Koşuların alınıyor' : 'Bağlantı kuruldu, koşu henüz yok') + '</h1>' + (bek ? '<p class="ksoz">Geçmişin uzunsa bu birkaç dakika sürebilir.</p><div class="kbek"></div>' : str || gar || '<p class="ksoz">' + (LS.get('kl.saglik', {}).on && !U.ICU.key ? 'Health Connect’te okunabilen bir koşu bulunamadı. ' + esc(marka()?.uyg || 'Saatinin uygulaması') + ' ayarlarında Health Connect’e egzersiz izni verdiğini kontrol et. Yeni yaptığın koşu oraya birkaç dakika sonra düşebilir.' : 'Hesabın bağlı ama orada okunabilen bir koşu yok. Saatini Intervals.icu’ya yeni bağladıysan ilk aktarım birkaç dakika sürebilir. Bağlamadıysan bir önceki adıma dönüp 2. maddeyi tamamla.') + '</p>') +
      msj() + (bek ? '' : '<div class="kalt">' + dug('Yeniden bak', 'bak') + (N.strava || N.garmin ? dug('Dosyadan ekle', 'dosya', 'ghost') : '') + dug('Bağlama adımına dön', 'geri', 'ghost') + '</div><p id="kDos" class="kmsg" role="status"></p>'); }
    return ust(3, 1) + '<h1>' + n + ' koşu geldi</h1><p class="ksoz">' + (n > 1 ? 'İlk koşun ' + tarih(t) + ' tarihli. ' : '') + (U.mesgul() && hr < n ? 'Nabızları ve haritaları arkada işleniyor, sen devam edebilirsin.' : hr ? 'Hepsi hazır.' : 'Bu koşularda nabız kaydı yok. Nabız olmadan plan tempona göre kurulur.') + '</p>' + aylar() + msj() + str + gar + rotaYer() + '<div class="kalt">' + dug('Devam', 'sen') + dug('Başka bir yerden de ekle', 'saat', 'ghost') + '</div>';
  }
  const ort = () => { const L = st.runs.filter(r => r.t > Date.now() - 56 * DAY), hf = (Date.now() - Math.min(...L.map(r => r.t))) / 7 / DAY; return L.length > 1 ? L.length / Math.max(1, hf) : null; }; // son sekiz haftada haftalık koşu; geçmiş daha kısaysa onun uzunluğuna bölünür
  function sen() { const o = ort(), w = +S.wkN || Math.min(5, Math.max(1, Math.round(o || 2))), k = U.kilo();
    return ust(4, 1) + '<h1>Biraz da seni tanıyalım</h1><p class="ksoz">Planın ve nabız tahminlerin bunlara göre kurulur. Hepsini sonra Ayarlar’dan değiştirebilirsin.</p><div class="ksen"><div><h3>Haftada kaç koşu yapabilirsin?</h3><div class="seg" role="group" aria-label="Haftada kaç koşu">' + [1, 2, 3, 4, 5].map(i => '<button type="button" data-kur="w:' + i + '" aria-pressed="' + (i === w) + '">' + i + '</button>').join('') + '</div><p class="sub">' + (o ? 'Son iki ayda haftada ortalama ' + num(o, o % 1 < 0.05 ? 0 : 1) + ' kez koştun.' : 'Bir hafta fazla, bir hafta az koşman planı bozmaz.') + ' Günlerini sen seçersin.</p></div>' +
      '<div><h3>Cinsiyetin</h3><div class="seg" role="group" aria-label="Cinsiyet"><button type="button" data-kur="c:" aria-pressed="' + (S.female === '') + '">Erkek</button><button type="button" data-kur="c:1" aria-pressed="' + (S.female === '1') + '">Kadın</button></div></div><div class="form"><label>Doğum yılın<input id="kBy" type="number" inputmode="numeric" min="1920" max="2020" placeholder="ör. 1990" value="' + esc(S.by || '') + '"></label><label>Kilon (kg)<input id="kKg" type="number" inputmode="decimal" min="30" max="200" step="any" placeholder="' + (k ? 'otomatik ' + num(k, k % 1 ? 1 : 0) : 'ör. 70') + '" value="' + esc(S.kg || '') + '"></label></div><p class="sub">Yaşın, tam güç bir koşun olana kadar en yüksek nabzını tahmin etmekte kullanılır. Kilon koşu gücünü hesaplamaya yarar.</p></div><p id="kMsg" class="kmsg" role="status"></p><div class="kalt">' + dug('Bitir', 'bitir') + '</div>'; }

  const EK = { '': karsila, saat: saatler, bagla, geldi, sen };
  function ciz(yer) { const h = EK[su](); if (yer && h === son) return; kutu.innerHTML = son = h; kutu.className = 'wrap kur-' + (su || 'hos'); if (!yer) scrollTo(0, 0); } // aynı kalan ekran yeniden yazılmaz: düğme parmağın altından kaymasın
  // #kurulum/… adresi: route() çağırır. Dönen: ekranı biz mi çizdik
  function rota(h) {
    const m = /^kurulum(?:\/(\w*))?$/.exec(h), x = m && (m[1] || ''); if (!m || !NATIVE) { if (su != null) { su = null; kutu.innerHTML = son = ''; document.body.classList.remove('kur'); } return false; }
    if (su == null) nereden = document.querySelector('main>section:not([hidden])')?.id; su = ADIM.includes(x) ? x : 'saat'; if (!LS.get('kl.kur', {}).bitti) LS.set('kl.kur', { ...LS.get('kl.kur', {}), at: su }); document.body.classList.add('kur'); ciz();
    if (su === 'bagla' && P() && !H) P().durum().then(d => { H = d; if (su === 'bagla') ciz(1); }, () => {}); return true;
  }
  const kapat = () => { LS.set('kl.kur', { ...LS.get('kl.kur', {}), bitti: 1 }); location.hash = nereden === 'ayarlar' ? 'ayarlar' : 'karakter'; };
  // Açılışta: hesap ve koşu yoksa kurulum kaldığı yerden açılır; "Şimdilik geç" dendiyse açılmaz
  // msg: uygulama klasöründeki yedekten geri yüklendiyse onun sözü
  function basta(msg) { const k = LS.get('kl.kur', {}), at = k.at || (st.runs.length ? 'saat' : ''); if (k.bitti) return; if (msg) soyle(at, msg); const h = '#kurulum' + (at && '/' + at); if (location.hash === h) rota(h.slice(1)); else location.replace(h); }
  // msg: hata ya da bilgi, kim: 'strava' ise doğrudan Strava'nın alanları
  function ac(msg, kim) { soyle(kim ? 'bagla' : 'saat', msg); if (kim === 'strava') { S.saat = S.saat || 'strava'; yol = 'strava'; if (!marka().yol.includes('strava')) { ONCE = S.saat; S.saat = 'strava'; } } else if (kim) yol = kim; const h = kim ? '#kurulum/bagla' : '#kurulum/saat'; if (location.hash === h) rota(h.slice(1)); else location.hash = h; }
  let ONCE = null; // Strava'yı ekleyen kişinin saati değişmesin
  const yaz = id => t => { const e = $(id) || $('kMsg') || $('kDos'); if (e) e.textContent = t; };
  // Eşitleme sürerken "gelen koşular" ekranı canlı kalır
  function tazele() { if (su === 'geldi') { const y = scrollY; ciz(1); scrollTo(0, y); } }

  /* ---- dosyadan ---- */
  // Koşular tek tek telefona yazılır: arşivin bütünü belleğe sığmayabilir. Dönen: {yeni, vardi, ...DOSYA.tara sayıları}
  async function dosyaEkle(F, msg) {
    const say = { yeni: 0, vardi: 0, at: 0 }, once = new Set(st.runs.map(r => r.id)); if (!DATA.DB.ok) throw Error('Telefonun kayıt alanı açılamadı, bu yüzden hiçbir şey değiştirilmedi.');
    const n = await DOSYA.tara(F, async k => { const x = await DATA.telEkle(st, PS, k, 'dosya'); if (x) say[x]++; else say.at++; }, (i, top, bulunan) => msg('Okunuyor: ' + i + '. dosya, toplam ' + top + (bulunan ? '. Şimdiye kadar ' + bulunan + ' koşu bulundu.' : '')));
    st.runs.sort((a, b) => b.t - a.t); await DATA.save(st); await DATA.put('polys', PS); const ek = st.runs.filter(r => !once.has(r.id)).map(r => r.id); if (ek.length) LS.set('kl.dosya', ek); return { ...n, ...say };
  }
  // Yanlış dosya seçildiyse: dosyadan en son eklenen koşular çıkarılır
  async function dosyaGeri() {
    const E = new Set(LS.get('kl.dosya', [])); for (const id of E) { await DATA.akisSil(id); for (const k of ['perf', 'lt', 'dec', 'wxh']) if (st[k]) delete st[k][id]; delete PS.p[id]; delete PS.z[id]; }
    st.runs = st.runs.filter(r => !E.has(r.id)); LS.set('kl.dosya', []); await DATA.save(st); await DATA.put('polys', PS); U.recompute();
  }
  const dosyaSoz = n => [n.yeni ? n.yeni + ' koşu eklendi.' : n.vardi ? 'Yeni koşu yok.' : n.sifreli ? 'ZIP dosyası şifreli. Önce Dosyalarım uygulamasında şifrenle aç, sonra yeniden sıkıştırıp seç.' : 'Bu dosyalarda okunabilen bir koşu bulunamadı. FIT, TCX, GPX ya da bunları içeren bir ZIP seç.', n.vardi && n.vardi + ' koşu telefonunda zaten vardı.', n.baska && n.baska + ' kayıt koşu olmadığı için alınmadı.', (n.bos + n.at) && (n.bos + n.at) + ' kayıtta saniyelik bilgi bulunamadı ya da kayıt çok kısaydı.', n.bozuk && n.bozuk + ' dosya okunamadı.'].filter(Boolean).join(' ');
  async function dosyaSec(F, msg, son) {
    F = [...(F || [])]; if (!F.length || U.mesgul.dosya) return; U.mesgul.dosya = 1; msg('Okunuyor…');
    try { const n = await dosyaEkle(F, msg), soz = dosyaSoz(n); if (n.yeni || n.vardi) { U.recompute(); U.basla(); } msg(soz); if (son) son(n, soz); } catch (e) { msg('Eklenemedi. ' + (/\.$/.test(e.message) ? e.message : 'Dosya okunamadı (' + (e.message || e) + ').')); } finally { U.mesgul.dosya = 0; }
  }

  /* ---- Health Connect ---- */
  const IZIN = 'Health Connect izni verilmedi. Yeniden denersen pencerede en azından egzersiz, mesafe ve nabza izin ver. Pencere açılmıyorsa telefonun Ayarlar › Güvenlik ve gizlilik › Health Connect bölümünden K.A.U’ya izin ver.';
  async function saglikBagla(msg) {
    const p = P(); if (!p) return false; msg('İzin penceresi açılıyor…');
    const d = H = await p.izin().catch(() => p.durum()); if (!d.var) { ciz(1); return false; } if (!d.izin?.includes('READ_EXERCISE')) { msg(IZIN); return false; }
    LS.set('kl.saglik', { on: 1 }); return true;
  }
  // Yeni koşuları ve günleri okur (sync içinden). Saat telefonla günler sonra eşitlenebilir, onun için son iki haftaya her seferinde bakılır. İzin geri alındıysa bağlantı kapanır. Yeniden eskiye gider; yarıda kalırsa (Android saatte belli sayıda okumaya izin verir) gelenler durur, kalanı sonraki okumada alınır
  async function saglikOku() {
    const p = P(), k = LS.get('kl.saglik', {}); if (!p || !k.on) return; const d = H = { ...(await p.durum()), oku: 1 }, rota = { ...k.rota }; // rota: haritası izin bekleyen koşular, kimlik → kayıt
    if (!d.izin?.includes('READ_EXERCISE')) { H.oku = 0; LS.set('kl.saglik', { ...k, on: 0, dustu: 1 }); return; }
    const bu = Date.now(), from = k.at ? k.at - 14 * DAY : bu - (d.izin.includes('READ_HEALTH_DATA_HISTORY') ? 730 : 30) * DAY; let at = k.at, n = 0, yine = null, iyi = 0;
    try {
      const g = SAAT.gunler(HC.d && HC.d.days, await p.gunler({ from })); if (g.n) { HC.d = { v: 3, at: 0, ...HC.d, days: g.days }; DATA.put('well', HC.d); }
      for (const s of ((await p.kosular({ from })).kosular || []).sort((a, b) => b.bas - a.bas)) { if (await DATA.telVar(st, s.bas, s.bit)) continue; let a; try { a = await p.ayrinti(s); iyi++; } catch (e) { if (e && e.code && e.code !== 'hata') throw e; yine = e; continue; } const x = SAAT.kosu(s, a); if (!x) continue; if (await DATA.telEkle(st, PS, x, 'hc')) n++; if (s.rota && !(a.rota || []).length) rota[s.id] = s; if (n % 20 === 0) tazele(); }
      if (yine && !iyi) throw yine; if (!yine || k.yine) at = bu; // okunamayan tek bir koşu ötekileri durdurmaz; aynı aralık bir kez daha denenir
    } finally { H.oku = 0; LS.set('kl.saglik', { on: 1, at, ...(yine && (!iyi || !k.yine) ? { yine: iyi ? 1 : 0 } : {}), rota: Object.fromEntries(Object.entries(rota).slice(-200)) }); if (n) { st.runs.sort((a, b) => b.t - a.t); await DATA.save(st); await DATA.put('polys', PS); } }
  }
  const rotaYer = () => { const n = Object.keys(LS.get('kl.saglik', {}).rota || {}).length; return n ? '<p class="sub">' + n + ' koşunun haritası için Health Connect ayrıca izin istiyor. Açılan pencerede “Her zaman izin ver”i seçersen hepsi birden gelir ve bir daha sorulmaz.</p><div class="btns">' + dug('Haritaları da al', 'rota', 'ghost') + '</div>' : ''; };
  async function rotaAl(msg) {
    const p = P(), k = LS.get('kl.saglik', {}), B = { ...k.rota }, id = Object.keys(B).at(-1); if (!p || !id) return; const r = await p.rota({ id }).catch(() => ({})); if (!(r.rota || []).length) return msg('Harita izni verilmedi.');
    let n = 0; for (const s of r.rotaHep ? Object.values(B) : [B[id]]) { const a = await p.ayrinti(s); if (s.id === id) a.rota = r.rota; const x = SAAT.kosu(s, a); if (x && (a.rota || []).length && await DATA.telEkle(st, PS, x, 'hc')) n++; delete B[s.id]; }
    LS.set('kl.saglik', { ...k, rota: B }); DATA.save(st); DATA.put('polys', PS); U.recompute(); U.sync(); msg(n + ' koşunun haritası geldi.'); tazele();
  }
  const saglikKes = () => LS.set('kl.saglik', {});

  /* ---- düğmeler ---- */
  const secici = (kabul, cok, f) => { const i = document.createElement('input'); i.type = 'file'; i.accept = kabul; i.multiple = cok; i.hidden = true; i.id = 'kFile'; $('kFile')?.remove(); document.body.appendChild(i); i.onchange = () => { const F = [...i.files]; i.remove(); f(F); }; i.click(); };
  const dosyaIste = (msg, son) => secici('*/*', true, F => dosyaSec(F, msg, son)); // FIT ve GPX'in Android'de tanımlı bir türü yok, süzgeç konursa dosyalar soluk görünür
  async function sonrasi() { NEDEN = null; git('geldi'); bekle(); }
  // Eşitleme bitince: koşu yoksa ya da Intervals.icu'da okunamayanlar varsa sebebini öğrenir
  async function bekle() { for (let i = 0; i < 600 && U.mesgul(); i++) { await new Promise(r => setTimeout(r, 500)); tazele(); } if (U.ICU.key) await tani(1); tazele(); }
  // Intervals.icu'daki koşuların hangi uygulamadan geldiği: okunamayanların sayısı (NEDEN) ve seçilmemişse saatin markası. Kurulumdan önceki kullanıcı için bir kez, açılışta
  async function tani(hemen) {
    const k = LS.get('kl.kur', {}); if (!U.ICU.key || !hemen && (S.saat || k.tani)) return;
    try { const b = (await DATA.intervalsSource(U.ICU).audit()).by, yok = x => b[x] ? b[x].n - b[x].ok : 0, [s, c] = Object.entries(b).sort((x, y) => y[1].ok - x[1].ok)[0] || [], m = c && c.ok && SAAT.kaynaktan(s);
      NEDEN = { strava: yok('STRAVA'), garmin: yok('GARMIN_CONNECT') }; if (!hemen) LS.set('kl.kur', { ...k, tani: 1 }); if (m && !S.saat) { S.saat = m; LS.set('kl.set', S); U.ayarYaz(); } } catch (e) {}
  }
  kutu.addEventListener('click', async e => {
    const a = e.target.closest('[data-ac]'); if (a) { e.preventDefault(); return window.Capacitor?.Plugins?.Browser?.open({ url: a.dataset.ac }); }
    const b = e.target.closest('[data-kur]'); if (!b) return; const [k, v] = b.dataset.kur.split(':');
    if (k === 'geri') { if (su === 'saat') return git(''); if (su === 'bagla') return git('saat'); return git(su === 'geldi' ? 'bagla' : 'geldi'); }
    if (k === 'saat') return git('saat'); if (k === 'sen') return git('sen'); if (k === 'kapat' || k === 'gec') return kapat();
    if (k === 'm') { S.saat = v; LS.set('kl.set', S); yol = null; ONCE = null; mesaj = {}; return git('bagla'); }
    if (k === 'y') { yol = v; mesaj = {}; return ciz(); }
    if (k === 'icu') { b.disabled = true; const ok = await U.icuBagla($('kKey').value.trim(), '', yaz('kMsg')); if (b.isConnected) b.disabled = false; if (ok) sonrasi(); return; }
    if (k === 'hc') { b.disabled = true; const ok = await saglikBagla(yaz('kMsg')); if (b.isConnected) b.disabled = false; if (ok) { U.basla(); sonrasi(); } return; }
    if (k === 'strava') { if (ONCE) { S.saat = ONCE; ONCE = null; } LS.set('kl.set', S); return U.stravaGit($('cId').value.trim(), $('cSec').value.trim()); }
    if (k === 'dosya') return dosyaIste(yaz('kDos'), (n, soz) => { if (st.runs.length) { soyle('geldi', soz); NEDEN = null; if (su === 'geldi') tazele(); else git('geldi'); bekle(); } });
    if (k === 'rota') return rotaAl(yaz('kMsg')); if (k === 'yedek') return $('bkFile').click(); if (k === 'bak') { U.basla(); return sonrasi(); }
    if (k === 'w' || k === 'c') { S[k === 'w' ? 'wkN' : 'female'] = v; LS.set('kl.set', S); for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b); return; }
    if (k === 'bitir') { if (S.female == null) return yaz('kMsg')('Cinsiyetini de seç. Nabız ve derece hesapları buna göre değişiyor.'); const by = $('kBy').value.trim(), kg = $('kKg').value.trim().replace(',', '.'); if (by && !(+by >= 1920 && +by <= 2020)) return yaz('kMsg')('Doğum yılını dört haneli yaz, örneğin 1990.'); if (kg && !(+kg >= 30 && +kg <= 200)) return yaz('kMsg')('Kilonu 30 ile 200 arasında yaz.');
      if (by) S.by = by; if (kg) S.kg = kg; if (!S.wkN) S.wkN = String(Math.min(5, Math.max(1, Math.round(ort() || 2)))); LS.set('kl.set', S); U.ayarYaz(); if (st.runs.length) U.recompute(); return kapat(); }
  });
  return { rota, basta, ac, tani, tazele, sonrasi, dosyaIste, dosyaSec, dosyaGeri, saglikOku, saglikBagla, saglikKes, rotaAl, rotaYer, get acik() { return su != null; }, get saglik() { return LS.get('kl.saglik', {}); }, get hcVar() { return !!P(); }, yedek(t) { soyle(st.runs.length ? 'geldi' : su, t); if (st.runs.length && su !== 'geldi') git('geldi'); else ciz(1); } };
};

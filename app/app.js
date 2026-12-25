{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DAY = 864e5, F = COACH.fmtPace;
// nabız bölgesi rampası: deniz (kolay) → kehribar (tempo) → kor (sert); iki temada da okunur
const ZCOL = ['z1', 'z2', 'z3', 'z4', 'z5a', 'z5b', 'z5c'].map(z => 'var(--' + z + ')'); // 10.1 bölge renkleri CSS tokenlarında: soğuktan sıcağa (Kerem: mor tonları okunmuyordu)
const ZLT = 5; // Z5b ve üstü koyu zemin: renk sözlüğündeki kutuda yazı açık (--on-deep)
const LS = {get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }};
const NATIVE = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
const fmtT = s => { if (s == null || !isFinite(s)) return '–'; s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); }; // isFinite(null) doğru döner: tahmin yokken "0:00" yazıyordu
const dshort = t => new Date(t).toLocaleDateString('tr-TR', {day: 'numeric', month: 'short'});
const dyear = t => dshort(t) + (new Date(t).getFullYear() !== new Date().getFullYear() ? ' ' + new Date(t).getFullYear() : ''); // geçmiş yıllarda yıl da yazılır
const num = (x, d = 0) => x == null || !isFinite(x) ? '–' : (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toLocaleString('tr-TR', {minimumFractionDigits: d, maximumFractionDigits: d}).replace('-', '−'); // "-0,0" yazmasın; eksi işareti tipografik
function advCheckP({ n, inHr, above, paceErr }) {
  if (n < 3) return '<p><b>Önerdiğim kolay aralık:</b> sınamak için önerdiğim kolay günlerde koşulmuş en az 3 koşu gerekiyor.</p>';
  const parts = [], below = n - inHr - above, q = c => c === n ? 'hepsinde' : c + ' koşuda';
  if (inHr) parts.push(q(inHr) + ' aralıkta kaldı');
  if (above) parts.push(q(above) + ' üst sınırı geçti');
  if (below) parts.push(q(below) + ' alt sınırın altında kaldı');
  const last = parts.pop();
  let text = 'kolay dediğim günlerdeki ' + n + ' koşuna baktım. Ortalama nabzın ' +
    (parts.length ? parts.join(', ') + ' ve ' : '') + last + '.';
  if (paceErr.n) {
    const delta = Math.round(paceErr.mae);
    text += ' Nabzının aralıkta kaldığı ' + paceErr.n + ' koşuda tempon, önerdiğim aralığın ortasından kilometrede ortalama ' +
      (delta ? delta + ' saniye saptı.' : 'bir saniyeden az saptı.');
  }
  return '<p><b>Önerdiğim kolay aralık:</b> ' + text + '</p>';
}
// Analiz > Nasıl doğrulandı: kolay tempo ileri sınaması (COACH.easyCheck)
const easyCheckP = E => '<p><b>Kolay tempo tahmini:</b> ' + (E.n >= 3 ? 'kolay nabızla koştuğun ' + E.n + ' koşunun her birinde, yalnız o güne kadarki ' + COACH.WIN.model + ' günün verisiyle o nabızdaki tempoyu tahmin edip gerçeğiyle karşılaştırdım. Tahmin gerçeğinden ortalama kilometrede ' + Math.round(E.mae) + ' saniye saptı' + (Math.abs(E.bias) < 5 ? ' ve belli bir yöne kaymıyor.' : E.bias > 0 ? '; genelde gerçeğinden ' + Math.round(E.bias) + ' saniye yavaş çıkıyor, yani aynı nabızla biraz daha hızlı koşabiliyorsun.' : '; genelde gerçeğinden ' + Math.round(-E.bias) + ' saniye hızlı çıkıyor, yani kolay tempoyu biraz daha yavaş tutman gerekebilir.') : 'sınamak için kolay nabızla koşulmuş en az 3 koşu gerekiyor' + (E.n ? '; şimdilik ' + E.n + ' tane var.' : '; şimdilik hiç yok.')) + '</p>';
const COMPASS = ['K','KKD','KD','DKD','D','DGD','GD','GGD','G','GGB','GB','BGB','B','BKB','KB','KKB'];
const EN = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const st = DATA.store(), S = LS.get('kl.set', {});
let LV = null, src = null, A = null, A30 = null, A90 = null, CL = null, BT = [], busy = false, shown = {}, PROF = null, PROF30 = null, NOTE = null;
const PS = DATA.polyStore(), polyCache = new Map();

/* ---------- tema: gece / gündüz / telefon gibi ---------- */
const isDark = () => document.body.classList.contains('t-dark') || (!document.body.classList.contains('t-light') && matchMedia('(prefers-color-scheme: dark)').matches);
function applyTheme(t) {
  document.body.classList.toggle('t-light', t === 'light'); document.body.classList.toggle('t-dark', t === 'dark'); document.body.classList.toggle('gunduz', !isDark());
  for (const b of $('theme').children) b.setAttribute('aria-pressed', b.dataset.t === t);
  try { window.Capacitor?.Plugins?.SystemBars?.setStyle({style: isDark() ? 'DARK' : 'LIGHT'})?.catch?.(() => {}); } catch (e) {} // saat ve pil yazısı sahnenin üstünde okunsun
  try { ovrP()?.tema?.({t})?.catch?.(() => {}); } catch (e) {} // sonraki açılış ekranı da bu zeminle gelsin (APK 1.13+)
}
if (LS.get('kl.look') !== 'gece') { LS.set('kl.look', 'gece'); LS.set('kl.theme', 'dark'); } // yeni görünüm ilk açılışta gece hâliyle gelir; Ayarlar'dan değişir
let theme = LS.get('kl.theme', 'dark'); applyTheme(theme);
const reTheme = () => { applyTheme(theme); for (const k in shown) shown[k] = false; sahne(); render(); };
$('theme').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; theme = b.dataset.t; LS.set('kl.theme', theme); reTheme(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (theme === 'auto') reTheme(); });

/* ---------- sahne: Yalova Kadıköy yürüyüş yolu ----------
   Karakter'de koşucular, Antrenör'de antrenör. Fotoğraf pakette gelir. Hareketli hâli pakete girmez, her güncellemede yeniden inmesin: bir kez indirilip telefonda saklanır; inene kadar fotoğraf durur. */
const MEDYA = NATIVE ? 'https://raw.githubusercontent.com/CaliFried77/kosu-lab/main/app/medya/' : 'medya/', VID = {};
async function sahneVid(ad) {
  const url = MEDYA + ad, box = window.caches && await caches.open('medya').catch(() => null);
  let r = box && await box.match(url);
  if (!r) { r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); if (box) { await box.put(url, r.clone()); for (const k of await box.keys()) if (!k.url.endsWith('/' + vAd(k.url.split('/').pop().replace(/-\d+\.mp4$/, '')))) box.delete(k); } }
  return URL.createObjectURL(new Blob([await r.arrayBuffer()], {type: 'video/mp4'}));
}
function setImg(el, src) { if (el.getAttribute('src') !== src) el.src = src; }
const WX = {key: LS.get('kl.lockey', null), place: LS.get('kl.locname', ''), q: LS.get('kl.locq', ''), slots: [], sel: null};
// Sahnenin havası: bulunduğun saatin tahmini. Tahmin henüz gelmediyse son bilinen (3 saatten eskiyse açık hava).
const havaKodu = s => s.code ?? (p => /gürültü|fırtına/i.test(p) ? 95 : /kar/i.test(p) ? 73 : /yağmur|sağanak|çisenti/i.test(p) ? 63 : /sis|pus/i.test(p) ? 45 : /az bulut|parçalı/i.test(p) ? 2 : /kapalı|bulut/i.test(p) ? 3 : 0)(s.phrase || '');
function havaSimdi() {
  const now = Date.now(), s = WX.slots.filter(x => !x.coarse && x.t <= now + 20 * 60e3).pop(), o = LS.get('kl.hava', null);
  if (s && now - s.t < 2 * 36e5) { const n = {t: s.t, code: havaKodu(s), kmh: s.kmh}; if (!o || o.t !== n.t || o.code !== n.code) LS.set('kl.hava', n); return n; }
  return o && now - o.t < 3 * 36e5 ? o : null;
}
const vAd = ad => ad + '-5.mp4', SAHNE = {kos: ['sahneK', 'sahneV', 'karakter'], an: ['sahneA', 'sahneAV', 'antrenor']}; // çizim değişirse sayı büyür, eskisi telefondan silinir
let HV = null; // {code, kmh}
function sahne() {
  HV = havaSimdi();
  const g = isDark() ? 'gece' : HAVA.kos(HV?.code).bulut === 1 ? 'kapali' : 'gunduz';
  for (const [s, [k, vid]] of Object.entries(SAHNE)) {
    const v = $(vid), ad = g + '-' + s; setImg($(k), 'medya/' + ad + '.webp');
    if (reduce || v.dataset.g === g) continue;
    v.dataset.g = g; v.classList.remove('var'); v.hidden = true;
    (VID[ad] ||= sahneVid(vAd(ad))).then(u => { if (v.dataset.g !== g) return; v.src = u; v.hidden = false; v.onplaying = () => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(() => v.classList.add('var')) : v.classList.add('var'); oyna(); }).catch(() => { delete VID[ad]; });
  }
  oyna();
}
// yalnız ekrandayken oynar. Ekrandan çıkınca başa sarıp gizlenir: dönüşte ilk kare çizilene dek altındaki aynı fotoğraf görünür, tarayıcının oynat işareti değil
const sahnede = s => !document.hidden && !$(SAHNE[s][2]).hidden && scrollY < $(SAHNE[s][0]).parentNode.clientHeight * 0.9;
function oyna() {
  havaCiz(); if (reduce) return;
  for (const s in SAHNE) { const v = $(SAHNE[s][1]); if (!v.src) continue; const on = sahnede(s); if (on && v.paused) v.play().catch(() => {}); else if (!on && !v.paused) { v.pause(); v.classList.remove('var'); v.currentTime = 0; } }
}
const HAVALAR = [['havaK', 'kos'], ['havaA', 'an']].map(([cv, s]) => HAVA.bag($(cv), () => { const v = $(SAHNE[s][1]); return {hava: HAVA.kos(HV?.code), ruzgar: HV?.kmh, gece: isDark(), kam: s, t: v.classList.contains('var') && !v.paused ? v.currentTime : null, acik: sahnede(s)}; }, reduce)), havaCiz = () => HAVALAR.forEach(h => h.yenile());
// kısa ekranda sahne yukarı kayar, takımyıldız o kadar küçülür: puan ve ad her telefonda ilk ekranda kalır
function sahneBoy() { const el = $('sahne'), W = el.clientWidth; if (!W) return; const k = W / 400, e = Math.max(0, Math.min(70 * k, 868 * k - innerHeight)); el.style.setProperty('--kay', -e + 'px'); el.style.setProperty('--gokk', 1 - e / (260 * k)); }
const kaydi = () => { document.body.classList.toggle('kaydi', scrollY > 12); oyna(); };
addEventListener('scroll', kaydi, {passive: true}); addEventListener('resize', sahneBoy); document.addEventListener('visibilitychange', sahne);
sahne(); sahneBoy();

/* ---------- ışık çizimi ---------- */
const f1 = x => +x.toFixed(1);
// yumuşak eğri, x sırasıyla (Fritsch–Carlson): noktalardan geçer, iki nokta arasında olmayan bir tepe ya da çukur uydurmaz
function egri(p) {
  const n = p.length - 1, e = p.slice(1).map((q, i) => (q[1] - p[i][1]) / ((q[0] - p[i][0]) || 1e-6)), m = p.map((_, i) => { if (!i || i === n) return e[i ? n - 1 : 0] || 0; const a = e[i - 1], b = e[i], w = p[i][0] - p[i - 1][0], v = p[i + 1][0] - p[i][0]; return a * b <= 0 ? 0 : Math.sign(a) * Math.min(Math.abs(a), Math.abs(b), Math.abs(a * v + b * w) / (w + v) / 2) * 2; });
  return p.map((q, i) => { if (!i) return 'M' + f1(q[0]) + ' ' + f1(q[1]); const a = p[i - 1], d = (q[0] - a[0]) / 3; return 'C' + [a[0] + d, a[1] + d * m[i - 1], q[0] - d, q[1] - d * m[i], q[0], q[1]].map(f1).join(' '); }).join('');
}
// ışık izi: iki kat bulanık hâle, üstünde parlak çekirdek; z = süzgeç boyu ('k' küçük çizimler)
const iz = (d, r, w = 1.8, z = '', o = 1) => [[w * 3.4, .5, 'pus'], [w * 1.8, .6, 'pus2'], [w, 1]].map(([k, a, b]) => '<path d="' + d + '" fill="none" stroke="' + r + '" stroke-width="' + f1(k) + '" stroke-opacity="' + f1(a * o) + '" stroke-linecap="round" stroke-linejoin="round"' + (b ? ' filter="url(#' + z + b + ')"' : '') + '/>').join('');
const nur = (x, y, r, id = 'nur', q = 1.7) => '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r) + '" fill="url(#' + id + ')"/><circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(q) + '" fill="var(--' + (id === 'nurD' ? 'cekd' : 'cek') + ')"/>'; // parlayan uç

/* ---------- gezinme ---------- */
const TABS = ['karakter', 'antrenor', 'kosular', 'ruzgar', 'analiz'];
// Her sekme (ve koşu listesi) kendi kaydırma yerini hatırlar; geçişte bölüm, sekmenin yönünden kayarak gelir
const SCR = {}; let curKey = null;
function route() {
  const h = location.hash.slice(1), run = /^kosu\/(\w+)$/.exec(h), id = run ? 'kosular' : TABS.includes(h) || h === 'ayarlar' ? h : 'karakter', key = run ? h : id;
  if (curKey) SCR[curKey] = scrollY;
  const prev = curKey ? TABS.indexOf(curKey.startsWith('kosu/') ? 'kosular' : curKey) : -1, nxt = TABS.indexOf(id);
  for (const s of document.querySelectorAll('main section')) { s.hidden = s.id !== id; s.classList.remove('in-l', 'in-r'); }
  if (curKey && key !== curKey && !reduce) { const sec = $(id); void sec.offsetWidth; sec.classList.add(run || nxt > prev ? 'in-r' : 'in-l'); }
  curKey = key; document.body.classList.toggle('sahnede', id === 'karakter' || id === 'antrenor');
  for (const a of document.querySelectorAll('nav.tabs a, #gear')) a.getAttribute('href') === '#' + id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  $('runList').hidden = !!run; $('runDet').hidden = !run;
  if (run) { RD = null; renderRun(run[1]); scrollTo(0, 0); return; }
  render(); kaydi(); const to = GOTO && $(GOTO); GOTO = null;
  if (to && !to.hidden) to.scrollIntoView({block: 'start'}); else scrollTo(0, SCR[key] || 0);
}
addEventListener('hashchange', route);
// 5.1 Analiz beş alt sayfa; seçilen hatırlanır. Gizli alt sayfadaki grafikler açılınca ResizeObserver'la çizilir.
function anShow(id) {
  if (!$(id)) id = 'anModel';
  for (const d of document.querySelectorAll('.anp')) d.hidden = d.id !== id;
  for (const b of document.querySelectorAll('#anSeg button')) b.setAttribute('aria-pressed', b.dataset.p === id);
  LS.set('kl.an', id);
}
$('anSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { anShow(b.dataset.p); scrollTo(0, 0); } });
anShow(LS.get('kl.an', 'anModel'));
let GOTO = null; // <a data-to="id">: sekme açılınca o karta kaydır
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[data-to]'); if (a) GOTO = a.dataset.to; }, true);

/* ---------- parmakla sağa/sola kaydırınca komşu sekmeye geçiş: bölüm parmağı izler, bırakınca ya geçer ya yerine döner ---------- */
(() => {
  // yalnız kendi yatay hareketi olan yerlerde devre dışı: harita, koşu grafiği, gerçekten yana kayan şeritler
  const NO = '.mapbox,svg.ch.tall,#flow,input,select,textarea,.sheet,nav.tabs,[data-noswipe]';
  const hScroll = el => { for (; el && el !== document.body; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true; return false; };
  let x0, y0, t0, dx, on, lock, sec, idx, raf = 0;
  const paint = () => { raf = 0; sec.style.transform = 'translate3d(' + dx * .6 + 'px,0,0)'; sec.style.opacity = 1 - Math.min(.5, Math.abs(dx) / innerWidth); };
  addEventListener('touchstart', e => {
    on = false; lock = null; dx = 0;
    if (e.touches.length !== 1 || e.target.closest(NO) || hScroll(e.target)) return;
    sec = document.querySelector('main section:not([hidden])'); if (!sec || sec.id === 'ayarlar') return;
    idx = location.hash.startsWith('#kosu/') ? -1 : TABS.indexOf(sec.id);
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = performance.now(); on = true;
  }, {passive: true});
  addEventListener('touchmove', e => {
    if (!on) return;
    const x = e.touches[0].clientX - x0, y = e.touches[0].clientY - y0;
    if (!lock) { if (Math.hypot(x, y) < 10) return; lock = Math.abs(x) > 1.4 * Math.abs(y) ? 'x' : 'y'; if (lock === 'y') { on = false; return; } sec.style.transition = 'none'; sec.style.willChange = 'transform,opacity'; }
    // komşu yoksa (ilk/son sekme, koşu detayında sola) lastik gibi az esner
    const can = x > 0 ? idx !== 0 : idx >= 0 && idx < TABS.length - 1;
    dx = can ? x : x * .15;
    if (!raf) raf = requestAnimationFrame(paint);
  }, {passive: true});
  addEventListener('touchend', () => {
    if (!on || lock !== 'x') { on = false; return; }
    on = false; cancelAnimationFrame(raf); raf = 0;
    const v = Math.abs(dx) / (performance.now() - t0), W = innerWidth;
    const go = (Math.abs(dx) > W * .28 || (Math.abs(dx) > 40 && v > .45)) && (dx > 0 ? idx !== 0 : idx >= 0 && idx < TABS.length - 1);
    const s = sec;
    if (!go) { s.style.transition = 'transform .22s cubic-bezier(.2,.8,.2,1),opacity .22s'; s.style.transform = ''; s.style.opacity = ''; setTimeout(() => { s.style.transition = s.style.willChange = ''; }, 240); return; }
    const to = idx < 0 ? 'kosular' : TABS[idx + (dx > 0 ? -1 : 1)];
    if (reduce) { s.style.transform = s.style.opacity = ''; location.hash = to; return; }
    s.style.transition = 'transform .14s ease-in,opacity .14s'; s.style.transform = 'translate3d(' + (dx > 0 ? W : -W) * .5 + 'px,0,0)'; s.style.opacity = '0';
    setTimeout(() => { s.style.transition = s.style.transform = s.style.opacity = s.style.willChange = ''; location.hash = to; }, 140);
  });
  addEventListener('touchcancel', () => { if (on && sec) { cancelAnimationFrame(raf); raf = 0; sec.style.transform = sec.style.opacity = sec.style.willChange = ''; } on = false; });
})();

/* ---------- açıklamalar: her değerin yanındaki (?) düğmesi alttan bir sayfa açar ---------- */
const GLOSS = {
  rec: ['Toparlanma', 'Huawei saatinin ölçtüğü değerler (Huawei Health → Intervals.icu, Huawei\'nin resmi bağlantısı). Saat dinlenik nabzı gün boyu, hareketsiz anlarda ölçer ve değer gün içinde değişir. Kartta bugünün şu ana kadarki değeri görünür. Gece yarısından sonra hâlâ uyanıksan biten günün son değeri kalır; saatin yeni gün için ölçtüğü değer uykudan sonra kullanılır. Saat yatış saatini göndermiyor: uygulama uyanık olduğunu gece boyunca kullanılmasından anlar, anlayamazsa gün 04:00\'te değişir. Öğlenki değer akşama kadar çok değişebildiği için, geçmiş günlerde aynı saatte okunan değerlerle gün sonu değerleri karşılaştırılır ve bugünün gün sonu tahmini hesaba girer. Bunun için bir haftalık okuma gerekir; o zamana kadar yüksek bir ara değer, o sabahki HRV de normal aralığın altındaysa zayıf gösterge sayılır. Dinlenik nabız normalinden (son 60 gün, son hafta hariç) tek günde 5 atım ya da günlük oynamanın 1,5 katı kadar yüksekse, ya da 7 günlük ortalaması normal bandın üstündeyse; uyku son gece ya da son 7 gece ortalamasında 6 saatin altındaysa; sabah girdiğin HRV kendi normalinin 1 standart sapma altındaysa (dinlenik nabız da yüksekse normal aralığın altında olması yeter) gösterge zayıf sayılır. İki gösterge birden zayıfsa günün kalite ya da uzun koşusu kolaya çevrilir. HRV\'nin son 7 gecelik ortalaması normal aralığının altındaysa tek başına da sert antrenman önerilmez (Javaloyes 2019). İki sert seans arasına her durumda en az 72 saat konur. Sebep cümlesi verinden gelir: son sert koşu ve senin böyle koşulardan sonraki olağan sapman, koşunun bitiş saati (Leota 2025), son gecelerin uykusu (bir deneyde 6 saatten az uyuyanlar aynı virüsle karşılaşınca 7 saatten çok uyuyanlardan belirgin daha sık soğuk algınlığı geçirdi; Prather 2015), koşu yükündeki ani artış (Schwellnus 2016) ve son üç gündeki uzun ağır koşular. Soğuk ve yağmurlu koşu en sonda gelir: üşümenin soğuk algınlığı belirtilerini artırdığını 180 kişilik tek bir deney gösterdi (Johnson 2005), soğuğun bağışıklığı zayıflattığı ise gösterilemedi. Bunlar olasılıktır, teşhis değildir. Dinlenik nabız TRIMP hesabında da kullanılır.', 'zayıf gösterge sayısı ≥ 2 → kolay gün'],
  w_rhr: ['Dinlenik nabız', 'Saatin gün boyu, hareketsiz anlarda ölçtüğü dinlenme nabzı. Gün içinde değişir; geçmiş günlerin noktaları o günün son değeridir. Gece yarısından sonra uyanıkken ölçülen değer yeni güne yazılmaz. Normal = son 60 günün ortalaması (son hafta hariç, Plews 2012\'nin HRV için önerdiği gibi). Günden güne 3–5 atım oynaması normaldir (Buchheit 2014), bu yüzden tek gün yerine 7 günlük ortalamaya bakılır. Bant: normal ± 0,75 standart sapma (en az 2 atım); 7 günlük ortalamanın standart hatasının yaklaşık iki katı.', 'eğilim uyarısı: 7 gün ort. − normal ≥ max(2; 0,75·SD)'],
  w_hrv: ['HRV', 'Kalp hızı değişkenliği: ardışık kalp atımları arasındaki sürenin ne kadar oynadığı (ms). Uykuda yüksek HRV, kalbi yavaşlatan sinir sisteminin (parasempatik) baskın olduğunu, yani vücudun dinlendiğini gösterir. Değer Huawei saatinin gece boyunca ölçtüğü ortalamadır; Huawei bunu Intervals.icu\'ya göndermediği için sabah elle girilir. Kişiden kişiye çok değişir: başkasıyla değil yalnız kendi normalinle karşılaştırılır. Hesaplar logaritmayla yapılır (HRV dağılımı çarpık; Plews 2012, AIS HRV rehberi 2023). Normal = önceki 8–60 günün ortalaması, en az 14 gece. Tek gece çok oynar (geç yemek, stres, kısa uyku); bu yüzden karar son 7 gecenin ortalamasıyla verilir, en az 3 gece yeter (Plews 2014). Bant = normal ± 0,5 standart sapma, yani anlamlı sayılan en küçük değişim (Plews 2012; Vesterinen 2016). Haftalık ortalama bandın altına inince sert antrenman yerine kolay koşu önerilir: böyle çalışan koşucular plana bağlı kalanlardan daha çok gelişti (Kiviniemi 2007; Javaloyes 2019; Nuuttila 2022). Tek gece normalin 1 standart sapma altındaysa uyarı verilir ama plan tek başına değişmez (Kiviniemi 2007). Dalgalanma (CV): son 7 gecenin değişim katsayısı; ortalama düşerken dalgalanmanın artması yorgunluğun erken işaretidir (Plews 2012; Flatt ve Esco 2016). HRV düşerken dinlenik nabız yükseliyorsa iki gösterge aynı şeyi söylüyor demektir (Buchheit 2014).', 'ln(HRV); normal = ort(ln, 8–60 gün önce); bant = normal ± 0,5·SD; 7 gece ort. < bant altı → kolay; CV = SD/ort (ln, 7 gece)'],
  w_hrvt: ['HRV haftalık ve aylık', 'Huawei Health\'in Hafta ve Ay sekmelerindeki "Ort. KHD" kartının karşılığı, ama ortalamasıyla birlikte. Ortalama, logaritmaların ortalamasından hesaplanır (geometrik ortalama): bir gecenin çok yüksek değeri ortalamayı şişirmesin. Aralık o dönemin en düşük ve en yüksek gecesi. Dalgalanma (CV), gecelerin birbirinden ne kadar farklı olduğu; kendi geçmişinle karşılaştır (Plews 2012). Normale göre: o haftanın ortalamasının şimdiki normaline göre farkı. Koşu sütunu o haftanın km\'si; yük arttığı haftalarda HRV\'nin nasıl tepki verdiğini yan yana görürsün.', 'ort = e^(ort(ln HRV)); CV = SD(ln)/ort(ln)'],
  w_hrvr: ['Koşudan sonra HRV', 'Kendi verinden: her koşudan sonraki sabahlarda HRV, o koşudan önceki 4 haftanın dinlenmiş gecelerinin ortalamasından yüzde kaç saptı? Koşu sabahı, koşudan önceki gecedir (karşılaştırma için). İki gün içinde yine koştuğun koşular sonuç karışmasın diye hesaba katılmaz. Koşular antrenman yüküne göre ikiye bölünür. Renkli hücre, %95 güven aralığı tamamen sıfırın altında, yani düşüşün tesadüf olmadığı sabahlardır. Sert antrenmandan sonra parasempatik toparlanma genelde 24–48 saat sürer (Stanley 2013).', 'fark = e^(ln HRV − yerel normal) − 1; %95 GA = t·SD/√n'],
  w_resp: ['Koşudan sonra nabız', 'Kendi verinden kişisel toparlanma süren. Her koşudan sonraki sabahlarda dinlenik nabzın, o koşudan önceki 4 haftanın medyanından ne kadar saptığı ortalandı. Koşular antrenman yüküne göre ikiye bölündü. Renkli hücreler, %95 güven aralığı sıfırın üstünde kalan, yani nabzın o sabah gerçekten yüksek olduğu günlerdir. Sert antrenmandan sonra kalbi yavaşlatan sinir sistemi 24–48 saatte toparlanır (Stanley 2013).', 'sapma = dinlenik nabız − önceki 28 günün medyanı'],
  w_sleep: ['Uyku', 'Huawei\'nin ölçtüğü uyku süresi (Intervals.icu üzerinden). Yetişkinler için önerilen en az 7 saat (Watson 2015, AASM/SRS uzlaşısı). Bir deneyde iki hafta boyunca gecede 6 saat uyuyanların dikkati, iki gece hiç uyumayanlar kadar bozuldu (Van Dongen 2003); 8 saatten az uyuyan genç sporcularda sakatlık 1,7 kat sık görüldü (Milewski 2014). Bilek saatleri uykuyu laboratuvar ölçümüne göre genelde fazla gösterir: 18 cihazın ortalaması 19 dakika, bir Huawei saatinde uyku kliniğine başvuranlarda yaklaşık yarım saat. Bu yüzden tek gecenin değerinden çok gidişata güvenilir.'],
  w_debt: ['Uyku borcu', 'Eksik uykunun bedeli bir gecede oluşmaz, birikir; tek bir uzun gecede de kapanmaz. Hesap, uykusuzluğun dikkati nasıl bozduğunu öngören Birleşik Performans Modeli\'nden gelir (Rajdev 2013; Ramakrishnan 2016); model 14 farklı uyku düzeninde sınandı. Günde 8 saatin altında kalan her saat borca eklenir, fazlası borçtan düşer ve eski geceler yedi günlük bir hızla unutulur. Hep 7 saat uyuyanın borcu 7,5 saatte durur (düşük sınırı; önerilen en az süre, Watson 2015), hep 6 saat uyuyanınki 15 saatte (yüksek sınırı; Van Dongen 2003). Kişinin ihtiyacı değişir: genç erkeklerde en uygun süre 7,3 ile 9,3 saat arasında bulundu ve bir saatlik eksiğin kapanması dört gün sürdü (Kitamura 2016). Model dikkat için kuruldu, koşu performansını doğrudan ölçmez.', 'borç = dünkü borç × e^(−1/7) + (8 − uyku)'],
  w_reg: ['Uyku düzeni', 'Gece uykunun süresi geceden geceye ne kadar oynuyor? Son 60 gecenin standart sapmasıdır. Yaşlı yetişkinleri beş yıl izleyen bir çalışmada süresi ±120 dakikadan çok oynayanların kalp hastalığı riski, ±60 dakikanın altındakilerin iki katından fazlaydı; ortalama süre hesaba katılınca da sonuç değişmedi (Huang 2020). Bu bir birliktelik, sebep olduğu kanıtlanmadı. Bir iki haftalık veri oynamayı güvenilir vermez, en az 41 gece gerekir (WHOOP 2026). Hafta içi eksik uyuyanların hafta sonu bir iki saat fazla uyumasının yararlı olabileceği konusunda uzmanlar hemfikir (Sletten 2023). Kol saatin yatış ve kalkış saatini göndermediği için düzen yalnız süreden ölçülür.', 'oynama = SD(gece uykusu), son 60 gece'],
  w_late: ['Koşunun saati ve uykun', 'Yaklaşık 15 bin kişinin dört milyon gecesinde, akşam egzersizi ne kadar geç ve ne kadar ağırsa uyku o kadar geç başladı ve kısaldı; gece nabzı yükseldi, HRV düştü. Yatmaya dört saatten fazla kala bitenlerde etki görülmedi (Leota 2025). Hafif akşam egzersizi ise uykuyu genelde bozmaz (Stutz 2019). Bu kart aynı soruyu senin gecelerinle yanıtlar: koşun hangi saatte bitince ne kadar uyuyorsun?', 'fark = uyku − yakın koşusuz gecelerin ortalaması; fark = b₁ × bitiş saati + b₂ × yük'],
  w_dose: ['Uyku ve dinlenik nabız', 'Az uyuduğun gecenin ertesinde dinlenik nabzın yükseliyor mu? Laboratuvarda beş gece 5 saatle sınırlanan erkeklerin gündüz nabzı, iki uzun geceden sonra bile başlangıcın 5,5 atım üstündeydi (Reichenberger 2023). Bu kart, senin günlerinde bir saat uykunun kaç atıma denk geldiğini ölçer. Kısa uyku yanında geç yemek ve stres de nabzı yükseltir; bu yüzden sonuç birlikteliktir, tek sebep değildir.', 'eğim: (nabız − yakın normali) ~ (uyku − yakın ortalaması)'],
  w_perf: ['Uyku ve nabız koşuna yansıyor mu?', 'Bir koşunun ortalama nabzı, kişisel nabız–hız modelinin o hız ve sıcaklık için beklediğinden ne kadar saptı? Bu sapma, önceki gecenin uykusu, o sabahki dinlenik nabız farkı ve o sabahki HRV\'nin normalinden yüzde farkıyla karşılaştırılır. Formun aylar içindeki değişimi, ±45 gün içindeki koşuların ortalama sapması çıkarılarak ayıklanır. Uykusuzluktan sonra aynı tempo daha ağır gelir (Fullagar 2015); bu kart bunun sende ne kadar olduğunu ölçer. %95 aralığı sıfırı içeriyorsa "etkisi görülmüyor" yazılır. Beklenenin tersi yönde çıkan ilişki (ör. çok uyuyunca nabzın yükselmesi) fizyolojik sayılmaz; başka bir etkenin izidir ve antrenör kullanmaz.', 'r: Pearson, %95 aralık: Fisher z'],
  fiber: ['Lif eğilimi', 'Kas lifi tipini ölçemeyiz (bunun için biyopsi gerekir). Bu bir eğilim: antrenman kaslara neyi öğretiyor? Çoğunlukla kolay ve uzun koşu kasları oksidatif, yorulmaz yöne (tip I); tempo ve üstü güç ve hız yönüne (tip II) iter. Varsa yarış benzeri eforlarda mesafe uzadıkça hız kaybın da eklenir: hızını uzun mesafede çok kaybeden koşucu güç tipine yakındır.', 'eğilim = 0,8 × (orta/2 + sert − 0,1) / 0,5 + 0,2 × (mesafe ×2 olunca VDOT kaybı / 3), 0 = tip I yönü, 1 = tip II yönü'],
  iv: ['İnterval', 'Tekrarlar koşunun saniye saniye hızından bulunur: hızlı bölümler yavaşlardan en az %15 hızlıysa ve en az üç kez geliyorsa koşu interval sayılır (uzun ve birbirine eşit iki tekrar da yeter). Her tekrarda nabzın kolay sınırını geçmesi gerekir; bu yüzden yavaş koşuya giren yürüyüş molaları ve yokuşlar tekrar sayılmaz. Aranın yürüyüş mü koşu mu olduğu adım sayısından anlaşılır: dakikada 140 adımın altı yürüyüştür (Chase 2023). Aradaki nabız, kişisel modelinin aynı tempo için beklediği nabızla karşılaştırılır. Nabız tempoyu geriden izler; aralarda tempo düşükken nabız hâlâ yüksektir. Bu yüzden interval koşusunun ortalaması nabız modeline, kolay koşu tempona, nabız kaymasına ve eşik nabzı hesabına girmez.', 'beklenen nabız = a + b × aradaki hız   (kişisel nabız–hız modeli)'],
  drift: ['Nabız kayması', 'Sabit tempolu, en az 40 dakikalık koşularda ikinci yarıda nabzın hıza göre ne kadar yükseldiği (Friel\'in aerobik ayrışması). Ortalama seçiliyken son 180 günün ortancası, Son koşu seçiliyken o koşununki. %5\'in altı, o süreyi aerobik olarak rahat taşıdığını gösterir. Saniye saniye nabız ve hız verisinden hesaplanır.', 'kayma = (hız₁/nabız₁ − hız₂/nabız₂) ÷ (hız₁/nabız₁), son 180 gün, medyan'],
  cad: ['Kadans', 'Dakikadaki adım sayısı: Ortalama seçiliyken son 20 koşunun ortancası, Son koşu seçiliyken o koşununki. Figürün koşu animasyonu bu hızda döner. Adım uzunluğu = hız ÷ kadans.', 'Strava koşu kadansı tek bacak sayar; uygulama ikiyle çarpar'],
  gap: ['Ara', 'Son koşundan bu yana geçen gün; Son koşu seçiliyken o koşudan önceki ara. 4 günden sonra figürün baskısı soluklaşmaya başlar: kan plazması ilk günlerde, VO2max iki haftadan sonra düşer.', 'soluklaşma = (gün − 3) / 25, en çok %70'],
  note: ['Antrenörün notu', 'Yapay zekâ kullanılmaz. Uygulama verinden 20 kadar konu çıkarır (son koşu, ara, yoğunluk, sıklık, yük, gelişim, nabız kayması, karakter değişimi, rekor, hedef, tavsiyeye uyum, uyku, dinlenik nabız, toparlanma süresi). Her konunun önemi ve ne kadar emin olunduğu puanlanır; en önemli iki konu seçilip bir antrenörün konuşma sırasıyla (gözlem, neden, ne yapmalı) cümleye dökülür. Son günlerde söylenen konular geri plana düşer; verilen tavsiyeye uyup uymadığın ertesi gün konuşulur. Notun bugün anlattığı konular aşağıdaki gözlemlerde tekrar edilmez.', 'emin olunmayan konularda "bence", "galiba" gibi ifadeler kullanılır'],
  abil: ['Yetenekler', 'Yetenek verilmez, verinden ortaya çıkar. Her yeteneğin kendi uygun koşu filtresi, ölçüsü ve eşiği var; en az 10 uygun koşu birikmeden değerlendirilmez. Kartta en yüksek seviyeli 3 açık yetenek görünür, tamamı Yetenek kitabında: uyanmış, uykuda, kilitli, veri birikiyor, ölçülemiyor. Her eşiğin dayanağı kitaptaki Kurallar bölümünde etiketli: [Bilim] makaleden, [Kural] antrenörlükte yaygın kural, [Kişisel] kendi geçmişinle karşılaştırma, [Oyun] oyun tasarımı.', 'açık = son 10 uygun koşunun ≥ 7\'sinde eşik ya da art arda N koşu'],
  cls: ['Koşu derecesi', 'Son 12 ayın en iyi 5K, 10K ve yarı maraton sürelerin, yaşın ve cinsiyetin için o mesafedeki dünya standardıyla karşılaştırılır (WMA yaş derecesi, Alan Jones 2025 yol tabloları). %60, %70, %80 ve %90 WMA\'nın resmi basamakları (yerel, bölgesel, ulusal, dünya klasmanı); C, D, E ve F aynı 10 puanlık adımın aşağı uzatılmasıdır. Büyük yarışları bitiren ortalama erkek %40–50 arasında, yani D\'de. Sürat 1 mil ya da 5K, Dayanıklılık yarı maraton (yoksa 15K–20K, yoksa 10K) yaş derecesinden. Aerobik motor VDOT\'unu FRIEND laboratuvar yüzdelikleriyle karşılaştırır (Kaminsky 2015): ölçüm değil tahmin olduğu için yaklaşık.', 'yaş derecesi = standart(yaş, cinsiyet, mesafe) ÷ süre × 100'],
  ovr: ['Genel puan', 'Altı statın ortalaması. Her stat kendi bilimsel ölçüsünden 0–99 ölçeğine çevrilir; ham değer statın altında yazar.', 'genel = ortalama(aerobik, eşik, dayanıklılık, sürat, verimlilik, kondisyon)'],
  lvl: ['Seviye', ''], // penceresi lvlSheet'te
  aero: ['Aerobik motor', 'VO2max\'ın koşu karşılığı (Daniels VDOT). Son 120 günde 1 milden uzun en iyi eforundan hesaplanır.', 'puan: VDOT 20 → 0, VDOT 70 → 99'],
  thr: ['Eşik', 'Laktat eşiği hızının VO2max hızına oranı. Yüksekse yorulmadan uzun süre hızlı koşabiliyorsun demektir.', 'oran = MLSS hızı / vVO2max\npuan: %70 → 0, %95 → 99'],
  end: ['Dayanıklılık', 'İki parçanın ortalaması: son 8 haftanın en uzun koşusu ve mesafe uzadıkça VDOT\'unun ne kadar düştüğü (yarış benzeri eforlardan).', 'uzun koşu: 5 km → 0, 25 km → 99\neğim: VDOT ~ ln(mesafe), −4 → 0, 0 → 99'],
  spd: ['Sürat', 'Son 120 günün en hızlı 5K\'sı. 3K ya da 2 mil eforun daha iyi bir 5K eşdeğeri veriyorsa o kullanılır.', 'puan: 5K 40:00 → 0, 16:00 → 99'],
  eco: ['Verimlilik', 'Eşik nabzının %85\'inde (kolay nabız) ne kadar hızlı koşabildiğin. Kişisel nabız–hız modelinden okunur.', 'hız = (0,85 × LTHR − a) / b   (nabız = a + b × hız)\npuan: 1,8 m/s → 0, 4,2 m/s → 99'],
  fit: ['Kondisyon (CTL)', 'Son ~6 haftanın günlük antrenman yükünün üstel ortalaması. Düzenli koştukça yükselir.', 'CTL = 42 günlük üstel ortalama(günlük yük)\nyük = TRIMP ÷ (eşik nabzında 1 saatin TRIMP\'i) × 100\npuan: 0 → 0, 55 → 99'],
  vdot: ['VO2max (VDOT)', 'Jack Daniels\'ın formülüyle, bir eforun mesafe ve süresinden hesaplanan VO2max karşılığı (ml/kg/dk).', 'VO2 = −4,60 + 0,182258·v + 0,000104·v²   (v: m/dk)\n%VO2max = 0,8 + 0,1894·e^(−0,0128·t) + 0,2990·e^(−0,1933·t)   (t: dk)\nVDOT = VO2 / %VO2max'],
  tpace: ['Eşik temposu', 'Laktatın birikmeden dengede kaldığı en yüksek hız (MLSS). Kritik hızın %95\'i alınır. Kritik hız, 2–30 dk arası en iyi eforlarına çizilen doğrudan gelir.', 'mesafe = CS × süre + D′   →   MLSS = 0,95 × CS'],
  lthr: ['Eşik nabzı (LTHR)', 'Laktat eşiğindeki nabzın. En çok iki yöntemin ortalaması: kişisel modelinde eşik hızındaki nabız ve Friel penceresi (30 dk+ sert koşunun 10.–30. dakikası). Friel verisi yoksa en sert 25–70 dk koşunun ortalaması kullanılır.', 'LTHR = ortalama(model nabzı @ MLSS, Friel penceresi)'],
  hrmax: ['Maks. nabız', 'Son 365 günde göğüs bandının kaydettiği en yüksek nabız. Ayarlar\'dan (sağ üstteki dişli) elle değiştirebilirsin.', ''],
  form: ['Form', 'Kondisyon (CTL) uzun vadeli yükün, yorgunluk (ATL) son haftanın ortalamasıdır. Aradaki fark form: eksideyse yorgunsun, artıdaysa dinçsin.', 'TSB = CTL (42 gün) − ATL (7 gün)'],
  trimp: ['TRIMP', 'Banister\'ın antrenman yükü: süre, nabzın dinlenik ile maks. arasındaki yeri ve bu yere göre üstel bir ağırlık. Koşunun nabız kaydı varsa 30 saniyelik parçalar tek tek hesaplanıp toplanır; ortalama nabız, tekrarlı koşuların yükünü olduğundan düşük gösterir.', 'TRIMP = Σ dk × ΔHR × 0,64 × e^(1,92 × ΔHR)   (kadınlarda 0,86 ve 1,67)\nΔHR = (nabız − dinlenik) / (maks − dinlenik)'],
  split: ['Yoğunluk dağılımı', 'Koşu süresinin kolay, orta ve sert koşulara dağılımı. Üstteki çubukta her koşu ortalama nabzına göre tek bir sınıfa girer. Dakika dakika çubuğunda koşunun her 30 saniyesi kendi nabzına göre sayılır; ısınma ve tekrar araları kolay süreye yazıldığı için kolay payı genelde daha yüksek çıkar (Seiler ve Kjerland 2006). Seiler\'in araştırmasına göre dayanıklılık sporcuları antrenman süresinin ~%80\'ini kolay geçirir.', 'ortalama nabız: kolay (Z1 ve Z2) < %90 LTHR ≤ orta < %95 LTHR ≤ sert'],
  ef: ['Aerobik verimlilik', 'Aynı nabızla ne kadar hızlı koştuğun. Zamanla yükseliyorsa aerobik sistemin gelişiyor.', 'EF = hız (m/dk) / ortalama nabız'],
  hrtr: ['Model beklentisi', 'Koşu raporundaki "kişisel modelin beklediği nabız", o güne kadarki koşularınla kurulan modelden gelir. Bu kart aynı modeli geçmişteki her ayın sonunda, yalnız o tarihe kadarki koşularla (son 180 gün, azsa 365) yeniden kurar ve hepsine aynı tempoyu sorar. Tempolar bugünkü modelin Z2, Z3 ve Z4 orta nabzına karşılık gelir; bu yüzden "Bugün" kutusu her zaman bölge ortasıdır. Eski bir ayda aynı tempoda daha yüksek nabız bekleniyorsa aerobik uyumun o günden bu yana gelişmiştir. Sıcaklık koşularının ortanca sıcaklığında sabit tutulur, yoksa yaz ayları form kaybı gibi görünürdü; sıcaklık kaydı az olan aylarda yalnız hız kullanılır. Yeterli koşu olmayan aylar boş kalır. Kart en çok koştuğun bölgeyle açılır; antrenör notu ve gözlemler de o bölgenin son üç aylık (belirgin değilse 12 aylık) değişimini konuşur. Sentetik testte bilinen form değişimini ±2 atım içinde buldu; sıcaklıksız model aynı testte mevsimi 6 atımlık form değişimi sanıyordu.', 'nabız = a + b·hız + c·sıcaklık   (her ay sonunda yeniden kurulur)\nbölge temposu = (bölge orta nabzı − a − c·T) / b   (bugünkü modelden)\nT = koşularının ortanca sıcaklığı'],
  zhr: ['Nabız bölgeleri', 'Joe Friel\'in eşik nabzına (LTHR) dayalı 7 bölgesi.', 'Z1 < %85 · Z2 %85–89 · Z3 %90–94 · Z4 %95–99\nZ5a %100–102 · Z5b %103–106 · Z5c ≥ %107'],
  zpace: ['Tempo bölgeleri', 'Daniels\'ın VDOT\'a göre antrenman tempoları; her bölge VO2max\'ın belli bir yüzdesine denk gelir.', 'Kolay %59–74 · Maraton %75–84 · Eşik %83–88\nİnterval %95–100 · Tekrar %105–110'],
  pred: ['Yarış tahmini', 'Daniels eşdeğeri, senin kişisel dayanıklılık eğiminle düzeltilir: mesafe uzadıkça VDOT\'un ne kadar düşüyorsa tahmin o kadar yavaşlar. Olası aralık, geçmiş yarış benzeri eforlarının yalnız önceki verilerle yapılan tahminlerinin ne kadar şaştığından gelir; yaklaşık üç yarıştan ikisi bu aralığa düşer. En az üç sınama gerekir ve en uzun sınanan mesafenin bir buçuk katından uzağı için gösterilmez, çünkü kısa eforlardan yapılan maraton tahmini genelde fazla iyimserdir (Vickers ve Vertosick 2016).', 'VDOT(d) = VDOT₀ + eğim × ln(d / d₀)'],
  m_reg: ['Nabız modeli doğruluğu', 'Her koşunun nabzı, o koşu modelden çıkarılarak tahmin edilir (birini dışarıda bırak). Ortalama mutlak hata ne kadar küçükse model o kadar güvenilir.', 'nabız = a + b × hız\nhata = ortalama |tahmin − gerçek|'],
  m_lthr: ['Eşik nabzı yöntemleri', 'Üç yöntem var: kişisel model, Friel penceresi ve en sert koşu. Eşik nabzın en çok ikisinin ortalaması (en sert koşu yalnız Friel verisi yokken girer). Küçük sayı, hesaba giren yöntemler arasındaki fark: 4 atımdan azsa sonuçlar tutarlı. Ayrıntı kartın altındaki tabloda.', ''],
  m_pred: ['Yarış tahmini doğruluğu', 'Geçmişteki her yarış benzeri efor, yalnızca ondan önceki verilerle tahmin edilip gerçeğiyle karşılaştırılır.', 'sapma = ortalama |tahmin − gerçek| / gerçek'],
  m_wind: ['Rüzgâr modeli', 'Rüzgâr etkisi (~birkaç saniye) koşudan koşuya değişen süre gürültüsünden küçük olduğu için kendi verinle sınanamıyor; fizik modeline dayanır.', ''],
  detr: ['Ara verme etkisi', 'Koşmadığın günlerde antrenman uyumları geri gider. Önce kan plazması azalır (günler), sonra kalbin atım hacmi ve VO2max (haftalar), kaslardaki aerobik enzimlerin yarısı ~12 günde kaybolur. Senin değerin: aradan sonraki koşunun nabzı, aynı hızda beklenen nabızdan ve aradan önceki son 5 koşunun sapmasından ne kadar farklı; bu fark ara uzunluğuna bağlanır.', 'Δnabız = (nabız − model(hız, sıcaklık)) − ortalama(önceki ≤5 koşu, ≤60 gün)\nΔnabız = a + b·ln(ara)   → ikiye katlanınca b·ln2\nbeklenen nabza eklenen = k·b·(ln ara − ln tipik ara),  k = b² / (b² + se²)\nplazma(d) ≈ −%12·(1 − e^(−d/14))   VO2max(d) ≈ −%16·(1 − e^(−d/30))'],
  effv: ['Koşu başına performans', 'Runalyze\'ın efektif VO2max fikrinin kişisel modelli hâli. Her koşunun hızı, senin nabız–hız eğiminle eşik nabzına taşınır; o hız Daniels\'ta VO2max\'ın %88\'i sayılır. Yarış benzeri eforlarınla kalibre edilir. VDOT en iyi eforlarını, bu ise her koşudaki güncel formunu gösterir.', 'v_eşik = v + (LTHR − nabız) / b    (nabız = a + b·v)\nVO2max = VO2(v_eşik) / 0,88 × k\nk = medyan(yarış VDOT / ham değer)'],
  mono: ['Monotonluk ve zorlanma', 'Foster (1998): haftanın günlük yükleri birbirine çok benziyorsa (hep orta sert, dinlenme yok) monotonluk yükselir. 2\'nin üstü, yüksek haftalık yükle birlikte hastalık ve aşırı yüklenme riskiyle ilişkili bulunmuş.', 'monotonluk = ortalama(günlük TRIMP) / std(günlük TRIMP)   (7 gün, boş günler 0)\nzorlanma = haftalık TRIMP × monotonluk'],
  ready: ['Yarış hazırlığı', 'Runalyze\'ın maraton formu gibi bir antrenör kuralı: haftalık km (2/3) ve uzun koşu (1/3), yaygın planların zirve hedefleriyle kıyaslanır. Bilimsel bir eşik değil; uzun mesafe tahminlerinin fazla iyimser olduğunu gösterir.', 'hazırlık = 2/3·min(1, haftalık km / hedef) + 1/3·min(1, uzun koşu / hedef)\nhedef: 5K 25/8 · 10K 35/12 · YM 45/18 · M 65/30 km'],
  shoes: ['Ayakkabılar', 'Strava\'da kayıtlı ayakkabılarının toplam km\'si (Strava › Ayarlar › Ekipman). Çubuk 800 km\'ye göre. Yaygın öneri 600–800 km\'de değiştirmek; kesin bir bilimsel sınır yok, tabanın aşınması ve his de önemli.', ''],
  wind: ['Rüzgâr hesabı', 'Her rota parçasında rüzgârın koşu yönündeki bileşeni bulunur. Hava direncine harcanan güç hesaplanır ve aynı güçle koşabileceğin hız çıkarılır. Km tablosunda "Karşı": o km\'de yüzüne gelen ortalama rüzgâr (eksi = arkadan); "dk/km": aynı eforla tutacağın tempo.', 'F = ½ × ρ × CdA × (v + rüzgâr)²\nCdA = 0,24 m², ρ = hava yoğunluğu (sıcaklıktan)']
};
// Ortak dil: teknik ayrıntı (?) ile alttan açılan pencerede, önemli ama ikincil bilgi ▾ açılır bölümde
const more = (label, html, cls = '') => '<details class="more' + (cls ? ' ' + cls : '') + '"><summary>' + label + '</summary><div class="mc">' + html + '</div></details>';
// Bölümün büyük sayısı ve yanındaki kısa açıklama: her kart buradan okunmaya başlar
const oz = (v, u, t) => '<div class="ozet"><div class="n">' + v + (u ? '<small>' + u + '</small>' : '') + '</div><p>' + t + '</p></div>';
// Antrenörün balonu: ne anlama geliyor, planı nasıl etkiliyor. Antrenör yalnız balonda konuşur
const cn = (say, eff) => '<b data-ik="soz">Antrenör</b>' + (say ? '<p>' + esc(say) + '</p>' : '') + (eff ? '<p class="eff">' + esc(eff) + '</p>' : '');
// Açılır bölümler yükseklik + saydamlıkla açılıp kapanır (şak diye değil). Tüm <details> için tek yerde.
document.addEventListener('click', e => {
  const sm = e.target.closest('details > summary'); if (!sm) return; const d = sm.parentNode, body = d.querySelector(':scope > .mc'); if (!body || reduce) return;
  e.preventDefault(); if (d._an) return;
  const h = () => body.scrollHeight + 'px', done = () => { d._an = null; body.style.height = ''; };
  if (!d.open) { d.open = true; d._an = body.animate([{height: '0px', opacity: 0, transform: 'translateY(-6px)'}, {height: h(), opacity: 1, transform: 'none'}], {duration: 340, easing: 'cubic-bezier(.2,.8,.2,1)'}); d._an.onfinish = done; }
  else { d.classList.add('closing'); d._an = body.animate([{height: h(), opacity: 1}, {height: '0px', opacity: 0}], {duration: 240, easing: 'cubic-bezier(.4,0,.6,1)'}); d._an.onfinish = () => { d.open = false; d.classList.remove('closing'); done(); }; }
});
// 13 boş durum tek kalıp: kesikli çerçeve, ne eksik, sayılabiliyorsa "n/gereken"
const empty = (t, n, need) => '<p class="empty">' + esc(t) + (need ? ' <b>' + Math.min(n, need) + '/' + need + '</b>' : '') + '</p>';
const nHr = () => st.runs.filter(r => st.perf[r.id] && st.perf[r.id].hr).length;
const inf = k => '<button type="button" class="info" data-info="' + k + '" aria-label="' + esc(GLOSS[k][0]) + ' nedir?">?</button>';
// Büyük harfe çevrilen başlıklarda yabancı adlar Türkçe İ almasın (DANİELS değil DANIELS)
const LAT = s => s.replace(/\b(Daniels|Friel|Huawei|Intervals\.icu|Runalyze)\b/g, '<span lang="en">$1</span>');
// 13 her "?" aynı alt sayfa: Ne ölçer · Sende şu an (hesaplanabiliyorsa) · Hesap (formül varsa) · Kaynak (metinde adı geçen yöntem ve çalışmalar)
const SRCN = ['Daniels', 'Banister', 'Friel', 'Foster', 'Coggan', 'Seiler', 'Riegel', 'Runalyze', 'WMA', 'Coyle', 'Mujika', 'Houmard', 'Støa', 'Kaminsky', 'Swain', 'Stryd', 'Minetti'];
const SRCY = /((?:[A-ZÇĞİÖŞÜ][a-zçğıöşü]+(?:\s?&\s?|\s))?[A-ZÇĞİÖŞÜ][a-zçğıöşü]+(?: vd\.)?) \(?((?:19|20)\d\d(?:\/(?:19|20)?\d\d)?)/g;
function glSrc(t) { const y = [...t.matchAll(SRCY)].map(m => m[1] + ' ' + m[2]), n = SRCN.filter(x => t.includes(x) && !y.some(z => z.includes(x))); return [...new Set([...y, ...n])]; }
function glVal(k) {
  if (!A) return null;
  const s = A.stats.find(x => x.key === k); if (s) return (s.score != null ? s.score + ' puan' : 'henüz yok') + (s.raw ? ' · ' + s.raw : '');
  return {vdot: () => A.V.v ? num(A.V.v, 1) : null, tpace: () => A.mlss ? F(1000 / A.mlss) + '/km' : null, lthr: () => Math.round(A.lthr) + ' atım/dk', hrmax: () => Math.round(A.hrmax) + ' atım/dk',
    form: () => 'Form ' + num(A.L.tsb), cls: () => CL && CL.g ? CL.g + ' · yaş derecesi %' + num(CL.p, 1) : null}[k]?.() ?? null;
}
// Renk sözlüğü (Kerem 18 Ara: her rengin tek anlamı olsun, kullanıcı anlamına ulaşabilsin). Yeni renk eklemeden önce buraya bak: anlamı olmayan renk yok.
const RENK = [
  ['brand', 'Lamba sarısı', 'Sen: statların, puanların, VDOT\'un ve gelişimin. Bir de buraya bak dediğim yer: bugün, bu hafta, seçili olan, bağlantı, antrenörün sözü.'],
  ['data', 'Deniz mavisi', 'Ölçümler: tempo, mesafe, yük, koşu başına performans, uyku ve HRV.'],
  ['hr', 'Turuncu', 'Nabız: koşudaki ve dinlenirkenki. Nabız bölgeleri ve koşu türleri soğuktan sıcağa gider: mavi kolay, sarı orta, turuncu ve koyu kırmızı sert.', ['z1', 'z2', 'z3', 'z4', 'z5a', 'z5b', 'z5c']],
  ['good', 'Yeşil', 'İyi: hedefte, yükselen değer, sana yardım eden (arka rüzgâr).'],
  ['caution', 'Limon sarısı', 'Sınırda: izlemek gerekiyor, biraz fazla ya da biraz az.'],
  ['bad', 'Kırmızı', 'Dikkat: düşen değer, risk, seni yavaşlatan (karşı rüzgâr).'],
  ['ink-2', 'Gri', 'İkincil bilgi: açıklama, eksen, karşılaştırma. Noktalı gri çizgi hedef ya da beklentidir (model, literatür).'],
  ['paper-2', 'Zemin tonu', 'Işık yanmayan yer: boş ya da kayıt yok demektir.']];
function renkSheet() {
  openSheet('Renk sözlüğü', '<p class="sub">Bir renk her yerde aynı şeyi anlatır. Burada olmayan renk süstür, bilgi taşımaz.</p><div class="rk">' + RENK.map(([t, n, m, z]) => '<div class="rkr"><i style="background:var(--' + t + ')"></i><div><b>' + n + '</b><p>' + m + '</p>' +
    (z ? '<div class="rkz">' + z.map((q, i) => '<span' + (i >= ZLT ? ' class="lt"' : '') + ' style="background:var(--' + q + ')">' + q.toUpperCase() + '</span>').join('') + '</div>' : '') + '</div></div>').join('') +
    '<div class="rkr"><span class="rkh">' + ['S', 'A', 'B', 'C', 'D', 'E', 'F'].map(g => hexB(g, RAR(g), 22, g)).join('') + '</span><div><b>Derece rozetleri</b><p>S altın, A gümüş, B ve C çelik, D bronz, E ve F demir.</p></div></div>' +
    '<p class="sub">Haritanın su, park ve yol renkleri yalnız haritadadır.</p></div>');
}
document.addEventListener('click', e => { if (e.target.closest('[data-renk]')) renkSheet(); });
function sheet(k) { if (k === 'renk') return renkSheet(); if (k === 'lvl') return lvlSheet(); const g = GLOSS[k]; if (!g) return; const v = glVal(k), hs = A && A.stats.some(s => s.key === k) ? statHist()(k) : [], src = glSrc(g[1] + ' ' + (g[2] || ''));
  openSheet(g[0], '<h4 class="glh">Ne ölçer</h4><p>' + esc(g[1]) + '</p>' + (v ? '<h4 class="glh">Sende şu an</h4><p class="glv">' + esc(v) + '</p>' : '') + (g[2] ? '<h4 class="glh">Hesap</h4><div class="f">' + esc(g[2]) + '</div>' : '') + (src.length ? '<h4 class="glh">Kaynak</h4><p class="sub">' + esc(src.join(' · ')) + '</p>' : '') + (hs.length > 2 ? '<h4 class="glh">Son 12 ay</h4><svg class="ch" id="chStat"></svg>' : ''));
  if (hs.length > 2) chart('chStat', hs, {span: 20, vf: v => num(v) + ' puan'}); }
function openSheet(title, html, onClose) {
  const el = document.createElement('div'); el.className = 'sheet';
  el.innerHTML = '<div role="dialog" aria-modal="true" tabindex="-1" aria-label="' + esc(title) + '"><h3>' + LAT(esc(title)) + '</h3>' + html + '<button type="button" class="x">Tamam</button></div>';
  const from = document.activeElement;
  const close = () => { if (el.classList.contains('out')) return; removeEventListener('popstate', close); if (history.state && history.state.sheet) history.back(); el.classList.add('out'); setTimeout(() => el.remove(), reduce ? 0 : 230); if (from && from.isConnected) from.focus({preventScroll: true}); if (onClose) onClose(); }; el.addEventListener('click', e => { if (e.target === el || e.target.closest('.x')) close(); });
  el.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  history.pushState({sheet: 1}, ''); addEventListener('popstate', close); // telefonun geri tuşu sayfayı değil pencereyi kapatır
  document.body.appendChild(el); el.firstChild.focus({preventScroll: true});
}
document.addEventListener('click', e => { const b = e.target.closest('.info'); if (b) { e.preventDefault(); e.stopPropagation(); sheet(b.dataset.info); } }, true);
for (const h of document.querySelectorAll('[data-k-info]')) h.insertAdjacentHTML('beforeend', ' ' + inf(h.dataset.kInfo));

/* ---------- senkron ---------- */
function syncUI(state, txt) { $('syncDot').className = state; $('syncTxt').textContent = txt; $('refresh').classList.toggle('spin', state === 'busy'); }
const saveErr = () => DATA.DB.err ? 'Veriler telefona kaydedilemedi (' + DATA.DB.err + '). Depolama dolu olabilir; Ayarlar › Veri ve yedek.' : '';
let INFO = ''; // oturum boyunca kalan bilgi (ör. aynadan geri yükleme)
const banner = m => { $('banner').innerHTML = [m, INFO, saveErr()].filter(Boolean).map(x => '<div class="banner">' + esc(x) + '</div>').join(''); }; // kayıt hatası başka uyarının altında da görünür
DATA.DB.onErr = () => { const el = $('banner'); if (!/kaydedilemedi/.test(el.textContent)) el.insertAdjacentHTML('beforeend', '<div class="banner">' + esc(saveErr()) + '</div>'); dbState(); };
function errText(e) {
  const c = DATA.errCode(e);
  if (NATIVE && c === 'needs_reauth') return 'Strava oturumu düştü. Ayarlar\'daki "Strava bağlantısını sıfırla" ile yeniden bağlan.';
  if (c === 'offline') return 'İnternet bağlantısı yok; nabız verisi bağlantı gelince inmeye devam edecek.';
  if (NATIVE && c === 'tool_error') return 'Strava\'dan veri alınamadı. İnternet bağlantını kontrol et.';
  if (c === 'server_not_connected' || c === 'selection_required') return 'Strava bağlı değil: claude.ai → Ayarlar → Bağlayıcılar\'dan bağla.';
  if (c === 'needs_reauth') return 'Strava oturumu düşmüş: claude.ai → Ayarlar → Bağlayıcılar\'dan yeniden bağla.';
  if (c === 'not_in_manifest' || c === 'approval_required' || c === 'consent_required') return 'Strava\'yı okuma izni verilmedi. Yenile\'ye basıp izni onayla.';
  if (c === 'server_unavailable' || c === 'rate_limited') return 'Strava şu an yanıt vermiyor (istek sınırı olabilir). Uygulama birazdan kendisi tekrar dener.';
  if (c === 'held_export') return e.message || 'Bağlayıcılar bu görünümde çalışmıyor.';
  return 'Strava\'dan veri alınamadı.';
}
async function sync(force) {
  if (!src || busy) return; busy = true; banner('');
  try {
    syncUI('busy', 'Koşular kontrol ediliyor…');
    const before = st.runs.length;
    if(src.budget){
      if(Date.now()<src.budget.resume)throw Object.assign(Error('Kota'),{code:'rate_limited'});
      if(!src.ownerChecked){
        const profile=await src.profile(),id=profile.id,old=st.owner||st.profile?.id;
        if(old && String(id)!==String(old)){syncUI('err','Farklı hesap');banner('Eski geçmiş korundu. Eşitlemek için önceki Strava profiline dön.');busy=false;return;}
        if(id){st.owner=String(id);st.profile=profile;}
        src.ownerChecked=true;
      }
    }
    await DATA.syncRuns(src, st, t => syncUI('busy', t), force);
    if(st.changed?.length){for(const id of st.changed){delete PS.p[id];SCACHE.delete(id);polyCache.delete(id)}st.changed=[];}
    if (src.more) { try { await src.more(st); DATA.save(st); } catch (e) { banner('Intervals.icu koşuları okunamadı: ' + (e.message || e)); } } // 4.4
    if(!A && st.runs.length)recompute();
    if (!st.profile || (NATIVE && !st.profile.shoes) || force || Date.now() - (st.profAt || 0) > DAY) {
      const [p, b] = await Promise.all([src.profile().catch(() => null), src.allBest().catch(() => null)]);
      if (p) st.profile = p; if (b) st.allBest = b; st.profAt = Date.now(); DATA.save(st);
    }
    DATA.syncPolys(src, PS, st, force).then(() => { polyDone = true; polyCache.clear(); buildRoutes(); if (!$('ruzgar').hidden) renderRoute(); shown.kosular = false; if (!$('kosular').hidden && location.hash === '#kosular') render(); wxFresh(); }).catch(() => {});
    const res = await DATA.syncPerf(src, st, (d, n) => syncUI('busy', 'İşleniyor, ' + (n - d) + ' koşu kaldı'), 40);
    recompute();
    const ltCount=A&&!res.stop?await DATA.syncLT(src,st,A.lthr):0;
    const decCount=A&&!res.stop?await DATA.syncDec(src,st,A.reg?.b,RM.hrZones(A.lthr)[1].hi).catch(()=>0):0;if(ltCount||decCount)recompute();
    ensureWxHist();
    st.perfLeft = res.left; const tot = st.runs.filter(r => r.time > 0).length; // eski sürüm kayıtları yeniden çekilirken de doğru sayar
    syncUI(res.stop ? 'err' : 'on', (res.left ? 'İşleniyor, ' + res.left + ' koşu kaldı' : 'Güncel, ' + st.runs.length + ' koşu'));
    if(!st.runs.length)syncUI('','Koşu bulunamadı');
    if (res.stop) banner(errText({code: res.stop}));
    if(src.budget?.resume>Date.now())banner('İstek sınırı. En erken '+new Date(src.budget.resume).toLocaleString('tr-TR')+' sonrasında yeniden denenecek.');
    dbState();
    if (!res.left && !res.stop) lvlUp();
    if (res.left && !res.stop && !(src.budget?.resume>Date.now())) setTimeout(sync, 4000); // kilidi burada açma: o arada başlamış bir senkron olabilir
  } catch (e) { syncUI('err', 'Bağlantı hatası'); if (NATIVE && DATA.errCode(e) === 'needs_reauth') { busy = false; return setupScreen('Strava oturumu düştü, yeniden bağlan.'); } banner(src?.budget?.resume>Date.now()?'Kota bekleniyor. '+new Date(src.budget.resume).toLocaleString('tr-TR'):errText(e)); }
  busy = false;
}
// Uyumadan gün değişmesin (COACH.awake): uygulamanın her kullanımı uyanık olduğunun işaretidir. sl: bugünün uykusu, saat
COACH.setLate(LS.get('kl.gun', {}).late);
const bugunYmd = () => new Date().toLocaleDateString('sv-SE');
function gunIsle(sl = ((HC.d && HC.d.days || []).find(x => x.d === bugunYmd()) || {}).sl) { const g = COACH.awake(LS.get('kl.gun', {}), Date.now(), sl); COACH.setLate(g.late); LS.set('kl.gun', g); }
function gunBak() { if (A && COACH.lday(A.now) !== COACH.lday(Date.now())) recompute(); } // uygulama arka planda açık kalmışken gün değişti: ekrandaki "bugün" eskimesin
// Dinlenik nabız gün içinde değişir: açılışta, uygulamaya her dönüşte, Yenile'de ve açıkken 15 dakikada bir okunur; Strava'nın sırasını, kotasını ve hatasını beklemez
setInterval(() => { if (!document.hidden) { gunIsle(); gunBak(); hcSync(); sync(); wxFresh(); } }, 15 * 60e3);
document.addEventListener('visibilitychange', () => { gunIsle(); if (document.hidden) return; gunBak(); if (src) hcSync(); if (NOTE && NOTE.slot !== noteSlot() && A) { NOTE = null; shown.antrenor = false; render(); } if (Date.now() - st.lastSync > 10 * 60e3) sync(); if (src) wxFresh(); });
$('refresh').addEventListener('click', () => { if (!src) return boot(); hcSync(); sync(true); loadWx(); ensureBase(); });

// 5.6 Ayarlar'daki otomatik değerler tek biçimde: kutu boşsa içinde soluk 'otomatik X', altında hesaplarda hangisinin, nereden kullanıldığı
function autoFields() {
  if (!A) return; const day = t => new Date(t).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'});
  const set = (id, user, auto, def, src, f = x => x) => { $(id).placeholder = auto != null ? 'otomatik ' + f(auto) : 'varsayılan ' + f(def);
    $(id + 'Src').textContent = +user ? 'Hesaplarda senin yazdığın ' + f(+user) + ' kullanılıyor' + (auto != null ? '; otomatik değer ' + f(auto) + '.' : '.') : auto != null ? 'Hesaplarda ' + f(auto) + ': ' + src + '.' : 'Veri yok; hesaplarda ' + f(def) + ' kullanılıyor.'; };
  set('sMax', S.max, A.hrmaxAuto, 190, 'son 1 yılın en yüksek kaydı (' + (A.hrmaxAt ? day(A.hrmaxAt) : '') + ' koşusu, Strava)');
  const lp = [A.lA != null && 'kişisel modelinde eşik hızındaki nabız', A.lB != null ? 'Friel penceresi' : A.lC != null && 'en sert 25–70 dk koşunun ortalama nabzı'].filter(Boolean);
  const lAuto = lp.length ? Math.round(Math.min([A.lA, A.lB != null ? A.lB : A.lC].filter(x => x).reduce((a, b) => a + b, 0) / lp.length, A.hrmax - 3)) : null;
  set('sLthr', S.lthr, lAuto, Math.round(Math.min(A.hrmax * 0.92, A.hrmax - 3)), lp.length > 1 ? lp.join(' ile ') + ' ortalaması' : lp[0]);
  set('sRest', S.rest, S.restAuto || null, 60, 'saatinden (Intervals.icu), son 14 sabahın ortancası');
  const kA = icuKg() || (st.profile && st.profile.weight) || null;
  set('sKg', S.kg, kA, 70, icuKg() ? 'tartından (Intervals.icu), son ölçüm' : 'Strava profilinden', x => num(x, x % 1 ? 1 : 0));
}
function dataD() { return {runs: st.runs, perf: st.perf, lt: st.lt, dec: st.dec || {}}; } // analizin tek girişi: olay ayıklaması (dec) dahil
function recompute() {
  gunIsle(); kSeparateSources();
  if(!st.runs.length){A=null;return;} screenFailures.clear();
  if (st.wxh) for (const r of st.runs) if ((!r.wx || r.wx.src) && st.wxh[r.id] && kNearWeather(r,st.wxh[r.id][5])) { const [ws, wd, T, pr, p12] = st.wxh[r.id]; r.wx = {wind_speed: ws, wind_direction: RM.COMPASS_EN[Math.round(wd / 22.5) % 16], temperature: T, precip: pr, rain12: p12, src: 'Open-Meteo'}; } // pr: koşu saatlerinde yağış, p12: önceki 12 saat (mm)
  const D = dataD();
  REC = COACH.recovery(HC.d); S.restAuto = REC && REC.rest || null;
  A = COACH.analyze(D, S); A.fu = LS.get('kl.cm', {}).fu || []; A.adv = LS.get('kl.cm', {}).adv || []; REC = A.rec = COACH.wellness(HC.d, A); A30 = COACH.analyze(D, S, Date.now() - 30 * DAY); A90 = COACH.analyze(D, S, Date.now() - 90 * DAY); CL = COACH.classes(A, S); BT = null; // A.fu: açık takip maddeleri, bugünkü öneri hatırlatır
  const X = LS.get('kl.xp', {}); LV = COACH.levels(A, X.led); LS.set('kl.xp', {...X, led: Object.fromEntries(LV.rows.filter(x => A.perf[x.r.id]).map(x => [x.r.id, x.b]))});
  PROF = COACH.profile(A, st.dec || {}); PROF30 = COACH.profile(A30, st.dec || {}); NOTE = null;
  autoFields();
  medalSync();
  for (const k in shown) shown[k] = false;
  render();
  ensureBase(); // yeni bir bölgede koştuysan altlığa o bölge eklenir
  clearTimeout(notify.pending);notify.pending=setTimeout(notify,150);
  clearTimeout(hrvNotify.pending); hrvNotify.pending = setTimeout(hrvNotify, 250);
  // koşu detayı veri gelmeden açıldıysa (ör. bağlantıdan), veri gelince çiz
  const m = /^#kosu\/(\w+)$/.exec(location.hash); if (m && !(RD && RD.r.id === m[1]) && !$('runDet').querySelector('#rdRep')) renderRun(m[1]);
}

/* ---------- animasyon yardımcıları ---------- */
function countUp(el, to, dec = 0) {
  if (to == null || !isFinite(to)) { el.textContent = '–'; return; }
  if (reduce) { el.textContent = num(to, dec); return; }
  const t0 = performance.now(), d = 900;
  const step = t => { const k = Math.min(1, (t - t0) / d), e = 1 - (1 - k) ** 3; el.textContent = num(to * e, dec); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const bars = root => requestAnimationFrame(() => requestAnimationFrame(() => { for (const i of root.querySelectorAll('[data-w]')) i.style.width = i.dataset.w + '%'; }));

/* ---------- KARAKTER ---------- */
const TITLES = {aero: 'Motor', thr: 'Tempo Ustası', end: 'Uzun Yolcu', spd: 'Sprinter', eco: 'Verimli Koşucu', fit: 'Çalışkan'};
const SIK = {aero: 'soluk', thr: 'alev', end: 'uzun', spd: 'simsek', eco: 'yaprak', fit: 'artis'}; // stat simgeleri
function renderKarakter() {
  if (!A) return; sahne(); sahneBoy();
  countUp($('ovr'), A.ovr);
  const sc = A.stats.filter(s => s.score != null).sort((a, b) => b.score - a.score);
  if (sc.length) $('title').textContent = PROF ? PROF.cls.name + (/^(Dengeli|Dizel)$/.test(PROF.cls.name) ? ' koşucu' : '') : TITLES[sc[0].key];
  safe(renderCls, renderAbil, renderChar);
  const km = A.runs.reduce((s, r) => s + r.dist, 0) / 1000, pr = LV.into / COACH.XP.level * 100;
  $('lvlH').innerHTML = lvlB(LV.L, 38);
  $('lvl').textContent = 'Seviye ' + (LV.L + 1) + dat(LV.L + 1) + ' ' + lvlLeft() + ' koşu';
  $('xp').setAttribute('aria-label', 'Seviye ' + LV.L + ', yolun %' + Math.round(pr) + ' kadarı'); $('xp').firstChild.style.width = '0'; requestAnimationFrame(() => requestAnimationFrame(() => $('xp').firstChild.style.width = pr.toFixed(1) + '%'));
  radar();
  $('vitals').innerHTML = [[A.V.v ? num(A.V.v, 1) : '–', 'VDOT', 'vdot', '', 'zirve'], [A.mlss ? F(1000 / A.mlss) : '–', 'Eşik tempo', 'tpace', '/km', 'hiz'], [Math.round(A.lthr), 'Eşik nabzı', 'lthr', '', 'kalp'], [Math.round(A.hrmax), 'Maks. nabız', 'hrmax', '', 'kalp']].map(([v, l, k, u, ik]) => '<div><div class="n">' + esc(v) + (u ? '<small>' + u + '</small>' : '') + '</div><span data-ik="' + ik + '">' + l + inf(k) + '</span></div>').join('');
  $('stats').innerHTML = A.stats.map((s, i) => {
    const p = A30 && A30.stats[i].score, d = s.score != null && p != null ? s.score - p : null;
    const m = statMark(s.key), mk = m && m.g ? '<span class="cl">' + rarB(m.g, 21) + '</span>' : ''; // 3 aylık ok yalnız altıgende: satırda iki ayrı dönemin oku birbiriyle çelişiyordu
    return '<div class="stat" data-ik="' + SIK[s.key] + '"><div><div class="nm">' + esc(s.name) + inf(s.key) + mk + '</div><div class="raw">' + esc(s.raw) + '</div></div><svg class="spk" data-k="' + s.key + '"></svg><div class="sc"><div class="n">' + (s.score ?? '–') + '</div>' + (!d ? '' : '<span class="dl ' + (d > 0 ? 'up">▲ ' + d : 'down">▼ ' + -d) + '</span>') + '</div></div>';
  }).join('');
  clearTimeout(statHist.t); statHist.t = setTimeout(() => safe(sparks), 60); // 12 ayın hesabı ilk çizimi bekletmesin
  // rekor: süre + koşulduğu gün; koşusu telefondaysa rozete dokununca o koşu açılır
  const best = k => { let m = null; for (const b of st.allBest || []) if (b.best_effort_type === k && (!m || b.value < m.v)) m = {v: b.value}; for (const r of st.runs) { const v = ((st.perf[r.id] || {}).be || {})[k]; if (v && (!m || v <= m.v)) m = {v, r}; } return m && [fmtT(m.v), m.r]; };
  const lg = st.runs.reduce((m, r) => !m || r.dist > m.dist ? r : m, null);
  $('badges').innerHTML = [['5K', best('Fastest5k')], ['10K', best('Fastest10k')], ['Yarı maraton', best('FastestHalfMarathon')], ['Maraton', best('FastestMarathon')], ['En uzun koşu', lg && [num(lg.dist / 1000, 1) + ' km', lg]], ['Toplam', [num(km) + ' km', null, num(st.runs.length) + ' koşu']], ['En iyi VDOT', A.race.length ? [num(Math.max(...A.race.map(r => r.v)), 1), null, 'son 1 yıl'] : null]]
    .filter(b => b[1]).map(([k, [v, r, s]]) => '<' + (r ? 'a href="#kosu/' + esc(r.id) + '"' : 'div') + '><b>' + k + '<small>' + esc(s || (r ? new Date(r.t).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long', year: 'numeric'}) : 'tüm zamanlar')) + '</small></b><div class="n">' + esc(v) + '</div></' + (r ? 'a' : 'div') + '>').join('');
}
// Seviye: kural COACH.levels'ta. Verilmiş primler ve en son kutlanan seviye kl.xp'de durur ({led, seen}).
const LVM = [[200, 's', 'altın'], [100, 'a', 'gümüş'], [50, 'c', 'çelik'], [25, 'd', 'bronz'], [1, 'f', 'demir']], lvlM = L => LVM.find(m => L >= m[0]);
const lvlB = (L, px) => hexB(L, lvlM(L)[1], px, 'Seviye ' + L);
// sıradaki seviyeye kaç koşu: son 10 antrenmanın ortalama XP'siyle
function lvlLeft() { const l = LV.rows.filter(x => !A.part?.[x.r.id]).slice(-10); return Math.max(1, Math.ceil((COACH.XP.level - LV.into) / (l.reduce((s, x) => s + x.xp, 0) / l.length))); }
const XPN = {e: 'kolay kaldığı için', l: 'haftanın uzun koşusu olduğu için', w: 'haftanın koşu sayısını tamamladığı için', r: 'yeni derece için'};
const xpSay = x => x.xp + ' XP kazandırdı' + (x.b ? ': ' + [x.min + ' dakika için ' + x.min, ...[...x.b].map(k => XPN[k] + ' ' + COACH.XP[k])].join(', ') : '') + '.';
function lvlSheet() {
  if (!LV) return; const W = LV.week, X = COACH.XP, long = COACH.weekPlan(A).ses.find(s => s.k === 'long'), e = [...W.b].filter(k => k === 'e').length;
  const row = (b, t, xp, ok) => '<b>' + esc(b) + '</b><span>' + esc(t) + '</span><i class="' + (ok ? 'up' : 'eq') + '">' + (ok ? '✓ ' : '') + xp + ' XP</i>';
  openSheet('Seviye ' + LV.L, '<div class="ozet">' + lvlB(LV.L, 76) + '<p><b>' + (X.level - LV.into) + ' XP sonra seviye ' + (LV.L + 1) + '</b><br>Son koşuların gibi koşarsan yaklaşık ' + lvlLeft() + ' koşu.</p></div><div class="abar" role="img" aria-label="' + LV.into + ' / ' + X.level + ' XP"><i style="width:' + LV.into / X.level * 100 + '%"></i></div>' +
    '<h4 class="glh">Bu hafta kazanabileceklerin</h4><div class="chg">' + row('Haftanın koşuları', W.n + ' / ' + W.goal + ' koşu', X.w, W.b.includes('w')) + (long || W.b.includes('l') ? row('Uzun koşu', W.b.includes('l') ? 'tamam' : 'planda ' + num(long.km, 1) + ' km', X.l, W.b.includes('l')) : '') + row('Kolay koşu', 'nabız ' + COACH.easyHi(A) + ' altında' + (e > 1 ? ', ' + e + ' kez' : ''), e > 1 ? e * X.e : X.e, e) + '</div>' + (A.rec?.level >= 2 ? '<p class="sub">Toparlanman eksik; önce dinlen. Bu haftayı kaçırman seviyeni düşürmez.</p>' : '') +
    '<h4 class="glh">Son koşuların</h4><div class="chg">' + LV.rows.slice(-5).reverse().map(x => '<b>' + dshort(x.r.t) + '</b><span>' + num(x.r.dist / 1000, 1) + ' km ' + esc(COACH.KRUN[kindOf(x.r).k].toLocaleLowerCase('tr')) + '</span><i class="eq">+' + x.xp + ' XP</i>').join('') + '</div>' + more('XP nasıl kazanılır?', '<dl class="basis">' + [[1, 'Koştuğun her dakika. Sert koşmak fazladan kazandırmaz.'], [X.e, '20 dakikayı geçen ve nabzı kolay sınırda kalan koşu. İnterval sayılmaz.'], [X.l, 'Haftanın ilk uzun koşusu.'], [X.w, 'Haftanın koşu sayısını tamamlamak.'], [X.r, '5K, 10K, yarı maraton ya da maratonda ilk derecen ve her rekorun.']].map(([v, t]) => '<dt>' + v + ' XP</dt><dd>' + t + '</dd>').join('') + '</dl><p>Her seviye ' + X.level + ' XP sürer. Rozetin rengi 25. seviyede bronza, 50\'de çeliğe, 100\'de gümüşe, 200\'de altına döner. Dinlenmek seviyeni düşürmez.</p>'));
}
// Seviye atlama anı: eşitleme bitince bir kez. İlk hesap (seen yok) sessiz geçer; açık pencere varsa sonraki eşitlemeyi bekler.
function lvlUp() {
  if (!LV || document.querySelector('.sheet')) return;
  const X = LS.get('kl.xp', {}), was = X.seen; if (was === LV.L) return; LS.set('kl.xp', {...X, seen: LV.L}); if (was == null || LV.L < was) return;
  const x = LV.rows.find(x => x.sum >= (LV.L - 1) * COACH.XP.level), m = lvlM(LV.L);
  openSheet('Seviye ' + LV.L, '<div class="lvup">' + lvlB(LV.L, 148) + '</div><p>' + esc(new Date(x.r.t).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'}) + ' koşun ' + xpSay(x)) + '</p>' + (lvlM(was) !== m ? '<p>Rozetin artık ' + m[2] + ' renginde.</p>' : ''));
}
document.querySelector('.lvl').onclick = () => sheet('lvl');
// Statların son 12 aydaki gidişi: aynı hesap 30'ar gün geriye kurulur, veri değişene kadar saklanır
function statHist() {
  if (statHist.a !== A) { statHist.a = A; statHist.h = Array.from({length: 12}, (_, i) => { const t = A.now - (12 - i) * 30 * DAY; return st.runs.some(r => r.t < t) ? {t, s: COACH.analyze(dataD(), S, t).stats} : null; }).filter(Boolean).concat({t: A.now, s: A.stats}); }
  return k => statHist.h.map(m => ({x: m.t, y: (m.s.find(s => s.key === k) || {}).score})).filter(p => p.y != null);
}
function sparks() {
  if (!A) return; const h = statHist();
  for (const el of document.querySelectorAll('#stats .spk')) {
    const p = h(el.dataset.k), W = el.clientWidth, H = 36; if (p.length < 3 || !W) { el.toggleAttribute('hidden', p.length < 3); continue; }
    // en az 20 puanlık ölçek: 1–2 puanlık oynama dağ gibi görünmesin
    const ys = p.map(q => q.y), m = (Math.min(...ys) + Math.max(...ys)) / 2, sp = Math.max(20, Math.max(...ys) - Math.min(...ys)), X = i => 2 + i / (p.length - 1) * (W - 8), Y = v => 5 + (0.5 - (v - m) / sp) * (H - 10);
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Son 12 ayda ' + ys[0] + ' puandan ' + ys[ys.length - 1] + ' puana');
    el.innerHTML = iz(egri(p.map((q, i) => [X(i), Y(q.y)])), 'url(#izS)', 1.5, 'k') + nur(X(p.length - 1), Y(ys[ys.length - 1]), 11);
  }
}
// 7.3 Altıgen işaretleri: Sürat, Dayanıklılık ve Aerobik motor (≈) harf alır; Verimlilik ve Kondisyon nüfus normu olmadığı için 3 ay önceki hâline göre ok; Eşik hiçbiri
function statMark(k) {
  if (k === 'spd' || k === 'end') return CL && CL[k] ? {g: CL[k].g} : null;
  if (k === 'aero') return CL && CL.aero && CL.aero.g ? {g: '≈' + CL.aero.g} : null;
  if (k !== 'eco' && k !== 'fit' || !A90) return null;
  const i = A.stats.findIndex(s => s.key === k), a = A.stats[i].score, b = A90.stats[i].score; if (a == null || b == null) return {d:null,a:'veri yok',c:''};
  const d = a - b; return {d, a: d > 0 ? '▲' : d < 0 ? '▼' : '•', c: d > 0 ? 'up' : d < 0 ? 'down' : ''};
}
const dat = n => ['', '\'e', '\'ye', '\'e', '\'e', '\'e', '\'ya', '\'ye', '\'e', '\'a'][n % 10] || ['', '\'a', '\'ye', '\'a', '\'a', '\'ye', '\'a', '\'e', '\'e', '\'a'][n / 10 % 10] || '\'e'; // sayının yönelme eki: 10'a, 12'ye
// 12 Oyun katmanı: derece metali. S altın, A gümüş, B ve C çelik, D bronz, E ve F demir. Büyüğü madalya (medya/d-*.webp), küçüğü aynı renkte altıgen
const RAR = g => ({S: 's', A: 'a', B: 'b', C: 'c', D: 'd', E: 'e'})[String(g).replace(/[≈+]/g, '')[0]] || 'f';
const mdl = (ad, px, lbl, cls = '') => '<img class="mdl' + (cls ? ' ' + cls : '') + '" src="medya/' + ad + '.webp" width="' + px + '" height="' + px + '" alt="' + esc(lbl || '') + '" loading="lazy">';
const hexB = (t, k, px, lbl) => '<svg class="hx hx-' + k + '" width="' + px + '" height="' + px + '" viewBox="-50 -50 100 100"' + (lbl ? ' role="img" aria-label="' + esc(lbl) + '"' : ' aria-hidden="true"') + '><polygon points="0,-46 40,-23 40,23 0,46 -40,23 -40,-23"/><text y="2"' + (String(t).length > 1 ? ' style="font-size:' + (String(t).length > 2 ? 27 : 36) + 'px"' : '') + '>' + esc(t) + '</text></svg>';
const rarB = (g, px) => (String(g).startsWith('≈') ? '<span class="apx">≈</span>' : '') + hexB(String(g).replace('≈', ''), RAR(g), px, 'Derece ' + g);
// 7.5–7.6 Yetenekler: kartta en fazla 3 açık yetenek (en yüksek seviyeli), tamamı "Yetenek kitabı"nda durumuna göre
const ROM = ['', 'I', 'II', 'III'], AB_ST = {open: 'Uyanmış', sleep: 'Uykuda', lock: 'Kilitli', wait: 'Veri birikiyor', none: 'Ölçülemiyor'};
function abState(a) {
  const loc = n => { const v = COACH.sfx(n); return n + '\'' + v + (/[ıu]$/.test(v) ? 'nda' : 'nde'); }, now = a.xs ? 'şu an ' + a.xs : '';
  if (a.state === 'open') return a.type === 'agg' ? (a.ok ? 'Açık: ' + now : 'Açık, ama ' + now + ' eşiğin dışında; 8 hafta böyle kalırsa uykuya geçer') : (a.how === 'wake' ? 'Uyanış' : 'Kazanım (art arda ' + a.N + ' koşu)') + ': son ' + a.n10 + ' uygun koşunun ' + loc(a.np) + ' eşiği geçtin';
  if (a.state === 'sleep') return 'Uykuda: 8 haftadır gösterilmedi. Silinmez, bir kez geçince uyanır.';
  if (a.state === 'lock') return a.oppBy ? 'Kapalı: ' + a.oppBy + ' ağır basıyor (ikisi birden açılmaz)' : a.type === 'agg' ? 'Kilitli' + (now ? ': ' + now : '') : 'Kilitli: son ' + a.n10 + ' uygun koşunun ' + loc(a.np) + ' geçtin (' + a.wake + ' gerekiyor) · art arda ' + Math.min(a.streak, a.N) + '/' + a.N;
  if (a.state === 'wait') return 'Veri birikiyor (' + a.n + '/' + a.need + (a.unit === 'uygun koşu' ? '' : ' ' + a.unit) + ')';
  return 'Ölçülemiyor: ' + (a.na || 'uygun ' + a.unit + ' yok');
}
// yetenek madalyası: seviye I kiremit, II beyaz, III sarı tebeşir ve seviye kadar çetele; uykuda ya da kilitliyse silik
const AB_M = {iron: 'kalp', clock: 'saat', neg: 'ok', kick: 'simsek', owl: 'ay', lark: 'safak', range: 'zirve', calm: 'sakin', chain: 'zincir'};
const abM = (a, px) => mdl('m-' + AB_M[a.key] + '-' + (a.state === 'open' || a.state === 'sleep' ? a.lvl || 1 : 1), px, '', a.state === 'open' ? '' : 'sonuk');
const abProg = a => a.state === 'open' || a.state === 'sleep' ? (a.lvl || 0) / 3 : a.state === 'wait' && a.need ? Math.min(1, a.n / a.need) : a.state === 'lock' && a.type === 'run' && a.wake && !a.oppBy ? Math.min(1, a.np / a.wake) : null;
const abRow = a => { const on = a.state === 'open' || a.state === 'sleep', pr = abProg(a);
  return '<div class="ab ' + a.state + '">' + abM(a, 68) + '<div><div class="nm">' + esc(a.name) + (a.lvl && on ? ' <span class="lv">' + ROM[a.lvl] + '</span>' : '') + '</div><div class="st">' + esc(abState(a)) + '</div>' +
    (pr != null ? '<div class="abar" role="img" aria-label="İlerleme %' + Math.round(pr * 100) + '"><i style="width:' + Math.round(pr * 100) + '%"></i></div>' : '') +
    '<p class="sub" style="margin:7px 0 0">' + esc(a.what) + (a.xs && a.type === 'run' ? ' · senin ortancan ' + esc(a.xs) + ' (' + a.n + ' koşu)' : '') + '. Uygun: ' + esc(a.elig) + '</p></div></div>'; };
function renderAbil() {
  const box = $('abil'); if (!box || !A) return;
  const all = kLedger(COACH.abilities(A)), top = all.filter(a => a.state === 'open').sort((a, b) => b.lvl - a.lvl).slice(0, 3);
  box.innerHTML = (top.length ? '<div class="mad">' + top.map(a => '<div>' + abM(a, 124) + '<b>' + esc(a.name) + (a.lvl ? ' ' + ROM[a.lvl] : '') + '</b><span>' + esc(a.type === 'run' ? a.n10 + ' koşuda ' + a.np + ' kez' : a.xs || 'açık') + '</span></div>').join('') + '</div>' : empty('Henüz uyanmış yeteneğin yok. Kitapta hangisine ne kadar yakın olduğun yazıyor.')) +
    '<button type="button" class="ghost" id="abBook" style="margin-top:22px;width:100%">Yetenek kitabı (' + all.filter(a => a.state === 'open').length + '/' + all.length + ' açık)</button>';
  $('abBook').onclick = () => openSheet('Yetenek kitabı', Object.keys(AB_ST).map(k => { const g = all.filter(a => a.state === k); return g.length ? '<h4 class="abh">' + AB_ST[k] + ' (' + g.length + ')</h4>' + g.map(abRow).join('') : ''; }).join('') +
    more('Kurallar ve dayanaklar', '<dl class="basis"><dt>Uyanış</dt><dd>Son 10 uygun koşunun en az 7\'sinde eşiği geçtiysen (Son Sprint, Gece Kuşu ve Şafak Koşucusu\'nda 6) yetenek zaten sende</dd><dt>Kazanım</dt><dd>Art arda geçince kazanılır: Demir Kalp 4 hafta içinde 3 koşu, diğerleri 5 koşu</dd><dt>Yeterli veri</dt><dd>Tekil koşu yeteneklerinde 10 uygun kayıt gerekir. Zincir 4 ardışık hafta, Uzak Menzil iki mesafe, Sakin Kalp iki dönemde en az beşer kayıt ister. Kazanım ve I. seviye ayrıdır</dd><dt>Uykuda</dt><dd>8 hafta gösterilmezse sönük görünür, silinmez</dd><dt>Zıt çift</dt><dd>Gece Kuşu ve Şafak Koşucusu aynı anda açılmaz; son 10 koşuda oranı yüksek olan açık kalır</dd></dl>' +
      '<dl class="basis">' + all.map(a => '<dt>' + esc(a.name) + '</dt><dd>' + esc(a.tag) + '. Seviye ' + a.lvTxt.map((t, i) => ROM[i + 1] + ' ' + t).join(', ') + ' [Oyun]</dd>').join('') + '</dl>' +
      '<p class="sub">[Bilim] makaleden, [Kural] antrenörlükte yaygın kural, [Kişisel] kendi geçmişinle, [Oyun] oyun tasarımı: bilimsel iddia yok.</p>'));
}
// 7.2–7.4 Koşu sınıfı kartı
function renderCls() {
  const box = $('cls'); if (!box) return;
  if (!S.by) { box.innerHTML = '<h3>Koşu derecesi ' + inf('cls') + '</h3><p class="verdict">Derecen yaşına ve cinsiyetine göre hesaplanır. <a href="#ayarlar">Ayarlar</a>\'da doğum yılını gir.</p>'; return; }
  if (!CL) { box.innerHTML = '<h3>Koşu derecesi ' + inf('cls') + '</h3><p class="verdict">Doğum yılı geçersiz görünüyor. <a href="#ayarlar">Ayarlar</a>\'dan düzelt.</p>'; return; }
  const P = CL.prev, pc = x => '%' + num(x, 1), sg = x => (x > 0 ? '+' : x < 0 ? '−' : '±') + num(Math.abs(x), 1) + ' puan';
  const vs = (a, b, ap, bp) => !b ? '–' : b + ' → ' + (a || '–') + (ap != null && bp != null ? '<br><small class="mute">' + sg(ap - bp) + '</small>' : ''), now = (g, p) => g ? rarB(g, 22) + (p != null ? '<br><small class="mute">' + pc(p) + '</small>' : '') : '–';
  const used = CL.used.map(x => x.n + ' ' + pc(x.p)), how = CL.used.length > 1 ? 'en iyi ikisinin ortalaması: ' + used.join(' ve ') : used.length ? 'tek mesafe: ' + used[0] : '';
  const effRow = (nm, c, pv) => '<tr><td><b>' + nm + '</b><br><small class="mute">' + (c ? esc(c.n + ' ' + fmtT(c.s)) : 'son 12 ayda yok') + '</small></td><td class="r">' + (c ? now(c.g, c.p) : '–') + '</td><td class="r">' + vs(c && c.g, pv && pv.g, c && c.p, pv && pv.p) + '</td></tr>';
  const ae = CL.aero, pa = P.aero, aeTxt = !ae ? 'VDOT yok' : 'VDOT ' + num(ae.v, 1) + (ae.q ? (ae.q.hi ? ' · 90. yüzdelik üstü' : ' · ~' + Math.round(ae.q.p) + '. yüzdelik') : ' · bu yaş için tablo yok');
  const dizi = CL.g ? '<div class="clsBig">' + mdl('d-' + CL.g[0], 142, 'Derece ' + CL.g) + '<div><h3>Koşu derecen ' + esc(CL.g) + inf('cls') + '</h3><p>Yaş derecen ' + pc(CL.p) + '; yaşının dünya standardı %100. ' + (P.g ? 'Geçen yıl ' + (P.g === CL.g ? 'de ' : '') + esc(P.g) + ' (' + pc(P.p) + ').' : '') + '</p></div></div>'
      : '<h3>Koşu derecesi ' + inf('cls') + '</h3>' + empty('Son 12 ayda 5K, 10K ya da yarı maraton eforu yok; genel derece için bunlardan biri gerekir.');
  box.innerHTML = dizi + more('Mesafelerine göre', (how ? '<p class="sub">Son 12 ay, ' + esc(how) + '</p>' : '') +
    '<div class="scroll"><table class="nums"><tr><th></th><th class="r">Şimdi</th><th class="r">Geçen yıl</th></tr>' +
    '<tr><td><b>Genel</b><br><small class="mute">' + (CL.used.length ? CL.used.map(x => x.n).join(' + ') : 'son 12 ayda yok') + '</small></td><td class="r">' + now(CL.g, CL.p) + '</td><td class="r">' + vs(CL.g, P.g, CL.p, P.p) + '</td></tr>' +
    effRow('Sürat', CL.spd, P.spd) + effRow('Dayanıklılık', CL.end, P.end) +
    '<tr><td><b>Aerobik motor</b> <small class="mute">yaklaşık</small><br><small class="mute">' + esc(aeTxt) + '</small></td><td class="r">' + (ae && ae.g ? rarB('≈' + ae.g, 22) : '–') + '</td><td class="r">' + vs(ae && ae.g && '≈' + ae.g, pa && pa.g && '≈' + pa.g) + '</td></tr></table></div>' +
    '<p class="sub">WMA yaş derecesi tabloları (Alan Jones, sürüm ' + esc(CL.ver) + '), ' + (CL.female ? 'kadın' : 'erkek') + ', doğum yılı ' + CL.by + '. B ve üstü WMA\'nın resmi basamakları, C–F K.A.U\'nun uzatması.</p>') +
    more('Basamaklar ve kaynaklar', '<dl class="basis"><dt>S+</dt><dd>%90 ve üstü: dünya klasmanı</dd><dt>S</dt><dd>%80–90: ulusal klasman</dd><dt>A</dt><dd>%70–80: bölgesel klasman</dd><dt>B</dt><dd>%60–70: yerel klasman</dd><dt>C</dt><dd>%50–60</dd><dt>D</dt><dd>%40–50: büyük yarışları bitiren ortalama erkek bu bantta</dd><dt>E</dt><dd>%30–40</dd><dt>F</dt><dd>%30 altı</dd></dl>' +
      '<p class="sub">Yaş derecesi = yaşın ve cinsiyetin için o mesafedeki dünya standardı ÷ senin süren. Yalnız doğum yılı bilindiği için yaş ±1 olabilir; 20–35 yaş arasında katsayı değişmez.</p>' +
      '<p class="sub">Aerobik motor yaklaşıktır: VDOT yarış eforundan tahmin, FRIEND yüzdelikleri (Kaminsky 2015) laboratuvarda ölçülen VO2max. Tablo şimdilik 20–39 yaş için var. Eşik harf almaz: eşiğin VO2max\'a oranı rekreasyonelden elite aynı kalıyor (Støa 2020). Verimlilik ve Kondisyon için nüfus normu yok; altıgende 3 ay önceki hâline göre ok gösterilir.</p>');
}
function radar() {
  const svg = $('radar'), CX = 196, CY = 161, R = 77, n = 6, P = (i, r) => { const a = (-90 + i * 60) * Math.PI / 180; return [CX + Math.cos(a) * r, CY + Math.sin(a) * r]; };
  const poly = (vals, f) => vals.map((v, i) => P(i, R * (.2 + (v || 0) / 99 * .8) * f).map(f1).join(',')).join(' '), halka = k => Array.from({length: n}, (_, i) => P(i, R * k).map(f1).join(',')).join(' ');
  const now = A.stats.map(s => s.score), old = A30 ? A30.stats.map(s => s.score) : null;
  let sd = 7, g = '<g style="opacity:var(--gok)">'; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 120; i++) { const y = rnd() ** 1.5 * 330, m = rnd() ** 5; g += '<circle cx="' + f1(rnd() * 390) + '" cy="' + f1(y) + '" r="' + (.35 + m * .75).toFixed(2) + '" fill="var(--' + (rnd() > .7 ? 'cek' : 'ink') + ')" opacity="' + ((.16 + m * .75) * (1 - y / 360)).toFixed(2) + '"/>'; }
  g += '</g><g fill="none" stroke="var(--ink)" stroke-width=".8"><polygon points="' + halka(1) + '" stroke-opacity=".22"/><polygon points="' + halka(.6) + '" stroke-opacity=".11"/>' + now.map((_, i) => '<path d="M' + CX + ' ' + CY + 'L' + P(i, R).map(f1).join(' ') + '" stroke-opacity=".1"/>').join('') + '</g>';
  if (old) g += '<polygon points="' + poly(old, 1) + '" fill="none" stroke="var(--ink)" stroke-opacity=".6" stroke-dasharray=".1 4" stroke-linecap="round" stroke-width="1.5"/>';
  g += '<polygon id="rp" points="' + poly(now, reduce ? 1 : 0) + '" fill="url(#gokIc)" stroke="var(--hale)" stroke-width="1.3" stroke-linejoin="round"/>';
  g += '<g id="rh" style="transition:opacity .5s' + (reduce ? '' : ';opacity:0') + '">' + iz('M' + poly(now, 1).split(' ').join('L') + 'Z', 'var(--hale)', 1.2, '', .9) + now.map((v, i) => { const [x, y] = P(i, R * (.2 + (v || 0) / 99 * .8)); return nur(x, y, 11 + (v || 0) * .17, 'nur', 1.5 + (v || 0) * .016); }).join('') + '</g>';
  const LB = [[196, 61, 'middle'], [274, 121, 'start'], [274, 198, 'start'], [196, 255, 'middle'], [118, 198, 'end'], [118, 121, 'end']];
  A.stats.forEach((s, i) => { const [x, y, a] = LB[i], m = statMark(s.key); g += '<text class="v" x="' + x + '" y="' + y + '" text-anchor="' + a + '">' + (s.score ?? '–') + (!m ? '' : m.g ? ' <tspan class="g">' + m.g + '</tspan>' : ' <tspan class="' + m.c + '">' + m.a + '</tspan>') + '</text><text x="' + x + '" y="' + (y + 16) + '" text-anchor="' + a + '">' + esc(s.name) + '</text>'; });
  svg.innerHTML = g; if (reduce) return;
  // önce çizgi büyür, yerine oturunca ışık yanar (büyürken bulanık hâle çizmek telefonu yorar)
  const t0 = performance.now(), d = 1100, back = k => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2, rp = $('rp');
  const step = t => { if (!rp.isConnected) return; const k = Math.min(1, (t - t0) / d); rp.setAttribute('points', poly(now, back(k))); if (k < 1) requestAnimationFrame(step); else $('rh').style.opacity = 1; };
  requestAnimationFrame(step);
}

/* ---------- karakter figürü ---------- */
// Antrenör notu günde bir kez kurulur; verilen tavsiye ve konuşulan konular hafızaya yazılır (ertesi gün uyum ve tekrar kontrolü)
// 5.3 not günün üç diliminde (04–12, 12–18, 18–04) ve yeni veri gelince (recompute) yeniden kurulur
const noteSlot = () => { const h4 = (Date.now() - COACH.ldayT(COACH.lday(Date.now()))) / 36e5; return h4 < 8 ? 0 : h4 < 14 ? 1 : 2; }; // günün başından (çoğu gün 04:00) beri geçen saat


function kRecord() {
  const m=LS.get('kl.cm',{}),w=COACH.coach(A),d=COACH.dayStart(A.now),p=COACH.weekPlan(A);
  const adv=(m.adv||[]).filter(x=>d-x.d<180*DAY);
  if(w.kind!=='done'){
    const q=p.ses.find(s=>!s.done&&!s.opt&&s.k===w.kind);
    const zones = RM.hrZones(A.lthr), at = Date.now();
    const row={d,at,kind:w.kind,type:w.type,text:w.text,e2:COACH.easyHi(A),km:q&&w.text.includes(' km')?q.km:null};
    if (['easy', 'rec', 'long'].includes(w.kind)) {
      const easy = COACH.easyZone(A), hr = w.kind === 'rec' ? zones[0] : easy || zones[1];
      Object.assign(row, { hrLo: hr.lo, hrHi: hr.hi, vLo: easy?.vLo ?? null, vHi: easy?.vHi ?? null, src: easy?.src ?? null });
    }
    // Aynı metinle sınırlar değişebilir. Önceki önerinin saatini ve değerlerini koru.
    const prev = adv.at(-1);
    if (COACH.dayStart(at) === d && ['d', 'kind', 'text', 'hrLo', 'hrHi', 'vLo', 'vHi', 'src'].some(k => prev?.[k] !== row[k])) adv.push(row);
  }
  m.adv=adv.slice(-150);
  const id=S.goalT&&S.goalD?S.goalT+'/'+S.goalD:'';
  if(id){
    m.plans=(m.plans||[]).slice(-32);
    if(!m.plans.some(x=>x.id===id&&x.ws===p.ws))m.plans.push({id,ws:p.ws,km:p.targetKm,rows:p.ses.map(s=>s.text)});
  }
  LS.set('kl.cm',m);
}
function kJournal(r) {
  const k=r?'run'+r.id:'day'+COACH.lday(A.now), o=S.journal?.[k]||{};
  const pick=(label,name,opts)=>'<label>'+label+'<select data-j="'+name+'">'+opts.map(([value,text])=>'<option value="'+value+'"'+(String(o[name]||'')===String(value)?' selected':'')+'>'+text+'</option>').join('')+'</select></label>';
  const html=r?pick('Ne kadar zorlandın?', 'effort',[['','Seçmedim'],...Array.from({length:10},(_,i)=>[i+1,(i+1)+({1:' (çok kolay)',5:' (orta)',10:' (en zor)'}[i+1]||'')])])+pick('Koşuda ne dikkatini çekti?','reason',[['','Seçmedim'],['hill','Yokuş'],['wind','Rüzgâr'],['heat','Sıcak'],['sleep','Uykusuzluk'],['stop','Mola'],['race','Yarış']]):
    pick('Bugün nasıl hissediyorsun?','state',[['','Seçmedim'],['normal','Her zamanki gibi'],['tired','Yorgun hissediyorum'],['stop','Dinlenmek istiyorum']])+pick('Ağrı ya da sızı var mı?','pain',[['','Seçmedim'],['0','Yok'],['1','Hafif, koşarken geçiyor'],['2','Koşuda artıyor ya da ertesi sabah sürüyor'],['3','Topallatıyor, yük vermek zor']])+pick('Hastalık belirtisi var mı?','ill',[['','Seçmedim'],['no','Yok'],['up','Boyun üstü: burun akıntısı, hafif boğaz'],['down','Boyun altı: ateş, öksürük, kas ağrısı']])+pick('Bugün ayırabileceğin süre','minutes',[['','Fark etmez'],...[10,15,20,25,30,40,45,60,75,90].map(v=>[v,v+' dakika'])]);
  return '<div data-journal="'+esc(k)+'">'+more(r?'Efor ve koşullar':'Bugünkü planı bana uyarla',html+(r&&st.lt?.[r.id]>0?pick('Bu koşu planlı bir eşik testi miydi?','field',[['','Seçmedim'],['yes','Evet'],['no','Hayır, eşik hesabına katma']]):'')+'<button type="button" data-save-j>Kaydet</button>')+'</div>';
}
document.addEventListener('click',e=>{const b=e.target.closest('#figSeg button');if(b){LS.set('kl.fig',b.dataset.k);renderChar();}});
document.addEventListener('click', e => { // sohbet: tek dokunuşluk cevap günlüğe yazılır, "Değiştir" soruyu geri getirir
  const b = e.target.closest('[data-ans]'), el = b && b.closest('[data-ask]'); if (!el) return;
  const J = S.journal ||= {}, o = {...J[el.dataset.ask]}, f = el.dataset.f; delete o[f]; delete o.chat;
  if (b.dataset.ans) { o[f] = b.dataset.ans; if (f === 'effort') o.chat = 1; }
  if (Object.keys(o).length) J[el.dataset.ask] = o; else delete J[el.dataset.ask];
  const y = scrollY; LS.set('kl.set', S); recompute(); scrollTo(0, y); // kart yeniden çizilir, ekran yerinde kalır
});
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-save-j]')?.closest('[data-journal]');if(!el)return;
  const key=el.dataset.journal,val=Object.fromEntries(Array.from(el.querySelectorAll('[data-j]')).filter(x=>x.value).map(x=>[x.dataset.j,x.value]));
  S.journal||={};if(S.journal[key]?.miss)val.miss=S.journal[key].miss; // sohbette verilen cevap formla silinmez
  if(Object.keys(val).length)S.journal[key]=val;else delete S.journal[key];
  for(const k of Object.keys(S.journal))if(k.startsWith('day')&&+k.slice(3)<COACH.lday(Date.now())-90)delete S.journal[k];
  LS.set('kl.set',S);recompute();
  if(key.startsWith('run'))renderRun(key.slice(3));
  else $('today').scrollIntoView({block:'center'});
});
function kLedger(rows){
  const saved=LS.get('kl.ledger',{}), key=String(st.owner||'local'), by=saved[key]||={};
  for(const x of rows){
    const old=by[x.key];
    if(old?.at && (!x.at || x.at>old.at))x.at=old.at;
    if(!x.at)continue;
    x.lastSuccess=Math.max(old?.lastSuccess||0,x.lastSuccess||x.at);
    x.lvl=Math.max(x.lvl||0,old?.lvl||0);
    if(!x.oppBy)x.state=A.now-x.lastSuccess>56*DAY?'sleep':'open';
    by[x.key]={at:x.at,lastSuccess:x.lastSuccess,lvl:x.lvl,rule:2,goal:old?.goal||A.wkN};
  }
  LS.set('kl.ledger',saved);return rows;
}

function coachNote() {
  if (NOTE && NOTE.slot === noteSlot()) return NOTE;
  const mem = LS.get('kl.cm', {}), d0 = COACH.dayStart(Date.now()), w = COACH.coach(A), z = RM.hrZones(A.lthr);
  mem.fu = A.fu = COACH.follow(A, mem.fu || [], mem.adv || []); // takip: önceki önerilerin sonucu, son koşudan yeni öneri
  const n = COACH.note(A, A30, {mem, slot: noteSlot(), prof: PROF, prev: PROF30, goal: S.goalD && S.goalT ? {d: +S.goalD, t: new Date(S.goalT + 'T09:00').getTime()} : null});
  // Günlük öneri kayıtları hesaplama sonrasında saklanır.
  if (mem.day !== d0) { mem.said = [...(mem.said || []).filter(x => Date.now() - x.t < 35 * DAY), ...n.said.map(k => ({k, t: Date.now(), v: n.vals && n.vals[k]}))]; mem.day = d0; } // v: konunun o günkü sayısı, yeniden açılınca kıyas için
  if (n.judged && !(mem.judged || []).some(j => j.id === n.judged)) mem.judged = [...(mem.judged || []).slice(-20), {id: n.judged, d: d0}];
  LS.set('kl.cm', mem); n.slot = noteSlot(); return (NOTE = n);
}
const sgnN = x => { const q = Math.round(x); return (q > 0 ? '+' : q < 0 ? '−' : '') + num(Math.abs(q)); }; // yuvarlanınca 0 olan değer işaretsiz
function renderChar() {
  const P = PROF; if (!P || !window.RUNNER) return;
  const fib = P.ft == null ? '–' : P.ft < 0.35 ? 'Dayanıklılık' : P.ft > 0.6 ? 'Güç' : 'Dengeli';
  // figür gerçek koşularla koşar: Ortalama = adım verisi olan son 20 koşunun ortanca adım boyu × kadansı (COACH.profile);
  // Son koşu = son koşunun ortalama hızı ve kadansı, kalbi o koşunun nabzıyla atar (motor duruşu hızdan kurar)
  const fig = LS.get('kl.fig', 'avg'), last = A.runs[A.runs.length - 1], useLast = fig === 'last' && last && last.v > 0;
  const lc = useLast && last.cad > 120 ? last.cad : null;
  // Etiketler ve alttaki kutular seçime uyar: Ortalama = profil (pencerelerin ortancası), Son koşu = o koşunun kendi değerleri.
  // Form o günün koşusundan önceki TSB, ara bir önceki koşudan o koşuya geçen gün, lif eğilimi o koşunun yoğunluk bölgesi.
  let V;
  if (useLast) {
    const d = (st.dec || {})[last.id], dOk = d && d.s && d.p != null, k = COACH.lday(last.t), Ld = A.load.find(x => x.t === COACH.ldayT(k)), prev = A.runs[A.runs.length - 2];
    const m = COACH.mixOf([last], A.measuredHr || A.hrOf, A.lthr), z = m ? m.findIndex(x => x > 0) : -1, why = last.time < 2400 ? 'kısa koşu' : d ? 'tempo değişken' : 'ölçülüyor';
    V = {tsb: Ld ? Ld.tsb : P.tsb, drift: dOk ? d.p : null, dLbl: dOk ? dTxt(d.p) : why, dSub: dOk ? 'bu koşuda' : last.time < 2400 ? '40 dakikadan kısa' : why, fib: ['Dayanıklılık', 'Dengeli', 'Güç'][z] || '–',
      cad: lc, stride: lc ? last.v / (lc / 60) : null, gap: prev ? k - COACH.lday(prev.t) : 99, gSub: 'koşudan önceki ara'};
  } else V = {tsb: P.tsb, drift: P.drift ? P.drift.med : null, dLbl: P.drift ? dTxt(P.drift.med) : P.decN ? 'sabit koşu yok' : 'ölçülüyor', dSub: P.drift ? P.drift.n + ' uzun koşu' : P.decN ? 'sabit tempolu koşu yok' : 'akış bekleniyor', fib,
    cad: P.cad, stride: P.stride, gap: P.gap, gSub: P.gap >= 4 ? 'baskı soluyor' : 'taze'};
  const look = useLast ? {...P.look, v: last.v, cad: lc || P.look.cad, bpm: Math.round(A.hrOf(last)) || P.look.bpm, fat: RM.clamp(-(V.tsb + 10) / 25, 0, 1), drift: V.drift || 0, fade: V.gap >= 4 && V.gap < 99 ? RM.clamp((V.gap - 3) / 25, 0, 0.7) : 0} : P.look;
  for (const b of $('figSeg').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.k === (useLast ? 'last' : 'avg'));
  RUNNER.mount($('runner'), look, [{a: 'head', k: 'Form', v: sgnN(V.tsb)}, {a: 'heart', k: 'Nabız kayması', v: V.dLbl}, {a: 'thigh', k: 'Lif eğilimi', v: V.fib}, {a: 'shoe', k: 'Kadans', v: V.cad ? Math.round(V.cad) + ' /dk' : '–'}]);
  $('clsWhy').textContent = P.cls.why;
  const nCad = A.runs.filter(r => r.cad > 120).slice(-20).length;
  $('runLook').textContent = useLast ? 'Figür son koşunun temposuyla (' + F(1000 / last.v) + '/km) ' + (lc ? 've kadansıyla koşuyor.' : 'koşuyor; o koşuda adım verisi olmadığı için kadans ortancadan.')
    : P.cad && P.stride ? 'Figür, adım verisi olan son ' + nCad + ' koşunun ortanca adım boyu ve kadansıyla koşuyor; bu ' + F(1000 / (P.stride * P.cad / 60)) + '/km tempo eder.' : 'Adım verisi olan koşu yok; figür varsayılan tempoyla koşuyor.';
  const mx = P.mix ? P.mix.map(x => Math.round(x * 100)) : null;
  $('fiber').innerHTML = '<div class="fr"><span>Dayanıklılık · tip I</span>' + inf('fiber') + '<span>Güç · tip II</span></div><div class="ftr"><i style="left:50%" data-l="' + ((P.ft ?? 0.5) * 100).toFixed(1) + '"></i></div><p class="sub">' + (mx ? 'Koşu süresi: %' + mx[0] + ' kolay, %' + mx[1] + ' orta, %' + mx[2] + ' sert' : 'Nabızlı koşu yok') + (P.loss != null ? ' · mesafe ×2 olunca −' + num(P.loss, 1) + ' VDOT' : '') + '</p>';
  requestAnimationFrame(() => requestAnimationFrame(() => { const i = $('fiber').querySelector('i'); if (i) i.style.left = i.dataset.l + '%'; }));
  $('traits').innerHTML = [[V.drift != null ? dTxt(V.drift) : '–', 'Nabız kayması', V.dSub, 'drift'], [V.cad ? Math.round(V.cad) : '–', 'Kadans', V.stride ? 'adım ' + num(V.stride, 2) + ' m' : '', 'cad'], [V.gap < 99 ? V.gap : '–', 'Ara (gün)', V.gSub, 'gap']]
    .map(([v, l, s, k]) => '<div><div class="n">' + esc(v) + '</div><span>' + l + inf(k) + '</span><small>' + esc(s) + '</small></div>').join('');
  // bu ay ne değişti (30 gün önceki profile göre) + sonraki sınıfa ne kadar var
  const Q = PROF30, row = (l, a, b, d, upGood) => '<span>' + l + '</span><b>' + esc(a) + ' → ' + esc(b) + '</b><i class="' + (d == null || Math.abs(d) < 1e-9 ? 'eq">•' : (d > 0) === upGood ? 'up">' + (d > 0 ? '▲' : '▼') : 'down">' + (d > 0 ? '▲' : '▼')) + '</i>';
  const ftS = f => f == null ? '–' : String(Math.round(f * 100));
  $('charLog').innerHTML = '<div class="k">Son 30 günde</div><div class="chg">' + (Q ? [
    '<span>Sınıf</span><b>' + esc(Q.cls.name === P.cls.name ? P.cls.name + ' (aynı)' : Q.cls.name + ' → ' + P.cls.name) + '</b><i class="eq">' + (Q.cls.name === P.cls.name ? '•' : '★') + '</i>',
    row('Lif eğilimi', ftS(Q.ft), ftS(P.ft), P.ft != null && Q.ft != null ? Math.round(P.ft * 100) - Math.round(Q.ft * 100) : null, true),
    row('Nabız kayması', Q.drift ? dTxt(Q.drift.med) : '–', P.drift ? dTxt(P.drift.med) : '–', P.drift && Q.drift ? Math.round((P.drift.med - Q.drift.med) * 1000) : null, false),
    row('Kadans', Q.cad ? Math.round(Q.cad) : '–', P.cad ? Math.round(P.cad) : '–', P.cad && Q.cad ? Math.round(P.cad) - Math.round(Q.cad) : null, true),
    row('Form', sgnN(Q.tsb), sgnN(P.tsb), Math.round(P.tsb) - Math.round(Q.tsb), true)].join('') : '') + '</div>' + (nextCls(P) ? '<p class="nx">' + esc(nextCls(P)) + '</p>' : '');
}
const dTxt = m => m < 0.005 ? '≈%0' : '%' + num(m * 100, 1);
// Sınıf sınırına kalan: kolay koşu payının (aynı orta/sert oranıyla) ne olması gerektiği; profile()'daki formülün tersi
function nextCls(P) {
  if (P.cls.k === 'donus') return 'Tek bir koşu yeter: eski sınıfın geri gelir.';
  if (!P.mix || P.ft == null) return '';
  const e = P.mix[0], mix = 0.5 * P.mix[1] + P.mix[2]; if (!(mix > 0.01)) return '';
  const sp = P.spd != null ? 0.2 * P.spd : 0, wT = P.spd != null ? 0.8 : 1, easyFor = ft => Math.min(0.95, Math.max(0, 1 - (1 - e) * (0.1 + 0.5 * (ft - sp) / wT) / mix));
  const pc = x => '%' + Math.round(x * 100);
  if (P.ft >= 0.6) return 'Dengeli sınıfına geçmek için son ' + COACH.WIN.prof / 7 + ' haftadaki kolay koşu payın ' + pc(e) + ' → ~' + pc(easyFor(0.59)) + ' olmalı.';
  if (P.ft > 0.35) return 'Dizel sınıfına geçmek için son ' + COACH.WIN.prof / 7 + ' haftadaki kolay koşu payın ' + pc(e) + ' → ~' + pc(easyFor(0.34)) + ' olmalı.';
  return 'Dizel, 80/20 kuralına en yakın sınıf: burada kalmak gelişimin en sağlam yolu.';
}

// 4.1 Ayarlar > Veri ve yedek: telefonda ne var, ne kadar yer tutuyor
async function dbState() {
  const el = $('dbState'); if (!el) return; const nH = Object.values(st.perf).filter(p => p && p.hr).length, nW = HC.d && HC.d.days ? HC.d.days.length : 0;
  if($('bkPrevious')){
    try{$('bkPrevious').hidden=!(await DATA.checkpoint())}catch{$('bkPrevious').hidden=true}
  }
  let t = 'Telefonda ' + st.runs.length + ' koşu (' + nH + ' tanesi nabızlı), ' + Object.values(PS.p).filter(Boolean).length + ' rota çizgisi, ' + nW + ' günlük sağlık kaydı';
  try { const E = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null; if (E && E.usage != null) t += '; ' + num(E.usage / 1048576, 1) + ' MB'; } catch (e) {} t += '.';
  const ay = LS.get('kl.ayna', null);
  if (FS()) t += ay && ay.at ? ' Otomatik yedek ' + dshort(ay.at) + ' ' + new Date(ay.at).toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'}) + '; telefon bu veriyi silerse açılışta oradan geri yüklenir. Uygulamayı silmeden önce yedeği dışa aktar.' + (ay.err ? ' Son yedek yazılamadı: ' + ay.err + '.' : '') : ' Otomatik yedek ilk kayıttan sonra yazılacak.';
  else try { if (navigator.storage && navigator.storage.persisted && !await navigator.storage.persisted()) t += ' Telefonda yer çok azalırsa sistem bu veriyi silebilir; ara sıra yedeği dışa aktar.'; } catch (e) {}
  if (!DATA.DB.ok) t += ' IndexedDB kullanılamıyor; veri tarayıcı belleğinde (en çok ~5 MB).';
  if (DATA.DB.err) t += ' Son kayıt başarısız: ' + DATA.DB.err + '.';
  el.textContent = t;
}
// Kalıcı ayna (yalnız APK 1.9+, Filesystem eklentisi): her kayıttan birkaç sn sonra tam yedek uygulamanın kendi klasörüne (Directory.Data).
// WebView verisi (IndexedDB, localStorage) silinirse açılışta buradan geri yüklenir. Bu klasör yalnız uygulama kaldırılınca ya da "verileri temizle" ile gider.
// shortcut: dosya doğrudan üzerine yazılır (geçici dosya + yeniden adlandırma yok); yazarken uygulama kapanırsa ayna bozulabilir ama IndexedDB'deki asıl kayıt yerinde kalır.
const AYNA = 'kau-ayna.json', FS = () => NATIVE && window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Filesystem;
let aynaT = 0;
DATA.DB.onSave = () => { if (!FS()) return; clearTimeout(aynaT); aynaT = setTimeout(aynaYaz, 4000); };
async function aynaYaz() {
  try { const txt = JSON.stringify(DATA.backup(st, PS, HC.d)); await FS().writeFile({path: AYNA, data: txt, directory: 'DATA', encoding: 'utf8'}); LS.set('kl.ayna', {at: Date.now(), n: st.runs.length, mb: txt.length / 1048576}); }
  catch (e) { LS.set('kl.ayna', {...LS.get('kl.ayna', {}), err: (e && e.message) || String(e)}); }
  dbState();
}
// açılışta telefonda hiç koşu yoksa (veri silinmiş) aynadan birleştirerek geri yükle; dönen: geri gelen koşu sayısı
async function aynaOku() {
  if (!FS()) return 0;
  try{const {data}=await FS().readFile({path:AYNA,directory:'DATA',encoding:'utf8'}), mirror=JSON.parse(data);
    if(st.runs.length){const current=new Set(st.runs.map(x=>x.id));if(mirror.st?.runs?.some(x=>!current.has(x.id))){
      const copy=AYNA+'.onceki'; await FS().writeFile({path:copy,directory:'DATA',encoding:'utf8',data});
      INFO='Aynada arşivden farklı kayıt var. Önceki kopya cihazda saklandı.';}return 0;}
    const R=DATA.restore(st,PS,HC.d,mirror); HC.d=R.well; Object.assign(S,LS.get('kl.set',{}));kSeparateSources();
    await DATA.save(st); await DATA.put('polys', PS); if (HC.d) await DATA.put('well', HC.d); return R.n.runs; } catch (e) { return 0; } // dosya yoksa (ilk kurulum) sessizce geç
}
// 4.2 Yedek: APK'da Filesystem + Share eklentileriyle (yeni APK), yoksa Web Share ile dosya, tarayıcıda indirme
 $('bkOut').insertAdjacentHTML('afterend','<button type="button" id="bkPrevious" class="ghost" hidden>Birleştirme öncesi yedeği indir</button>');
 $('bkOut').addEventListener('click',()=>exportRecords());
 $('bkPrevious').addEventListener('click',async()=>{try{const copy=await DATA.checkpoint();if(copy)await exportRecords(copy)}catch(e){$('bkState').textContent='Önceki kopya okunamadı.'}});
 async function exportRecords(copy){
  const msg = t => { $('bkState').textContent = t; }, name = (copy?'kau-onceki-':'kau-yedek-') + new Date().toLocaleDateString('sv-SE') + '.json';
  const txt = JSON.stringify(copy||DATA.backup(st, PS, HC.d)), P = window.Capacitor && Capacitor.Plugins, mb = num(txt.length / 1048576, 1) + ' MB';
  try {
    if (NATIVE && P.Filesystem && P.Share) { const {uri} = await P.Filesystem.writeFile({path: name, data: txt, directory: 'CACHE', encoding: 'utf8'}); await P.Share.share({title: 'K.A.U yedeği', files: [uri], dialogTitle: 'Yedeği nereye kaydedeyim?'}); return msg(name + ' (' + mb + ') hazırlandı; Drive, e-posta ya da Dosyalar\'a kaydedebilirsin.'); }
    const f = typeof File === 'function' ? new File([txt], name, {type: 'application/json'}) : null;
    if (f && navigator.canShare && navigator.canShare({files: [f]})) { await navigator.share({files: [f], title: 'K.A.U yedeği'}); return msg(name + ' (' + mb + ') paylaşıldı.'); }
    if (NATIVE) return msg('Bu APK sürümü dosya kaydedemiyor: dışa aktarma bir sonraki APK ile gelecek (Filesystem ve Share eklentisi).');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], {type: 'application/json'})); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
    msg(name + ' (' + mb + ') indirildi.');
  } catch (e) { if (e && e.name === 'AbortError') return; msg('Dışa aktarılamadı: ' + ((e && e.message) || e)); }
}
const b64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768)); return btoa(s); };
// Dosyayı telefonun paylaşma penceresine verir; tarayıcıda indirir. Dönen: ne yapıldığı
async function shareFile(bytes, name, type, title) {
  const P = window.Capacitor && Capacitor.Plugins;
  if (NATIVE && P.Filesystem && P.Share) { const {uri} = await P.Filesystem.writeFile({path: name, data: b64(bytes), directory: 'CACHE'}); await P.Share.share({title, files: [uri], dialogTitle: 'Nereye göndereyim?'}); return 'hazırlandı'; }
  const f = typeof File === 'function' ? new File([bytes], name, {type}) : null;
  if (NATIVE && f && navigator.canShare && navigator.canShare({files: [f]})) { await navigator.share({files: [f], title}); return 'paylaşıldı'; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], {type})); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return 'indirildi';
}
/* ---------- Koşu raporu (PDF, report.js): jsPDF ve yazı tipleri ilk raporda yüklenir ---------- */
$('rpMemo').value = LS.get('kl.rpMemo', '');
$('rpMemo').addEventListener('change', () => LS.set('kl.rpMemo', $('rpMemo').value));
$('rpOut').addEventListener('click', async () => {
  const msg = t => { $('rpState').textContent = t; }, btn = $('rpOut');
  if (!A) return msg('Rapor için önce koşuların işlenmeli.');
  btn.disabled = true; msg('Rapor hazırlanıyor…');
  try {
    if (!window.jspdf) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'pdf/jspdf.umd.min.js'; s.onload = ok; s.onerror = () => no(Error('PDF kütüphanesi yüklenemedi')); document.head.appendChild(s); });
    const [plex, plexB, baslik] = await Promise.all(['plex', 'plexB', 'baslik'].map(async f => b64(new Uint8Array(await (await fetch('pdf/' + f + '.ttf')).arrayBuffer()))));
    const pdf = REPORT.pdf(REPORT.build({A, A30, S, st, well: HC.d, prof: PROF, cl: CL, kg: +S.kg || icuKg() || (st.profile && st.profile.weight) || null, memo: $('rpMemo').value, note: coachNote()}), window.jspdf.jsPDF, {plex, plexB, baslik});
    const name = 'kau-kosu-raporu-' + new Date().toLocaleDateString('sv-SE') + '.pdf';
    msg(name + ' (' + Math.round(pdf.length / 1024) + ' KB) ' + await shareFile(pdf, name, 'application/pdf', 'Koşu raporu') + '.');
  } catch (e) { if (e && e.name === 'AbortError') return msg(''); msg('Rapor oluşturulamadı: ' + ((e && e.message) || e)); }
  finally { btn.disabled = false; }
});
$('bkIn').addEventListener('click', () => $('bkFile').click());
$('bkFile').addEventListener('change', async e => {
  const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const b=JSON.parse(await f.text()), preview=DATA.restore(st,PS,HC.d,b,true);
    if((st.runs.length||HC.d?.days?.length||preview.unknown)&&!confirm(preview.runs+' koşu ve '+preview.days+' sağlık günü tarandı. '+(preview.unknown?'Eski profil kimliği doğrulanamadı. ':'')+'Yerel kayıtlar korunarak birleştirilsin mi?'))return;
    if(!DATA.DB.ok)throw Error('Cihaz veritabanı yazılabilir olmalı. Geri dönüş kopyası oluşturulamadı.');
    await DATA.put('beforeImport',DATA.backup(st,PS,HC.d));if(DATA.DB.err)throw Error('Geri dönüş kopyası kaydedilemedi.');
    const R=DATA.restore(st,PS,HC.d,b);HC.d=R.well;Object.assign(S,LS.get('kl.set',{}));kSeparateSources();medalSync.sent=false;
    await DATA.save(st); await DATA.put('polys', PS); if (HC.d) await DATA.put('well', HC.d); polyCache.clear();
    $('bkState').textContent = DATA.DB.err ? 'Okundu ama kaydedilemedi: ' + DATA.DB.err : 'İçe aktarıldı: ' + R.n.runs + ' yeni koşu, ' + R.n.perf + ' nabız kaydı, ' + R.n.well + ' günlük sağlık kaydı, ' + R.n.ls + ' ayar. Dolu alanlar korundu.' + (R.n.ls ? ' Ayarların geçmesi için uygulamayı yeniden aç.' : '');
    buildRoutes(); if (st.runs.length) recompute(); dbState();
  } catch (err) { $('bkState').textContent = 'İçe aktarılamadı: ' + (err instanceof SyntaxError ? 'dosya JSON değil' : err.message || err); }
});
/* ---------- Intervals.icu (yalnız APK): Huawei Health → (Huawei'nin resmi bağlantısı) → Intervals.icu → burası ---------- */
// Günlük wellness kaydı tümüyle gelir (API alan seçtirmiyor) ama yalnız 5 alan saklanır: dinlenik nabız, HRV, uyku süresi, uyku puanı,
// uykuda ortalama nabız. Koşular ve koşu nabzı Strava'dan; Intervals'ın kendi yük/fitness alanları ve kilo, adım vb. atılır.
// İlk bağlantıda ve günde bir 365 gün (Huawei bir yıl geçmiş aktarır), arada son 14 gün okunup birleştirilir. Hangi alanların
// geldiği yalnız sayı olarak tutulur (Ayarlar > Gelen veri), değerleri tutulmaz.
// Bugünün dinlenik nabzı gün bitene kadar değişir: okunan ara değerler o günün kaydında gi: [[saat, atım], …] olarak birikir; COACH.wellness bunlardan
// değerin günün hangi saatinde ne kadar eksik kaldığını öğrenir.
// Kimlik: Intervals.icu > Settings > Developer Settings'teki API anahtarı (Basic, kullanıcı adı "API_KEY"); sporcu kimliği boşsa 0 = anahtarın sahibi.
const HC={d:null,busy:false}; let REC=null;
const ICU = LS.get('kl.icu', {});
localStorage.removeItem('kl.icu.d'); // 2026.1212.2320 biçimi
const ICU_KEEP = {restingHR: 'rhr', hrv: 'hrv', sleepSecs: 'sl', sleepScore: 'ss', avgSleepingHR: 'shr', weight: 'kg'};
const ICU_NAME = {restingHR: 'Dinlenik nabız', hrv: 'HRV (RMSSD)', sleepSecs: 'Uyku süresi', sleepScore: 'Uyku puanı', avgSleepingHR: 'Uykuda ortalama nabız', hrvSDNN: 'HRV (SDNN)', sleepQuality: 'Uyku kalitesi (1 iyi, 4 kötü)', tempWeight: 'Kilo önceki günden mi', tempRestingHR: 'Dinlenik nabız önceki günden mi', steps: 'Adım', weight: 'Kilo', bodyFat: 'Yağ oranı', systolic: 'Tansiyon (büyük)', diastolic: 'Tansiyon (küçük)', vo2max: 'VO2max (saatin)', spO2: 'SpO2', respiration: 'Solunum', readiness: 'Hazırlık puanı', menstrualPhase: 'Döngü', menstrualPhasePredicted: 'Döngü (tahmin)', kcalConsumed: 'Alınan kalori', ctl: 'Intervals kondisyonu (CTL)', atl: 'Intervals yorgunluk (ATL)', rampRate: 'Intervals artış hızı', ctlLoad: 'Intervals kondisyon yükü', atlLoad: 'Intervals yorgunluk yükü', sportInfo: 'Intervals spor özeti', soreness: 'Kas ağrısı (elle)', fatigue: 'Yorgunluk (elle)', stress: 'Stres', mood: 'Ruh hali', motivation: 'Motivasyon', injury: 'Sakatlık (elle)', hydration: 'Sıvı', lactate: 'Laktat', abdomen: 'Bel çevresi', baevskySI: 'Baevsky stres indeksi', bloodGlucose: 'Kan şekeri', hydrationVolume: 'Sıvı miktarı', comments: 'Not'};
const ICU_WHY = {steps: 'koşu dışı hareket, gerekmiyor', sleepQuality: 'uyku puanının kaba özeti', tempWeight: 'Intervals.icu işareti, ölçüm değil', tempRestingHR: 'Intervals.icu işareti, ölçüm değil', bodyFat: 'gerekmiyor', vo2max: 'VO2max koşularından hesaplanıyor', ctl: 'yük Strava koşularından', atl: 'yük Strava koşularından', rampRate: 'yük Strava koşularından', ctlLoad: 'yük Strava koşularından', atlLoad: 'yük Strava koşularından', sportInfo: 'koşular Strava\'dan', hrvSDNN: 'RMSSD yeterli', systolic: 'gerekmiyor', diastolic: 'gerekmiyor'};
function hcMsg(t) { if ($('hcState')) $('hcState').textContent = t; }
async function hcSync(ask) {
  if (!NATIVE || HC.busy || !ICU.key) { if (ask) hcMsg('API anahtarını gir.'); return; } HC.busy = true;
  try {
    const ymd = t => new Date(t).toLocaleDateString('sv-SE'), id = (ICU.id || '0').replace(/^i/i, '') === '0' ? '0' : 'i' + String(ICU.id).replace(/^i/i, '');
    const full = ask || !HC.d || !HC.d.full || HC.d.v < 3 || Date.now() - HC.d.full > DAY, from = Date.now() - (full ? 365 : 14) * DAY;
    const r = await fetch('https://intervals.icu/api/v1/athlete/' + id + '/wellness?oldest=' + ymd(from) + '&newest=' + ymd(Date.now()), {headers: {Authorization: 'Basic ' + btoa('API_KEY:' + ICU.key), Accept: 'application/json'}});
    if (r.status === 401 || r.status === 403) { hcMsg('Intervals.icu anahtarı kabul etmedi; Developer Settings\'teki API key\'i ve sporcu kimliğini kontrol et.'); return; }
    if (!r.ok) { hcMsg('Intervals.icu yanıt vermedi (' + r.status + ').'); return; }
    const rows = (await r.json()) || [], has = v => v != null && v !== 0 && v !== false && v !== '' && !(Array.isArray(v) && !v.length);
    const ids=[...new Set(rows.map(q=>q.athlete_id??q.athleteId).filter(Boolean).map(String))], profileKey=ids[0]||id;
    if(ids.length>1||HC.d?.owner && HC.d.owner!==profileKey){hcMsg('Günlük kayıtların sporcu kimliği farklı. Eski veriler korundu.');return}
    const keep = x => { const o = {d: x.id}; for (const k in ICU_KEEP) if (typeof x[k] === 'number' && x[k] > 0 && !(k === 'weight' && x.tempWeight) && !(k === 'restingHR' && x.tempRestingHR)) o[ICU_KEEP[k]] = k === 'sleepSecs' ? x[k] / 3600 : x[k]; return o; }; // sl: saat
    const old = JSON.stringify(HC.d && HC.d.days), td = ymd(Date.now()), m = new Map(((HC.d && HC.d.days) || []).map(x => [x.d, x])); // 4.1 tam okuma da eskiyi silmez: Intervals'ın artık vermediği günler kalır
    const bu = rows.find(x => x && x.id === td), bas = +new Date(td + 'T00:00'); if (bu && bu.sleepSecs > 0) gunIsle(bu.sleepSecs / 3600); // uyku kaydı gelince günün başı belli olur, aşağıdaki okuma ona göre ayrılır
    for (const x of rows) if (x && /^\d{4}-\d\d-\d\d$/.test(x.id)) { const o = keep(x); if (Object.keys(o).length < 2) continue; const q = {...m.get(o.d), ...o}; m.set(o.d, q);
      if (o.d === td && o.rhr) { const u = Date.parse(x.updated), t = u <= Date.now() && ymd(u) === td ? u : Date.now(), h = Math.round((t - bas) / 36e4) / 10, l = q.gi && q.gi[q.gi.length - 1]; if (ymd(COACH.dayStart(t)) === td && (!l || l[1] !== o.rhr || h - l[0] >= 1)) q.gi = [...(q.gi || []), [h, o.rhr]]; } }
    const inv = full ? {} : HC.d.inv || {};
    if (full) for (const x of rows) for (const k in x) if (k !== 'id' && k !== 'updated' && has(x[k])) inv[k] = (inv[k] || 0) + 1;
    HC.d = {owner:profileKey,v: 3, at: Date.now(), full: full ? Date.now() : HC.d.full, inv, n: full ? rows.length : HC.d.n, days: [...m.values()].sort((a, b) => a.d < b.d ? -1 : 1)};
    DATA.put('well', HC.d);
    hcMsg(hcText());
    if (ask || JSON.stringify(HC.d.days) !== old) recompute();
  } catch (e) { hcMsg('Intervals.icu okunamadı: ' + (e.message || e)); }
  finally { HC.busy = false; }
}
function hcText() {
  const D = HC.d; if (!D || !D.days) return '';
  const c = k => D.days.filter(x => x[k] != null && !(k === 'hrv' && x.hm)).length; // elle girilen HRV Intervals'tan gelmedi
  return D.days.length ? 'Intervals.icu: ' + c('rhr') + ' gün dinlenik nabız, ' + c('sl') + ' gece uyku' + (c('hrv') ? ', ' + c('hrv') + ' gün HRV' : '') + (c('kg') ? ', ' + c('kg') + ' gün kilo' : '') + ' (ilk kayıt ' + new Date(D.days[0].d + 'T12:00').toLocaleDateString('tr-TR', {day: 'numeric', month: 'long', year: 'numeric'}) + ').' : 'Veri yok: Huawei Health\'te Intervals.icu bağlantısı açık mı? İlk aktarım birkaç dakika sürebilir.';
}
/* ---------- Sabah HRV (elle): Huawei gece HRV'sini Intervals.icu'ya göndermiyor ----------
// Değer HC.d.days içindeki o günün kaydına yazılır (hrv ms, hm:1 = elle). Intervals eşitlemesi günleri birleştirir, bu alanı silmez; yedeğe de girer.
// Bildirimden gelen değer uygulama verisi yüklenmeden gelebilir: önce kl.hrvQ kuyruğuna, veri yüklenince kayda. Gün = uyanılan gün (antrenman günü 04:00'te değişir). */
let hrvFocus = 0; // bildirime dokunulunca Toparlanma kartındaki HRV kutusuna odaklan
const hrvVal = x => { const v = parseFloat(String(x ?? '').trim().replace(',', '.')); return Number.isFinite(v) && v >= 10 && v <= 250 ? Math.round(v) : null; };
const hrvOf = d => { const x = HC.d && HC.d.days && HC.d.days.find(y => y.d === d); return x && x.hrv != null ? x.hrv : null; };
const hrvToday = () => new Date(COACH.ldayT(COACH.lday(Date.now())) + 4 * 36e5).toLocaleDateString('sv-SE');
function hrvSet(d, v) {
  if (!HC.d) HC.d = {v: 3, at: 0, days: []};
  const days = HC.d.days || (HC.d.days = []), i = days.findIndex(x => x.d === d);
  if (v == null) { if (i >= 0) { const o = {...days[i]}; delete o.hrv; delete o.hm; if (Object.keys(o).length > 1) days[i] = o; else days.splice(i, 1); } }
  else if (i >= 0) days[i] = {...days[i], hrv: v, hm: 1};
  else { days.push({d, hrv: v, hm: 1}); days.sort((a, b) => a.d < b.d ? -1 : 1); }
  DATA.put('well', HC.d);
}
function hrvFlush() { const q = LS.get('kl.hrvQ', null); if (!q || !HC.ready) return false; for (const [d, v] of Object.entries(q)) if (/^\d{4}-\d\d-\d\d$/.test(d) && hrvVal(v) != null) hrvSet(d, hrvVal(v)); localStorage.removeItem('kl.hrvQ'); return true; }
function hrvSaved() { if (st.runs.length) recompute(); else { REC = COACH.recovery(HC.d); render(); } hrvNotify(); hrvState(); }
function hrvState() {
  const el = $('hrvState'); if (!el) return; const ds = (HC.d && HC.d.days || []).filter(x => x.hrv != null), l = ds[ds.length - 1];
  el.textContent = ds.length ? ds.length + ' gece girildi. Son: ' + new Date(l.d + 'T12:00').toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'}) + ', ' + l.hrv + ' ms.' : 'Henüz değer yok. Geçmiş değerleri girersen analiz bir hafta beklemeden başlar.';
}
// Ayarlar > Geçmiş HRV: Huawei Health'teki kartlar gibi iki sütun, her kutu bir sabah. Yazdıkça kaydedilir; Enter bir önceki güne geçer.
function hrvPast() {
  const k0 = COACH.lday(Date.now()), dt = k => new Date(COACH.ldayT(k) + 4 * 36e5);
  const cells = n0 => Array.from({length: 30}, (_, i) => { const t = dt(k0 - n0 - i), d = t.toLocaleDateString('sv-SE'), v = hrvOf(d);
    return '<label>' + esc((n0 + i === 0 ? 'Bu sabah' : n0 + i === 1 ? 'Dün' : t.toLocaleDateString('tr-TR', {weekday: 'short', day: 'numeric', month: 'short'}))) + '<input type="number" inputmode="numeric" min="10" max="250" enterkeyhint="next" data-hd="' + d + '" value="' + (v ?? '') + '" placeholder="ms"></label>'; }).join('');
  let n = 0, dirty = false;
  openSheet('Geçmiş HRV', '<p class="sub">Huawei Health › Uyku › Gün: her gecenin HRV değerini (KHD, ms) uyandığın sabahın kutusuna yaz. Yazdıkça kaydedilir; bilmediğin günü boş bırak. Enter bir önceki güne geçer.</p><div class="form" id="hrvGrid">' + cells(0) + '</div><button type="button" class="ghost" id="hrvMore" style="margin-top:10px">30 gün daha</button>',
    () => { if (dirty) hrvSaved(); });
  const grid = $('hrvGrid'); n = 30;
  grid.addEventListener('change', e => { const el = e.target.closest('[data-hd]'); if (!el) return; const raw = el.value.trim(), v = hrvVal(raw);
    if (raw && v == null) { el.classList.add('bad'); return; } el.classList.remove('bad'); hrvSet(el.dataset.hd, v); dirty = true; });
  grid.addEventListener('keydown', e => { if (e.key !== 'Enter') return; const all = [...grid.querySelectorAll('[data-hd]')], i = all.indexOf(e.target); if (i < 0) return; e.preventDefault(); e.target.dispatchEvent(new Event('change', {bubbles: true})); if (all[i + 1]) all[i + 1].focus(); });
  $('hrvMore').addEventListener('click', () => { grid.insertAdjacentHTML('beforeend', cells(n)); n += 30; if (n >= 365) $('hrvMore').hidden = true; });
}
if ($('hrvPast')) { $('hrvPast').addEventListener('click', () => hrvPast()); hrvState(); }
// Saatin kaydı hangi güne ait: bugün / dün / tarih (Huawei bugünün kaydını göndermediyse son kayıt dünündür)
function recDay(t) { const d = COACH.lday(Date.now()) - COACH.lday(t); return d <= 0 ? 'bugün' : d === 1 ? 'dün' : new Date(t).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'}); }
// Ayarlar > Son 7 günün ham kaydı: Intervals.icu'nun gün gün gönderdiği her alan, olduğu gibi (saklanmaz)
async function icuRaw() {
  const box = $('icuRaw'); if (!box || !ICU.key) return; box.innerHTML = '<p class="sub">Okunuyor…</p>';
  try {
    const ymd = t => new Date(t).toLocaleDateString('sv-SE'), id = (ICU.id || '0').replace(/^i/i, '') === '0' ? '0' : 'i' + String(ICU.id).replace(/^i/i, '');
    const r = await fetch('https://intervals.icu/api/v1/athlete/' + id + '/wellness?oldest=' + ymd(Date.now() - 6 * DAY) + '&newest=' + ymd(Date.now()), {headers: {Authorization: 'Basic ' + btoa('API_KEY:' + ICU.key), Accept: 'application/json'}});
    if (!r.ok) { box.innerHTML = '<p class="sub">Intervals.icu yanıt vermedi (' + r.status + ').</p>'; return; }
    const rows = ((await r.json()) || []).filter(x => x && x.id).sort((a, b) => a.id < b.id ? 1 : -1);
    const has = v => v != null && v !== '' && !(Array.isArray(v) && !v.length);
    const ks = [...new Set(rows.flatMap(x => Object.keys(x).filter(k => k !== 'id' && has(x[k]))))].sort((a, b) => (b in ICU_KEEP) - (a in ICU_KEEP) || (k => k === 'updated')(a) - (k => k === 'updated')(b) || String(ICU_NAME[a] || a).localeCompare(String(ICU_NAME[b] || b), 'tr'));
    const fmt = (k, v) => !has(v) ? '–' : k === 'sleepSecs' ? COACH.hm(v / 3600) : k === 'updated' ? new Date(v).toLocaleString('tr-TR', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}) : typeof v === 'number' ? num(v, Number.isInteger(v) ? 0 : 1) : typeof v === 'boolean' ? (v ? 'evet' : 'hayır') : typeof v === 'object' ? 'var' : esc(String(v));
    const head = rows.map(x => '<th class="r">' + esc(new Date(x.id + 'T12:00').toLocaleDateString('tr-TR', {day: 'numeric', month: 'short'})) + '</th>').join('');
    box.innerHTML = '<p class="sub">Intervals.icu\'nun son 7 günde gönderdiği her alan, olduğu gibi. Bu tablo saklanmıyor. "Güncellendi" satırı, Huawei\'nin o günün kaydını en son ne zaman gönderdiğini gösterir.</p><div class="scroll"><table><tr><th>Alan</th>' + head + '</tr>' +
      ks.map(k => '<tr><td>' + esc(k === 'updated' ? 'Güncellendi' : ICU_NAME[k] || k) + '</td>' + rows.map(x => '<td class="r">' + fmt(k, x[k]) + '</td>').join('') + '</tr>').join('') + '</table></div>' +
      (rows.length ? '' : '<p class="sub">Son 7 günde hiç kayıt yok.</p>');
  } catch (e) { box.innerHTML = '<p class="sub">Okunamadı: ' + esc(e.message || String(e)) + '</p>'; }
}
// Ayarlar > Gelen veri: Intervals.icu'nun gönderdiği her alan, kaç günde dolu, kullanılıyor mu
function renderInv() {
  const box = $('icuInv'), D = HC.d; if (!box) return; box.hidden = !(D && D.inv); if (box.hidden) return;
  const ks = Object.keys(D.inv).sort((a, b) => (b in ICU_KEEP) - (a in ICU_KEEP) || D.inv[b] - D.inv[a]), last = D.days[D.days.length - 1];
  const lastTxt = last ? new Date(last.d + 'T12:00').toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'}) + ': ' + [last.sl != null ? 'uyku ' + COACH.hm(last.sl) : null, last.ss != null ? 'uyku puanı ' + last.ss : null, last.rhr != null ? 'dinlenik nabız ' + last.rhr + (last.d === new Date().toLocaleDateString('sv-SE') ? ' (gün bitmedi, değişebilir)' : '') : null].filter(Boolean).join(', ') : '–';
  box.innerHTML = more('Gelen veri', '<p class="sub">Son bir yılın ' + D.n + ' günlük kaydında dolu alanlar. Yalnız işaretli olanlar saklanıyor; gerisi okununca atılıyor.</p><div class="scroll"><table><tr><th>Alan</th><th class="r">Gün</th><th>Durum</th></tr>' +
    ks.map(k => '<tr><td>' + esc(ICU_NAME[k] || k) + '</td><td class="r">' + D.inv[k] + '</td><td class="' + (k in ICU_KEEP ? 'ok">✓ kullanılıyor' : 'mute">' + esc(ICU_WHY[k] || 'alınmıyor')) + '</td></tr>').join('') + '</table></div>' +
    '<p class="sub">Son kayıt ' + esc(lastTxt) + '. Huawei Health\'teki değerle aynı mı, bir bak.</p>') +
    '<button type="button" class="ghost" id="icuRawGo" style="margin-top:8px">Son 7 günün ham kaydını göster</button><div id="icuRaw"></div>';
  $('icuRawGo').addEventListener('click', icuRaw);
}
if ($('icuKey')) {
  $('icuId').value = ICU.id || ''; $('icuKey').value = ICU.key || '';
  // 4.4 Intervals.icu'da koşular var mı, hangi kaynaktan, akışla mı? (koşu kaynağı seçimi bu sonuca göre açılacak)
  $('icuAudit').addEventListener('click', async () => { const el = $('icuAuditTxt'); if (!ICU.key) return el.textContent = 'Önce API anahtarını gir.'; el.textContent = 'Denetleniyor…';
    try { const R = await DATA.intervalsSource(ICU).audit(), ks = Object.keys(R.by);
      el.textContent = !ks.length ? 'Intervals.icu\'da hiç koşu yok.' : 'Intervals.icu\'daki koşular: ' + ks.map(k => k + ' ' + R.by[k].n + (R.by[k].ok < R.by[k].n ? ' (' + R.by[k].ok + ' tanesi API\'de okunabiliyor)' : '')).join(', ') + '.' +
        (R.last ? ' Okunabilen en yeni koşu ' + new Date(R.last.t).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'}) + ', ' + num(R.last.dist / 1000, 2) + ' km; akışında: ' + (Array.isArray(R.streams) ? R.streams.join(', ') || 'veri yok' : R.streams) + '.' : ' API\'de okunabilen koşu yok: Intervals\'ta Huawei bağlantısının koşuları da aktardığını kontrol et.');
    } catch (e) { el.textContent = 'Denetlenemedi: ' + (e.message || e); } });
  $('hcGo').addEventListener('click', () => { ICU.id = $('icuId').value.trim(); ICU.key = $('icuKey').value.trim(); LS.set('kl.icu', ICU); hcSync(true); });
  hcMsg(hcText());
}
localStorage.removeItem('kl.hc'); // eski Health Connect önbelleği (1.4) artık kullanılmıyor
// Ana ekran widget'ları: genel puan (APK 1.6+), koşu derecesi ve seviye (1.14+); biri değişince yenilenir
// recompute bu satırdan önce çalışabilir: eklentiyi her çağrıda bul (const TDZ hatası olmasın)
function ovrP() { return window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Ovr; }
function medalSync() {
  const OVR = ovrP(); if (!OVR || !A || A.ovr == null) return;
  const w = {ovr: Math.round(A.ovr), derece: CL && CL.g ? CL.g[0] : '', seviye: LV.L, metal: lvlM(LV.L)[1], xp: LV.into / COACH.XP.level}, v = JSON.stringify(w); if (medalSync.sent && LS.get('kl.ovrW') === v) return;
  OVR.set(w).then(() => {medalSync.sent=true;LS.set('kl.ovrW', v)}).catch(() => {});
}
async function medalState() {
  const OVR = ovrP(), el = $('medalSt'); if (!OVR || !el) return;
  $('medalBox').hidden = false;
  try {
    const r = await OVR.status(), b = [...$('medalGo').children].filter(x => x.dataset.w === 'ovr' || r.derece != null), yok = b.filter(x => !(r[x.dataset.w] ?? r.placed)); // 1.13 ve öncesi yalnız genel puanı bilir
    for (const x of $('medalGo').children) x.hidden = !r.canPin || !yok.includes(x);
    el.textContent = !yok.length ? 'Hepsi ana ekranında; değerler değişince kendiliğinden yenilenir.' : r.canPin ? 'Eklemek istediğine dokun.' : 'Ana ekranı basılı tut, Widget\'lar listesinden K.A.U\'yu seç.';
  } catch (e) { el.textContent = ''; }
}
if ($('medalGo')) { $('medalGo').addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; try { await ovrP().pin({w: b.dataset.w}); } catch (e) {} setTimeout(medalState, 4000); }); medalState(); }
function renderRec(w) {
  const box = $('rec'); if (!box) return; const R = REC, hd = hrvToday(), ask = hrvOf(hd) == null && (S.hrvAt || (R && R.hrv));
  // bugünün HRV'si girilmediyse kartta giriş kutusu (Ayarlar'da sabah HRV açıksa ya da daha önce HRV girildiyse)
  const askBox = ask ? '<div class="row hrvIn" style="align-items:flex-end;margin:8px 0"><label style="flex:1">Bu sabahki HRV (ms)<input id="hrvTd" type="number" inputmode="numeric" min="10" max="250" enterkeyhint="done" placeholder="ms"></label><button type="button" class="ghost" id="hrvTdGo">Kaydet</button></div>' : '';
  box.hidden = !R && !ask; if (box.hidden) return;
  const hook = () => { const go = () => { const el = $('hrvTd'), v = hrvVal(el.value); if (v == null) { el.classList.add('bad'); return; } hrvSet(hd, v); hrvSaved(); };
    if ($('hrvTdGo')) { $('hrvTdGo').addEventListener('click', go); $('hrvTd').addEventListener('keydown', e => { if (e.key === 'Enter') go(); }); if (hrvFocus) { hrvFocus = 0; setTimeout(() => { $('hrvTd').scrollIntoView({block: 'center'}); $('hrvTd').focus(); }, 300); } } };
  if (!R) { box.innerHTML = '<h3 data-ik="pil">Toparlanma ' + inf('rec') + '</h3>' + askBox + '<p class="sub">Normal aralığın için en az 14 gece gerekiyor; Ayarlar › Sabah HRV › Geçmiş değerleri gir.</p>'; hook(); return; }
  const hm = COACH.hm, sl = R.sleep, h = R.rhr, RP = R.resp, row = (ik, lab, val, cls, sub, bnd) => '<div class="zone"><span data-ik="' + ik + '">' + lab + '</span><b class="' + (cls || '') + '">' + val + '</b>' + (bnd || '') + '</div>' + (sub ? '<p class="sub rsub">' + sub + '</p>' : '');
  // değerin normal aralığa göre yeri: kalın dilim normalin, parlak nokta şimdiki değer
  const band = (v, lo, hi, bad) => { const w = Math.max(hi - lo, 1), P = x => Math.max(2, Math.min(98, ((x - lo) / w + 1) / 3 * 100)).toFixed(1); return '<div class="band' + (bad ? ' kotu' : '') + '" aria-hidden="true"><i style="left:' + P(lo) + '%;right:' + (100 - P(hi)).toFixed(1) + '%"></i><b style="left:' + P(v) + '%"></b></div>'; };
  const SL = COACH.SLEEP_LOW, sFlag = sl && (sl.h < SL || sl.avg7 < SL), hFlag = h && (h.up || h.trend === 1);
  const lv = R.level >= 2 ? ['Eksik', 'warn'] : R.level ? ['Orta', 'warn'] : h?.fresh && h.base != null && sl?.h != null ? ['Uyarı yok', 'ok'] : ['Veri sınırlı', ''];
  let rows = '';
  if (sl && (sl.h != null || sl.avg7 != null)) rows += row('ay', 'Dün gece uyku', sl.h != null ? hm(sl.h) : '–', sl.h < SL ? 'warn' : '', [sl.score ? 'Uyku puanı ' + Math.round(sl.score) + '.' : null, sl.avg7 != null ? 'Son 7 gecede ortalama ' + hm(sl.avg7) + ' uyudun' + (sl.avg60 != null ? ', normalde ' + hm(sl.avg60) : '') + '.' : null, sl.debt && sl.debt.st ? 'Uyku borcun ' + num(sl.debt.now) + ' saat, ' + BORC[sl.debt.st] + ' düzeyde.' : null].filter(Boolean).join(' '));
  if (h) {
    const dd = h.d == null ? null : Math.round(h.d * 10) / 10, L = h.live, son = L && L.est != null && Math.abs(L.est - L.v) >= 1, fark = dd == null ? '' : Math.abs(dd) < 1 ? 'normal düzeyde' : 'normalinden ' + Math.round(Math.abs(dd)) + ' atım ' + (dd > 0 ? 'yüksek' : 'düşük');
    const rel = dd == null ? 'Normal aralığını bulmak için en az 10 gün gerekiyor.' : 'Normalin ' + Math.round(h.base) + '; ' + (!L ? recDay(h.t) + ' ' + Math.round(h.now) + ', ' + fark + '.' + (h.fresh && COACH.lday(h.t) < COACH.lday(Date.now()) ? ' Bugünün ölçümü henüz gelmedi.' : '') :
      'bugün şu ana kadar ' + Math.round(h.now) + (son ? '. Bu saatten sonra değerin genelde ' + Math.abs(Math.round(L.est) - Math.round(L.v)) + ' atım ' + (L.est < L.v ? 'iniyor' : 'çıkıyor') + '; gün sonu tahmini ' + Math.round(L.est) + ', ' + fark + '.' : ', ' + fark + '.') +
      (L.est == null && h.d >= h.thr1 ? h.up ? ' HRV\'n de düşük olduğu için bunu şimdiden sayıyorum.' : ' Akşama kadar düşebilir; bu yüzden tek başına uyarı saymıyorum.' : ''));
    rows += row('kalp', 'Dinlenik nabız', Math.round(h.now), hFlag ? 'warn' : '', rel + (h.d7 != null ? ' Haftalık ortalaman ' + (h.trend === 1 ? 'normalin ' + num(h.d7, 1) + ' atım üstünde.' : h.trend === -1 ? 'normalin altında.' : 'normal aralıkta.') : '') + (h.fresh ? '' : ' Son ölçüm dünden eski.'), h.base != null ? band(h.now, h.base - h.thr1, h.base + h.thr1, hFlag) : '');
  }
  const Hv = R.hrv;
  if (Hv) {
    const lowD = Hv.z != null && Hv.z <= -1, when = Hv.today ? 'Bu sabah' : recDay(Hv.t).replace(/^./, c => c.toLocaleUpperCase('tr'));
    rows += row('atim', 'HRV', Math.round(Hv.now) + ' ms', Hv.low7 || lowD ? 'warn' : '', Hv.base == null ? 'Normal aralığını bulmak için en az ' + Hv.need + ' gece gerekiyor (şimdi ' + Hv.nB + '). Ayarlar › Sabah HRV › Geçmiş değerleri gir ile hemen doldurabilirsin.' :
      'Normal aralığın ' + Math.round(Hv.lo) + '–' + Math.round(Hv.hi) + ' ms. ' + when + ' ' + Math.round(Hv.now) + (lowD ? ', normalinin belirgin altında.' : Hv.today && Hv.z >= 0.5 ? ', normalinin üstünde.' : '.') +
      (Hv.r7 != null ? ' Son ' + Hv.n7 + ' gecenin ortalaması ' + Math.round(Hv.r7) + ' ms: ' + (Hv.st7 === -1 ? 'aralığın altında.' : Hv.st7 === 1 ? 'aralığın üstünde.' : 'aralığın içinde.') : ' Haftalık ortalama için son 7 günde en az 3 gece gerekiyor.') + (Hv.drop ? (Hv.drop === 'two' ? ' Son iki gecedir belirgin düşük.' : ' Bu sabah çok düşük.') : Hv.cvUp ? ' Geceden geceye her zamankinden çok oynuyor.' : '') + (Hv.both ? ' Dinlenik nabzın da yüksek: iki gösterge aynı yönde.' : ''), Hv.base != null ? band(Hv.now, Hv.lo, Hv.hi, Hv.low7 || lowD) : '');
  }
  if (RP && !RP.missing && A && A.byDay) {
    const kN = COACH.lday(Date.now()), kh = COACH.lastHard(A, RP.cut, Date.now());
    if (kh != null) { const g = kN - kh, ok = g >= RP.rt; rows += row('simsek', 'Son sert koşu', g === 0 ? 'bugün' : g === 1 ? 'dün' : g + ' gün önce', ok ? 'ok' : 'warn', 'Senin verinde sert koşudan sonra dinlenik nabız ' + (RP.rt === 1 ? 'ertesi gün bile normal' : RP.rt > 3 ? 'üç günden uzun yüksek' : (RP.rt - 1) + ' gün yüksek') + ' kalıyor (' + RP.hard.n + ' koşu). ' + (g === 0 ? 'Yarın dinlenik nabzına bak.' : ok ? 'Toparlanma süren doldu.' : 'Toparlanma süren henüz dolmadı.') + (R.cause && R.cause.end ? ' Bitiş saati ' + new Date(R.cause.end).toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'}) + '; geç biten sert koşudan sonra o gece nabız yüksek, HRV düşük kalabiliyor.' : '')); }
  }
  // son 7 gün: uyku çubuğu (kesikli çizgi 7 sa), altında dinlenik nabız
  const kN = COACH.lday(Date.now()), S7 = new Map((sl ? sl.series : []).map(p => [COACH.lday(p.t), p.v])), H7 = new Map((h && h.series || []).map(p => [COACH.lday(p.t), p.v])), V7 = new Map((Hv && Hv.series || []).filter(p => p.k > kN - 7).map(p => [p.k, p.v]));
  let strip = '';
  if (S7.size || H7.size) {
    // 5.7 ölçek 4–10 saat (önce 0–10 saat 50 piksele sıkışıyordu, farklar görünmüyordu); saat çubuğun üstünde
    const W = 320, L0 = 46, cw = (W - L0) / 7, Y = v => 84 - (Math.max(4, Math.min(10, v)) - 4) / 6 * 80;
    for (let i = 0; i < 7; i++) {
      const k = kN - 6 + i, x = L0 + i * cw + cw / 2, v = S7.get(k), pv = i === 6 && h && h.live, r = pv ? h.live.v : H7.get(k), t = new Date(COACH.ldayT(k) + 8 * 36e5); // etiket de veri anahtarının gününden (00–04 arası takvim günü bir ileridedir)
      if (v != null) { const y = Math.min(Y(v), 82); strip += '<rect x="' + (x - 7) + '" y="' + y + '" width="14" height="' + (84 - y) + '" rx="5" fill="' + (v < COACH.SLEEP_LOW ? 'var(--bad)' : 'var(--good)') + '" mask="url(#sonme)"/><text x="' + x + '" y="' + (y - 6) + '" text-anchor="middle" class="sv">' + Math.floor(Math.round(v * 60) / 60) + ':' + String(Math.round(v * 60) % 60).padStart(2, '0') + '</text>'; }
      if (V7.size) { const hv = V7.get(k); strip += '<text x="' + x + '" y="146" text-anchor="middle" class="rv hv' + (hv != null && Hv.low1 != null && hv < Hv.low1 ? ' warn' : '') + '">' + (hv != null ? hv : '–') + '</text>'; }
      strip += '<text x="' + x + '" y="100" text-anchor="middle" class="dl' + (i === 6 ? ' bg' : '') + '">' + t.toLocaleDateString('tr-TR', {weekday: 'short'}) + '</text><text x="' + x + '" y="123" text-anchor="middle" class="rv hr' + ((pv ? h.up : r != null && h.base != null && r - h.base >= h.thr1) ? ' warn' : '') + '">' + (r != null ? r : '–') + '</text>';
    }
    strip = '<svg class="rec7" viewBox="0 0 ' + W + ' ' + (V7.size ? 150 : 127) + '"><line x1="' + L0 + '" x2="' + W + '" y1="' + Y(7) + '" y2="' + Y(7) + '" stroke="var(--ink-2)" stroke-width="1.4" stroke-dasharray=".1 5" stroke-linecap="round"/><text x="0" y="60" class="rl">Uyku</text><text x="0" y="122" class="rl hr">Nabız</text>' + (V7.size ? '<text x="0" y="145" class="rl hv">HRV</text>' : '') + strip + '</svg><p class="sub">Son 7 gün, en sağdaki bugün. Uyku: çubuk, ölçek 4–10 saat, noktalı çizgi 7 saat. Nabız: dinlenik nabız, atım/dk' + (h && h.live ? ' (bugünkü, şu ana kadarki değer)' : '') + '.' + (V7.size ? ' HRV: gece ortalaması, ms.' : '') + ' Kırmızı: normalinden belirgin kötü.</p>';
  }
  const today = Hv && Hv.drop && Hv.both ? 'HRV düştü, dinlenik nabzın yükseldi. Bugün dinlen.' : R.level && w && w.kind === 'rest' ? 'Bugün zaten koşu yok, dinlenmeye bak.' : R.level && w && w.kind === 'done' ? 'Bugünkü koşun bitti; bu gece erken yat.' : R.level >= 2 ? 'Bugünün antrenmanı bu yüzden kolaya çevrildi.' : Hv && Hv.drop ? 'HRV\'n ani düştü: bugün kolay koş ya da dinlen, bu gece erken yat.' : Hv && Hv.low7 ? 'HRV\'nin haftalık ortalaması normalin altında: normal aralığına dönene kadar sert antrenman yok, kolay koş.' : sFlag && !hFlag ? 'Kısa uykudan sonra sert antrenman daha ağır gelir; bugün tempoya değil nabza göre koş.' : hFlag && !sFlag ? 'Dinlenik nabzın yüksek: ısınmada kendini dinle, ağır gelirse kolaya çevir.' : R.level ? 'Isınmada kendini dinle.' : 'Bugünün planı için engel yok.';
  box.innerHTML = '<h3 data-ik="pil">Toparlanma ' + inf('rec') + '</h3><div class="durum"><b class="' + lv[1] + '">' + lv[0] + '</b><p>' + esc(today + ' ' + COACH.causeSay(R)) + '</p></div>' + askBox + rows + strip; hook();
}
// Analiz > Kilo: tartının ölçümleri (Huawei → Intervals.icu), 1/3/6/12 ay önceki en yakın ölçümle fark
function kgTrend(days, now = Date.now()) {
  const pts = (days || []).filter(x => x.kg > 30 && x.kg < 200).map(x => ({x: new Date(x.d + 'T12:00').getTime(), y: x.kg})).filter(p => p.x > now - 366 * DAY);
  if (!pts.length) return null; const last = pts[pts.length - 1];
  const at = m => { const t = last.x - m * 30.44 * DAY; let b = null; for (const p of pts) if (Math.abs(p.x - t) <= 20 * DAY && (!b || Math.abs(p.x - t) < Math.abs(b.x - t))) b = p; return b; };
  return {pts, last, rows: [1, 3, 6, 12].map(m => ({m, p: at(m)})).filter(r => r.p && r.p !== last)};
}
function renderKg() {
  const box = $('kgCard'), K = kgTrend(HC.d && HC.d.days); if (!box) return; box.hidden = !K; if (!K) return;
  const sg = x => { const q = Math.round(x * 10) / 10; return (q > 0 ? '+' : q < 0 ? '−' : '') + num(Math.abs(q), 1); }, dt = t => new Date(t).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'});
  chart('chKg', K.pts, {smooth: K.pts.length > 5, alan: true, cols: ['var(--ink-2)'], yf: v => num(v, 1), vf: v => num(v, 1)});
  const r = K.rows.find(x => x.m === 6) || K.rows[K.rows.length - 1], d = r ? K.last.y - r.p.y : 0, per = r ? (r.m === 12 ? 'Son bir yılda' : 'Son ' + r.m + ' ayda') : '';
  $('kgNow').innerHTML = oz(num(K.last.y, 1), 'kg', '<b>' + (!r ? 'son ölçüm' : Math.abs(d) < 0.5 ? per + ' sabit' : per + ' ' + num(Math.abs(d), 1) + ' kg ' + (d < 0 ? 'verdin' : 'aldın')) + '</b><br>' + (r ? 'Çizgi son 5 ölçümün ortalaması.' : 'Karşılaştırmak için daha eski ölçüm yok.'));
  $('kgTxt').innerHTML = more('Aylara göre',
    (K.rows.length ? '<div class="scroll"><table class="nums"><tr><th>Ne zaman</th><th class="r">Kilo</th><th class="r">Fark</th></tr><tr><td>Son ölçüm (' + esc(dt(K.last.x)) + ')</td><td class="r">' + num(K.last.y, 1) + '</td><td class="r">–</td></tr>' +
      K.rows.map(x => '<tr><td>' + (x.m === 12 ? '1 yıl' : x.m + ' ay') + ' önce</td><td class="r">' + num(x.p.y, 1) + '</td><td class="r">' + sg(K.last.y - x.p.y) + '</td></tr>').join('') + '</table></div>' : '') +
    '<p class="sub">' + K.pts.length + ' ölçüm, tartıdan Huawei Health üzerinden. Her satır o tarihe en yakın ölçümle karşılaştırılır.</p>');
}
// Koşudan sonraki üç sabah: sert ve hafif koşular iki iz, altında sayıları. Kırmızı: %95 aralığı tamamen kötü tarafta, tesadüf değil.
// yon: kötü tarafın işareti (nabızda +, HRV'de −); en: dikey ölçeğin en az kapladığı aralık, küçük oynama dağ gibi görünmesin
function iyiles(Q, f, yon, en, ne) {
  const G = [['Sert', Q.hard, ZCOL[4]], ['Hafif', Q.easy, ZCOL[1]]], yeter = j => j.n >= 3, kotu = j => yon * j.m - j.ci > 0;
  const v = G.flatMap(g => g[1].j.filter(yeter).map(j => j.m)).concat(0), m = (Math.min(...v) + Math.max(...v)) / 2, sp = Math.max(en, Math.max(...v) - Math.min(...v)), Y = y => 55 - (y - m) / sp * 86;
  const iz2 = G.map(([, g, c]) => { const p = g.j.map((j, i) => [50 + i * 100, Y(j.m), j]).filter(q => yeter(q[2])); return (p.length > 1 ? iz(egri(p), c, 2.4) : '') + p.map(q => '<circle cx="' + q[0] + '" cy="' + f1(q[1]) + '" r="5.5" fill="' + (kotu(q[2]) ? 'var(--bad)' : c) + '" stroke="var(--zem)" stroke-width="2"/>').join(''); }).join('');
  const b = Q.missing ? ['–', '', '<b>henüz belli değil</b><br>Toparlanma sabahlarının bir kısmında ölçüm eksik.'] : Q.rt > 3 ? ['3+', 'sabah', '<b class="warn">' + ne + ' hâlâ normaline dönmemiş</b><br>Sert koşudan sonra, üçüncü sabahta bile.'] : [Q.rt + '.', 'sabah', '<b class="ok">' + ne + ' normal düzeyde</b><br>Sert bir koşudan sonra bu kadar sürede toparlanıyorsun.'];
  return oz(...b) + '<div class="iyt"><svg viewBox="0 0 400 110" role="img" aria-label="Sert ve hafif koşulardan sonraki sabahların normalden farkı"><path d="M0 ' + f1(Y(0)) + 'H400" stroke="var(--ink-2)" stroke-width="1.6" stroke-dasharray=".1 6" stroke-linecap="round"/>' + iz2 + '</svg><span></span>' + ['koşu sabahı', '1. sabah', '2. sabah', '3. sabah'].map(t => '<span>' + t + '</span>').join('') +
    G.map(([ad, g, c]) => '<span style="--k:' + c + '">' + ad + '</span>' + g.j.slice(0, 4).map(j => '<b' + (yeter(j) && kotu(j) ? ' class="bad"' : '') + '>' + (yeter(j) ? f(j.m) : '–') + '</b>').join('')).join('') + '</div><p class="sub">Normalinden fark' + (yon > 0 ? ', atım' : '') + '. Noktalı çizgi normalin. ' + Q.hard.n + ' sert, ' + Q.easy.n + ' hafif koşudan.' + (G.some(g => g[1].j.some(j => yeter(j) && kotu(j))) ? ' Kırmızı: tesadüf olamayacak kadar belirgin.' : '') + '</p>';
}
// Analiz > Toparlanma: dinlenik nabız eğilimi, koşudan sonraki sabahlar, uyku, uyku/dinlenik nabız → koşu nabzı
function renderWell() {
  const sec = $('wellSec'), R = REC; if (!sec) return; sec.hidden = !R; $('wellNone').hidden = !!R; if (!R) return;
  const sg = (x, d = 1) => { const q = Math.round(x * 10 ** d) / 10 ** d; return (q > 0 ? '+' : q < 0 ? '−' : '') + num(Math.abs(q), d); }, h = R.rhr, RP = R.resp, PF = R.perf;
  // dinlenik nabız
  if (h && h.series && h.series.length) {
    chart('chRhr', [h.series.map(p => ({x: p.t, y: p.v})).concat(h.live ? {x: h.live.t, y: h.live.v} : []), h.series.filter(p => p.r7 != null).map(p => ({x: p.t, y: p.r7}))], {multi: true, dotOnly: [true, false], cols: ['var(--hr)', 'var(--hr)'], names: ['Günlük', '7 gün ort.'], acik: h.live && h.live.t, band: h.base != null ? [h.base - h.thr7, h.base + h.thr7] : null, yf: v => num(v), vf: v => num(v, 1)});
    $('rhrNow').innerHTML = oz(Math.round(h.now), 'atım/dk', h.base == null ? '<b>' + (h.live ? 'bugün, şu ana kadar' : 'son ölçüm') + '</b>' : '<b class="' + (h.up ? 'warn">bugün normalinin üstünde' : h.trend === 1 ? 'warn">bu hafta normalinin üstünde' : h.trend === -1 ? 'ok">bu hafta normalinin altında' : 'ok">bu hafta normal aralığında') + '</b><br>' + (h.live ? 'Bugünün şu ana kadarki değeri' + (h.live.est != null ? ', gün sonu tahmini ' + Math.round(h.live.est) : '') + '. ' : recDay(h.t).replace(/^./, c => c.toLocaleUpperCase('tr')) + ' ölçüldü. ') + 'Normalin ' + num(h.base, 1) + (h.r7 != null ? ', son 7 günün ortalaması ' + num(h.r7, 1) : '') + '.');
    $('rhrLg').hidden = !h.live;
    $('wRhr').innerHTML = h.base == null ? empty('Normal aralığın için en az 10 gün gerekiyor.', h.n, 10) :
      more('Nasıl okunur?', '<p>Normal = son 60 günün ortalaması (son hafta hariç), günlük oynaman ±' + num(h.sd, 1) + ' atım. Bir gün ' + num(h.thr1, 0) + '+ atım yüksekse ya da 7 günlük ortalama bandın (±' + num(h.thr7, 1) + ') üstüne çıkarsa uyarı verilir. Tek günlük sıçramalar çoğu zaman önemsizdir; eğilim daha güvenilirdir (Buchheit 2014).</p><p>Saat dinlenik nabzı gün boyu ölçer; içi boş nokta bugünün şu ana kadarki değeridir. Gece yarısından sonra uyanıksan, sen uyuyana kadar biten günün son değeri kalır. ' + (h.live && h.live.est != null ? 'Son ' + h.live.n + ' günde aynı saatlerde okunan değerlerle gün sonu değerleri karşılaştırılınca bugünün ' + num(h.live.est) + ' civarında bitmesi bekleniyor.' : 'Uygulama değerin gün içinde ne kadar değiştiğini her açılışta biriktiriyor; bir hafta kadar sonra gün sonu tahminini de verecek. O zamana kadar yüksek bir ara değer, HRV de düşükse uyarı sayılır.') + '</p>' + (h.shr ? '<p>Uykuda ortalama nabız: ' + Math.round(h.shr.now) + (h.shr.base ? ' (normal ' + Math.round(h.shr.base) + ')' : '') + '.</p>' : ''));
  } else { chart('chRhr', []); $('rhrNow').innerHTML = ''; $('wRhr').innerHTML = '<p class="sub">Dinlenik nabız kaydı yok.</p>'; }
  // HRV: grafik, haftalık ve aylık tablo, koşudan sonra
  const Hv = R.hrv, HQ = R.hrvResp, pc = x => (x > 0.5 ? '+' : x < -0.5 ? '−' : '') + '%' + num(Math.abs(Math.round(x)));
  if (Hv && Hv.series && Hv.series.length) {
    chart('chHrv', [Hv.series.map(p => ({x: p.t, y: p.v})), Hv.series.filter(p => p.r7 != null).map(p => ({x: p.t, y: p.r7}))], {multi: true, dotOnly: [true, false], cols: ['var(--data)', 'var(--data)'], names: ['Gece', '7 gece ort.'], band: Hv.base != null ? [Hv.lo, Hv.hi] : null, yf: v => num(v), vf: v => num(v)});
    $('hrvNow').innerHTML = oz(Math.round(Hv.now), 'ms', Hv.base == null ? '<b>son ölçüm</b>' : '<b class="' + (Hv.r7 == null ? '">haftalık durum için 3 gece gerekiyor' : Hv.st7 === -1 ? 'warn">bu hafta normalinin altında' : Hv.st7 === 1 ? 'ok">bu hafta normalinin üstünde' : 'ok">bu hafta normal aralığında') + '</b><br>Normal aralığın ' + Math.round(Hv.lo) + '–' + Math.round(Hv.hi) + (Hv.r7 != null ? ', son ' + Hv.n7 + ' gecenin ortalaması ' + Math.round(Hv.r7) : '') + '.');
    $('wHrv').innerHTML = Hv.base == null ? empty('Normal aralığın için en az ' + Hv.need + ' gece gerekiyor. Ayarlar › Sabah HRV › Geçmiş değerleri gir.', Hv.nB, Hv.need) :
      more('Nasıl okunur?', '<p>Noktalar tek tek geceler, çizgi son 7 gecenin ortalaması. Bant normal aralığın: önceki 8–60 günün ortalaması ± 0,5 standart sapma (anlamlı sayılan en küçük değişim; Plews 2012). Tek gece çok oynar; karar çizgiye göre verilir. Çizgi bandın altına inerse antrenör sert antrenman önermez (Javaloyes 2019).</p>' + (Hv.d14 != null ? '<p>Haftalık ortalaman iki hafta öncesine göre ' + (Math.abs(Hv.d14) < 1 ? 'aynı.' : pc(Hv.d14) + '.') + '</p>' : '') + (Hv.cvN != null ? '<p>Dalgalanma (CV): son 7 gece %' + num(Hv.cv7, 1) + ', normalde %' + num(Hv.cvN, 1) + '. Ortalama düşerken dalgalanmanın artması yorgunluğun erken işaretidir (Plews 2012).</p>' : ''));
    // haftalık ve aylık tablo (Huawei'nin Hafta/Ay kartının ortalamalı hâli) + o haftanın koşu km'si
    const km = k0 => A ? A.runs.filter(r => { const k = COACH.lday(r.t); return k >= k0 && k < k0 + 7; }).reduce((t, r) => t + r.dist, 0) / 1000 : null;
    const cvT = c => c == null ? '–' : '%' + num(c, 1), dS = t => new Date(t + 4 * 36e5).toLocaleDateString('tr-TR', {day: 'numeric', month: 'short'});
    const wkRows = Hv.weeks.map((w, i) => '<tr><td>' + (i === 0 && w.k0 === Hv.weeks[0].k0 && COACH.lday(Date.now()) - w.k0 < 7 ? 'Bu hafta' : esc(dS(w.t0))) + '</td><td class="r"><b>' + Math.round(w.avg) + '</b></td><td class="r">' + w.min + '–' + w.max + '</td><td class="r">' + cvT(w.cv) + '</td><td class="r' + (Hv.base != null && w.avg < Hv.lo ? ' bad' : '') + '">' + (Hv.base != null ? pc((w.avg / Hv.base - 1) * 100) : '–') + '</td><td class="r">' + (km(w.k0) != null ? num(km(w.k0), 1) : '–') + '</td></tr>').join('');
    const moRows = Hv.months.map(m => '<tr><td>' + esc(new Date(m.m + '-15T12:00').toLocaleDateString('tr-TR', {month: 'long', year: 'numeric'})) + '</td><td class="r">' + m.n + '</td><td class="r"><b>' + Math.round(m.avg) + '</b></td><td class="r">' + m.min + '–' + m.max + '</td><td class="r">' + cvT(m.cv) + '</td></tr>').join('');
    const r6 = Hv.weeks.slice(0, 6), a0 = Math.min(Hv.lo ?? 1e9, ...r6.map(w => w.min)) - 2, a1 = Math.max(Hv.hi ?? 0, ...r6.map(w => w.max)) + 2, P = v => ((v - a0) / (a1 - a0) * 100).toFixed(1), ar = (a, b) => 'left:' + P(a) + '%;right:' + (100 - P(b)).toFixed(1) + '%';
    $('wHrvT').innerHTML = '<div class="hft"><span></span><span></span><span class="r">ort. ms</span><span class="r">km</span>' + r6.map((w, i) => '<span>' + (i === 0 && COACH.lday(Date.now()) - w.k0 < 7 ? 'Bu hafta' : esc(dS(w.t0))) + '</span><div class="rng">' + (Hv.base != null ? '<u style="' + ar(Hv.lo, Hv.hi) + '"></u>' : '') + '<i style="' + ar(w.min, w.max) + '"></i><b style="left:' + P(w.avg) + '%"></b></div><b class="r' + (Hv.base != null && w.avg < Hv.lo ? ' bad' : '') + '">' + Math.round(w.avg) + '</b><span class="r">' + (km(w.k0) != null ? num(km(w.k0), 1) : '–') + '</span>').join('') + '</div><div class="legend"><span><i style="background:var(--data)"></i>en düşük geceden en yükseğe</span><span><i class="nk" style="background:var(--data);opacity:1"></i>ortalama</span><span><i class="bn"></i>normal aralığın</span></div>' +
      more('Bütün haftalar', '<p class="sub">CV: gecelerin birbirinden ne kadar farklı olduğu. Normale: şimdiki normaline göre fark.</p><div class="scroll"><table class="nums"><tr><th>Hafta</th><th class="r">Ort.</th><th class="r">Aralık</th><th class="r">CV</th><th class="r">Normale</th><th class="r">Km</th></tr>' + wkRows + '</table></div>') + more('Aylık', '<div class="scroll"><table class="nums"><tr><th>Ay</th><th class="r">Gece</th><th class="r">Ort.</th><th class="r">Aralık</th><th class="r">CV</th></tr>' + moRows + '</table></div>');
  } else { chart('chHrv', []); $('hrvNow').innerHTML = ''; $('wHrv').innerHTML = empty('HRV girilmedi. Ayarlar › Sabah HRV: her sabah sorulsun, geçmiş geceleri de bir kerede gir.'); $('wHrvT').innerHTML = ''; }
  $('hrvTabCard').hidden = !(Hv && Hv.weeks && Hv.weeks.length);
  if (HQ) {
    $('wHrvResp').innerHTML = iyiles(HQ, pc, -1, 10, 'HRV\'n') +
      more('Nasıl hesaplandı?', '<p>Her koşudan sonraki sabahın HRV\'si, o koşudan önceki 4 haftanın dinlenmiş gecelerinin ortalamasıyla karşılaştırıldı. Koşu sabahı, koşudan önceki gecedir; karşılaştırma için. İki gün içinde yine koştuğun koşular hesaba katılmadı. Sert = yükü ' + Math.round(HQ.cut) + ' ve üstü olan yarı.</p>' + (HQ.fit ? '<p>' + (HQ.fit.sig ? 'Yük arttıkça ertesi sabahki HRV değişiyor: ' : 'Koşunun yükü ile ertesi sabahki HRV arasında belirgin bir ilişki yok: ') + 'eşikte 1 saatlik yük (100) başına ' + pc(HQ.fit.b * 100) + ' (r = ' + num(HQ.fit.r, 2) + ', ' + HQ.fit.n + ' koşu).</p>' : '') + '<p>Sert antrenmandan sonra parasempatik toparlanma genelde 24–48 saat sürer (Stanley 2013).</p>');
  } else $('wHrvResp').innerHTML = empty('En az 8 koşu ve öncesinde 4 haftalık HRV gerekiyor. Veri biriktikçe burada HRV\'nin sert koşudan sonra kaç günde toparlandığı çıkacak.');
  $('hrvRespCard').hidden = !(Hv && Hv.n >= 7);
  // koşudan sonra
  if (RP) {
    $('wResp').innerHTML = iyiles(RP, x => sg(x), 1, 4, 'nabzın') +
      more('Nasıl hesaplandı?', '<p>Her koşudan sonraki sabahların dinlenik nabzı, o koşudan önceki 4 haftanın medyanıyla karşılaştırıldı (atım). Ardından iki gün içinde yine koştuğun koşular, sonuç karışmasın diye hesaba katılmadı. Sert = yükü (eşikte 1 saat = 100) ' + Math.round(RP.cut) + ' ve üstü olan yarı, ortalama ' + Math.round(RP.hard.L) + '; hafif ortalama ' + Math.round(RP.easy.L) + '. Kırmızı: o sabahın %95 güven aralığı tamamen sıfırın üstünde, yani yükselme tesadüf değil.</p>' + (RP.fit ? '<p>' + (RP.fit.sig ? 'Yük arttıkça ertesi dinlenik nabzın değişiyor: ' : 'Koşunun yükü ile ertesi sabahki nabız arasında belirgin bir ilişki yok: ') + 'eşikte 1 saatlik yük (100) başına ' + sg(RP.fit.b * 100) + ' atım (r = ' + num(RP.fit.r, 2) + ', ' + RP.fit.n + ' koşu).</p>' : '') + '<p>Literatür: sert antrenmandan sonra kalbi yavaşlatan sinir sisteminin toparlanması 24–48 saat, kolay antrenmandan sonra 24 saatten kısa sürer (Stanley 2013).</p>');
  } else $('wResp').innerHTML = '<p class="sub">En az 8 koşu ve öncesinde 4 haftalık dinlenik nabız gerekiyor. Veri biriktikçe burada kişisel toparlanma süren çıkacak.</p>';
  // uyku ve dinlenik nabız → koşu nabzı. Beklenen yön: az uyku ve yüksek dinlenik nabız koşu nabzını artırır. Ters yönde anlamlı çıkan
  // sonuç fizyolojik değil (başka etken ya da ölçüm hatası); "etki var" denmez, antrenör de kullanmaz.
  const ev = (c, sgn) => !c ? null : (!c.sig||c.stable!==true) ? 'none' : Math.sign(c.b) === sgn ? 'yes' : 'odd';
  if (PF && (PF.sleep || PF.rhr || PF.hrv)) {
    const eS = ev(PF.sleep, -1), eR = ev(PF.rhr, 1), eH = ev(PF.hrv, -1);
    const val = (e, c, yes) => !e ? '<b class="mute">veri az</b>' : e === 'yes' ? '<b class="warn">' + yes(c) + '</b>' : e === 'odd' ? '<b class="mute">ters yönde, zayıf</b>' : '<b class="mute">belirgin ilişki yok</b>';
    const row = (ik, lab, sub, v) => '<div class="zone"><span data-ik="' + ik + '">' + lab + '</span>' + v + '</div><p class="sub rsub">' + sub + '</p>';
    const verdict = eS === 'yes' || eR === 'yes' || eH === 'yes' ? 'Kendi verinde görülüyor: ' + [eS === 'yes' ? 'az uyuduğun gecenin ertesinde' : null, eR === 'yes' ? 'dinlenik nabzın yüksek olduğu gün' : null, eH === 'yes' ? 'HRV\'nin düşük olduğu gün' : null].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' ve $1') + ' aynı tempoda nabzın yükseliyor. Böyle günlerde tempoya değil nabza göre koş.'
      : eS === 'odd' || eR === 'odd' || eH === 'odd' ? 'Beklenenin tersine zayıf bir ilişki çıktı' + (eS === 'odd' ? ': çok uyuduğun gecelerden sonra koşu nabzın biraz daha yüksek' : '') + '. Bu, uykunun nabzı yükselttiği anlamına gelmez; sıcaklık, koşu saati ya da saatin uyku ölçümü gibi başka bir etken olabilir. Antrenör bu sonucu kullanmıyor.'
      : 'Şimdilik verinde belirgin bir etki yok. Etki küçükse ' + Math.max(PF.nS, PF.nR, PF.nH || 0) + ' koşuyla ayırt edilemiyor olabilir.';
    const st = c => c ? 'r = ' + num(c.r, 2) + ', %95 aralık ' + num(c.lo, 2) + ' ile ' + num(c.hi, 2) + ', eğim ' + sg(c.b, 1) + ' atım, ' + c.n + ' gün' : 'en az 8 gün gerekiyor';

    $('wPerf').innerHTML = row('ay', 'Önceki gece uyku', '1 saat az uyuyunca koşu nabzı', val(eS, PF.sleep, c => '+' + num(-c.b, 1) + ' atım')) + (PF.sleep3 ? row('ay', 'Son 3 gece uyku', 'ortalaması 1 saat az olunca koşu nabzı', val(ev(PF.sleep3, -1), PF.sleep3, c => '+' + num(-c.b, 1) + ' atım')) : '') + row('kalp', 'Dinlenik nabız', 'normalinden 1 atım yüksekse koşu nabzı', val(eR, PF.rhr, c => '+' + num(c.b, 1) + ' atım')) + (PF.nH ? row('atim', 'Sabah HRV', 'normalinden %10 düşükse koşu nabzı', val(eH, PF.hrv, c => '+' + num(-c.b * 10, 1) + ' atım')) : '') +
      more('Nasıl hesaplandı?', '<p>' + esc(verdict) + '</p><p>Aynı günün koşuları tek ortalamada toplandı. Her koşunun ortalama nabzı, kişisel modelin o hız ve hava sıcaklığı için beklediği nabızla karşılaştırıldı. Formun aylar içindeki değişimi karışmasın diye, her koşunun sapmasından ±45 gün içindeki koşuların ortalama sapması çıkarıldı. Sonra bu sapma önceki gecenin uykusu ve o sabahki dinlenik nabzın normalden farkıyla ilişkilendirildi. %95 aralık sıfırı içeriyorsa sonuç tesadüften ayırt edilemiyor demektir.</p><p>Uyku: ' + st(PF.sleep) + '.</p>' + (PF.sleep3 ? '<p>Son 3 gecenin ortalaması: ' + st(PF.sleep3) + '. Üç gece uzun uyuyan bisikletçiler bir saatlik denemeyi yaklaşık %3 daha hızlı bitirdi (Roberts 2019).</p>' : '') + '<p>Dinlenik nabız: ' + st(PF.rhr) + '.</p>' + (PF.nH ? '<p>HRV (yüzde fark, eğim yüzde 1 başına): ' + st(PF.hrv) + '.</p>' : ''));
  } else $('wPerf').innerHTML = '<p class="sub">Nabızlı koşu ve aynı günün uyku kaydı biriktikçe hesaplanacak.</p>';
}

const SLEEP7 = 7;
// Ay: ışıklı alanın payı uykunun kendisi (4 saat ve altı yeni ay, 6 saat yarım ay, 8 saat ve üstü dolunay)
const ayPay = v => Math.max(0, Math.min(1, (v - 4) / 4));
function ay(x, y, r, v) {
  const f = ayPay(v), c = v < COACH.SLEEP_LOW ? 'var(--bad)' : 'var(--data)', rx = f1(Math.abs(1 - 2 * f) * r), k = r + ' ' + r;
  return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="var(--ink-2)" fill-opacity=".2"' + (f < .04 ? ' stroke="' + c + '" stroke-width="1.5"' : '') + '/>' + (f >= 1 ? '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>' : f >= .04 ? '<path d="M' + x + ' ' + (y - r) + 'A' + k + ' 0 0 1 ' + x + ' ' + (y + r) + 'A' + rx + ' ' + r + ' 0 0 ' + (f < .5 ? 0 : 1) + ' ' + x + ' ' + (y - r) + 'Z" fill="' + c + '"/>' : '');
}
const ayL = (v, t) => '<span><svg viewBox="0 0 24 24" aria-hidden="true">' + ay(12, 12, 10, v) + '</svg>' + t + '</span>';
const saatDk = v => { const m = Math.round(v * 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
const isa = (x, d = 0) => { const q = Math.round(x * 10 ** d) / 10 ** d; return (q > 0 ? '+' : q < 0 ? '−' : '') + num(Math.abs(q), d); };
const BORC = ['düşük', 'orta', 'yüksek'], BORCC = ['ok', 'warn', 'bad'], DUZEN = ['düzenli', 'biraz oynak', 'düzensiz', 'çok düzensiz'], DUZENC = ['ok', 'warn', 'bad', 'bad'];
// Analiz > Uyku: süre, borç, düzen, koşunun bitiş saati, dinlenik nabız. Yöntemler coach.js sleepLong ve wellness'ta.
function renderUyku() {
  const R = REC, sl = R && R.sleep, sec = $('uykuSec'); if (!sec) return; sec.hidden = !sl; $('uykuNone').hidden = !!sl; if (!sl) return;
  const hm = COACH.hm, N = R.night, B = sl.debt, G = sl.reg, W = sl.week, E = R.late, Q = R.dose, HS = R.hrvSleep;
  chart('chSleep', sl.series.map(p => ({x: p.t, y: p.v})), {type: 'bar', y0: 0, ref: sl.need, barCol: p => p.y < COACH.SLEEP_LOW ? 'var(--bad)' : 'var(--good)', vf: v => hm(v), yf: v => num(v)});
  const sv = sl.avg7 ?? sl.avg60;
  $('slpNow').innerHTML = sv == null ? '' : oz(saatDk(sv), 'saat', '<b class="' + (sv < COACH.SLEEP_LOW ? 'bad' : sv < SLEEP7 ? 'warn' : 'ok') + '">' + (sl.avg7 != null ? 'son 7 gecenin ortalaması' : '60 gecenin ortalaması') + '</b><br>' + [sl.avg7 != null && sl.n7 < 7 ? sl.n7 + ' gece ölçüldü.' : '', sl.avg7 != null && sl.avg60 != null ? '60 gecelik ortalaman ' + hm(sl.avg60) + '.' : ''].filter(Boolean).join(' '));
  // borç
  for (const e of [$('chDebt'), $('chDebt').nextElementSibling]) e.toggleAttribute('hidden', !B);
  if (B) {
    const fark = B.d7 == null || Math.abs(B.d7) < 1 ? 'Geçen haftayla aynı düzeyde.' : 'Geçen haftadan ' + num(Math.abs(B.d7)) + ' saat ' + (B.d7 > 0 ? 'fazla.' : 'az.');
    $('debtNow').innerHTML = oz(num(Math.max(0, B.now)), 'saat', '<b class="' + BORCC[B.st] + '">' + BORC[B.st] + ' borç</b><br>' + fark + (B.nights ? ' Her gece 8 saat uyursan ' + B.nights + ' gecede düşük bölgeye iner.' : ''));
    chart('chDebt', [B.series.map(p => ({x: p.t, y: p.v})), B.next.map(p => ({x: p.t, y: p.v}))], {multi: true, alan: true, nokta: [false, true], cols: ['var(--data)', 'var(--ink-2)'], names: ['Borç', '8 saat uyursan'], dotOnly: [false, false], y0: Math.min(0, ...B.series.map(p => p.v)), band: [Math.min(0, ...B.series.map(p => p.v)), B.ok], ref: B.hi, yf: v => num(v), vf: v => num(v, 1) + ' saat'});
  } else { $('debtNow').innerHTML = empty('Uyku borcu için en az 21 gece gerekiyor.', sl.n, 21); }
  // düzen: sekiz haftanın geceleri, sütunlar haftanın günleri
  const D = sl.grid.filter(q => q.v != null), son = sl.grid.find(q => q.k === COACH.lday(Date.now())), gun = i => { const a = sl.grid.filter((q, j) => j % 7 === i && q.v != null).map(q => q.v); return a.length >= 3 ? saatDk(a.reduce((x, y) => x + y, 0) / a.length) : '–'; };
  const X = i => 25 + i % 7 * 50, Y = i => 17 + Math.floor(i / 7) * 34, bas = 'Bir aya dokun, o gecenin süresi burada yazar.';
  $('wReg').innerHTML = (G.sd == null ? empty('Düzen ölçüsü için son 60 günde en az ' + G.need + ' gece gerekiyor.', G.n, G.need) : oz('±' + num(G.sd), 'dk', '<b class="' + DUZENC[G.c] + '">' + DUZEN[G.c] + '</b><br>Gecelerin ortalamandan bu kadar sapıyor.' + (G.ch ? ' Önceki iki ayda ' + num(G.prev) + ' dakikaydı.' : ''))) +
    '<div class="aylar">' + ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(t => '<span>' + t + '</span>').join('') + '<svg viewBox="0 0 350 272" role="img" aria-label="Son sekiz haftanın geceleri: ' + D.length + ' gece ölçüldü, ' + D.filter(q => q.v < COACH.SLEEP_LOW).length + ' gece 6 saatin altında">' +
    sl.grid.map((q, i) => q.fut ? '' : q.v == null ? '<circle cx="' + X(i) + '" cy="' + Y(i) + '" r="2" fill="var(--ink-2)" fill-opacity=".5"/>' : ay(X(i), Y(i), 12, q.v)).join('') + (son && son.v != null ? '<circle cx="' + X(sl.grid.indexOf(son)) + '" cy="' + Y(sl.grid.indexOf(son)) + '" r="15" fill="none" stroke="var(--brand)" stroke-width="1.6"/>' : '') + '</svg>' + (D.length < 21 ? '' : [0, 1, 2, 3, 4, 5, 6].map(i => '<b>' + gun(i) + '</b>').join('')) + '</div>' +
    '<p class="sub" id="ayTxt" aria-live="polite">' + bas + '</p><div class="legend">' + ayL(8, '8 saat ve üstü') + ayL(7, '7 saat') + ayL(6, '6 saat') + ayL(5, '6 saatin altı') + (son && son.v != null ? '<span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="var(--brand)" stroke-width="2"/></svg>dün gece</span>' : '') + '</div>' +
    more('Nasıl okunur?', '<p>Her ay bir gece; sütunlar uyandığın gün, en alttaki sıra bu hafta, altındaki sayılar o günün ortalaması. Nokta: o gece ölçülmemiş.</p>' + (W ? '<p>Hafta sonuna uyandığın geceler ortalama ' + hm(W.we) + ', hafta içi ' + hm(W.wd) + ' (son 12 hafta). ' + (W.sig ? 'Fark ' + Math.round(Math.abs(W.d) * 60) + ' dakika; tesadüf olamayacak kadar belirgin.' : 'Aradaki fark tesadüf sınırları içinde.') + '</p>' : '') + '<p>±60 dakikaya kadar düzenli, 90 dakikaya kadar biraz oynak, üstü düzensiz sayılır. Sınıflar, yaşlı yetişkinleri beş yıl izleyen bir çalışmadan: ±120 dakikanın üstünde kalp hastalığı riski iki katından fazlaydı (Huang 2020). Tek hafta bu sayıyı güvenilir vermez; bu yüzden son 60 gün kullanılır.</p>');
  $('wReg').querySelector('svg').addEventListener('pointerdown', e => {
    const b = e.currentTarget.getBoundingClientRect(), c = Math.floor((e.clientX - b.left) / b.width * 7), r = Math.floor((e.clientY - b.top) / b.height * 8), q = sl.grid[Math.max(0, Math.min(7, r)) * 7 + Math.max(0, Math.min(6, c))];
    $('ayTxt').textContent = !q || q.fut ? bas : new Date(q.t).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long', weekday: 'long'}) + ': ' + (q.v == null ? 'ölçülmemiş.' : hm(q.v) + ' uyku.');
  });
  // koşunun bitiş saati
  const gece = N ? '<p>Koştuğun günlerin gecesi ortalama ' + hm(N.run) + ' (' + N.nRun + ' gece), koşmadığın günlerin gecesi ' + hm(N.rest) + ' (' + N.nRest + '). ' + (Math.abs(N.d) > N.ci ? 'Fark ' + Math.round(Math.abs(N.d) * 60) + ' dakika; tesadüf olamayacak kadar belirgin.' : 'Aradaki ' + Math.round(Math.abs(N.d) * 60) + ' dakikalık fark tesadüf sınırları içinde.') + '</p>' : '';
  if (E && E.bins) {
    const P = E.bins.map(b => b.n >= 4 ? b : null), ucs = P.flatMap(b => b ? [b.m - Math.min(b.ci, 45), b.m + Math.min(b.ci, 45)] : []), a = Math.min(-15, ...ucs), z = Math.max(15, ...ucs), H = v => 10 + (z - v) / (z - a) * 130, kes = v => Math.max(a, Math.min(z, v));
    const renk = b => b.m + b.ci < 0 ? ['var(--bad)', ' class="bad"'] : b.m - b.ci > 0 ? ['var(--good)', ' class="ok"'] : ['var(--data)', ''];
    const yok = Math.abs(E.b) < 1, saat = v => (v % 1 ? Math.floor(v) + ':30' : v + ':00'), ikili = (q, ad, f) => q ? '<p>' + ad + ': ' + saat(E.md) + ' ve sonrasında biten koşularda ' + f(q.late) + ', daha erken bitenlerde ' + f(q.early) + '. ' + (Math.abs(q.d) > q.ci ? 'Fark belirgin.' : 'Fark tesadüf sınırları içinde.') + '</p>' : '';
    $('wLate').innerHTML = oz(yok ? '0' : isa(E.b), 'dk', '<b class="' + (!E.sig ? '' : E.b < 0 ? 'bad' : 'ok') + '">koşun bir saat geç bitince uykun</b><br>' + (E.sig ? E.nE + ' akşam koşusundan; tesadüf olamayacak kadar belirgin.' : 'Belirgin bir etki değil, tesadüf sınırları içinde (' + E.nE + ' akşam koşusu).')) +
      '<div class="sut"><svg viewBox="0 0 400 150" role="img" aria-label="Koşunun bitiş saatine göre o gecenin uykusu, koşmadığın gecelerden farkı"><path d="M0 ' + f1(H(0)) + 'H400" stroke="var(--ink-2)" stroke-width="1.6" stroke-dasharray=".1 6" stroke-linecap="round"/>' + P.map((b, i) => { if (!b) return ''; const x = 40 + i * 80, c = renk(b)[0]; return '<path d="M' + x + ' ' + f1(H(kes(b.m - b.ci))) + 'V' + f1(H(kes(b.m + b.ci))) + '" stroke="' + c + '" stroke-opacity=".28" stroke-width="16" stroke-linecap="round"/><path d="M' + x + ' ' + f1(H(0)) + 'V' + f1(H(b.m)) + '" stroke="' + c + '" stroke-width="2"/><circle cx="' + x + '" cy="' + f1(H(b.m)) + '" r="6.5" fill="' + c + '" stroke="var(--zem)" stroke-width="2"/>'; }).join('') + '</svg>' +
      E.bins.map(b => '<span>' + b.name + '</span>').join('') + P.map(b => b ? '<b' + renk(b)[1] + '>' + (Math.abs(b.m) < .5 ? '0' : isa(b.m)) + '</b>' : '<b>–</b>').join('') + '</div><p class="sub">Koşunun bittiği saate göre o gecenin uykusu, dakika. Noktalı çizgi koşmadığın geceler; açık renkli şerit değerin güvenilir aralığı.</p>' +
      more('Öteki göstergeler', (ikili(E.rhr, 'Ertesi gün dinlenik nabzın', v => 'normalinden ' + isa(v, 1) + ' atım') + ikili(E.ss, 'Uyku puanın', v => num(v)) || '<p>Ertesi sabahların kaydı biriktikçe burada çıkacak.</p>') + (E.bL != null ? '<p>Koşunun ağırlığı: eşikte bir saatlik yük (100) başına uykun ' + isa(E.bL) + ' dakika; ' + (E.sigL ? 'belirgin.' : 'tesadüf sınırları içinde.') + '</p>' : '')) + (gece ? more('Koştuğun geceler', gece) : '') +
      more('Nasıl hesaplandı?', '<p>Koşudan sonraki gecenin uykusu, ±6 hafta içindeki koşusuz gecelerin ortalamasıyla karşılaştırıldı; hafta içi ile hafta sonu ayrı tutuldu. Saat başına etki yalnız 18:00\'den sonra biten koşulardan, koşunun yükü aynı anda hesaba katılarak bulundu. Kol saatin yatış saatini göndermediği için koşu yatışına göre değil, günün saatine göre sınıflandı.</p>');
  } else $('wLate').innerHTML = empty('En az 15 akşam koşusu ve o gecelerin uyku kaydı gerekiyor.', E ? E.nE : 0, 15) + (gece ? more('Koştuğun geceler', gece) : '');
  // uyku süresi → dinlenik nabız
  if (Q && Q.bins) {
    const P = Q.bins.filter(b => b.n >= 4), a = Math.min(-1, ...P.map(b => b.m - b.ci)), z = Math.max(1, ...P.map(b => b.m + b.ci)), L = v => ((v - a) / (z - a) * 92 + 4).toFixed(1), ters = Q.sig && Q.b > 0;
    $('wDose').innerHTML = oz(Math.abs(Q.b) < .05 ? '0' : isa(-Q.b, 1), 'atım', '<b class="' + (Q.sig && !ters ? 'warn' : '') + '">bir saat az uyuyunca dinlenik nabzın</b><br>' + (ters ? 'Beklenenin tersi yönde: başka bir etkenin izi olabilir, antrenör kullanmıyor.' : Q.sig ? Q.n + ' günden; tesadüf olamayacak kadar belirgin.' : 'Belirgin bir etki değil, tesadüf sınırları içinde (' + Q.n + ' gün).')) +
      '<div class="hft uc" style="--s:' + L(0) + '%">' + Q.bins.map(b => '<span>' + b.name + '</span>' + (b.n >= 4 ? '<div class="rng"><i style="left:' + L(b.m - b.ci) + '%;right:' + (100 - L(b.m + b.ci)).toFixed(1) + '%"></i><b style="left:' + L(b.m) + '%"></b></div><b class="r' + (b.m - b.ci > 0 ? ' bad' : '') + '">' + (Math.abs(b.m) < .05 ? '0' : isa(b.m, 1)) + '</b>' : '<div class="rng"></div><b class="r">–</b>')).join('') + '</div><p class="sub">O gece uyuduğun süreye göre ertesi günün dinlenik nabzı, atım. Noktalı çizgi ortalaman; şerit değerin güvenilir aralığı.</p>' +
      more('Nasıl hesaplandı?', '<p>Önceki iki günde koştuğun günler sayılmadı, çünkü koşu da nabzı yükseltir. Uyku da nabız da kendi yakın dönem ortalamandan sapma olarak alındı; mevsim ve form değişimi karışmasın diye. Ardışık günler birbirine benzediği için güven aralığı buna göre genişletildi (r = ' + num(Q.r, 2) + ', %95 aralık ' + num(Q.lo, 2) + ' ile ' + num(Q.hi, 2) + ').</p>' + (HS ? '<p>HRV: bir saat fazla uyuduğun gecelerde ' + (HS.sig ? '%' + num(Math.abs(HS.b), 1) + (HS.b > 0 ? ' yüksek.' : ' düşük.') : 'belirgin bir fark yok.') + '</p>' : ''));
  } else $('wDose').innerHTML = empty('Koşudan uzak en az 40 günün uykusu ve dinlenik nabzı gerekiyor.', Q ? Q.n : 0, 40);
}

/* ---------- ANTRENÖR ---------- */
function kSeparateSources() {
  if (st.runs.some(r=>r.incomplete)) {
    st.incompleteRuns = [...(st.incompleteRuns || []), ...st.runs.filter(r=>r.incomplete)];
    st.runs = st.runs.filter(r=>!r.incomplete);
  }
  const old = st.runs.filter(r => r.src === 'icu');
  if (old.length) {
    st.inactiveIcu = [...new Map([...(st.inactiveIcu || []), ...old].map(x=>[x.id,x])).values()];
    st.runs = st.runs.filter(r=>r.src !== 'icu');
  }
}
function renderAntrenor() {
  if (!A) return;
  A.wxFc = WX.slots; // takvim (Bugün kartı ve plan) hava tahminini buradan okur
  const w = COACH.coach(A), z = RM.hrZones(A.lthr);
  const best = w.kind==='rest'||w.kind==='done'?null:bestSlot(), S0 = st.runs[0] ? COACH.session(A, st.runs[0]) : null, last = S0 && S0.main; // bölünmüş koşu: ana kayıt ve toplam
  kRecord();
  safe(() => renderRec(w));
  $('today').innerHTML = '<span class="gun">Bugün</span><h1>' + esc(w.type) + '</h1><p>' + esc(w.text) + '</p><div class="chips"><span>Form ' + num(A.L.tsb) + '</span>' + (REC ? '<span' + (REC.level ? ' style="color:var(--' + (REC.level >= 2 ? 'bad' : 'caution') + ')"' : '') + '>Toparlanma ' + (REC.level >= 2 ? 'eksik' : REC.level ? 'orta' : REC.rhr?.fresh && REC.rhr.base != null && REC.sleep?.h!=null ? 'uyarı yok' : 'veri sınırlı') + '</span>' : '') + '<span>Kolay nabız ' + COACH.easyLo(A) + '–' + COACH.easyHi(A) + '</span>' + (best ? '<a href="#ruzgar">En uygun saat: ' + esc(hourLab(best.s)) + (best.rev ? ', ters yön' : '') + '</a>' : '') + '</div>' + more(w.kind === 'rest' ? 'Neden dinlenme?' : w.kind === 'done' ? 'Yarın ne var?' : 'Neden bu antrenman?', '<p class="why">' + esc(w.why) + '</p>');
  const nt = coachNote(); const pp = nt.paras; $('note').innerHTML = '<h3 data-ik="soz">Antrenörün notu ' + inf('note') + '</h3>' + '<div class="cn ses">' + pp.filter(x => x !== nt.side).map(x => '<p class="lead">' + esc(x) + '</p>').join('') + '</div>' + (nt.side ? more('Başka neler var?', '<p>' + esc(nt.side) + '</p>') : '');
  const ak = COACH.ask(A); // antrenörün sorusu, notun hemen altında; cevaplanınca o günün sonuna kadar cevap ve karşılığı görünür
  if (ak) $('note').insertAdjacentHTML('beforeend', '<div class="ask" data-ask="' + esc(ak.key) + '" data-f="' + ak.f + '"><p class="q" id="askQ">' + esc(ak.q) + '</p>' + (ak.say ? '<p class="me">' + esc(ak.opts.find(o => o[0] === ak.a)?.[1] || ak.a + ' puan') + '<button type="button" data-ans="">Değiştir</button></p><p class="lead" role="status">' + esc(ak.say) + '</p>' : '<div class="opts" role="group" aria-labelledby="askQ">' + ak.opts.map(o => '<button type="button" data-ans="' + o[0] + '">' + esc(o[1]) + '</button>').join('') + '</div>') + '</div>');
  $('today').insertAdjacentHTML('beforeend', kJournal(null) + (last && !ak && !S.journal?.['run' + last.id]?.effort ? '<a class="btn" href="#kosu/' + esc(last.id) + '">Son koşuna efor ekle</a>' : ''));
  $('lastRun').hidden = !last;
  if (last) { const c = COACH.classify(last, A), hr = S0.hr; $('lastRun').innerHTML = '<a class="sonk" href="#kosu/' + esc(last.id) + '"><div class="bas"><h3 data-ik="kosu">Son koşun</h3><span>' + esc(new Date(last.t).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long', weekday: 'long'})) + '</span></div><svg class="rota" role="img" aria-label="Koşunun rotası, nabız yükseldikçe çizgi ısınıyor"></svg><div class="vitals six">' +
    [[num(S0.dist / 1000, 2), 'km'], [F(S0.time / S0.dist * 1000), '/km'], [hr ? Math.round(hr) : '–', 'nabız']].map(([v, l]) => '<div><div class="n">' + v + '</div><span>' + l + '</span></div>').join('') + '</div><div class="row">' + chip(c) + '<span class="git">' + (S0.runs.length > 1 ? S0.runs.length + ' kayıt birlikte, incele' : 'İncele') + '</span></div></a>'; rotaIz($('lastRun').querySelector('.rota'), last.id); }
  // haftalık plan
  const WP = COACH.weekPlan(A), CAL = COACH.calendar(A, WP);
  const calDow = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'], calToday = CAL.days[0] ? CAL.days[0].d : null;
  // satırlar gün sırasıyla: yapılanlar, sonra takvimdeki gününe göre, sonra sığmayanlar
  const pDay = (s, i) => s.done ? COACH.lday(s.done.t) : (CAL.days.find(x => x.si === i && !s.opt) || {d: 1e9}).d;
  // sıradaki tekrarlı antrenmanın temposu çizilir (haftada en çok bir tane)
  const nq = WP.ses.findIndex(s => !s.done && !s.opt && s.dose);
  $('plan').innerHTML = (WP.deload ? '<p class="sub">Hafifletme haftası: dört haftadır planı tam koştun. Koşu sayısı aynı, koşular yaklaşık dörtte bir daha kısa.</p>' : '') + COACH.planView(WP, w).map((s, i) => [pDay(s, i), i, s]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([, i, s]) => {
    const cd = !s.done && !s.opt ? CAL.days.find(x => x.si === i) : null;
    const sk = !s.done && !s.opt ? CAL.skip.find(x => x.si === i) : null;
    const isNow = !s.done && i === w.ses;
    // tek satır başlık: ne, hangi gün; altında ne yapılacağı
    const when = s.done ? '✓ ' + new Date(COACH.dayStart(s.done.t)).toLocaleDateString('tr-TR', {weekday: 'long'}) + ', ' + num(s.done.dist / 1000, 1) + ' km' : (isNow || cd && cd.d === calToday ? 'Bugün' : cd ? calDow[cd.dow] : sk ? 'bu hafta sığmadı' : '') + (cd ? ', ' + String(cd.at).padStart(2, '0') + ':00 civarı' : '');
    const sub = cd ? (isNow && w.cut ? '' : cd.why) : sk ? sk.why : '';
    return '<div class="plan' + (s.done || s.opt || sk ? ' done' : '') + (isNow ? ' now' : '') + '"><div class="ph"><b>' + esc(s.name) + '</b><span>' + esc(when) + '</span></div>' + (s.done ? '' : '<div>' + (isNow && !w.cut || sk ? '' : esc(s.text)) + (nq === i ? temIz(s, WP.ses[i].dose) : '') + (sub ? '<p class="sub">' + esc(sub) + '</p>' : '') + '</div>') + '</div>';
  }).join('') + (WP.lim.hard ? '' : '<p class="sub">Bu hafta önce kolay: ' + esc(WP.lim.why.join('; ')) + '.</p>') + '<p class="sub">Hedef haftada ' + WP.n + ' koşu, toplam ' + num(WP.targetKm, WP.targetKm % 1 ? 1 : 0) + ' km.' + (!WP.k4 ? ' Bu bir başlangıç önerisi.' : ' Olağan haftan ' + num(WP.k4, 1) + ' km' + (WP.targetKm > WP.k4 + Math.min(WP.k4 * 0.2, 2.5) + 0.5 ? '; koşular çok kısalmasın diye toplam bunun üstünde.' : '.')) + (WP.doneKm ? ' Bu hafta ' + num(WP.doneKm, 1) + ' km koştun.' : '') + ' Koşu sayısını Ayarlar\'dan değiştirebilirsin.</p>';
  safe(renderGoal, renderDetr, renderWeek);
  // gözlemler: önem sırasına göre ilk 4, kalanlar açılır listede; antrenörün notunun bugün anlattığı konular tekrar edilmez
  const NK = {Yük: 'Yük oranı', Gelişim: 'Kolay tempo', VDOT: 'VDOT'}, told = nt.said.map(k => NK[k] || k);
  const ins = COACH.insights(A, A30).filter(i => !told.includes(i.k)), row = i => '<div class="ins"><b>' + esc(i.k) + '</b><p>' + esc(i.t) + '</p></div>';
  $('ins').innerHTML = ins.slice(0, 4).map(row).join('') + (ins.length > 4 ? more('Diğer gözlemler (' + (ins.length - 4) + ')', ins.slice(4).map(row).join('')) : '');
}
// Son koşunun rotası: yalnız biçim (harita yok); nabız yükseldikçe iz soğuktan sıcağa döner
const isi = z => { const q = Math.round(Math.max(0, Math.min(3.99, z)) * 4) / 4, i = Math.min(3, Math.floor(q)); return 'color-mix(in oklab,' + ZCOL[i + 1] + ' ' + (q - i) * 100 + '%,' + ZCOL[i] + ')'; };
function rotaIz(svg, id) {
  const p = decoded(id), W = svg.clientWidth || 342; if (!p || p.length < 3) return svg.remove();
  const c = Math.cos(p[0][0] * Math.PI / 180), q = p.filter((_, i) => i % Math.ceil(p.length / 140) === 0 || i === p.length - 1).map(a => [a[1] * c, -a[0]]), mn = i => Math.min(...q.map(a => a[i])), mx = i => Math.max(...q.map(a => a[i]));
  const x0 = mn(0), y0 = mn(1), w = mx(0) - x0 || 1e-9, h = mx(1) - y0, k = Math.min((W - 28) / w, 210 / (h || 1e-9)), H = h * k + 28, dx = (W - w * k) / 2, P = q.map(a => [dx + (a[0] - x0) * k, 14 + (a[1] - y0) * k]);
  const hs = (st.dec || {})[id]?.hs?.filter(x => x > 40), Z = RM.hrZones(A.lthr), zn = v => { const i = Z.findIndex(z => v <= z.hi + .5), z = Z[i < 0 ? Z.length - 1 : i]; return i < 0 ? 4 : i + (v - z.lo) / (z.hi - z.lo + 1); };
  // aynı ısıdaki parçalar tek çizgi: hem az öğe hem kesiksiz ışık
  const L = []; for (let i = 1; i < P.length; i++) { const v = hs?.length > 4 && hs[Math.round(i / P.length * (hs.length - 1))], col = v ? isi(zn(v)) : 'var(--data)', l = L[L.length - 1]; if (l && l.c === col) l.p.push(P[i]); else L.push({c: col, p: [P[i - 1], P[i]]}); }
  const seg = (sw, o) => L.map(l => '<path d="M' + l.p.map(a => a.map(f1).join(' ')).join('L') + '" fill="none" stroke="' + l.c + '" stroke-width="' + sw + '" stroke-opacity="' + o + '" stroke-linecap="round" stroke-linejoin="round"/>').join('');
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + f1(H)); svg.style.height = f1(H) + 'px';
  svg.innerHTML = '<g filter="url(#pus)" opacity=".7">' + seg(7, .8) + '</g><g filter="url(#pus2)">' + seg(3.6, .8) + '</g>' + seg(1.8, 1) + '<circle cx="' + f1(P[0][0]) + '" cy="' + f1(P[0][1]) + '" r="3.4" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.5"/>' + nur(...P[P.length - 1], 18, 'nur', 2.4);
}
// Tekrarlı antrenmanın temposu: ısınma, tekrarlar, aralar, soğuma (COACH.fitSession ile aynı süreler: 10 dk, 2 dk ara, 8 dk)
function temIz(s, d) {
  const n = d.count, t = (d.minutes - 18 - 2 * (n - 1)) / n, u = 342 / d.minutes, pace = (s.text.match(/(\d:\d\d)\/km/) || [])[1] || '', ad = s.k === 'spd' ? '1 km' : num(t) + ' dk';
  const S = [[10, 92]]; for (let i = 0; i < n; i++) { if (i) S.push([2, 104]); S.push([t, 36]); } S.push([8, 96]);
  let x = 0; const p = []; S.forEach(([m, y], i) => { const g = Math.min(8, m * u * .24); p.push([x + (i ? g : 0), y], [x + m * u - (i < S.length - 1 ? g : 0), y]); x += m * u; });
  const c = p.slice(1).map((b, i) => { const a = p[i], m = f1((a[0] + b[0]) / 2); return i % 2 ? 'C' + m + ' ' + a[1] + ' ' + m + ' ' + b[1] + ' ' + f1(b[0]) + ' ' + b[1] : 'L' + f1(b[0]) + ' ' + b[1]; }).join(''), line = 'M' + f1(p[0][0]) + ' ' + p[0][1] + c, mid = (10 + (d.minutes - 18) / 2) * u;
  return '<svg class="tem" viewBox="0 0 342 140" role="img" aria-label="' + esc('10 dakika ısınma, ' + n + ' kez ' + ad.replace('dk', 'dakika') + (pace ? ', kilometresi ' + pace : '') + ', arada 2 dakika yavaş, 8 dakika soğuma') + '"><path d="' + line + 'V118H0Z" fill="url(#temA)"/>' + iz(line, 'url(#temC)', 2) +
    (pace ? '<text class="t" x="' + f1(mid) + '" y="16">' + pace + '/km</text>' : '') + '<text x="0" y="136" style="text-anchor:start">10 dk ısınma</text><text x="' + f1(mid) + '" y="136">' + n + ' × ' + ad + '</text><text x="342" y="136" style="text-anchor:end">8 dk soğuma</text></svg>';
}
function gauge(tsb) {
  // −40…+30 aralığı: yüklenme / verimli / nötr / taze / form kaybı (Coggan)
  const lo = -40, hi = 30, a = v => Math.PI * (1 - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)), R = 104, g = 1.1, P = v => [Math.cos(a(v)) * R, -Math.sin(a(v)) * R].map(f1).join(' ');
  const zones = [[-40, -30, 'var(--bad)'], [-30, -10, 'var(--caution)'], [-10, 5, 'var(--ink-2)'], [5, 25, 'var(--good)'], [25, 30, 'var(--caution)']]; // 10.3 renk = anlam
  const lab = tsb < -30 ? 'Aşırı yük' : tsb < -10 ? 'Gelişim bölgesi' : tsb < 5 ? 'Dengede' : tsb < 25 ? 'Taze, yarışa hazır' : 'Form kaybı riski', at = zones.find(z => tsb < z[1]) || zones[4], ang = 180 - a(tsb) * 180 / Math.PI;
  $('gauge').innerHTML = zones.map(z => { const d = 'M' + P(z[0] + g) + 'A' + R + ' ' + R + ' 0 0 1 ' + P(z[1] - g); return z === at ? iz(d, z[2], 3) : '<path d="' + d + '" fill="none" stroke="' + z[2] + '" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>'; }).join('') +
    '<g id="ndl" style="transform:rotate(' + (reduce ? ang : 0) + 'deg);transition:transform 1.3s cubic-bezier(.3,1.2,.5,1)">' + nur(-R, 0, 24, 'nur', 4) + '</g><text class="n" y="-26" text-anchor="middle">' + num(tsb) + '</text><text y="-2" text-anchor="middle">' + esc(lab) + '</text>';
  // 5.7 renk dilimlerinin anlamı (aralıklar form puanı)
  const zl = [['Aşırı yük', '−30 altı'], ['Gelişim', '−30…−10'], ['Dengede', '−10…+5'], ['Taze', '+5…+25'], ['Form kaybı', '+25 üstü']];
  if ($('gaugeLeg')) $('gaugeLeg').innerHTML = zones.map((z, i) => '<span><i style="background:' + z[2] + '"></i>' + zl[i][0] + ' ' + zl[i][1] + '</span>').join('');
  if (!reduce) requestAnimationFrame(() => requestAnimationFrame(() => { const n = $('ndl'); if (n) n.style.transform = 'rotate(' + ang + 'deg)'; }));
}

/* ---------- hedef yarış ---------- */
$('gD').value = S.goalD || ''; $('gT').value = S.goalT || '';
for (const id of ['gD', 'gT']) $(id).addEventListener('change', () => { S.goalD = $('gD').value; S.goalT = $('gT').value; LS.set('kl.set', S); recompute(); });
function renderGoal() {
  const box = $('goal'); if (!A) return;
  const d = +S.goalD, t = S.goalT ? new Date(S.goalT + 'T09:00:00+03:00').getTime() : null;
  if (!d || !t) { box.innerHTML = '<p class="mute">Bir yarış mesafesi ve tarih seç; bugünkü formundan başlayan haftalık plan çıkarayım.</p>'; return; }
  const p = COACH.racePlan(A, d, t);
  if(COACH.contextOf(A).goal?.left===0){box.textContent='Bugün yarış günün. Ek antrenman yok.';return;} if (!p) { box.innerHTML = '<p class="mute">Tarih 1–30 hafta arasında olmalı.</p>'; return; }
  const wk = w => '<div class="gw' + (w.i === 1 ? ' now' : '') + '"><div class="gh"><b>' + w.i + '. hafta</b><span class="kind" style="--k:' + ({Baz: 'var(--ph-base)', 'Gelişim': 'var(--ph-build)', Zirve: 'var(--ph-peak)', Azaltma: 'var(--ph-taper)'})[w.ph] + '">' + w.ph + '</span><span class="mute">' + dshort(w.t) + '</span></div><div class="rm"><b>' + num(w.targetKm,1) + ' km</b><span>' + w.sessions + ' koşu</span>' + (w.long ? '<span>uzun ' + num(w.long, w.long % 1 ? 1 : 0) + ' km</span>' : '') + '</div><p>' + esc(w.key) + '</p></div>';
  box.innerHTML = '<p><b>' + esc(p.nm[0].toLocaleUpperCase('tr') + p.nm.slice(1)) + '</b>, ' + p.days + ' gün sonra. ' + (p.pred > 0 && COACH.raceEvidence(A,d).supported ? 'Tahminin <b>' + fmtT(p.pred) + '</b> (' + F(p.pred / d * 1000) + '/km).' : 'Süre ve tempo tahmini için geçerli bir efor kaydı gerekiyor.') + ' Plan haftalık ~' + num(p.k0, p.k0 % 1 ? 1 : 0) + ' km\'den (son 4 haftanın ortalaması ve yarış dönemine göre üst sınır) ve haftada ' + p.weeks[0].sessions + ' koşuyla başlıyor; koşu sayısı Ayarlar\'da.</p>' + p.weeks.slice(0, 2).map(wk).join('') + (p.W > 2 ? more('Tüm haftalar (' + p.W + ')', p.weeks.slice(2).map(wk).join('')) : '');
  const ctx=COACH.contextOf(A), hist=(LS.get('kl.cm',{}).plans||[]).filter(q=>q.id===S.goalT+'/'+S.goalD && q.ws<COACH.weekStart(A.now));
  box.insertAdjacentHTML('beforeend','<p class="sub">'+esc(COACH.raceEvidence(A,d,BT??=COACH.backtest(dataD(),S,A)).text)+'</p>'+(hist.length?more('Önceki haftaların ilk planı',hist.map(q=>'<p>'+dshort(q.ws)+' · '+num(q.km,1)+' km. '+esc(q.rows.join(' '))+'</p>').join('')):''));
  
}

/* ---------- ara verme (detraining) ---------- */
// Literatür eğrileri COACH.LIT (Coyle 1984, 1986); kişisel etki COACH.detraining (aradan sonra aynı tempodaki nabız farkı)
const DSTAGE = [[2, 'Uyumların tam', 'Kısa bir ara: dinlenme bile faydalı.'], [6, 'Plazma hacmi azalıyor', 'Kanın sıvı kısmı ilk günlerde düşmeye başladı; nabız aynı tempoda biraz yükselir.'],
  [13, 'Kalp yükü artıyor', 'Atım hacmi düştükçe kalp aynı işi daha hızlı atarak yapıyor.'], [27, 'VO2max geriliyor', 'Plazma kaybı oturdu, aerobik kapasite ve kas enzimleri düşüyor.'], [1e9, 'Uzun ara', 'Kazanımların önemli kısmı gidiyor; dönüş kademeli olmalı.']];
function renderDetr() {
  const box = $('detr'); if (!box || !A || !A.runs.length) return;
  box.setAttribute('aria-label','Ara sonrası tahminler');
  const L = COACH.LIT, last = A.runs[A.runs.length - 1], d0 = COACH.dayStart(Date.now());
  const g = Math.max(0, Math.round((d0 - COACH.dayStart(last.t)) / DAY)), D = COACH.detraining(A), hrE = 0.875 * A.lthr;
  const stg = DSTAGE.find(s => g <= s[0]);
  // son 12 hafta takvimi (pazartesi başlar), km'ye göre büyüyen ışık
  const w0 = new Date(COACH.weekStart(+d0)); w0.setDate(w0.getDate() - 11 * 7);
  const km = new Map(), rid = new Map(); for (const r of A.runs) { const k = COACH.dayStart(r.t); km.set(k, (km.get(k) || 0) + r.dist / 1000); if (!rid.has(k) || !A.part?.[r.id]) rid.set(k, r.id); }
  // en uzun ara: iki koşu günü arasındaki gün farkı (ara verme kartının "N gün ara"sıyla aynı tanım), son 12 haftada; süren ara da sayılır
  const rd = [...km.keys()].sort((a, b) => a - b); let gMax = g;
  for (let i = 1; i < rd.length; i++) if (rd[i] >= +w0) gMax = Math.max(gMax, Math.round((rd[i] - rd[i - 1]) / DAY));
  let cal = '';
  for (let i = 0; i < 84; i++) { const t = new Date(w0); t.setDate(t.getDate() + i); const k = t.getTime(), v = km.get(k) || 0, fut = k > +d0;
    cal += '<' + (v ? 'a href="#kosu/' + esc(rid.get(k)) + '"' : 'i') + ' class="' + (fut ? 'fut' : v >= 10 ? 'k3' : v >= 6 ? 'k2' : v ? 'k1' : '') + (k === +d0 ? ' now' : '') + '" title="' + esc(dshort(k) + (v ? ', ' + num(v, 1) + ' km' : '')) + '"></' + (v ? 'a' : 'i') + '>'; }
  // ay adları: ayın ilk haftasının sütununda; ilk sütun yalnız sonraki ay hemen yanında değilse
  const mon = Array.from({length: 12}, (_, w) => { const t = new Date(w0); t.setDate(t.getDate() + w * 7 + 6); return t; }), mTx = mon.map((t, w) => !w || t.getMonth() !== mon[w - 1].getMonth() ? t.toLocaleDateString('tr-TR', {month: 'short'}) : ''); if (mTx[1]) mTx[0] = '';
  const bar = (n, v, mx, t) => '<div class="dbar"><span>' + n + '</span><b>' + t + '</b><div class="zb"><i style="left:0;width:0;background:var(--data)" data-w="' + Math.min(100, Math.abs(v) / mx * 100).toFixed(1) + '"></i></div></div>';
  const pv = L.pv(g), hr = L.hr(g), vo = L.vo2(g), en = L.enz(g);
  // nabız satırı: verin yeterliyse senin etkin (model beklentisinin kullandığı değer), değilse literatür
  const G = COACH.gapEff(A, Date.now()), me = D && g <= D.maxGap ? G.off : null;
  let h = '<div class="calw"><div class="calm">' + mTx.map(t => '<span>' + t + '</span>').join('') + '</div><div class="cald">' + ['Pzt', '', 'Çar', '', 'Cum', '', 'Paz'].map(t => '<span>' + t + '</span>').join('') + '</div><div class="cal">' + cal + '</div></div><p class="calk">12 haftada en uzun ara ' + gMax + ' gün. Koştuğun güne dokununca o koşu açılır.</p>' +
    '<div class="legend"><span><i class="kk" style="background:var(--edge)"></i>koşu yok</span><span><i class="kk" style="background:var(--data);transform:scale(.6)"></i>6 km altı</span><span><i class="kk" style="background:var(--data);transform:scale(.8)"></i>6–10 km</span><span><i class="kk" style="background:var(--data)"></i>10 km ve üstü</span></div>' + // 5.7 takvimin renk anlamı
    '';
  h = oz(g, 'gün ara', '<b>' + esc(stg[1]) + '</b><br>' + esc(stg[2])) + h +
    bar('Plazma hacmi', pv, 0.12, '−%' + num(-pv * 100, 1)) + (me != null ? bar('Aynı tempoda nabız, sende', me / hrE, 0.11, Math.abs(me) < 0.5 ? 'değişmiyor' : (me > 0 ? '+' : '−') + num(Math.abs(me), 1) + ' atım') : bar('Aynı tempoda nabız', hr, 0.11, '+' + Math.round(hr * hrE) + ' atım')) + bar('VO2max', vo, 0.16, '−%' + num(-vo * 100, 1)) + bar('Kas enzimleri', en, 1, '−%' + Math.round(-en * 100));
  // kişisel karşılaştırma: ara gruplarına göre aradan sonraki koşuda nabız farkı, sen ve literatür yan yana
  // fark tipik araya göre (sende önceki koşuların ortalaması, literatürde tipik aradaki etki): tipik aradan kısa aralarda eksi çıkar, 0 değil
  const h0 = h; h = '<p class="sub">Aradan sonraki koşuda nabzın, aynı tempoda, kaç atım farklı? ' + (D ? 'Kıyas tipik aran (' + D.gMed + ' gün): ondan kısa aradan sonra eksi (daha düşük), uzun aradan sonra artı çıkar. Bütün geçmişinden ' + D.pts.length + ' koşu.' : '') + '</p>';
  if (!D) h += empty('Veri birikiyor: nabız kayıtlı en az 15 koşu gerekiyor.', nHr(), 15);
  else {
    const rows = D.B.map(q => ({lab: q.b > 900 ? q.a + '+ gün' : q.a + '–' + q.b + ' gün', me: q.n >= 2 ? q.d : null, n: q.n, lit: D.lit(Math.sqrt(q.a * Math.min(q.b, 42))), now: g >= q.a && g <= q.b}));
    const mx = Math.max(8, ...rows.map(r => Math.max(Math.abs(r.me || 0), Math.abs(r.lit)))), z0 = 30, P = v => z0 + v / mx * (v >= 0 ? 100 - z0 : z0); // sıfır %30'da
    const hb = (v, c) => v == null ? '' : '<i class="' + c + '" style="left:' + Math.min(P(0), P(v)).toFixed(1) + '%;width:0" data-w="' + Math.abs(P(v) - P(0)).toFixed(1) + '"></i>';
    const sg = v => { if (v == null) return '–'; const q = Math.round(v * 10) / 10; return (q > 0 ? '+' : q < 0 ? '−' : '') + num(Math.abs(q), 1); };
    h += '<div class="legend"><span><i class="me"></i>Sen</span><span><i class="lit"></i>Literatür</span></div>' + rows.map(r => '<div class="cmp' + (r.now ? ' now' : '') + '"><div class="cl"><b>' + r.lab + '</b><span>' + (r.now ? 'şu an' : r.n + ' koşu') + '</span></div><div class="cb"><em style="left:' + z0 + '%"></em>' + hb(r.me, 'me') + hb(r.lit, 'lit') + '</div><div class="cv"><b>' + sg(r.me) + '</b><span>' + sg(r.lit) + '</span></div></div>').join('');
    const g14 = Math.max(14, D.gMed + 7), p14 = D.pers(g14), l14 = D.lit(g14), ratio = l14 > 0 ? p14 / l14 : null;
    h += '<p class="verdict">' + (!D.sig ? 'Senin verinde ara etkisi henüz belirgin değil. Kişisel model, koşu raporundaki beklenen nabza bu yüzden literatürün öngördüğünü değil, verinin desteklediği kadarını ekliyor' + (me == null || Math.abs(me) < 0.5 ? '; şu an bu neredeyse sıfır.' : ': şu an ' + (me > 0 ? '+' : '−') + num(Math.abs(me), 1) + ' atım.') : (ratio != null && ratio < 0.6 ? 'Aradan literatürün beklediğinden az etkileniyorsun (' + (ratio < 0.4 ? 'üçte biri kadar' : 'yarısı kadar') + ').' : ratio != null && ratio > 1.4 ? 'Aradan beklenenden fazla etkileniyorsun: kısa ama sık koşular sende çok değerli.' : 'Senin verin literatürle uyumlu.') + ' Koşu raporundaki beklenen nabız bu kişisel etkiyi kullanıyor.') + '</p>' +
      more('Nasıl hesaplandı?', '<p>' + D.pts.length + ' koşunun her birinde nabzı, aynı hız' + (D.fitT ? ' ve sıcaklıkta' : 'ta') + ' beklenen değerle ve aradan önceki son koşularınla kıyasladım. Bütün geçmişinde iki koşun arası genelde ' + D.gMed + ' gün (ortanca); ara ikiye katlandıkça nabzın <b>' + sg(D.perDbl) + ' atım</b> değişiyor (belirsizlik ±' + num(D.se * Math.LN2, 1) + '). ' + g14 + ' günlük arada senin eğrin ' + sg(p14) + ', literatür ' + sg(l14) + ' atım öngörüyor. Eğri ne kadar belirsizse beklenen nabza o kadar az yansır: şu an etkinin %' + Math.round(G.k * 100) + ' kadarı kullanılıyor.</p><p class="mute">Literatür değerleri senin tipik aranla (' + D.gMed + ' gün) kıyaslanarak verildi; düşük hacimli koşucularda plazma kazanımı da kaybı da küçüktür. En uzun ölçülmüş aran ' + D.maxGap + ' gün, ötesi tahmin.</p>');
  }
  const kiyas = more('Senin verin ve literatür', h); h = h0;
  // antrenör notu: kısa hâli görünür, ayrıntısı açılır bölümde
  h += '<div class="cn">' + cn(g >= 10 ? g + ' gündür ara veriyorsun; koşmadığın her gün etki büyür. İlk koşuyu kolay tut, tempoya değil nabza göre koş.' : 'Bu kadar arada kayıp önemsiz; plandaki günde koşman yeterli.') + '</div>' +
    kiyas + more('Ara uzayınca vücutta ne olur?', '<p><b>İlk 2 hafta:</b> antrenmanla kazandığın fazla kan plazması geri gider (14 günde ~%5); kalp her atımda daha az kan pompalar, aynı tempoda nabız ~10 atım yükselir (Houmard 1992).</p><p><b>2–4 hafta:</b> plazma ~%12, atım hacmi ~%12 düşer, nabız ~%11 artar (Coyle 1986).</p><p><b>3. haftadan sonra:</b> VO2max (8 haftada ~%16) ve kas enzimleri (yarı ömrü ~12 gün) geriler (Coyle 1984).</p><p><b>İyi haber:</b> plazma birkaç antrenmanda geri gelir (Convertino 1991); yoğunluk korunursa sıklık azalsa da VO2max haftalarca korunur (Hickson 1981, 1985). Yoğun bir haftada 20–30 dakikalık tek bir kolay koşu bile arayı böler ve kaybı küçültür.</p>');
  // antrenörün kullandığı kuralla aynı (COACH.limits)
  const R = [[9, 'Plana kaldığın yerden devam.'], [14, 'İlk koşu kolay, sonra plana dönüş.'], [28, 'İlk 3 koşu kolay; uzun ve sert koşu ondan sonra.'], [1e9, 'İlk 5 koşu kolay; önce koşu sayısı, sonra mesafe, en son hız.']];
  h += more('Dönüş rehberi', '<table><tr><th>Ara</th><th>Ne yap</th></tr>' + R.map(([m, t], i) => '<tr' + (g <= m && (i === 0 || g > R[i - 1][0]) ? ' class="hl"' : '') + '><td style="white-space:nowrap">' + (i === 0 ? '9 güne kadar' : i === 3 ? '4 haftadan uzun' : (R[i - 1][0] + 1) + '–' + m + ' gün') + '</td><td>' + t + '</td></tr>').join('') + '</table><p class="mute">Antrenör dönüşte bu tabloyu uygular. Genel bir antrenörlük kuralıdır; kontrollü bir deneyden gelmez.</p>');
  box.innerHTML = '<h3 data-ik="ara">Ara verme etkisi ' + inf('detr') + '</h3>' + h;
  bars(box);
}
// Bu hafta: koşu sayısı ve km, son 4 haftaya göre makul hedefle (haftalık artış ≤ %10)
function renderWeek() {
  const box = $('week'); if (!box || !A) return;
  const d0 = new Date(COACH.dayStart(Date.now())); const ws = COACH.weekStart(Date.now()), left = 7 - (+d0 - ws) / DAY;
  const wr = A.runs.filter(r => COACH.dayStart(r.t) >= ws), km = wr.reduce((s, r) => s + r.dist, 0) / 1000;
  const nS = wr.filter(r => !A.part?.[r.id]).length, P = COACH.weekPlan(A), tKm = P.targetKm, tN = P.n; // bölünmüş koşu tek sayılır
  // haftalık plan kartıyla aynı hedef
  const olc = (v, mx, lab, sub) => '<div><div class="n">' + lab + '</div><span>' + sub + '</span><div class="zb izb" style="--c:' + (v >= mx ? 'var(--good)' : 'var(--data)') + '"><i style="width:' + Math.min(100, v / mx * 100).toFixed(1) + '%"></i></div></div>';
  // gün şeridi: koşulan gün karşı kıyıda yanan ışık (koşuya gider), takvimin koyduğu gün boş halka
  const V = COACH.planView(P, COACH.coach(A)), CAL = COACH.calendar(A, P), d0L = COACH.lday(ws + 12 * 36e5), today = COACH.lday(Date.now());
  const gun = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((n, i) => {
    const d = d0L + i, rs = wr.filter(r => COACH.lday(r.t) === d), m = rs.length ? rs.reduce((a, r) => r.time > a.time ? r : a) : null, k = m && COACH.classify(m, A), c = m ? null : CAL.days.find(x => x.d === d && x.si != null), s = c && V[c.si];
    const v = m ? rs.reduce((t, r) => t + r.dist, 0) / 1000 : s ? s.km : null, kd = m ? k.k : s && s.k, nm = m ? k.name : s && s.name, tx = v == null ? '–' : num(v, v < 10 ? 1 : 0);
    return {n, d, m, s, v, tx, nm, c: KCOL[kd] || 'var(--ink-2)'}; }), mx = Math.max(12, ...gun.map(g => g.v || 0));
  const isik = (g, i) => { const X = 23, Y = 18, b = (g.v || 0) / mx * 96, y = k => f1(Y + b * k); // yansıma aşağı indikçe genişleyip söner
    const yol = (w, k) => 'M' + (X - 1) + ' ' + Y + 'C' + (X - w * .5) + ' ' + y(k * .35) + ' ' + (X - w) + ' ' + y(k * .7) + ' ' + (X - w) + ' ' + y(k) + 'H' + (X + w) + 'C' + (X + w) + ' ' + y(k * .7) + ' ' + (X + w * .5) + ' ' + y(k * .35) + ' ' + (X + 1) + ' ' + Y + 'Z';
    if (g.v == null) return '<circle cx="23" cy="18.5" r="' + (g.d === today ? 3 : 1.8) + '" fill="var(--' + (g.d === today ? 'ink' : 'ink-2') + ')"/>';
    if (!g.m) return '<path d="M23 25V' + y(1) + '" stroke="' + g.c + '" stroke-width="1.6" stroke-linecap="round" stroke-dasharray=".1 5" opacity=".7"/><circle cx="23" cy="18.5" r="4.5" fill="var(--zem)" stroke="' + g.c + '" stroke-width="1.6"/>';
    return '<defs><linearGradient id="yk' + i + '" x1="0" x2="0" y1="0" y2="1"><stop stop-color="' + g.c + '" stop-opacity=".95"/><stop offset=".5" stop-color="' + g.c + '" stop-opacity=".42"/><stop offset="1" stop-color="' + g.c + '" stop-opacity="0"/></linearGradient></defs><path d="' + yol(13, 1.05) + '" fill="url(#yk' + i + ')" filter="url(#kpus)" opacity=".75"/><path d="' + yol(6.5, 1) + '" fill="url(#yk' + i + ')" filter="url(#kpus2)"/><path d="' + yol(1.6, .62) + '" fill="url(#yk' + i + ')"/><circle cx="23" cy="18.5" r="7" fill="' + g.c + '" filter="url(#kpus2)"/><circle cx="23" cy="18.5" r="2.7" fill="var(--cek)"/>'; };
  const strip = '<div class="wk">' + gun.map((g, i) => '<' + (g.m ? 'a href="#kosu/' + esc(g.m.id) + '"' : 'div') + ' class="' + (g.m ? 'did' : g.s ? 'pl' : '') + (g.d === today ? ' now' : '') + '" aria-label="' + esc(g.n + (g.v == null ? ': koşu yok' : ': ' + g.tx + ' km ' + g.nm + (g.m ? ', koşuldu' : ', planlanan'))) + '"><b>' + g.tx + '</b><svg viewBox="0 0 46 122" aria-hidden="true">' + isik(g, i) + '</svg><span>' + (g.d === today ? 'Bugün' : g.n) + '</span></' + (g.m ? 'a' : 'div') + '>').join('') + '</div><p class="sub">Yanan ışık koştuğun gün, halka planlanan. Sayılar km; ışık uzadıkça koşu uzun, renk ısındıkça sert.</p>';
  box.innerHTML = '<div class="olc">' + olc(nS, tN, nS + '<small> / ' + tN + '</small>', 'koşu') + olc(km, tKm, num(km, km ? 1 : 0) + '<small> / ' + num(tKm, tKm % 1 ? 1 : 0) + '</small>', 'km') + '</div>' + strip + '<p class="sub">' + (geceYarisi(Date.now()) ? 'Pazara kadar ' + left + ' gün var, bu gece dahil: uyumadan koşarsan önceki güne sayılır.' : left === 1 ? 'Bugün haftanın son günü.' : 'Pazara kadar ' + left + ' gün var, bugün dahil.') + (nS >= tN ? ' Koşu hedefi tamam!' : '') + '</p>';
}
// Monotonluk (Foster 1998): haftalık zorlanma çubukları + bu haftanın monotonluğu
function renderMono() {
  const M = COACH.monotony(A), w = M[M.length - 1], valid = M.slice(0,-1).filter(x=>x.strain!=null), avg = valid.length ? valid.reduce((s,x)=>s+x.strain,0)/valid.length : null;
  chart('chMono', M.filter(x=>x.strain!=null).map(x => ({x: x.t, y: Math.round(x.strain)})), {type: 'bar', cop: true, barCol: p => p.x === w.t ? 'var(--brand)' : 'var(--data)', y0: 0, yf: v => num(v), xf: t => dshort(t - 6 * DAY) + '–' + dshort(t), unit: 'zorlanma'});
  const hi = w.mono != null && w.mono > 2, sp = avg > 0 && w.strain > 1.5 * avg;
  $('monoTxt').innerHTML = oz(w.strain == null ? '–' : Math.round(w.strain), '', '<b>bu haftanın zorlanması</b><br>' + (avg == null ? '' : 'Önceki 7 haftanın ortalaması ' + Math.round(avg) + '. ') + (w.mono != null ? 'Monotonluk ' + num(w.mono, 2) + '.' : '')) + (t => t && '<p class="verdict">' + t + '</p>')(
    w.strain == null ? 'Günlük yükler eşit olduğu için monotonluk ve zorlanma hesaplanamıyor.' : !w.days ? 'Bu hafta henüz koşu yok.' : hi ? '' : sp ? 'Bu haftanın zorlanması önceki 7 haftanın ortalamasının ' + num(w.strain / avg, 1) + ' katı; önümüzdeki günleri hafif tut.' : '');
}
function renderReady() {
  const R = COACH.readiness(A), g = +S.goalD;
  // dört halka: her mesafe için hazırlığın ne kadarı tamam
  $('ready').innerHTML = '<div class="hlk">' + R.rows.map(x => { const p = Math.round(x.p * 100), c = 'var(--' + (x.p >= 0.9 ? 'good' : x.p >= 0.6 ? 'caution' : 'bad') + ')'; return '<div' + (x.d === g ? ' class="goal"' : '') + '><svg viewBox="0 0 72 72" role="img" aria-label="' + esc(x.n) + ' hazırlığı %' + p + '"><circle cx="36" cy="36" r="31" stroke="var(--line)"/>' + (p ? '<circle cx="36" cy="36" r="31" stroke="' + c + '" pathLength="100" stroke-dasharray="' + Math.min(100, p) + ' 200" transform="rotate(-90 36 36)"/>' : '') + '<text x="36" y="42" text-anchor="middle">%' + p + '</text></svg><span>' + esc(x.n) + '</span>' + (x.d === g ? '<small>hedefin</small>' : '') + '</div>'; }).join('') + '</div>' +
    '<p class="sub">Son ' + COACH.WIN.readyWk / 7 + ' haftada haftalık ortalaman ' + num(R.wk, 1) + ' km, en uzun üç koşunun ortalaması ' + num(R.lg, 1) + ' km.</p>';
}
// Ayakkabılar: Strava'daki km; 600 km'de uyarı, 800 km'de değiştir (yaygın öneri, kesin bir bilimsel sınır yok)
function renderShoes() {
  const sh = (st.profile && st.profile.shoes || []).filter(x => !x.retired).sort((a, b) => b.primary - a.primary || b.km - a.km);
  const warnAt=+S.shoeReminder||600;
  $('shoes').innerHTML = !st.profile || !st.profile.shoes ? empty('Ayakkabı bilgisi Strava\'dan bekleniyor.') : !sh.length ? empty('Strava\'da kayıtlı ayakkabın yok (Strava › Ayarlar › Ekipman).') :
    sh.map(x => { const n = A.runs.filter(r => r.gear === x.id), last = n.length ? n[n.length - 1].t : null; return '<div class="dbar"><span>' + esc(x.name) + (x.primary ? ' · varsayılan' : '') + '</span><b>' + num(x.km) + ' km</b><div class="zb"><i style="left:0;width:0;background:' + (x.km>=warnAt+200 ? 'var(--bad)' : x.km>=warnAt ? 'var(--caution)' : 'var(--good)') + '" data-w="' + Math.min(100, x.km * 100 / (warnAt+200)).toFixed(1) + '"></i></div>' + (x.km>=warnAt || last ? '<p class="sub" style="grid-column:1/-1">' + (x.km>=warnAt+200 ? 'Aşınmayı yeniden kontrol et. ' : x.km>=warnAt ? 'Kontrol mesafesine geldin. ' : '') + (last ? 'Son koşu: ' + new Date(last).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'}) : '') + '</p>' : '') + '</div>'; }).join('');
  bars($('shoes'));
}
/* ---------- grafik ---------- */
const charts = {};
// bir kartın hatası diğer kartların çizilmesini engellemesin
const screenFailures=new Set();
function safe(...fns) { for (const f of fns) try { f(); } catch (e) { console.error(f.name, e); screenFailures.add(f.name||'kart');banner('Bazı bölümler yüklenemedi. Yenile ve tekrar kontrol et. '+[...screenFailures].join(', ')); } }
function chart(id, data, o = {}) { if(charts[id]?.[2] && charts[id][2]!==$(id))ro.unobserve(charts[id][2]);charts[id] = [data, o,$(id)]; draw(id); if ($(id)) ro.observe($(id)); }
// Eksen yuvarlak sayılarda: en küçük uygun adım, en çok 4 aralık; etiketler (yuvarlanınca) birbirinin aynı olmamalı. sec: tempo ekseni (sn/km)
function axis(lo, hi, f, sec) {
  const S = sec ? [5, 10, 15, 30, 60, 120, 300, 600, 1200, 3600] : Array.from({length: 24}, (_, i) => [1, 2, 5][i % 3] * 10 ** (Math.floor(i / 3) - 3));
  for (const d of S) { const a = Math.floor(lo / d + 1e-9), b = Math.ceil(hi / d - 1e-9); if (b - a > 4) continue; const t = Array.from({length: b - a + 1}, (_, i) => (a + i) * d); if (t.length > 1 && new Set(t.map(f)).size === t.length) return t; }
  return [lo, hi];
}
function draw(id) {
  const svg = $(id); if (!svg || !charts[id] || !svg.clientWidth) return;
  let [data, o] = charts[id]; const series = o.multi ? data : [data], W = svg.clientWidth, H = svg.clientHeight, L = 38, B = 22, Tp = 10, Rr = 8;
  const all = series.flat(); if (!all.length) { svg.innerHTML = '<text x="' + W / 2 + '" y="' + H / 2 + '" text-anchor="middle">Henüz yeterli veri yok</text>'; return; }
  const ys = all.map(p => p.y).concat(o.band ? [o.band[0], o.band[1]] : [], o.ref != null ? [o.ref] : [], o.hedef || []);
  let x0 = Math.min(...all.map(p => p.x)), x1 = Math.max(...all.map(p => p.x)), y0 = o.y0 ?? Math.min(...ys), y1 = Math.max(...ys);
  if (o.span && y1 - y0 < o.span) { const c = (y0 + y1) / 2; y0 = c - o.span / 2; y1 = c + o.span / 2; } // düz seride eksen tek sayıya çökmesin
  if (x0 === x1) { x0--; x1++; } if (o.type === 'bar' && data.length > 1) { const h = (x1 - x0) / (data.length - 1) / 2; x0 -= h; x1 += h; } const pad = (y1 - y0) * (o.cop ? 0.18 : o.names && !o.dotOnly ? 0.12 : 0.04) || 1; if (o.y0 == null) y0 -= pad; y1 += pad; // seri adları üstte yer ister
  const yf = o.yf || (v => num(v)), tk = axis(y0, y1, yf, o.flip); y0 = tk[0]; y1 = tk[tk.length - 1];
  const X = x => L + (x - x0) / (x1 - x0) * (W - L - Rr), Y = y => Tp + (o.flip ? (y - y0) / (y1 - y0) : 1 - (y - y0) / (y1 - y0)) * (H - Tp - B); // flip: tempo grafiklerinde hızlı (küçük sn/km) yukarıda
  let g = '';
  for (const v of tk) { g += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="var(--line)"/><text x="' + (L - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + esc(yf(v)) + '</text>'; }
  // yatay eksen: çubuk ve km grafiğinde yazı kendi noktasının altında, zaman grafiğinde eşit aralıkta
  const own = (o.type === 'bar' || o.xa) && data.length > 1, nx = own ? Math.min(4, data.length) : 4;
  for (let i = 0; i < nx; i++) { const v = own ? data[Math.round((data.length - 1) * i / (nx - 1))].x : x0 + (x1 - x0) * i / 3, edge = i === 0 ? 'start' : i === nx - 1 ? 'end' : 'middle', px = X(v), at = !own ? edge : px < L + 18 ? 'start' : px > W - Rr - 18 ? 'end' : 'middle'; g += '<text x="' + (at === 'start' ? L : at === 'end' ? W - Rr : px) + '" y="' + (H - 4) + '" text-anchor="' + at + '">' + esc((o.xa || dshort)(v)) + '</text>'; }
  const cols = o.cols || ['var(--data)', 'var(--ink-2)']; // veri serisi kendi renginde (mürekkep metne kalır); kırmızı yalnız eşik/dikkat
  if (o.band) g += '<rect x="' + L + '" width="' + (W - L - Rr) + '" y="' + Y(o.band[1]) + '" height="' + Math.max(1, Y(o.band[0]) - Y(o.band[1])) + '" fill="var(--ink-2)" fill-opacity=".13"/>';
  const alan = (d, a, b, c) => '<path d="' + d + 'L' + f1(b) + ' ' + f1(Y(Math.max(y0, Math.min(y1, 0)))) + 'H' + f1(a) + 'Z" fill="' + c + '" fill-opacity=".13"/>'; // çizginin altı dolu: düzey anlatan seri
  if (o.type === 'bar') { const bw = Math.max(3, (W - L - Rr) / data.length * 0.72), bc = p => o.barCol ? o.barCol(p) : 'var(--data)', son = data[data.length - 1];
    if (o.cop) g += data.map(p => '<path d="M' + f1(X(p.x)) + ' ' + f1(Y(y0)) + 'V' + f1(Y(p.y)) + '" stroke="' + bc(p) + '" stroke-width="2" stroke-opacity=".45"/><circle cx="' + f1(X(p.x)) + '" cy="' + f1(Y(p.y)) + '" r="6" fill="' + bc(p) + '"/><text class="cv" x="' + f1(X(p.x)) + '" y="' + f1(Y(p.y) - 12) + '" text-anchor="middle">' + esc((o.vf || yf)(p.y)) + '</text>').join(''); // çöp: az sayıda değer, üstünde kendi sayısı
    else g += (o.hedef > son.y ? '<rect x="' + f1(X(son.x) - bw / 2) + '" y="' + f1(Y(o.hedef)) + '" width="' + f1(bw) + '" height="' + f1(Y(y0) - Y(o.hedef)) + '" rx="' + Math.min(5, bw / 3).toFixed(1) + '" fill="none" stroke="' + bc(son) + '" stroke-width="1.5" stroke-dasharray="3 3"/>' : '') +
      '<g mask="url(#sonme)">' + data.map(p => '<rect x="' + (X(p.x) - bw / 2) + '" y="' + Y(p.y) + '" width="' + bw + '" height="' + Math.max(0, Y(y0) - Y(p.y)) + '" rx="' + Math.min(5, bw / 3).toFixed(1) + '" fill="' + bc(p) + '"/>').join('') + '</g>'; }
  else series.forEach((pts, k) => {
    if (!pts.length) return; // ör. 1–3 dinlenik nabzında 7 günlük ortalama serisi boş
    const dOnly = o.dotOnly && o.dotOnly[k];
    if (o.dots || dOnly) g += pts.map(p => '<circle cx="' + X(p.x) + '" cy="' + Y(p.y) + '" r="' + (p.x === o.hl ? 6 : p.x === o.acik ? 4.5 : 3) + '" ' + (p.x === o.acik ? 'fill="var(--zem)" stroke="' + cols[k] + '" stroke-width="2"/>' : 'fill="' + (p.x === o.hl ? 'var(--brand)' : o.nk || (dOnly ? cols[k] : 'var(--mute)')) + '" fill-opacity="' + (p.x === o.hl ? 1 : .45) + '"/>')).join('');
    if (dOnly) return;
    const line = o.smooth ? pts.map((p, i) => ({x: p.x, y: pts.slice(Math.max(0, i - 4), i + 1).reduce((s, q) => s + q.y, 0) / Math.min(i + 1, 5)})) : pts;
    const l = line[line.length - 1], pt = line.map(p => [f1(X(p.x)), f1(Y(p.y))]), d = o.basamak ? 'M' + pt.map((q, i) => i ? 'H' + q[0] + 'V' + q[1] : q.join(' ')).join('') : line.length < 90 ? egri(pt) : 'M' + pt.map(q => q.join(' ')).join('L');
    if (o.alan && !k) g += alan(d, pt[0][0], pt[pt.length - 1][0], cols[k]);
    if (o.nokta && o.nokta[k]) { g += '<path d="' + d + '" fill="none" stroke="' + cols[k] + '" stroke-width="2.2" stroke-dasharray=".1 6" stroke-linecap="round"/>'; return; } // beklenti: noktalı, ışıksız
    g += iz(d, cols[k], 2) + (cols[k] === 'var(--data)' ? nur(X(l.x), Y(l.y), 13, 'nurD', 2.2) : cols[k] === 'var(--brand)' ? nur(X(l.x), Y(l.y), 13, 'nur', 2.6) : '<circle cx="' + X(l.x) + '" cy="' + Y(l.y) + '" r="3.4" fill="' + cols[k] + '"/>');
    if (o.names && !o.dotOnly) g += '<text class="lg" x="' + (L + 6 + k * 90) + '" y="' + (Tp + 10) + '" style="fill:' + cols[k] + ';font-weight:600">' + esc(o.names[k]) + ' ' + num(l.y) + '</text>';
  });
  if (o.ref != null) g += '<line class="ref" x1="' + L + '" x2="' + (W - Rr) + '" y1="' + Y(o.ref) + '" y2="' + Y(o.ref) + '" stroke="var(--ink-2)" stroke-width="1.4" stroke-dasharray=".1 5" stroke-linecap="round"/>';
  // dokun/sürükle: en yakın noktanın tarihi ve değeri (koşu grafiğindeki imleçle aynı görünüm)
  g += '<g class="cur" visibility="hidden"><line y1="' + Tp + '" y2="' + (H - B) + '" stroke="var(--ink)" stroke-opacity=".5"/>' + series.map((_, k) => '<circle r="5" fill="' + cols[k] + '" stroke="var(--surface)" stroke-width="2"/>').join('') + '<rect y="-4" height="24" rx="8" fill="var(--surface)" stroke="var(--line)"/><text y="12.5" style="fill:var(--ink);font-weight:560"></text></g>';
  svg.innerHTML = g;
  svg._ch = {X, Y, series, o, W};
  if (!svg._chOn) {
    svg._chOn = true;
    const show = e => {
      const c = svg._ch, cur = svg.querySelector('.cur'); if (!c || !cur) return;
      const bb = svg.getBoundingClientRect(), mx = e.clientX - bb.left, near = pts => pts.reduce((m, p) => Math.abs(c.X(p.x) - mx) < Math.abs(c.X(m.x) - mx) ? p : m, pts[0]);
      const hits = c.o.nokta ? [near(c.series.flat())].flatMap(p => c.series.map(q => q.includes(p) ? p : undefined)) : c.series.map(near); const anchor=hits.find(Boolean); if (!anchor) return;
      const f = c.o.vf || c.o.yf || (v => num(v)), xx = c.X(anchor.x), tx = cur.querySelector('text'), rc = cur.querySelector('rect');
      tx.textContent = (c.o.xf || dshort)(anchor.x) + ' · ' + hits.flatMap((p, k) => p ? [(c.o.names ? c.o.names[k] + ' ' : '') + f(p.y) + (c.o.unit ? ' ' + c.o.unit : '')] : []).join(' · '); // boş seri atlanır
      cur.querySelector('line').setAttribute('x1', xx); cur.querySelector('line').setAttribute('x2', xx);
      cur.querySelectorAll('circle').forEach((ci, k) => { const p = hits[k]; ci.setAttribute('visibility', p && c.o.type !== 'bar' ? 'visible' : 'hidden'); if (p) { ci.setAttribute('cx', c.X(p.x)); ci.setAttribute('cy', c.Y(p.y)); } });
      const tw = tx.getComputedTextLength() + 18, bx = Math.min(c.W - tw - 1, Math.max(1, xx - tw / 2));
      rc.setAttribute('x', bx); rc.setAttribute('width', tw); tx.setAttribute('x', bx + 9); cur.setAttribute('visibility', 'visible'); svg.querySelectorAll('.lg').forEach(t => t.setAttribute('visibility', 'hidden'));
    };
    svg.addEventListener('pointerdown', show); svg.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) show(e); });
    const hide = () => { const cur = svg.querySelector('.cur'); if (cur) cur.setAttribute('visibility', 'hidden'); svg.querySelectorAll('.lg').forEach(t => t.setAttribute('visibility', 'visible')); };
    svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hide(); });
    // 5.7 dokunmada ipucu parmak kalkınca 2,5 sn sonra kapanır (önce takılı kalıp lejantı örtüyordu)
    svg.addEventListener('pointerdown', () => clearTimeout(svg._ht)); for (const ev of ['pointerup', 'pointercancel']) svg.addEventListener(ev, e => { if (e.pointerType !== 'mouse') { clearTimeout(svg._ht); svg._ht = setTimeout(hide, 2500); } });
  }
}
// 5.8 her çizim kendi kutusunun genişliği değişince yeniden çizilir (önce sayfanın yüksekliği her değiştiğinde hepsi çiziliyordu);
// gizli sekmede ya da kapalı ayrıntıda genişlik 0'dır, açılınca 0'dan W'ye geçer ve o zaman çizilir
const ro = new ResizeObserver(es => { for (const e of es) { const el = e.target, w = Math.round(e.contentRect.width); if (!w || w === el._w) continue; el._w = w;
  if (charts[el.id]) draw(el.id); else if (el.id === 'map') renderMap(); else if (el.id === 'rdMap') drawRun(); } });
for (const id of ['map', 'rdMap']) if ($(id)) ro.observe($(id));
function efSeries() { return A ? A.withHr.filter(r => r.t > Date.now() - 365 * DAY).map(r => ({x: r.t, y: r.v * 60 / A.perf[r.id].hr})) : []; } // olaylar ayıklanmış hız ve nabız

// Analiz > Model beklentisi: her ay sonunda kurulan nabız modeli, bugünkü Z2/Z3/Z4 tempolarında kaç nabız bekliyordu.
// Bölgeler aynı anda değil, seçiciden tek tek: grafik, yorum ve ay ızgarası seçilen bölgenin. Açılışta en çok koştuğun bölge.
// Kartın düzeni diğer Analiz kartlarıyla aynı: grafik, tek paragraf yorum, sayılar ızgarada, yöntem "Nasıl okunur?" altında.
let hrZ = null;
function renderHrTrend() {
  const H = COACH.hrTrend(A), box = $('hrTr'), seg = $('hrZ'); if (!box) return;
  if (!H) { seg.innerHTML = $('hrNow').innerHTML = ''; putCn('hrTr'); chart('chHrTr', []); box.innerHTML = empty('Veri birikiyor: nabız–hız modeli için en az 6 nabızlı koşu gerekiyor.', nHr(), 6); return; }
  const k = hrZ != null && hrZ < H.zones.length ? hrZ : H.main, z = H.zones[k], last = H.rows[H.rows.length - 1].t;
  seg.innerHTML = H.zones.map((x, i) => '<button type="button" data-i="' + i + '" aria-pressed="' + (i === k) + '">' + x.name + '<small>' + F(1000 / x.v) + '/km</small></button>').join('');
  seg.onclick = e => { const b = e.target.closest('button'); if (b) { hrZ = +b.dataset.i; renderHrTrend(); } };
  const mon = t => t === last ? 'Bugün' : new Date(t).toLocaleDateString('tr-TR', new Date(t).getFullYear() === new Date().getFullYear() ? {month: 'long'} : {month: 'long', year: 'numeric'});
  chart('chHrTr', H.rows.filter(r => r.hr[k] != null).map(r => ({x: r.t, y: r.hr[k]})), {dots: true, nk: ZCOL[['Z2', 'Z3', 'Z4'].indexOf(z.name) + 1], span: 8, cols: [ZCOL[['Z2', 'Z3', 'Z4'].indexOf(z.name) + 1] || 'var(--hr)'], xa: t => t === last ? 'Bugün' : new Date(t).toLocaleDateString('tr-TR', {month: 'short'}), yf: v => num(v), vf: v => num(v) + ' nabız', xf: mon}); // çizgi rengi Nabız bölgeleri kartındaki bölge rengi
  const S = COACH.hrTrendSay(A, k), cell = (r, i) => { const p = H.rows[i - 1], v = r.hr[k], d = p && p.hr[k] != null && v != null ? Math.round(v) - Math.round(p.hr[k]) : 0;
    return '<div' + (r.t === last ? ' class="now"' : '') + ' title="' + esc(mon(r.t)) + '"><span>' + (r.t === last ? 'Bugün' : esc(new Date(r.t).toLocaleDateString('tr-TR', {month: 'short'}))) + '</span><b class="n">' + (v == null ? '–' : Math.round(v)) + '</b><i' + (d ? ' class="' + (d < 0 ? 'dn' : 'up') + '"' : '') + '>' + (d ? (d > 0 ? '+' : '−') + Math.abs(d) : '') + '</i></div>'; };
  const hasGap = H.rows.some(r => r.hr[k] == null);
  const son = H.rows[H.rows.length - 1].hr[k]; $('hrNow').innerHTML = son == null ? '' : oz(Math.round(son), 'nabız', '<b>' + F(1000 / z.v) + '/km koşarken</b><br>Bugünkü formunla modelin beklediği nabız.');
  putCn('hrTr', S && S.text.join(' '), 'Plana etkisi yok; aylar içindeki gelişimini notta anlatırken kullanırım.');
  box.innerHTML = more('Ay ay beklenen nabız', '<div class="mgrid" role="table" aria-label="Ay ay beklenen nabız">' + H.rows.map(cell).join('') + '</div>') +
    more('Nasıl okunur?', '<p>Her sayı o ayın sonunda kurulan modelin ' + z.name + ' temposunda (' + F(1000 / z.v) + '/km) beklediği nabız; altındaki sayı bir önceki aya göre fark. Yeşil düşüş aerobik uyumun gelişiyor, kırmızı yükseliş geriliyor demek (Form kartındaki yük dengesinden ayrı bir ölçü).' + (hasGap ? ' Boş aylarda o tarihe kadar yeterli koşu yok.' : '') + '</p>' + (S && S.why ? '<p>' + esc(S.why) + '</p>' : '') + '<p class="mute">Tempo, bugünkü modelde ' + z.name + ' bölgesinin orta nabzına (' + Math.round(z.mid) + ') karşılık gelen tempodur.' + (H.Tref != null ? ' Mevsim etkisi karışmasın diye sıcaklık bütün aylarda ' + H.Tref + ' °C kabul edildi.' : '') + '</p>');
}
/* ---------- ANALİZ ---------- */
// Bölge satırı: ad + değer tek satırda (kırılmaz), altında ortak eksende bölgenin kapladığı aralık (a–b, 0–100)
function zoneRows(rows) {
  return rows.map((z, i) => '<div class="zone kal"><span>' + esc(z.name) + '</span><b>' + esc(z.t) + '</b><div class="zb"><i style="left:' + z.a.toFixed(1) + '%;width:0;background:' + ZCOL[Math.min(i, 6)] + '" data-w="' + Math.max(2, z.b - z.a).toFixed(1) + '"></i></div></div>').join('');
}
// 5.1 Analiz › Gelişim ve yük: form, yük çeşitliliği, yoğunluk dağılımı, yarış hazırlığı, ayakkabılar (Antrenör'den taşındı)
function renderLoad() {
  gauge(A.L.tsb);
  // Haftada 1–2 koşuda günlük ATL testere dişi çizer; grafik haftalık ortalamaları gösterir (gösterge bugünün gerçek değeri)
  const wk = []; const ld = A.load.slice(-126); for (let i = ld.length % 7; i + 7 <= ld.length; i += 7) { const w = ld.slice(i, i + 7), m = k => w.reduce((s, d) => s + d[k], 0) / 7; wk.push({t: w[6].t, ctl: m('ctl'), tsb: m('tsb')}); }
  chart('chLoad', [wk.map(d => ({x: d.t, y: d.ctl})), wk.map(d => ({x: d.t, y: d.tsb}))], {multi: true, names: ['Kondisyon', 'Form'], alan: true});
  // yoğunluk: kolay < %90, orta %90–95, sert ≥ %95 LTHR (zaman ağırlıklı)
  const pc = (COACH.mixOf(A.recent, A.measuredHr, A.lthr) || [0, 0, 0]).map(x => Math.round(x * 100));
  // her payın adı ve yüzdesi çubuğun altında, hep görünür (eskiden dar dilimin yazısı kayboluyordu)
  const PAY = [[1, 'Kolay'], [3, 'Orta'], [4, 'Sert']], cub = q => PAY.map(([c], i) => '<i style="--k:' + ZCOL[c] + ';width:0" data-w="' + q[i] + '"></i>').join(''), pay = q => PAY.map(([c, l], i) => '<span style="--k:' + ZCOL[c] + '">' + l + ' <b>%' + q[i] + '</b></span>').join('');
  const nabizli = A.easyShare != null; $('split').hidden = $('splitPay').hidden = !nabizli;
  $('splitTxt').innerHTML = nabizli ? oz('%' + pc[0], '', '<b>kolay koşu payın</b><br>Son ' + COACH.WIN.recent / 7 + ' haftada, nabzı ölçülen ' + A.recent.filter(A.measuredHr).length + ' koşunun süresinde. Kolay: Z1 ve Z2, nabız en çok ' + COACH.easyHi(A) + '.') + '<p class="bolk">Koşu koşu</p>' : empty('Yoğunluk dağılımı için ölçülmüş nabız gerekiyor.');
  $('split').innerHTML = cub(pc) + '<span class="hdf" style="--h:80%" data-t="hedef %80"></span>'; $('splitPay').innerHTML = pay(pc);
  // dakika dakika: her 30 sn kendi nabız bölgesinde (COACH.timeMix)
  const TM = COACH.timeMix(A), pt = TM && TM.mix.map(x => Math.round(x * 100));
  $('splitMin').innerHTML = TM ? '<p class="bolk">Dakika dakika</p><div class="split">' + cub(pt) + '</div><div class="pay">' + pay(pt) + '</div>' : '';
  bars($('split').parentNode);
  safe(renderMono, renderReady, renderShoes);
}
function renderAnaliz() {
  if (!A) return;
  // 10 dk'dan kısa koşular nabız işlemine girmez; saat nabız kaydetmediyse koşu işlenmiş ama nabızsız sayılır
  const doneN = st.runs.length - (st.perfLeft || 0), hrN = st.runs.filter(r => st.perf[r.id] && st.perf[r.id].hr).length, y1 = st.runs.filter(r => r.t > Date.now() - 365 * DAY), full = doneN >= st.runs.length;
  // 5.2 üç yöntem tabloda; hesap en çok ikisinin ortalaması (model + Friel; Friel yoksa en sert koşu), metin bunu söylesin
  const LT3 = [['Kişisel model', 'eşik hızında modelin beklediği nabız', A.lA, A.lA != null], [A.frielConfirmed?'İşaretli saha denemesi':'Otomatik Friel adayı', '30 dk+ sert koşunun 10.–30. dakikası', A.lB, A.lB != null], ['En sert koşu', '25–70 dk koşuların en yüksek ortalama nabzı', A.lC, A.lC != null && A.lB == null]];
  if (A.manual) {
    for (const r of LT3) r[3] = false;
    LT3.unshift(['Elle girilen eşik', +S.lthr === A.lthr ? 'Ayarlar' : 'Üst sınır uygulandı', A.lthr, true]);
  }
  const lt = LT3.filter(x => x[3]).map(x => [x[0], x[2]]);
  const spread = lt.length > 1 ? Math.max(...lt.map(x => x[1])) - Math.min(...lt.map(x => x[1])) : null;
  BT ??= COACH.backtest(dataD(),S,A);
  const btMae = BT.length ? BT.reduce((s, b) => s + Math.abs(b.err), 0) / BT.length : null;
  const d50 = RM.danielsTime(50, 5000);
  const WC = COACH.windCheck(A, decoded, kgOf());
  const tile = (t, v, ok, txt, k) => '<div class="tile"><span>' + LAT(t) + ' ' + inf(k) + '</span><div class="n">' + v + '</div><b class="' + (ok ? 'ok">' : 'warn">') + txt + '</b></div>';
  $('valid').innerHTML = '<h3 data-ik="guven">Sayılara ne kadar güvenilir?</h3>' + (full ? '' : '<p class="sub">Koşular işleniyor: ' + doneN + '/' + st.runs.length + '. Bitene kadar sayılar değişebilir.</p>') + '<div class="tiles">' +
    tile('Nabız modeli', A.reg ? '±' + num(A.regMAE, 1) : '–', A.regMAE != null && A.regMAE < 5, A.reg ? 'atım ortalama mutlak hata (basit model), R² ' + num(A.reg.r2, 2) : 'veri az', 'm_reg') +
    tile('Eşik nabzı', Math.round(A.lthr), spread == null || spread <= 4, (A.manual ? 'senin yazdığın' : lt.length > 1 ? lt.length + ' yöntemin ortalaması' : lt.length ? '1 yöntem' : 'maks. nabzın %92\'si') + (spread != null ? ', fark ' + num(spread, 1) : ''), 'm_lthr') +
    tile('Yarış tahmini', btMae != null ? '%' + num(btMae * 100, 1) : '–', btMae != null && btMae < 0.03, btMae != null ? 'sapma, ' + BT.length + ' efor' : 'yarış eforu yok', 'm_pred') +
    tile('Rüzgâr modeli', WC.sd ? '~' + Math.round(WC.eff) + ' sn' : '–', false, WC.sd ? Number.isFinite(WC.gain) ? 'hata farkı %' + num(WC.gain*100,1) : 'oran belirsiz' : 'veri bekleniyor', 'm_wind') + '</div>' +
    more('Eşik nabzının kaynağı', '<table class="lt3"><tr><th>Yöntem</th><th class="r">Sonuç</th><th class="r">Hesapta</th></tr>' + LT3.map(x => '<tr><td>' + x[0] + '<br><small class="mute">' + x[1] + '</small></td><td class="r">' + (x[2] != null ? Math.round(x[2]) : 'yok') + '</td><td class="r">' + (x[3] ? 'evet' : x[2] != null ? 'hayır' : '–') + '</td></tr>').join('') + '</table>' +
    '<p class="sub">' + (A.manual ? 'Elle seçilen eşik esas alındı. Kullanılan değer ' + num(A.lthr,1) + ' atım/dk.' : lt.length > 1 ? 'Eşik nabzın ' + Math.round(A.lthr) + ': "evet" yazan iki yöntemin ortalaması' + (spread <= 4 ? '; aralarındaki fark 4 atımdan az, sonuç tutarlı.' : '; aralarındaki fark ' + num(spread, 1) + ' atım, biri yanılıyor olabilir.') : lt.length ? 'Eşik nabzın ' + Math.round(A.lthr) + ': tek yöntemden; ikinci yöntem için veri gelince karşılaştırılacak.' : 'Yöntemler için veri yok; maks. nabzının %92\'si kullanılıyor.') + '</p>') +
    '<h4 class="mh">VDOT ve Daniels nedir?</h4><p class="sub">VDOT, en iyi eforlarından (mesafe ve süre) Jack Daniels\'ın formülüyle hesaplanan koşu gücü puanıdır; laboratuvar VO2max\'ı değil, onun koşudaki karşılığı. Aynı formül tersinden her mesafe için yarış süresini ve antrenman tempolarını verir.</p>' +
    '<div class="flow"><span>En iyi eforun<br><small>' + (A.V.e ? esc(num(A.V.e.d / 1000, 1) + ' km, ' + fmtT(A.V.e.s)) : 'mesafe + süre') + '</small></span><i>→</i><span>Daniels formülü</span><i>→</i><span>VDOT<br><small>' + (A.V.v ? num(A.V.v, 1) : '–') + '</small></span><i>→</i><span>Yarış tahmini ve tempolar</span></div>' +
    '<details class="more"><summary>Nasıl doğrulandı?</summary><div class="mc">' +
    '<p><b>Veri kapsamı:</b> ' + st.runs.length + ' koşu, nabızlı olan ' + hrN + '. Son 1 yılda ' + y1.length + ' koşu, hava kaydı olan ' + y1.filter(r => r.wx && Number.isFinite(r.wx.temperature)).length + '; sıcaklık ve rüzgâr analizleri yalnız bunları kullanır.</p>' +
    '<p><b>Nabız modeli:</b> yeni bir koşunun ortalama nabzını, onu görmeden (birini dışarıda bırak çapraz doğrulama; son ' + A.poolWin + ' günün ' + (A.pool ? A.pool.length : 0) + ' nabızlı koşusu, interval ve 15 dk altı hariç) tahmin edip gerçeğiyle karşılaştırdım.</p>' +
    easyCheckP(COACH.easyCheck(A)) +
    advCheckP(COACH.advCheck(A, LS.get('kl.cm', {}).adv || [])) +
    '<p><b>Yarış tahmini geri testi:</b> son bir yılın her yarış benzeri eforu, yalnızca o tarihten önceki verinle tahmin edildi.</p>' +
    (BT.length ? '<div class="scroll"><table><tr><th>Efor</th><th>Tarih</th><th class="r">Gerçek</th><th class="r">Tahmin</th><th class="r">Sapma</th></tr>' + BT.map(b => '<tr><td>' + esc({Fastest3k: '3K', Fastest2Mile: '2 mil', Fastest5k: '5K', Fastest10k: '10K', Fastest15k: '15K', Fastest10Mile: '10 mil', Fastest20k: '20K', FastestHalfMarathon: 'Yarı maraton', Fastest30k: '30K', FastestMarathon: 'Maraton'}[b.k] || b.k.replace('Fastest', '')) + '</td><td>' + dshort(b.t) + '</td><td class="r">' + fmtT(b.actual) + '</td><td class="r">' + fmtT(b.pred) + '</td><td class="r ' + (Math.abs(b.err) < 0.03 ? 'ok' : 'warn') + '">' + (b.err > 0 ? '+' : '−') + '%' + num(Math.abs(b.err) * 100, 1) + '</td></tr>').join('') + '</table></div>' : '') +
    '<p><b>Rüzgâr modeli:</b> ' + (WC.sd ? 'Son 1 yılın rüzgâr kaydı olan ' + WC.n + ' koşusunda o saatin hava kaydıyla rüzgârın etkisini hesaplayıp, koşu süresinin nabzına göre beklenen süreden sapmasıyla karşılaştırdım. Rüzgâr etkisi ortalama ' + Math.round(WC.eff) + ' sn, ama aynı nabızla koşu süren doğal olarak ±' + fmtT(WC.sd) + ' oynuyor. ' + (Number.isFinite(WC.gain) ? 'Rüzgâr düzeltmesi aynı koşulardaki ortalama mutlak hatayı %' + num(Math.abs(WC.gain)*100,1) + (WC.gain>0?' azalttı.':WC.gain<0?' artırdı.':' değiştirdi.') : 'Karşılaştırma oranı hesaplanamadı.') + ' Sonuç bu örneklerle sınırlıdır. Yeni parkurdaki doğruluğu göstermez.' : 'Rota çizgisi, hava kaydı ve nabzı olan en az 8 koşu gerekiyor.') + '</p>' +
    '<p><b>Formül denetimi:</b> Daniels\'ın tablosunda VDOT 50 için 5K 19:57, eşik temposu 4:15/km; uygulama ' + fmtT(d50) + ' ve ' + F(1000 / RM.vAtVO2(50 * 0.88)) + '/km hesaplıyor.</p></div></details>';
  // trendler
  const vt=[];for(let i=11;i>=0;i--){
    const now=new Date(A.now-36e5),end=Math.min(A.now,Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-i+1,1,1)-1);
    let es=COACH.bestEfforts(A.runs,A.perf,end-120*DAY,end);
    if(!COACH.maxVdot(es).v||es.length<3)es=COACH.bestEfforts(A.runs,A.perf,end-365*DAY,end);
    const m=COACH.maxVdot(es);if(m.v)vt.push({x:end,y:m.v});
  }
  const ayK = t => new Date(t).toLocaleDateString('tr-TR', {month: 'short'});
  chart('chVdot', vt, {basamak: true, alan: true, cols: ['var(--brand)'], xa: ayK, xf: t => new Date(t).toLocaleDateString('tr-TR', {month: 'long', year: 'numeric'}), yf: v => num(v), vf: v => 'VDOT ' + num(v, 1)});
  { const v3 = vt[vt.length - 4], vy = vt.length > 6 && vt[0]; $('vdotNow').innerHTML = A.V.v ? oz(num(A.V.v, 1), '', '<b>bugünkü VDOT\'un</b>' + (v3 ? '<br>3 ay önce ' + num(v3.y, 1) + (vy ? ', ' + (vt.length - 1) + ' ay önce ' + num(vy.y, 1) : '') + '.' : '')) : ''; }
  const E = COACH.effVO2(A);
  $('effTxt').innerHTML = E ? oz(E.now ? num(E.now, 1) : '–', '', '<b>son 30 günün ortalaması</b>' + (E.prev && E.now ? '<br>Önceki 30 gün ' + num(E.prev, 1) + '.' : '')) : empty('Veri birikiyor: nabız–hız modeli henüz kurulamadı (nabızlı koşu gerekiyor).');
  $('effMore').innerHTML = E ? more('Ayrıntı', '<p>Son 30 gün = bu dönemdeki ' + E.nNow + ' koşunun ortalaması. VDOT en iyi eforlarından gelir. Kalibrasyon ×' + num(E.k, 2) + (E.nCal ? ', ' + E.nCal + ' yarış benzeri efordan.' : '; yarış eforu yok, düzeltmesiz.') + '</p>') : '';
  $('effHd').hidden = !E || !A.V.v; if (A.V.v) $('effHd').lastChild.textContent = 'VDOT ' + num(A.V.v, 1);
  chart('chEff', E ? E.series.filter(x => x.t > Date.now() - 365 * DAY).map(x => ({x: x.t, y: x.v})) : [], {dots: true, nk: 'var(--data)', smooth: true, ref: E && A.V.v || null, yf: v => num(v), vf: v => 'Koşu performans tahmini ' + num(v, 1)});
  const ef = efSeries(), e5 = ef.slice(-5);
  chart('chEf', ef, {smooth: true, alan: true, yf: v => num(v, 2), vf: v => num(v, 2) + ' m/atım'});
  $('efNow').innerHTML = e5.length ? oz(num(e5.reduce((t, p) => t + p.y, 0) / e5.length, 2), 'm', '<b>her kalp atışında aldığın yol</b><br>Son 5 koşunun ortalaması. Yükselirse aynı nabızla daha hızlısın.') : '';
  safe(renderHrTrend);
  const wk = [], w0 = new Date(COACH.weekStart(Date.now())); // antrenman günü 04:00'te değişir
  for (let i = 15; i >= 0; i--) { const s = w0.getTime() - i * 7 * DAY; wk.push({x: s, y: st.runs.filter(r => { const d = COACH.dayStart(r.t); return d >= s && d < s + 7 * DAY; }).reduce((t, r) => t + r.dist / 1000, 0)}); }
  const WP = COACH.weekPlan(A), bw = wk[wk.length - 1];
  $('weekNow').innerHTML = oz(num(bw.y, bw.y ? 1 : 0), 'km', '<b>bu hafta</b><br>Hedefin ' + num(WP.targetKm, WP.targetKm % 1 ? 1 : 0) + ' km.'); $('weekHed').hidden = !(WP.targetKm > bw.y);
  chart('chWeek', wk, {type: 'bar', y0: 0, hedef: WP.targetKm, barCol: p => p === bw ? 'var(--brand)' : 'var(--data)', xf: t => dshort(t) + '–' + dshort(t + 6 * DAY), vf: v => num(v, 1), unit: 'km'});
  safe(renderWell, renderUyku, renderKg, renderLoad);
  // bölgeler
  const hz = RM.hrZones(A.lthr);
  // bölge merdiveni: soğuktan sıcağa bitişik renk basamakları
  $('zHr').innerHTML = '<div class="mrd">' + hz.map((z, i, a) => { const [k, ...ad] = z.name.split(' '); return '<div style="--k:' + ZCOL[Math.min(i, 6)] + '"><i' + (i >= ZLT ? ' class="lt"' : '') + '>' + esc(k) + '</i><span>' + esc(ad.join(' ')) + '</span><b>' + (i === 0 ? '< ' + a[1].lo : i === a.length - 1 ? z.lo + '+' : z.lo + '–' + z.hi) + '</b></div>'; }).join('') + '</div><p class="sub">Atım/dk. Friel yöntemiyle, eşik nabzın ' + Math.round(A.lthr) + ' alınarak. Maks. nabzın ' + Math.round(A.hrmax) + '.</p>';
  const pz = A.V.v ? RM.paceZones(A.V.v) : null, v0 = pz && pz[0].slow * 0.97, v1 = pz && pz[4].fast * 1.02, vp = v => (v - v0) / (v1 - v0) * 100;
  $('zPace').innerHTML = pz ? zoneRows(pz.map(z => ({name: z.name, t: F(1000 / z.fast) + '–' + F(1000 / z.slow), a: vp(z.slow), b: vp(z.fast)}))) + '<div class="zax"><span>yavaş</span><span>hızlı</span></div><p class="mute">dk/km, Daniels tablosu (VDOT ' + num(A.V.v, 1) + ').' + (COACH.easyZone(A) && COACH.easyZone(A).src === 'model' ? ' Kişisel kolay tempon nabızdan: ' + F(1000 / COACH.easyZone(A).vHi) + '–' + F(1000 / COACH.easyZone(A).vLo) + '.' : '') + '</p>' : '<p class="mute">Bekleniyor</p>';
  bars($('zPace'));
  const dists = [['5K', 5000], ['10K', 10000], ['Yarı mar.', 21097.5], ['Maraton', 42195]];
  BT ??= COACH.backtest(dataD(), S, A); const pR = (d, t) => { const q = COACH.predRange(BT, d, t); return q ? '<br><small class="mute">' + fmtT(q.lo) + '–' + fmtT(q.hi) + '</small>' : ''; };
  $('tPred').innerHTML = '<tr><th>Mesafe</th><th class="r">Sana özel</th><th class="r">dk/km</th><th class="r" lang="en">Daniels</th></tr>' + (A.V.v ? dists.map(([n, d]) => { const t1 = RM.danielsTime(A.V.v, d), t2 = A.pred(d); return '<tr><td>' + n + '</td><td class="r big2">' + fmtT(t2) + pR(d, t2) + '</td><td class="r">' + F(t2 / d * 1000) + '</td><td class="r mute">' + fmtT(t1) + '</td></tr>'; }).join('') : '');
  $('methods').innerHTML = [
    ['VDOT', 'Daniels & Gilbert (1979) oksijen maliyeti ve sürdürülebilir %VO2max denklemleri; son 120 günün 1 mil ve üzeri en iyi eforlarının en yükseği. Üç efordan azsa pencere 365 güne genişler.'],
    ['Kritik hız ve eşik', '2–30 dakikalık en iyi eforlara doğrusal mesafe-zaman modeli (Monod & Scherrer 1965; Jones ve ark. 2019). Laktat eşiği (MLSS) kritik hızın ~%95\'i alınır (Pringle & Jones 2002).'],
    ['LTHR', 'En çok iki yöntemin ortalaması: kişisel nabız-hız regresyonunda MLSS hızına karşılık gelen nabız ve Friel saha testi (30 dk+ sert koşunun 10.–30. dakika ortalaması, nabız akışından). Friel verisi yoksa ikincisi en sert 25–70 dk koşunun ortalaması.'],
    ['Bölgeler', 'Friel LTHR yüzdeleri (7 bölge) ve Daniels E/M/T/I/R tempoları.'],
    ['Antrenman yükü', 'Banister TRIMP (dakika × nabız rezervi × 0,64·e^(1,92·HRr)), koşunun 30 saniyelik nabız parçalarından toplanır; parça kaydı yoksa ortalama nabızdan; nabzı olmayan koşularda kişisel modelden tahmini nabız. Yük, eşik nabzında 1 saat = 100 olacak şekilde ölçeklenir (hrTSS; Intervals.icu ve TrainingPeaks ile aynı ölçek, form eşikleri bu ölçeğe göre). CTL 42 gün, ATL 7 gün üstel ortalama, TSB = CTL − ATL (Coggan).'],
    ['Yarış tahmini', 'Daniels eşdeğer süresi + kişisel dayanıklılık eğimi: yarış benzeri eforlarda (≥3 km, koşunun ≥%75\'i, nabız ≥%93 LTHR) VDOT ~ ln(mesafe) eğimi.'],
    ['Statlar', 'Her stat ham değerin 0–99 ölçeğe doğrusal dönüşümüdür: Aerobik VDOT 20→70; Eşik MLSS/vVO2max %70→%95; Dayanıklılık en uzun koşu 5→25 km ve eğim −4→0; Sürat 5K süresi 40:00→16:00 (son dönemin en iyi 5K\'sı ya da 3K eforunun Daniels eşdeğeri); Verimlilik %85 LTHR\'deki hız 1,8→4,2 m/s; Kondisyon CTL 0→55.'],
    ['Rüzgâr', 'Tahminin 10 m rüzgârı logaritmik profil ile 2 m\'ye indirilir (z0 0,1 m). Koşu maliyeti 3,8 J/kg/m (di Prampero) + hava direnci ½ρ·CdA·(v+w)² (Pugh 1971; CdA 0,24 m², verim %25); aynı metabolik güçte hız çözülür.'],
    ['Koşu türü', 'Koşunun 30 saniyelik nabız parçalarından; ısınma ve soğuma çıkarılır (ilk 10, son 5 dk). Kesintisiz en az 15 dk ≥ %97 LTHR yarış eforu; toplam 12 dk ≥ %94 LTHR eşik; toplam 15 dk ≥ %90 LTHR tempo; sürenin ≥ %80\'i kolay aralığın altındaysa toparlanma, üst sınırı aşmıyorsa kolay. Uzun koşu: en az 60 dk ya da son 30 günün en uzununun ≥ %80\'i; uzun koşuda nabız kayması tempo sayılmaz, sürenin en az dörtte üçü %90 üstünde olmalı. Parça kaydı yoksa ortalama nabza bakılır. Hızlı ve yavaş bölümleri belirgin biçimde ayrılan (≥ %15) ve en az üç kez tekrarlanan, her tekrarında nabzı kolay sınırını geçen koşu interval (uzun ve eşit iki tekrar da yeter); kadansı 140\'ın altında kalan aralar yürüyüş (Chase 2023); son km\'ler ilk km\'lerden ≥ %7 hızlıysa progresif.'],
    ['Antrenör', 'Haftanın hedefi son dört haftanın ortancasından en fazla %20 ve 2,5 km fazla. Uzun koşu son 30 günün en uzunu kadar, kalite antrenmanı ısınma, en az iki tekrar ve soğuma kadar, kolay koşu en az 3 km; haftanın toplamı 14 günlük yük sınırını aşmaz. Hiçbir koşu son 30 günün en uzununu %10\'dan fazla geçmez (Frandsen ve ark. 2025). Günler alıştığın günlere göre seçilir: iki sert seans arasında en az 72 saat, haftada dört ve daha az koşuda sert ya da uzun koşunun ertesi dinlenme, mümkünse art arda iki koşu günü yok. Bugün kartı o takvimin bugünkü koşusunu söyler. Şu kısıtlardan biri varsa sert ve uzun koşu yerine kolay koşu gelir: 10 gün ya da daha uzun aradan dönüş, son 14 günün kilometresinin ondan önceki altı haftanın en yüksek iki haftalık toplamını hem %30 hem 5 km aşması, iki zayıf toparlanma göstergesi, haftalık HRV\'nin normal aralığın altına inmesi. Form −25\'in altındaysa dinlenme. Kalite antrenmanı en zayıf iki kalite statını haftalık dönüşümle, yarış yaklaşınca yarış temposunu hedefler.'],
    ['Her koşudan VO2max', 'Runalyze\'ın efektif VO2max fikri, kişisel modelle: koşu hızı nabız–hız eğiminle eşik nabzına taşınır, Daniels\'ta bu hız VO2max\'ın %88\'i sayılır; yarış benzeri eforların VDOT\'uyla kalibre edilir. Genel %HRmax→%VO2max formülü (Swain 1994) sentetik testte 3–5 puan saptığı için kullanılmadı.'],
    ['Ara verme', 'Literatür eğrileri: plazma hacmi 2–4 haftada ~%12 düşer, aynı tempoda nabız ~%11 artar (Coyle, Hemmert & Coggan 1986); 14 günde plazma −%5, nabız +11 atım (Houmard ve ark. 1992), eğri zaman sabiti 14 gün; VO2max 12–21 günde ~%7, 56 günde ~%16 (Coyle ve ark. 1984); oksidatif enzimlerin yarı ömrü ~12 gün. Kişisel etki: her koşunun beklenen nabızdan sapması, aradan önceki son koşulara göre; ln(ara gün) üzerine regresyon. Koşu raporundaki beklenen nabza bu kişisel etki eklenir: eğim belirsizliğine göre sıfıra doğru küçültülür (b² / (b² + se²)), verindeki en uzun aranın ötesine taşınmaz.'],
    ['Yük çeşitliliği', 'Foster (1998) monotonluk = günlük TRIMP ortalaması / standart sapması (7 gün); zorlanma = haftalık yük × monotonluk.'],
    ['Uyku', 'Borç: 8 saate göre eksiğin 7 gün zaman sabitli birikimi (Birleşik Performans Modeli; Rajdev 2013, Ramakrishnan 2016). Düzen: son 60 gecenin standart sapması, sınıflar 60, 90 ve 120 dakika (Huang 2020). Koşunun bitiş saati: o gecenin uykusu, yakın koşusuz gecelere göre; saat ve yük aynı regresyonda (Leota 2025). Dinlenik nabız: koşudan uzak günlerde uyku sapmasıyla nabız sapmasının regresyonu, ardışık günlerin benzerliği düzeltilerek.'],
    ['Gözlemler ve koşu raporu', 'Her gözlem bir önem puanıyla üretilir (değişimin büyüklüğü, risk, rekor yakınlığı); en önemli dördü gösterilir. Koşu raporu: kişisel nabız modelinin beklentisi, aerobik ayrışma (Friel Pa:HR, ısınma sonrası iki yarı), tempo dağılımı, adım, bölge süresi, en iyi eforlar, o saatin hava kaydıyla geriye dönük rüzgâr hesabı. Koşu içi olaylar: tempo sabitken nabzın kişisel modelden 30 saniye boyunca belirgin sapıp kendiliğinden inmesi (en az 45 sn), medyan hızın %15 üstünde 30 sn ve daha uzun hızlanmalar ve duruşlar bulunur; nabız sapması tempoya uygun nabızla değiştirilir, hızlanma ve duruş nabız–hız modeline girmez, yük hesabı ham nabızla yapılır. Göğüs bandı kuru tenle teması kaybederse nabız dakikalarca düşük ya da donuk kalıp saniyeler içinde 20 atımdan çok sıçrar; tempo değişmediyse bu bölüm ölçüm hatası sayılır, tempoya uygun nabızla doldurulur ve yük de düzeltilmiş nabızla hesaplanır. Sebep tahmini o saatin yağışı ve sıcaklığı, sapmanın aniliği ve tempo düşüşüne dayanır.']
  ].map(([k, t]) => '<p><b>' + k + ':</b> ' + esc(t) + '</p>').join('') + '<p class="mute">En iyi eforlar antrenman koşularından gelir; gerçek bir yarış ya da test koşusu değerleri keskinleştirir.</p>';
  safe(renderCn);
}

/* ---------- Antrenörün kısa notu: her grafik ve tablonun altında ne anlama geldiği ve antrenörün önerisini nasıl etkilediği ----------
   Kerem (20 Ara): "antrenör tablolarda, grafiklerde alta küçük not düşsün; analizlerin antrenör yorumlarına etkisi de görünsün".
   Not, karttaki bir öğenin id'sine bağlanır; [ne anlama geliyor, antrenöre etkisi]. Veri yoksa not yok. */
function putCn(id, say, eff) {
  const el = $(id), card = el && el.closest('.card'); if (!card) return; let n = card.querySelector(':scope > .cn');
  if (!say && !eff) { if (n) n.remove(); return; }
  if (!n) { n = document.createElement('div'); n.className = 'cn'; card.appendChild(n); }
  n.innerHTML = cn(say, eff);
}
const pcS = x => (x > 0.5 ? '+' : x < -0.5 ? '−' : '') + '%' + num(Math.abs(Math.round(x)));
const CN = {
  // Toparlanma
  chRhr: () => { const R = REC, h = R && R.rhr; if (!h || h.base == null) return null; const up = h.up || h.trend === 1, gun = h.live ? 'Bugün' : recDay(h.t).replace(/^./, c => c.toLocaleUpperCase('tr'));
    return [h.trend === 1 ? 'Dinlenik nabzın bir haftadır normalinin üstünde. Bu genelde biriken yorgunluk, az uyku, sıcak ya da başlayan bir hastalık demektir (Buchheit 2014).'
      : !h.up && h.trend === -1 ? 'Dinlenik nabzın normalinin altında: iyi toparlanıyorsun. Aerobik gelişim de dinlenik nabzı zamanla düşürür.'
      : h.up ? gun + ' dinlenik nabzın normalinden ' + Math.round(h.d) + ' atım yüksek. Tek gün önemsiz olabilir; yarın da yüksekse yorgunluk birikiyor demektir.'
      : h.live && h.live.est == null && h.d >= h.thr1 ? 'Bugün şu ana kadar normalinden ' + Math.round(h.d) + ' atım yüksek. Akşama kadar düşebilir, o yüzden henüz yorgunluk işareti saymıyorum.'
      : 'Dinlenik nabzın normal aralığında; yorgunluk işareti yok.',
      up ? (R.level >= 2 ? 'Bugün zayıf gösterge saydım; başka bir gösterge de zayıf olduğu için bugün sert antrenman yok.' : 'Bugün zayıf gösterge saydım. Tek başına planı değiştirmez; uyku ya da HRV de zayıflarsa sert antrenmanı kolaya çeviririm.')
        : 'Bugün plana etkisi yok. Bir gün normalinden ' + Math.round(h.thr1) + ' atım yüksek çıkarsa ya da haftalık ortalaman bandın üstüne çıkarsa zayıf gösterge sayarım.']; },
  chHrv: () => { const R = REC, H = R && R.hrv; if (!H) return null;
    if (H.base == null) return ['Normal aralığın çıkınca (' + H.need + ' gece) burada HRV\'nin ne anlattığını yazacağım.', null];
    const say = H.drop ? (H.drop === 'two' ? 'HRV\'n son iki gecedir normalinin belirgin altında.' : 'Bu sabah HRV\'n normalinin çok altında.') + ' Ani düşüş genelde toparlanamadığını gösterir: ağır yük, kısa uyku ya da stres. ' + (H.both ? 'Dinlenik nabzın da yükseldi; bu ikili başlayan bir hastalığın erken işareti olabilir (Mishra 2020; Hirten 2021). Kendini halsiz hissediyorsan dinlen.' : 'Birkaç gün sürer ve dinlenik nabzın da yükselirse hastalık başlıyor olabilir; bu gece erken yat.')
      : H.low7 ? 'HRV\'nin haftalık ortalaması normalinin altında (' + pcS(H.pct7) + '). Vücudun yükü henüz karşılayamıyor; birkaç gün kolay koşu ve iyi uyku genelde yeter.'
      : H.st7 === 1 ? 'HRV\'n normalinin üstünde (' + pcS(H.pct7) + '): toparlanman iyi, sert antrenman için uygun bir dönem.'
      : H.z != null && H.z <= -1 ? 'Haftalık ortalaman normal ama bu sabahki değer belirgin düşük. Tek gece geç yemek, stres ya da kötü uykudan etkilenir; yarın da düşükse dikkat.'
      : H.cvUp ? 'Ortalaman yerinde ama geceler her zamankinden çok oynuyor. Düzensiz uyku saati ya da stres buna yol açar; düzenli yatış HRV\'yi oturtur (Plews 2012).'
      : H.r7 != null ? 'HRV\'n normal aralığında: toparlanma dengede.' : 'Haftalık ortalama için son 7 günde en az 3 gece gerekiyor.';
    const eff = H.drop && H.both ? 'Bu yüzden bugün dinlenme önerdim.' : H.low7 ? 'Bu yüzden normal aralığına dönene kadar sert antrenman ve uzun koşu önermiyorum.'
      : H.drop || (H.z != null && H.z <= -1) ? 'Bugün zayıf gösterge saydım; dinlenik nabız ya da uyku da zayıflarsa sert antrenmanı kolaya çeviririm.'
      : 'Bugün plana etkisi yok. Haftalık ortalama aralığın altına inerse sert antrenmanı ertelerim; iki gece art arda düşerse seni uyarırım.';
    return [say, eff]; },
  wHrvT: () => { const H = REC && REC.hrv; if (!H || !H.base || !A) return null;
    const km = k0 => A.runs.filter(r => { const k = COACH.lday(r.t); return k >= k0 && k < k0 + 7; }).reduce((t, r) => t + r.dist, 0) / 1000;
    const ws = H.weeks.filter(w => w.n >= 3).map(w => ({...w, km: km(w.k0), p: (w.avg / H.base - 1) * 100})); if (ws.length < 4) return null;
    const hi = ws.reduce((a, b) => b.km > a.km ? b : a), lo = ws.reduce((a, b) => b.km < a.km ? b : a), dS = t => new Date(t + 4 * 36e5).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'});
    const r4 = ws.slice(0, 4), p4 = ws.slice(4, 8), g = a => Math.exp(a.reduce((s, w) => s + Math.log(w.avg), 0) / a.length), tr = p4.length >= 2 ? (g(r4) / g(p4) - 1) * 100 : null;
    const sens = hi.km - lo.km >= 3 && hi.p - lo.p <= -3;
    return ['En çok koştuğun hafta (' + dS(hi.t0) + ', ' + num(hi.km, 1) + ' km) HRV ortalaman normaline göre ' + pcS(hi.p) + ', en az koştuğun hafta (' + num(lo.km, 1) + ' km) ' + pcS(lo.p) + ' idi. ' +
      (hi.km - lo.km < 3 ? 'Haftalık km\'lerin birbirine yakın; yükün etkisini ayırt etmek için fark az.' : sens ? 'Yük artınca HRV\'nin düşmesi beklenen tepki; ertesi hafta toparlanıyorsa uyum iyi.' : 'Bu hacimde km\'nin HRV\'ne belirgin bir etkisi yok; yükü rahat taşıyorsun.') +
      (tr != null && Math.abs(tr) >= 3 ? ' Son 4 haftanın ortalaması önceki haftalara göre ' + pcS(tr) + (tr > 0 ? ': aylar içinde yükselen HRV, antrenmana olumlu uyumun işaretidir (Plews 2012).' : ': aylar içinde düşen HRV yorgunluğun birikiyor olabileceğini gösterir.') : ''),
      'Bu tablo planı doğrudan değiştirmez; günlük karar son 7 gecenin ortalamasıyla verilir.']; },
  wHrvResp: () => { const Q = REC && REC.hrvResp; if (!Q || Q.missing) return null; const m1 = Q.hard.j[1], dn = m1.n >= 3 && m1.m + m1.ci < 0;
    return [dn ? 'Sert koşudan sonraki sabah HRV\'n ortalama ' + pcS(m1.m) + '. ' + (Q.rt > 3 ? 'Üç sabah sonra bile toparlanmamış; sert günler arasına en az üç gün koy.' : 'Toparlanman ' + (Q.rt - 1 === 1 ? 'bir' : 'iki') + ' gün sürüyor; sert günleri en az ' + Q.rt + ' gün arayla koy.') : 'Sert koşulardan sonra bile HRV\'n düşmüyor: koşuların seni bir gecede toparlanamayacak kadar yormuyor.',
      'Planı değiştirmez; notta kalite günlerinin arasını önerirken bunu kullanırım.']; },
  wResp: () => { const R = REC, RP = R && R.resp; if (!RP || RP.missing || !A) return null; const kh = COACH.lastHard(A, RP.cut, Date.now()), g = kh != null ? COACH.lday(Date.now()) - kh : null;
    return [RP.rt === 1 ? 'Sert koşulardan sonraki sabah bile dinlenik nabzın normal: hızlı toparlanıyorsun.' : RP.rt > 3 ? 'Sert koşulardan sonra dinlenik nabzın üç günden uzun yüksek kalıyor; sert günleri seyrek tut.' : 'Sert bir koşudan sonra dinlenik nabzın ' + (RP.rt === 2 ? 'bir' : 'iki') + ' gün yüksek kalıyor; bu, literatürdeki 24–48 saatlik toparlanmayla uyumlu (Stanley 2013).',
      'Bu tablo planı tek başına değiştirmez. İki sert seans arasına her durumda en az 72 saat koyuyorum' + (g == null ? '.' : g < 3 ? '; son sert koşunun üstünden henüz bu kadar geçmedi.' : '; şu an bu süre dolmuş durumda.')]; },
  chSleep: () => { const sl = REC && REC.sleep, SL = COACH.SLEEP_LOW; if (!sl || sl.avg7 == null) return null; const low = sl.h < SL || sl.avg7 < SL;
    return [sl.avg7 < SL ? 'Bu hafta uykun kısa; toparlanmanın önündeki en büyük engel bu. Uyku eksiği fark edilmeden birikir (Van Dongen 2003).' : sl.avg7 < 7 ? 'Önerilen 7 saatin ' + Math.max(5, Math.round((7 - sl.avg7) * 12) * 5) + ' dakika altındasın; o kadar erken yatmak yeter.' : 'Uykun yeterli; toparlanmanın en ucuz yolu bu.',
      low ? 'Bugün zayıf gösterge saydım' + (REC.level >= 2 ? ' ve başka bir gösterge de zayıf olduğu için bugün sert antrenman yok.' : '; tek başına planı değiştirmez, notta tempo yerine nabza göre koşmanı söylerim.') : 'Son gece ya da son 7 gecenin ortalaması 6 saatin altına düşerse zayıf gösterge sayarım.']; },
  chDebt: () => { const B = REC && REC.sleep && REC.sleep.debt; if (!B) return null;
    return [B.st === 2 ? 'Haftalardır az uyuyorsun ve vücudun bunu taşıyor. Tek bir uzun gece yetmez; birkaç gece üst üste erken yat.' : B.st === 1 ? 'Biraz uyku borcun var. Yarış ya da sert hafta öncesinde birkaç gece uzun uyuyup borcu azaltmak işe yarar (Roberts 2019).' : 'Uyku borcun düşük; sert haftalar için iyi bir zemin.',
      'Bu sayı planı tek başına değiştirmez; karar için dün gecenin ve son 7 gecenin süresine bakıyorum.']; },
  wReg: () => { const sl = REC && REC.sleep, G = sl && sl.reg, W = sl && sl.week; if (!G || G.sd == null) return null;
    return [(G.c === 0 ? 'Uykun düzenli; süre kadar düzen de önemli.' : G.c === 1 ? 'Uykun biraz oynak ama sınırların içinde.' : 'Uykun geceden geceye çok değişiyor. Kısa geceyi uzunla kapatmak yerine her gece benzer süre uyumak daha iyi.') + (W && W.sig && W.d > 0.5 ? ' Hafta sonuna uyandığın geceler ' + Math.round(W.d * 60) + ' dakika daha uzun: hafta içi eksik uyuyorsun, vücudun hafta sonu kapatmaya çalışıyor.' : '') + (G.ch === -1 ? ' Son iki ayda belirgin düzelmiş.' : G.ch === 1 ? ' Son iki ayda düzenin bozulmuş.' : ''),
      G.c >= 2 ? 'Planı değiştirmez; notta düzeni hatırlatırım.' : 'Plana etkisi yok.']; },
  wLate: () => { const E = REC && REC.late; if (!E || !E.bins) return null; const kotu = E.sig && E.b <= -5;
    return [kotu ? 'Koşun geç bittikçe uykun kısalıyor. Sert koşuları günün erken saatine al; geç kaldığın akşam kolay koş.' : E.sig && E.b >= 5 ? 'Geç koştuğun akşamlar uykun kısalmıyor, hatta biraz uzuyor; akşam koşmak sana dokunmuyor.' : 'Akşam geç koşmak uykunu belirgin biçimde kısaltmıyor. Yine de sert koşuyu yatmaya çok yakın bitirmemek iyi olur (Leota 2025).',
      kotu ? 'Bunu notta hatırlatırım; planın gününü ya da türünü değiştirmez.' : 'Plana etkisi yok. Belirgin bir kısalma çıkarsa notta söylerim.']; },
  wDose: () => { const Q = REC && REC.dose; if (!Q || !Q.bins || (Q.sig && Q.b > 0)) return null;
    return [Q.sig ? 'Az uyuduğun gecenin yükünü kalbin ertesi gün taşıyor. Dinlenik nabzın yüksek çıkarsa önce dün gece ne kadar uyuduğuna bak.' : 'Uyku süren dinlenik nabzına belirgin biçimde yansımıyor; nabzın yükselirse sebebi büyük olasılıkla uyku değil.',
      'Planı doğrudan değiştirmez; dinlenik nabzın normalinin belirgin üstüne çıkarsa onu ayrıca zayıf gösterge sayarım.']; },
  wPerf: () => { const PF = REC && REC.perf; if (!PF) return null; const ok = (c, sg) => c && c.sig && c.stable !== false && Math.sign(c.b) === sg;
    const y = [ok(PF.sleep, -1) ? 'az uyuduğun gecenin ertesinde' : null, ok(PF.rhr, 1) ? 'dinlenik nabzın yüksekken' : null, ok(PF.hrv, -1) ? 'HRV\'n düşükken' : null].filter(Boolean);
    return [y.length ? 'Senin verinde ' + y.join(', ').replace(/, ([^,]*)$/, ' ve $1') + ' aynı tempo daha ağır geliyor. Böyle günlerde tempo değil nabız hedefiyle koş; saatteki tempoya takılma.' : 'Şimdilik uyku, dinlenik nabız ya da HRV\'nin koşu nabzına belirgin bir etkisi görünmüyor; veri arttıkça değişebilir.',
      y.length ? 'Bu etkiyi notta kullanırım: o gün nabız hedefiyle koşmanı söylerim. Sert antrenman kararını bu kart değiştirmez.' : 'Anlamlı bir etki çıkarsa notta o gün nabız hedefiyle koşmanı söylerim.']; },
  chKg: () => { const K = kgTrend(HC.d && HC.d.days); if (!K) return null; return [null, 'Kilon yalnız rüzgâr hesabında kullanılır; antrenman önerisini değiştirmez.']; },
  // Gelişim ve yük
  chLoad: () => { if (!A) return null; const t = A.L.tsb, c = A.L.ctl, c4 = A.load.length > 28 ? A.load[A.load.length - 29].ctl : null;
    return [(t < -25 ? 'Yorgunluğun kondisyonunun çok üstünde; sakatlık riski artar.' : t < -10 ? 'Yorgunsun: son günlerin yükü kondisyonunun üstünde. Birkaç gün hafif tut.' : t > 15 ? 'Çok dinlenmişsin; uzun sürerse kondisyon düşer, yükü artırabilirsin.' : t > 5 ? 'Tazesin: sert antrenman ya da yarış için iyi bir zaman.' : 'Yük ve toparlanma dengede.') +
      (c4 != null && Math.abs(c - c4) >= 2 ? ' Kondisyonun 4 hafta önce ' + Math.round(c4) + ' idi, şimdi ' + Math.round(c) + '.' : ''),
      t < -25 ? 'Form −25\'in altında olduğu için bugün dinlenme önerdim.' : 'Form yalnız −25\'in altına inerse planı değiştirir, o gün dinlenme öneririm. Haftada birkaç koşuda tek koşu bile formu çok oynattığı için yük sıçramasına son 14 günün kilometresinden bakıyorum.']; },
  chMono: () => { if (!A) return null; const M = COACH.monotony(A), w = M[M.length - 1]; if (!w || w.mono == null) return null;
    return [w.mono > 2 ? 'Günlerin birbirine çok benziyor. Aynı yükü her gün tekrarlamak yorgunluğu artırır (Foster 1998); bir kolay, bir sert gün yap.' : 'Kolay ve sert günlerin ayrışıyor; yük çeşitliliğin iyi.', 'Planı doğrudan değiştirmez; haftalık planı zaten kolay ve sert günleri ayıracak şekilde kuruyorum.']; },
  split: () => { if (!A || A.easyShare == null) return null; const e = A.easyShare;
    return ['Dayanıklılık sporcuları zamanlarının yaklaşık %80\'ini kolay geçirir (Seiler 2010); kolay koşu aerobik tabanı, sert koşu hızı geliştirir.',
      e < 0.6 ? 'Bu yüzden önerilerde kolay koşuyu öne alıyorum ve kolay nabız sınırını vurguluyorum.' : 'Dengen iyi olduğu için plana ek kısıt koymuyorum.']; },
  ready: () => { if (!A) return null; const R = COACH.readiness(A), g = +S.goalD, r = R.rows.find(x => x.d === g), ok = R.rows.filter(x => x.p >= 0.9).pop(), best = R.rows.reduce((a, b) => b.p > a.p ? b : a);
    return [r ? 'Hedefin için hazırlığın %' + Math.round(r.p * 100) + '. ' + (r.p >= 0.9 ? 'Hacmin ve uzun koşun yeterli; tempo çalışmasına ağırlık verebilirsin.' : r.a < r.b ? 'Eksik olan haftalık km; uzun koşu yerinde.' : 'Eksik olan uzun koşu; haftada bir uzun koşuyu yavaş yavaş uzat.') : ok ? 'Şu anki hacminle rahatça koşabileceğin en uzun mesafe ' + ok.n + '.' : 'Hacmin henüz hiçbir yarış mesafesi için tam yeterli değil; en yakını ' + best.n + ' (%' + Math.round(best.p * 100) + ').',
      'Hedef yarış seçersen haftalık plan bu hazırlıktan başlar.']; },
  chVdot: () => { if (!A || !A.V.v) return null; return ['VDOT en iyi eforlarından gelir; yalnız gerçekten zorladığın koşularda yükselir. Ara sıra bir 5K testi ya da yarış onu keskinleştirir.', 'Antrenman tempoların (kolay, eşik, interval) ve yarış tahminlerin bu sayıdan hesaplanır.']; },
  chEff: () => { const E = A && COACH.effVO2(A); if (!E || !E.now) return null; const d = E.prev ? E.now - E.prev : null;
    return [(A.V.v - E.now > 2 ? 'Son koşularında aynı nabızla daha yavaşsın. Yorgunluk, ara ya da hava etkisi olabilir.' : 'Son koşuların en iyi eforlarınla uyumlu.') + (d != null && Math.abs(d) >= 1 ? ' Önceki 30 güne göre ' + (d > 0 ? num(d, 1) + ' puan yukarıdasın.' : num(-d, 1) + ' puan aşağıdasın.') : ''), 'Planı değiştirmez; formunun gidişini VDOT\'tan daha çabuk gösterir.']; },
  chEf: () => { const s = efSeries(); if (s.length < 8) return null; const m = a => a.reduce((t, p) => t + p.y, 0) / a.length, n = Math.min(5, Math.floor(s.length / 2)), d = (m(s.slice(-n)) / m(s.slice(0, n)) - 1) * 100;
    return [Math.abs(d) < 2 ? 'Aerobik verimliliğin bir yıldır yerinde: aynı nabızla aynı hızdasın.' : d > 0 ? 'Aynı nabızla bir yıl öncesine göre %' + Math.round(d) + ' daha hızlısın: aerobik gelişimin en doğrudan işareti.' : 'Aynı nabızla bir yıl öncesine göre %' + Math.round(-d) + ' daha yavaşsın; kolay koşu payını artırmak bunu düzeltir.', 'Planı değiştirmez; gelişimini notta anlatırken kullanırım.']; },
  chWeek: () => { if (!A) return null; const P = COACH.weekPlan(A);
    return ['Sakatlık riskini en çok tek bir koşunun son 30 gündeki en uzun koşunu %10\'dan fazla aşması artırıyor (Frandsen ve ark. 2025); haftalık toplamın artışı o kadar belirleyici değil.', 'Bu haftanın hedefi ' + num(P.targetKm, 1) + ' km.' + (P.L30 >= 3 ? ' Uzun koşu son 30 günün en uzununa (' + num(P.L30, 1) + ' km) bağlı, hiçbir koşu onu %10\'dan fazla aşmıyor.' : '')]; },
  // Model
  valid: () => { if (!A) return null; const ez = COACH.easyZone(A);
    return [A.regMAE != null ? (A.regMAE < 5 ? 'Nabız modelin bir koşunun nabzını ortalama ' + num(A.regMAE, 1) + ' atım hatayla tahmin ediyor; kişisel tempolarına güvenebilirsin.' : 'Nabız modelinin hatası ' + num(A.regMAE, 1) + ' atım; tempo önerilerini nabızla birlikte kullan.') : 'Nabız modeli için veri birikiyor.',
      ez && ez.src === 'model' ? 'Kolay tempon bu modelden geliyor; model zayıflarsa Daniels tablosuna dönerim.' : 'Model yeterince sağlam olmadığı için kolay tempon Daniels tablosundan geliyor.']; },
  zHr: () => { if (!A) return null; const z = RM.hrZones(A.lthr); return ['Z1 ve Z2 kolay koşudur: kolay günlerde nabzın ' + COACH.easyHi(A) + '\'' + COACH.sfx(COACH.easyHi(A), true) + ' geçmesin; eşik antrenmanı ' + z[3].lo + '–' + z[4].lo + ' aralığında.', 'Bütün önerilerdeki nabız sınırları bu bölgelerden.']; },
  zPace: () => A && A.V.v ? [null, 'Tempo önerilerim bu tablodan; kolay tempo, model sağlamsa senin nabzından.'] : null,
  tPred: () => { if (!A || !A.V.v) return null; const t = A.pred(10000); return ['Bugünkü formunla 10K\'yı yaklaşık ' + fmtT(t) + ' sürede koşarsın. Uzun mesafede tahmin, senin dayanıklılık eğimine göre ayarlandı.' + (COACH.predRange(BT, 10000, t) ? ' Küçük yazılan aralık, geçmiş eforlarında tahminin ne kadar şaştığını gösterir.' : ''), 'Hedef yarış planı ve tempo antrenmanları bu tahmine dayanır.']; },
};
function renderCn() { for (const [id, f] of Object.entries(CN)) { let r = null; try { r = f(); } catch (e) { console.warn('antrenör notu', id, e); } putCn(id, ...(r || [])); } }

/* ---------- HARİTA ----------
   Gerçek harita karoları (OSM) bu görünümde yüklenemiyor (claude.ai sayfaları dış görsele kapalı).
   Arka plan: tüm koşularının rota çizgilerinden kişisel bir yol haritası. APK'da yerine OSM karoları gelir. */
const decoded = id => { if (!polyCache.has(id)) polyCache.set(id, PS.p[id] ? RM.decode(PS.p[id]) : null); return polyCache.get(id); };
// Yakınlaştırma durumu svg._z = {z, dx, dy}: taban izdüşüm ekrana sığdırır, z/dx/dy onun üstüne uygulanır
function mapFrame(svg, pts, pad = 26, ust = 62) { // ust: pusula ve rüzgâr kutusu rotanın üstüne binmesin
  // svg görünen kutunun (mapbox) üç katı: her yana bir ekran fazladan çizilir, sürüklerken boşluk görünmez
  const W = svg.parentNode.clientWidth, H = svg.parentNode.clientHeight, c = Math.cos(pts[0][0] * Math.PI / 180), Z = svg._z || {z: 1, dx: 0, dy: 0};
  svg.setAttribute('viewBox', -W + ' ' + -H + ' ' + 3 * W + ' ' + 3 * H);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [la, lo] of pts) { x0 = Math.min(x0, lo * c); x1 = Math.max(x1, lo * c); y0 = Math.min(y0, la); y1 = Math.max(y1, la); }
  const k0 = Math.min((W - 2 * pad) / (x1 - x0 || 1e-4), (H - pad - ust) / (y1 - y0 || 1e-4)), ox = (W - (x1 - x0) * k0) / 2, oy = (H + pad - ust - (y1 - y0) * k0) / 2;
  const X = p => (ox + (p[1] * c - x0) * k0 - W / 2) * Z.z + W / 2 + Z.dx, Y = p => (H - oy - (p[0] - y0) * k0 - H / 2) * Z.z + H / 2 + Z.dy;
  const lonAt = x => ((x - W / 2 - Z.dx) / Z.z + W / 2 - ox) / k0 / c + x0 / c, latAt = y => y0 + (H / 2 - oy - (y - H / 2 - Z.dy) / Z.z) / k0;
  return {W, H, k: k0 * Z.z, z: Z.z, moved: Z.z !== 1 || Z.dx || Z.dy, c, X, Y, lonAt, latAt};
}
/* ---------- taban haritası ----------
   APK ilk açılışta koştuğun bölgenin yollarını, kıyısını, su ve park alanlarını OpenStreetMap'ten (Overpass) bir kez indirir,
   sadeleştirip (Douglas–Peucker, ~4 m) IndexedDB'ye yazar ve Saha Kartı diliyle vektör olarak çizer. Sonrası internetsiz. */
const BASE = {d: null, busy: false}; window.__BASE = BASE; // testler için
const BCLS = [['park', /^(park|pitch|track|stadium|garden)$/, 'leisure'], ['water', /^water$/, 'natural'], ['river', /^(river|stream|canal)$/, 'waterway'], ['coast', /^coastline$/, 'natural'],
  ['major', /^(motorway|trunk|primary|secondary)(_link)?$/, 'highway'], ['minor', /^(tertiary|unclassified|residential|living_street|pedestrian)(_link)?$/, 'highway'], ['path', /^(footway|path|cycleway|track|steps)$/, 'highway']];
const idb = (mode, f) => new Promise((ok, no) => { const q = indexedDB.open('kl', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onerror = () => no(q.error);
  q.onsuccess = () => { const t = q.result.transaction('kv', mode), r = f(t.objectStore('kv')); t.oncomplete = () => {q.result.close(); ok(r && r.result);}; t.onerror = t.onabort = () => {q.result.close(); no(t.error);}; }; });
// Douglas–Peucker, 1e-5 derecelik tamsayı koordinatlarda; boylam enleme göre cos ile ölçeklenir
function simplify(p, tol, c) {
  if (p.length <= 4) return p; const n = p.length / 2, keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const st = [[0, n - 1]];
  while (st.length) { const [a, b] = st.pop(); const ax = p[2 * a + 1] * c, ay = p[2 * a], bx = p[2 * b + 1] * c, by = p[2 * b], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1; let m = -1, md = tol;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((p[2 * i + 1] * c - ax) * dy - (p[2 * i] - ay) * dx) / L; if (d > md) { md = d; m = i; } }
    if (m > 0) { keep[m] = 1; st.push([a, m], [m, b]); } }
  const o = []; for (let i = 0; i < n; i++) if (keep[i]) o.push(p[2 * i], p[2 * i + 1]); return o;
}
function baseFromOverpass(j, into) {
  const out = into || {}, c = Math.cos(((j.elements || []).find(e => e.geometry) || {geometry: [{lat: 40}]}).geometry[0].lat * Math.PI / 180), seen = new Set();
  for (const [k] of BCLS) { out[k] = out[k] || []; for (const w of out[k]) if (w.id) seen.add(w.id); }
  for (const e of j.elements || []) {
    if (e.type !== 'way' || !e.geometry || e.geometry.length < 2 || seen.has(e.id)) continue; const tg = e.tags || {};
    const cl = BCLS.find(([, re, key]) => re.test(tg[key] || '')); if (!cl) continue; seen.add(e.id);
    const p = simplify(e.geometry.flatMap(g => [Math.round(g.lat * 1e5), Math.round(g.lon * 1e5)]), 4, c);
    let a = 1e9, b = 1e9, A = -1e9, B = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); A = Math.max(A, p[i]); b = Math.min(b, p[i + 1]); B = Math.max(B, p[i + 1]); }
    out[cl[0]].push({id: e.id, bb: [a, b, A, B], p});
  }
  return out;
}
// Altlık hücrelerle indirilir: 0,04° (~4 km) kareler. Koştuğun her rotanın ~1 km çevresindeki hücreler; yeni bir yerde
// (ör. Çiftlikköy) koşunca o hücreler bir sonraki açılışta eklenir. İl geneli ana yollar ve kıyı ilk seferde bir kez gelir.
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
const CELL = 0.04, cellOf = (la, lo) => Math.floor(la / CELL) + ',' + Math.floor(lo / CELL);
function runCells() {
  const set = new Set();
  for (const id in PS.p) { const q = decoded(id); if (q) for (let i = 0; i < q.length; i += 4) for (const dl of [-0.01, 0, 0.01]) for (const dn of [-0.013, 0, 0.013]) set.add(cellOf(q[i][0] + dl, q[i][1] + dn)); }
  return [...set];
}
function mapMsg(t) { BASE.msg = t; const e = $('mapState'); if (e) e.textContent = 'Harita: ' + t; }
async function overpass(q) {
  let err = '';
  for (const u of OVERPASS) {
    try { const r = await fetch(u + '?data=' + encodeURIComponent(q)); /* GET: yerel HTTP köprüsü POST form gövdesini bozabiliyor */ if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }
    catch (e) { err += new URL(u).host + ': ' + (e.message || e) + '; '; }
  }
  throw new Error(err);
}
async function ensureBase() {
  if (BASE.busy || !NATIVE || !window.indexedDB) return; BASE.busy = true;
  const save = () => { BASE.d.at = Date.now(); return idb('readwrite', s => s.put(BASE.d, 'yalova2')); };
  try {
    if (!BASE.d) BASE.d = await idb('readonly', s => s.get('yalova2')) || null;
    if (!BASE.d) {
      mapMsg('Bölgenin ana yolları ve kıyısı indiriliyor…');
      const d = baseFromOverpass(await overpass('[out:json][timeout:90];(way["highway"~"^(motorway|trunk|primary|secondary|tertiary)(_link)?$"](40.45,28.75,40.80,29.60);way["natural"="coastline"](40.40,28.70,40.85,29.70););out geom qt;'));
      if (!d.major.length) throw new Error('boş yanıt');
      BASE.d = d; BASE.d.cells = []; await save();
    }
    if (!BASE.d.cells) { // eski sürümün tek parça indirmesi: ara sokakların kapladığı hücreler hazır sayılır
      const m = BASE.d.minor || [], bb = m.reduce((b, w) => [Math.min(b[0], w.bb[0]), Math.min(b[1], w.bb[1]), Math.max(b[2], w.bb[2]), Math.max(b[3], w.bb[3])], [1e9, 1e9, -1e9, -1e9]).map(x => x / 1e5);
      BASE.d.cells = runCells().filter(k => { const [a, b] = k.split(',').map(Number); return a * CELL >= bb[0] && (a + 1) * CELL <= bb[2] && b * CELL >= bb[1] && (b + 1) * CELL <= bb[3]; });
    }
    const need = runCells().filter(k => !BASE.d.cells.includes(k));
    for (let i = 0; i < need.length; i += 4) {
      const part = need.slice(i, i + 4); mapMsg('Rotalarının çevresi indiriliyor (' + (i + part.length) + '/' + need.length + ' bölge)…');
      const bbs = part.map(k => { const [a, b] = k.split(',').map(Number); return '(' + [a * CELL, b * CELL, (a + 1) * CELL, (b + 1) * CELL].map(x => x.toFixed(3)).join(',') + ')'; });
      const q = '[out:json][timeout:90];(' + bbs.map(bb => 'way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|pedestrian|footway|path|cycleway|track|steps)(_link)?$"]' + bb + ';way["natural"~"^(water|coastline)$"]' + bb + ';way["waterway"~"^(river|stream|canal)$"]' + bb + ';way["leisure"~"^(park|pitch|track|stadium|garden)$"]' + bb + ';').join('') + ');out geom qt;';
      baseFromOverpass(await overpass(q), BASE.d); BASE.d.cells.push(...part); await save();
    }
    mapMsg('altlık hazır (' + BASE.d.cells.length + ' parça, ' + new Date(BASE.d.at).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'}) + ')');
    if (!$('ruzgar').hidden) renderRoute(); if (RD && !$('runDet').hidden) drawRun();
  } catch (e) { mapMsg((BASE.d ? 'bir kısmı indirilemedi' : 'indirilemedi') + ' (' + (e.message || e) + '). Yenile düğmesi tekrar dener.'); console.warn('taban haritası', e); } finally { BASE.busy = false; }
}
function baseLayer(f) {
  if (!BASE.d) return '';
  const la0 = f.latAt(f.H * 2 + 20) * 1e5, la1 = f.latAt(-f.H - 20) * 1e5, lo0 = f.lonAt(-f.W - 20) * 1e5, lo1 = f.lonAt(f.W * 2 + 20) * 1e5, mpp = 111320 / f.k;
  const path = k => { let d = ''; for (const w of BASE.d[k] || []) { const b = w.bb; if (b[2] < la0 || b[0] > la1 || b[3] < lo0 || b[1] > lo1) continue; const p = w.p;
    d += 'M'; for (let i = 0; i < p.length; i += 2) d += (i ? 'L' : '') + f.X([p[i] / 1e5, p[i + 1] / 1e5]).toFixed(1) + ' ' + f.Y([p[i] / 1e5, p[i + 1] / 1e5]).toFixed(1); } return d; };
  // uzaklaştıkça ayrıntı azalır: patikalar ~12 m/px, ara sokaklar ~30 m/px üstünde çizilmez
  return '<g class="base" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="' + path('park') + '" fill="var(--park)"/><path d="' + path('water') + '" fill="var(--water)"/>' +
    '<path d="' + path('coast') + '" stroke="var(--water)" stroke-width="12"/><path d="' + path('coast') + '" stroke="var(--mute)" stroke-width="1.2"/>' +
    '<path d="' + path('river') + '" stroke="var(--water)" stroke-width="2"/>' +
    (mpp < 12 ? '<path d="' + path('path') + '" stroke="var(--roadC)" stroke-width="1" stroke-dasharray="3 2"/>' : '') +
    (mpp < 30 ? '<path d="' + path('minor') + '" stroke="var(--roadC)" stroke-width="' + (mpp < 4 ? 2.2 : 1.2) + '"/>' : '') +
    '<path d="' + path('major') + '" stroke="var(--road)" stroke-width="' + (mpp < 4 ? 3.5 : 2) + '"/></g>';
}
function mapBase(f) {
  // kişisel yol ağı: koştuğun her yol, harita sokağı gibi kenar çizgisi + dolgu ile
  const w = Math.min(2.2, Math.sqrt(f.z));
  let d = '';
  for (const id in PS.p) {
    const p = decoded(id); if (!p || p.length < 2) continue;
    if (!p.some(q => { const x = f.X(q), y = f.Y(q); return x > -f.W - 50 && x < f.W * 2 + 50 && y > -f.H - 50 && y < f.H * 2 + 50; })) continue;
    d += 'M' + p.map(q => f.X(q).toFixed(1) + ' ' + f.Y(q).toFixed(1)).join('L');
  }
  // taban haritası varsa koştuğun yollar yalnız ince bir iz; yoksa sokak gibi açık renk dolgu + ince kenar (göz yormaz)
  return '<rect x="-2000" y="-2000" width="' + (f.W + 4000) + '" height="' + (f.H + 4000) + '" fill="var(--map)"/>' + baseLayer(f) + (BASE.d ? '<path d="' + d + '" fill="none" stroke="var(--roadC)" stroke-opacity=".45" stroke-width="' + (1.4 * w).toFixed(1) + '" stroke-linecap="round" stroke-linejoin="round"/>' : '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '" stroke="var(--line)" stroke-width="' + (4.5 * w).toFixed(1) + '"/><path d="' + d + '" stroke="var(--roadF)" stroke-width="' + (2.5 * w).toFixed(1) + '"/></g>');
}
// Pusula, ölçek, rüzgâr rozeti ayrı ve sabit bir katmanda: harita sürüklenirken kıpırdamaz
function overlay(svg, html) { let o = svg.nextElementSibling; if (!o || !o.classList.contains('mover')) { svg.insertAdjacentHTML('afterend', '<svg class="mover" aria-hidden="true"></svg>'); o = svg.nextElementSibling; } o.innerHTML = html; }
function mapOver(f) {
  const mpp = 111320 / f.k, nice = [20, 50, 100, 200, 250, 500, 1000, 2000, 5000].find(m => m / mpp >= 60) || 5000, L = nice / mpp;
  return '<g transform="translate(14,' + (f.H - 16) + ')"><path d="M0,-5V0H' + L + 'V-5" fill="none" stroke="var(--ink)" stroke-width="1.5"/><text x="' + (L + 6) + '" y="0" style="fill:var(--ink)">' + (nice >= 1000 ? nice / 1000 + ' km' : nice + ' m') + '</text></g>' +
    '<g transform="translate(30,34)"><rect class="kut" x="-18" y="-22" width="36" height="44" rx="12"/><path d="M0,-14 L5,2 L0,-1 L-5,2Z" fill="var(--ink)"/><text y="15" text-anchor="middle" style="fill:var(--ink);font-weight:560">K</text></g>' +
    (NATIVE ? '<text x="' + (f.W - 12) + '" y="' + (f.H - 12) + '" text-anchor="end" opacity=".8">' + esc(BASE.d ? '© OpenStreetMap' : BASE.busy ? 'harita indiriliyor…' : '') + '</text>' : '') + (f.moved ? '<g class="mreset" transform="translate(' + (f.W - 14) + ',' + (f.H - 36) + ')"><rect class="kut" x="-72" y="-26" width="72" height="34" rx="12"/><text x="-32" y="-4" text-anchor="middle" style="fill:var(--ink);font-weight:600">Sığdır</text></g>' : '');
}
// Yatay sürükle (dikey hareket sayfayı kaydırır), iki parmakla / tekerle yakınlaştır. Hareket sırasında bütün <svg> kendi katmanında CSS ile kayar
// (iç <g>'ye dönüşüm vermek her karede karoları ve yolları yeniden boyatıyordu), bırakınca yeniden çizilir (keskin).
function attachZoom(svg, redraw) {
  if (svg._zoomOn) return; svg._zoomOn = true; svg._z = svg._z || {z: 1, dx: 0, dy: 0};
  const P = new Map(); let st0 = null, live = null;
  const box = svg.parentNode, pt = e => { const b = box.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const mid = () => { const v = [...P.values()]; return v.length > 1 ? [(v[0][0] + v[1][0]) / 2, (v[0][1] + v[1][1]) / 2, Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1])] : [v[0][0], v[0][1], 0]; };
  const commit = (s, cx, cy, tx, ty) => { const Z = svg._z, W = box.clientWidth, H = box.clientHeight, z1 = Math.max(BASE.d ? 0.08 : 1, Math.min(12, Z.z * s)), r = z1 / Z.z; Z.dx = cx + tx - W / 2 - (cx - W / 2 - Z.dx) * r; Z.dy = cy + ty - H / 2 - (cy - H / 2 - Z.dy) * r; Z.z = z1; redraw(); }; // kaydırılan yerde kalır; geri dönmek için Sığdır
  box.addEventListener('pointerdown', e => { if (e.target.closest('.mreset')) { svg._z = {z: 1, dx: 0, dy: 0}; redraw(); } });
  svg.addEventListener('pointerdown', e => { svg.setPointerCapture(e.pointerId); P.set(e.pointerId, pt(e)); st0 = mid(); live = {s: 1, tx: 0, ty: 0}; });
  svg.addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, pt(e)); const m = mid(); live = {s: st0[2] && m[2] ? m[2] / st0[2] : 1, tx: m[0] - st0[0], ty: m[1] - st0[1]}; svg.style.transformOrigin = box.clientWidth + 'px ' + box.clientHeight + 'px'; svg.style.willChange = 'transform'; svg.style.transform = 'translate(' + live.tx + 'px,' + live.ty + 'px) translate(' + st0[0] + 'px,' + st0[1] + 'px) scale(' + live.s + ') translate(' + -st0[0] + 'px,' + -st0[1] + 'px)'; });
  const up = e => { if (!P.has(e.pointerId)) return; P.delete(e.pointerId); if (live && (Math.abs(live.tx) > 2 || Math.abs(live.ty) > 2 || Math.abs(live.s - 1) > 0.01)) commit(live.s, st0[0], st0[1], live.tx, live.ty); svg.style.transform = svg.style.willChange = ''; live = null; if (P.size) { st0 = mid(); live = {s: 1, tx: 0, ty: 0}; } };
  svg.addEventListener('pointerup', up);
  // dikey kaydırmayı tarayıcı sayfaya verir (touch-action: pan-y) ve pointercancel gönderir: harita yerinde kalır
  svg.addEventListener('pointercancel', e => { P.delete(e.pointerId); svg.style.transform = svg.style.willChange = ''; live = null; if (P.size) { st0 = mid(); live = {s: 1, tx: 0, ty: 0}; } });
  let wt = 0; svg.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = pt(e); clearTimeout(wt); const s = Math.exp(-e.deltaY / 400); wt = setTimeout(() => commit(s, x, y, 0, 0), 0); }, {passive: false});
  svg.addEventListener('dblclick', e => { const [x, y] = pt(e); commit(2, x, y, 0, 0); });
}

// Rota çizimi: altındaki yolları söndüren koyu zemin, üstünde aynı renkteki ardışık parçalar tek bir ışık izi olarak (benekli/kesik görünmez)
function routeInk(f, segs, w) {
  const P = p => f.X(p).toFixed(1) + ',' + f.Y(p).toFixed(1); let all = '', d = '', c = null, g = '', last = null;
  const flush = () => { if (d) g += '<path d="' + d + '" stroke="' + c + '"/>'; };
  for (const s of segs) { const a = P(s.a), b = P(s.b); all += (a === last ? '' : 'M' + a) + 'L' + b; if (s.c !== c || a !== last) { flush(); c = s.c; d = 'M' + a; } d += 'L' + b; last = b; }
  flush();
  return '<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="' + all + '" stroke="var(--map)" stroke-opacity=".8" stroke-width="' + ((isDark() ? 13 : 8) * w).toFixed(1) + '"/>' + (isDark() ? [[12, .16], [7, .3], [3, 1]] : [[4, 1]]).map(([k, o]) => '<g opacity="' + o + '" stroke-width="' + (k * w).toFixed(1) + '">' + g + '</g>').join('') + '</g>'; // hâle geniş saydam çizgi: harita kaydırılırken bulanıklık süzgeci telefonu yorar
}
function kmMarks(f, pts) {
  let g = '', acc = 0, nxt = 1000;
  for (const s of RM.segments(pts)) { acc += s.len; if (acc >= nxt) { const x = f.X(s.b), y = f.Y(s.b); g += '<circle cx="' + x + '" cy="' + y + '" r="8.5" fill="var(--map)" stroke="var(--ink)" stroke-opacity=".45" stroke-width="1"/><text x="' + x + '" y="' + (y + 3.5) + '" text-anchor="middle" style="font-size:10px;fill:var(--ink);font-weight:600">' + nxt / 1000 + '</text>'; nxt += 1000; } }
  return g;
}
const startMark = (f, p) => '<circle cx="' + f.X(p) + '" cy="' + f.Y(p) + '" r="6" fill="var(--map)" stroke="var(--ink)" stroke-width="2.2"/>';
const endMark = (f, p) => '<circle cx="' + f.X(p) + '" cy="' + f.Y(p) + '" r="24" fill="url(#nur)"/><circle cx="' + f.X(p) + '" cy="' + f.Y(p) + '" r="6.5" fill="var(--brand)" stroke="var(--map)" stroke-width="2"/>';

/* ---------- RÜZGÂR (otomatik) ---------- */
// Rotalar: aynı başlangıç ve benzer mesafedeki koşular tek rota sayılır
let ROUTES = [], RW = null, rtUser = LS.get('kl.route', null), wType = null, wDir = null;
const pathIndex=new Map(),routeKey=r=>pathIndex.get(r.id)||null;
function buildRoutes() {
  const g = new Map();
  pathIndex.clear(); const buckets=new Map();
  for (const r of st.runs) {
    if(r.sport==='VirtualRun')continue; const p = decoded(r.id); if (!p || p.length < 3) continue;
    const samples=RM.pathSamples(p), bucket=Math.round(r.dist/400);
    if(!samples.length)continue;
    const near=[bucket-1,bucket,bucket+1].flatMap(b=>buckets.get(b)||[]).find(x=>Math.abs(x.dist-r.dist)<400&&RM.samePath(x.samples,samples));
    const key=near?.key||'rota-'+r.id;
    if(!near){const q=buckets.get(bucket)||[];q.push({key,samples,dist:r.dist});buckets.set(bucket,q)}
    pathIndex.set(r.id,key);
    const e = g.get(key); if (e) { e.n++; if (r.t > e.t) Object.assign(e, { t: r.t, id: r.id }); } else g.set(key, { key, n: 1, t: r.t, id: r.id, dist: r.dist, loc: r.loc });
  }
  ROUTES = [...g.values()].sort((a, b) => b.n - a.n || b.t - a.t).slice(0, 20);
  const sel = $('rRoute');
  sel.innerHTML = ROUTES.map(a => '<option value="' + esc(a.key) + '">' + esc(num(a.dist / 1000, 1) + ' km, ' + a.n + ' kez, en son ' + new Date(a.t).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'})) + '</option>').join('') || '<option value="">Rota bekleniyor…</option>';
  sel.value = pickRoute() || '';
}
function pickRoute() {
  if (rtUser && ROUTES.some(r => r.key === rtUser)) return rtUser;
  if (!ROUTES.length) return null;
  if (wType === 'long') { const L = ROUTES.filter(r => r.dist >= 9500).sort((a, b) => b.n - a.n)[0]; if (L) return L.key; }
  return ROUTES[0].key;
}
$('rRoute').addEventListener('change', () => { rtUser = $('rRoute').value; LS.set('kl.route', rtUser); wDir = null; renderRoute(); });
// Tempo antrenman türünden gelir: kişisel modelin kolay nabız hızı, eşik için MLSS
const W_TYPES = [['easy', 'Kolay'], ['long', 'Uzun'], ['thr', 'Eşik']];
function typePace(k) {
  if (!A) return 360;
  // kolay: Z2 ortası, uzun: Z2 alt sınırı (COACH.easyZone: antrenör ve haftalık planla aynı tempo)
  const EZ = COACH.easyZone(A), vE = EZ ? EZ.v : 2.7, vL = EZ ? EZ.vLo : vE * 0.97;
  return k === 'thr' && A.mlss ? 1000 / A.mlss : k === 'long' ? 1000 / vL : 1000 / vE;
}
// typePace'in dayanağı, kullanıcıya açık metin
function paceBasis(k) {
  if (!A) return '';
  const EZ = COACH.easyZone(A), m = EZ && EZ.src === 'model', mt = m ? 'bu nabzın kişisel nabız–hız modelindeki karşılığı (son ' + A.poolWin + ' günün ' + (A.pool ? A.pool.length : 0) + ' nabızlı koşusu, hata ±' + num(A.regMAE, 1) + ' atım' + (A.regT && A.Tref != null ? ', ' + A.Tref + ' °C' : '') + ')' : 'nabız verisi az olduğundan Daniels VDOT değerinden (' + num(A.V.v, 1) + ')';
  if (!EZ) return '';
  if (k === 'thr' && A.mlss) return 'Eşik temposu: laktat eşiği hızı (kritik hızın %95\'i), son ' + A.effWin + ' günün 2–30 dk\'lık en iyi eforlarından.';
  return (k === 'long' ? 'Uzun koşuda hedef nabız ' + EZ.lo + ' (kolay aralığın alt ucu, eşik nabzının %85\'i)' : 'Kolay koşuda hedef nabız ' + Math.round(EZ.mid) + ' (kolay aralık ' + EZ.lo + '–' + EZ.hi + ' nabzın ortası)') + '; tempo ' + mt + '.';
}
$('wType').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; wType = b.dataset.k; if (!rtUser) $('rRoute').value = pickRoute() || ''; WX.sel = null; wDir = null; renderRoute(); });
$('wDir').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; wDir = b.dataset.k; renderRoute(); });

// AccuWeather
async function loadWx(query) {
  if (!src) return; const msg = $('fMsg');
  try {
    if (query || !WX.key) {
      const rl = ROUTES[0] && ROUTES[0].loc ? ROUTES[0].loc.split(/[\s,]/)[0] : null;
      const q = query || rl || (st.profile && st.profile.location && st.profile.location.city) || 'Yalova';
      msg.textContent = 'Konum aranıyor…';
      const f = (await src.wxSearch(q))[0]; if (!f) { msg.textContent = '"' + q + '" bulunamadı.'; return; }
      Object.assign(WX, {key: f.key, place: f.name, q}); LS.set('kl.lockey', f.key); LS.set('kl.locname', f.name); LS.set('kl.locq', q);
    }
    msg.textContent = 'Tahmin alınıyor…';
    WX.slots = await src.wxForecast(WX.key); WX.sel = null; WX.at = Date.now(); ensureWxHist(); sahne();
    msg.textContent = '';
    $('locName').textContent = WX.place; $('fLoc').value = WX.q;
    if (!$('ruzgar').hidden) renderRoute(); if (!$('antrenor').hidden) renderAntrenor();
  } catch (e) {
    const c = DATA.errCode(e);
    msg.textContent = !NATIVE && (c === 'server_not_connected' || c === 'not_in_manifest') ? 'AccuWeather bağlı değil ya da izin verilmedi (claude.ai → Ayarlar → Bağlayıcılar).' : 'Hava tahmini alınamadı. Yenile\'ye basınca tekrar denenir.';
  }
}
// tahmin 30 dakikadan eskiyse yenile (uygulama arka planda saatlerce açık kalabiliyor)
// Strava REST koşularında hava kaydı yok → rüzgâr modelinin sınaması, sıcaklık düzeltmesi ve olay sebepleri için koşunun orta
// saatindeki rüzgâr/sıcaklık ile koşu boyunca ve önceki 12 saatteki yağış Open-Meteo'dan: son 88 gün tahmin servisinin geçmiş
// günlerinden (arşiv ~5 gün geriden gelir), daha eskisi arşivden (son 365 gün). Saatler GMT. Günde en çok birkaç kez sorar.
// shortcut: tüm koşular tahmin konumunun havasıyla eşlenir; başka şehirdeki koşular için koşu başlangıç noktası kullanılmalı.
function kNearWeather(r,key) {
  if (!key || r.sport==='VirtualRun' || r.timeUncertain) return false;
  const [lat,lon]=String(key).split(',').map(Number), pt=decoded(r.id)?.[0];
  if (!pt || !Number.isFinite(lat) || !Number.isFinite(lon)) return false;
  const km=Math.hypot((lat-pt[0])*111,(lon-pt[1])*111*Math.cos(lat*Math.PI/180));
  return km <= 20;
}
async function ensureWxHist() {
  if (!src || !src.wxHistory || !WX.key) return;
  const key = WX.key; // Çağrı sırasında seçilen şehir değişse bile tek konum kullan.
  // Mevcut arşiv kaydı ancak kaynak konumu biliniyorsa eşleştirilir.
  const h = st.wxh || (st.wxh = {}), now = Date.now(), miss = st.runs.filter(r => !(r.wx && !r.wx.src) && (!h[r.id] || h[r.id].length < 6 || !kNearWeather(r,h[r.id][5])) && kNearWeather(r,key) && r.t > now - 365 * DAY && r.t + r.time * 1000 < now - 36e5);
  if (!miss.length || now - (st.wxhAt || 0) < 6 * 36e5) return; st.wxhAt = now;
  const iso = t => new Date(t).toISOString().slice(0, 10), sum = (P, i0, i1) => { if (i0 < 0 || i1>P.length || P.slice(i0,i1).some(v=>!Number.isFinite(v))) return null; let x = 0; for (let i = Math.max(0, i0); i < i1; i++) x += P[i] || 0; return Math.round(x * 10) / 10; };
  try {
    for (const grp of [miss.filter(r => r.t > now - 88 * DAY), miss.filter(r => r.t <= now - 88 * DAY)]) {
      if (!grp.length) continue;
      const H = await src.wxHistory(key, iso(Math.min(...grp.map(r => r.t)) - DAY), iso(Math.max(...grp.map(r => r.t)) + DAY), grp[0].t > now - 88 * DAY), idx = new Map(H.time.map((s, i) => [Date.parse(s + ':00Z'), i])), P = H.precipitation || [];
      for (const r of grp) { const i = idx.get(Math.round((r.t + r.time * 500) / 36e5) * 36e5), i0 = idx.get(Math.floor(r.t / 36e5) * 36e5);
        if (i != null && H.wind_speed_10m[i] != null && H.wind_direction_10m[i] != null) h[r.id] = [H.wind_speed_10m[i], H.wind_direction_10m[i], H.temperature_2m[i], i0 != null ? sum(P, i0 + 1, i0 + 1 + Math.max(1, Math.ceil((r.t % 36e5)/36e5+r.time/3600))) : null, i0 != null ? sum(P, i0 - 11, i0 + 1) : null, key]; } // yağış değeri önceki saatin toplamı
    }
    DATA.save(st); recompute();
  } catch (e) { st.wxhAt = now - 5 * 36e5; console.warn('hava arşivi', e); } // hata: ~1 saat sonra yeniden dene
}
const wxFresh = () => { if (!WX.slots.length || Date.now() - (WX.at || 0) > 30 * 60e3) loadWx(); };
$('fForm').addEventListener('submit', e => { e.preventDefault(); loadWx($('fLoc').value.trim() || null); });

// Alışık olduğun saatler: son 90 günde koşuların ≥ %8'inin başladığı saatler (±1)
function habitHours() {
  const r = st.runs.filter(x => x.t > Date.now() - 90 * DAY), h = Array(24).fill(0); r.forEach(x => h[new Date(x.t).getHours()]++);
  const core = h.map((n, i) => r.length && n / r.length >= 0.08 ? i : -1).filter(i => i >= 0), set = new Set();
  core.forEach(i => { for (const d of [-1, 0, 1]) set.add((i + d + 24) % 24); });
  // metin: ardışık saatler aralık olarak (23 ve 0 komşu)
  const rs = []; for (const i of core) { const l = rs[rs.length - 1]; if (l && l[1] === i - 1) l[1] = i; else rs.push([i, i]); }
  if (rs.length > 1 && rs[0][0] === 0 && rs[rs.length - 1][1] === 23) { rs[rs.length - 1][1] = 24 + rs[0][1]; rs.shift(); }
  set.txt = rs.map(([a, b]) => String(a).padStart(2, '0') + ':00–' + String((b + 1) % 24).padStart(2, '0') + ':00').join(' ve ');
  return set;
}
// Her dilim için iki yön de hesaplanır, iyisi seçilir
// dist: koşunun kayıtlı mesafesi. Sadeleştirilmiş GPS çizgisi gerçek yoldan kısa (köşeler kesilir); parçalar bu mesafeye ölçeklenir ki
// tahmini süre, rota seçicideki ve koşu kaydındaki km ile aynı mesafeden hesaplansın.
function slotEval(pts, base, dist) {
  const fit = sg => { const L = sg.reduce((a, x) => a + x.len, 0), k = dist > 0 && L > 0 ? dist / L : 1; return sg.map(x => ({...x, len: x.len * k})); };
  const fw = fit(RM.segments(pts)), bw = fit(RM.segments(pts.slice().reverse()));
  return WX.slots.map(s => { const p = {...base, windFrom: s.dir, u10: s.kmh / 3.6, T: s.temp}, a = RM.windRoute(fw, p), b = RM.windRoute(bw, p); return {a, b, best: b.delta <= a.delta - 5 ? 'rev' : 'fwd', d: b.delta<=a.delta-5?b.delta:a.delta}; });
}
function chooseSlot(ev) {
  const now = Date.now(), live = WX.slots.map((_, i) => i).filter(i => WX.slots[i].t >= now - 10 * 60e3); // başlamış saat önerilmez (tahmin 30 dk'da bir yenilenir)
  const hh = habitHours(), ok = i => Number.isFinite(WX.slots[i].rain) && WX.slots[i].rain < 40 && Date.now()-WX.at<=3600000, idx = live.filter(ok);
  const hab = idx.filter(i => !WX.slots[i].coarse && hh.has(new Date(WX.slots[i].t).getHours()));
  const by = arr => arr.reduce((b, i) => b < 0 || ev[i].d < ev[b].d ? i : b, -1);
  return {pick: hab.length ? by(hab) : by(idx), best: by(idx), hab: hab.length > 0, hh};
}
function bestSlot() {
  // antrenör kartı için: varsayılan rotada en uygun dilim
  if (!A || !WX.slots.length) return null; setType();
  const rt = ROUTES.find(r => r.key === pickRoute()); if (!rt) return null;
  const pts = decoded(rt.id), ev = slotEval(pts, {pace: typePace(wType), mass: kgOf(), z0: 0.1}, rt.dist), c = chooseSlot(ev);
  return c.pick < 0 || !c.hab ? null : {s: WX.slots[c.pick], d: ev[c.pick].d, rev: ev[c.pick].best === 'rev'}; // alışık saatlerinde uygun dilim yoksa öneri yok
}
// kilo: elle girilen, yoksa tartının (Huawei → Intervals.icu) son ölçümü, yoksa Strava profili
const icuKg = () => { const d = HC.d && HC.d.days; if (d) for (let i = d.length - 1; i >= 0; i--) if (d[i].kg > 30 && d[i].kg < 200) return d[i].kg; return null; };
const kgOf = () => +S.kg || icuKg() || (st.profile && st.profile.weight) || 70;
const sgn = x => { const q = Math.round(x); return (q > 0 ? '+' : q < 0 ? '−' : '') + fmtT(Math.abs(q)); };
const geceYarisi = t => t - COACH.dayStart(t) >= DAY; // takvim değişti, antrenman günü sürüyor
// Gece yarısından sonraki dilim önceki günün gecesidir (antrenman günü 04:00'te ya da uyuyunca değişir): "Per 00:00" yerine "Çar gece 00:00"
const slotDay = s => { const d = COACH.lday(s.t) - COACH.lday(Date.now()), gece = geceYarisi(s.t); return d === 0 ? (gece ? 'Bu gece' : 'Bugün') : (d === 1 ? 'Yarın' : new Date(s.t - 4 * 36e5).toLocaleDateString('tr-TR', {weekday: 'short'})) + (gece ? ' gece' : ''); };
const hourLab = s => slotDay(s) + ' ' + s.lab;

// varsayılan antrenman türü bugünün önerisinden
function setType() { if (wType || !A) return; const w = COACH.coach(A), k = w.kind === 'done' ? w.tomorrow.kind : w.kind; wType = k === 'long' ? 'long' : ['thr', 'int', 'spd'].includes(k) ? 'thr' : 'easy'; if (!rtUser && ROUTES.length) $('rRoute').value = pickRoute(); }
function renderRoute() {
  setType();
  for (const b of $('wType').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.k === wType);
  const rt = ROUTES.find(r => r.key === $('rRoute').value) || ROUTES[0];
  if (!rt) { $('wBest').innerHTML = polyDone ? empty('GPS kayıtlı koşu bulunamadı; rüzgâr hesabı için rota gerekiyor.') : '<p class="mute">Rotaların Strava\'dan yükleniyor…</p>'; return; }
  const pace = typePace(wType), base = {pace, mass: kgOf(), z0: 0.1}, pts0 = decoded(rt.id);
  $('wPace').textContent = (W_TYPES.find(t => t[0] === wType) || [, ''])[1] + ' koşu temposu ' + F(pace) + '/km' + (!A || !(wType === 'thr' && A.mlss) && !COACH.easyZone(A) ? ' (varsayılan)' : wType === 'thr' && A.mlss ? ' (kritik hızdan)' : COACH.easyZone(A).src==='model' ? ' (kişisel modelinden)' : ' (VDOT tahmininden)');
  if (!WX.slots.length) { $('wBest').innerHTML = '<div class="k">En iyi zaman</div><p>' + esc($('fMsg').textContent || 'Hava tahmini bekleniyor…') + '</p>'; RW = {pts: pts0, res: null}; renderMap(); $('rOut').innerHTML = ''; $('rKm').innerHTML = ''; $('fSlots').innerHTML = ''; return; }
  const ev = slotEval(pts0, base, rt.dist), ch = chooseSlot(ev), i = WX.slots[WX.sel] ? WX.sel : Math.max(0,ch.pick), s = WX.slots[i], e = ev[i];
  const dir = wDir || e.best, res = dir === 'rev' ? e.b : e.a, pts = dir === 'rev' ? pts0.slice().reverse() : pts0;
  for (const b of $('wDir').querySelectorAll('button')) { b.setAttribute('aria-pressed', b.dataset.k === dir); b.querySelector('small').textContent = sgn((b.dataset.k === 'rev' ? e.b : e.a).delta); }
  RW = {pts, res, par: {...base, windFrom: s.dir, u10: s.kmh / 3.6, T: s.temp}};
  // üst kart: karar
  const habTxt = ch.hh.txt ? 'Genelde ' + ch.hh.txt + ' arası koşuyorsun' : '';
  const other = e.best === 'rev' ? e.a : e.b, gain = other.delta - Math.min(e.a.delta, e.b.delta);
  $('wBest').innerHTML = '<div class="k">' + (WX.sel == null ? (ch.pick<0 ? 'Öneri yok · örnek saat' : 'Rüzgâra göre önerilen saat') : 'Seçtiğin saat') + ', ' + esc(WX.place || '') + '</div><div class="n">' + esc(hourLab(s)) + '</div>' +
    (ch.pick<0 && WX.sel==null ? '<p>Güncel tahmin ve yağış olasılığı %40 altında olan bir saat bulunamadı. Aşağıdaki değerler yalnızca karşılaştırma içindir.</p>' : '<p>'+(gain>=5?(e.best==='rev'?'Ters yön':'Normal yön')+' modelde yaklaşık '+Math.round(gain)+' saniye avantajlı.':'İki yön arasında anlamlı bir süre farkı yok.')+'</p>')+
    '<div class="chips"><span>Rüzgâr ' + esc(COMPASS[Math.round(s.dir / 22.5) % 16]) + ' ' + Math.round(s.kmh) + ' km/sa</span><span>' + Math.round(s.temp) + '° (hissedilen ' + Math.round(s.feel) + '°)</span><span>Yağış %' + (Number.isFinite(s.rain)?Math.round(s.rain):'–') + '</span><span>Rüzgâr etkisi ' + sgn(e.d) + '</span></div>' +
    (ch.pick>=0 && WX.sel == null && habTxt ? '<p class="why">' + habTxt + (ch.hab ? '; bu saatler içindeki rüzgâr maliyeti düşük dilim seçildi.' : '; o saatler tahmin aralığında değil, tüm dilimlerin en iyisi seçildi.') + '</p>' : '');
  // saat dilimleri
  $('fSlots').innerHTML = WX.slots.map((x, k) => '<button type="button" class="slot" data-i="' + k + '" aria-pressed="' + (k === i) + '"><span class="mute">' + esc(slotDay(x)) + '</span><b>' + esc(x.lab) + '</b><svg viewBox="-13 -13 26 26"><g transform="rotate(' + (x.dir + 180) + ')"><path d="M0,9 L0,-8 M-5,-3 L0,-9 L5,-3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></g></svg><span>' + Math.round(x.kmh) + ' km/sa</span><span>' + Math.round(x.temp) + '°</span><span class="ef ' + (ev[k].d > 0 ? 'bad' : 'ok') + '">' + sgn(ev[k].d) + '</span><span class="mute">yağış %' + (Number.isFinite(x.rain)?Math.round(x.rain):'–') + '</span>' + (k === ch.pick ? '<span class="best">Önerilen</span>' : ch.hh.has(new Date(x.t).getHours()) && !x.coarse ? '<span class="mute">alışık saat</span>' : '') + '</button>').join('');
  // sonuç
  let h1 = 0, h2 = 0, acc = 0; for (const g of RM.pieces(res.segs,res.dist/2)) { g.i===0 ? h1 += g.head * g.len : h2 += g.head * g.len; acc += g.len; }
  const v = 1000 / pace, effV = res.segs.reduce((t, g) => t + RM.effortEquivalent(v, g.head, base.mass, s.temp) * g.len, 0) / res.dist;
  const hr = A && A.regT ? A.regT.a + A.regT.b * effV + A.regT.c * s.temp : A && A.reg ? A.reg.a + A.reg.b * effV : null, zone = hr && A ? RM.hrZones(A.lthr).find(z => hr <= z.hi + 0.5) : null;
  const ref = st.runs.find(r => r.id === rt.id), refP = A && A.perf[rt.id], refHr = refP && (refP.hr0 || refP.hr), tn = (W_TYPES.find(t => t[0] === wType) || [, ''])[1];
  const basis = more('Neye göre hesaplandı?', '<dl class="basis">' +
    '<dt>Rota</dt><dd>' + num(rt.dist / 1000, 2) + ' km, ' + rt.n + ' kez koştuğun güzergâh' + (dir === 'rev' ? ' (ters yönde)' : '') + '. Çizgi en son koşundan: ' + esc(new Date(rt.t).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'})) + (ref && ref.name ? ', "' + esc(ref.name) + '"' : '') + '.</dd>' +
    '<dt>Tempo</dt><dd><b>' + F(pace) + '/km</b>. ' + esc(paceBasis(wType)) + ' Koşu türü bugünün antrenör önerisinden gelir; üstteki düğmelerden değiştirebilirsin.</dd>' +
    '<dt>Hava</dt><dd>' + esc(hourLab(s)) + ' tahmini: ' + esc(COMPASS[Math.round(s.dir / 22.5) % 16]) + ' ' + Math.round(s.kmh) + ' km/sa, ' + Math.round(s.temp) + '°. Kilo ' + num(kgOf(), kgOf() % 1 ? 1 : 0) + ' kg.</dd>' +
    (ref ? '<dt>Gerçekte</dt><dd>O koşunun süresi ' + fmtT(ref.time) + ' (' + F(ref.time / ref.dist * 1000) + '/km' + (refHr ? ', nabız ' + Math.round(refHr) : '') + ').</dd>' : '') + '</dl>');
  $('rOut').innerHTML = '<h3 data-ik="saat">Aynı eforla tahmini süre</h3><p class="sub">' + num(res.dist / 1000, 2) + ' km rotan, ' + esc(tn.toLocaleLowerCase('tr')) + ' koşu temposu ' + F(pace) + '/km</p><div class="big">' + fmtT(res.windy) + '</div>' +
    '<div class="chips"><span>Durgun hava ' + fmtT(res.still) + '</span><span style="color:' + (res.delta > 0 ? 'var(--bad)' : 'var(--good)') + '">Rüzgâr ' + sgn(res.delta) + '</span>' + (hr ? '<span>Nabız ~' + Math.round(hr) + '</span>' : '') + '</div>' +
    '<div class="cn">' + cn((Math.abs(h1 - h2) < res.dist * 0.3 ? 'Rüzgâr rotaya dengeli dağılıyor; tempoyu nabza göre ayarla.' : h1 > h2 ? 'Karşı rüzgâr ilk yarıda: taze bacaklarla gir, dönüşte arka rüzgârla hızlan.' : 'Karşı rüzgâr ikinci yarıda: ilk yarıda tempoyu biraz düşük tutup enerji sakla.') + (s.gust > s.kmh * 1.6 && s.gust > 30 ? ' Rüzgâr ani hamlelerde ' + Math.round(s.gust) + ' km/sa\'e çıkabiliyor.' : '')) + '</div>' +
    more('Ayrıntı', '<p>Koşucu boyunda rüzgâr ≈ ' + num(res.w2 * 3.6) + ' km/sa; rotanın %' + Math.round(res.headShare * 100) + '\'' + COACH.sfx(Math.round(res.headShare * 100)) + ' karşı rüzgârlı.</p>' +
    '<p>' + F(pace) + '/km\'yi sabit tutarsan harcadığın efor, rüzgârsız havada <b>' + F(1000 / effV) + '/km</b> koşmakla aynı olur' + (hr ? '; kişisel modelin ortalama nabzını <b>' + Math.round(hr) + '</b>' + (zone ? ' (' + esc(zone.name) + ')' : '') + ' bekliyor.' : '.') + '</p>') + basis;
  const km = []; let d0 = 0;
  for (const g of RM.pieces(res.segs,1000)) { const k = g.i; (km[k] ||= {h: 0, l: 0, dt: 0}); km[k].h += g.head * g.len; km[k].l += g.len; km[k].dt += g.dt; d0 += g.len; }
  $('rKm').innerHTML = '<tr><th>Km</th><th class="r">Karşı</th><th class="r">Etki</th><th class="r">dk/km</th></tr>' + km.map((k, n) => '<tr><td>' + (n + 1) + '</td><td class="r">' + num(k.h / k.l * 3.6, 1) + ' km/sa</td><td class="r" style="color:' + (k.dt > 0 ? 'var(--bad)' : 'var(--good)') + '">' + sgnN(k.dt) + ' sn</td><td class="r">' + F((k.l / v + k.dt) / k.l * 1000) + '</td></tr>').join('');
  renderMap();
}
$('fSlots').addEventListener('click', e => { const b = e.target.closest('.slot'); if (!b) return; WX.sel = +b.dataset.i; wDir = null; renderRoute(); });
function renderMap() {
  const svg = $('map'); if (!RW || !RW.pts || !svg.clientWidth) return;
  attachZoom(svg, renderMap);
  const f = mapFrame(svg, RW.pts), {pts, res, par} = RW;
  let g = '<g class="vp">' + mapBase(f);
  const w = Math.min(2, Math.sqrt(f.z));
  if (res) {
    // karşı / arka rüzgâr: koşucu boyunda ≥ 0,5 m/s bileşen; arası yan rüzgâr
    const col = h => h > 0.5 ? 'var(--bad)' : h < -0.5 ? 'var(--good)' : 'var(--ink-2)';
    g += routeInk(f, res.segs.map(s => ({a: s.a, b: s.b, c: col(s.head)})), w);
    // koşu yönü: her km'nin ortasında küçük ok
    let acc = 0, nxt = 500;
    for (const s of res.segs) { acc += s.len; if (acc >= nxt) { nxt += 1000; g += '<path d="M-4.5,3.5 L0,-5 L4.5,3.5Z" fill="var(--ink)" stroke="var(--map)" stroke-width="2" paint-order="stroke" transform="translate(' + ((f.X(s.a) + f.X(s.b)) / 2).toFixed(1) + ',' + ((f.Y(s.a) + f.Y(s.b)) / 2).toFixed(1) + ') rotate(' + s.brg.toFixed(0) + ')"/>'; } }
  } else g += routeInk(f, RM.segments(pts).map(s => ({a: s.a, b: s.b, c: 'var(--data)'})), w);
  g += startMark(f, pts[0]) + '</g>'; let ov = mapOver(f);
  // rüzgâr rozeti: okun yönü rüzgârın estiği yer
  if (par) ov += '<g transform="translate(' + (f.W - 114) + ',12)"><rect class="kut" width="102" height="46" rx="14"/><g transform="translate(22,23) rotate(' + (par.windFrom + 180) + ')"><path d="M0,10 L0,-9 M-5,-4 L0,-9.5 L5,-4" fill="none" stroke="var(--data)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g><text x="42" y="20" style="fill:var(--ink);font-weight:560;font-size:14px">' + esc(COMPASS[Math.round(par.windFrom / 22.5) % 16]) + '</text><text x="42" y="36">' + Math.round(par.u10 * 3.6) + ' km/sa</text></g>';
  svg.innerHTML = g; overlay(svg, ov);
}

/* ---------- KOŞULAR ---------- */
const KCOL = {rec: ZCOL[0], easy: ZCOL[1], long: ZCOL[1], ltempo: ZCOL[2], tempo: ZCOL[2], thr: ZCOL[3], prog: ZCOL[3], race: ZCOL[4], int: ZCOL[4]}; // renk sözlüğü: koşu türü = yoğunluk, nabız bölgesi tonunda (koyu = sert)
const chip = c => '<span class="kind" style="--k:' + KCOL[c.k] + '">' + esc(c.name) + '</span>';
const hOf = x => { const p = A && A.perf[x.id]; return p && (p.hr0 || p.hr) || null; }; // bant koptuysa düzeltilmiş nabız
const kindOf = r => (A.kc ||= {})[r.id] ??= COACH.classify(r, A);
// rotanın küçük çizimi: listede koşuyu parkurundan tanımak için
function thumb(id) {
  const p = decoded(id); if (!p || p.length < 3) return '<svg viewBox="0 0 24 24" class="chev"><path d="m9 6 6 6-6 6"/></svg>';
  const c = Math.cos(p[0][0] * Math.PI / 180), q = p.filter((_, i) => i % Math.ceil(p.length / 60) === 0 || i === p.length - 1).map(a => [a[1] * c, -a[0]]), xs = q.map(a => a[0]), ys = q.map(a => a[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, k = 38 / (Math.max(w, h) || 1);
  return '<svg viewBox="0 0 44 44" class="rth" aria-hidden="true"><polyline points="' + q.map(a => ((a[0] - x0 - w / 2) * k + 22).toFixed(1) + ',' + ((a[1] - y0 - h / 2) * k + 22).toFixed(1)).join(' ') + '"/></svg>';
}
const LGRP = {easy: ['rec', 'easy'], long: ['long', 'ltempo'], hard: ['tempo', 'thr', 'prog', 'race', 'int']};
let listN = 40, listF = '';
function renderKosular() {
  if (!A) return;
  const all = st.runs.map(r => { const d = new Date(COACH.dayStart(r.t)); return {r, y: d.getFullYear(), m: d.getMonth()}; }).filter(x => !listF || LGRP[listF].includes(kindOf(x.r).k));
  const tot = new Map(); for (const x of all) for (const k of [x.y, x.y + '-' + x.m]) { const t = tot.get(k) || {n: 0, km: 0}; t.n++; t.km += x.r.dist / 1000; tot.set(k, t); }
  const say = k => tot.get(k).n + ' koşu, ' + num(tot.get(k).km) + ' km', ay = m => new Date(2026, m, 15).toLocaleDateString('tr-TR', {month: 'long'});
  let h = '<div class="seg" id="listSeg" role="group" aria-label="Koşu türü">' + [['', 'Hepsi'], ['easy', 'Kolay'], ['long', 'Uzun'], ['hard', 'Sert']].map(([k, t]) => '<button type="button" data-k="' + k + '" aria-pressed="' + (k === listF) + '">' + t + '</button>').join('') + '</div>', y = 0, m = '';
  if (!all.length) h += empty('Bu türde koşun yok.');
  for (const {r, y: ry, m: rm} of all.slice(0, listN)) {
    if (ry !== y) { y = ry; const mx = Math.max(...Array.from({length: 12}, (_, i) => (tot.get(y + '-' + i) || {km: 0}).km));
      h += '<div class="yr"><div class="mhead"><b>' + y + '</b><span>' + say(y) + '</span></div><div class="ybar">' + Array.from({length: 12}, (_, i) => { const t = tot.get(y + '-' + i); return '<button type="button" data-m="' + y + '-' + i + '"' + (t ? '' : ' disabled') + ' aria-label="' + esc(ay(i) + ': ' + (t ? say(y + '-' + i) : 'koşu yok')) + '"><i style="height:' + (t ? Math.max(4, t.km / mx * 100).toFixed(0) : 0) + '%"></i><span>' + ay(i)[0] + '</span></button>'; }).join('') + '</div></div>'; }
    const mk = y + '-' + rm; if (mk !== m) { m = mk; h += '<div class="mhead" id="ay-' + mk + '"><b>' + esc(ay(rm)) + '</b><span>' + say(mk) + '</span></div>'; }
    const c = kindOf(r), hr = hOf(r), d = new Date(r.t);
    h += '<a class="run" style="--k:' + KCOL[c.k] + '" href="#kosu/' + esc(r.id) + '"><div class="dt"><b>' + d.getDate() + '</b><span>' + esc(d.toLocaleDateString('tr-TR', {weekday: 'short'})) + '</span></div><div><div class="rh">' + chip(A.part?.[r.id] ? {k: c.k, name: 'Ek kayıt'} : c) + '<span>' + esc(d.toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})) + '</span></div><div class="rm"><b>' + num(r.dist / 1000, 2) + ' km</b><b>' + F(r.time / r.dist * 1000) + '<small>/km</small></b></div><div class="rs2">' + fmtT(r.time) + (hr ? ' · nabız ' + Math.round(hr) : '') + '</div></div>' + thumb(r.id) + '</a>';
  }
  if (all.length > listN) h += '<button type="button" class="more" id="more">Daha fazla göster (' + (all.length - listN) + ' koşu daha)</button>';
  $('runList').innerHTML = h;
  const mb = $('more'); if (mb) mb.onclick = () => { listN += 60; renderKosular(); };
  $('listSeg').onclick = e => { const b = e.target.closest('button'); if (b) { listF = b.dataset.k; listN = 40; renderKosular(); } };
  // yıl çubuğunda bir aya dokununca o aya iner; ay henüz listede değilse önce liste uzar
  for (const el of document.querySelectorAll('.ybar')) el.onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; const at = all.findLastIndex(x => x.y + '-' + x.m === b.dataset.m) + 1; if (at > listN) { listN = at; renderKosular(); } $('ay-' + b.dataset.m).scrollIntoView({block: 'start', behavior: reduce ? 'auto' : 'smooth'}); };
}
const SCACHE = new Map();
const insRow = (x, i) => '<div class="ins' + (i === 0 ? ' lead' : '') + '"><b>' + esc(x.k) + '</b><p>' + esc(x.t) + '</p></div>';
const runTitle = k => k === 'race' ? 'Yarış eforu' : COACH.KRUN[k];
async function renderRun(id) {
  const r = st.runs.find(x => x.id === id), box = $('runDet');
  if (!r || !A) { box.innerHTML = '<a class="back" href="#kosular">‹ Koşular</a><p class="mute">Koşu bulunamadı.</p>'; return; }
  const d = new Date(r.t), p = st.perf[r.id], c0 = COACH.classify(r, A);
  const at = st.runs.indexOf(r), nav = (x, t, p) => x ? '<a class="icon" href="#kosu/' + esc(x.id) + '" aria-label="' + t + '"><svg viewBox="0 0 24 24"><path d="' + p + '"/></svg></a>' : '<span class="icon off"><svg viewBox="0 0 24 24"><path d="' + p + '"/></svg></span>';
  box.innerHTML = '<div class="rnav"><a class="back" href="#kosular">‹ Koşular</a>' + nav(st.runs[at + 1], 'Önceki koşu', 'm15 5-7 7 7 7') + nav(st.runs[at - 1], 'Sonraki koşu', 'm9 5 7 7-7 7') + '<button type="button" class="icon" id="rdShare" aria-label="Paylaşım kartı"><svg viewBox="0 0 24 24"><path d="M12 15V3M7 8l5-5 5 5M5 13v8h14v-8"/></svg></button></div><div class="fade"><div class="gun">' + esc(d.toLocaleDateString('tr-TR', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}) + ', ' + d.toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})) + '</div><h1 id="rdTitle">' + esc(runTitle(c0.k)) + '</h1>' +
    '<div class="vitals six">' + [[num(r.dist / 1000, 2), 'km'], [fmtT(r.time), 'süre'], [F(r.time / r.dist * 1000), '/km'], [hOf(r) ? Math.round(hOf(r)) : '–', 'ort. nabız'], [r.cad ? Math.round(r.cad) : '–', 'adım/dk'], [r.elev != null ? Math.round(r.elev) + ' m' : '–', 'tırmanış']].map(([v, l]) => '<div><div class="n">' + esc(v) + '</div><span>' + l + '</span></div>').join('') + '</div>' + (x => x ? '<p class="sub">Bu koşu ' + xpSay(x) + '</p>' : '')(LV.rows.find(x => x.r.id === id)) +
    '<div class="card"><h3 data-ik="soz">Antrenör yorumu</h3><div id="rdRep"><p class="mute">Koşunun saniye saniye verisi Strava\'dan alınıyor…</p></div></div>' +
    '<div class="card" id="rdIv" hidden></div>' +
    '<div class="card"><div class="mapbox"><svg class="map" id="rdMap" role="img" aria-label="Nabız bölgesine göre renklendirilmiş rota"></svg></div><div class="legend" id="rdLeg"></div></div>' +
    '<div class="card" id="rdRev" hidden><h3 data-ik="goz">Koşu incelemesi</h3><div id="rdRevB"></div><svg class="ch" id="rdDrift" hidden></svg><div id="rdRevC"></div></div>' +
    '<div class="card"><h3 data-ik="atim">Tempo, nabız ve yükselti</h3><p class="sub">Dokun ya da sürükle: o noktanın değerleri</p><svg class="ch tall" id="rdTrace"></svg></div>' +
    '<div class="card"><h3 data-ik="basamak">Nabız bölgelerinde süre</h3><div class="split" id="rdZbar"></div><div id="rdZ"></div></div>' +
    '<div class="card"><h3 data-ik="yol">Kilometreler</h3><table id="rdKm" class="nums"></table></div>' +
    '<div class="card" id="rdSame" hidden><h3 data-ik="don">Aynı rotada</h3><p class="mute" id="rdSameTxt"></p><svg class="ch" id="rdSameCh"></svg><div class="scroll"><table id="rdSameT"></table></div></div>' +
    (r.wx ? '<p class="mute" style="margin-top:24px">Hava (' + (r.wx.src || 'Strava') + '): ' + esc([r.wx.condition, Number.isFinite(r.wx.temperature) ? Math.round(r.wx.temperature) + ' °C' : null, r.wx.wind_direction && Number.isFinite(r.wx.wind_speed) ? COMPASS[EN.indexOf(r.wx.wind_direction)] + ' ' + Math.round(r.wx.wind_speed * 3.6) + ' km/sa rüzgâr' : null, Number.isFinite(r.wx.humidity) ? 'nem %' + r.wx.humidity : null, r.wx.precip >= 0.1 ? 'koşu sırasında ' + num(r.wx.precip, 1) + ' mm yağış' : r.wx.rain12 >= 0.5 ? 'öncesindeki 12 saatte ' + num(r.wx.rain12, 1) + ' mm yağış' : null].filter(Boolean).join(', ')) + '</p>' : '') + '</div>';
  $('rdShare').onclick = () => runCard(r);
  scrollTo(0, 0);
  let s = SCACHE.get(id);
  if (!s && src) { try { s = await src.streams(id); SCACHE.set(id, s); if(SCACHE.size>6)SCACHE.delete(SCACHE.keys().next().value); } catch (e) { s = null; } }
  if (s && A && st.perf[id] && !(st.dec[id]?.algo >= 6)) { st.dec[id] = DATA.decOf(RM, s, r, A.reg && A.reg.b, RM.hrZones(A.lthr)[1].hi); DATA.save(st); } // olay özeti: bir sonraki hesapta modele girer
  if (location.hash !== '#kosu/' + id) return;
  const pts = s && s.location && s.location.length > 2 ? s.location : decoded(id);
  let wind = null;
  if (r.wx && pts && Number.isFinite(r.wx.wind_speed) && RM.compassDeg(r.wx.wind_direction) != null) {
    const w = RM.windRoute(RM.scaledPath(pts,r.dist), {windFrom: RM.compassDeg(r.wx.wind_direction), u10: r.wx.wind_speed, T: Number.isFinite(r.wx.temperature) ? r.wx.temperature : 15, pace: r.time / r.dist * 1000, mass: kgOf(), z0: 0.1});
    wind = {delta: w.delta, kmh: r.wx.wind_speed * 3.6, dirTr: COMPASS[EN.indexOf(r.wx.wind_direction)]};
  }
  const rep = COACH.runReport(r, s || {}, A, {wind});
  $('rdTitle').textContent = rep.part ? (rep.part.after ? 'Antrenmanın devamı' : 'Antrenmanın ilk kaydı') : runTitle(rep.kind.k);
  $('rdRep').innerHTML = (s ? '' : '<p class="mute">Akış verisi alınamadı; yorum özet veriden.</p>') + '<div class="cn ses">' + (lead => rep.lead.length >= 3 ? '<ul class="lead">' + rep.lead.map(x => '<li>' + esc(x.t) + '</li>').join('') + '</ul>' : '<p class="lead">' + esc(lead) + '</p>')(COACH.runNote(rep, r)) + '</div>' + (rest => rest.length ? more('Diğer bulgular (' + rest.length + ')', rest.map(insRow).join('')) : '')(rep.items.filter(i => !rep.lead.includes(i)).slice(0, 8));
  $('rdRep').insertAdjacentHTML('beforeend',kJournal(r)+(!s&&src?'<button type="button" id="retryStream">Akışı yeniden dene</button>':''));
  if($('retryStream'))$('retryStream').onclick=()=>{SCACHE.delete(id);renderRun(id)};
  RD = {s, pts, rep, r}; drawRun(); sameRoute(r); runReview(r, s, rep);
}
// Paylaşım kartı: yürüyüş yolunun fotoğrafı, göğünde koşunun rotası. Rota yalnız çizgi; harita ve yer adı yok.
async function runCard(r) {
  openSheet('Paylaşım kartı', '<canvas id="rcv" width="1080" height="1920" role="img" aria-label="Koşu kartı önizlemesi"></canvas><p class="sub">Rota yalnız çizgi olarak görünür; harita ve yer adı yok.</p><button type="button" class="go" id="rcGo" style="width:100%" disabled>Paylaş</button><p class="mute" id="rcSt"></p>');
  const cv = $('rcv'), g = cv.getContext('2d'), cs = getComputedStyle(document.body), c = n => cs.getPropertyValue('--' + n).trim(), W = 1080, H = 1920, M = 76;
  const yaz = (px, w) => { g.font = w + ' ' + px + 'px Mona'; g.letterSpacing = -px * .03 + 'px'; }, img = new Image(); img.src = 'medya/' + (isDark() ? 'gece' : 'gunduz') + '-kos.webp';
  await Promise.all([img.decode().catch(() => {}), document.fonts.load('500 20px Mona', 'ğışİ0').catch(() => {})]);
  g.fillStyle = c('paper-0'); g.fillRect(0, 0, W, H); if (img.naturalWidth) g.drawImage(img, 0, -410, W, W * img.naturalHeight / img.naturalWidth);
  const kar = g.createLinearGradient(0, 1100, 0, H), bg = n => 'color-mix(in srgb,' + c('paper-0') + ' ' + n + '%,transparent)'; kar.addColorStop(0, bg(0)); kar.addColorStop(.45, bg(74)); kar.addColorStop(1, bg(96)); g.fillStyle = kar; g.fillRect(0, 1100, W, H - 1100);
  // rota: nabız akışı varsa bölge renginde, yoksa tek renk
  const p = RD && RD.r === r && RD.pts || decoded(r.id), hr = RD && RD.r === r && RD.s && RD.s.location === p && RD.s.heart_rate;
  if (p && p.length > 2) {
    const k = Math.cos(p[0][0] * Math.PI / 180), xs = p.map(a => a[1] * k), ys = p.map(a => -a[0]), ax = Math.min(...xs), ay = Math.min(...ys), w = Math.max(...xs) - ax, h = Math.max(...ys) - ay, z = Math.min((W - 2 * M - 60) / (w || 1e-6), 380 / (h || 1e-6));
    const X = i => W / 2 + (xs[i] - ax - w / 2) * z, Y = i => 285 + (ys[i] - ay - h / 2) * z, zi = v => { const q = [.85, RM.EASY_MAX, .95, 1, 1.03].findIndex(q => v < q * A.lthr); return q < 0 ? 5 : q; }, col = i => hr && hr[i] ? c(['z1', 'z2', 'z3', 'z4', 'z5a', 'z5b'][zi(hr[i])]) : c('data');
    const L = []; for (let i = 1; i < p.length; i++) { const q = col(i), l = L[L.length - 1]; if (l && l[0] === q) l[1].push(i); else L.push([q, [i - 1, i]]); }
    g.lineCap = g.lineJoin = 'round';
    for (const [lw, o, bl, tek] of isDark() ? [[22, .4, 18], [11, .55, 7], [6, 1, 0]] : [[17, .9, 0, '#fff'], [9, 1, 0]]) { g.lineWidth = lw; g.globalAlpha = o; g.filter = bl ? 'blur(' + bl + 'px)' : 'none'; for (const [q, ix] of L) { g.strokeStyle = tek || q; g.beginPath(); ix.forEach((i, n) => g[n ? 'lineTo' : 'moveTo'](X(i), Y(i))); g.stroke(); } }
    g.globalAlpha = 1; g.filter = 'none'; const uc = (i, f, s) => { g.beginPath(); g.arc(X(i), Y(i), 11, 0, 7); g.fillStyle = f; g.fill(); g.lineWidth = 5; g.strokeStyle = s; g.stroke(); }; uc(0, c('paper-0'), c('ink')); uc(p.length - 1, c('cek'), c('hale'));
  }
  const hrA = hOf(r), cells = [[num(r.dist / 1000, 2), 'km'], [fmtT(r.time), 'süre'], [F(r.time / r.dist * 1000), 'dk/km'], ...(hrA ? [[String(Math.round(hrA)), 'nabız']] : [])], cw = (W - 2 * M) / cells.length;
  g.textBaseline = 'alphabetic'; g.fillStyle = c('ink'); yaz(108, 560); g.fillText(runTitle(kindOf(r).k), M, 1560, W - 2 * M);
  g.fillStyle = c('ink-2'); yaz(38, 440); g.fillText(new Date(r.t).toLocaleDateString('tr-TR', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}), M, 1622);
  cells.forEach(([v, l], i) => { g.fillStyle = c('ink'); yaz(76, 500); g.fillText(v, M + cw * i, 1752, cw - 24); g.fillStyle = c('ink-2'); yaz(36, 440); g.fillText(l, M + cw * i, 1802); });
  yaz(30, 440); g.fillText('K.A.U · Koşu Analiz Uygulaması', M, H - 52);
  const go = $('rcGo'); if (!go) return; go.disabled = false;
  go.onclick = async () => { go.disabled = true; try { const b = await new Promise(ok => cv.toBlob(ok, 'image/png')); await shareFile(new Uint8Array(await b.arrayBuffer()), 'kau-kosu-' + new Date(r.t).toLocaleDateString('sv-SE') + '.png', 'image/png', 'Koşum'); } catch (e) { if (!/cancel|abort/i.test((e && (e.name + e.message)) || '')) $('rcSt').textContent = 'Paylaşılamadı: ' + ((e && e.message) || e); } finally { go.disabled = false; } };
}
let RD = null, polyDone = false;
// 5.4 Koşu incelemesi kartı: tekrarlar, plana uyum, nabız kayması, benzer koşular, uyaran, sonraki koşu
function runReview(r, s, rep) {
  const w = COACH.lastRun(A)?.id === r.id ? COACH.coach(A) : null, nx = w ? (w.kind === 'done' ? w.tomorrow : w) : null;
  const V = COACH.runReview(r, s || {}, rep, A, {adv: LS.get('kl.cm', {}).adv, next: nx && {type: nx.type, text: nx.text}}), h = [], c = [];
  if (V.iv) ivCard(V.iv);
  if (V.plan) h.push('<p><b>Plana uyum:</b> o gün önerim ' + esc(V.plan.said) + ' idi; ' + (V.plan.ok == null ? 'nabız kaydı olmadığı için uyumun belirsiz.' : V.plan.ok ? 'öyle yaptın.' : 'sen ' + esc(V.plan.did) + ' yaptın.') + (V.plan.more ? ' ' + esc(V.plan.more) : '') + '</p>');
  const FT = COACH.fuSay(A, LS.get('kl.cm', {}).fu || [], r); // takip: bu koşu bir önerinin sonucu mu, yeni bir öneri mi doğurdu
  if (FT) h.push('<p><b>Takip:</b> ' + esc(FT.obs + ' ' + (FT.act || FT.why)) + '</p>');
  if (V.drift) h.push('<p><b>Nabız kayması:</b> ' + (V.drift.steady ? 'ikinci yarıda hız ÷ nabız oranı ilk yarıya göre %' + num(Math.abs(V.drift.pct), 1) + (V.drift.pct > 0 ? ' düştü' : ' arttı') + (V.drift.pct < 5 ? '; %5\'in altında, aerobik taban bu süreyi rahat taşıyor.' : '; %5\'in üstü, bu süre aerobik tabanının biraz üstünde.') : 'tempo yarılar arasında %5\'ten fazla değiştiği için kayma ölçülemedi (sabit tempolu koşu gerekir).') + '</p>');
  if (V.km.length >= 2) h.push('<p class="sub">Grafik: her km\'de hız ÷ nabız (m/atım); yükseliyorsa o km\'de aynı nabızla daha hızlıydın.</p>');
  if (V.similar) c.push('<h4 class="mh">Benzer koşular</h4><p>Mesafesi ve temposu buna yakın (±%20, ±%6) ' + (V.similar.rows.length - 1) + ' koşun var (en alttaki bu koşu). ' + (V.similar.adjusted ? 'Bu tempoya göre düzeltilmiş nabzın' : 'Nabzın') + ' bu koşulardaki her zamanki değerinden ' + (Math.abs(V.similar.d) < 1 ? 'farksız.' : Math.round(Math.abs(V.similar.d)) + ' atım ' + (V.similar.d < 0 ? 'düşük: aynı tempo daha kolay geldi.' : 'yüksek.')) + '</p><div class="scroll"><table class="nums"><tr><th>Tarih</th><th class="r">Tempo</th><th class="r">Nabız</th><th class="r">Bu tempoda</th></tr>' + V.similar.rows.map(x => '<tr' + (x.id === r.id ? ' class="hl"' : '') + '><td>' + dyear(x.t) + '</td><td class="r">' + F(x.pace) + '</td><td class="r">' + Math.round(x.hr) + '</td><td class="r">' + Math.round(x.adj) + '</td></tr>').join('') + '</table></div><svg class="ch" id="rdSim"></svg><p class="sub">Grafik: her benzer koşunda bu tempoya düzeltilmiş nabız; büyük nokta bu koşu. Düşüyorsa aynı tempo daha az nabızla koşuluyor.</p>');
  if (V.gain) c.push('<h4 class="mh">Bu koşu neyi çalıştırdı?</h4>' + ['Aerobik taban (Z1–Z3)', 'Eşik (Z4–Z5a)', 'Anaerobik kapasite (Z5b–Z5c)'].map((n, i) => '<div class="dbar"><span>' + n + '</span><b>' + Math.round(V.gain.min[i]) + ' dk</b><div class="zb"><i style="left:0;width:0;background:' + [ZCOL[1], ZCOL[3], ZCOL[5]][i] + '" data-w="' + Math.min(100, V.gain.min[i] / Math.max(...V.gain.min) * 100).toFixed(1) + '"></i></div></div>').join('') + '<p class="sub">Asıl uyaran: ' + ['aerobik taban (kılcal damar, mitokondri, kalbin atım hacmi)', 'eşik (laktatı temizleme, eşik temposunu uzun taşıma)', 'anaerobik kapasite ve VO2max'][V.gain.main] + '. Nabız bölgesinde geçen süreden; kısa hızlanmalar dahil.</p>');
  if (V.next) c.push('<p><b>Sonraki koşu:</b> ' + esc(V.next.type) + '. ' + esc(V.next.text) + '</p>');
  const box = $('rdRev'); if (!box) return; box.hidden = !(h.length || c.length); $('rdRevB').innerHTML = h.join(''); $('rdRevC').innerHTML = c.join(''); bars(box);
  if (V.similar) chart('rdSim', V.similar.rows.map(x => ({x: x.t, y: x.adj})), {dots: true, hl: r.t, xf: dyear, yf: v => Math.round(v), vf: v => Math.round(v) + ' atım'}); // benzer koşularda aynı tempodaki nabız eğilimi
  // SVG'de .hidden özelliği yok (yalnız HTML öğelerinde): özniteliği açıkça değiştir
  const dr = V.km.length >= 2; $('rdDrift').toggleAttribute('hidden', !dr); if (dr) chart('rdDrift', V.km.map(x => ({x: x.km, y: x.ef})), {dots: true, xa: k => Math.round(k) + '. km', xf: k => k + '. km', yf: v => num(v, 2), vf: v => num(v, 2) + ' m/atım'});
}
// İnterval kartı: kaç tekrar, aralar yürüyüş mü koşu mu, aralarda nabız nereye indi, tekrarlar ne kadar tutarlı
function ivCard(I) {
  const v = I.sum, box = $('rdIv'), KS = {run: 'koşu', walk: 'yürüyüş', stop: 'duruş', mix: 'karışık'};
  const md = new Set(I.recs.map(c => c.mode)), hr = v.lo != null, P = I.past;
  box.innerHTML = '<h3 data-ik="cesit">İnterval ' + inf('iv') + '</h3>' + oz(v.n, 'tekrar', 'Her biri ortalama <b>' + fmtT(v.dur) + '</b> ve <b>' + F(v.p) + '/km</b>. ' + esc(I.say.how)) +
    '<h4 class="mh">' + (hr ? 'Aralarda nabzın' : 'Tekrarlar ve aralar') + '</h4><svg class="ch" id="ivNabiz" role="img" aria-label="Tekrarlar, aralar ve nabız"></svg><div class="legend"><span><i class="bn" style="background:var(--data)"></i>tekrar</span>' + (md.has('run') || md.has('mix') ? '<span><i class="bn" style="background:color-mix(in srgb,var(--data) 35%,transparent)"></i>yavaş koşu</span>' : '') + (md.has('walk') || md.has('mix') ? '<span><i class="bn" style="background:color-mix(in srgb,var(--ink-2) 45%,transparent)"></i>yürüyüş</span>' : '') + (hr ? '<span><i style="background:var(--hr)"></i>nabız</span>' : '') + '</div>' + (I.say.low ? '<p>' + esc(I.say.low) + '</p>' : '') +
    '<h4 class="mh">Tekrar tempon</h4><svg class="ch kisa" id="ivTempo" role="img" aria-label="Her tekrarın temposu ve süresi"></svg>' + (I.say.zone || I.above >= 30 ? '<p>' + esc([I.say.zone, I.above >= 30 ? 'Nabzın toplam ' + COACH.durS(I.above) + ' eşik nabzının (' + Math.round(A.lthr) + ') üstünde kaldı.' : ''].filter(Boolean).join(' ')) + '</p>' : '') +
    more('Bütün tekrarlar', '<table class="nums"><tr><th>#</th><th class="r">Metre</th>' + (hr ? '<th class="r">Tepe</th>' : '') + '<th class="r">Ara</th>' + (hr ? '<th class="r">En düşük</th><th class="r">1 dk</th>' : '') + '</tr>' + I.reps.map((x, i) => { const c = I.recs[i]; return '<tr><td>' + (i + 1) + '</td><td class="r">' + Math.round(x.dist) + '</td>' + (hr ? '<td class="r">' + (x.pk || '–') + '</td>' : '') + '<td class="r">' + (c ? fmtT(c.dur) + '<br><small class="mute">' + KS[c.mode] + (c.vRun && c.mode === 'run' ? ' ' + F(1000 / c.vRun) : '') + '</small>' : '') + '</td>' + (hr ? '<td class="r">' + (c && c.lo || '') + '</td><td class="r">' + (c && c.d60 != null ? '−' + Math.max(0, c.d60) : '') + '</td>' : '') + '</tr>'; }).join('') + '</table>' + (hr ? '<p class="sub">Tepe: tekrardaki en yüksek nabız. En düşük: ardından gelen aradaki en düşük nabız. 1 dk: tekrar bittikten bir dakika sonra nabız tepeden kaç atım inmişti.</p>' : '')) +
    (P.rows.length ? more('Önceki interval koşuların (' + P.rows.length + ')', (P.same && P.same.vr && v.vr ? '<p>' + esc('Tekrar süresi buna yakın son interval koşunda (' + dyear(P.same.t) + ') tempon ' + F(P.same.p) + '/km' + (P.same.lo && hr ? ', aralardaki en düşük nabzın ortalama ' + Math.round(P.same.lo) + ' idi; bu kez ' + F(v.p) + '/km ve ' + Math.round(v.lo) + '.' : ' idi; bu kez ' + F(v.p) + '/km.')) + '</p>' : '') + '<table class="nums"><tr><th>Tarih</th><th class="r">Tekrar</th><th class="r">Tempo</th><th class="r">Ara</th><th class="r">En düşük</th></tr>' + P.rows.map(q => '<tr><td><a href="#kosu/' + esc(q.id) + '">' + dyear(q.t) + '</a></td><td class="r">' + q.n + ' × ' + fmtT(q.dur) + '</td><td class="r">' + F(q.p) + '</td><td class="r">' + fmtT(q.rd) + '<br><small class="mute">' + KS[q.md] + '</small></td><td class="r">' + (q.lo ? Math.round(q.lo) : '–') + '</td></tr>').join('') + '</table>') : '') +
    '<p class="sub">Bu koşunun nabzı kişisel nabız modeline, kolay koşu tempona ve eşik nabzına karışmaz; antrenman yüküne ve en iyi eforlarına sayılır.</p>';
  box.hidden = false; RD.iv = I; ivDraw();
}
function ivDraw() {
  const I = RD && RD.iv, sv = $('ivNabiz'), s2 = $('ivTempo'); if (!I || !sv || !sv.clientWidth) return;
  const W = sv.clientWidth, H = sv.clientHeight, L = 2, R = 30, B = 20, Hb = (H - B) * .3, s = RD.s, t = s.time, t0 = t[0], T1 = t.at(-1), X = x => L + (x - t0) / (T1 - t0) * (W - L - R), all = [...I.reps, ...(I.fin ? [I.fin] : [])], vm = Math.max(...all.map(x => x.v));
  // altta hızın yüksekliğinde sütunlar (tekrar dolu, ara soluk), üstünde nabız; ısınma ve soğuma boş kalır
  const bar = (a, b, v, c, o) => { const h = Math.max(2, v / vm * Hb); return '<rect x="' + (X(a) + .5).toFixed(1) + '" width="' + Math.max(1, X(b) - X(a) - 1).toFixed(1) + '" y="' + (H - B - h).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2" fill="var(--' + c + ')" fill-opacity="' + o + '"/>'; };
  let g = all.map(x => '<rect x="' + X(x.t0).toFixed(1) + '" width="' + (X(x.t1) - X(x.t0)).toFixed(1) + '" y="0" height="' + (H - B) + '" fill="var(--data)" fill-opacity=".09"/>' + bar(x.t0, x.t1, x.v, 'data', 1)).join('') + I.recs.map(c => bar(c.t0, c.t1, c.v, c.mode === 'walk' || c.mode === 'stop' ? 'ink-2' : 'data', c.mode === 'walk' ? .45 : .35)).join('');
  let px = -99; I.reps.forEach((x, i) => { const q = X((x.t0 + x.t1) / 2); if (q - px < 16) return; px = q; g += '<text x="' + q.toFixed(1) + '" y="' + (H - 4) + '" text-anchor="middle">' + (i + 1) + '</text>'; });
  if (I.fin) { const q = X((I.fin.t0 + I.fin.t1) / 2); if (q - px >= 30) g += '<text x="' + Math.min(W - 2, q + 18).toFixed(1) + '" y="' + (H - 4) + '" text-anchor="end">depar</text>'; }
  const lo = I.recs.map(c => c.lo).filter(Boolean), pk = I.reps.map(x => x.pk).filter(Boolean), e = I.say.exp;
  if (lo.length && pk.length) {
    const a = Math.min(...lo, e || 999) - 8, b = Math.max(...pk, I.fin && I.fin.pk || 0), Y = h => 8 + (b - h) / (b - a) * (H - B - Hb - 18);
    if (e) g += '<line x1="' + X(I.reps[0].t0) + '" x2="' + (W - R) + '" y1="' + Y(e) + '" y2="' + Y(e) + '" stroke="var(--ink-2)" stroke-width="1.5" stroke-dasharray="1 5" stroke-linecap="round"/><text x="' + (W - R + 5) + '" y="' + (Y(e) + 4) + '">' + Math.round(e) + '</text>';
    let p = '', on = false; s.heart_rate.forEach((h, i) => { if (!(h >= a)) { on = false; return; } p += (on ? 'L' : 'M') + X(t[i]).toFixed(1) + ',' + Y(h).toFixed(1); on = true; });
    g += iz(p, 'var(--hr)', 1.8, '', .8) + '<text x="' + (W - R + 5) + '" y="' + (Y(b) + 4) + '" style="fill:var(--hr)">' + b + '</text>';
    let lx = -99; for (const c of I.recs) { const i = t.findIndex((x, k) => x >= c.t0 && s.heart_rate[k] === c.lo); if (!c.lo || i < 0) continue; const x = X(t[i]); g += '<circle cx="' + x.toFixed(1) + '" cy="' + Y(c.lo).toFixed(1) + '" r="3" fill="var(--hr)"/>'; if (x - lx >= 26) { lx = x; g += '<text class="cv" style="paint-order:stroke;stroke:var(--zem);stroke-width:4px;stroke-linejoin:round" x="' + x.toFixed(1) + '" y="' + (Y(c.lo) + 16).toFixed(1) + '" text-anchor="middle">' + c.lo + '</text>'; } }
  }
  sv.innerHTML = g;
  // tekrar başına bir sütun: yükseklik hız (en yavaş ile en hızlı arası büyütülmüş), üstünde tempo, altında süre
  const n = I.reps.length, w = s2.clientWidth / n, h2 = s2.clientHeight, a = Math.min(...I.reps.map(x => x.v)) * .96, z = Math.max(...I.reps.map(x => x.v)), k = Math.ceil(30 / w), bw = Math.min(34, w * .62);
  s2.innerHTML = I.reps.map((x, i) => { const h = (.3 + .7 * (x.v - a) / (z - a)) * (h2 - 44), cx = w * (i + .5), y = h2 - 20 - h; return '<rect x="' + (cx - bw / 2).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3" fill="var(--data)"/>' + (i % k ? '' : '<text class="cv" x="' + cx.toFixed(1) + '" y="' + (y - 7).toFixed(1) + '" text-anchor="middle">' + F(x.dur / x.dist * 1000) + '</text><text x="' + cx.toFixed(1) + '" y="' + (h2 - 4) + '" text-anchor="middle">' + fmtT(x.dur) + '</text>'); }).join('');
}
// Aynı rotadaki koşular: zaman içinde tempo ve aynı tempoda nabız
function sameRoute(r) {
  const key = routeKey(r), same = key ? st.runs.filter(x => routeKey(x) === key) : [], box = $('rdSame');
  if (!box) return; if (same.length < 3) { box.hidden = true; return; }
  box.hidden = false;
  const rank = [...same].sort((a, b) => a.time - b.time).findIndex(x => x.id === r.id) + 1, ef = x => hOf(x) && kindOf(x).k !== 'int' ? x.v * 60 / hOf(x) : null; // intervalde ortalama nabız ortalama tempoyla kıyaslanmaz
  const efs = same.map(ef).filter(Boolean), e0 = ef(r), better = e0 ? efs.filter(x => x > e0).length : null;
  $('rdSameTxt').textContent = 'Bu rotayı ' + same.length + ' kez koştun. Bu koşu süre olarak ' + rank + '. sırada' + (e0 && efs.length >= 3 ? '; verimlilikte (hız ÷ nabız) ' + (better + 1) + '. sırada.' : '.');
  chart('rdSameCh', same.map(x => ({x: x.t, y: x.time / x.dist * 1000})).reverse(), {dots: true, flip: true, yf: v => F(v), vf: v => F(v) + '/km', hl: r.t});
  $('rdSameT').innerHTML = '<tr><th>Tarih</th><th class="r">Süre</th><th class="r">Tempo</th><th class="r">Nabız</th></tr>' + same.slice(0, 8).map(x => '<tr' + (x.id === r.id ? ' class="hl"' : '') + '><td><a href="#kosu/' + esc(x.id) + '">' + dyear(x.t) + '</a></td><td class="r">' + fmtT(x.time) + '</td><td class="r">' + F(x.time / x.dist * 1000) + '</td><td class="r">' + (hOf(x) ? Math.round(hOf(x)) : '–') + '</td></tr>').join('');
}

function drawRun() {
  if (!RD || $('runDet').hidden) return;
  const {s, pts, rep, r} = RD, z = RM.hrZones(A.lthr), zi = h => { const k = [.85,RM.EASY_MAX,.95,1,1.03,1.07,1.25].findIndex(q => h < q * A.lthr); return k < 0 ? 6 : k; };
  const svg = $('rdMap');
  // görünmezken (genişlik 0) haritayı atla; ResizeObserver görünür olunca yeniden çağırır. "GPS yok" yalnız gerçekten rota yoksa.
  if (pts && svg && svg.tagName === 'svg' && svg.clientWidth) {
    attachZoom(svg, drawRun);
    const f = mapFrame(svg, pts), w = Math.min(2, Math.sqrt(f.z)); let g = '<g class="vp">' + mapBase(f);
    const hrs = s && s.location && s.heart_rate ? s.heart_rate : null;
    g += routeInk(f, pts.slice(1).map((p, i) => ({a: pts[i], b: p, c: hrs ? ZCOL[zi(hrs[i + 1])] : 'var(--data)'})), w);
    g += kmMarks(f, pts) + endMark(f, pts[pts.length - 1]) + startMark(f, pts[0]) + '</g>';
    svg.innerHTML = g; overlay(svg, mapOver(f));
    $('rdLeg').innerHTML = s && s.heart_rate ? z.map((q, i) => '<span><i style="background:' + ZCOL[i] + '"></i>' + esc(q.name.split(' ')[0]) + '</span>').join('') + '<span><i class="kk" style="box-shadow:inset 0 0 0 2px var(--ink)"></i>başlangıç</span><span><i class="kk" style="background:var(--brand)"></i>bitiş</span>' : '<span>Nabız akışı yok</span>';
  } else if (svg && !pts) (svg.parentNode.classList.contains('mapbox') ? svg.parentNode : svg).outerHTML = empty('Bu koşuda GPS verisi yok.').replace('<p ', '<p id="rdMap" ');
  trace(); ivDraw();
  if (rep.zt) {
    const T = rep.zt.reduce((a, b) => a + b, 0) || 1;
    // 10.5 etiket bölge adından (önce Z6, Z7 yazıyordu)
    $('rdZbar').innerHTML = rep.zt.map((t, i) => '<i style="--k:' + ZCOL[i] + ';width:' + (t / T * 100).toFixed(1) + '%">' + (t / T >= 0.08 ? esc(z[i].name.split(' ')[0]) : '') + '</i>').join('');
    $('rdZ').innerHTML = rep.zt.map((t, i) => t > 0 ? '<div class="zone"><span>' + esc(z[i].name) + '</span><b>' + fmtT(t) + ' · %' + Math.round(t / T * 100) + '</b><div class="zb"><i style="left:0;width:' + (t / T * 100).toFixed(1) + '%;background:' + ZCOL[i] + '"></i></div></div>' : '').join('');
  } else { $('rdZbar').style.display = 'none'; $('rdZ').innerHTML = empty('Bu koşuda nabız akışı yok.'); }
  const sp = rep.splits;
  if (sp.length) {
    const fast = Math.min(...sp.map(x => x.pace)), slow = Math.max(...sp.map(x => x.pace));
    $('rdKm').innerHTML = '<tr><th>Km</th><th>Tempo</th><th class="r">Nabız</th><th class="r">Adım</th><th class="r">Yük.</th></tr>' + sp.map(x => '<tr><td>' + (x.len < 950 ? num(x.len / 1000, 2) : x.km) + '</td><td><div class="pbar"><b>' + F(x.pace) + '</b><i style="width:' + (100 - (x.pace - fast) / ((slow - fast) || 1) * 55).toFixed(0) + '%;background:' + (x.hr ? ZCOL[zi(x.hr)] : 'var(--edge)') + '"></i></div></td><td class="r">' + (x.hr ? Math.round(x.hr) : '–') + '</td><td class="r">' + (x.cad ? Math.round(x.cad) : '–') + '</td><td class="r">' + (x.dAlt != null ? (Math.round(x.dAlt) > 0 ? '+' : Math.round(x.dAlt) < 0 ? '−' : '') + Math.abs(Math.round(x.dAlt)) : '–') + '</td></tr>').join('');
  } else $('rdKm').innerHTML = '<tr><td class="mute">Kilometre verisi yok.</td></tr>';
}
function trace() {
  const svg = $('rdTrace'); if (!svg || !RD || !svg.clientWidth) return;
  const s = RD.s; if (!s || !s.distance) { svg.innerHTML = '<text x="12" y="30">Akış verisi yok</text>'; return; }
  const W = svg.clientWidth, H = svg.clientHeight, L = 40, R = 36, T = 14, B = 22, d = s.distance, n = d.length, dx = d[n - 1] / 1000;
  const X = x => L + x / 1000 / dx * (W - L - R);
  const v0 = s.velocity_smooth || [], v = v0.map((x, i) => { const w = v0.slice(Math.max(0, i - 3), i + 4).filter(y => y > 1.4); return x > 1.4 && w.length ? w.reduce((a, b) => a + b, 0) / w.length : 0; }), pc = v.map(x => x > 1.4 ? 1000 / x : null), pv = pc.filter(Boolean).sort((a, b) => a - b);
  const p0 = pv[Math.floor(pv.length * 0.02)] || 240, p1 = pv[Math.floor(pv.length * 0.98)] || 480, YP = p => T + (Math.min(p1, Math.max(p0, p)) - p0) / ((p1 - p0) || 1) * (H - T - B) * 0.62;
  const hr = s.heart_rate || [], hv = hr.filter(x => x > 40), h0 = Math.min(...hv), h1 = Math.max(...hv), YH = h => T + (1 - (h - h0) / ((h1 - h0) || 1)) * (H - T - B) * 0.62;
  const al = s.altitude || [], a0 = Math.min(...al), a1 = Math.max(...al), YA = a => H - B - (a - a0) / ((a1 - a0) || 1) * (H - T - B) * 0.28;
  let g = '';
  // koşu içi olaylar: nabız sapması (turuncu), hızlanma (mavi) ve duruş (gri) bantları
  const tm = s.time || [], ix = t => { const i = tm.findIndex(x => x >= t); return i < 0 ? n - 1 : i; };
  for (const e of (RD.rep && RD.rep.ev) || []) { const a = X(d[ix(e.t0)]), b = Math.max(a + 3, X(d[ix(e.t1)])), c = e.k === 'hr' ? 'var(--hr)' : e.k === 'stop' || e.k === 'lo' ? 'var(--mute)' : 'var(--data)'; g += '<rect x="' + a.toFixed(1) + '" width="' + (b - a).toFixed(1) + '" y="' + T + '" height="' + (H - T - B) + '" fill="' + c + '" fill-opacity=".14"/><text x="' + (b > W - R - 40 ? b : (a + b) / 2).toFixed(1) + '" y="' + (H - B - 4) + '" text-anchor="' + (b > W - R - 40 ? 'end' : 'middle') + '" style="fill:' + c + ';font-weight:600">' + (e.k === 'hr' ? 'nabız' : e.k === 'stop' ? 'duruş' : e.k === 'lo' ? 'bant' : 'hızlanma') + '</text>'; }
  if (al.length) g += '<path d="M' + X(d[0]) + ',' + (H - B) + al.map((a, i) => 'L' + X(d[i]).toFixed(1) + ',' + YA(a).toFixed(1)).join('') + 'L' + X(d[n - 1]) + ',' + (H - B) + 'Z" fill="var(--mute)" fill-opacity=".18"/><text x="' + (W - R + 4) + '" y="' + (H - B - 2) + '">' + Math.round(a1 - a0) + ' m</text>';
  for (let k = 0; k <= Math.floor(dx); k += Math.max(1, Math.ceil(dx / 6))) g += '<line x1="' + X(k * 1000) + '" x2="' + X(k * 1000) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="var(--line)"/><text x="' + X(k * 1000) + '" y="' + (H - 5) + '" text-anchor="middle">' + k + ' km</text>';
  const line = (vals, Y, col) => { let p = '', on = false; vals.forEach((y, i) => { if (y == null || !(y > 0)) { on = false; return; } p += (on ? 'L' : 'M') + X(d[i]).toFixed(1) + ',' + Y(y).toFixed(1); on = true; }); return iz(p, col, 1.8, '', .8); };
  if (pc.length) g += line(pc, YP, 'var(--data)') + '<text x="' + (L - 4) + '" y="' + (T + 4) + '" text-anchor="end" style="fill:var(--data)">' + F(p0) + '</text><text x="' + (L - 4) + '" y="' + (YP(p1) + 4) + '" text-anchor="end" style="fill:var(--data)">' + F(p1) + '</text>';
  if (hv.length) g += line(hr.map(x => x > 40 ? x : null), YH, 'var(--hr)') + '<text x="' + (W - R + 4) + '" y="' + (T + 4) + '" style="fill:var(--hr)">' + h1 + '</text><text x="' + (W - R + 4) + '" y="' + (YH(h0) + 4) + '" style="fill:var(--hr)">' + h0 + '</text>';
  g += '<g id="trCur" visibility="hidden"><line id="trL" y1="' + T + '" y2="' + (H - B) + '" stroke="var(--ink)" stroke-opacity=".5"/><rect id="trB" y="-4" height="24" rx="8" fill="var(--surface)" stroke="var(--line)"/><text id="trT" y="12.5" style="fill:var(--ink);font-weight:560"></text></g>';
  // başlık etiketleri; imleç kutusu görünürken gizlenir (üst üste binmesin)
  g = '<g id="trLeg"><text x="' + L + '" y="10" style="fill:var(--data);font-weight:600">tempo</text><text x="' + (L + 48) + '" y="10" style="fill:var(--hr);font-weight:600">nabız</text><text x="' + (L + 92) + '" y="10" style="font-weight:600">yükselti</text></g>' + g;
  svg.innerHTML = g;
  const show = e => {
    const bb = svg.getBoundingClientRect(), x = (e.touches ? e.touches[0].clientX : e.clientX) - bb.left, m = Math.max(0, Math.min(dx * 1000, (x - L) / (W - L - R) * dx * 1000));
    let i = d.findIndex(y => y >= m); if (i < 0) i = n - 1;
    const t = num(d[i] / 1000, 2) + ' km, ' + (pc[i] ? F(pc[i]) + '/km' : '–') + (hr[i] ? ', nabız ' + hr[i] : '') + (al.length ? ', ' + Math.round(al[i]) + ' m' : '');
    $('trT').textContent = t;
    const xx = X(d[i]), tw = $('trT').getComputedTextLength() + 18, bx = Math.min(W - tw - 1, Math.max(1, xx - tw / 2));
    $('trCur').setAttribute('visibility', 'visible'); $('trLeg').setAttribute('visibility', 'hidden'); $('trL').setAttribute('x1', xx); $('trL').setAttribute('x2', xx); $('trB').setAttribute('x', bx); $('trB').setAttribute('width', tw); $('trT').setAttribute('x', bx + 9);
  };
  svg.onpointermove = svg.onpointerdown = show; svg.onpointerleave = () => { if ($('trCur')) { $('trCur').setAttribute('visibility', 'hidden'); $('trLeg').setAttribute('visibility', 'visible'); } };
}

/* ---------- ayarlar ---------- */
for (const [id, k] of [['sRest', 'rest'], ['sMax', 'max'], ['sLthr', 'lthr'], ['sKg', 'kg'], ['sBy', 'by'], ['sSex', 'female'], ['sWkN', 'wkN'], ['sSrc', 'src']]) { $(id).value = S[k] || ''; $(id).addEventListener('change', () => { if(k==='wkN'&&A){
    const wk=t=>COACH.lday(COACH.weekStart(t)+12*3600000);
    S.weekGoals||={};const now=wk(A.now);
    for(const r of A.runs)if(wk(r.t)<now)S.weekGoals[wk(r.t)]??=A.wkN;
  }S[k] = $(id).value; LS.set('kl.set', S); recompute(); }); }
for(const name of ['modelSport','shoeReminder']){
  const el=$(name);el.value=S[name]||(name==='shoeReminder'?600:'');
  el.onchange=()=>{if(!el.checkValidity())return el.reportValidity();S[name]=el.value;LS.set('kl.set',S);recompute()};
}
$('forgetBase').onclick=async()=>{if(BASE.busy)return banner('Harita yenileniyor. Tamamlandığında tekrar dene.');
  await idb('readwrite',s=>s.delete('yalova2'));BASE.d=null;banner('Harita altlığı temizlendi. Koşuların korundu.');};
$('tryReminder').onclick=async()=>{
  const ln=NATIVE&&Capacitor.Plugins.LocalNotifications;if(!ln)return banner('Deneme bildirimi yalnız Android uygulamasında çalışır.');
  try{const perm=await ln.requestPermissions();if(perm.display!=='granted')return banner('Bildirim izni kapalı. Android ayarlarından izin verebilirsin.');
    const ex=A&&COACH.pings(A,{hm:notifAt(),name:st.profile?.first_name})[0]; // sıradaki gerçek mesaj
    await ln.schedule({notifications:[{...await reminderChannel(ln),id:199,title:'K.A.U',body:'Deneme bildirimi',...(ex&&pingOf(ex,199,{})),schedule:{at:new Date(Date.now()+6000)}}]});banner('Altı saniye içinde bir örnek gelecek.');}
  catch{banner('Deneme bildirimi planlanamadı.')}
};

/* ---------- bildirimler (yalnız APK): antrenörün önümüzdeki günlerde yazacağı mesajlar (COACH.pings) ---------- */
// Uygulama her açılıp veri yenilenince baştan kurulur. S.notif: '' kapalı, 'auto' (varsayılan) saati antrenör seçer, 'HH:MM' sabit saat.
const NOTIF_IDS = Array.from({length: 12}, (_, i) => 100 + i), notifAt = () => S.notif ?? 'auto';
async function reminderChannel(plugin){
    if(!plugin?.createChannel)return {};
    const id='kau_antrenor_v1';
    plugin.deleteChannel?.({id:'kau_plan_quiet_v1'})?.catch?.(()=>{}); // eski kanal sessizdi; Android kanalın sesini sonradan değiştirtmez
    await plugin.createChannel({id,name:'Antrenör',description:'Koşudan önce, koşudan sonra ve hafta başında antrenörün mesajları',importance:4,vibration:true});
    return {channelId:id};
 }
const pingOf = (x, id, ch) => ({...ch, id, title: x.title, body: x.body, largeBody: x.body, isExactNotification: false, smallIcon: 'ic_stat_kosu', iconColor: '#F2B056', extra: {tab: 'antrenor', k: x.k}});
if ($('sNotif')) { $('sNotif').value = notifAt(); $('sNotif').addEventListener('change', async () => { S.notif = $('sNotif').value;
  const plugin=NATIVE&&Capacitor.Plugins.LocalNotifications;
  if(S.notif&&plugin?.requestPermissions)try{
    if((await plugin.requestPermissions()).display!=='granted')banner('Bildirim izni kapalı. Android ayarlarından izin verebilirsin.');
  }catch{banner('Bildirim izni kontrol edilemedi.')} LS.set('kl.set', S); notify(); }); }
async function notify() {
  const LN = NATIVE && Capacitor.Plugins.LocalNotifications; if (!LN || !A) return;
  try {
    let perm = await LN.checkPermissions?.();
    // Android 13+: izin istenmeden hiçbir bildirim görünmez. Bir kez kendiliğinden sorulur, reddedilirse Ayarlar'dan açılır.
    if (perm && perm.display !== 'granted' && notifAt() && !LS.get('kl.notifAsk', 0)) { LS.set('kl.notifAsk', 1); perm = await LN.requestPermissions(); }
    if (perm && perm.display !== 'granted') return;
    await LN.cancel({notifications: NOTIF_IDS.map(id => ({id}))});
    if (!notifAt()) return kosuWatch();
    const ch = await reminderChannel(LN), out = COACH.pings(A, {hm: notifAt(), name: st.profile?.first_name, stale: Date.now() - st.lastSync > 6 * 36e5 || st.perfLeft > 0}).slice(0, NOTIF_IDS.length).map((x, i) => ({...pingOf(x, NOTIF_IDS[i], ch), schedule: {at: new Date(x.at), allowWhileIdle: true}}));
    if (out.length) await LN.schedule({notifications: out});
    kosuWatch(out);
  } catch (e) { console.warn('bildirim', e); }
}
// Koşu Strava'ya düşünce uygulama kapalıyken haber (APK 1.12, KosuJob.java): anahtarlar, son koşunun zamanı ve antrenörün hazır cümleleri telefona yazılır.
// Eski APK'da eklenti yoktur, sessizce atlanır.
const kosuP = () => NATIVE && Capacitor.isPluginAvailable?.('Kosu') && Capacitor.Plugins.Kosu || null;
function kosuWatch(sent = []) {
  const K = kosuP(); if (!K) return;
  const c = AUTH.c, on = !!(notifAt() && c.refresh && st.runs[0]);
  K.set({on, id: c.id || '', secret: c.secret || '', access: c.access || '', refresh: c.refresh || '', exp: c.exp || 0, after: st.runs[0] ? Math.floor(st.runs[0].t / 1000) : 0, say: on ? JSON.stringify({...COACH.runPings(A), pings: sent.map(x => ({id: x.id, at: +x.schedule.at, k: x.extra.k}))}) : ''}).catch(() => {});
}
// Sabah HRV bildirimi: seçilen saatte, önümüzdeki 7 gün; o sabahın değeri girildiyse o gün sorulmaz. Bildirime yazılan değer (Android yanıt kutusu)
// uygulamayı açar ve localNotificationActionPerformed ile gelir (uygulama kapalıyken de: Capacitor açılış niyetini saklar).
const HRV_IDS = [300, 301, 302, 303, 304, 305, 306];
async function hrvNotify() {
  const LN = NATIVE && Capacitor.Plugins.LocalNotifications; if (!LN) return;
  try {
    await LN.cancel({notifications: HRV_IDS.map(id => ({id}))});
    if (!S.hrvAt) return;
    const perm = await LN.checkPermissions?.(); if (perm && perm.display !== 'granted') return;
    await LN.registerActionTypes({types: [{id: 'kau_hrv', actions: [{id: 'gir', title: 'HRV yaz (ms)', input: true}]}]});
    if (LN.createChannel) await LN.createChannel({id: 'kau_hrv_v1', name: 'Sabah HRV', description: 'Her sabah gecenin HRV değerini sorar', importance: 3, vibration: false, lights: false});
    const [h, m] = S.hrvAt.split(':').map(Number), out = [];
    for (let k = 0; k < 7; k++) {
      const at = new Date(); at.setDate(at.getDate() + k); at.setHours(h, m, 0, 0);
      const d = at.toLocaleDateString('sv-SE'); if (at <= Date.now() || hrvOf(d) != null) continue;
      out.push({id: HRV_IDS[k], channelId: 'kau_hrv_v1', title: 'Sabah HRV', body: 'Bu geceki HRV kaç? Huawei Health › Uyku. Değeri buraya yazıp gönderebilirsin.', actionTypeId: 'kau_hrv', schedule: {at, allowWhileIdle: true}, smallIcon: 'ic_stat_kosu', iconColor: '#F2B056', extra: {hrv: d}});
    }
    if (out.length) await LN.schedule({notifications: out});
  } catch (e) { console.warn('hrv bildirimi', e); }
}
if ($('sHrv')) { $('sHrv').value = S.hrvAt || ''; $('sHrv').addEventListener('change', async () => { S.hrvAt = $('sHrv').value; LS.set('kl.set', S);
  const plugin = NATIVE && Capacitor.Plugins.LocalNotifications;
  if (S.hrvAt && plugin?.requestPermissions) try { if ((await plugin.requestPermissions()).display !== 'granted') banner('Bildirim izni kapalı. Android ayarlarından izin verebilirsin.'); } catch { banner('Bildirim izni kontrol edilemedi.'); }
  hrvNotify(); renderRec(); }); }
if (NATIVE && Capacitor.Plugins.LocalNotifications) Capacitor.Plugins.LocalNotifications.addListener('localNotificationActionPerformed', e => {
  const d = e && e.notification && e.notification.extra && e.notification.extra.hrv;
  location.hash = 'antrenor';
  if (!d || !/^\d{4}-\d\d-\d\d$/.test(d)) return;
  const v = hrvVal(e.inputValue);
  if (e.actionId === 'gir' && v != null) { const q = LS.get('kl.hrvQ', {}); q[d] = v; LS.set('kl.hrvQ', q); if (hrvFlush()) hrvSaved(); banner('HRV kaydedildi: ' + v + ' ms.'); }
  else { if (e.actionId === 'gir') banner('HRV okunamadı: 10 ile 250 arasında bir sayı yaz.'); hrvFocus = 1; if (HC.ready) renderRec(); }
});

/* ---------- çizim yönlendirici ---------- */
function renderHeader() {
  const name = st.profile ? ((st.profile.first_name || '') + ' ' + (st.profile.last_name || '')).trim() : '';
  $('who').textContent = name || 'Koşucu';
}
// Her sekme veri değişince bir kez çizilir (animasyonlar tekrar oynar)
function render() {
  renderHeader();
  const id = [...TABS, 'ayarlar'].find(t => !$(t).hidden) || 'karakter';
  if (shown[id]) return;
  if (id === 'ayarlar') safe(renderInv); else if (id === 'karakter') renderKarakter(); else if (id === 'antrenor') renderAntrenor(); else if (id === 'analiz') renderAnaliz(); else if (id === 'kosular') renderKosular(); else renderRoute();
  shown[id] = true;
}

/* ---------- APK: Strava OAuth (kişisel API uygulaması), uygulamaya dönünce senkron ---------- */
// Client Secret yalnızca bu telefonda (localStorage) durur; kendi Strava API uygulamanla tek kullanıcılı.
const REDIRECT = 'kosulab://localhost';
const AUTH = {
  get c() { return LS.get('kl.strava', {}); }, set c(v) { LS.set('kl.strava', v); },
  async exchange(body) {
    const c = this.c, r = await fetch(DATA.STRAVA.oauth + '/token', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({client_id: c.id, client_secret: c.secret, ...body})});
    if (!r.ok) throw Object.assign(new Error('token ' + r.status), {code: 'needs_reauth'});
    const j = await r.json(); this.c = {...c, access: j.access_token, refresh: j.refresh_token, exp: j.expires_at};
    kosuP()?.set({access: j.access_token, refresh: j.refresh_token, exp: j.expires_at}).catch(() => {});
  },
  // arka plan görevi (KosuJob) anahtarı yenilediyse eskisi geçersizdir: önce onunkini devral, o da eskiyse yenile
  async renew() {
    const n = await kosuP()?.get().catch(() => null), c = this.c;
    if (n && n.refresh && n.exp > c.exp) this.c = {...c, access: n.access, refresh: n.refresh, exp: n.exp};
    if (Date.now() / 1000 > this.c.exp - 120) await this.exchange({grant_type: 'refresh_token', refresh_token: this.c.refresh});
  },
  async token() { const c = this.c; if (!c.refresh) throw Object.assign(new Error('no token'), {code: 'needs_reauth'}); if (Date.now() / 1000 > c.exp - 120) await (this.inFlight ||= this.renew().finally(() => { this.inFlight = null; })); return this.c.access; }
};
function setupScreen(msg) {
  const c = AUTH.c;
  $('banner').innerHTML = '<div class="setup"><h2>Strava\'ya bağlan</h2><p>Bir kez yapılır. <a href="https://www.strava.com/settings/api" target="_blank" rel="noopener">strava.com/settings/api</a> sayfasındaki Client ID ve Client Secret\'ı gir. Authorization Callback Domain orada <b>localhost</b> olmalı.</p>' +
    (msg ? '<p class="err">' + esc(msg) + '</p>' : '') + (INFO ? '<p>' + esc(INFO) + ' Strava anahtarları yedeğe girmediği için bağlantıyı yeniden kur.</p>' : '') +
    '<label>Client ID<input id="cId" inputmode="numeric" autocomplete="off" value="' + esc(c.id || '') + '"></label><label>Client Secret<input id="cSec" type="password" autocomplete="off" value="' + esc(c.secret || '') + '"></label><button type="button" class="go" id="cGo">Strava ile bağlan</button></div>';
  scrollTo(0, 0);
  $('banner').querySelector('a').onclick = e => { e.preventDefault(); Capacitor.Plugins.Browser.open({url: e.currentTarget.href}); };
  $('cGo').onclick = () => {
    const id = $('cId').value.trim(), secret = $('cSec').value.trim(); if (!/^\d+$/.test(id) || secret.length < 20) return setupScreen('Client ID sayı, Client Secret uzun bir metin olmalı.');
    AUTH.c = {id, secret};
    // 6 OAuth state: dönüşteki kod yalnız bu uygulamanın başlattığı isteğe aitse kabul edilir (başka bir uygulamanın kosulab:// bağlantısıyla kod sokmasına karşı)
    const state = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); LS.set('kl.oauth', state);
    Capacitor.Plugins.Browser.open({url: DATA.STRAVA.oauth + '/mobile/authorize?client_id=' + id + '&redirect_uri=' + encodeURIComponent(REDIRECT) + '&response_type=code&approval_prompt=auto&scope=read,activity:read_all,profile:read_all&state=' + state});
  };
}
const mkSrc = () => DATA.restSource(AUTH);
async function nativeBoot() {
  const {App, Browser} = Capacitor.Plugins;
  if (!nativeBoot.on) { nativeBoot.on = 1; // Yenile boot()'u yeniden çağırabilir: dinleyiciler bir kez eklenir
  App.addListener('appUrlOpen', async ({url}) => {
    if (url.startsWith('kosulab://antrenor')) { location.hash = 'antrenor'; if (src) sync(); return; } // koşu bildirimine dokunuldu
    if (!url.startsWith(REDIRECT)) return; Browser.close().catch(() => {});
    const q = new URL(url.replace(REDIRECT, 'https://localhost')).searchParams;
    const want = LS.get('kl.oauth', null); localStorage.removeItem('kl.oauth');
    if (!want || q.get('state') !== want) return setupScreen('Bu bağlantı isteği uygulamadan başlatılmamış ya da süresi geçmiş. "Strava ile bağlan"a yeniden bas.');
    if (!q.get('code')) return setupScreen('Strava izni verilmedi. Tekrar dene ve izinleri onayla.');
    if (!/activity:read_all/.test(q.get('scope') || '')) return setupScreen('Koşuları okuma izni ("activities") işaretli değildi. Tekrar dene ve tüm kutuları işaretle.');
    try { await AUTH.exchange({code: q.get('code'), grant_type: 'authorization_code'}); banner(''); start(); } catch (e) { setupScreen('Bağlantı kurulamadı: Client ID ya da Secret yanlış olabilir.'); }
  });
  App.addListener('resume', () => { hcSync(); if (Date.now() - st.lastSync < 10 * 60e3) return; if (src) { sync(); wxFresh(); ensureBase(); } }); // 5.8 10 dakikadan kısa aradan dönünce Strava'ya yeniden gidilmez
  }
  const start = () => { src = mkSrc(); ensureBase(); wxFresh(); hcSync(); sync(); }; // hava ve harita senkronu beklemez
  if (!AUTH.c.refresh) { syncUI('err', 'Strava bağlı değil'); return setupScreen(); }
  start();
}
S.src = ''; $('sSrc').value = '';
if (NATIVE) { $('stravaReset').hidden = false; for (const e of document.querySelectorAll('.nat')) e.hidden = false; }
$('stravaReset').addEventListener('click', () => { AUTH.c = {}; src = null; setupScreen(); });
$('perfRetry').addEventListener('click', () => { for (const id in st.perf) if (st.perf[id].err) delete st.perf[id]; DATA.save(st); sync(true); }); // indirilemeyen nabız kayıtlarını hemen yeniden dene

async function boot() {
  if (!boot.db) { boot.db = 1; const O = await DATA.open(st, PS); HC.d = O.well || null; HC.ready = 1; hrvFlush(); hrvState(); const nA = await aynaOku(); if (nA) { INFO = 'Telefondaki veri silinmişti; uygulama klasöründeki yedekten ' + nA + ' koşu geri yüklendi.'; banner(''); } } // 4.1 Yenile boot'u yeniden çağırır: yükleme bir kez
  kSeparateSources();
  buildRoutes(); route(); dbState();
  // İlk çizim başarıyla biterse hazır sinyali ver.
  if (st.runs.length) { recompute(); syncUI('', 'Önbellekten, ' + st.runs.length + ' koşu'); }
  if (window.appReady && !screenFailures.size) appReady(); // ilk çizim hatasız bitti: güncelleme paketi sağlam (update.js)
  if (NATIVE) return nativeBoot();
  const mcp = window.claude ? await window.claude.use('mcp') : null;
  if (!mcp) { syncUI('err', st.runs.length?'Çevrimdışı · '+st.runs.length+' kayıt':'Bağlantı yok'); if(st.runs.length)return banner('Çevrimdışı kayıtları görüyorsun. Son eşitleme '+(st.lastSync?new Date(st.lastSync).toLocaleString('tr-TR'):'bilinmiyor')); banner('Bu uygulama Strava verini claude.ai üzerinden okur. Claude uygulamasında ya da claude.ai\'da, Strava bağlıyken aç.'); return; }
  src = DATA.mcpSource(mcp);
  await sync(); wxFresh();
}
boot();
}

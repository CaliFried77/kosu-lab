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
const NF = [], num = (x, d = 0) => x == null || !isFinite(x) ? '–' : (NF[d] ||= new Intl.NumberFormat('tr-TR', {minimumFractionDigits: d, maximumFractionDigits: d})).format(Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).replace('-', '−'); // "-0,0" yazmasın; eksi işareti tipografik
function advCheckP({ n, inHr, above, paceErr }) {
  if (n < 3) return '<p class="bp"><b>Önerilen kolay aralık</b> Sınamak için, kolay koşu önerilen günlerde yapılmış en az 3 koşu gerekiyor.</p>';
  const parts = [], below = n - inHr - above, q = c => c === n ? 'hepsinde' : c + ' koşuda';
  if (inHr) parts.push(q(inHr) + ' aralıkta kaldı');
  if (above) parts.push(q(above) + ' üst sınırı geçti');
  if (below) parts.push(q(below) + ' alt sınırın altında kaldı');
  const last = parts.pop();
  let text = 'Kolay koşu önerilen günlerde yaptığın ' + n + ' koşunun ortalama nabzına bakıldı. Nabzın ' +
    (parts.length ? parts.join(', ') + ' ve ' : '') + last + '.';
  if (paceErr.n) {
    const delta = Math.round(paceErr.mae);
    text += ' Nabzının aralıkta kaldığı ' + paceErr.n + ' koşuda tempon, önerilen aralığın ortasından kilometrede ortalama ' +
      (delta ? delta + ' saniye uzaktaydı.' : 'bir saniyeden az uzaktaydı.');
  }
  return '<p class="bp"><b>Önerilen kolay aralık</b> ' + text + '</p>';
}
// Analiz > Nasıl doğrulandı: kolay tempo ileri sınaması (COACH.easyCheck)
const easyCheckP = E => '<p class="bp"><b>Kolay tempo tahmini</b> ' + (E.n >= 3 ? 'Kolay nabızla koştuğun ' + E.n + ' koşunun her birinde tempon, yalnız önceki ' + COACH.WIN.model + ' günün verisiyle tahmin edildi ve gerçek tempoyla karşılaştırıldı. Aradaki fark kilometrede ortalama ' + Math.round(E.mae) + ' saniye' + (Math.abs(E.bias) < 5 ? '; tahmin belli bir yöne kaymıyor.' : E.bias > 0 ? '. Tahmin genelde ' + Math.round(E.bias) + ' saniye yavaş kalıyor, yani aynı nabızla biraz daha hızlı koşabiliyorsun.' : '. Tahmin genelde ' + Math.round(-E.bias) + ' saniye hızlı kalıyor, yani kolay tempoyu biraz daha yavaş tutman gerekebilir.') : 'Sınamak için kolay nabızla koşulmuş en az 3 koşu gerekiyor' + (E.n ? '; şimdilik ' + E.n + ' tane var.' : '; şimdilik hiç yok.')) + '</p>';
const YON = ['kuzeyden', 'kuzeydoğudan', 'doğudan', 'güneydoğudan', 'güneyden', 'güneybatıdan', 'batıdan', 'kuzeybatıdan'], yonden = deg => YON[Math.round(deg / 45) % 8]; // cümlede kısaltma (KKD) yerine açık ad
const COMPASS = ['K','KKD','KD','DKD','D','DGD','GD','GGD','G','GGB','GB','BGB','B','BKB','KB','KKB'];
const EN = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const st = DATA.store(), S = LS.get('kl.set', {});
let LV = null, src = null, A = null, A30 = null, A90 = null, CL = null, FE = null, BT = [], busy = false, shown = {}, PROF = null, PROF30 = null, NOTE = null;
const PS = DATA.polyStore(), polyCache = new Map();

/* ---------- tema: gece / gündüz / telefon gibi ---------- */
const isDark = () => document.body.classList.contains('t-dark') || (!document.body.classList.contains('t-light') && matchMedia('(prefers-color-scheme: dark)').matches);
function applyTheme(t) {
  document.body.classList.toggle('t-light', t === 'light'); document.body.classList.toggle('t-dark', t === 'dark'); document.body.classList.toggle('gunduz', !isDark()); try { tebTema(); } catch (e) {} // ilk çağrıda çizim henüz tanımlı değil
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
const vAd = ad => ad + '-6.mp4', SAHNE = {kos: ['sahneK', 'sahneV', 'karakter'], an: ['sahneA', 'sahneAV', 'antrenor']}; // çizim değişirse sayı büyür, eskisi telefondan silinir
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

/* ---------- animasyon yardımcıları ---------- */
// Kural: her hareket yalnız ilk göründüğünde ya da gösterdiği değişince oynar, sekmeye her dönüşte değil. "Hareketi azalt" açıksa hiç oynamaz.
const YAY = 'cubic-bezier(.3,1.35,.5,1)', GORU = {}; // GORU: çizimin id'si → en son oynatılan hâli
function say(el, a, b, yaz, d = 900) { // a'dan b'ye sayar
  let t0; const step = t => { t0 ??= t; if (!el.isConnected) return; const k = Math.min(1, (t - t0) / d), e = 1 - (1 - k) ** 3; yaz(k < 1 ? a + (b - a) * e : b); if (k < 1) requestAnimationFrame(step); };
  yaz(a); requestAnimationFrame(step);
}
const nabizYok = r => hOf(r) ? 'Bu koşunun ayrıntılı nabız kaydı yok, yalnız ortalaması var.' : 'Bu koşuda nabız kaydı yok.';
function countUp(el, to, dec = 0) {
  if (to == null || !isFinite(to)) { el.textContent = '–'; el._son = null; return; }
  const a = el._son; el._son = to; if (reduce || a === to) { el.textContent = num(to, dec); return; }
  say(el, a || 0, to, v => el.textContent = num(v, dec));
}
const BEKLE = new Set; // arkada hazırlanan sayfanın çubukları, sayfa açılınca dolar
const bars = root => { if (!reduce && root.closest('[hidden]')) return BEKLE.add(root); const L = [...root.querySelectorAll('[data-w]')], imza = L.map(i => i.dataset.w).join(); if (reduce || root._bar === imza) { for (const i of L) { i.style.transition = 'none'; i.style.width = i.dataset.w + '%'; } return; } root._bar = imza; for (const i of L) i.style.transition = ''; requestAnimationFrame(() => requestAnimationFrame(() => { for (const i of L) i.style.width = i.dataset.w + '%'; })); };
// Sayfanın büyük sayıları: "42,3", "1:52:10" ya da "5:31" yazısını kendi biçiminde sıfırdan sayar. Ekranda değilse görününce başlar
const SAYILI = '.ozet .n, #rOut > .big, #runDet .fade > .vitals .n', gorunce = reduce ? null : new IntersectionObserver(L => { for (const e of L) if (e.isIntersecting) { gorunce.unobserve(e.target); e.target._gor?.(); e.target._gor = null; } });
function sayilar(kok, ad) {
  if (reduce) return; const H = innerHeight;
  [...kok.querySelectorAll(SAYILI)].forEach((el, i) => {
    const n = [...el.childNodes].find(x => x.nodeType === 3 && /\d/.test(x.data)), m = n && /^(\D*)(\d[\d.,:]*)(.*)$/s.exec(n.data), key = ad + i; if (!m || GORU[key] === el.textContent || !el.offsetParent) return;
    const sure = m[2].includes(':'), pr = m[2].split(':').map(Number), dec = (m[2].split(',')[1] || '').length, son = sure ? pr.reduce((t, x) => t * 60 + x, 0) : +m[2].replace(/\./g, '').replace(',', '.'), tam = n.data; if (!(son > 0)) return;
    const yaz = v => { if (v === son) { n.data = tam; el.style.minWidth = ''; return; } n.data = m[1] + (sure ? pr.map((_, k) => { const b = 60 ** (pr.length - 1 - k), x = Math.floor(v / b) % (k ? 60 : 1e9); return k ? String(x).padStart(2, '0') : x; }).join(':') : num(v, dec)) + m[3]; };
    const git = () => { GORU[key] = el.textContent; el.style.minWidth = el.offsetWidth + 'px'; say(el, 0, son, yaz); }, y = el.getBoundingClientRect();
    if (y.top < H && y.bottom > 0) git(); else { el._gor = git; gorunce.observe(el); }
  });
}
const canli = (kok, ad) => { for (const x of BEKLE) if (!x.isConnected) BEKLE.delete(x); else if (kok.contains(x) && !x.closest('[hidden]')) { BEKLE.delete(x); bars(x); } sayilar(kok, ad); };
// Satırlar sırayla gelir; ekrana sığan ilk on ikisi yeter
const sirala = L => { if (!reduce) [...L].slice(0, 12).forEach((x, i) => x.animate([{opacity: 0, transform: 'translateY(14px)'}, {opacity: 1, transform: 'none'}], {duration: 420, delay: i * 38, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'backwards'})); };
document.addEventListener('toggle', e => { const d = e.target; if (d.open && !d._sira && d.matches?.('#rdRep .more')) { d._sira = 1; sirala(d.querySelectorAll('.ins')); } }, true);
// Grafik kendini çizer: önce çizgi yürür, yerine varınca ışığı yanar (yürürken bulanık hâle çizmek telefonu yorar). Ekrana girene kadar bekler
const cizGoz = reduce ? null : new IntersectionObserver(L => { for (const {isIntersecting: g, target: x} of L) if (g) { cizGoz.unobserve(x); if (x._an) { GORU[x.id] = x._imza; for (const a of x._an) a.play(); x._an = null; } } }, {threshold: .15});
function ciz(svg, imza) {
  if (reduce || GORU[svg.id] === imza) return; const D = 900, an = [], ek = (el, kf, o) => { const a = el.animate(kf, {fill: 'backwards', ...o}); a.pause(); an.push(a); return a; }, sonda = (el, d = D * .85) => ek(el, [{opacity: 0}, {opacity: 1}], {duration: 380, delay: d}), W = svg.clientWidth || 1;
  for (const p of svg.querySelectorAll('path')) {
    if (p.hasAttribute('filter') || p.hasAttribute('stroke-dasharray') || p.getAttribute('fill') !== 'none') sonda(p);
    else { p.setAttribute('pathLength', 1); ek(p, [{strokeDasharray: '1 1', strokeDashoffset: 1}, {strokeDasharray: '1 1', strokeDashoffset: 0}], {duration: D, easing: 'cubic-bezier(.45,.05,.3,1)'}).onfinish = () => p.removeAttribute('pathLength'); }
  }
  const N = [...svg.querySelectorAll('circle')].filter(c => !c.closest('.cur')); if (N.length < 150) for (const c of N) sonda(c, D * .85 * (+c.getAttribute('cx') / W || 0));
  const B = svg.querySelectorAll('g[mask] rect'); B.forEach((b, i) => { b.style.transformBox = 'fill-box'; b.style.transformOrigin = '50% 100%'; ek(b, [{transform: 'scaleY(0)'}, {transform: 'none'}], {duration: 520, delay: i * Math.min(38, 480 / B.length), easing: 'cubic-bezier(.2,.9,.3,1)'}); });
  svg._an = an; svg._imza = imza; cizGoz.observe(svg);
}
// Seçim kayarak gelir: çizgi ve zemin eski yerinden yeni yerine yürür
const kay = (el, dx, k, ...ps) => { if (!reduce && el && (dx || k !== 1)) for (const pseudoElement of ps) el.animate([{transform: 'translateX(' + dx + 'px) scaleX(' + k + ')'}, {transform: 'none'}], {duration: 420, easing: YAY, pseudoElement}); };
document.addEventListener('click', e => {
  const b = e.target.closest('.seg button'), seg = b && b.closest('.seg'), a = seg && seg.querySelector('[aria-pressed=true]'); if (!a || reduce) return; const o = a.getBoundingClientRect();
  requestAnimationFrame(() => { const y = (seg.isConnected ? seg : $(seg.id))?.querySelector('[aria-pressed=true]'); if (!y) return; const n = y.getBoundingClientRect(); if (n.width && Math.abs(n.top - o.top) < 4) kay(y, o.left + o.width / 2 - n.left - n.width / 2, o.width / n.width, '::before', '::after'); });
}, true);

/* ---------- gezinme ---------- */
const TABS = ['karakter', 'antrenor', 'kosular', 'ruzgar', 'analiz'];
// Her sekme (ve koşu listesi) kendi kaydırma yerini hatırlar; geçişte bölüm, sekmenin yönünden kayarak gelir
const SCR = {}; let curKey = null;
function route() {
  const h = location.hash.slice(1); if (KUR.rota(h)) return; const run = /^kosu\/(\w+)$/.exec(h), id = run ? 'kosular' : TABS.includes(h) || h === 'ayarlar' || h === 'defter' && S.ekip ? h : 'karakter', key = run ? h : id;
  if (curKey) SCR[curKey] = scrollY;
  const prev = curKey ? TABS.indexOf(curKey.startsWith('kosu/') ? 'kosular' : curKey) : -1, nxt = TABS.indexOf(id);
  for (const s of document.querySelectorAll('main section')) { s.hidden = s.id !== id; s.classList.remove('in-l', 'in-r'); }
  if (curKey && key !== curKey && !reduce) { const sec = $(id); void sec.offsetWidth; sec.classList.add(run || id === 'defter' || nxt > prev && curKey !== 'defter' ? 'in-r' : 'in-l'); }
  curKey = key; document.body.classList.toggle('sahnede', id === 'karakter' || id === 'antrenor');
  const n0 = document.querySelector('nav.tabs [aria-current]');
  for (const a of document.querySelectorAll('nav.tabs a, #gear')) a.getAttribute('href') === '#' + (id === 'defter' ? 'antrenor' : id) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  const n1 = document.querySelector('nav.tabs [aria-current]'); if (n0 && n1 && n0 !== n1) kay(n1, n0.offsetLeft - n1.offsetLeft, 1, '::before');
  $('runList').hidden = !!run; $('runDet').hidden = !run;
  if (run) { RD = null; renderRun(run[1]); scrollTo(0, 0); return; }
  if (id === 'defter') { DFO.ilk = 1; DFO.sil = new Map(); DFO.ac = null; } render(); kaydi(); const to = GOTO && $(GOTO); GOTO = null;
  if (to && to.tagName === 'DETAILS') to.open = true;
  if (to && !to.hidden) to.scrollIntoView({block: 'start'}); else scrollTo(0, SCR[key] || 0);
}
addEventListener('hashchange', route);
// 5.1 Analiz beş alt sayfa; seçilen hatırlanır. Gizli alt sayfadaki grafikler açılınca ResizeObserver'la çizilir.
function anShow(id) {
  if (!$(id)) id = 'anModel';
  for (const d of document.querySelectorAll('.anp')) d.hidden = d.id !== id;
  for (const b of document.querySelectorAll('#anSeg button')) b.setAttribute('aria-pressed', b.dataset.p === id);
  LS.set('kl.an', id); canli($(id), id);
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
  ekip: ['Antrenör ekibi', 'Beş antrenör her gün kendi alanına bakar: Hypnos uykuna, Maat gecelik HRV\'ne ve dinlenik nabzına, Atlas yüküne, Eir yazdıklarına, Atalanta nabzının tempona göre değişimine. Her biri bulduğu şeye 10 üzerinden önem verir. Kheiron bunları, haftanı ve hedefini birlikte tartıp bugünkü koşuya karar verir.', 'Önem arttıkça adım büyür: önce nabza göre koş, sonra kısalt, sonra başka güne al, en son dinlen.\nİyi HRV kötü uykunun uyarısını hafifletir ama silmez. Yorgunluk, ağrı ve hastalık hiçbir ölçümle hafiflemez.\nHangi işaretin önemli olduğu araştırmalardan gelir (Craven 2022; Nuuttila 2022; Frandsen 2025); puanların kendisi K.A.U\'nun seçimidir.'],
  rec: ['Toparlanma', 'Vücudunun son koşulardan sonra ne kadar dinlendiği. Üç göstergeye bakılır: uyku, dinlenik nabız ve HRV. Üçü de saatinden gelir. Saatinin paylaşmadığını uygulama hesaba katmaz; HRV\'yi istersen sabah kendin girersin.\n\nBir gösterge zayıfsa uyarı verilir; ikisi birden zayıfsa günün kalite ya da uzun koşusu kolaya çevrilir.\n\nSaat dinlenik nabzı gün boyu, hareketsiz anlarda ölçer ve değer gün içinde değişir. Kartta bugünün şu ana kadarki değeri görünür.\n\nGece yarısından sonra hâlâ uyanıksan biten günün son değeri kalır; saatin yeni gün için ölçtüğü değer uykudan sonra kullanılır. Saat yatış saatini göndermiyor: uygulama uyanık olduğunu gece boyunca kullanılmasından anlar, anlayamazsa gün 04:00\'te değişir.', 'Dinlenik nabız iki durumda zayıf sayılır: tek günde normalinden (son 60 gün, son hafta hariç) 5 atım ya da günlük oynamanın 1,5 katı kadar yüksekse, ya da 7 günlük ortalaması normal aralığın üstündeyse.\n\nUyku, son gece ya da son 7 gecenin ortalaması 6 saatin altındaysa zayıf sayılır.\n\nHRV, normalinin 1 standart sapma altındaysa zayıf sayılır; dinlenik nabız da yüksekse normal aralığın altında olması yeter. Son 7 gecenin ortalaması normal aralığın altındaysa sert antrenman tek başına bu yüzden de önerilmez (Javaloyes 2019).\n\nİki sert seans arasına her durumda en az 72 saat konur.\n\nGün sonu tahmini: öğlenki dinlenik nabız akşama kadar çok değişebilir. Bu yüzden geçmiş günlerde aynı saatte okunan değerler o günlerin son değerleriyle karşılaştırılır ve bugünün gün sonu tahmini hesaba girer. Bunun için bir haftalık okuma gerekir. O zamana kadar yüksek bir ara değer, ancak o sabahki HRV de normal aralığın altındaysa zayıf gösterge sayılır.\n\nSebep cümlesi verinden gelir: son sert koşu ve böyle koşulardan sonraki olağan sapman, koşunun bitiş saati (Leota 2025), son gecelerin uykusu (bir deneyde 6 saatten az uyuyanlar aynı virüsle karşılaşınca 7 saatten çok uyuyanlardan belirgin daha sık soğuk algınlığı geçirdi; Prather 2015), koşu yükündeki ani artış (Schwellnus 2016) ve son üç gündeki uzun ağır koşular. Soğuk ve yağmurlu koşu en sonda gelir: üşümenin soğuk algınlığı belirtilerini artırdığını 180 kişilik tek bir deney gösterdi (Johnson 2005), soğuğun bağışıklığı zayıflattığı ise gösterilemedi. Bunlar olasılıktır, teşhis değildir.'],
  w_rhr: ['Dinlenik nabız', 'Hareketsiz dururken dakikada kaç kez attığı kalbinin. Saat bunu gün boyu ölçer ve değer gün içinde değişir; geçmiş günlerin noktaları o günün son değeridir. Gece yarısından sonra uyanıkken ölçülen değer yeni güne yazılmaz. Normalinden yüksek olması yorgunluğun, az uykunun ya da başlayan bir hastalığın işareti olabilir. Günden güne 3–5 atım oynaması olağandır (Buchheit 2014); bu yüzden tek günden çok 7 günlük ortalamaya bakılır.', 'Normalin: son 60 günün ortalaması. Son hafta katılmaz (Plews 2012\'nin HRV için önerdiği gibi).\nNormal aralık: normalinin 0,75 standart sapma altı ve üstü, en az 2 atım. Bu, 7 günlük ortalamanın standart hatasının yaklaşık iki katıdır.\n7 günlük ortalama bu aralığın üstüne çıkınca uyarı verilir.'],
  w_hrv: ['HRV', 'HRV (kalp hızı değişkenliği), ardışık kalp atımları arasındaki sürenin ne kadar oynadığıdır; birimi milisaniye. Uykuda yüksek olması vücudunun dinlendiğini gösterir. Saatin bunu gece boyunca ölçer. Değer kendiliğinden gelir ya da, Huawei ve Samsung gibi HRV\'yi başka uygulamalarla paylaşmayan markalarda, sabah sen girersin. HRV kişiden kişiye çok değişir: başkasıyla değil, yalnız kendi normalinle karşılaştırılır. Geç yemek, stres ya da kısa uyku tek gecenin değerini çok oynatır; karar bu yüzden son 7 gecenin ortalamasıyla verilir. Bu ortalama normal aralığının altına inince sert antrenman yerine kolay koşu önerilir. Böyle çalışan koşucular plana bağlı kalanlardan daha çok gelişti (Kiviniemi 2007; Javaloyes 2019; Nuuttila 2022).', 'Hesaplar değerlerin logaritmasıyla yapılır, çünkü HRV değerleri yukarı doğru çarpık dağılır (Plews 2012).\nNormalin: 8 ile 60 gün öncesi arasındaki gecelerin ortalaması. En az 14 gece gerekir.\nNormal aralık: normalinin 0,5 standart sapma altı ve üstü, yani anlamlı sayılan en küçük değişim (Plews 2012; Vesterinen 2016).\nHaftalık ortalama: son 7 gece; en az 3 gece yeter (Plews 2014).\nTek gece normalinin 1 standart sapma altındaysa uyarı verilir ama plan tek başına bu yüzden değişmez (Kiviniemi 2007).\nOynama: son 7 gecenin standart sapmasının ortalamasına oranı. Ortalama düşerken oynamanın artması yorgunluğun erken işaretidir (Plews 2012; Flatt ve Esco 2016).\nHRV düşerken dinlenik nabız yükseliyorsa iki gösterge aynı şeyi söylüyor demektir (Buchheit 2014).'],
  w_hrvt: ['HRV haftalık ve aylık', 'Her satır bir haftayı ya da ayı özetler: gecelerin ortalaması, en düşük ve en yüksek gece, gecelerin birbirinden ne kadar farklı olduğu. Haftaların yanında o hafta koştuğun kilometre de yazar; çok koştuğun haftalarda HRV\'nin nasıl değiştiğini yan yana görürsün.', 'Ortalama: gecelerin geometrik ortalaması. Böylece çok yüksek tek bir gece ortalamayı şişirmez.\nOynama: gecelerin standart sapmasının ortalamasına oranı, logaritmayla. Yalnız kendi geçmişinle karşılaştırılır (Plews 2012).'],
  w_hrvr: ['Koşudan sonra HRV', 'Koşudan sonraki sabahlarda HRV\'nin ne kadar düştüğü ve kaç günde normaline döndüğü, kendi verinden. Koşuların yüküne göre sert ve hafif diye ikiye ayrılır. "Koşu sabahı", koşudan önceki gecenin değeridir ve karşılaştırma için durur. Sert bir antrenmandan sonra HRV genelde 24–48 saatte toparlanır (Stanley 2013).', 'Her sabah, o koşudan önceki 4 haftanın dinlenmiş gecelerinin ortalamasıyla karşılaştırılır.\nİki gün içinde yeniden koştuğun koşular sonucu karıştırmasın diye sayılmaz.\nKırmızı değer, %95 güven aralığı tümüyle sıfırın altında kalan, yani düşüşün tesadüf olmadığı sabahtır.'],
  w_resp: ['Koşudan sonra nabız', 'Koşudan sonraki sabahlarda dinlenik nabzının ne kadar yükseldiği ve kaç günde normaline döndüğü, kendi verinden. Koşuların yüküne göre sert ve hafif diye ikiye ayrılır. Sert bir antrenmandan sonra vücut genelde 24–48 saatte toparlanır (Stanley 2013).', 'Her sabahın dinlenik nabzı, o koşudan önceki 28 günün ortancasıyla karşılaştırılır ve farkların ortalaması alınır.\nKırmızı değer, %95 güven aralığı tümüyle sıfırın üstünde kalan, yani yükselişin tesadüf olmadığı sabahtır.'],
  w_sleep: ['Uyku', 'Saatinin ölçtüğü uyku süresi. Yetişkinler için önerilen süre en az 7 saattir (Watson 2015). Bir deneyde iki hafta boyunca gecede 6 saat uyuyanların dikkati, iki gece hiç uyumayanlar kadar bozuldu (Van Dongen 2003). 8 saatten az uyuyan genç sporcularda sakatlık 1,7 kat sık görüldü (Milewski 2014). Bilek saatleri uykuyu genelde olduğundan uzun gösterir: 18 cihazın ortalaması 19 dakika fazlaydı, bir Huawei saatinde uyku kliniğine başvuranlarda fark yarım saate yakındı. Bu yüzden tek gecenin değerinden çok gidişata güven.', ''],
  w_debt: ['Uyku borcu', 'Uyuyamadığın saatler birikir ve tek bir uzun gecede kapanmaz. Uyku borcu bu birikimi saat olarak gösterir: 8 saatin altında kalan her gece borcu artırır, üstündeki azaltır, eski gecelerin etkisi bir hafta içinde söner. Hep 7 saat uyuyanın borcu 7,5 saatte durur; düşük borcun sınırı budur. Hep 6 saat uyuyanınki 15 saatte durur; yüksek borcun sınırı da budur. İhtiyaç kişiden kişiye değişir: genç erkeklerde en uygun süre 7,3 ile 9,3 saat arasında bulundu ve bir saatlik eksiğin kapanması dört gün sürdü (Kitamura 2016).', 'Bugünkü borç = dünkü borç × e^(−1/7) + (8 − uyku süresi)\n\nHesap, uykusuzluğun dikkati nasıl bozduğunu öngören Birleşik Performans Modeli\'nden gelir (Rajdev 2013; Ramakrishnan 2016); 14 farklı uyku düzeninde sınanmıştır. Model dikkat için kuruldu, koşu performansını doğrudan ölçmez. Sınırların dayanağı: önerilen en az süre (Watson 2015) ve 6 saatlik gecelerin etkisi (Van Dongen 2003).'],
  w_reg: ['Uyku düzeni', 'Uyku süren geceden geceye ne kadar değişiyor? Sayı küçükse uykun düzenlidir. Yaşlı yetişkinleri beş yıl izleyen bir çalışmada, süresi 120 dakikadan çok oynayanların kalp hastalığı riski 60 dakikadan az oynayanların iki katından fazlaydı (Huang 2020). Bu bir birliktelik; düzensizliğin hastalığa yol açtığı kanıtlanmadı. Hafta içi eksik uyuyanların hafta sonu bir iki saat fazla uyumasının yararlı olabileceği konusunda uzmanlar hemfikir (Sletten 2023). Saatin yatış ve kalkış saatini göndermediği için düzen yalnız süreden ölçülür.', 'Uyku düzeni = son 60 gecenin uyku süresinin standart sapması\nBirkaç haftalık veri yetmez; güvenilir bir sayı için en az 41 gece gerekir (WHOOP 2026).'],
  w_late: ['Koşunun saati ve uykun', 'Akşam koşun ne kadar geç biterse o gece ne kadar uyuyorsun? Bu kart soruyu kendi gecelerinle yanıtlar. Yaklaşık 15 bin kişinin dört milyon gecesinde, akşam egzersizi geç saate kaldıkça ve ağırlaştıkça uyku daha geç başladı ve kısaldı. Yatmaya dört saatten fazla kala bitenlerde etki görülmedi (Leota 2025). Hafif akşam egzersizi uykuyu genelde bozmaz (Stutz 2019).', 'Her koşu gecesinin uykusu, yakın tarihlerdeki koşusuz gecelerin ortalamasıyla karşılaştırılır.\nUykudaki fark = b₁ × koşunun bitiş saati + b₂ × koşunun yükü'],
  w_dose: ['Uyku ve dinlenik nabız', 'Az uyuduğun gecenin ertesinde dinlenik nabzın yükseliyor mu? Kart, bir saat eksik uykunun sende kaç atıma denk geldiğini gösterir. Bir deneyde beş gece 5 saat uyuyan erkeklerin gündüz nabzı, iki uzun geceden sonra bile başlangıcın 5,5 atım üstündeydi (Reichenberger 2023). Geç yemek ve stres de nabzı yükseltir; bu yüzden sonuç uykunun tek sebep olduğunu göstermez.', 'Her günün nabzı ve uykusu, kendi yakın dönem ortalamasından farkıyla alınır. Karttaki sayı, bu iki fark arasındaki ilişkinin eğimidir.'],
  w_perf: ['Uyku ve nabız koşuna yansıyor mu?', 'Az uyuduğunda ya da dinlenik nabzın yüksekken aynı tempoda koşu nabzın da yükseliyor mu? Uykusuzluktan sonra aynı tempo daha ağır gelir (Fullagar 2015); bu kart bunun sende ne kadar olduğunu gösterir. "Belirgin ilişki yok" yazıyorsa verin bir etki göstermiyor demektir. "Beklenenin tersi" yazıyorsa, örneğin çok uyuduğunda nabzın yüksek çıkmışsa, bunun uykudan değil başka bir etkenden geldiği düşünülür ve antrenör bu sonucu kullanmaz.', 'Her koşunun nabzı, kişisel modelin o hız ve sıcaklık için beklediği nabızla karşılaştırılır.\nFormunun aylar içindeki değişimi karışmasın diye, 45 gün öncesinden 45 gün sonrasına kadarki koşuların ortalama farkı çıkarılır.\nKalan fark; önceki gecenin uykusu, o sabahki dinlenik nabız ve HRV\'nin normalinden farkıyla karşılaştırılır (Pearson bağıntısı, Fisher\'in %95 güven aralığı).\nAralık sıfırı içeriyorsa sonuç "belirgin ilişki yok" olur.'],
  fiber: ['Lif eğilimi', 'Koşuların kaslarını hangi yöne geliştiriyor: uzun süre yorulmamaya mı, kısa ve güçlü olmaya mı? Kolay ve uzun koşu kasları dayanıklılığa (tip I lif), tempo koşuları ve daha hızlısı güce ve hıza (tip II lif) iter. Kas lifi tipini gerçekten ölçmek için biyopsi gerekir; bu yüzden buradaki değer bir ölçüm değil, son koşularından çıkarılan bir eğilimdir. Yarış hızında koşuların varsa, mesafe uzadıkça ne kadar yavaşladığın da hesaba katılır: uzun mesafede hızını çok kaybeden koşucu güç tarafına yakındır.', 'eğilim = 0,8 × (orta payı ÷ 2 + sert payı − 0,1) ÷ 0,5 + 0,2 × (mesafe iki katına çıkınca VDOT kaybı ÷ 3)\n0: tümüyle dayanıklılık yönü, 1: tümüyle güç yönü'],
  iv: ['İnterval', 'Hızlı tekrarlar ve aralarından oluşan koşuların ayrıntısı. Aranın yürüyüş mü koşu mu olduğu adım sayından anlaşılır: dakikada 140 adımın altı yürüyüştür (Chase 2023). Nabız tempoyu geriden izler; arada yavaşladığında nabzın hâlâ yüksektir. Bu yüzden interval koşularının ortalaması nabız modeline, kolay koşu tempona, nabız kaymana ve eşik nabzı hesabına girmez.', 'Koşunun interval sayılması için hızlı bölümler yavaşlardan en az %15 hızlı olmalı ve en az üç kez gelmeli; uzun ve birbirine eşit iki tekrar da yeter.\nHer tekrarda nabzın kolay sınırını geçmesi gerekir. Böylece yavaş koşudaki yürüyüş molaları ve yokuşlar tekrar sayılmaz.\nAradaki nabız, kişisel modelinin aynı tempo için beklediği nabızla karşılaştırılır:\nbeklenen nabız = a + b × aradaki hız'],
  guc: ['Koşu gücü', 'Koşarken ürettiğin gücün tahmini, watt olarak. Hızlandıkça, yokuş çıktıkça ve kilon arttıkça yükselir. Yokuşlu bir koşuda tempo düşse bile ne kadar çalıştığını gösterir. Saatin gücü kendisi ölçüyorsa o değer yazar; ölçmüyorsa değer hız, yükselti ve kilondan hesaplanır. Ayak sensörleri ve saatler gücü kendi yöntemleriyle bulur, bu yüzden onların sayısıyla karşılaştırma, kendi koşularını birbiriyle karşılaştır. Rüzgâr hesaba katılmaz.', 'güç = kilo × hız × 0,25 × (düz yolun enerji maliyeti + yokuşun farkı) + hava direnci\nDüz yol: kilogram başına metrede 3,8 joule. 0,25, harcanan enerjinin harekete dönen payıdır.\nYokuşun farkı: Minetti 2002, eğim 100 metrelik bölümden okunur.\nEşik gücü: aynı hesap, eşik temponla düz yolda.'],
  gucz: ['Bölgelere göre gücün', 'Nabzın bir bölgenin ortasındayken düz yolda kaç watt ürettiğin. Yandaki "Aynı tempoda nabzın" kartı temponu sabit tutup nabzına bakar; bu kart nabzını sabit tutup gücüne bakar. Aynı nabızda daha çok watt üretiyorsan gelişmişsin demektir. Koşu sayfasındaki güç de bu değerlerle okunur: 250 watt, Z2 gücün 240 ise kolay, 200 ise zor bir koşudur.', 'hız = (nabız − a) ÷ b   (her ayın sonundaki kişisel nabız modeli)\ngüç = koşu gücündeki hesap, düz yolda ve bugünkü kilonla'],
  rekor: ['Rekorların arasındaki yeri', 'Bu koşunun içindeki en hızlı 1K, 5K ve öteki mesafeler, bütün koşularındaki aynı mesafeyle sıralanır. Koşu o mesafeden uzun olabilir; en hızlı kesintisiz bölümü sayılır ve duraklamalar süreye girer. Sıra bugüne göredir: daha sonra daha hızlı koştuysan eski bir rekorun sırası geriler.'],
  drift: ['Nabız kayması', 'Koşunun ikinci yarısında nabzının, sebepleri ayrılınca geriye kalan artışı. Nabız yalnız yorulduğun için yükselmez: hızlanınca, yokuş çıkınca, rüzgâr karşına geçince ve hava sıcakken de yükselir. Önce bunların payı ayrılır. Kalan artış, koştuğun sürenin seni ne kadar zorladığını gösterir.\n%3\'ün altı o süreyi rahat taşıdığını, %5 ve üstü zorlandığını gösterir; bu sınırlar yaygın bir alışkanlıktan gelir, kesin değildir. Hava 28 derece ve üstündeyse tek koşudan karar verilmez. En az 40 dakikalık, iki yarısı birbirine yakın tempoda geçen koşulardan hesaplanır.\nKarakter sayfasında Ortalama seçiliyken son 180 günün ortancasını, Son koşu seçiliyken o koşunun kaymasını görürsün.', 'İlk 10 dakika, duruşlar, yürüyüş ve dik yokuşlar çıkarılır, kalan bölüm ikiye bölünür.\nkalan = nabız artışı − tempo − yokuş − rüzgâr − sıcak\nkayma = kalan ÷ ilk yarının nabzı\nTempo ve yokuş: saniyede 1 metre hızlanmanın sende kaç atım ettiği kendi koşularından bulunur; bulunamıyorsa 24 alınır (Hunt 2015).\nRüzgâr: rüzgâra karşı harcanan güç, durgun havada hangi hıza denk? Hesap araştırmadaki değerle başlar, koşuların biriktikçe sana göre değişir (Davies 1980). Çubuğun soluk bölümü, açık arazide en çok ne kadar olabileceğini gösterir.\nSıcak: en az 20 koşundan, nabzının havayla birlikte ne kadar arttığına bakılır. Veri yetmiyorsa bu satır görünmez.'],
  cad: ['Kadans', 'Dakikada attığın adım sayısı. Ortalama seçiliyken son 20 koşunun ortancasını, Son koşu seçiliyken o koşudaki adım sayını görürsün. Karakterdeki koşucu da bu hızda adım atar.', 'adım boyu = hız ÷ dakikadaki adım sayısı\nKayıt yalnız bir bacağın adımlarını sayıyorsa uygulama bunu ikiyle çarpar.'],
  gap: ['Ara', 'Son koşundan bu yana geçen gün. Son koşu seçiliyken o koşudan önce verdiğin ara. Birkaç günlük ara dinlendirir; uzadıkça önce kan plazması azalır, iki haftadan sonra VO2max düşmeye başlar. Ara 4 günü geçince karakterin rengi yavaş yavaş solar.', 'solma = (gün sayısı − 3) ÷ 25, en çok %70'],
  note: ['Antrenörün notu', 'Yapay zekâ kullanılmaz. Uygulama verinden 20 kadar konu çıkarır: son koşu, ara, yoğunluk, sıklık, yük, gelişim, nabız kayması, rekor, hedef, uyku, dinlenik nabız ve ötekiler. Her konu önemine ve ne kadar emin olunduğuna göre puanlanır; en önemli ikisi bir antrenörün konuşacağı sırayla (ne gördü, neden, ne yapmalı) cümleye dökülür. Son günlerde konuşulan konular geri plana düşer. Verilen tavsiyeye uyup uymadığın ertesi gün konuşulur. Notta anlatılan konu aşağıdaki gözlemlerde tekrarlanmaz. Emin olunmayan konularda antrenör "bence" ya da "galiba" der.', ''],
  abil: ['Yetenekler', 'Koşularında düzenli gösterdiğin özellikler: yokuşta iyi olmak, sıcağa dayanmak, sonu hızlı bitirmek gibi. Yetenek dağıtılmaz, verinden ortaya çıkar. Bir yeteneğe bakılması için ona uygun en az 10 koşun olmalı. Kartta en yüksek seviyeli 3 yeteneğin durur; hepsi Yetenek kitabındadır. Kitaptaki Kurallar bölümü her sınırın nereden geldiğini yazar: bilimsel bir makaleden, antrenörlükte yaygın bir kuraldan, kendi geçmişinden ya da oyun tasarımından.', 'Yetenek, son 10 uygun koşunun en az 7\'sinde sınır geçilince ya da art arda yeterince koşuda geçilince açılır.'],
  cls: ['Yaşına göre derecen', 'Son 12 ayın en iyi 5K, 10K ve yarı maraton sürelerin, senin yaşın ve cinsiyetin için o mesafedeki dünya düzeyi süreyle karşılaştırılır. Yüzde 100, dünyanın en iyisi demektir. Büyük yarışları bitiren ortalama erkek %40–50 arasında, yani D\'dedir. Sürat, 1 mil ya da 5K sürenden; Dayanıklılık, yarı maraton sürenden (yoksa 15K–20K, o da yoksa 10K) gelir. Aerobik motor, VDOT\'unu aynı yaştaki insanların laboratuvar ölçümleriyle karşılaştırır; VDOT ölçüm değil tahmin olduğu için yaklaşıktır.', 'yaş derecesi = yaşına, cinsiyetine ve mesafeye göre dünya düzeyi süre ÷ senin süren × 100\nTablolar: WMA yaş derecesi, yolda koşulan mesafeler (Alan Jones 2025). %60, %70, %80 ve %90 WMA\'nın resmi basamaklarıdır (yerel, bölgesel, ulusal ve dünya klasmanı). C, D, E ve F aynı 10 puanlık adımla aşağı uzatılmıştır.\nAerobik motor: FRIEND laboratuvar tablosu (Kaminsky 2015).'],
  ovr: ['Genel puan', 'Altı statının ortalaması. Aerobik motor, eşik, sürat ve verimlilik, dünyanın en iyi koşucularına ne kadar yakın olduğunu gösterir: 50 puan, onların yarı hızında koştuğun anlamına gelir. Dayanıklılık ve kondisyona ne kadar koştuğun da girer. Böylece yeni başlayan da ilk günden puan alır, çok iyi bir koşucu da hangi yanının geride kaldığını görür.', 'genel puan = altı statın toplamı ÷ 6\nPuanlar ve harfler herkes için aynıdır, yaşa ve cinsiyete göre değişmez.\nHarf puandan gelir: E 30, D 40, C 50, B 60, A 70, S 80, S+ 90 puanda başlar. 30\'un altı F\'dir. Bu basamaklar oyun kuralıdır.'],
  lvl: ['Seviye', ''], // penceresi lvlSheet'te
  aero: ['Aerobik motor', 'Vücudunun oksijeni koşuya çevirme gücü. VO2max\'ın koşudaki karşılığı olan VDOT ile ölçülür ve 1 milden uzun en iyi eforundan hesaplanır (Daniels). Dört aydan eski eforun payı her hafta biraz azalır.', 'puan = dünya düzeyi 10K süresi ÷ VDOT\'unun verdiği 10K süresi × 100'],
  thr: ['Eşik', 'Uzun süre taşıyabildiğin en hızlı tempo, burada tam bir saatlik tempo olarak ölçülür. Kısa eforların iyiyken mesafe uzayınca çok yavaşlıyorsan bu puan süratinin altında kalır. Yarış hızında iki farklı mesafen yoksa çoğu koşucudaki yavaşlama kabul edilir ve puan süratine yakın çıkar.', 'puan = bir saat taşıyabileceğin hız ÷ dünya düzeyi × 100'],
  end: ['Dayanıklılık', 'İki şeyin ortalaması: en uzun koşun ve maraton gibi çok uzun bir mesafede hızını ne kadar koruyabileceğin. En uzun koşu 8 hafta tam sayılır, sonraki 8 haftada payı yavaş yavaş biter. İkincisi yarış hızında koştuğun eforlardan hesaplanır. Böyle eforun azken çoğu koşucuda beklenen değere yakın tutulur, sen koştukça kendi değerine yaklaşır.', 'uzun koşu puanı = √(en uzun koşun ÷ 35 km) × 100\nKarekök yüzünden ilk kilometreler çok, sonrakiler az kazandırır; bu bir oyun kuralıdır.\nmaraton puanı = dünya düzeyi maraton süresi ÷ eforlarından hesaplanan süren × 100'],
  spd: ['Sürat', 'En hızlı 5K\'n. 3K ya da 2 mil eforun daha iyi bir 5K süresine denk geliyorsa o kullanılır (Daniels tablosu). Dört aydan eski eforun payı her hafta biraz azalır.', 'puan = dünya düzeyi 5K süresi ÷ senin 5K süren × 100'],
  eco: ['Verimlilik', 'Aynı zorlukta koşarken ne kadar hızlısın? Büyük kalp az atar, küçük kalp çok atar; ikisi de aynı işi yapabilir. Bu yüzden atım saymak yerine nabız aralığının ne kadarını kullandığına bakılır (Karvonen yöntemi): dinlenik nabzınla maksimum nabzın arasının dörtte üçündeki hızın kişisel nabız modelinden okunur. Böylece hem kendi geçmişinle hem başkalarıyla karşılaştırılabilir.', 'nabız = dinlenik nabız + 0,75 × (maksimum nabız − dinlenik nabız)\nhız = (nabız − a) ÷ b   (modelde nabız = a + b × hız)\nPuan: hızın ÷ dünya düzeyindeki koşucunun aynı nabız payındaki hızı × 100\nDünya düzeyi: 28 yaşındaki erkek için WMA 10K süresinin VDOT karşılığı (Daniels). Nabız payı oksijen payına koşu bandı ölçümüyle çevrilir (Swain 1998, 50 kişi).\nDörtte üç, birinci eşiğin ortalama yerine yakındır: 165 amatör koşucuda %73 (Nuuttila 2025).\nEşik nabzı antrenman bölgelerin için kullanılır, burada kullanılmaz: aralıktaki yeri kişiden kişiye değişir ve uygulama onu zaten temponla birlikte hesaplar.\nUzun koşularda nabız kendiliğinden yükseldiği için sonuç gerçeğinden biraz düşük çıkabilir.'],
  fit: ['Kondisyon', 'Son altı haftada düzenli olarak ne kadar antrenman yaptığın. Düzenli koştukça yükselir, ara verince yavaşça düşer. Antrenman programlarında adı CTL\'dir (Coggan).', 'kondisyon = günlük antrenman yükünün 42 günlük üstel ortalaması\nantrenman yükü: eşik nabzında 1 saat koşmak 100 sayılır\npuan = √(kondisyon ÷ 120) × 100\n120, dünya düzeyinde bir maratoncunun yaklaşık yüküdür. Karekök yüzünden ilk haftalar çok, sonrakiler az kazandırır; bu bir oyun kuralıdır.'],
  vdot: ['VO2max (VDOT)', 'Koşu gücünün tek sayıyla özeti. Bir eforun mesafesi ve süresinden, Jack Daniels\'ın formülüyle hesaplanan VO2max karşılığıdır (kilogram başına dakikada mililitre oksijen). Laboratuvarda ölçülen VO2max\'tan biraz farklı çıkabilir, çünkü koşu ekonomini de içerir.', 'VO2 = −4,60 + 0,182258·v + 0,000104·v²   (v: dakikada metre)\n%VO2max = 0,8 + 0,1894·e^(−0,0128·t) + 0,2990·e^(−0,1933·t)   (t: dakika)\nVDOT = VO2 ÷ %VO2max'],
  tpace: ['Eşik temposu', 'Uzun süre taşıyabildiğin en hızlı tempo. Bundan hızlısında laktat kanda birikmeye başlar ve kısa sürede yavaşlamak zorunda kalırsın. İyi antrenmanlı koşucular bu tempoyu yaklaşık bir saat tutabilir.', 'eşik hızı = VDOT\'unun %88\'ine denk gelen hız'],
  lthr: ['Eşik nabzı', 'Eşik tempondaki nabzın. Nabız bölgelerin ve antrenman yükün bu sayıya göre hesaplanır.', 'En çok iki yöntemin ortalaması alınır:\n1. Kişisel nabız modelinin eşik temposu için beklediği nabız.\n2. En az 30 dakikalık sert bir koşunun 10. ile 30. dakikası arasındaki ortalama nabız (Friel). Böyle bir koşu yoksa en sert 25–70 dakikalık koşunun ortalama nabzı kullanılır.'],
  hrmax: ['Maksimum nabız', 'Son bir yılda göğüs bandının kaydettiği en yüksek nabız. Yanlışsa Ayarlar\'dan (sağ üstteki dişli) kendin yazabilirsin.', ''],
  form: ['Form', 'Dinç misin, yorgun musun? Kondisyon son altı haftanın, yorgunluk son bir haftanın antrenman yükünü gösterir; form ikisinin farkıdır. Eksideyse son hafta alıştığından çok yüklendin ve yorgunsun, artıdaysa dinlenmişsin (Coggan). Koşun eklenince Form hemen düşer, çünkü yorgunluk o koşuyla bir anda artar. Sonra saat saat geri yükselir: yorgunluk bir haftada yaklaşık üçte birine iner, kondisyon çok daha yavaş azalır. Bu sayı yalnız koşularının süresinden ve nabzından hesaplanır, hissettiklerini bilmez. Grafikte her nokta bir haftanın ortalamasıdır, en sağdaki nokta şu anı gösterir.', 'form = kondisyon (42 günlük ortalama yük) − yorgunluk (7 günlük ortalama yük)'],
  trimp: ['Antrenman yükü (TRIMP)', 'Bir koşunun vücudunu ne kadar yorduğu: ne kadar uzun ve nabzın ne kadar yüksekse yük o kadar büyüktür. Nabız yükseldikçe her dakika daha ağır sayılır. Koşunun nabız kaydı varsa 30 saniyelik parçalar tek tek hesaplanıp toplanır; yalnız ortalama nabza bakmak tekrarlı koşuların yükünü az gösterirdi.', 'Banister\'ın formülü:\nTRIMP = dakika × y × 0,64 × e^(1,92 × y)   (kadınlarda 0,86 ve 1,67)\ny = (nabız − dinlenik nabız) ÷ (maksimum nabız − dinlenik nabız)'],
  pir: ['Antrenman piramidi', 'Koşularının seni hangi yönde geliştirdiğini gösterir. En altta uzun süre koşabilmeni sağlayan aerobik taban var. Üstünde tempo ve eşik, onun üstünde aerobik tavan, tepede de en yüksek hızların olduğu anaerobik tavan durur. Koşunun ortalamasına değil her saniyesine bakılır: bir interval koşusu birkaç kata birden yazılır, tekrarlardan sonra yüksek kalan nabız sayılmaz.\nÜstteki ince çizgi dengeli üçgendir. Çok çalışan kat çizginin dışına taşar, az çalışan içinde kalır. Üçgenin boyu haftada ne kadar koştuğunu gösterir. Koşmadığın günlerde eski koşuların payı azalır ve üçgen küçülür.\nDengeli şekil herkeste aynıdır ve sürenin yaklaşık dörtte üçünü tabana verir. Üst düzey dayanıklılık sporcuları da antrenmanlarının yaklaşık beşte dördünü kolay yapar (Seiler 2010), ama onlar haftada 10 ile 13 kez çalışır. Haftada birkaç kez koşan birinde tempo katının geniş olması olağandır, bu oranlar kesin bir hedef değildir.', 'Aerobik taban: nabız, eşik nabzının %90\'ının altında.\nTempo ve eşik: bunun üstü, eşik hızının biraz üstüne kadar.\nAerobik tavan: hız eşik hızının %5 üstünü geçer ya da nabız eşik nabzının belirgin üstüne çıkar.\nAnaerobik tavan: hız, VO2max hızının %5 üstünü geçer.\nDengeli pay: taban %76, tempo ve eşik %15, aerobik tavan %7, anaerobik tavan %2 (Filipas 2022). Son ikisinin kendi arasındaki bölüşümü bu uygulamanın seçimidir.\nBir koşunun payı 30 günde yaklaşık %30, 60 günde %50 azalır (Coyle 1984).\nTek koşu bir kata en çok 150, 60, 30 ve 10 dakika yazar.'],
  ef: ['Aerobik verimlilik', 'Her kalp atışında kaç metre yol aldığın. Benzer sertlikteki koşularında zamanla yükseliyorsa aynı nabızla daha hızlı koşuyorsun, yani kalbin ve kasların gelişiyor demektir. Sert koşuda kendiliğinden yükselir, kolay koşuda düşer. Kalbin büyüklüğüne de bağlı olduğu için başkasının değeriyle karşılaştırılmaz; onun için Karakter sekmesindeki Verimlilik statı var.', 'aerobik verimlilik = dakikada koştuğun metre ÷ ortalama nabız'],
  hrtr: ['Aynı tempoda nabzın', 'Aynı tempoda koşsaydın nabzın eskiden kaç olurdu, bugün kaç? Kart bu soruyu geçen her ay için kişisel nabız modeline sorar. Eski bir ayda aynı tempo için daha yüksek nabız görünüyorsa o günden bugüne gelişmişsin demektir. Koşu raporundaki "kişisel modelin beklediği nabız" da aynı modelden gelir. Karşılaştırılan tempolar bugün Z2, Z3 ve Z4\'ün ortasına denk gelen tempolardır; kart en çok koştuğun bölgeyle açılır. Yeterli koşu olmayan aylar boş kalır.', 'nabız = a + b × hız + c × sıcaklık\nModel her ayın sonunda, yalnız o tarihe kadarki koşularla (son 180 gün, azsa 365) yeniden kurulur ve hepsine aynı tempo sorulur.\nSıcaklık, koşularının ortanca sıcaklığında sabit tutulur; yoksa yaz ayları form kaybı gibi görünürdü. Sıcaklık kaydı az olan aylarda yalnız hız kullanılır.\nYöntem, form değişimi önceden bilinen deneme verisinde değişimi en çok 2 atım farkla buldu.'],
  zhr: ['Nabız bölgeleri', 'Eşik nabzına göre yedi bölge (Friel). Z1 ve Z2 kolay koşu, Z3 orta tempo, Z4 eşik temposu, Z5 daha hızlısıdır.', 'Eşik nabzının yüzdesi olarak:\nZ1 %85\'in altı · Z2 %85–89 · Z3 %90–94 · Z4 %95–99\nZ5a %100–102 · Z5b %103–106 · Z5c %107 ve üstü'],
  zpace: ['Tempo bölgeleri', 'Daniels\'ın VDOT\'una göre verdiği antrenman tempoları: kolay koşu, maraton, eşik, interval ve kısa hızlı tekrar.', 'VO2max\'ın yüzdesi olarak:\nKolay %59–74 · Maraton %75–84 · Eşik %83–88\nİnterval %95–100 · Tekrar %105–110'],
  pred: ['Yarış tahmini', 'Bugün yarışsan yaklaşık kaç dakikada bitirirsin? Tahmin Daniels tablosundan başlar ve senin uzun mesafede ne kadar yavaşladığına göre düzeltilir. Altındaki küçük aralık, geçmiş yarış tahminlerinin ne kadar şaştığını gösterir; yaklaşık üç yarıştan ikisi bu aralığa düşer. Kısa eforlardan yapılan maraton tahmini genelde fazla iyimserdir (Vickers ve Vertosick 2016). Bu yüzden aralık, en uzun sınanan mesafenin bir buçuk katından uzağı için gösterilmez.', 'VDOT(d) = VDOT₀ + eğim × ln(d ÷ d₀)\nEğim, yarış hızındaki eforlarında mesafe uzadıkça VDOT\'unun ne kadar düştüğüdür. Aralık için en az üç eforun sınanmış olması gerekir.'],
  m_reg: ['Nabız modeli', 'Uygulama, koştuğun hıza bakarak nabzının kaç olması gerektiğini kendi koşularından öğrenir. Buradaki sayı bu tahminin genelde kaç atım şaştığını gösterir: küçükse kolay koşu tempona, eşik nabzına ve koşu yorumlarına daha çok güvenebilirsin. 5 atımın altı iyi sayılır.', 'nabız = a + b × hız\nHer koşu sırayla modelden çıkarılır, nabzı öteki koşulardan tahmin edilir ve gerçek nabızla farkı alınır. Sayı bu farkların ortalamasıdır.'],
  m_lthr: ['Eşik nabzının kaynağı', 'Eşik nabzı üç ayrı yoldan bulunabilir: kişisel nabız modeli, uzun ve sert bir koşunun ortası (Friel testi) ve en sert koşunun ortalama nabzı. En çok ikisinin ortalaması kullanılır; en sert koşu yalnız Friel testi yokken hesaba girer. İki yöntemin sonucu arasındaki fark 4 atımdan azsa eşik nabzın güvenilirdir. Her yöntemin sonucunu aşağıdaki "Eşik nabzının kaynağı" bölümünde görebilirsin.', ''],
  m_pred: ['Yarış tahmininin doğruluğu', 'Geçmişte hızlı koştuğun her mesafe için uygulama, yalnız o günden önceki verini kullanıp süreni tahmin eder ve gerçek sürenle karşılaştırır. Yüzde, tahminlerin ortalama ne kadar şaştığını gösterir. %3\'ün altı iyi sayılır.', 'fark = |tahmini süre − gerçek süre| ÷ gerçek süre; hepsinin ortalaması'],
  m_wind: ['Rüzgâr modeli', 'Rüzgârın koşu süreni ortalama kaç saniye değiştirdiği. Etki birkaç saniyedir; süren aynı nabızda bile koşudan koşuya bundan çok daha fazla değişir. Bu yüzden rüzgârın payı kendi koşularınla kesin olarak doğrulanamaz ve hesap fizik formüllerine dayanır.', ''],
  detr: ['Ara verme etkisi', 'Koşmadığın günlerde kazandıkların yavaş yavaş geri gider, ama hemen değil. Sert bir koşudan sonraki iki günde kan plazman artabilir; sonraki haftalarda önce plazma, sonra VO2max azalır. Bunların hiçbirini saat ölçemez, bu yüzden kart yüzde yazmaz: araştırmaların gösterdiği zamanı yeşilden kırmızıya bir yolda gösterir. Renkler yumuşak geçer, çünkü kesin bir gün bilinmiyor. Nabız satırı senin ölçümün: aradan sonraki ilk koşunun nabzı, aynı hızda beklenenden kaç atım farklı?', 'fark = (nabız − modelin o hız ve sıcaklık için beklediği) − aradan önceki en çok 5 koşunun ortalama farkı\nfark = a + b × ln(ara)   (ara iki katına çıkınca fark b × ln 2 kadar artar)\nBeklenen nabza eklenen = k × b × (ln ara − ln tipik ara),   k = b² ÷ (b² + standart hata²)\nSert koşu: en az 16 dakika ve ortalama nabız eşiğin %95\'i ya da tempo, eşik, interval, yarış. Çok uzun koşu: en az 2,5 saat'],
  effv: ['Koşu başına performans', 'Her koşunun, o günkü formunun kaç VO2max\'a denk geldiğini gösteren tahmini. VDOT en iyi eforlarını, bu ise sıradan koşular dahil her koşudaki güncel hâlini gösterir. Yöntemin fikri Runalyze\'dan gelir.', 'Koşunun hızı, kişisel nabız modelinle eşik nabzındaki hıza çevrilir:\nv_eşik = v + (eşik nabzı − nabız) ÷ b\nDaniels\'a göre bu hız VO2max\'ın %88\'idir:\nVO2max = VO2(v_eşik) ÷ 0,88 × k\nk, sonucu yarış hızındaki eforlarının VDOT\'una eşitleyen düzeltme katsayısıdır.'],
  mono: ['Tekdüzelik ve zorlanma', 'Haftanın günleri birbirine ne kadar benziyor? Hep aynı ağırlıkta koşup hiç dinlenmezsen tekdüzelik yükselir. Sert günlerle dinlenme günleri ayrışıyorsa düşüktür ve bu iyidir. Tekdüzeliğin 2\'nin üstünde olması, yüksek haftalık yükle birlikte hastalık ve aşırı yüklenme riskiyle ilişkili bulundu (Foster 1998).', 'tekdüzelik = son 7 günün ortalama yükü ÷ günlük yüklerin standart sapması (boş günler 0 sayılır)\nzorlanma = haftalık yük × tekdüzelik'],
  ready: ['Yarış hazırlığı', 'Haftalık kilometren ve en uzun koşun, o mesafenin yaygın antrenman planlarında istenene ne kadar yakın? Uzun mesafe tahmini hazırlığın düşükken fazla iyimser olur; bu yüzden tahminin yanında verilir. Bilimsel bir eşik değil, Runalyze\'ın maraton formuna benzeyen bir antrenör kuralıdır.', 'hazırlık = üçte iki haftalık km ÷ hedef + üçte bir en uzun koşu ÷ hedef (her biri en çok %100)\nHedefler (haftalık km ve en uzun koşu): 5K için 25 ve 8 · 10K için 35 ve 12 · yarı maraton için 45 ve 18 · maraton için 65 ve 30'],
  shoes: ['Ayakkabılar', 'Her ayakkabınla kaç kilometre koştuğun. Ayakkabını Ayarlar › Ayakkabıların bölümünden eklersin, kilometresi koşularından toplanır. Strava bağlıysa oradaki ayakkabıların da görünür. Çubuk, uyarı sınırının 200 km üstünde dolar; sınırı aynı bölümden değiştirebilirsin. Ayakkabıyı 600–800 km\'de değiştirmek yaygın bir öneridir. Bunun kesin bir bilimsel sınırı yok; tabanın aşınması ve ayağındaki his de önemlidir.', ''],
  wind: ['Rüzgâr hesabı', 'Rüzgâr o yönde koşarken seni ne kadar yavaşlatır ya da hızlandırır? Rota parçalara bölünür, her parçada rüzgârın yüzüne mi arkandan mı geldiğine bakılır ve aynı eforla tutacağın tempo hesaplanır. Km tablosundaki "Karşı rüzgâr" sütunu yüzüne gelen ortalama rüzgârdır, eksi değer arkadan estiğini gösterir. "Tempo" sütunu o kilometrede aynı eforla tutacağın tempodur. Rüzgârın nabzını ne kadar yükselttiğini koşu sayfasındaki Nabız kayması kartında görürsün.', 'hava direnci = ½ × ρ × CdA × (hız + karşı rüzgâr)²\nCdA = 0,24 m², ρ = sıcaklığa göre hava yoğunluğu']
};
// Ortak dil: teknik ayrıntı (?) ile alttan açılan pencerede, önemli ama ikincil bilgi ▾ açılır bölümde
// Antrenör ekibi (app/ekip). S.ekip kapalıyken kartlar eski cümlelerini (eski) gösterir; açıkken bir antrenörün uyarısı varsa Kheiron'un kararı, yoksa sakin cümle
const EKB = {anModel: 'hoca', anYuk: 'yuk', anGel: 'gelisim', anTop: 'gece', anUyku: 'uyku'}; // Analiz bölümünün antrenörü; kilo Eir'in
const EKK = {uyku: () => 'chSleep', gece: s => s.startsWith('nabiz') ? 'chRhr' : 'chHrv', yuk: s => s === 'form' ? 'chLoad' : 'chWeek', gelisim: () => 'chEff', beden: s => s === 'kilo' ? 'chKg' : null}; // uyarı hangi grafiğin notunda
const ekEtki = (kart, sakin, eski) => { const K = S.ekip && A && COACH.ekip(A); return !K ? eski : K.raporlar.some(r => r.yon < 0 && EKK[r.kim](r.sinyal) === kart) ? null : sakin; };
// Antrenörün tebeşir çizimi: katmanlar app/ekip/cizim.js'te
const ekImg = (kim, px, hal) => '<span class="ekc" data-ek="' + kim + '" style="width:' + px + 'px;height:' + px + 'px">' + EKIP.cizim[kim][hal - 1].map(([ad, har, x, y]) => '<img alt="" src="medya/e-' + ad + (px > 100 ? 'b' : '') + '.webp"' + (har ? ' class="ek-' + har + '" style="transform-origin:' + x + '% ' + y + '%"' : '') + '>').join('') + '</span>';
// Tebeşir hareketi: çizim görününce bir kez oynar ve durur; kartta her antrenör uygulama açık kaldıkça bir kez, hikâye penceresinde her açılışta. Hareketi azalt açıksa hiç oynamaz
let ekT = 0; // kartta aynı anda görünenler 1,2 saniye arayla başlar, göz yormasın
const EKO = new Set, ekGoz = reduce ? null : new IntersectionObserver(L => { for (const { isIntersecting: g, target: x } of L) { if (!g || document.hidden) continue; ekGoz.unobserve(x); if (x.closest('.eks')) { x.classList.add('oy'); continue; } if (EKO.has(x.dataset.ek)) continue; EKO.add(x.dataset.ek); const t = Math.max(Date.now(), ekT); ekT = t + 1200; setTimeout(() => x.classList.add('oy'), t - Date.now()); } }, { threshold: .6 });
const ekOyna = kok => { if (ekGoz) for (const x of kok.querySelectorAll('.ekc')) ekGoz.observe(x); };
document.addEventListener('click', e => { const b = e.target.closest('[data-eks]'); if (!b) return; const p = b.parentNode.nextElementSibling, ac = b.getAttribute('aria-expanded') !== 'true'; for (const x of b.parentNode.children) x.setAttribute('aria-expanded', x === b && ac); p.hidden = !ac; if (ac) { const r = COACH.ekip(A).satir.find(r => r.kim === b.dataset.eks); p.innerHTML = esc(r.metin) + '<button type="button" class="eirb" data-info="ek-' + r.kim + '">' + esc(r.ad) + ' kimdir?</button>'; } });
document.addEventListener('visibilitychange', () => document.body.classList.toggle('ek-dur', document.hidden)); // ekran kapalıyken bekler
// Hâl koşucunun gerçek ilerlemesidir (COACH.ekipDurum). Uzun dönem hâlleri kl.cm.ekd'de saklanır ve geri gitmez
const EKU = ['hoca', 'yuk', 'beden', 'gelisim'];
function ekDurum() { if (A.ekD) return A.ekD; const d = COACH.ekipDurum(A), e = LS.get('kl.cm', {}).ekd || {}; for (const k of EKU) d[k] = Math.max(d[k], e[k] || 1); if (EKU.some(k => d[k] !== e[k])) { const m = LS.get('kl.cm', {}); m.ekd = Object.fromEntries(EKU.map(k => [k, d[k]])); LS.set('kl.cm', m); } return A.ekD = d; }
const ekCiz = (kim, px) => '<button type="button" class="ekt" data-info="ek-' + kim + '" aria-label="' + esc(EKIP.ayar.ad[kim]) + ' kimdir?">' + ekImg(kim, px, ekDurum()[kim]) + '</button>';
// Çizimin hikâyesi: çizime ya da "?" düğmesine dokununca
const ekSheet = k => { const H = EKIP.hikaye[k], h = (b, t) => '<h4 class="glh">' + b + '</h4><p>' + esc(t) + '</p>'; openSheet(EKIP.ayar.ad[k], '<div class="eks">' + ekImg(k, 168, ekDurum()[k]) + '</div><p>' + esc(H.kim) + '</p>' + h('Burada ne yapıyor', H.biz) + h('Çizimi ne zaman değişiyor', H.degisir)); ekOyna(document.body.lastElementChild); };
const more = (label, html, cls = '') => '<details class="more' + (cls ? ' ' + cls : '') + '"><summary>' + label + '</summary><div class="mc">' + html + '</div></details>';
// Bölümün büyük sayısı ve yanındaki kısa açıklama: her kart buradan okunmaya başlar
const oz = (v, u, t) => '<div class="ozet"><div class="n">' + v + (u ? '<small>' + u + '</small>' : '') + '</div><p>' + t + '</p></div>';
// Antrenörün balonu: ne anlama geliyor, planı nasıl etkiliyor. Antrenör yalnız balonda konuşur
const prg = say => [say || []].flat().map(x => '<p>' + esc(x) + '</p>').join(''), cn = (say, eff) => '<b data-ik="soz">Antrenör</b>' + prg(say) + (eff ? '<p class="eff">' + esc(eff) + '</p>' : '');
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
    form: () => 'Form ' + num(simdiForm().form), cls: () => CL && CL.g ? CL.g + ' · yaş derecesi %' + num(CL.p, 1) : null}[k]?.() ?? null;
}
// Renk sözlüğü (Kerem 18 Ara: her rengin tek anlamı olsun, kullanıcı anlamına ulaşabilsin). Yeni renk eklemeden önce buraya bak: anlamı olmayan renk yok.
const RENK = [
  ['brand', 'Lamba sarısı', 'Sana ait değerler: statların, puanların, VDOT\'un ve gelişimin. Dikkat çekmesi gereken yerler de bu renktedir: bugün, bu hafta, seçili düğme, bağlantılar ve antrenörün sözü.'],
  ['data', 'Deniz mavisi', 'Ölçümler: tempo, mesafe, yük, koşu başına performans, uyku ve HRV.'],
  ['hr', 'Turuncu', 'Nabız: koşudaki ve dinlenirkenki. Nabız bölgeleri ve koşu türleri soğuktan sıcağa gider: mavi kolay, sarı orta, turuncu ve koyu kırmızı sert.', ['z1', 'z2', 'z3', 'z4', 'z5a', 'z5b', 'z5c']],
  ['good', 'Yeşil', 'İyi: hedefi tutan ya da yükselen değerler ve sana yardım eden şeyler, örneğin arka rüzgâr.'],
  ['caution', 'Limon sarısı', 'Sınırda: değer biraz fazla ya da biraz az, izlemekte yarar var.'],
  ['bad', 'Kırmızı', 'Dikkat: düşen değerler, riskler ve seni yavaşlatan şeyler, örneğin karşı rüzgâr.'],
  ['ink-2', 'Gri', 'Yardımcı bilgi: açıklamalar, grafiklerin kenar yazıları ve karşılaştırma değerleri. Noktalı gri çizgi bir hedefi ya da beklenen değeri gösterir.'],
  ['paper-2', 'Zemin tonu', 'Renksiz kalan yer boştur: o gün ya da o hafta için kayıt yok demektir.']];
function renkSheet() {
  openSheet('Renk sözlüğü', '<p class="sub">Bir renk her yerde aynı şeyi anlatır. Burada olmayan renk süstür, bilgi taşımaz.</p><div class="rk">' + RENK.map(([t, n, m, z]) => '<div class="rkr"><i style="background:var(--' + t + ')"></i><div><b>' + n + '</b><p>' + m + '</p>' +
    (z ? '<div class="rkz">' + z.map((q, i) => '<span' + (i >= ZLT ? ' class="lt"' : '') + ' style="background:var(--' + q + ')">' + q.toUpperCase() + '</span>').join('') + '</div>' : '') + '</div></div>').join('') +
    '<div class="rkr"><span class="rkh">' + ['S+', 'S', 'A', 'B', 'C', 'D', 'E', 'F'].map(rarB).join('') + '</span><div><b>Derece rozetleri</b><p>S altın, A gümüş, B ve C çelik, D bronz, E ve F demir. S, A ve B çift çemberli, C, D ve E tek çemberlidir. F\'nin çemberi kesiktir.</p></div></div>' +
    '<p class="sub">Haritanın su, park ve yol renkleri yalnız haritadadır.</p></div>');
}
document.addEventListener('click', e => { if (e.target.closest('[data-renk]')) renkSheet(); });
// Harfler (statlar ve genel puan) puandan gelir, yaşa ve cinsiyete bakmaz. Stat penceresindeki "Derecen": basamaklar ve her harfin altında o derecenin istediği değer
const harfBas = (p, alt) => { const B = RM.BANDS.slice().reverse(), g = RM.gradeOf(p), i = B.findIndex(b => b[1] === g), lo = Math.max(0, B[i][0]), hi = i + 1 < B.length ? B[i + 1][0] : 100;
  return basamak(i + Math.min(.99, (p - lo) / (hi - lo)), B.map(([l, h], j) => ({b: h, s: j ? alt(l) : '', cls: 'hx-' + RAR(h)})), 'Derecen ' + g + (B[i + 1] ? '. ' + B[i + 1][1] + ' için ' + (hi - p) + ' puan daha gerekiyor' : '')); };
function gradeSec(k) {
  const s = A && A.stats.find(s => s.key === k), W = RM.STD; if (!s || s.score == null) return '';
  const [alt, t] = {
    aero: [l => num(RM.vdot(10000, W.t10 * 100 / l), 1), 'o derecenin başladığı VDOT yazıyor.'],
    thr: [l => F(1000 / (W.vHour * l / 100)), 'bir saat taşıdığında o dereceyi veren tempo yazıyor.'],
    end: [l => l, 'o derecenin başladığı puan yazıyor. Bu stat uzun koşunla maraton düzeyinin ortalaması olduğu için tek bir mesafe ya da tempo yazılamaz.'],
    spd: [l => fmtT(W.t5 * 100 / l), 'o derecenin başladığı 5K süresi yazıyor.'],
    eco: [l => F(1000 / (W.vFair * l / 100)), 'nabzın ' + Math.round(A.hrFair) + ' iken o dereceyi veren tempo yazıyor. Maksimum nabzın 5 atım yanlışsa puanın 2–3 oynar.'],
    fit: [l => num(RM.UST.ctl * (l / 100) ** 2), 'o derecenin başladığı günlük ortalama yük yazıyor. Bu harf ne kadar iyi koştuğunu değil, son altı haftada ne kadar antrenman yaptığını gösterir.']}[k];
  return '<h4 class="glh">Derecen</h4><p class="glv">' + RM.gradeOf(s.score) + '</p>' + harfBas(s.score, alt) + '<p class="sub">Harflerin altında, ' + t + ' Basamaklar herkes için aynıdır.</p>';
}
function sheet(k) { if (k.startsWith('ek-')) return ekSheet(k.slice(3)); if (k === 'renk') return renkSheet(); if (k === 'lvl') return lvlSheet(); const g = GLOSS[k]; if (!g) return; const v = glVal(k), hs = A && A.stats.some(s => s.key === k) ? statHist()(k) : [], src = glSrc(g[1] + ' ' + (g[2] || ''));
  openSheet(g[0], '<h4 class="glh">Ne ölçer</h4>' + g[1].split(/\n+/).map(s => '<p>' + esc(s) + '</p>').join('') + (v ? '<h4 class="glh">Sende şu an</h4><p class="glv">' + esc(v) + '</p>' : '') + gradeSec(k) + (hs.length > 2 ? '<h4 class="glh">Son 12 ay</h4><svg class="ch" id="chStat"></svg>' : '') + (g[2] ? '<h4 class="glh">Hesap</h4>' + g[2].split(/\n+/).map(s => '<p class="' + (/^[^.:]{1,24} = /.test(s) ? 'frm' : 'f') + '">' + esc(s) + '</p>').join('') : '') + (src.length ? '<h4 class="glh">Kaynak</h4><p class="sub">' + esc(src.join(' · ')) + '</p>' : ''));
  if (hs.length > 2) chart('chStat', hs, {span: 20, vf: v => num(v) + ' puan'}); }
function openSheet(title, html, onClose, kapat = 'Tamam') {
  const el = document.createElement('div'); el.className = 'sheet';
  el.innerHTML = '<div role="dialog" aria-modal="true" tabindex="-1" aria-label="' + esc(title) + '"><h3>' + LAT(esc(title)) + '</h3>' + html + '<button type="button" class="x">' + kapat + '</button></div>';
  const from = document.activeElement;
  const close = () => { if (el.classList.contains('out')) return; removeEventListener('popstate', close); if (history.state && history.state.sheet) history.back(); el.classList.add('out'); kilit(); setTimeout(() => el.remove(), reduce ? 0 : 230); if (from && from.isConnected) from.focus({preventScroll: true}); if (onClose) onClose(); }; el.addEventListener('click', e => { if (e.target === el || e.target.closest('.x')) close(); });
  el.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  history.pushState({sheet: 1}, ''); addEventListener('popstate', close); // telefonun geri tuşu sayfayı değil pencereyi kapatır
  document.body.appendChild(el); kilit(); el.firstChild.focus({preventScroll: true}); return {el, close};
}
// pencere açıkken alttaki sayfa kaymaz
const kilit = () => document.documentElement.classList.toggle('kilit', !!document.querySelector('.sheet:not(.out)'));

/* ---------- seçiciler: telefonun kendi pencereleri yerine bizimkiler ----------
   Alanlar yerinde durur, dokununca bizim penceremiz açılır. Seçim yazılınca alanın 'change' olayı eskisi gibi çalışır. */
const iki = n => String(n).padStart(2, '0');
// hesap pencerenin kapanışını takıltmasın diye haber, pencere indikten sonra verilir
function secYaz(el, v) {
  if (el.value === v) return; el.value = v;
  setTimeout(() => { const y = el.isConnected ? el : el.matches('[data-eirsaat]') && document.querySelector('[data-eirsaat]'); if (y) { y.value = v; y.dispatchEvent(new Event('change', {bubbles: true})); } }, reduce ? 0 : 240);
}
function listeSec(el) {
  const ad = [...(el.closest('label')?.childNodes || [])].find(n => n.nodeType === 3 && n.data.trim()), P = openSheet(ad ? ad.data.trim() : 'Seç', '<div class="sliste" role="listbox">' + [...el.options].map((o, i) => '<button type="button" role="option" data-i="' + i + '" aria-selected="' + (i === el.selectedIndex) + '">' + esc(o.text) + '</button>').join('') + '</div>', null, 'Vazgeç');
  const L = P.el.querySelector('.sliste'); L.querySelector('[aria-selected=true]')?.scrollIntoView({block: 'nearest'});
  L.onclick = e => { const b = e.target.closest('button'); if (!b) return; for (const x of L.children) x.setAttribute('aria-selected', x === b); P.close(); secYaz(el, el.options[+b.dataset.i].value); };
}
const TKR = 48; // tekerlekte bir satırın boyu
function saatSec(el) {
  const [s0, d0] = (/^\d\d:\d\d$/.test(el.value) ? el.value : '19:00').split(':').map(Number), dk = [...new Set([...Array.from({length: 12}, (_, i) => i * 5), d0])].sort((a, b) => a - b), kol = (ad, D) => '<div class="tkr" tabindex="0" role="spinbutton" aria-label="' + ad + '">' + D.map(x => '<span>' + iki(x) + '</span>').join('') + '</div>';
  const P = openSheet('Koşu saati', '<div class="saat">' + kol('Saat', Array.from({length: 24}, (_, i) => i)) + '<b aria-hidden="true">:</b>' + kol('Dakika', dk) + '</div><button type="button" class="go tam">Kaydet</button>', null, 'Vazgeç');
  const K = [...P.el.querySelectorAll('.tkr')], kur = (k, i) => { i = Math.max(0, Math.min(k.children.length - 1, i)); if (k._i === i) return; if (k._i != null) k.children[k._i].classList.remove('on'); k._i = i; k.children[i].classList.add('on'); k.setAttribute('aria-valuenow', +k.children[i].textContent); k.setAttribute('aria-valuetext', k.children[i].textContent); };
  const git = (k, i) => k.scrollTo({top: i * TKR, behavior: reduce ? 'auto' : 'smooth'});
  K.forEach((k, j) => {
    const i = j ? dk.indexOf(d0) : s0; kur(k, i); k.scrollTop = i * TKR;
    k.addEventListener('scroll', () => kur(k, Math.round(k.scrollTop / TKR)), {passive: true});
    k.onclick = e => { const n = [...k.children].indexOf(e.target); if (n >= 0) { kur(k, n); git(k, n); } };
    k.onkeydown = e => { const y = {ArrowUp: -1, ArrowDown: 1}[e.key]; if (!y) return; e.preventDefault(); kur(k, k._i + y); git(k, k._i); };
  });
  P.el.querySelector('.go').onclick = () => { P.close(); secYaz(el, K.map(k => k.children[k._i].textContent).join(':')); };
}
// yarış günü: geçmiş günler seçilemez. Ayakkabının ilk günü: gelecek günler seçilemez
function tarihSec(el) {
  const gec = el.id === 'aykT', bugun = new Date().toLocaleDateString('sv-SE'), P = openSheet(gec ? 'İlk giydiğin gün' : 'Yarış tarihi', '<div class="tkv"></div>' + (el.value && !gec ? '<button type="button" class="ghost sil tam">Tarihi kaldır</button>' : ''), null, 'Vazgeç'), K = P.el.querySelector('.tkv');
  let ay = (gec ? el.value || bugun : el.value > bugun ? el.value : bugun).slice(0, 7);
  const yaz = yon => {
    const [y, m] = ay.split('-').map(Number), n = new Date(y, m, 0).getDate(), bos = (new Date(y, m - 1, 1).getDay() + 6) % 7, ok = (d, ad) => '<button type="button" data-ay="' + d + '" aria-label="' + ad + '"' + ((gec ? d > 0 : d < 0) && (gec ? ay >= bugun.slice(0, 7) : ay <= bugun.slice(0, 7)) ? ' disabled' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (d < 0 ? 'm14.5 6-6 6 6 6' : 'm9.5 6 6 6-6 6') + '"/></svg></button>';
    K.innerHTML = '<div class="ayb">' + ok(-1, 'Önceki ay') + '<b aria-live="polite">' + new Date(y, m - 1, 1).toLocaleDateString('tr-TR', {month: 'long', year: 'numeric'}) + '</b>' + ok(1, 'Sonraki ay') + '</div><div class="gnl">' + ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map(x => '<i aria-hidden="true">' + x + '</i>').join('') +
      Array.from({length: n}, (_, i) => { const g = ay + '-' + iki(i + 1); return '<button type="button" data-g="' + g + '"' + (i ? '' : ' style="grid-column-start:' + (bos + 1) + '"') + ((gec ? g > bugun : g < bugun) ? ' disabled' : '') + (g === bugun ? ' class="bgn"' : '') + ' aria-pressed="' + (g === el.value) + '" aria-label="' + new Date(g + 'T12:00').toLocaleDateString('tr-TR', {day: 'numeric', month: 'long', weekday: 'long'}) + '">' + (i + 1) + '</button>'; }).join('') + '</div>';
    if (yon && !reduce) K.lastChild.animate([{transform: 'translateX(' + 24 * yon + 'px)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)'});
  };
  K.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.ay) { const [y, m] = ay.split('-').map(Number), t = new Date(y, m - 1 + +b.dataset.ay, 1); ay = t.getFullYear() + '-' + iki(t.getMonth() + 1); yaz(+b.dataset.ay); K.querySelector('[data-ay="' + b.dataset.ay + '"]:not(:disabled)')?.focus({preventScroll: true}); } else { P.close(); secYaz(el, b.dataset.g); } };
  const sil = P.el.querySelector('.sil'); if (sil) sil.onclick = () => { P.close(); secYaz(el, ''); };
  yaz();
}
// evet / vazgeç sorusu: await sor(...) seçilene kadar bekler, geri tuşu "vazgeç" sayılır
const sor = (baslik, soru, evet) => new Promise(ok => { let c = false; const P = openSheet(baslik, '<p>' + esc(soru) + '</p><button type="button" class="go tam">' + evet + '</button>', () => ok(c), 'Vazgeç'); P.el.querySelector('.go').onclick = () => { c = true; P.close(); }; });
const secilen = e => { const s = e.target.closest('select,[data-eirsaat],#gTb,#aykTb'), l = !s && !e.target.closest('button') && e.target.closest('label'); return s || l && l.querySelector('select,[data-eirsaat],#gTb,#aykTb'); };
const secAc = el => el.tagName === 'SELECT' ? listeSec(el) : el.id === 'gTb' ? tarihSec($('gT')) : el.id === 'aykTb' ? tarihSec($('aykT')) : saatSec(el);
document.addEventListener('mousedown', e => { if (e.target.closest('select')) e.preventDefault(); }); // telefonun listesi basışta açılır
document.addEventListener('click', e => { const el = secilen(e); if (el) { e.preventDefault(); secAc(el); } });
document.addEventListener('keydown', e => { if (e.target.matches?.('select,[data-eirsaat]') && ['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); secAc(e.target); } });

document.addEventListener('click', e => { const b = e.target.closest('.info, .ekt, .ekx [data-info]'); if (b) { e.preventDefault(); e.stopPropagation(); if (b.dataset.info === 'ek-beden') location.hash = 'defter'; else sheet(b.dataset.info); } }, true);
for (const h of document.querySelectorAll('[data-k-info]')) h.innerHTML = '<span>' + h.innerHTML.replace(/ (\S+)$/, ' <span class="nw">$1 ' + inf(h.dataset.kInfo) + '</span>').replace(/^[^<]*$/, '$& ' + inf(h.dataset.kInfo)) + '</span>';

/* ---------- senkron ---------- */
function syncUI(state, txt) { $('syncDot').className = state; $('syncTxt').textContent = txt; $('refresh').classList.toggle('spin', state === 'busy'); }
const saveErr = () => DATA.DB.err ? 'Veriler telefona kaydedilemedi (' + DATA.DB.err + '). Telefonun depolaması dolu olabilir. Yer açıp Ayarlar › Veri ve yedek bölümüne bak.' : '';
let INFO = ''; // oturum boyunca kalan bilgi (ör. aynadan geri yükleme)
const banner = m => { $('banner').innerHTML = [m, INFO, saveErr()].filter(Boolean).map(x => '<div class="banner">' + esc(x) + '</div>').join(''); }; // kayıt hatası başka uyarının altında da görünür
DATA.DB.onErr = () => { const el = $('banner'); if (!/kaydedilemedi/.test(el.textContent)) el.insertAdjacentHTML('beforeend', '<div class="banner">' + esc(saveErr()) + '</div>'); dbState(); };
function errText(e) {
  const c = DATA.errCode(e); if (NATIVE && !AUTH.c.refresh && ICU.key) return icuHata(c); if (NATIVE && !AUTH.c.refresh && c !== 'offline') return 'Koşuların işlenirken bir sorun çıktı. Yenile düğmesine basınca yeniden denenir.';
  if (NATIVE && c === 'needs_reauth') return 'Strava bağlantısı düştü. Ayarlar › Bağlantılar bölümünden yeniden bağlan.';
  if (c === 'offline') return 'İnternet bağlantısı yok. Koşuların bağlantı gelince güncellenecek.';
  if (NATIVE && ICU.key && ['server_unavailable', 'rate_limited', 'tool_error'].includes(c)) return 'Koşu kaynakların şu an yanıt vermiyor. Uygulama birazdan kendisi tekrar dener.';
  if (NATIVE && c === 'tool_error') return 'Strava\'dan veri alınamadı. İnternet bağlantını kontrol et.';
  if (c === 'server_not_connected' || c === 'selection_required') return 'Strava bağlı değil. claude.ai\'de Ayarlar › Bağlayıcılar sayfasından bağlayabilirsin.';
  if (c === 'needs_reauth') return 'Strava oturumu kapanmış. claude.ai\'de Ayarlar › Bağlayıcılar sayfasından yeniden bağla.';
  if (c === 'not_in_manifest' || c === 'approval_required' || c === 'consent_required') return 'Strava\'yı okuma izni verilmedi. Yenile\'ye basıp izni onayla.';
  if (c === 'server_unavailable' || c === 'rate_limited') return 'Strava şu an yanıt vermiyor (istek sınırı olabilir). Uygulama birazdan kendisi tekrar dener.';
  if (c === 'held_export') return e.message || 'Bağlayıcılar bu görünümde çalışmıyor.';
  return 'Strava\'dan veri alınamadı.';
}
const icuHata = c => c === 'needs_reauth' ? 'Intervals.icu anahtarını kabul etmiyor. Ayarlar › Bağlantılar bölümüne yeni anahtarını yapıştır.' : c === 'other_owner' ? 'Bu anahtar başka bir Intervals.icu hesabına ait. Koşular karışmasın diye oradan yeni koşu alınmadı.' :
  c === 'offline' ? 'İnternet bağlantısı yok. Koşuların bağlantı gelince güncellenecek.' : 'Intervals.icu şu an yanıt vermiyor. Uygulama birazdan kendisi tekrar dener.';
const kotaTxt = () => 'Strava bir süre daha yeni veri vermeyecek, istek sınırı doldu. Uygulama kendisi yeniden dener; en erken zaman: ' + new Date(src.budget.resume).toLocaleString('tr-TR', {day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'}) + '.';
// Strava'dan koşu listesi. Hesap başkasınınsa hiçbir şey alınmaz
async function stravaAl(force) {
  if(src.budget){
    if(Date.now()<src.budget.resume)throw Object.assign(Error('Kota'),{code:'rate_limited'});
    if(!src.budget.owner){
      const profile=await src.profile(),id=profile.id,old=st.owner||st.profile?.id;
      if(old && String(id)!==String(old))throw Object.assign(Error('hesap'),{code:'other_strava'});
      if(id){ if(!st.owner){const L=LS.get('kl.ledger',{});if(L.local&&!L[id]){L[id]=L.local;delete L.local;LS.set('kl.ledger',L);}} // önce yalnız Intervals ile kullanılan uygulamanın yetenek kayıtları
        st.owner=String(id);st.profile=profile;}
      src.budget.owner=true;
    }
  }
  await DATA.syncRuns(src, st, t => syncUI('busy', t), force);
}
// Yeni koşular hangi kaynaktan? Intervals.icu seçiliyse önce oradan alınır, Strava da bağlıysa eksik kalanı ve ayakkabıyı o tamamlar.
// Biri yanıt vermezse öteki yeter; ikisi de vermezse uyarı çıkar.
const bagli = () => !!(AUTH.c.refresh || ICU.key), icuOnce = () => !!ICU.key && (S.src !== 'strava' || !AUTH.c.refresh);
async function sync(force) {
  if (!src || busy) return; busy = true; banner('');
  let q = src, uyari = '', alindi = false;
  try {
    syncUI('busy', 'Koşular kontrol ediliyor…');
    if (NATIVE) { q = src = mkSrc(); const hc = KUR.saglik.on;
      if (icuOnce()) try { await DATA.syncIcu(ICUS(), st, force); alindi = true; } catch (e) { const c = e.code ? DATA.errCode(e) : 'offline'; if (!AUTH.c.refresh && !hc) throw Object.assign(e, {code: c, icu: 1}); if (['needs_reauth', 'other_owner'].includes(c)) uyari = icuHata(c) + ' Yeni koşuların bu arada ' + (AUTH.c.refresh ? 'Strava\'dan' : 'Health Connect\'ten') + ' geliyor.'; }
      if (AUTH.c.refresh) try { await stravaAl(force); } catch (e) { if (!alindi && !hc) throw e; q = mkSrc({strava: false}); const c = DATA.errCode(e);
        uyari = c === 'needs_reauth' ? 'Strava bağlantısı düştü. Yeni koşuların ' + (alindi ? 'Intervals.icu\'dan' : 'Health Connect\'ten') + ' gelmeye devam ediyor. Strava\'daki ayakkabılarının kilometresi de yenilensin istersen Ayarlar › Bağlantılar bölümünden Strava\'yı yeniden bağla.' : c === 'other_strava' ? STRAVA_BASKA : ''; }
      // Hesaplardan sonra okunur: aynı koşu ikisinde de varsa ayrıntılı olan hesabınki kalır
      if (hc) try { syncUI('busy', 'Health Connect okunuyor…'); await KUR.saglikOku(); if (KUR.saglik.dustu) uyari ||= 'Health Connect izni kapanmış. Yeni koşuların gelsin istersen Ayarlar › Bağlantılar bölümünden yeniden bağla.'; } catch (e) { console.warn('Health Connect', e); uyari ||= 'Health Connect okunamadı. Uygulama birazdan kendisi tekrar dener.'; }
    } else await stravaAl(force);
    if(st.changed?.length){for(const id of st.changed){delete PS.p[id];delete PS.z[id];SCACHE.delete(id);polyCache.delete(id)}st.changed=[];}
    if(!A && st.runs.length)recompute();
    if (!st.profile || (NATIVE && AUTH.c.refresh && !st.profile.shoes) || force || Date.now() - (st.profAt || 0) > DAY) {
      const [p, b] = await Promise.all([q.profile().catch(() => null), q.allBest().catch(() => null)]);
      if (p && (!p.icu || !st.profile || st.profile.icu)) st.profile = p; if (b) st.allBest = b; st.profAt = Date.now(); DATA.save(st);
      // Strava profilde yalnız kullanılan ayakkabıları verir; koşularda adı geçen bırakılmış olanlar bir kez ayrıca okunur
      if (q.ayak) for (const id of [...new Set(st.runs.map(r => r.gear).filter(Boolean))].filter(id => !(st.profile?.shoes || []).some(x => x.id === id) && !st.ayak?.[id]).slice(0, 8)) { const g = await q.ayak(id).catch(() => null); if (g) { (st.ayak = st.ayak || {})[id] = g; DATA.save(st); } }
      if (A) { ufakKoy(); renderShoes(); } aykYaz();
    }
    DATA.syncPolys(q, PS, st, force).then(() => { polyDone = true; if (A) ufakKoy(); polyCache.clear(); ensureBase(); buildRoutes(); if (!$('ruzgar').hidden) renderRoute(); shown.kosular = false; if (!$('kosular').hidden && location.hash === '#kosular') render(); wxFresh(); }).catch(() => {});
    const res = await DATA.syncPerf(q, st, (d, n) => syncUI('busy', 'İşleniyor, ' + (n - d) + ' koşu kaldı'), 40);
    recompute();
    const ltCount=A&&!res.stop?await DATA.syncLT(q,st,A.lthr):0;
    const decCount=A&&!res.stop?await DATA.syncDec(q,st,A.reg?.b,RM.hrZones(A.lthr)[1].hi,PS,COACH.kisi(A)).catch(()=>0):0;if(ltCount||decCount)recompute();
    // mesafeyi aynı yoldaki öteki koşularla düzelt: eksik izler tur tur okunur, hepsi gelince uygulanır
    const iz = !res.stop && !res.left && NATIVE ? await DATA.syncIz(q, st, PS) : {n: 0, left: 0}, duz = NATIVE ? await DATA.duzelt(q, st, PS) : []; if (duz.length) { for (const id of duz) SCACHE.delete(id); recompute(); }
    ensureWxHist();
    st.perfLeft = res.left; const tot = st.runs.filter(r => r.time > 0).length; // eski sürüm kayıtları yeniden çekilirken de doğru sayar
    syncUI(res.stop ? 'err' : 'on', (res.left ? 'İşleniyor, ' + res.left + ' koşu kaldı' : 'Güncel, ' + st.runs.length + ' koşu'));
    if(!st.runs.length)syncUI('','Koşu bulunamadı');
    const kota = q.budget?.resume > Date.now();
    if (kota && res.left) uyari = kotaTxt(); else if (res.stop) uyari = errText({code: res.stop});
    if (uyari) banner(uyari);
    dbState();
    if (!res.left && !res.stop && !KUR.acik) lvlUp();
    if (res.left && !res.stop && !kota) setTimeout(sync, 4000); else if (iz.left && iz.n) setTimeout(sync, 20000); else if (decCount === 15) { clearTimeout(sync.dec); sync.dec = setTimeout(sync, 5 * 60e3); } // eski koşuların yeniden okunması beş dakikada bir, 15 koşu // kilidi burada açma: o arada başlamış bir senkron olabilir
  } catch (e) { const c = e.code || !NATIVE ? DATA.errCode(e) : 'offline'; syncUI('err', c === 'other_strava' ? 'Farklı Strava hesabı' : c === 'rate_limited' ? 'İstek sınırı doldu' : 'Bağlantı hatası');
    if (e.icu) banner(icuHata(c)); else if (c === 'other_strava') banner(STRAVA_BASKA);
    else { if (NATIVE && c === 'needs_reauth') { busy = false; return setupScreen('Strava oturumu düştü, yeniden bağlan.', 'strava'); } banner(src?.budget?.resume>Date.now()?kotaTxt():errText(NATIVE ? {code: c} : e)); } }
  busy = false; baglantiYaz(); KUR.tazele(); eirBekleyen();
}
const STRAVA_BASKA = 'Bağlandığın Strava hesabı, telefondaki koşuların hesabı değil. Koşular karışmasın diye oradan yeni koşu alınmadı. Eski hesabınla yeniden bağlan.';
// Uyumadan gün değişmesin (COACH.awake): uygulamanın her kullanımı uyanık olduğunun işaretidir. sl: bugünün uykusu, saat
COACH.setLate(LS.get('kl.gun', {}).late);
const bugunYmd = () => new Date().toLocaleDateString('sv-SE');
function gunIsle(sl = ((HC.d && HC.d.days || []).find(x => x.d === bugunYmd()) || {}).sl) { const g = COACH.awake(LS.get('kl.gun', {}), Date.now(), sl); COACH.setLate(g.late); LS.set('kl.gun', g); }
function gunBak() { if (A && COACH.lday(A.now) !== COACH.lday(Date.now())) recompute(); } // uygulama arka planda açık kalmışken gün değişti: ekrandaki "bugün" eskimesin
// Dinlenik nabız gün içinde değişir: açılışta, uygulamaya her dönüşte, Yenile'de ve açıkken 15 dakikada bir okunur; Strava'nın sırasını, kotasını ve hatasını beklemez
setInterval(() => { if (!document.hidden) { gunIsle(); gunBak(); hcSync(); sync(); wxFresh(); } }, 15 * 60e3);
// uygulamaya dönünce Form o anın sayısını gösterir; ekranların geri kalanı yeniden kurulmaz
function formTazele() { if ($('formCip')) $('formCip').innerHTML = formCip(); if (shown.analiz) { renderForm(); renderCn(); } }
document.addEventListener('visibilitychange', () => { gunIsle(); if (document.hidden) return; gunBak(); if (A) safe(renderBesin, formTazele); if (src) hcSync(); if (NOTE && NOTE.slot !== noteSlot() && A) { NOTE = null; shown.antrenor = false; render(); } if (Date.now() - st.lastSync > 10 * 60e3) sync(); if (src) wxFresh(); });
$('refresh').addEventListener('click', () => { if (!src) return boot(); hcSync(); sync(true); loadWx(); ensureBase(); });

// 5.6 Ayarlar'daki otomatik değerler tek biçimde: kutu boşsa içinde soluk 'otomatik X', altında hesaplarda hangisinin, nereden kullanıldığı
function autoFields() {
  if (!A) return; const day = t => new Date(t).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'});
  const set = (id, user, auto, def, src, f = x => x) => { $(id).placeholder = auto != null ? 'otomatik ' + f(auto) : 'varsayılan ' + f(def);
    $(id + 'Src').textContent = +user ? 'Hesaplarda senin yazdığın ' + f(+user) + ' kullanılıyor' + (auto != null ? '; otomatik değer ' + f(auto) + '.' : '.') : auto != null ? 'Hesaplarda ' + f(auto) + ' kullanılıyor: ' + src + '.' : 'Veri yok; hesaplarda ' + f(def) + ' kullanılıyor.'; };
  set('sMax', S.max, S.max || A.hrmaxAuto == null ? A.hrmaxAuto : A.hrmax, 190, A.zorsuz ? 'yaşına göre beklenen değer, çünkü kayıtlarında tam güç bir koşu yok' : A.yasPay ? 'kayıtlarındaki en yüksek nabız ile yaşına göre beklenenin arası, çünkü tam güç koşun az görünüyor' : 'son 1 yılda ölçülen en yüksek nabzın' + (A.hrmaxAt ? ' (' + day(A.hrmaxAt) + ' koşusu)' : ''));
  const lp = A.zorsuz && !A.frielConfirmed ? ['yaşına göre beklenen maksimum nabzın %90\'ı, çünkü henüz tam güç koşun yok'] : [A.lA != null && 'eşik temponda beklenen nabız', !A.lBok ? false : A.lB != null ? 'Friel testindeki nabız' : A.lC != null && 'en sert 25–70 dakikalık koşunun ortalama nabzı'].filter(Boolean);
  const lAuto = lp.length ? Math.round(A.lthrAuto) : null;
  set('sLthr', S.lthr, lAuto, Math.round(Math.min(A.hrmax * 0.92, A.hrmax - 3)), lp.length > 1 ? lp.join(' ile ') + ' değerlerinin ortalaması' : lp[0]);
  set('sRest', S.rest, S.restAuto || null, 60, 'saatinin son 14 günde ölçtüğü değerlerin ortancası');
  const kA = icuKg() || (st.profile && st.profile.weight) || null;
  set('sKg', S.kg, kA, 70, icuKg() ? 'tartındaki son ölçüm' : (st.profile && st.profile.icu ? 'Intervals.icu' : 'Strava') + ' profilinde yazan kilo', x => num(x, x % 1 ? 1 : 0));
}
const ayakAl = () => DATA.ayakkabi(st, S);
function dataD() { const Y = ayakAl(); return {runs: st.runs.map(r => { const g = Y.of(r); return g === (r.gear || null) ? r : {...r, gear: g}; }), perf: st.perf, lt: st.lt, dec: st.dec || {}, kg: kgOf()}; } // analizin tek girişi: olay ayıklaması (dec) dahil
function recompute() {
  gunIsle(); kEksikler();
  if(!st.runs.length){A=null;return;} screenFailures.clear();
  if (st.wxh) for (const r of st.runs) if ((!r.wx || r.wx.src) && st.wxh[r.id] && kNearWeather(r,st.wxh[r.id][5])) { const [ws, wd, T, pr, p12] = st.wxh[r.id]; r.wx = {wind_speed: ws, wind_direction: RM.COMPASS_EN[Math.round(wd / 22.5) % 16], temperature: T, precip: pr, rain12: p12, src: 'Open-Meteo'}; } // pr: koşu saatlerinde yağış, p12: önceki 12 saat (mm)
  const D = dataD();
  REC = COACH.recovery(HC.d); S.restAuto = REC && REC.rest || null;
  A = COACH.analyze(D, S); ufakKoy(); if (S.ekip && COACH.eir.bakim(A)) LS.set('kl.set', S); A.fu = LS.get('kl.cm', {}).fu || []; A.adv = LS.get('kl.cm', {}).adv || []; A.ekg = LS.get('kl.cm', {}).ekg || []; A.bes = LS.get('kl.cm', {}).bes || []; REC = A.rec = COACH.wellness(HC.d, A); A.kg = kgTrend(HC.d && HC.d.days)?.W; /* limits ve kilo sorusu okur */ havaKoy(); kRecord(); A30 = COACH.analyze(D, S, Date.now() - 30 * DAY); A90 = COACH.analyze(D, S, Date.now() - 90 * DAY); CL = COACH.classes(A, S); FE = COACH.fairEf(A); BT = null; // A.fu: açık takip maddeleri, bugünkü öneri hatırlatır
  const X = LS.get('kl.xp', {}); LV = COACH.levels(A, X.led); LS.set('kl.xp', {...X, led: Object.fromEntries(LV.rows.filter(x => A.perf[x.r.id]).map(x => [x.r.id, x.b]))});
  PROF = COACH.profile(A); PROF30 = COACH.profile(A30); NOTE = null;
  autoFields(); aykYaz(); ayOzet();
  medalSync();
  for (const k in shown) shown[k] = false;
  render();
  ensureBase(); // yeni bir bölgede koştuysan altlığa o bölge eklenir
  clearTimeout(notify.pending);notify.pending=setTimeout(notify,150);
  clearTimeout(hrvNotify.pending); hrvNotify.pending = setTimeout(hrvNotify, 250);
  // koşu detayı veri gelmeden açıldıysa (ör. bağlantıdan), veri gelince çiz
  const m = /^#kosu\/(\w+)$/.exec(location.hash); if (m && !(RD && RD.r.id === m[1]) && !$('runDet').querySelector('#rdRep')) renderRun(m[1]);
}

/* ---------- KARAKTER ---------- */
const TITLES = {aero: 'Motor', thr: 'Tempo Ustası', end: 'Uzun Yolcu', spd: 'Sprinter', eco: 'Verimli Koşucu', fit: 'Çalışkan'};
const SIK = {aero: 'soluk', thr: 'alev', end: 'uzun', spd: 'simsek', eco: 'yaprak', fit: 'artis'}; // stat simgeleri
function renderKarakter() {
  if (!A) return; sahne(); sahneBoy();
  countUp($('ovr'), A.ovr);
  const sc = A.stats.filter(s => s.score != null).sort((a, b) => b.score - a.score);
  if (sc.length) $('title').textContent = PROF ? PROF.cls.name + (/^(Dengeli|Dizel)$/.test(PROF.cls.name) ? ' koşucu' : '') : TITLES[sc[0].key];
  safe(renderDer, renderAbil, renderChar);
  const km = A.runs.reduce((s, r) => s + r.dist, 0) / 1000, pr = LV.into / COACH.XP.level * 100;
  $('lvlH').innerHTML = lvlB(LV.L, 38);
  $('lvl').textContent = 'Seviye ' + (LV.L + 1) + dat(LV.L + 1) + ' ' + lvlLeft() + ' koşu';
  $('xp').setAttribute('aria-label', 'Seviye ' + LV.L + ', yolun %' + Math.round(pr) + ' kadarı'); $('xp').firstChild.dataset.w = pr.toFixed(1); bars($('xp'));
  radar();
  $('vitals').innerHTML = [[A.V.v ? num(A.V.v, 1) : '–', 'VDOT', 'vdot', '', 'zirve'], [A.mlss ? F(1000 / A.mlss) : '–', 'Eşik temposu', 'tpace', '/km', 'hiz'], [Math.round(A.lthr), 'Eşik nabzı', 'lthr', '', 'kalp'], [Math.round(A.hrmax), 'Maks. nabız', 'hrmax', '', 'kalp']].map(([v, l, k, u, ik]) => '<div><div class="n">' + esc(v) + (u ? '<small>' + u + '</small>' : '') + '</div><span data-ik="' + ik + '">' + l + inf(k) + '</span></div>').join('');
  $('statSay').textContent = COACH.statSay(A) || '';
  $('stats').innerHTML = A.stats.map((s, i) => {
    const p = A30 && A30.stats[i].score, d = s.score != null && p != null ? s.score - p : null;
    const m = statMark(s.key), mk = m && m.g ? '<span class="cl">' + rarB(m.g) + '</span>' : ''; // 3 aylık ok yalnız altıgende: satırda iki ayrı dönemin oku birbiriyle çelişiyordu
    return '<div class="stat" data-ik="' + SIK[s.key] + '"><div><div class="nm">' + esc(s.name) + inf(s.key) + mk + '</div><div class="raw">' + esc(s.raw) + '</div></div><svg class="spk" data-k="' + s.key + '"></svg><div class="sc"><div class="n">' + (s.score ?? '–') + '</div>' + (!d ? '' : '<span class="dl ' + (d > 0 ? 'up">▲ ' + d : 'down">▼ ' + -d) + '</span>') + '</div></div>';
  }).join('');
  for (const el of $('stats').querySelectorAll('.stat')) el.onclick = () => sheet(el.querySelector('.spk').dataset.k);
  clearTimeout(statHist.t); statHist.t = setTimeout(() => safe(sparks), 60); // 12 ayın hesabı ilk çizimi bekletmesin
  // rekor: süre + koşulduğu gün; koşusu telefondaysa rozete dokununca o koşu açılır
  const best = k => { let m = null; for (const b of st.allBest || []) if (b.best_effort_type === k && (!m || b.value < m.v)) m = {v: b.value}; for (const r of st.runs) { const v = ((st.perf[r.id] || {}).be || {})[k]; if (v && (!m || v <= m.v)) m = {v, r}; } return m && [fmtT(m.v), m.r]; };
  const lg = st.runs.reduce((m, r) => !m || r.dist > m.dist ? r : m, null);
  $('badges').innerHTML = [['5K', best('Fastest5k')], ['10K', best('Fastest10k')], ['Yarı maraton', best('FastestHalfMarathon')], ['Maraton', best('FastestMarathon')], ['En uzun koşu', lg && [num(lg.dist / 1000, 1) + ' km', lg]], ['Toplam', [num(km) + ' km', null, num(st.runs.length) + ' koşu']], ['En iyi VDOT', (v => v ? [num(v, 1), null, 'son 1 yıl'] : null)(COACH.maxVdot(COACH.bestEfforts(A.runs, A.perf, A.now - 365 * DAY, A.now)).v)]]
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
    '<h4 class="glh">Son koşuların</h4><div class="chg">' + LV.rows.slice(-5).reverse().map(x => '<b>' + dshort(x.r.t) + '</b><span>' + num(x.r.dist / 1000, 1) + ' km ' + esc(COACH.krun(kindOf(x.r)).toLocaleLowerCase('tr')) + '</span><i class="eq">+' + x.xp + ' XP</i>').join('') + '</div>' + more('XP nasıl kazanılır?', '<dl class="basis">' + [[1, 'Koştuğun her dakika. Sert koşmak fazladan kazandırmaz.'], [X.e, '20 dakikayı geçen ve nabzı kolay sınırda kalan koşu. İnterval sayılmaz.'], [X.l, 'Haftanın ilk uzun koşusu.'], [X.w, 'Haftanın koşu sayısını tamamlamak.'], [X.r, '5K, 10K, yarı maraton ya da maratonda ilk derecen ve her rekorun.']].map(([v, t]) => '<dt>' + v + ' XP</dt><dd>' + t + '</dd>').join('') + '</dl><p>Her seviye ' + X.level + ' XP sürer. Rozetin rengi 25. seviyede bronza, 50\'de çeliğe, 100\'de gümüşe, 200\'de altına döner. Dinlenmek seviyeni düşürmez.</p>'));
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
// 7.3 Altıgen işaretleri: her statın harfi puanından; Kondisyonda bir de 3 ay önceki hâline göre ok
function statMark(k) {
  const i = A.stats.findIndex(s => s.key === k), a = A.stats[i].score, b = k === 'fit' && A90 ? A90.stats[i].score : null, g = RM.gradeOf(a); if (a == null || b == null) return g && {g};
  const d = a - b; return {g, d, a: d > 0 ? '▲' : d < 0 ? '▼' : '•', c: d > 0 ? 'up' : d < 0 ? 'down' : ''};
}
const dat = n => ['', '\'e', '\'ye', '\'e', '\'e', '\'e', '\'ya', '\'ye', '\'e', '\'a'][n % 10] || ['', '\'a', '\'ye', '\'a', '\'a', '\'ye', '\'a', '\'e', '\'e', '\'a'][n / 10 % 10] || '\'e'; // sayının yönelme eki: 10'a, 12'ye
// 12 Oyun katmanı: derece metali. S altın, A gümüş, B ve C çelik, D bronz, E ve F demir. Büyüğü madalya (medya/d-*.webp), küçüğü aynı renkte altıgen
const RAR = g => ({S: 's', A: 'a', B: 'b', C: 'c', D: 'd', E: 'e'})[String(g).replace(/[≈+]/g, '')[0]] || 'f';
const mdl = (ad, px, lbl, cls = '') => '<img class="mdl' + (cls ? ' ' + cls : '') + '" src="medya/' + ad + '.webp" width="' + px + '" height="' + px + '" alt="' + esc(lbl || '') + '" loading="lazy">';
const hexB = (t, k, px, lbl) => '<svg class="hx hx-' + k + '" width="' + px + '" height="' + px + '" viewBox="-50 -50 100 100"' + (lbl ? ' role="img" aria-label="' + esc(lbl) + '"' : ' aria-hidden="true"') + '><polygon points="0,-46 40,-23 40,23 0,46 -40,23 -40,-23"/><text y="2"' + (String(t).length > 1 ? ' style="font-size:' + (String(t).length > 2 ? 27 : 36) + 'px"' : '') + '>' + esc(t) + '</text></svg>';
// Puanın yanındaki küçük tebeşir rozeti: madalyanın kardeşi, harf her yerde aynı boyda (medya/r-*.webp, çizen madalya/rozet.py)
const rzAd = g => 'medya/r-' + String(g).replace('≈', '').replace('+', 'p') + '.webp';
const rarB = g => (String(g).startsWith('≈') ? '<span class="apx">≈</span>' : '') + '<img class="rz" src="' + rzAd(g) + '" width="24" height="24" alt="Derece ' + String(g).replace('≈', '') + '">';
// 7.5–7.6 Yetenekler: kartta en fazla 3 açık yetenek (en yüksek seviyeli), tamamı "Yetenek kitabı"nda durumuna göre
const ROM = ['', 'I', 'II', 'III'], AB_ST = {open: 'Uyanmış', sleep: 'Uykuda', lock: 'Kilitli', wait: 'Veri birikiyor', none: 'Ölçülemiyor'};
function abState(a) {
  const loc = n => { const v = COACH.sfx(n); return n + '\'' + v + (/[ıu]$/.test(v) ? 'nda' : 'nde'); }, now = a.xs ? 'şu an ' + a.xs : '';
  if (a.state === 'open') return a.type === 'agg' ? (a.ok ? 'Açık: ' + now : 'Açık, ama ' + now + ' ile sınırın dışındasın; 8 hafta böyle kalırsa uykuya geçer') : 'Son ' + a.n10 + ' uygun koşunun ' + loc(a.np) + ' başardın' + (a.how === 'wake' ? '' : '; art arda ' + a.N + ' kez başararak kazandın');
  if (a.state === 'sleep') return 'Uykuda: 8 haftadır görülmedi. Silinmez; bir kez daha başarınca uyanır.';
  if (a.state === 'lock') return a.oppBy ? 'Kapalı: ' + a.oppBy + ' ağır basıyor ve ikisi birden açılmaz' : a.type === 'agg' ? 'Kilitli' + (now ? ': ' + now : '') : 'Kilitli: son ' + a.n10 + ' uygun koşunun ' + loc(a.np) + ' başardın. ' + a.wake + ' koşu ya da art arda ' + a.N + ' koşu gerekiyor' + (a.streak ? '; şu an art arda ' + Math.min(a.streak, a.N) : '');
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
    '<p class="sub" style="margin:7px 0 0">' + esc(a.what) + '. ' + (a.xs && a.type === 'run' ? 'Sende olağan değer ' + esc(a.xs) + ' (' + a.n + ' koşu). ' : '') + 'Sayılan koşular: ' + esc(a.elig) + '.</p></div></div>'; };
function renderAbil() {
  const box = $('abil'); if (!box || !A) return;
  const all = kLedger(COACH.abilities(A)), top = all.filter(a => a.state === 'open').sort((a, b) => b.lvl - a.lvl).slice(0, 3);
  box.innerHTML = (top.length ? '<div class="mad">' + top.map(a => '<div>' + abM(a, 124) + '<b>' + esc(a.name) + (a.lvl ? ' ' + ROM[a.lvl] : '') + '</b><span>' + esc(a.type === 'run' ? a.n10 + ' koşuda ' + a.np + ' kez' : a.xs || 'açık') + '</span></div>').join('') + '</div>' : empty('Henüz uyanmış yeteneğin yok. Kitapta hangisine ne kadar yakın olduğun yazıyor.')) +
    '<button type="button" class="ghost" id="abBook" style="margin-top:22px;width:100%">Yetenek kitabı (' + all.filter(a => a.state === 'open').length + '/' + all.length + ' açık)</button>';
  $('abBook').onclick = () => openSheet('Yetenek kitabı', Object.keys(AB_ST).map(k => { const g = all.filter(a => a.state === k); return g.length ? '<h4 class="abh">' + AB_ST[k] + ' (' + g.length + ')</h4>' + g.map(abRow).join('') : ''; }).join('') +
    more('Kurallar ve dayanaklar', '<dl class="basis"><dt>Uyanış</dt><dd>Son 10 uygun koşunun en az 7\'sinde başardıysan (Son Sprint, Gece Kuşu ve Şafak Koşucusu\'nda 6) yetenek zaten sende</dd><dt>Kazanma</dt><dd>Art arda başarınca kazanılır: Demir Kalp 4 hafta içinde 3 koşu, ötekiler 5 koşu</dd><dt>Yeterli veri</dt><dd>Çoğu yetenek için 10 uygun koşu gerekir. Zincir art arda 4 hafta, Uzak Menzil iki farklı mesafe, Sakin Kalp iki dönemin her birinde en az 5 koşu ister</dd><dt>Uykuda</dt><dd>8 hafta görülmeyen yetenek soluk görünür ama silinmez</dd><dt>Zıt çift</dt><dd>Gece Kuşu ve Şafak Koşucusu aynı anda açılmaz; son 10 koşuda oranı yüksek olan açık kalır</dd></dl>' +
      '<dl class="ynt">' + all.map(a => '<dt>' + esc(a.name) + '</dt><dd>' + esc(a.tag) + '. Seviye ' + a.lvTxt.map((t, i) => ROM[i + 1] + ' ' + t).join(', ') + ' [Oyun]</dd>').join('') + '</dl>' +
      '<p class="sub">Etiketler sınırın nereden geldiğini söyler. [Bilim] bilimsel bir makale, [Kural] antrenörlükte yaygın bir kural, [Kişisel] kendi geçmişinle karşılaştırma, [Oyun] bilimsel iddiası olmayan oyun tasarımıdır.</p>'));
}
// Karakter'deki derece madalyası: harf genel puandan, herkes için aynı basamaklarla
function renderDer() {
  const p = A && A.ovr, g = RM.gradeOf(p), B = RM.BANDS, i = B.findIndex(b => b[1] === g); if (!A) return;
  $('der').innerHTML = !g ? '<h3>Koşu derecesi ' + inf('ovr') + '</h3>' + empty('Derecen için önce birkaç koşu gerekiyor.') :
    '<div class="clsBig">' + mdl('d-' + g[0], 142, 'Derece ' + g) + '<div><h3>Koşu derecen ' + g + inf('ovr') + '</h3><p>Genel puanın ' + p + '. ' + (i ? B[i - 1][1] + ' için ' + (B[i - 1][0] - p) + ' puan daha gerekiyor.' : 'Bundan yüksek derece yok.') + '</p></div></div>' + harfBas(p, l => l);
}
// 7.2–7.4 Analiz'deki "Yaşına göre derecen": yaşın ve cinsiyetin hesaba katıldığı tek yer
function renderCls() {
  const box = $('cls'); if (!box) return;
  if (!S.by) { box.innerHTML = '<h3 data-ik="kupa">Yaşına göre derecen ' + inf('cls') + '</h3><p class="verdict">Bu derece yaşına ve cinsiyetine göre hesaplanır. <a href="#ayarlar" data-to="aySen">Ayarlar</a>\'da doğum yılını gir.</p>'; return; }
  if (!CL) { box.innerHTML = '<h3 data-ik="kupa">Yaşına göre derecen ' + inf('cls') + '</h3><p class="verdict">Doğum yılı geçersiz görünüyor. <a href="#ayarlar" data-to="aySen">Ayarlar</a>\'dan düzelt.</p>'; return; }
  const P = CL.prev, pc = x => '%' + num(x, 1), sg = x => { const q = Math.round(x * 10) / 10; return (q > 0 ? '+' : q < 0 ? '−' : '') + num(Math.abs(q), 1) + ' puan'; };
  const vs = (a, b, ap, bp) => !b ? '–' : b + ' → ' + (a || '–') + (ap != null && bp != null ? '<br><small class="mute">' + sg(ap - bp) + '</small>' : ''), now = (g, p) => g ? rarB(g) + (p != null ? '<br><small class="mute">' + pc(p) + '</small>' : '') : '–';
  const used = CL.used.map(x => x.n + ' ' + pc(x.p)), how = CL.used.length > 1 ? 'Derecen, son 12 aydaki derecelerinin en iyi ikisinin ortalaması: ' + used.join(' ve ') + '.' : used.length ? 'Derecen, son 12 aydaki tek mesafeden geliyor: ' + used[0] + '.' : '';
  const effRow = (nm, c, pv) => '<tr><td><b>' + nm + '</b><br><small class="mute">' + (c ? esc(c.n + ' ' + fmtT(c.s)) : 'son 12 ayda yok') + '</small></td><td class="r">' + (c ? now(c.g, c.p) : '–') + '</td><td class="r">' + vs(c && c.g, pv && pv.g, c && c.p, pv && pv.p) + '</td></tr>';
  const ae = CL.aero, pa = P.aero, aeTxt = !ae ? 'VDOT yok' : 'VDOT ' + num(ae.v, 1) + (ae.q ? ', yaşıtlarının yaklaşık ' + (ae.q.hi ? '%90 kadarından yüksek' : '%' + Math.round(ae.q.p) + ' kadarından yüksek') : '; bu yaş için karşılaştırma tablosu yok');
  const dizi = CL.g ? '<div class="clsBig">' + mdl('d-' + CL.g[0], 142, 'Derece ' + CL.g) + '<div><h3>Yaşına göre derecen ' + esc(CL.g) + inf('cls') + '</h3><p>Yaş derecen ' + pc(CL.p) + '. Senin yaşında %100, dünyanın en iyisi demek. ' + (P.g ? 'Bir yıl önce ' + (P.g === CL.g ? 'de ' : '') + esc(P.g) + ' idi (' + pc(P.p) + ').' : '') + '</p></div></div>'
      : '<h3 data-ik="kupa">Yaşına göre derecen ' + inf('cls') + '</h3>' + empty('Derecen için son 12 ayda en az bir 5K, 10K ya da yarı maraton koşman gerekiyor.');
  box.innerHTML = dizi + '<p class="sub">Karakter ekranındaki harfler herkes için aynı basamaklardan gelir, bu yüzden buradakilerden farklı olabilir.</p>' + more('Mesafelerine göre', (how ? '<p class="sub">' + esc(how) + '</p>' : '') +
    '<div class="scroll"><table class="nums"><tr><th></th><th class="r">Şimdi</th><th class="r">Bir yıl önce</th></tr>' +
    '<tr><td><b>Genel</b><br><small class="mute">' + (CL.used.length ? CL.used.map(x => x.n).join(' + ') : 'son 12 ayda yok') + '</small></td><td class="r">' + now(CL.g, CL.p) + '</td><td class="r">' + vs(CL.g, P.g, CL.p, P.p) + '</td></tr>' +
    effRow('Sürat', CL.spd, P.spd) + effRow('Dayanıklılık', CL.end, P.end) +
    '<tr><td><b>Aerobik motor</b> <small class="mute">yaklaşık</small><br><small class="mute">' + esc(aeTxt) + '</small></td><td class="r">' + (ae && ae.g ? rarB('≈' + ae.g) : '–') + '</td><td class="r">' + vs(ae && ae.g && '≈' + ae.g, pa && pa.g && '≈' + pa.g) + '</td></tr></table></div>' +
    '<p class="sub">Karşılaştırma WMA yaş derecesi tablolarıyla yapıldı (Alan Jones, sürüm ' + esc(CL.ver) + '): ' + (CL.female ? 'kadın' : 'erkek') + ', doğum yılı ' + CL.by + '. B ve üstü WMA\'nın resmî basamaklarıdır; C ile F arasını K.A.U ekledi.</p>') +
    more('Basamaklar ve kaynaklar', '<dl class="basis"><dt>S+</dt><dd>%90 ve üstü: dünya klasmanı</dd><dt>S</dt><dd>%80–90: ulusal klasman</dd><dt>A</dt><dd>%70–80: bölgesel klasman</dd><dt>B</dt><dd>%60–70: yerel klasman</dd><dt>C</dt><dd>%50–60</dd><dt>D</dt><dd>%40–50: büyük yarışları bitiren ortalama erkek</dd><dt>E</dt><dd>%30–40</dd><dt>F</dt><dd>%30 altı</dd></dl>' +
      '<p class="sub">Yaş derecesi, yaşın ve cinsiyetin için o mesafedeki dünya düzeyi sürenin senin sürene oranıdır. Yalnız doğum yılın bilindiği için yaşın bir yıl şaşabilir; 20–35 yaş arasında bu, sonucu değiştirmez.</p>' +
      '<p class="sub">Aerobik motorun derecesi yaklaşıktır: VDOT koşularından tahmin edilir, karşılaştırıldığı tablo ise laboratuvarda ölçülmüş VO2max değerleridir (FRIEND, Kaminsky 2015; şimdilik 20–39 yaş). Altıgende Kondisyonun 3 ay öncesine göre değişimi okla gösterilir.</p>');
}
function radar() {
  const svg = $('radar'), CX = 196, CY = 161, R = 77, n = 6, P = (i, r) => { const a = (-90 + i * 60) * Math.PI / 180; return [CX + Math.cos(a) * r, CY + Math.sin(a) * r]; };
  const poly = (vals, f) => vals.map((v, i) => P(i, R * (.2 + (v || 0) / 99 * .8) * f).map(f1).join(',')).join(' '), halka = k => Array.from({length: n}, (_, i) => P(i, R * k).map(f1).join(',')).join(' ');
  const now = A.stats.map(s => s.score), old = A30 ? A30.stats.map(s => s.score) : null;
  const dur = reduce || svg._son === now.join(); svg._son = now.join();
  let sd = 7, g = '<g style="opacity:var(--gok)">'; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 120; i++) { const y = rnd() ** 1.5 * 330, m = rnd() ** 5; g += '<circle cx="' + f1(rnd() * 390) + '" cy="' + f1(y) + '" r="' + (.35 + m * .75).toFixed(2) + '" fill="var(--' + (rnd() > .7 ? 'cek' : 'ink') + ')" opacity="' + ((.16 + m * .75) * (1 - y / 360)).toFixed(2) + '"/>'; }
  g += '</g><g fill="none" stroke="var(--ink)" stroke-width=".8"><polygon points="' + halka(1) + '" stroke-opacity=".22"/><polygon points="' + halka(.6) + '" stroke-opacity=".11"/>' + now.map((_, i) => '<path d="M' + CX + ' ' + CY + 'L' + P(i, R).map(f1).join(' ') + '" stroke-opacity=".1"/>').join('') + '</g>';
  if (old) g += '<polygon points="' + poly(old, 1) + '" fill="none" stroke="var(--ink)" stroke-opacity=".6" stroke-dasharray=".1 4" stroke-linecap="round" stroke-width="1.5"/>';
  g += '<polygon id="rp" points="' + poly(now, dur ? 1 : 0) + '" fill="url(#gokIc)" stroke="var(--hale)" stroke-width="1.3" stroke-linejoin="round"/>';
  g += '<g id="rh" style="transition:opacity .5s' + (dur ? '' : ';opacity:0') + '">' + iz('M' + poly(now, 1).split(' ').join('L') + 'Z', 'var(--hale)', 1.2, '', .9) + now.map((v, i) => { const [x, y] = P(i, R * (.2 + (v || 0) / 99 * .8)); return nur(x, y, 11 + (v || 0) * .17, 'nur', 1.5 + (v || 0) * .016); }).join('') + '</g>';
  const LB = [[196, 61, 'middle'], [274, 121, 'start'], [274, 198, 'start'], [196, 255, 'middle'], [118, 198, 'end'], [118, 121, 'end']];
  A.stats.forEach((s, i) => { const [x, y, a] = LB[i], m = statMark(s.key); g += '<text class="v" x="' + (m && m.g && !m.a ? x - {end: 8, middle: 4, start: 0}[a] : x) + '" y="' + y + '" text-anchor="' + a + '">' + (s.score ?? '–') + (m && m.g ? '<tspan class="g" dx="9">' + m.g + '</tspan>' : '') + (m && m.a ? '<tspan dx="12" class="' + m.c + '">' + m.a + '</tspan>' : '') + '</text><text x="' + x + '" y="' + (y + 16) + '" text-anchor="' + a + '">' + esc(s.name) + '</text>'; });
  svg.innerHTML = g;
  // harfin yerine aynı harfin rozeti oturur (yazı ekran okuyucu ve hizalama için durur)
  svg.querySelectorAll('tspan.g').forEach(t => { const a = t.getExtentOfChar(0); t.closest('text').insertAdjacentHTML('afterend', '<image class="rz" href="' + rzAd(t.textContent) + '" width="22" height="22" x="' + f1(a.x - 5) + '" y="' + f1(a.y + a.height / 2 - 11) + '"/>'); });
  if (dur) return;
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
  // Uygulamanın açılmadığı günlerin önerisi son açılıştaki plandır (bildirimler de onu söyledi). Bugününki de önce eklenir: bugünkü koşu bu açılıştan önce yapılmış olabilir
  const adv=[...(m.adv||[]),...(m.next||[]).filter(x=>x.d<=d)].filter(x=>d-x.d<180*DAY);
  m.next=COACH.upcoming(A);
  if(w.kind!=='done'){
    const zones = RM.hrZones(A.lthr), at = Date.now();
    const row={d,at,kind:w.kind,type:w.type,text:w.text,e2:COACH.easyHi(A),km:w.km??null,min:w.min??null,body:!!(w.body||w.health||w.rec)};
    if (['easy', 'rec', 'long'].includes(w.kind)) {
      const easy = COACH.easyZone(A), hr = w.kind === 'rec' ? zones[0] : easy || zones[1];
      Object.assign(row, { hrLo: hr.lo, hrHi: hr.hi, vLo: easy?.vLo ?? null, vHi: easy?.vHi ?? null, src: easy?.src ?? null });
    }
    // Aynı metinle sınırlar değişebilir. Önceki önerinin saatini ve değerlerini koru.
    const prev = adv.at(-1);
    if (COACH.dayStart(at) === d && ['d', 'kind', 'text', 'hrLo', 'hrHi', 'vLo', 'vHi', 'src'].some(k => prev?.[k] !== row[k])) adv.push(row);
  }
  // ekibin günlük kaydı: ertesi günün sözü ve gün içi kararlılık. Koşu bitince sabahki kayıt korunur
  const K=S.ekip&&COACH.ekip(A); if(K)A.ekg=m.ekg=EKIP.hoca.isle(m.ekg||[],K.kayit);
  A.adv=m.adv=adv.slice(-300); // günde en çok iki kayıt: planın önerisi ve uygulama açılınca söylenen
  const id=S.goalT&&S.goalD?S.goalT+'/'+S.goalD:'';
  if(id){
    m.plans=(m.plans||[]).slice(-32);
    if(!m.plans.some(x=>x.id===id&&x.ws===p.ws))m.plans.push({id,ws:p.ws,km:p.targetKm,rows:p.ses.map(s=>s.text)});
  }
  LS.set('kl.cm',m);
}
// Ekibin hesabında yakalanan hata (ekip/ortak.js): uygulama güvenli sözle sürer, son 20 hata yedeğe giren kl.cm.hata'da kalır
EKIP.ortak.kaydet = h => setTimeout(() => { const m = LS.get('kl.cm', {}); m.hata = [...(m.hata || []), h].slice(-20); LS.set('kl.cm', m); });
// antrenörün sorusu: düğmeler ya da verilen cevap (say: cevaba karşılık sözü)
const askHtml = (q, say) => { const id = 'askQ' + (askHtml.n = (askHtml.n || 0) + 1); return '<div class="ask" data-ask="' + esc(q.key) + '" data-f="' + q.f + '"><p class="q" id="' + id + '">' + esc(q.q) + '</p>' + (q.a != null ? '<p class="me">' + esc(q.opts.find(o => o[0] === q.a)?.[1] || q.a + ' puan') + '<button type="button" data-ans="">Değiştir</button></p>' + (say ? '<p class="lead" role="status">' + esc(say) + '</p>' : '') : '<div class="opts" role="group" aria-labelledby="' + id + '">' + q.opts.map(o => '<button type="button" data-ans="' + o[0] + '">' + esc(o[1]) + '</button>').join('') + '</div>') + '</div>'; };
function kJournal(r) {
  const k=r?'run'+r.id:'day'+COACH.lday(A.now), o=S.journal?.[k]||{};
  const pick=(label,name,opts)=>'<label>'+label+'<select data-j="'+name+'">'+opts.map(([value,text])=>'<option value="'+value+'"'+(String(o[name]||'')===String(value)?' selected':'')+'>'+text+'</option>').join('')+'</select></label>';
  const html=r?pick('Ne kadar zorlandın?', 'effort',[['','Seçmedim'],...Array.from({length:10},(_,i)=>[i+1,(i+1)+({1:' (çok kolay)',5:' (orta)',10:' (en zor)'}[i+1]||'')])])+pick('Koşuda ne dikkatini çekti?','reason',[['','Seçmedim'],['hill','Yokuş'],['wind','Rüzgâr'],['heat','Sıcak'],['sleep','Uykusuzluk'],['stop','Mola'],['race','Yarış'],['food','Az yemek'],...(S.ekip?[['full','Tok karnına koşmak'],['stitch','Yan tarafta sancı'],['uydum','Yanımdakine uydum']]:[]),['tired','Yorgunluk'],['pace','Hızlı başlangıç']]):
    pick('Bugün nasıl hissediyorsun?','state',[['','Seçmedim'],['normal','Her zamanki gibi'],['tired','Yorgun hissediyorum'],['stop','Dinlenmek istiyorum']])+pick('Ağrı ya da sızı var mı?','pain',[['','Seçmedim'],['0','Yok'],['1','Hafif, koşarken geçiyor'],['2','Koşuda artıyor ya da ertesi sabah sürüyor'],['3','Topallatıyor, yük vermek zor']])+pick('Hastalık belirtisi var mı?','ill',[['','Seçmedim'],['no','Yok'],['up','Boyun üstü: burun akıntısı, hafif boğaz'],['down','Boyun altı: ateş, öksürük, kas ağrısı'],...(S.ekip?[['acil','Göğüs ağrısı, çarpıntı, bayılma']]:[])])+pick('Bugün ayırabileceğin süre','minutes',[['','Fark etmez'],...[10,15,20,25,30,40,45,60,75,90].map(v=>[v,v+' dakika'])]);
  return '<div data-journal="'+esc(k)+'">'+more(r?'Bu koşu nasıl geçti?':(S.ekip&&A&&!COACH.ekip(A).satir.find(x=>x.kim==='beden').acik?'<span class="ekr">'+ekImg('beden',44,ekDurum().beden)+'</span><span class="eka"><b>Eir\'e söyle</b></span>':S.ekip?'Eir\'e söyle':'Bugünkü planı hâline göre ayarla'),html+(r&&st.lt?.[r.id]>0?pick('Bu koşu planlı bir eşik testi miydi?','field',[['','Seçmedim'],['yes','Evet'],['no','Hayır, eşik hesabına katma']]):'')+'<button type="button" data-save-j>Kaydet</button>')+(!r&&S.ekip&&A&&!S.dur&&!S.ara?'<div class="eira"><button type="button" data-eirac="durum.liste">'+eirBaska()+'</button></div>':'')+'</div>';
}
document.addEventListener('click',e=>{const b=e.target.closest('#figSeg button');if(b){LS.set('kl.fig',b.dataset.k);renderChar();}});
document.addEventListener('click', e => { // sohbet: tek dokunuşluk cevap günlüğe yazılır, "Değiştir" soruyu geri getirir
  const b = e.target.closest('[data-ans]'), el = b && b.closest('[data-ask]'); if (!el) return;
  const J = S.journal ||= {}, o = {...J[el.dataset.ask]}, f = el.dataset.f; delete o[f]; delete o.chat; delete o.gun;
  if (b.dataset.ans) { o[f] = b.dataset.ans; if (f === 'effort') o.chat = 1; if (S.ekip && el.dataset.ask.startsWith('run')) o.gun = COACH.lday(Date.now()); } // gun: cevabın günü, karşılığı ertesi güne kalmaz
  if (Object.keys(o).length) J[el.dataset.ask] = o; else delete J[el.dataset.ask];
  const y = scrollY; LS.set('kl.set', S); recompute(); scrollTo(0, y); // kart yeniden çizilir, ekran yerinde kalır
});
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-save-j]')?.closest('[data-journal]');if(!el)return;
  const key=el.dataset.journal,val=Object.fromEntries(Array.from(el.querySelectorAll('[data-j]')).filter(x=>x.value).map(x=>[x.dataset.j,x.value]));
  S.journal||={};for(const k of ['miss','painYer','painGece','chat','gun'])if(S.journal[key]?.[k]!=null)val[k]=S.journal[key][k]; // sohbette verilen cevap formla silinmez
  const acil=val.ill==='acil';if(acil)delete val.ill;
  if(Object.keys(val).length)S.journal[key]=val;else delete S.journal[key];
  if(acil)COACH.eir.basla(COACH.eir.ctx(A),'neden.acil');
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
  if (n.gor) mem.gor = n.gor; // yeni düzende son koşunun hangi konusu hangi gün okundu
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
  // Form o koşu başlarkenki form, ara bir önceki koşudan o koşuya geçen gün, lif eğilimi o koşunun yoğunluk bölgesi.
  let V;
  if (useLast) {
    const d = A.dec[last.id], dOk = d && d.s && d.p != null, dVar = d === 0 || d && 'ky' in d, k = COACH.lday(last.t), prev = A.runs[A.runs.length - 2];
    const m = COACH.mixOf([last], A.measuredHr || A.hrOf, A.lthr), z = m ? m.findIndex(x => x > 0) : -1, why = last.time < 2400 || dVar ? 'ölçülmedi' : 'bekleniyor';
    V = {tsb: A.formAt(last.t).form, drift: dOk ? d.p : null, dLbl: dOk ? dTxt(d.p) : why, dSub: dOk ? 'bu koşuda' : last.time < 2400 ? 'koşu 40 dakikadan kısa' : dVar ? 'bu koşu kıyasa uygun değil' : 'koşu verisi bekleniyor', fib: ['Dayanıklılık', 'Dengeli', 'Güç'][z] || '–',
      cad: lc, stride: lc ? last.v / (lc / 60) : null, gap: prev ? k - COACH.lday(prev.t) : 99, gSub: 'koşudan önceki ara'};
  } else V = {tsb: P.tsb, drift: P.drift ? P.drift.med : null, dLbl: P.drift ? dTxt(P.drift.med) : P.decN ? 'ölçülmedi' : 'bekleniyor', dSub: P.drift ? P.drift.n + ' koşudan' : P.decN ? 'uygun koşu yok' : 'koşu verisi bekleniyor', fib,
    cad: P.cad, stride: P.stride, gap: P.gap, gSub: P.gap >= 4 ? 'koşucun soluyor' : 'son koşundan beri'};
  const look = useLast ? {...P.look, v: last.v, cad: lc || P.look.cad, bpm: Math.round(A.hrOf(last)) || P.look.bpm, fat: RM.clamp(-(V.tsb + 10) / 25, 0, 1), drift: V.drift || 0, fade: V.gap >= 4 && V.gap < 99 ? RM.clamp((V.gap - 3) / 25, 0, 0.7) : 0} : P.look;
  for (const b of $('figSeg').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.k === (useLast ? 'last' : 'avg'));
  RUNNER.mount($('runner'), {...look, kadin: !!S.female}, [{a: 'head', k: useLast ? 'Önceki form' : 'Form', v: sgnN(V.tsb)}, {a: 'heart', k: 'Nabız kayması', v: V.dLbl}, {a: 'thigh', k: 'Lif eğilimi', v: V.fib}, {a: 'shoe', k: 'Kadans', v: V.cad ? Math.round(V.cad) + ' /dk' : '–'}]);
  $('clsWhy').textContent = P.cls.why;
  const nCad = A.runs.filter(r => r.cad > 120).slice(-20).length;
  $('runLook').textContent = useLast ? 'Koşucu, son koşunun temposuyla (' + F(1000 / last.v) + '/km) ' + (lc ? 've adım hızıyla koşuyor.' : 'koşuyor. O koşuda adım kaydı olmadığı için adım hızı önceki koşularından geliyor.')
    : P.cad && P.stride ? 'Koşucu, son ' + nCad + ' koşundaki olağan adım hızın ve adım boyunla koşuyor (' + F(1000 / (P.stride * P.cad / 60)) + '/km).' : 'Adım kaydı olan koşun yok; koşucu varsayılan bir tempoda koşuyor.';
  $('fiber').innerHTML = '<div class="fr"><span>Dayanıklılık</span>' + inf('fiber') + '<span>Güç</span></div><div class="ftr"><i style="left:50%" data-l="' + ((P.ft ?? 0.5) * 100).toFixed(1) + '"></i></div><p class="sub">' + (P.ft != null ? 'Lif eğilimi: işaret, koşularının kaslarını daha çok dayanıklılığa mı güce mi geliştirdiğini gösterir.' : 'Lif eğilimi için nabzı kayıtlı koşu gerekiyor.') + '</p>';
  requestAnimationFrame(() => requestAnimationFrame(() => { const i = $('fiber').querySelector('i'); if (i) i.style.left = i.dataset.l + '%'; }));
  $('traits').innerHTML = [[V.drift != null ? dTxt(V.drift) : '–', 'Nabız kayması', V.dSub, 'drift'], [V.cad ? Math.round(V.cad) : '–', 'Kadans', V.stride ? 'adım ' + num(V.stride, 2) + ' m' : '', 'cad'], [V.gap < 99 ? V.gap : '–', 'Ara (gün)', V.gSub, 'gap']]
    .map(([v, l, s, k]) => '<div><div class="n">' + esc(v) + '</div><span>' + l + inf(k) + '</span><small>' + esc(s) + '</small></div>').join('');
  // bu ay ne değişti (30 gün önceki profile göre) + sonraki sınıfa ne kadar var
  const Q = PROF30, row = (l, a, b, d, upGood) => '<span>' + l + '</span><b>' + esc(a) + ' → ' + esc(b) + '</b><i class="' + (d == null || Math.abs(d) < 1e-9 ? 'eq">•' : (d > 0) === upGood ? 'up">' + (d > 0 ? '▲' : '▼') : 'down">' + (d > 0 ? '▲' : '▼')) + '</i>';
  const ftS = f => f == null ? '–' : '%' + Math.round(f * 100);
  $('charLog').innerHTML = '<div class="k">Son 30 günde</div><div class="chg">' + (Q ? [
    '<span>Sınıf</span><b>' + esc(Q.cls.name === P.cls.name ? P.cls.name + ' (aynı)' : Q.cls.name + ' → ' + P.cls.name) + '</b><i class="eq">' + (Q.cls.name === P.cls.name ? '•' : '★') + '</i>',
    row('Güce yatkınlık', ftS(Q.ft), ftS(P.ft), P.ft != null && Q.ft != null ? Math.round(P.ft * 100) - Math.round(Q.ft * 100) : null, true),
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
  if (P.ft >= 0.6) return 'Dengeli sınıfına geçmek için son ' + COACH.WIN.prof / 7 + ' haftadaki kolay koşu payın yaklaşık ' + pc(easyFor(0.59)) + ' olmalı; şimdi ' + pc(e) + '.';
  if (P.ft > 0.35) return 'Dizel sınıfına geçmek için son ' + COACH.WIN.prof / 7 + ' haftadaki kolay koşu payın yaklaşık ' + pc(easyFor(0.34)) + ' olmalı; şimdi ' + pc(e) + '.';
  return 'Dizel, koşuların %80\'ini kolay tutma kuralına en yakın sınıf. Burada kalmak gelişmenin en sağlam yolu.';
}

// 4.1 Ayarlar > Veri ve yedek: telefonda ne var, ne kadar yer tutuyor
async function dbState() {
  const el = $('dbState'); if (!el) return; const nH = Object.values(st.perf).filter(p => p && p.hr).length, nW = HC.d && HC.d.days ? HC.d.days.length : 0;
  if($('bkPrevious')){
    try{$('bkPrevious').hidden=!(await DATA.checkpoint())}catch{$('bkPrevious').hidden=true}
  }
  let t = 'Telefonda ' + st.runs.length + ' koşu (' + nH + ' tanesi nabızlı), ' + Object.values(PS.p).filter(Boolean).length + ' rota çizgisi ve ' + nW + ' günün sağlık kaydı var';
  try { const E = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null; if (E && E.usage != null) t += '; toplam ' + num(E.usage / 1048576, 1) + ' MB'; } catch (e) {} t += '.';
  const ay = LS.get('kl.ayna', null);
  if (FS()) t += ay && ay.at ? ' Son otomatik yedek: ' + dshort(ay.at) + ' ' + new Date(ay.at).toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'}) + '. Telefon bu veriyi silerse açılışta yedekten geri yüklenir. ' + (ay.ad && ay.ad.length && !ay.dErr ? 'Bir kopyası da telefonunun Documents (Belgeler) › K.A.U klasöründe duruyor ve uygulamayı silsen de orada kalır. Geri yüklemek için aşağıdaki İçe aktar düğmesiyle o dosyayı seç.' : 'Uygulamayı silmeden önce yedeği dışa aktar.') + (ay.err ? ' Son yedek yazılamadı: ' + ay.err + '.' : '') : ' Otomatik yedek ilk kayıttan sonra yazılacak.';
  else try { if (navigator.storage && navigator.storage.persisted && !await navigator.storage.persisted()) t += ' Telefonda yer çok azalırsa sistem bu veriyi silebilir; ara sıra yedeği dışa aktar.'; } catch (e) {}
  if (!DATA.DB.ok) t += ' Telefonun geniş kayıt alanı açılamadı; veriler şimdilik 5 MB\'lık küçük bir alanda duruyor.';
  if (DATA.DB.err) t += ' Son kayıt başarısız: ' + DATA.DB.err + '.';
  el.textContent = t;
}
// Kalıcı ayna (yalnız APK 1.9+, Filesystem eklentisi): her kayıttan birkaç sn sonra tam yedek uygulamanın kendi klasörüne (Directory.Data).
// WebView verisi (IndexedDB, localStorage) silinirse açılışta buradan geri yüklenir. Bu klasör yalnız uygulama kaldırılınca ya da "verileri temizle" ile gider.
// shortcut: dosya doğrudan üzerine yazılır (geçici dosya + yeniden adlandırma yok); yazarken uygulama kapanırsa ayna bozulabilir ama IndexedDB'deki asıl kayıt yerinde kalır.
// Aynı yedek herkese açık Documents/K.A.U klasörüne de yazılır: uygulama kaldırılınca silinmez. Ayda bir dosya, son 3 ay durur.
const AYNA = 'kau-ayna.json', FS = () => NATIVE && window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Filesystem;
let aynaT = 0;
DATA.DB.onSave = () => { if (!FS()) return; clearTimeout(aynaT); aynaT = setTimeout(aynaYaz, 4000); };
async function aynaYaz() {
  try { const txt = JSON.stringify(DATA.backup(st, PS, HC.d)); await FS().writeFile({path: AYNA, data: txt, directory: 'DATA', encoding: 'utf8'}); LS.set('kl.ayna', {at: Date.now(), n: st.runs.length, mb: txt.length / 1048576, ...await belgeYaz(txt, LS.get('kl.ayna', {}))}); }
  catch (e) { LS.set('kl.ayna', {...LS.get('kl.ayna', {}), err: (e && e.message) || String(e)}); }
  dbState();
}
async function belgeYaz(txt, {ad = [], ek = ''}) { // ad: yazdığımız dosyalar, eskiden yeniye
  const yaz = async e => { const path = 'K.A.U/kau-yedek-' + new Date().toLocaleDateString('sv-SE').slice(0, 7) + e + '.json'; await FS().writeFile({path, data: txt, directory: 'DOCUMENTS', encoding: 'utf8', recursive: true}); return path; };
  if (!st.runs.length && !(HC.d && HC.d.days && HC.d.days.length)) return {ad, ek}; // boş kayıt eski yedeğin yerine geçmesin
  let p; try { p = await yaz(ek); } catch (e) { // uygulama yeniden kurulduysa Android eski dosyaya yazdırmaz: yeni adla dene
    const yeni = '-' + Date.now().toString(36); try { p = await yaz(yeni); ek = yeni; } catch (e2) { return {ad, ek, dErr: (e2 && e2.message) || String(e2)}; } }
  ad = [...ad.filter(x => x !== p), p];
  while (ad.length > 3) await FS().deleteFile({path: ad.shift(), directory: 'DOCUMENTS'}).catch(() => {});
  return {ad, ek};
}
// açılışta telefonda hiç koşu yoksa (veri silinmiş) aynadan birleştirerek geri yükle; dönen: geri gelen koşu sayısı
async function aynaOku() {
  if (!FS()) return 0;
  try{const {data}=await FS().readFile({path:AYNA,directory:'DATA',encoding:'utf8'}), mirror=JSON.parse(data);
    if(st.runs.length){const current=new Set(st.runs.map(x=>x.id));if(mirror.st?.runs?.some(x=>!current.has(x.id))){
      const copy=AYNA+'.onceki'; await FS().writeFile({path:copy,directory:'DATA',encoding:'utf8',data});
      INFO='Otomatik yedekte, uygulamanın listesinde olmayan koşular var. O yedeğin bir kopyası telefonda saklandı.';}return 0;}
    const R=DATA.restore(st,PS,HC.d,mirror); HC.d=R.well; Object.assign(S,LS.get('kl.set',{}));kEksikler();
    await DATA.save(st); await DATA.put('polys', PS); if (HC.d) await DATA.put('well', HC.d); return R.n.runs; } catch (e) { return 0; } // dosya yoksa (ilk kurulum) sessizce geç
}
// 4.2 Yedek: APK'da Filesystem + Share eklentileriyle (yeni APK), yoksa Web Share ile dosya, tarayıcıda indirme
 $('bkOut').insertAdjacentHTML('afterend','<button type="button" id="bkPrevious" class="ghost" hidden>Son içe aktarmadan önceki yedeği indir</button>');
 $('bkOut').addEventListener('click',()=>exportRecords());
 $('bkPrevious').addEventListener('click',async()=>{try{const copy=await DATA.checkpoint();if(copy)await exportRecords(copy)}catch(e){$('bkState').textContent='O yedek okunamadı.'}});
 async function exportRecords(copy){
  const msg = t => { $('bkState').textContent = t; }, name = (copy?'kau-onceki-':'kau-yedek-') + new Date().toLocaleDateString('sv-SE') + '.json';
  const txt = JSON.stringify(copy||DATA.backup(st, PS, HC.d)), P = window.Capacitor && Capacitor.Plugins, mb = num(txt.length / 1048576, 1) + ' MB';
  try {
    if (NATIVE && P.Filesystem && P.Share) { const {uri} = await P.Filesystem.writeFile({path: name, data: txt, directory: 'CACHE', encoding: 'utf8'}); await P.Share.share({title: 'K.A.U yedeği', files: [uri], dialogTitle: 'Yedeği nereye kaydedeyim?'}); return msg(name + ' (' + mb + ') hazırlandı; Drive, e-posta ya da Dosyalar\'a kaydedebilirsin.'); }
    const f = typeof File === 'function' ? new File([txt], name, {type: 'application/json'}) : null;
    if (f && navigator.canShare && navigator.canShare({files: [f]})) { await navigator.share({files: [f], title: 'K.A.U yedeği'}); return msg(name + ' (' + mb + ') paylaşıldı.'); }
    if (NATIVE) return msg('Telefonundaki uygulama sürümü dosya kaydedemiyor. Önce uygulamanın yeni sürümünü kur.');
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
$('rpHepsi').checked = !!LS.get('kl.rpHepsi', 0);
$('rpHepsi').addEventListener('change', () => LS.set('kl.rpHepsi', $('rpHepsi').checked ? 1 : 0));
$('rpOut').addEventListener('click', async () => {
  const msg = t => { $('rpState').textContent = t; }, btn = $('rpOut');
  if (!A) return msg('Rapor için önce koşuların işlenmeli.');
  btn.disabled = true; msg('Rapor hazırlanıyor…');
  try {
    if (!window.jspdf) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'pdf/jspdf.umd.min.js'; s.onload = ok; s.onerror = () => no(Error('PDF kütüphanesi yüklenemedi')); document.head.appendChild(s); });
    const [metin, baslik] = await Promise.all(['metin', 'baslik'].map(async f => b64(new Uint8Array(await (await fetch('pdf/' + f + '.ttf')).arrayBuffer()))));
    const pdf = REPORT.pdf(REPORT.build({saat: Date.now(), A, S, st, well: HC.d, prof: PROF, cl: CL, kg: +S.kg || icuKg() || (st.profile && st.profile.weight) || null, kilo: kgTrend(HC.d && HC.d.days), defter: S.ekip ? COACH.eir.defter(A).map(n => n.metin) : [], memo: $('rpMemo').value, hepsi: $('rpHepsi').checked}), window.jspdf.jsPDF, {metin, baslik}, await REPORT.gorsel(S.ekip ? ekDurum() : COACH.ekipDurum(A), pira()));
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
    if((st.runs.length||HC.d?.days?.length||preview.unknown)&&!await sor('Yedeği ekle','Yedekte '+preview.runs+' koşu ve '+preview.days+' günün sağlık kaydı var. '+(preview.unknown?'Bu yedeğin senin hesabına ait olup olmadığı anlaşılamadı. ':'')+'Telefondaki kayıtlar silinmeden bunlar da eklensin mi?','Ekle'))return;
    if(!DATA.DB.ok)throw Error('Telefonun kayıt alanı açılamadı, bu yüzden hiçbir şey değiştirilmedi.');
    await DATA.put('beforeImport',DATA.backup(st,PS,HC.d));if(DATA.DB.err)throw Error('Telefondaki kayıtların önce kopyası alınamadı, bu yüzden hiçbir şey değiştirilmedi.');
    if(KUR.acik&&!st.runs.length)localStorage.removeItem('kl.set'); // kurulumda yalnız saat seçilmiştir, yedekteki ayarların yerini tutmasın
    const R=DATA.restore(st,PS,HC.d,b);HC.d=R.well;Object.assign(S,LS.get('kl.set',{}));LS.set('kl.set',S);kEksikler();medalSync.sent=false;
    await DATA.save(st); await DATA.put('polys', PS); if (HC.d) await DATA.put('well', HC.d); polyCache.clear();
    $('bkState').textContent = DATA.DB.err ? 'Okundu ama kaydedilemedi: ' + DATA.DB.err : 'İçe aktarıldı: ' + R.n.runs + ' yeni koşu, ' + R.n.perf + ' nabız kaydı, ' + R.n.well + ' günlük sağlık kaydı, ' + R.n.ls + ' ayar. Telefonda zaten olan kayıtlar değişmedi.' + (R.n.ls ? ' Ayarların geçmesi için uygulamayı yeniden aç.' : '');
    buildRoutes(); if (st.runs.length) recompute(); dbState(); ayarYaz(); if (KUR.acik) KUR.yedek($('bkState').textContent);
  } catch (err) { $('bkState').textContent = 'İçe aktarılamadı. ' + (err instanceof SyntaxError ? 'Seçtiğin dosya bir K.A.U yedeği değil.' : /\.$/.test(err.message) ? err.message : 'Yedek dosyası bozuk görünüyor (' + (err.message || err) + ').'); if (KUR.acik) KUR.yedek($('bkState').textContent); } // noktayla biten hata zaten kullanıcıya yazılmış cümledir
});
// Huawei'nin verdiği dosyalardan eski günler (huawei.js); eklemeden önce ne bulunduğu gösterilir
$('hwIn').addEventListener('click', () => $('hwFile').click());
$('hwFile').addEventListener('change', async e => {
  const F = [...(e.target.files || [])], msg = t => { $('hwState').textContent = t; }, btn = $('hwIn'); e.target.value = ''; if (!F.length) return;
  btn.disabled = true;
  try {
    if (F.some(f => /\.zip$/i.test(f.name))) throw Error('Bu bir ZIP dosyası. Önce Dosyalarım uygulamasında şifrenle aç, sonra içindeki JSON dosyalarını seç.');
    const T = HUAWEI.yeni(); for (const [i, f] of F.entries()) { msg('Okunuyor: ' + (i + 1) + '. dosya, toplam ' + F.length); await HUAWEI.oku(T, HUAWEI.dosyaParca(f)); }
    const AD = {rhr: 'dinlenik nabız', sl: 'uyku süresi', ss: 'uyku puanı', shr: 'uykudaki nabız', hrv: 'HRV', kg: 'kilo'}, bak = () => HUAWEI.birlestir(HC.d && HC.d.days || [], T, bugunYmd());
    let R = bak(); const yok = R.yok.length ? ' Telefondaki günlerle uyuşmadığı ya da karşılaştırılamadığı için alınmayanlar: ' + R.yok.map(k => AD[k]).join(', ') + '.' : '', tar = d => new Date(d + 'T12:00').toLocaleDateString('tr-TR', {day: 'numeric', month: 'long', year: 'numeric'});
    if (!R.gun) return msg((T.kayit ? 'Dosyalarda telefonunda olmayan bir gün bulunamadı.' : 'Bu dosyalarda uyku, dinlenik nabız ya da kilo kaydı bulunamadı. Klasördeki öteki JSON dosyalarını da dene.') + yok);
    if (!await sor('Eski kayıtları ekle', R.gun + ' güne kayıt eklenecek. İlk gün ' + tar(R.ilk) + ', son gün ' + tar(R.son) + '. ' + Object.entries(R.n).map(([k, v]) => AD[k][0].toLocaleUpperCase('tr') + AD[k].slice(1) + ': ' + v + ' gün').join(', ') + '.' + yok + ' Eklensin mi?', 'Ekle')) return msg('Hiçbir şey eklenmedi.');
    if (!DATA.DB.ok) throw Error('Telefonun kayıt alanı açılamadı, bu yüzden hiçbir şey değiştirilmedi.');
    await DATA.put('beforeImport', DATA.backup(st, PS, HC.d)); if (DATA.DB.err) throw Error('Telefondaki kayıtların önce kopyası alınamadı, bu yüzden hiçbir şey değiştirilmedi.');
    R = bak(); HC.d = {v: 3, at: 0, ...HC.d, days: R.days}; await DATA.put('well', HC.d); // soru açıkken gelen kayıtlar kaybolmasın diye yeniden birleştirilir
    if (st.runs.length) recompute(); dbState(); msg(DATA.DB.err ? 'Okundu ama kaydedilemedi: ' + DATA.DB.err : R.gun + ' güne kayıt eklendi.' + yok);
  } catch (err) { msg('Eklenemedi. ' + (/\.$/.test(err.message) ? err.message : 'Dosya okunamadı (' + (err.message || err) + ').')); }
  finally { btn.disabled = false; }
});
/* ---------- Intervals.icu (yalnız APK): Huawei Health → (Huawei'nin resmi bağlantısı) → Intervals.icu → burası ---------- */
// Günlük wellness kaydı tümüyle gelir (API alan seçtirmiyor) ama yalnız 5 alan saklanır: dinlenik nabız, HRV, uyku süresi, uyku puanı,
// uykuda ortalama nabız. Koşular ayrı okunur (sync, DATA.intervalsSource); Intervals'ın kendi yük/fitness alanları ve kilo, adım vb. atılır.
// Bağlanınca bütün geçmiş, günde bir 365 gün, arada son 14 gün okunup birleştirilir. v: 4 = bütün geçmiş bir kez okundu. Hangi alanların
// geldiği yalnız sayı olarak tutulur (Ayarlar > Gelen veri), değerleri tutulmaz.
// Bugünün dinlenik nabzı gün bitene kadar değişir: okunan ara değerler o günün kaydında gi: [[saat, atım], …] olarak birikir; COACH.wellness bunlardan
// değerin günün hangi saatinde ne kadar eksik kaldığını öğrenir.
// Kimlik: Intervals.icu > Settings > Developer Settings'teki API anahtarı (Basic, kullanıcı adı "API_KEY"); sporcu kimliği boşsa 0 = anahtarın sahibi.
const HC={d:null,busy:false}; let REC=null;
const ICU = LS.get('kl.icu', {});
localStorage.removeItem('kl.icu.d'); // 2026.1212.2320 biçimi
const ICU_KEEP = {restingHR: 'rhr', hrv: 'hrv', sleepSecs: 'sl', sleepScore: 'ss', avgSleepingHR: 'shr', weight: 'kg'};
const ICU_NAME = {restingHR: 'Dinlenik nabız', hrv: 'HRV (RMSSD)', sleepSecs: 'Uyku süresi', sleepScore: 'Uyku puanı', avgSleepingHR: 'Uykuda ortalama nabız', hrvSDNN: 'HRV (SDNN)', sleepQuality: 'Uyku kalitesi (1 iyi, 4 kötü)', tempWeight: 'Kilo bir önceki günden mi alındı', tempRestingHR: 'Dinlenik nabız bir önceki günden mi alındı', steps: 'Adım', weight: 'Kilo', bodyFat: 'Yağ oranı', systolic: 'Tansiyon (büyük)', diastolic: 'Tansiyon (küçük)', vo2max: 'VO2max (saatin)', spO2: 'SpO2', respiration: 'Solunum', readiness: 'Hazırlık puanı', menstrualPhase: 'Adet döngüsü', menstrualPhasePredicted: 'Adet döngüsü (tahmin)', kcalConsumed: 'Alınan kalori', ctl: 'Intervals kondisyonu (CTL)', atl: 'Intervals yorgunluk (ATL)', rampRate: 'Intervals artış hızı', ctlLoad: 'Intervals kondisyon yükü', atlLoad: 'Intervals yorgunluk yükü', sportInfo: 'Intervals spor özeti', soreness: 'Kas ağrısı (elle)', fatigue: 'Yorgunluk (elle)', stress: 'Stres', mood: 'Ruh hali', motivation: 'Motivasyon', injury: 'Sakatlık (elle)', hydration: 'Sıvı', lactate: 'Laktat', abdomen: 'Bel çevresi', baevskySI: 'Baevsky stres indeksi', bloodGlucose: 'Kan şekeri', hydrationVolume: 'Sıvı miktarı', comments: 'Not'};
const ICU_WHY = {steps: 'koşu dışı hareket, gerekmiyor', sleepQuality: 'uyku puanının kaba özeti', tempWeight: 'Intervals.icu işareti, ölçüm değil', tempRestingHR: 'Intervals.icu işareti, ölçüm değil', bodyFat: 'gerekmiyor', vo2max: 'VO2max koşularından hesaplanıyor', ctl: 'koşularından hesaplanıyor', atl: 'koşularından hesaplanıyor', rampRate: 'koşularından hesaplanıyor', ctlLoad: 'koşularından hesaplanıyor', atlLoad: 'koşularından hesaplanıyor', sportInfo: 'koşularından hesaplanıyor', hrvSDNN: 'RMSSD değeri yetiyor', systolic: 'gerekmiyor', diastolic: 'gerekmiyor'};
function hcMsg(t) { if ($('hcState')) $('hcState').textContent = t; }
async function hcSync(ask) {
  if (!NATIVE || HC.busy || !ICU.key) { if (ask) hcMsg('API anahtarını gir.'); return; } HC.busy = true;
  try {
    const ymd = t => new Date(t).toLocaleDateString('sv-SE'), id = (ICU.id || '0').replace(/^i/i, '') === '0' ? '0' : 'i' + String(ICU.id).replace(/^i/i, '');
    const full = ask || !HC.d || !HC.d.full || HC.d.v < 3 || Date.now() - HC.d.full > DAY;
    const oku = from => fetch('https://intervals.icu/api/v1/athlete/' + id + '/wellness?oldest=' + from + '&newest=' + ymd(Date.now()), {headers: {Authorization: 'Basic ' + btoa('API_KEY:' + ICU.key), Accept: 'application/json'}});
    let hepsi = full && (ask || !HC.d || !(HC.d.v >= 4)), r = await oku(hepsi ? '2000-01-01' : ymd(Date.now() - (full ? 365 : 14) * DAY));
    if (hepsi && !r.ok && ![401, 403, 429].includes(r.status)) { hepsi = false; r = await oku(ymd(Date.now() - 365 * DAY)); } // uzun aralık reddedilirse son bir yıl yine gelsin
    if (r.status === 401 || r.status === 403) { hcMsg('Intervals.icu bu anahtarı kabul etmedi. Developer Settings sayfasındaki API key ile sporcu kimliğini yeniden kontrol et.'); return; }
    if (!r.ok) { hcMsg('Intervals.icu yanıt vermedi (' + r.status + ').'); return; }
    const rows = (await r.json()) || [], has = v => v != null && v !== 0 && v !== false && v !== '' && !(Array.isArray(v) && !v.length);
    const ids=[...new Set(rows.map(q=>q.athlete_id??q.athleteId).filter(Boolean).map(String))], profileKey=ids[0]||id;
    if(ids.length>1||HC.d?.owner && HC.d.owner!==profileKey){hcMsg('Bu anahtar başka bir Intervals.icu hesabına ait. Telefondaki uyku ve nabız kayıtları değiştirilmedi.');return}
    const keep = x => { const o = {d: x.id}; for (const k in ICU_KEEP) if (typeof x[k] === 'number' && x[k] > 0 && !(k === 'weight' && x.tempWeight) && !(k === 'restingHR' && x.tempRestingHR)) o[ICU_KEEP[k]] = k === 'sleepSecs' ? x[k] / 3600 : x[k]; return o; }; // sl: saat
    const old = JSON.stringify(HC.d && HC.d.days), td = ymd(Date.now()), m = new Map(((HC.d && HC.d.days) || []).map(x => [x.d, x])); // 4.1 tam okuma da eskiyi silmez: Intervals'ın artık vermediği günler kalır
    const bu = rows.find(x => x && x.id === td), bas = +new Date(td + 'T00:00'); if (bu && bu.sleepSecs > 0) gunIsle(bu.sleepSecs / 3600); // uyku kaydı gelince günün başı belli olur, aşağıdaki okuma ona göre ayrılır
    for (const x of rows) if (x && /^\d{4}-\d\d-\d\d$/.test(x.id)) { const o = keep(x); if (Object.keys(o).length < 2) continue; const q = {...m.get(o.d), ...o}; m.set(o.d, q);
      if (o.d === td && o.rhr) { const u = Date.parse(x.updated), t = u <= Date.now() && ymd(u) === td ? u : Date.now(), h = Math.round((t - bas) / 36e4) / 10, l = q.gi && q.gi[q.gi.length - 1]; if (ymd(COACH.dayStart(t)) === td && (!l || l[1] !== o.rhr || h - l[0] >= 1)) q.gi = [...(q.gi || []), [h, o.rhr]]; } }
    const inv = full ? {} : HC.d.inv || {};
    if (full) for (const x of rows) for (const k in x) if (k !== 'id' && k !== 'updated' && has(x[k])) inv[k] = (inv[k] || 0) + 1;
    HC.d = {owner:profileKey,v: hepsi ? 4 : HC.d && HC.d.v || 3, at: Date.now(), full: full ? Date.now() : HC.d.full, inv, n: full ? rows.length : HC.d.n, days: [...m.values()].sort((a, b) => a.d < b.d ? -1 : 1)};
    DATA.put('well', HC.d);
    hcMsg(hcText());
    if (ask || JSON.stringify(HC.d.days) !== old) recompute();
  } catch (e) { hcMsg('Intervals.icu okunamadı: ' + (e.message || e)); }
  finally { HC.busy = false; }
}
function hcText() {
  const D = HC.d; if (!D || !D.days) return '';
  const c = k => D.days.filter(x => x[k] != null && !(k === 'hrv' && x.hm)).length; // elle girilen HRV Intervals'tan gelmedi
  return D.days.length ? 'Intervals.icu\'dan gelenler: ' + c('rhr') + ' gün dinlenik nabız, ' + c('sl') + ' gece uyku' + (c('hrv') ? ', ' + c('hrv') + ' gün HRV' : '') + (c('kg') ? ', ' + c('kg') + ' gün kilo' : '') + ' (ilk kayıt ' + new Date(D.days[0].d + 'T12:00').toLocaleDateString('tr-TR', {day: 'numeric', month: 'long', year: 'numeric'}) + ').' : 'Uyku ve nabız kaydı yok. Saatin Intervals.icu\'ya bağlı mı? İlk aktarım birkaç dakika sürebilir.';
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
// HRV değeri saatin uygulamasında nerede yazar (cümlenin ortasına girer)
const hrvYer = () => S.saat === 'huawei' ? 'Huawei Health’te Uyku › Gün sayfasında, HRV (KHD) adıyla' : (SAAT.bul(S.saat)?.uyg ? SAAT.bul(S.saat).uyg + ' uygulamasında' : 'saatinin uygulamasında') + ' uyku sayfasında';
// Ayarlar > Geçmiş HRV: Huawei Health'teki kartlar gibi iki sütun, her kutu bir sabah. Yazdıkça kaydedilir; Enter bir önceki güne geçer.
function hrvPast() {
  const k0 = COACH.lday(Date.now()), dt = k => new Date(COACH.ldayT(k) + 4 * 36e5);
  const cells = n0 => Array.from({length: 30}, (_, i) => { const t = dt(k0 - n0 - i), d = t.toLocaleDateString('sv-SE'), v = hrvOf(d);
    return '<label>' + esc((n0 + i === 0 ? 'Bu sabah' : n0 + i === 1 ? 'Dün' : t.toLocaleDateString('tr-TR', {weekday: 'short', day: 'numeric', month: 'short'}))) + '<input type="number" inputmode="numeric" min="10" max="250" enterkeyhint="next" data-hd="' + d + '" value="' + (v ?? '') + '" placeholder="ms"></label>'; }).join('');
  let n = 0, dirty = false;
  openSheet('Geçmiş HRV', '<p class="sub">Değerler ' + hrvYer() + ' yazar. Her gecenin HRV değerini (ms) uyandığın sabahın kutusuna yaz. Yazdıkça kaydedilir; bilmediğin günü boş bırak. Enter bir önceki güne geçer.</p><div class="form" id="hrvGrid">' + cells(0) + '</div><button type="button" class="ghost" id="hrvMore" style="margin-top:10px">30 gün daha</button>',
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
    box.innerHTML = '<p class="sub">Tablo, Intervals.icu\'nun son 7 gün için gönderdiği her şeyi gösterir. "Güncellendi" satırı, saatinin uygulamasının o günün kaydını en son ne zaman gönderdiğini gösterir.</p><div class="scroll"><table><tr><th>Alan</th>' + head + '</tr>' +
      ks.map(k => '<tr><td>' + esc(k === 'updated' ? 'Güncellendi' : ICU_NAME[k] || k) + '</td>' + rows.map(x => '<td class="r">' + fmt(k, x[k]) + '</td>').join('') + '</tr>').join('') + '</table></div>' +
      (rows.length ? '' : '<p class="sub">Son 7 günde hiç kayıt yok.</p>');
  } catch (e) { box.innerHTML = '<p class="sub">Okunamadı: ' + esc(e.message || String(e)) + '</p>'; }
}
// Ayarlar > Gelen veri: Intervals.icu'nun gönderdiği her alan, kaç günde dolu, kullanılıyor mu
function renderInv() {
  const box = $('icuInv'), D = HC.d; if (!box) return; box.hidden = !(D && D.inv); if (box.hidden) return;
  const ks = Object.keys(D.inv).sort((a, b) => (b in ICU_KEEP) - (a in ICU_KEEP) || D.inv[b] - D.inv[a]), last = D.days[D.days.length - 1];
  const lastTxt = last ? new Date(last.d + 'T12:00').toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'}) + ': ' + [last.sl != null ? 'uyku ' + COACH.hm(last.sl) : null, last.ss != null ? 'uyku puanı ' + last.ss : null, last.rhr != null ? 'dinlenik nabız ' + last.rhr + (last.d === new Date().toLocaleDateString('sv-SE') ? ' (gün bitmedi, değişebilir)' : '') : null].filter(Boolean).join(', ') : '–';
  box.innerHTML = more('Gelen veri', '<p class="sub">Tablo, Intervals.icu\'daki ' + D.n + ' günlük kaydın kaçında hangi bilginin bulunduğunu gösterir. Uygulama yalnız "kullanılıyor" yazanları saklar.</p><div class="scroll"><table><tr><th>Alan</th><th class="r">Gün</th><th>Durum</th></tr>' +
    ks.map(k => '<tr><td>' + esc(ICU_NAME[k] || k) + '</td><td class="r">' + D.inv[k] + '</td><td class="' + (k in ICU_KEEP ? 'ok">✓ kullanılıyor' : 'mute">' + esc(ICU_WHY[k] || 'alınmıyor')) + '</td></tr>').join('') + '</table></div>' +
    '<p class="sub">Son kayıt ' + esc(lastTxt) + '. Bu değerler saatinin uygulamasındakilerle aynı olmalı.</p>') +
    '<button type="button" class="ghost" id="icuRawGo" style="margin-top:8px">Son 7 günün ham kaydını göster</button><div id="icuRaw"></div>';
  $('icuRawGo').addEventListener('click', icuRaw);
}
if ($('icuKey')) {
  // Intervals.icu'da koşular var mı, hangi kaynaktan, ayrıntısıyla mı?
  $('icuAudit').addEventListener('click', async () => { const el = $('icuAuditTxt'); if (!ICU.key) return el.textContent = 'Önce API anahtarını gir.'; el.textContent = 'Bakılıyor…';
    try { const R = await DATA.intervalsSource(ICU).audit(), ks = Object.keys(R.by);
      el.textContent = !ks.length ? 'Intervals.icu\'da hiç koşu yok.' : 'Intervals.icu\'daki koşular: ' + ks.map(k => k + ' ' + R.by[k].n + (R.by[k].ok < R.by[k].n ? ' (' + R.by[k].ok + ' tanesi okunabiliyor)' : '')).join(', ') + '.' +
        (R.last ? ' Okunabilen en yeni koşu ' + new Date(R.last.t).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'}) + ', ' + num(R.last.dist / 1000, 2) + ' km; ayrıntılı kaydında ' + (Array.isArray(R.streams) ? R.streams.join(', ') || 'veri yok' : R.streams) + '.' : ' Okunabilen koşu yok. Intervals.icu\'daki saat bağlantında koşuların da aktarıldığını kontrol et.');
    } catch (e) { el.textContent = 'Intervals.icu\'daki koşulara bakılamadı: ' + (e.message || e); } });
  $('hcGo').addEventListener('click', () => icuBagla($('icuKey').value.trim(), $('icuId').value.trim(), hcMsg));
  hcMsg(hcText());
}
localStorage.removeItem('kl.hc'); // eski Health Connect önbelleği (1.4) artık kullanılmıyor
// Ana ekran widget'ları: genel puan (APK 1.6+), koşu derecesi ve seviye (1.14+); biri değişince yenilenir
// recompute bu satırdan önce çalışabilir: eklentiyi her çağrıda bul (const TDZ hatası olmasın)
function ovrP() { return window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Ovr; }
function medalSync() {
  const OVR = ovrP(); if (!OVR || !A || A.ovr == null) return;
  const w = {ovr: Math.round(A.ovr), derece: (RM.gradeOf(A.ovr) || '')[0] || '', seviye: LV.L, metal: lvlM(LV.L)[1], xp: LV.into / COACH.XP.level}, v = JSON.stringify(w); if (medalSync.sent && LS.get('kl.ovrW') === v) return;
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
  if (!R) { box.innerHTML = '<h3 data-ik="pil">Toparlanma ' + inf('rec') + '</h3>' + askBox + '<p class="sub">HRV\'nin normal aralığını bulmak için en az 14 gece gerekiyor. Geçmiş gecelerini Ayarlar › Sabah HRV bölümünden girebilirsin.</p>'; hook(); return; }
  const hm = COACH.hm, sl = R.sleep, h = R.rhr, RP = R.resp, row = (ik, lab, val, cls, sub, bnd) => '<div class="zone"><span data-ik="' + ik + '">' + lab + '</span><b class="' + (cls || '') + '">' + val + '</b>' + (bnd || '') + '</div>' + (sub ? '<p class="sub rsub">' + sub + '</p>' : '');
  // değerin normal aralığa göre yeri: kalın dilim normalin, parlak nokta şimdiki değer
  const band = (v, lo, hi, bad) => { const w = Math.max(hi - lo, 1), P = x => Math.max(2, Math.min(98, ((x - lo) / w + 1) / 3 * 100)).toFixed(1); return '<div class="band' + (bad ? ' kotu' : '') + '" aria-hidden="true"><i style="left:' + P(lo) + '%;right:' + (100 - P(hi)).toFixed(1) + '%"></i><b style="left:' + P(v) + '%"></b></div>'; };
  const SL = COACH.SLEEP_LOW, sFlag = sl && (sl.h < SL || sl.avg7 < SL), hFlag = h && (h.up || h.trend === 1);
  const lv = R.level >= 2 ? ['Eksik', 'warn'] : R.level ? ['Orta', 'warn'] : h?.fresh && h.base != null && sl?.h != null ? ['İyi', 'ok'] : ['Veri eksik', ''];
  let rows = '';
  if (sl && (sl.h != null || sl.avg7 != null)) rows += row('ay', 'Dün geceki uyku', sl.h != null ? hm(sl.h) : '–', sl.h < SL ? 'warn' : '', [sl.score ? 'Uyku puanın ' + Math.round(sl.score) + '.' : null, sl.avg7 != null ? 'Son 7 gecede ortalama ' + hm(sl.avg7) + ' uyudun' + (sl.avg60 != null ? ', normalde ' + hm(sl.avg60) : '') + '.' : null, sl.debt && sl.debt.st ? 'Uyku borcun ' + num(sl.debt.now) + ' saat, ' + BORC[sl.debt.st] + ' düzeyde.' : null].filter(Boolean).join(' '));
  if (h) {
    const dd = h.d == null ? null : Math.round(h.d * 10) / 10, L = h.live, son = L && L.est != null && Math.abs(L.est - L.v) >= 1, fark = dd == null ? '' : Math.abs(dd) < 1 ? 'normal düzeyde' : 'normalinden ' + Math.round(Math.abs(dd)) + ' atım ' + (dd > 0 ? 'yüksek' : 'düşük');
    const rel = dd == null ? 'Normal aralığını bulmak için en az 10 gün gerekiyor.' : 'Normalin ' + num(h.base, 1) + '; ' + (!L ? recDay(h.t) + ' ' + Math.round(h.now) + ', ' + fark + '.' + (h.fresh && COACH.lday(h.t) < COACH.lday(Date.now()) ? ' Bugünün ölçümü henüz gelmedi.' : '') :
      'bugün şu ana kadar ' + Math.round(h.now) + (son ? '. Bu saatten sonra değerin genelde ' + Math.abs(Math.round(L.est) - Math.round(L.v)) + ' atım ' + (L.est < L.v ? 'iniyor' : 'çıkıyor') + '; gün sonu tahmini ' + Math.round(L.est) + ', ' + fark + '.' : ', ' + fark + '.') +
      (L.est == null && h.d >= h.thr1 ? h.up ? ' HRV\'n de düşük olduğu için bu şimdiden uyarı sayılıyor.' : ' Akşama kadar düşebilir; bu yüzden tek başına uyarı sayılmıyor.' : ''));
    rows += row('kalp', 'Dinlenik nabız', Math.round(h.now), hFlag ? 'warn' : '', rel + (h.d7 != null ? ' Haftalık ortalaman ' + (h.trend === 1 ? 'normalin ' + num(h.d7, 1) + ' atım üstünde.' : h.trend === -1 ? 'normalin altında.' : 'normal aralıkta.') : '') + (h.fresh ? '' : ' Son ölçüm dünden eski.'), h.base != null ? band(h.now, h.base - h.thr1, h.base + h.thr1, hFlag) : '');
  }
  const Hv = R.hrv;
  if (Hv) {
    const lowD = Hv.z != null && Hv.z <= -1, when = Hv.today ? 'Bu sabah' : recDay(Hv.t).replace(/^./, c => c.toLocaleUpperCase('tr'));
    rows += row('atim', 'HRV', Math.round(Hv.now) + ' ms', Hv.low7 || lowD ? 'warn' : '', Hv.base == null ? 'Normal aralığını bulmak için en az ' + Hv.need + ' gece gerekiyor (şimdi ' + Hv.nB + '). Geçmiş gecelerini Ayarlar › Sabah HRV bölümünden hemen girebilirsin.' :
      'Normal aralığın ' + Math.round(Hv.lo) + '–' + Math.round(Hv.hi) + ' ms. ' + when + ' ' + Math.round(Hv.now) + (lowD ? ', normalinin belirgin altında.' : Hv.today && Hv.z >= 0.5 ? ', normalinin üstünde.' : '.') +
      (Hv.r7 != null ? ' Son ' + Hv.n7 + ' gecenin ortalaması ' + Math.round(Hv.r7) + ' ms: ' + (Hv.st7 === -1 ? 'aralığın altında.' : Hv.st7 === 1 ? 'aralığın üstünde.' : 'aralığın içinde.') : ' Haftalık ortalama için son 7 günde en az 3 gece gerekiyor.') + (Hv.drop ? (Hv.drop === 'two' ? ' Son iki gecedir belirgin düşük.' : ' Bu sabah çok düşük.') : Hv.rise ? ' Son gecelerde yükselişte: iyi toparlanıyorsun.' : Hv.cvUp ? ' Geceden geceye her zamankinden çok oynuyor.' : '') + (Hv.both ? ' Dinlenik nabzın da yüksek; ikisi birden toparlanamadığını gösteriyor.' : ''), Hv.base != null ? band(Hv.now, Hv.lo, Hv.hi, Hv.low7 || lowD) : '');
  }
  if (RP && !RP.missing && A && A.byDay) {
    const kN = COACH.lday(Date.now()), kh = COACH.lastHard(A, RP.cut, Date.now());
    if (kh != null) { const g = kN - kh, ok = g >= RP.rt; rows += row('simsek', 'Son sert koşu', g === 0 ? 'bugün' : g === 1 ? 'dün' : g + ' gün önce', ok ? 'ok' : 'warn', (coachNote().said.includes('Toparlanma süresi') ? '' : 'Sert koşulardan sonra dinlenik nabzın genelde ' + (RP.rt === 1 ? 'ertesi gün bile normal' : RP.rt > 3 ? 'üç günden uzun yüksek' : (RP.rt - 1) + ' gün yüksek') + ' kalıyor (' + RP.hard.n + ' koşu). ') /* bugünün notu anlattıysa burada yinelenmez */ + (g === 0 ? 'Yarın dinlenik nabzına bak.' : ok ? 'Toparlanma süren doldu.' : 'Toparlanma süren henüz dolmadı.') + (R.cause && R.cause.end ? ' Koşunun bitiş saati ' + new Date(R.cause.end).toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'}) + '; sert koşu geç bitince o gece nabız yüksek, HRV düşük kalabiliyor.' : '')); }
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
    strip = '<svg class="rec7" viewBox="0 0 ' + W + ' ' + (V7.size ? 150 : 127) + '"><line x1="' + L0 + '" x2="' + W + '" y1="' + Y(7) + '" y2="' + Y(7) + '" stroke="var(--ink-2)" stroke-width="1.4" stroke-dasharray=".1 5" stroke-linecap="round"/><text x="0" y="60" class="rl">Uyku</text><text x="0" y="122" class="rl hr">Nabız</text>' + (V7.size ? '<text x="0" y="145" class="rl hv">HRV</text>' : '') + strip + '</svg><p class="sub">Son 7 gün; en sağdaki bugün. Çubuklar uyku süren, noktalı çizgi 7 saat. Altında dinlenik nabzın' + (V7.size ? ' ve gecelik HRV\'n' : '') + ' yazar' + (h && h.live ? '; bugünkü nabız şu ana kadarki değerdir' : '') + '. Kırmızı, normalinden belirgin biçimde kötü demektir.</p>';
  }
  const today = S.ekip && A ? R.level ? COACH.ekip(A).metin : 'Uyku ve gece değerlerin bugünkü planına engel değil.' : Hv && Hv.drop && Hv.both ? 'HRV düştü, dinlenik nabzın yükseldi. Bugün dinlen.' : R.level && w && w.kind === 'rest' ? 'Bugün zaten koşu yok, dinlenmeye bak.' : R.level && w && w.kind === 'done' ? 'Bugünkü koşun bitti; bu gece erken yat.' : R.level >= 2 ? 'Bugünün antrenmanı bu yüzden kolaya çevrildi.' : Hv && Hv.drop ? 'HRV\'n ani düştü: bugün kolay koş ya da dinlen, bu gece erken yat.' : Hv && Hv.low7 ? 'HRV\'nin haftalık ortalaması normalin altında: normal aralığına dönene kadar sert antrenman yok, kolay koş.' : sFlag && !hFlag ? 'Kısa uykudan sonra sert antrenman daha ağır gelir; bugün tempoya değil nabza göre koş.' : hFlag && !sFlag ? 'Dinlenik nabzın yüksek: ısınmada kendini dinle, ağır gelirse kolaya çevir.' : R.level ? 'Isınmada kendini dinle.' : 'Bugünün planı için engel yok.';
  box.innerHTML = '<h3 data-ik="pil">Toparlanma ' + inf('rec') + '</h3><div class="durum"><b class="' + lv[1] + '">' + lv[0] + '</b><p>' + esc(today + ' ' + COACH.causeSay(R, A)) + '</p></div>' + askBox + rows + strip; hook();
}
// Analiz > Kilo: tartının ölçümleri (Huawei → Intervals.icu), 1/3/6/12 ay önceki en yakın ölçümle fark
function kgTrend(days, now = Date.now()) {
  const pts = (days || []).filter(x => x.kg > 30 && x.kg < 200).map(x => ({x: new Date(x.d + 'T12:00').getTime(), y: x.kg})).filter(p => p.x > now - 366 * DAY);
  if (!pts.length) return null; const last = pts[pts.length - 1];
  const at = m => { const t = last.x - m * 30.44 * DAY; let b = null; for (const p of pts) if (Math.abs(p.x - t) <= 20 * DAY && (!b || Math.abs(p.x - t) < Math.abs(b.x - t))) b = p; return b; };
  const rows = [1, 3, 6, 12].map(m => ({m, p: at(m)})).filter(r => r.p && r.p !== last), r = rows.find(x => x.m === 6) || rows[rows.length - 1] || null, d = r ? last.y - r.p.y : null;
  return {pts, last, rows, r, d, W: COACH.weight(pts, A, d, now)};
}
function renderKg() {
  const box = $('kgCard'), K = kgTrend(HC.d && HC.d.days); if (!box) return; box.hidden = !K; if (!K) return;
  const sg = x => { const q = Math.round(x * 10) / 10; return (q > 0 ? '+' : q < 0 ? '−' : '') + num(Math.abs(q), 1); }, dt = t => new Date(t).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'});
  chart('chKg', K.pts, {smooth: K.pts.length > 5, alan: true, cols: ['var(--ink-2)'], yf: v => num(v, 1), vf: v => num(v, 1)});
  const r = K.r, d = K.d || 0, W = K.W, per = r ? (r.m === 12 ? 'Son bir yılda' : 'Son ' + r.m + ' ayda') : '';
  $('kgNow').innerHTML = oz(num(K.last.y, 1), 'kg', '<b>' + (!r ? 'son ölçüm' : Math.abs(d) < 0.5 ? per + ' sabit' : per + ' ' + num(Math.abs(d), 1) + ' kg ' + (d < 0 ? 'verdin' : 'aldın')) + '</b><br>' + (r ? 'Çizgi son 5 ölçümün ortalaması.' : 'Karşılaştırmak için daha eski ölçüm yok.'));
  const satir = (lab, v, sub) => '<div class="zone"><span>' + lab + '</span><b>' + v + '</b></div><p class="sub rsub">' + sub + '</p>';
  const kq = A && COACH.kgAsk(A); // kilo belirgin değiştiyse sebebi; cevabın analizi antrenörün notunda (CN.chKg)
  $('kgTxt').innerHTML = (W.rate != null ? satir('Son dört hafta', W.dir ? 'haftada ' + sg(W.rate) + ' kg' : 'belirgin değişim yok', W.n28 + ' ölçüme göre. ' + (W.sd >= 0.2 ? 'Tartın ölçümden ölçüme ' + num(W.sd, 1) + ' kg kadar oynuyor; bu çoğunlukla su ve yemektir.' : '')) : '') +
    (W.s5 ? satir('5K\'ya etkisi', 'yaklaşık ' + W.s5 + ' sn', (r.m === 12 ? 'Bir yıl' : r.m + ' ay') + ' öncesine göre ' + (d < 0 ? 'hafifledin' : 'ağırlaştın') + '. Kondisyonun hiç değişmeseydi 5K süren bu kadar ' + (d < 0 ? 'kısalırdı.' : 'uzardı.')) : '') +
    (W.rel ? satir('Koşuyla ilişkisi', W.rel.sig ? 'çok koşunca düşüyor' : 'belirgin değil', 'Kilo verdiğin dönemlerde haftada ortalama ' + num(W.rel.dn) + ' km, aldığın dönemlerde ' + num(W.rel.up) + ' km koşmuşsun.' + (W.rel.sig ? '' : ' Kilon koştuğun kilometreyi izlemiyor; yeme düzenin daha belirleyici olabilir.')) : '') +
    more('Aylara göre',
    (K.rows.length ? '<div class="scroll"><table class="nums"><tr><th>Ne zaman</th><th class="r">Kilo</th><th class="r">Fark</th></tr><tr><td>Son ölçüm (' + esc(dt(K.last.x)) + ')</td><td class="r">' + num(K.last.y, 1) + '</td><td class="r">–</td></tr>' +
      K.rows.map(x => '<tr><td>' + (x.m === 12 ? '1 yıl' : x.m + ' ay') + ' önce</td><td class="r">' + num(x.p.y, 1) + '</td><td class="r">' + sg(K.last.y - x.p.y) + '</td></tr>').join('') + '</table></div>' : '') +
    '<p>' + K.pts.length + ' ölçüm, tartından geldi. Her satırda o tarihe en yakın ölçüm yazar.</p>') +
    more('Nasıl hesaplandı?', '<p>Son dört haftanın gidişi, ölçümlerin arasından geçen doğrunun eğimidir. Doğrunun değişimi tartının günlük oynamasından küçükse değişim yok sayılır.</p>' +
      '<p>Kilon dört haftada vücut ağırlığının %2\'si kadar ya da birkaç günde en az 1,5 kg değişirse sebebini sorarım. Kayıp haftada vücut ağırlığının %1\'ini geçiyorsa hızlı sayılır, çünkü o hızda kas korunmuyor (Garthe 2011).</p>' +
      '<p>5K\'ya etkisinde, ağırlıktaki %1 değişim hızda %0,57 değişim sayılır. Bu oran, üzerine ek ağırlık takılan koşuculardan ölçüldü (Cureton 1978). Giden kilonun yağ olduğu varsayılır; kas gittiyse kazanç daha azdır.</p>' +
      '<p>Koşuyla ilişkisi, son bir yılın dört haftalık dönemlerinde kilon ile koştuğun kilometre karşılaştırılarak bulunur.</p>') + (kq ? askHtml(kq) : '');
}
// Koşudan sonraki üç sabah: sert ve hafif koşular iki iz, altında sayıları. Kırmızı: %95 aralığı tamamen kötü tarafta, tesadüf değil.
// yon: kötü tarafın işareti (nabızda +, HRV'de −); en: dikey ölçeğin en az kapladığı aralık, küçük oynama dağ gibi görünmesin
function iyiles(Q, f, yon, en, ne) {
  const G = [['Sert', Q.hard, ZCOL[4]], ['Hafif', Q.easy, ZCOL[1]]], yeter = j => j.n >= 3, kotu = j => yon * j.m - j.ci > 0;
  const v = G.flatMap(g => g[1].j.filter(yeter).map(j => j.m)).concat(0), m = (Math.min(...v) + Math.max(...v)) / 2, sp = Math.max(en, Math.max(...v) - Math.min(...v)), Y = y => 55 - (y - m) / sp * 86;
  const iz2 = G.map(([, g, c]) => { const p = g.j.map((j, i) => [50 + i * 100, Y(j.m), j]).filter(q => yeter(q[2])); return (p.length > 1 ? iz(egri(p), c, 2.4) : '') + p.map(q => '<circle cx="' + q[0] + '" cy="' + f1(q[1]) + '" r="5.5" fill="' + (kotu(q[2]) ? 'var(--bad)' : c) + '" stroke="var(--zem)" stroke-width="2"/>').join(''); }).join('');
  const b = Q.missing ? ['–', '', '<b>henüz belli değil</b><br>Koşudan sonraki sabahların bir kısmında ölçüm eksik.'] : Q.rt > 3 ? ['3+', 'sabah', '<b class="warn">' + ne + ' hâlâ normaline dönmemiş</b><br>Sert koşudan sonra, üçüncü sabahta bile.'] : [Q.rt + '.', 'sabah', '<b class="ok">' + ne + ' normal düzeyde</b><br>Sert bir koşudan sonra bu kadar sürede toparlanıyorsun.'];
  return oz(...b) + '<div class="iyt"><svg viewBox="0 0 400 110" role="img" aria-label="Sert ve hafif koşulardan sonraki sabahların normalden farkı"><path d="M0 ' + f1(Y(0)) + 'H400" stroke="var(--ink-2)" stroke-width="1.6" stroke-dasharray=".1 6" stroke-linecap="round"/>' + iz2 + '</svg><span></span>' + ['koşu sabahı', '1. sabah', '2. sabah', '3. sabah'].map(t => '<span>' + t + '</span>').join('') +
    G.map(([ad, g, c]) => '<span style="--k:' + c + '">' + ad + '</span>' + g.j.slice(0, 4).map(j => '<b' + (yeter(j) && kotu(j) ? ' class="bad"' : '') + '>' + (yeter(j) ? f(j.m) : '–') + '</b>').join('')).join('') + '</div><p class="sub">Sayılar normalinden ' + (yon > 0 ? 'kaç atım' : 'yüzde kaç') + ' uzak olduğunu gösterir; noktalı çizgi normalin. ' + Q.hard.n + ' sert ve ' + Q.easy.n + ' hafif koşudan hesaplandı.' + (G.some(g => g[1].j.some(j => yeter(j) && kotu(j))) ? ' Kırmızı değerler tesadüf olamayacak kadar belirgin.' : '') + '</p>';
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
      more('Nasıl okunur?', '<p>Noktalar günlerin değeri, çizgi son 7 günün ortalaması, açık renkli şerit normal aralığın. Normalin, son 60 günün ortalaması (son hafta sayılmaz); günden güne genelde ' + num(h.sd, 1) + ' atım oynuyor. Bir gün normalinden en az ' + num(h.thr1, 0) + ' atım yüksek çıkarsa ya da 7 günlük ortalama şeridin üstüne çıkarsa uyarı verilir. Tek günlük sıçramalar çoğu zaman önemsizdir; gidişat daha güvenilirdir (Buchheit 2014).</p><p>Saat dinlenik nabzı gün boyu ölçer; içi boş nokta bugünün şu ana kadarki değeridir. Gece yarısından sonra uyanıksan, sen uyuyana kadar biten günün son değeri kalır. ' + (h.live && h.live.est != null ? 'Son ' + h.live.n + ' günde aynı saatlerde okunan değerlerle gün sonu değerleri karşılaştırılınca bugünün ' + num(h.live.est) + ' civarında bitmesi bekleniyor.' : 'Uygulama değerin gün içinde ne kadar değiştiğini her açılışta biriktiriyor; bir hafta kadar sonra gün sonu tahminini de verecek. O zamana kadar yüksek bir ara değer, HRV de düşükse uyarı sayılır.') + '</p>' + (h.shr ? '<p>Uykudaki ortalama nabzın ' + Math.round(h.shr.now) + (h.shr.base ? ', normalde ' + Math.round(h.shr.base) : '') + '.</p>' : ''));
  } else { chart('chRhr', []); $('rhrNow').innerHTML = ''; $('wRhr').innerHTML = '<p class="sub">Dinlenik nabız kaydı yok.</p>'; }
  // HRV: grafik, haftalık ve aylık tablo, koşudan sonra
  const Hv = R.hrv, HQ = R.hrvResp, pc = x => (x > 0.5 ? '+' : x < -0.5 ? '−' : '') + '%' + num(Math.abs(Math.round(x)));
  if (Hv && Hv.series && Hv.series.length) {
    chart('chHrv', [Hv.series.map(p => ({x: p.t, y: p.v})), Hv.series.filter(p => p.r7 != null).map(p => ({x: p.t, y: p.r7}))], {multi: true, dotOnly: [true, false], cols: ['var(--data)', 'var(--data)'], names: ['Gece', '7 gece ort.'], band: Hv.base != null ? [Hv.lo, Hv.hi] : null, yf: v => num(v), vf: v => num(v)});
    $('hrvNow').innerHTML = oz(Math.round(Hv.now), 'ms', Hv.base == null ? '<b>son ölçüm</b>' : '<b class="' + (Hv.r7 == null ? '">haftalık durum için 3 gece gerekiyor' : Hv.st7 === -1 ? 'warn">bu hafta normalinin altında' : Hv.st7 === 1 ? 'ok">bu hafta normalinin üstünde' : 'ok">bu hafta normal aralığında') + '</b><br>Normal aralığın ' + Math.round(Hv.lo) + '–' + Math.round(Hv.hi) + (Hv.r7 != null ? ', son ' + Hv.n7 + ' gecenin ortalaması ' + Math.round(Hv.r7) : '') + '.');
    $('wHrv').innerHTML = Hv.base == null ? empty('Normal aralığın için en az ' + Hv.need + ' gece gerekiyor. Geçmiş gecelerini Ayarlar › Sabah HRV bölümünden girebilirsin.', Hv.nB, Hv.need) :
      more('Nasıl okunur?', '<p>Noktalar tek tek geceler, çizgi son 7 gecenin ortalaması, açık renkli şerit normal aralığın. Normal aralığın 8 ile 60 gün öncesi arasındaki gecelerinden hesaplanır. Tek gecenin değeri çok oynar; bu yüzden karar çizgiye göre verilir. Çizgi şeridin altına inerse ' + (S.ekip ? 'Kheiron' : 'antrenör') + ' sert antrenman önermez (Javaloyes 2019).</p>' + (Hv.d14 != null ? '<p>Haftalık ortalaman iki hafta önces' + (Math.abs(Hv.d14) < 1 ? 'iyle aynı.' : 'ine göre %' + num(Math.abs(Math.round(Hv.d14))) + (Hv.d14 > 0 ? ' yüksek.' : ' düşük.')) + '</p>' : '') + (Hv.cvN != null ? '<p>HRV\'n geceden geceye son 7 gecede %' + num(Hv.cv7, 1) + ', normalde %' + num(Hv.cvN, 1) + ' oynuyor. Ortalama düşerken oynamanın artması yorgunluğun erken işaretidir (Plews 2012).</p>' : ''));
    // haftalık ve aylık tablo (Huawei'nin Hafta/Ay kartının ortalamalı hâli) + o haftanın koşu km'si
    const km = k0 => A ? A.runs.filter(r => { const k = COACH.lday(r.t); return k >= k0 && k < k0 + 7; }).reduce((t, r) => t + r.dist, 0) / 1000 : null;
    const cvT = c => c == null ? '–' : '%' + num(c, 1), dS = t => new Date(t + 4 * 36e5).toLocaleDateString('tr-TR', {day: 'numeric', month: 'short'});
    const wkRows = Hv.weeks.map((w, i) => '<tr><td>' + (i === 0 && w.k0 === Hv.weeks[0].k0 && COACH.lday(Date.now()) - w.k0 < 7 ? 'Bu hafta' : esc(dS(w.t0))) + '</td><td class="r"><b>' + Math.round(w.avg) + '</b></td><td class="r">' + w.min + '–' + w.max + '</td><td class="r">' + cvT(w.cv) + '</td><td class="r' + (Hv.base != null && w.avg < Hv.lo ? ' bad' : '') + '">' + (Hv.base != null ? pc((w.avg / Hv.base - 1) * 100) : '–') + '</td><td class="r">' + (km(w.k0) != null ? num(km(w.k0), 1) : '–') + '</td></tr>').join('');
    const moRows = Hv.months.map(m => '<tr><td>' + esc(new Date(m.m + '-15T12:00').toLocaleDateString('tr-TR', {month: 'long', year: 'numeric'})) + '</td><td class="r">' + m.n + '</td><td class="r"><b>' + Math.round(m.avg) + '</b></td><td class="r">' + m.min + '–' + m.max + '</td><td class="r">' + cvT(m.cv) + '</td></tr>').join('');
    const r6 = Hv.weeks.slice(0, 6), a0 = Math.min(Hv.lo ?? 1e9, ...r6.map(w => w.min)) - 2, a1 = Math.max(Hv.hi ?? 0, ...r6.map(w => w.max)) + 2, P = v => ((v - a0) / (a1 - a0) * 100).toFixed(1), ar = (a, b) => 'left:' + P(a) + '%;right:' + (100 - P(b)).toFixed(1) + '%';
    $('wHrvT').innerHTML = '<div class="hft"><span></span><span></span><span class="r">ort. ms</span><span class="r">km</span>' + r6.map((w, i) => '<span>' + (i === 0 && COACH.lday(Date.now()) - w.k0 < 7 ? 'Bu hafta' : esc(dS(w.t0))) + '</span><div class="rng">' + (Hv.base != null ? '<u style="' + ar(Hv.lo, Hv.hi) + '"></u>' : '') + '<i style="' + ar(w.min, w.max) + '"></i><b style="left:' + P(w.avg) + '%"></b></div><b class="r' + (Hv.base != null && w.avg < Hv.lo ? ' bad' : '') + '">' + Math.round(w.avg) + '</b><span class="r">' + (km(w.k0) != null ? num(km(w.k0), 1) : '–') + '</span>').join('') + '</div><div class="legend"><span><i style="background:var(--data)"></i>en düşük geceden en yükseğe</span><span><i class="nk" style="background:var(--data);opacity:1"></i>ortalama</span><span><i class="bn"></i>normal aralığın</span></div>' +
      more('Bütün haftalar', '<p class="sub">Oynama, gecelerin birbirinden ne kadar farklı olduğu. Fark, haftanın ortalamasının bugünkü normalinden ne kadar uzak olduğu.</p><div class="scroll"><table class="nums"><tr><th>Hafta</th><th class="r">Ort.</th><th class="r">Aralık</th><th class="r">Oynama</th><th class="r">Fark</th><th class="r">Km</th></tr>' + wkRows + '</table></div>') + more('Aylık', '<div class="scroll"><table class="nums"><tr><th>Ay</th><th class="r">Gece</th><th class="r">Ort.</th><th class="r">Aralık</th><th class="r">Oynama</th></tr>' + moRows + '</table></div>');
  } else { chart('chHrv', []); $('hrvNow').innerHTML = ''; $('wHrv').innerHTML = empty('Henüz HRV girmedin. Ayarlar › Sabah HRV bölümünde her sabah sorulmasını açabilir, geçmiş gecelerini de girebilirsin.'); $('wHrvT').innerHTML = ''; }
  $('hrvTabCard').hidden = !(Hv && Hv.weeks && Hv.weeks.length);
  if (HQ) {
    $('wHrvResp').innerHTML = iyiles(HQ, pc, -1, 10, 'HRV\'n') +
      more('Nasıl hesaplandı?', '<p>Her koşudan sonraki sabahın HRV\'si, o koşudan önceki 4 haftanın dinlenmiş gecelerinin ortalamasıyla karşılaştırıldı. "Koşu sabahı" yazan sütun koşudan önceki gecenin değeridir. İki gün içinde yeniden koştuğun koşular hesaba katılmadı. Yükü ' + Math.round(HQ.cut) + ' ve üstünde olan koşular sert, ötekiler hafif sayıldı (eşik nabzında 1 saat koşmak 100 yüktür).</p>' + (HQ.fit ? '<p>' + (HQ.fit.sig ? 'Koşu ağırlaştıkça ertesi sabahki HRV\'n ' + (HQ.fit.b < 0 ? 'düşüyor' : 'yükseliyor') + ': her 100 yük için ' + pc(HQ.fit.b * 100) : 'Koşunun yüküyle ertesi sabahki HRV\'n arasında belirgin bir ilişki yok') + ' (r = ' + num(HQ.fit.r, 2) + ', ' + HQ.fit.n + ' koşu).</p>' : '') + '<p>Sert antrenmandan sonra HRV genelde 24–48 saatte toparlanır (Stanley 2013).</p>');
  } else $('wHrvResp').innerHTML = empty('En az 8 koşu ve öncesinde 4 haftalık HRV gerekiyor. Veri biriktikçe burada HRV\'nin sert koşudan sonra kaç günde toparlandığı çıkacak.');
  $('hrvRespCard').hidden = !(Hv && Hv.n >= 7);
  // koşudan sonra
  if (RP) {
    $('wResp').innerHTML = iyiles(RP, x => sg(x), 1, 4, 'nabzın') +
      more('Nasıl hesaplandı?', '<p>Her koşudan sonraki sabahların dinlenik nabzı, o koşudan önceki 4 haftanın ortancasıyla karşılaştırıldı. İki gün içinde yeniden koştuğun koşular, sonuç karışmasın diye hesaba katılmadı. Yükü ' + Math.round(RP.cut) + ' ve üstünde olan koşular sert (ortalama yük ' + Math.round(RP.hard.L) + '), ötekiler hafif (ortalama yük ' + Math.round(RP.easy.L) + ') sayıldı; eşik nabzında 1 saat koşmak 100 yüktür. Kırmızı değer, %95 güven aralığı tümüyle sıfırın üstünde kalan sabahtır.</p>' + (RP.fit ? '<p>' + (RP.fit.sig ? 'Koşu ağırlaştıkça ertesi sabahki dinlenik nabzın ' + (RP.fit.b < 0 ? 'düşüyor' : 'yükseliyor') + ': her 100 yük için ' + sg(RP.fit.b * 100) + ' atım' : 'Koşunun yüküyle ertesi sabahki dinlenik nabzın arasında belirgin bir ilişki yok') + ' (r = ' + num(RP.fit.r, 2) + ', ' + RP.fit.n + ' koşu).</p>' : '') + '<p>Kolay bir antrenmandan sonra vücut 24 saatten kısa sürede toparlanır (Stanley 2013).</p>');
  } else $('wResp').innerHTML = '<p class="sub">En az 8 koşu ve öncesinde 4 haftalık dinlenik nabız gerekiyor. Veri biriktikçe burada kişisel toparlanma süren çıkacak.</p>';
  // uyku ve dinlenik nabız → koşu nabzı. Beklenen yön: az uyku ve yüksek dinlenik nabız koşu nabzını artırır. Ters yönde anlamlı çıkan
  // sonuç fizyolojik değil (başka etken ya da ölçüm hatası); "etki var" denmez, antrenör de kullanmaz.
  const ev = (c, sgn) => !c ? null : (!c.sig||c.stable!==true) ? 'none' : Math.sign(c.b) === sgn ? 'yes' : 'odd';
  if (PF && (PF.sleep || PF.rhr || PF.hrv)) {
    const eS = ev(PF.sleep, -1), eR = ev(PF.rhr, 1), eH = ev(PF.hrv, -1);
    const val = (e, c, yes) => !e ? '<b class="mute">veri az</b>' : e === 'yes' ? '<b class="warn">' + yes(c) + '</b>' : e === 'odd' ? '<b class="mute">beklenenin tersi</b>' : '<b class="mute">belirgin ilişki yok</b>';
    const row = (ik, lab, sub, v) => '<div class="zone"><span data-ik="' + ik + '">' + lab + '</span>' + v + '</div><p class="sub rsub">' + sub + '</p>';
    const verdict = eS === 'yes' || eR === 'yes' || eH === 'yes' ? 'Kendi verinde görülüyor: ' + [eS === 'yes' ? 'az uyuduğun gecenin ertesinde' : null, eR === 'yes' ? 'dinlenik nabzın yüksek olduğu gün' : null, eH === 'yes' ? 'HRV\'nin düşük olduğu gün' : null].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' ve $1') + ' aynı tempoda nabzın yükseliyor. Böyle günlerde tempoya değil nabza göre koş.'
      : eS === 'odd' || eR === 'odd' || eH === 'odd' ? 'Beklenenin tersine zayıf bir ilişki çıktı' + (eS === 'odd' ? ': çok uyuduğun gecelerden sonra koşu nabzın biraz daha yüksek' : '') + '. Bu, uykunun nabzı yükselttiği anlamına gelmez; sıcaklık, koşu saati ya da saatin uyku ölçümü gibi başka bir etken olabilir. Antrenör bu sonucu kullanmıyor.'
      : 'Verinde şimdilik belirgin bir etki yok. Etki küçükse onu görmek için ' + Math.max(PF.nS, PF.nR, PF.nH || 0) + ' koşu yetmiyor olabilir.';
    const st = c => c ? 'r = ' + num(c.r, 2) + ', %95 aralık ' + num(c.lo, 2) + ' ile ' + num(c.hi, 2) + ', eğim ' + sg(c.b, 1) + ' atım, ' + c.n + ' gün' : 'en az 8 gün gerekiyor';

    $('wPerf').innerHTML = row('ay', 'Önceki gece', 'Bir saat az uyuduğunda koşu nabzındaki değişim', val(eS, PF.sleep, c => '+' + num(-c.b, 1) + ' atım')) + (PF.sleep3 ? row('ay', 'Son üç gece', 'Uykun ortalama bir saat az olduğunda koşu nabzındaki değişim', val(ev(PF.sleep3, -1), PF.sleep3, c => '+' + num(-c.b, 1) + ' atım')) : '') + row('kalp', 'Dinlenik nabız', 'Normalinden 1 atım yüksek olduğunda koşu nabzındaki değişim', val(eR, PF.rhr, c => '+' + num(c.b, 1) + ' atım')) + (PF.nH ? row('atim', 'Sabah HRV', 'Normalinden %10 düşük olduğunda koşu nabzındaki değişim', val(eH, PF.hrv, c => '+' + num(-c.b * 10, 1) + ' atım')) : '') +
      more('Nasıl hesaplandı?', '<p>' + esc(verdict) + '</p><p>Aynı günün koşuları tek ortalamada toplandı. Her koşunun ortalama nabzı, kişisel modelin o hız ve hava sıcaklığı için beklediği nabızla karşılaştırıldı. Formun aylar içindeki değişimi karışmasın diye, her koşunun farkından 45 gün öncesiyle 45 gün sonrası arasındaki koşuların ortalama farkı çıkarıldı. Kalan farkın, önceki gecenin uykusu ve o sabahki dinlenik nabızla birlikte değişip değişmediğine bakıldı. %95 aralık sıfırı içeriyorsa sonuç tesadüf olabilir.</p><p>Uyku: ' + st(PF.sleep) + '.</p>' + (PF.sleep3 ? '<p>Son 3 gecenin ortalaması: ' + st(PF.sleep3) + '. Üç gece uzun uyuyan bisikletçiler bir saatlik denemeyi yaklaşık %3 daha hızlı bitirdi (Roberts 2019).</p>' : '') + '<p>Dinlenik nabız: ' + st(PF.rhr) + '.</p>' + (PF.nH ? '<p>HRV (yüzde fark, eğim yüzde 1 başına): ' + st(PF.hrv) + '.</p>' : ''));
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
const BORC = ['düşük', 'orta', 'yüksek'], BORCC = ['ok', 'warn', 'bad'], DUZEN = ['düzenli', 'biraz değişken', 'düzensiz', 'çok düzensiz'], DUZENC = ['ok', 'warn', 'bad', 'bad'];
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
    $('debtNow').innerHTML = oz(num(Math.max(0, B.now)), 'saat', '<b class="' + BORCC[B.st] + '">' + BORC[B.st] + ' borç</b><br>' + fark + (B.nights ? ' Her gece 8 saat uyursan ' + B.nights + ' gecede düşük düzeye iner.' : ''));
    chart('chDebt', [B.series.map(p => ({x: p.t, y: p.v})), B.next.map(p => ({x: p.t, y: p.v}))], {multi: true, alan: true, nokta: [false, true], cols: ['var(--data)', 'var(--ink-2)'], names: ['Borç', '8 saat uyursan'], dotOnly: [false, false], y0: Math.min(0, ...B.series.map(p => p.v)), band: [Math.min(0, ...B.series.map(p => p.v)), B.ok], ref: B.hi, yf: v => num(v), vf: v => num(v, 1) + ' saat'});
  } else { $('debtNow').innerHTML = empty('Uyku borcu için en az 21 gece gerekiyor.', sl.n, 21); }
  // düzen: sekiz haftanın geceleri, sütunlar haftanın günleri
  const D = sl.grid.filter(q => q.v != null), son = sl.grid.find(q => q.k === COACH.lday(Date.now())), gun = i => { const a = sl.grid.filter((q, j) => j % 7 === i && q.v != null).map(q => q.v); return a.length >= 3 ? saatDk(a.reduce((x, y) => x + y, 0) / a.length) : '–'; };
  const X = i => 25 + i % 7 * 50, Y = i => 17 + Math.floor(i / 7) * 34, bas = 'Bir ay simgesine dokununca o gecenin uyku süresi burada yazar.';
  $('wReg').innerHTML = (G.sd == null ? empty('Düzen ölçüsü için son 60 günde en az ' + G.need + ' gece gerekiyor.', G.n, G.need) : oz('±' + num(G.sd), 'dk', '<b class="' + DUZENC[G.c] + '">' + DUZEN[G.c] + '</b><br>Uyku süren geceden geceye genelde bu kadar değişiyor.' + (G.ch ? ' Önceki iki ayda ' + num(G.prev) + ' dakikaydı.' : ''))) +
    '<div class="aylar">' + ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(t => '<span>' + t + '</span>').join('') + '<svg viewBox="0 0 350 272" role="img" aria-label="Son sekiz haftanın geceleri: ' + D.length + ' gece ölçüldü, ' + D.filter(q => q.v < COACH.SLEEP_LOW).length + ' gece 6 saatin altında">' +
    sl.grid.map((q, i) => q.fut ? '' : q.v == null ? '<circle cx="' + X(i) + '" cy="' + Y(i) + '" r="2" fill="var(--ink-2)" fill-opacity=".5"/>' : ay(X(i), Y(i), 12, q.v)).join('') + (son && son.v != null ? '<circle cx="' + X(sl.grid.indexOf(son)) + '" cy="' + Y(sl.grid.indexOf(son)) + '" r="15" fill="none" stroke="var(--brand)" stroke-width="1.6"/>' : '') + '</svg>' + (D.length < 21 ? '' : [0, 1, 2, 3, 4, 5, 6].map(i => '<b>' + gun(i) + '</b>').join('')) + '</div>' +
    '<p class="sub" id="ayTxt" aria-live="polite">' + bas + '</p><div class="legend">' + ayL(8, '8 saat ve üstü') + ayL(7, '7 saat') + ayL(6, '6 saat') + ayL(5, '6 saatin altı') + (son && son.v != null ? '<span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="var(--brand)" stroke-width="2"/></svg>dün gece</span>' : '') + '</div>' +
    more('Nasıl okunur?', '<p>Her ay simgesi bir gecedir. Sütunlar uyandığın günü gösterir, en alttaki sıra bu haftadır; altındaki sayılar o günün ortalamasıdır. Nokta, o gecenin ölçülmediğini gösterir.</p>' + (W ? '<p>Son 12 haftada cumartesi ve pazar sabahına uyandığın geceler ortalama ' + hm(W.we) + ', öteki geceler ' + hm(W.wd) + '. ' + (W.sig ? 'Aradaki ' + Math.round(Math.abs(W.d) * 60) + ' dakikalık fark tesadüf olamayacak kadar belirgin.' : 'Aradaki fark tesadüf olabilir.') + '</p>' : '') + '<p>Değişim 60 dakikaya kadarsa düzenli, 90 dakikaya kadarsa biraz değişken, üstü düzensiz sayılır. Bu sınırlar yaşlı yetişkinleri beş yıl izleyen bir çalışmadan gelir (Huang 2020). Tek hafta güvenilir bir sayı vermez; bu yüzden son 60 geceye bakılır.</p>');
  $('wReg').querySelector('svg').addEventListener('pointerdown', e => {
    const b = e.currentTarget.getBoundingClientRect(), c = Math.floor((e.clientX - b.left) / b.width * 7), r = Math.floor((e.clientY - b.top) / b.height * 8), q = sl.grid[Math.max(0, Math.min(7, r)) * 7 + Math.max(0, Math.min(6, c))];
    $('ayTxt').textContent = !q || q.fut ? bas : new Date(q.t).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long', weekday: 'long'}) + ': ' + (q.v == null ? 'uyku kaydı yok.' : hm(q.v) + ' uyku.');
  });
  // koşunun bitiş saati
  const gece = N ? '<p>Koştuğun günlerin gecesi ortalama ' + hm(N.run) + ' (' + N.nRun + ' gece), koşmadığın günlerin gecesi ' + hm(N.rest) + ' (' + N.nRest + ' gece). Aradaki ' + Math.round(Math.abs(N.d) * 60) + ' dakikalık fark ' + (Math.abs(N.d) > N.ci ? 'tesadüf olamayacak kadar belirgin.' : 'tesadüf olabilir.') + '</p>' : '';
  if (E && E.bins) {
    const P = E.bins.map(b => b.n >= 4 ? b : null), ucs = P.flatMap(b => b ? [b.m - Math.min(b.ci, 45), b.m + Math.min(b.ci, 45)] : []), a = Math.min(-15, ...ucs), z = Math.max(15, ...ucs), H = v => 10 + (z - v) / (z - a) * 130, kes = v => Math.max(a, Math.min(z, v));
    const renk = b => b.m + b.ci < 0 ? ['var(--bad)', ' class="bad"'] : b.m - b.ci > 0 ? ['var(--good)', ' class="ok"'] : ['var(--data)', ''];
    const yok = Math.abs(E.b) < 1, saat = v => (v % 1 ? Math.floor(v) + ':30' : v + ':00'), ikili = (q, ad, f) => q ? '<p>' + ad + ': ' + saat(E.md) + ' ve sonrasında biten koşulardan sonra ' + f(q.late) + ', daha erken bitenlerden sonra ' + f(q.early) + '. ' + (Math.abs(q.d) > q.ci ? 'Aradaki fark belirgin.' : 'Aradaki fark tesadüf olabilir.') + '</p>' : '';
    $('wLate').innerHTML = oz(yok ? '0' : isa(E.b), 'dk', '<b class="' + (!E.sig ? '' : E.b < 0 ? 'bad' : 'ok') + '">koşun bir saat geç bitince uykundaki değişim</b><br>' + E.nE + ' akşam koşusundan hesaplandı; ' + (E.sig ? 'tesadüf olamayacak kadar belirgin.' : 'fark tesadüf olabilir.')) +
      '<div class="sut"><svg viewBox="0 0 400 150" role="img" aria-label="Koşunun bitiş saatine göre o gecenin uykusu, koşmadığın gecelerden farkı"><path d="M0 ' + f1(H(0)) + 'H400" stroke="var(--ink-2)" stroke-width="1.6" stroke-dasharray=".1 6" stroke-linecap="round"/>' + P.map((b, i) => { if (!b) return ''; const x = 40 + i * 80, c = renk(b)[0]; return '<path d="M' + x + ' ' + f1(H(kes(b.m - b.ci))) + 'V' + f1(H(kes(b.m + b.ci))) + '" stroke="' + c + '" stroke-opacity=".28" stroke-width="16" stroke-linecap="round"/><path d="M' + x + ' ' + f1(H(0)) + 'V' + f1(H(b.m)) + '" stroke="' + c + '" stroke-width="2"/><circle cx="' + x + '" cy="' + f1(H(b.m)) + '" r="6.5" fill="' + c + '" stroke="var(--zem)" stroke-width="2"/>'; }).join('') + '</svg>' +
      E.bins.map(b => '<span>' + b.name + '</span>').join('') + P.map(b => b ? '<b' + renk(b)[1] + '>' + (Math.abs(b.m) < .5 ? '0' : isa(b.m)) + '</b>' : '<b>–</b>').join('') + '</div><p class="sub">Sayılar, koşunun bittiği saate göre o gece kaç dakika fazla ya da az uyuduğunu gösterir. Noktalı çizgi koşmadığın geceler; açık renkli şerit, gerçek değerin bulunabileceği aralık.</p>' +
      more('Öteki göstergeler', (ikili(E.rhr, 'Ertesi gün dinlenik nabzın', v => Math.abs(v) < .05 ? 'normal düzeyinde' : 'normalinden ' + num(Math.abs(v), 1) + ' atım ' + (v < 0 ? 'düşük' : 'yüksek')) + ikili(E.ss, 'Uyku puanın', v => num(v)) || '<p>Ertesi sabahların kaydı biriktikçe burada çıkacak.</p>') + (E.bL != null ? '<p>Koşunun ağırlığı: ' + (Math.abs(E.bL) < .5 ? 'uykunu değiştirmiyor.' : 'eşik nabzında bir saat koşmak kadar yorucu bir koşudan sonra uykun ortalama ' + num(Math.abs(E.bL)) + ' dakika ' + (E.bL < 0 ? 'kısalıyor' : 'uzuyor') + (E.sigL ? '.' : '; bu fark tesadüf olabilir.')) + '</p>' : '')) + (gece ? more('Koştuğun geceler', gece) : '') +
      more('Nasıl hesaplandı?', '<p>Koşudan sonraki gecenin uykusu, 6 hafta öncesiyle 6 hafta sonrası arasındaki koşusuz gecelerin ortalamasıyla karşılaştırıldı; hafta içi ile hafta sonu ayrı tutuldu. Saat başına değişim yalnız 18:00\'den sonra biten koşulardan bulundu ve koşunun yükü de hesaba katıldı. Kol saatin yatış saatini göndermediği için koşular yatışa kalan süreye göre değil, bittikleri saate göre ayrıldı.</p>');
  } else $('wLate').innerHTML = empty('En az 15 akşam koşusu ve o gecelerin uyku kaydı gerekiyor.', E ? E.nE : 0, 15) + (gece ? more('Koştuğun geceler', gece) : '');
  // uyku süresi → dinlenik nabız
  if (Q && Q.bins) {
    const P = Q.bins.filter(b => b.n >= 4), a = Math.min(-1, ...P.map(b => b.m - b.ci)), z = Math.max(1, ...P.map(b => b.m + b.ci)), L = v => ((v - a) / (z - a) * 92 + 4).toFixed(1), ters = Q.sig && Q.b > 0;
    $('wDose').innerHTML = oz(Math.abs(Q.b) < .05 ? '0' : isa(-Q.b, 1), 'atım', '<b class="' + (Q.sig && !ters ? 'warn' : '') + '">bir saat az uyuyunca dinlenik nabzındaki değişim</b><br>' + (ters ? 'Beklenenin tersi çıktı. Sebebi başka bir etken olabilir; ' + (S.ekip ? 'Kheiron' : 'antrenör') + ' bu sonucu kullanmıyor.' : Q.n + ' günden hesaplandı; ' + (Q.sig ? 'tesadüf olamayacak kadar belirgin.' : 'fark tesadüf olabilir.'))) +
      '<div class="hft uc" style="--s:' + L(0) + '%">' + Q.bins.map(b => '<span>' + b.name + '</span>' + (b.n >= 4 ? '<div class="rng"><i style="left:' + L(b.m - b.ci) + '%;right:' + (100 - L(b.m + b.ci)).toFixed(1) + '%"></i><b style="left:' + L(b.m) + '%"></b></div><b class="r' + (b.m - b.ci > 0 ? ' bad' : '') + '">' + (Math.abs(b.m) < .05 ? '0' : isa(b.m, 1)) + '</b>' : '<div class="rng"></div><b class="r">–</b>')).join('') + '</div><p class="sub">Sayılar, o gece uyuduğun süreye göre ertesi gün dinlenik nabzının kaç atım değiştiğini gösterir. Noktalı çizgi ortalaman; şerit, gerçek değerin bulunabileceği aralık.</p>' +
      more('Nasıl hesaplandı?', '<p>Önceki iki günde koştuğun günler sayılmadı, çünkü koşu da nabzı yükseltir. Mevsim ve form değişimi karışmasın diye uykunun da nabzının da yakın dönem ortalamandan farkına bakıldı. Ardışık günler birbirine benzediği için güven aralığı buna göre genişletildi (r = ' + num(Q.r, 2) + ', %95 aralık ' + num(Q.lo, 2) + ' ile ' + num(Q.hi, 2) + ').</p>' + (HS ? '<p>HRV: bir saat fazla uyuduğun gecelerde ' + (HS.sig ? '%' + num(Math.abs(HS.b), 1) + (HS.b > 0 ? ' yüksek.' : ' düşük.') : 'belirgin bir fark yok.') + '</p>' : ''));
  } else $('wDose').innerHTML = empty('Koşudan uzak en az 40 günün uykusu ve dinlenik nabzı gerekiyor.', Q ? Q.n : 0, 40);
}

/* ---------- ANTRENÖR ---------- */
function kEksikler() { // süresi olmayan koşular (eski yedekler) listeye girmez
  if (st.runs.some(r=>r.incomplete)) {
    st.incompleteRuns = [...(st.incompleteRuns || []), ...st.runs.filter(r=>r.incomplete)];
    st.runs = st.runs.filter(r=>!r.incomplete);
  }
}
// Sessiz deneme: son 60 günde eski ve yeni düzenin kararı yan yana (Ayarlar). Günler parça parça hesaplanır, ekran donmaz
async function ekKiyas() {
  openSheet('Son 60 gün, eski ve yeni', '<div id="ekK"><p class="sub">Hesaplanıyor…</p></div>');
  const L = []; for (const x of COACH.ekipGunler(dataD(), S, HC.d)) { L.push(x); if (L.length % 3 === 0) { await new Promise(r => setTimeout(r)); if (!$('ekK')) return; $('ekK').firstChild.textContent = L.length + ' gün hesaplandı…'; } }
  if (!$('ekK')) return; const ad = x => esc(x.type) + (x.cap ? ', en fazla ' + x.cap + ' dk' : x.km ? ', ' + num(x.km, 1) + ' km' : ''), F = L.filter(x => !x.ayni).reverse();
  $('ekK').innerHTML = '<p>' + L.length + ' günün ' + (L.length - F.length) + ' tanesinde iki düzen aynı şeyi söyledi, ' + F.length + ' tanesinde ayrıldı.</p>' + F.map(x => '<div class="ekg"><b>' + esc(new Date(x.t).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long', weekday: 'long'})) + '</b><p>Eski: ' + ad(x.eski) + '</p><p>Yeni: ' + ad(x.yeni) + '</p><p class="sub">' + esc(x.soz) + '</p>' + (x.kosu ? '<p class="sub">O gün ' + num(x.kosu, 1) + ' km koştun.</p>' : '') + '</div>').join('') +
    '<p class="sub">Her gün, o sabah bilinenlerle yeniden hesaplandı. Kaydettiğin yorgunluk, ağrı ve hastalık notları da hesapta.</p>';
}
// Eir'in sorusu: kendi satırında ya da penceresinde. Kararları ekip/eir*.js verir, burası çizer ve düğmeyi iletir
const X0 = () => document.visibilityState === 'visible' && !$('antrenor').hidden && !$('eirP'); // Kheiron'un kartı ekranda mı
const eirYaz = () => LS.set('kl.set', S);
const eirDugme = (v, ad) => (v.ben ? '<p class="me">' + esc(v.ben) + (v.degistir && ad === 'data-eir' ? '<button type="button" data-eir="degistir">' + eirSoz('ay.degistir') + '</button>' : '') + '</p>' : '') + (v.sec.length ? '<div class="opts" role="group">' + v.sec.map(o => '<button type="button" ' + ad + '="' + o.n + '" data-q="' + esc(v.q) + '"' + (o.on != null ? ' aria-pressed="' + !!o.on + '"' : '') + '>' + esc(o.y) + '</button>').join('') + '</div>' : '') +
  (v.ilk === 'sor.ac' && v.bit ? '<div class="eira"><button type="button" data-eirac="sor.ac">' + eirSoz('ay.sor') + '</button></div>' : '') +
  (/^sor\.(tanima$|gun)/.test(v.q) ? '<a class="btn" href="#defter">Eir\'in defteri</a>' : '') +
  (['tani.yaris.evet', 'sor.degisiklik'].includes(v.q) ? '<a class="btn" href="#ayarlar" data-to="ayPlan">Ayarlar\'ı aç</a>' : '') +
  (ad === 'data-eir' && v.atla ? '<div class="eira">' + (v.baska ? '<button type="button" data-eir="baska">' + eirBaska() + '</button>' : '') + (v.birdaha ? '<button type="button" data-eir="birdaha">' + eirSoz('ay.birdaha') + '</button>' : '') + (/^tanis\.(\d|y2)/.test(v.q) && /^tanis\.ac/.test(v.ilk) ? '<button type="button" data-eir="sonra">' + eirSoz('ay.sonra') : '<button type="button" data-eir="atla">' + eirSoz('ay.atla')) + '</button></div>' : '');
const eirBaska = () => esc(COACH.eir.SOZ['gun.neden'].c.at(-1)[0]); // "Başka bir şey var"
const eirSoz = k => esc(COACH.eir.SOZ[k].s[0]);
let EIRV = null; // bu çizimde Eir'in satırında görünen
function eirSatir() {
  const v = EIRV = S.ekip ? COACH.eir.goster(A) : null; if (!v || v.gizli) return ''; if (v.yeni) eirYaz();
  return '<div class="ekl"><div class="ab eir" data-eiry="s">' + ekCiz('beden', 64) + '<div><div class="nm">' + esc(EKIP.ayar.ad.beden) + '</div><p' + (v.sec.length ? '' : ' role="status"') + '>' + esc(v.metin) + '</p>' + eirDugme(v, 'data-eir') + '</div></div></div>';
}
// Eir'in penceresi: konuşma burada sürer, kapanınca Bugün kartı yenilenir ve Kheiron kendi yerinde konuşur
function eirAc(q, o) {
  if (q) { COACH.eir.basla(COACH.eir.ctx(A), q, { yer: 'p', ...o }); eirYaz(); }
  if ($('eirP')) return eirCiz(); openSheet(EKIP.ayar.ad.beden, '<div id="eirP" class="eir" data-eiry="p"></div>', () => { const y = scrollY; COACH.eir.kapandi(A); eirYaz(); recompute(); scrollTo(0, y); }); eirCiz();
}
function eirCiz() {
  const v = COACH.eir.simdi(A), p = $('eirP'), k = p.closest('.sheet').querySelector('.x'); p.innerHTML = '<div class="eks">' + ekImg('beden', 110, ekDurum().beden) + '</div><p class="q" role="status">' + esc(v.metin) + '</p>' + eirDugme(v, 'data-eir'); k.textContent = COACH.eir.kapanis(A);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-eir], [data-kart], [data-eirac], [data-eiris]'); if (!b || !A) return; const y = scrollY, n = b.dataset.eir;
  if (b.dataset.eirac === 'sor.ac') { COACH.eir.sorAc(A); eirYaz(); return eirAc(); }
  if (b.dataset.eirac) return eirAc(b.dataset.eirac, b.dataset.gun ? {v: {hg: +b.dataset.gun}} : {});
  // Kheiron'a doğrudan söylenen: "Bugün koşabilirim"
  if (b.dataset.eiris) { COACH.eir.bugunKos(A); eirYaz(); recompute(); return scrollTo(0, 0); }
  if (b.dataset.kart != null) COACH.eir.kartSec(A, b.dataset.q, +b.dataset.kart); else if (n === 'atla') COACH.eir.atla(A); else if (n === 'sonra') COACH.eir.tanisBirak(A); else if (n === 'degistir') COACH.eir.degistir(A); else if (n === 'birdaha') { COACH.eir.birdaha(A); eirAy(); } else if (n === 'baska') return eirAc('durum.liste'); else COACH.eir.cevapla(A, b.dataset.q, +n);
  eirYaz(); kartKur(); if (!b.closest('#eirP') && n != null && COACH.eir.simdi(A).yer === 'p' && n !== 'atla') return eirAc(); // koşu günü sorusu satırda başlar, pencerede sürer
  if (b.closest('#eirP')) return n === 'atla' ? b.closest('.sheet').querySelector('.x').click() : eirCiz();
  recompute(); scrollTo(0, y);
});
// Bugünkü koşunun saati: dokununca saat seçilir, o gün için söz budur (hatırlatma ve Eir'in sorusu ona göre gelir)
const eirSaat = () => { const b = S.ekip && !S.dur && !S.ara && COACH.eir.havaBugun(COACH.eir.ctx(A)); return b ? '<label class="eirt">Koşu saati<input type="text" size="5" readonly role="button" aria-haspopup="dialog" data-eirsaat value="' + COACH.eir.saatYazi(b.at) + '"></label>' : ''; };
document.addEventListener('change', e => { const b = e.target.closest('[data-eirsaat]'), m = b && /^(\d\d):(\d\d)$/.exec(b.value); if (!m || !A) return; const X = COACH.eir.ctx(A); COACH.eir.saatYaz(X, +m[1] + m[2] / 60); X.E.olay.at(-1).secili = 1; eirYaz(); recompute(); });
// Tanışma penceresi bir kez kendiliğinden açılır: Antrenör sayfası görünürken, eşitleme bitince ve başka pencere yokken
function eirTanis() { if (!A || !S.ekip || busy || !A.runs.length || document.visibilityState !== 'visible' || $('antrenor').hidden || document.querySelector('.sheet')) return; const q = COACH.eir.tanisAc(A); if (q) eirAc(q); }
// Bildirimden gelen cevap: önce eşitleme biter; koşu bu arada geldiyse soru kapanmıştır
let EIRB = null;
function eirBekleyen() {
  if (!EIRB || !A || busy || !S.ekip) return eirTanis(); const {q, si, d, n} = EIRB; EIRB = null; const X = COACH.eir.ctx(A); if (q === 'pazar' && d === X.d) return eirAc(q, {tur: 'pazar', si}); if (d !== X.d || S.dur || S.ara || !COACH.eir.havaBugun(X)) return renderAntrenor();
  if (/^hava\./.test(q)) { if (!X.E.k || !/^hava\./.test(X.E.k.ilk)) eirAc(q, {tur: 'hava', si, v: COACH.eir.havaV(X)}); return renderAntrenor(); }
  eirAc(q, {tur: 'gun', si, v: COACH.eir.gunV(X)}); if (n != null) { COACH.eir.cevapla(A, COACH.eir.simdi(A).q, n); eirYaz(); kartKur(); eirCiz(); }
}
// Kheiron'un sözü (Bugün kartında) ve alt antrenörler ("Neden bu antrenman?" açılınca)
const ekYuz = kim => '<span class="ekr">' + ekImg(kim, 44, ekDurum()[kim]) + '</span><span class="eka"><b>' + esc(EKIP.ayar.ad[kim]) + '</b><small>' + esc(EKIP.ayar.is[kim]) + '</small></span>', ekBas = kim => '<summary aria-label="' + esc(EKIP.ayar.ad[kim]) + ' yorumu">' + ekYuz(kim) + '</summary>';
// bir antrenörün bölümü: çizimi, adı ve altında söyledikleri
const ekBol = (kim, ic) => '<div class="ebl"><div class="ebb">' + ekYuz(kim) + '</div><div class="ebi">' + ic + '</div></div>';
const ekNot = (kim, ic, ac) => '<details class="cn ekn"' + (ac ? ' open' : '') + '>' + ekBas(kim) + '<div class="mc">' + ic + '</div></details>';
const ekHoca = () => { const K = S.ekip && COACH.ekip(A), kart = K && COACH.eir.kart(A); if (kart) { if (X0()) { S.eir.kart.gor = 1; kartKur(); } eirYaz(); } return K ? '<div class="ekb">' + ekCiz('hoca', 84) + '<div><b>' + esc(K.ad) + ' ' + inf('ekip') + '</b><span>' + esc(K.is) + '</span></div></div>' + (kart ? '<div class="eir" role="status"><p class="ekp">' + esc(kart.metin) + '</p>' + eirDugme(kart, 'data-kart') + '</div>' : '<p class="ekp">' + esc(K.metin) + '</p>') : ''; };
function ekSatir() {
  const K = S.ekip && COACH.ekip(A); if (!K) return '';
  const sat = r => '<div class="ab">' + ekCiz(r.kim, 64) + '<div><div class="nm">' + esc(r.ad) + '</div><div class="st">' + esc(r.is) + '</div><p>' + esc(r.metin) + '</p>' +
    (r.yon ? '<div class="abar ek' + (r.yon < 0 ? ' kotu' : '') + '" role="img" aria-label="' + (r.yon < 0 ? 'Uyarı' : 'İyi haber') + ', önemi 10 üzerinden ' + Math.round(r.puan) + '"><i style="width:' + Math.max(4, r.puan * 10) + '%"></i></div>' : '') + '</div></div>';
  // önemli uyarı açık gelir; ötekiler tek sırada çizimiyle durur, dokununca sözü altında açılır. Eir'in sakin yeri günlüğün başlığıdır
  const on = K.satir.filter(r => r.acik && !(r.kim === 'beden' && EIRV)).sort((a, b) => b.puan - a.puan), az = K.satir.filter(r => !r.acik && r.kim !== 'beden');
  return (on.length ? '<div class="ekl">' + on.map(sat).join('') + '</div>' : '') + '<div class="ek5">' + az.map(r => '<button type="button" data-eks="' + r.kim + '" aria-expanded="false" aria-label="' + esc(r.ad) + ' yorumu">' + ekImg(r.kim, 52, ekDurum()[r.kim]) + '<span>' + esc(r.ad) + '</span></button>').join('') + '</div><p class="ekx" hidden></p>';
}
// Beslenme kartı: dengeli günde tek satırdır, dokununca açılır. Her yiyeceğin iki resmi var; hangisinin görüneceğini yalnız .bsy kuralı seçer (index.html)
function renderBesin() {
  const box = $('besin'), K = S.ekip && COACH.besin(A, Date.now()), B = EKIP.besin; box.hidden = !K; if (!K) { box.innerHTML = ''; return; }
  const m = LS.get('kl.cm', {}); A.bes = m.bes = B.isle(m.bes || [], COACH.lday(A.now), K.key); LS.set('kl.cm', m); // söylenen söz 45 gün yinelenmesin; kart gece yeniden çizilince de yazılır
  const acik = !!box.querySelector('details[open]:not(.closing)'), ic = '<div class="bsc' + (K.yemek.length < 4 ? ' az' : '') + '" role="img" aria-label="Çizimde ' + esc(B.oku(K.yemek)) + ' var">' + B.dizi(K.yemek).map(([k, en, oran]) => '<i class="bsy" style="width:' + en + '%;aspect-ratio:' + oran + ';--k:url(medya/y-' + k + '-koyu.webp);--a:url(medya/y-' + k + '-acik.webp)"></i>').join('') + '</div>' +
    '<div class="cn ekn bsn"><span class="ekr">' + ekImg(B.KIM, 44, ekDurum()[B.KIM]) + '</span><div class="eka"><b>' + esc(EKIP.ayar.ad[B.KIM]) + '</b><small>' + esc(B.IS) + '</small><p class="lead">' + esc(K.metin) + '</p></div></div>', bas = '<h3 data-ik="besin">' + esc(K.baslik) + '</h3>';
  box.innerHTML = K.acik ? bas + ic : '<details class="bsd"' + (acik ? ' open' : '') + '><summary>' + bas + '</summary><div class="mc">' + ic + '</div></details>';
}
// Eir'in defteri: çizimine dokununca açılır. Notlar COACH.eir.defter'den, filiz defter.js'ten. sil: sayfa kapanana kadar geri alınabilen notlar
const DFO = {ilk: 0, kez: 0, sil: new Map(), ac: null, duz: null};
function dfSatir() { const L = COACH.eir.defter(A).map(n => ({...n})); for (const [id, x] of DFO.sil) if (!L.some(n => n.id === id)) L.splice(x.i, 0, {id, silindi: x}); return L; }
function renderDefter() {
  if (!A) return; const L = dfSatir(), dug = (y, k, v = '') => '<button type="button" data-df="' + k + '" data-v="' + esc(v) + '">' + y + '</button>', H = EKIP.hikaye.beden;
  const kim = '<div class="dfson">' + more('Eir kimdir?', '<p>' + esc(H.kim) + '</p><h4 class="glh">Burada ne yapıyor</h4><p>' + esc(H.biz) + '</p><h4 class="glh">Çizimi ne zaman değişiyor</h4><p>' + esc(H.degisir) + '</p>') + (S.eirTan ? '<button type="button" class="eirb" data-df="bastan">' + eirSoz('ay.basta') + '</button>' : '') + '</div>';
  const bas = '<a class="back" href="#antrenor"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>Bugün</a><h1>Eir\'in defteri</h1><p>' + (L.length ? 'Seni tanıdıkça buraya yazıyorum. Yanlışım varsa üstüne dokun, düzelteyim.' : eirSoz('def.bos')) + '</p>';
  if (!L.length) { $('defter').innerHTML = bas + '<button type="button" class="go" data-df="anlat">' + esc(COACH.eir.SOZ['def.bos'].c[0][0]) + '</button><img class="dfbos" alt="" src="medya/e-beden-gb.webp">' + kim; return; }
  const satir = L.map(n => { const ac = DFO.ac === n.id, dz = ac && DFO.duz;
    if (n.silindi) return {hal: 'sil', dus: n.silindi.yeni ? (n.silindi.yeni = 0, 'yeni') : 1, html: '<p role="status">' + esc(n.silindi.metin) + '</p><div class="dfb">' + dug('Geri al', 'geri', n.id) + '</div>'};
    const sor = ac && !dz && COACH.eir.defterDokun(A, n.id), [g, dg, sl] = COACH.eir.SOZ[n.sor || 'def.dokun.soyledi'].c.map(c => esc(c[0]));
    return {hal: ac ? 'ac' : '', html: (n.sabit ? '<p>' + esc(n.metin) + '</p>' : '<button type="button" data-df="not" data-v="' + esc(n.id) + '" aria-expanded="' + ac + '">' + esc(n.metin) + '</button>') + (dz ? '<p class="dfs" role="status">' + esc(dz.metin) + '</p><div class="dfb">' + dz.sec.map(([y, i]) => dug(esc(y), 'cevap', i)).join('') + '</div>' : ac ? (sor ? '<p class="dfs">' + esc(sor) + '</p>' : '') + '<div class="dfb">' + (n.sor ? dug(g, 'not', n.id) : '') + (n.deg ? dug(dg, 'degil', n.id) : '') + dug(sl, 'sil', n.id) + '</div>' : '')}; });
  const p = DFO.ilk || !DFO.c ? 0 : DFO.c.p(); $('defter').innerHTML = bas + '<div></div>' + kim; DFO.c = DEFTER.ciz($('defter').children[3], {satir, cicek: ekDurum().beden >= 5, oynat: DFO.ilk ? DFO.kez ? 'kisa' : 1 : 0, daha: 'notum daha var', don: 'İlk notlarıma dön', alt: 'Her yaprak, seninle ilgili öğrendiğim bir şey.'}); if (DFO.ilk) { DFO.ilk = 0; DFO.kez = 1; } if (p) DFO.c.sayfa(p);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-df]'); if (!b || !A) return; const k = b.dataset.df, v = b.dataset.v, ER = COACH.eir, y = scrollY; DEFTER.bitir();
  if (k === 'anlat') { ER.anlat(A); eirYaz(); return eirAc(); }
  if (k === 'bastan') return openSheet(EKIP.ayar.ad.beden, '<p>' + eirSoz('ay.basta.sor') + '</p><div class="eir"><div class="opts"><button type="button" class="x" data-df="basla">' + esc(ER.SOZ['ay.basta.sor'].c[0][0]) + '</button><button type="button" class="x">' + esc(ER.SOZ['ay.basta.sor'].c[1][0]) + '</button></div></div>');
  if (k === 'basla') { ER.bastan(A); eirYaz(); recompute(); return void setTimeout(() => { eirAc(ER.tanisAc(A) || 'tanis.ac'); }, 300); }
  if (k === 'not') { DFO.ac = DFO.ac === v ? null : v; DFO.duz = null; }
  else if (k === 'degil') { const d = ER.defterDuzelt(A, v); if (d && d.ac) return eirAc(d.ac); DFO.duz = d; }
  else if (k === 'cevap') { ER.defterSec(A, DFO.ac, +v); DFO.ac = DFO.duz = null; }
  else if (k === 'sil') { const i = dfSatir().findIndex(n => n.id === v), r = ER.defterSil(A, v); if (r) DFO.sil.set(v, {...r, i, yeni: 1}); DFO.ac = DFO.duz = null; }
  else if (k === 'geri') { DFO.sil.get(v)?.geri(); DFO.sil.delete(v); }
  if (k !== 'not' && k !== 'degil') { eirYaz(); recompute(); } else renderDefter(); scrollTo(0, y);
});
function renderAntrenor() {
  hfAy();
  if (!A) return; setTimeout(eirTanis, 800);
  havaKoy();
  const w = COACH.coach(A), z = RM.hrZones(A.lthr);
  const best = w.kind==='rest'||w.kind==='done'?null:bestSlot(), S0 = st.runs[0] ? COACH.session(A, st.runs[0]) : null, last = S0 && S0.main; // bölünmüş koşu: ana kayıt ve toplam
  kRecord();
  safe(() => renderRec(w));
  const KE = S.ekip && COACH.ekip(A), neden = KE && w.why ? EKIP.ortak.tekrarsiz(w.why.trim(), [KE.metin, ...KE.satir.filter(r => r.acik).map(r => r.metin)]) : w.why; // açık duran sözün dediğini "Neden" bölümü yinelemez
  $('today').innerHTML = '<span class="gun">Bugün</span><h1>' + esc(w.type) + '</h1><p>' + esc(w.text) + '</p>' + ekHoca() + (S.ekip && COACH.eir.bugunVar(A) ? '<button type="button" class="btn" data-eiris="bugun">' + eirSoz('ay.bugun') + '</button>' : '') + eirSatir() + ekSatir() + (S.ekip ? '<button type="button" class="eirb" data-eirac="sor.ac">' + eirSoz('ay.sor') + '</button>' : '') + eirSaat() + '<div class="chips"><span id="formCip">' + formCip() + '</span>' + (REC ? '<span' + (REC.level ? ' style="color:var(--' + (REC.level >= 2 ? 'bad' : 'caution') + ')"' : '') + '>Toparlanma ' + (REC.level >= 2 ? 'eksik' : REC.level ? 'orta' : REC.rhr?.fresh && REC.rhr.base != null && REC.sleep?.h!=null ? 'iyi' : 'için veri eksik') + '</span>' : '') + '<span>Kolay nabız ' + COACH.easyLo(A) + '–' + COACH.easyHi(A) + '</span>' + (best ? '<a href="#ruzgar">En uygun saat: ' + esc(hourLab(best.s)) + (best.rev ? ', ters yön' : '') + '</a>' : '') + '</div>' + more(w.kind === 'rest' ? 'Neden dinlenme?' : w.kind === 'done' ? 'Yarın ne var?' : 'Neden bu antrenman?', (neden ? '<p class="why">' + esc(neden) + '</p>' : '') + ekSatir());
  for (const x of $('today').querySelectorAll('.ekb, .ekl')) ekOyna(x);
  const nt = coachNote(); const pp = nt.paras; if (nt.kutu) $('note').innerHTML = '<h3 data-ik="soz">Antrenörlerin notu ' + inf('note') + '</h3>' + nt.kutu.map(b => ekNot(b.kim, b.t.map((x, i) => '<p' + (i ? '' : ' class="lead"') + '>' + esc(x) + '</p>').join(''), b.ac)).join(''); else $('note').innerHTML = '<h3 data-ik="soz">Antrenörün notu ' + inf('note') + '</h3>' + '<div class="cn ses">' + pp.filter(x => x !== nt.side).map(x => '<p class="lead">' + esc(x) + '</p>').join('') + '</div>' + (nt.side ? more('Başka neler var?', '<p>' + esc(nt.side) + '</p>') : '');
  const ak = (q => S.ekip && q && q.f !== 'reason' ? null : q)(COACH.ask(A)); // yeni düzende koşu ve kaçan koşu sorusu Eir'in satırındadır. Antrenörün sorusu, notun hemen altında; cevaplanınca o günün sonuna kadar cevap ve karşılığı görünür
  if (ak) $('note').insertAdjacentHTML('beforeend', askHtml(ak, ak.say));
  const kq = COACH.kgAsk(A); if (kq && (!ak || ak.say) && !(EIRV && EIRV.sec.length) && !(kq.age > 0)) $('note').insertAdjacentHTML('beforeend', askHtml(kq, kq.say)); // kilo sorusu, koşu sorusu cevaplandıktan sonra; bekleyen tek soru olsun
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
  $('plan').innerHTML = (WP.deload && S.ekip ? '<p class="sub">' + esc(COACH.N(A, 'hoca', 'gun.hafif')) + '</p>' : WP.deload ? '<p class="sub">Hafifletme haftası: dört haftadır planı tam koştun. Koşu sayısı aynı, koşular yaklaşık dörtte bir daha kısa.</p>' : '') + COACH.planView(WP, w).map((s, i) => [pDay(s, i), i, s]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([, i, s]) => {
    const cd = !s.done && !s.opt ? CAL.days.find(x => x.si === i) : null;
    const sk = !s.done && !s.opt ? CAL.skip.find(x => x.si === i) : null;
    const isNow = !s.done && i === w.ses;
    // tek satır başlık: ne, hangi gün; altında ne yapılacağı
    const when = s.done ? '✓ ' + new Date(COACH.dayStart(s.done.t)).toLocaleDateString('tr-TR', {weekday: 'long'}) + ', ' + num(s.done.dist / 1000, 1) + ' km' : (CAL.serbest && cd ? isNow || cd.d === calToday ? 'Sırada' : '' : isNow || cd && cd.d === calToday ? 'Bugün' : cd ? calDow[cd.dow] : sk ? 'bu hafta sığmadı' : '') + (cd && !CAL.serbest ? ', ' + String(cd.at).padStart(2, '0') + ':00 civarı' : '');
    const sub = cd ? (isNow && w.cut ? '' : cd.why) : sk ? sk.why : '';
    return '<div class="plan' + (s.done || s.opt || sk ? ' done' : '') + (isNow ? ' now' : '') + '"><div class="ph"><b>' + esc(s.name) + '</b><span>' + esc(when) + '</span></div>' + (s.done ? '' : '<div>' + (isNow && !w.cut || sk ? '' : esc(s.text)) + (nq === i ? temIz(s, WP.ses[i].dose) : '') + (sub ? '<p class="sub">' + esc(sub) + '</p>' : '') + (S.ekip && cd && !s.ek && !CAL.serbest ? '<button type="button" class="eirb" data-eirac="plan.olmuyor" data-gun="' + cd.d + '">' + eirSoz('ay.olmuyor') + '</button>' : '') + '</div>') + '</div>';
  }).join('') + (S.ekip ? (S.dur || S.ara || !A.runs.length ? '' : '<button type="button" class="eirb" data-eirac="ara.sebep">' + eirSoz('ay.ara') + '</button>') : '') + (S.ekip && WP.lim.hard && !WP.lim.wait && WP.lim.bekle.nabiz ? '<p class="sub">' + esc(COACH.N(A, 'hoca', 'gun.sertdur')) + '</p>' : '') + (WP.uzunSinir ? '<p class="sub">' + esc(COACH.N(A, 'hoca', 'hafta.' + WP.uzunSinir)) + '</p>' : '') + (WP.lim.hard && !WP.lim.wait ? '' : S.ekip ? '<p class="sub">' + esc(WP.lim.hard ? COACH.N(A, 'hoca', 'gun.sertbekle', {gun: new Date(COACH.ldayT(WP.lim.from) + 8 * 36e5).toLocaleDateString('tr-TR', {weekday: 'long'}).toLocaleLowerCase('tr'), sebep: WP.lim.wait.replace(/; /g, ' ve ')}) : COACH.N(A, 'hoca', 'gun.sertyok', {sebep: WP.lim.why.join(', ').replace(/, ([^,]*)$/, ' ve $1')})) + '</p>' : '<p class="sub">' + (WP.lim.hard ? 'Sert ve uzun koşu ' + new Date(COACH.ldayT(WP.lim.from) + 8 * 36e5).toLocaleDateString('tr-TR', {weekday: 'long'}) + ' gününe kadar yok, çünkü ' + esc(WP.lim.wait) : 'Şimdilik sert koşu yok, çünkü ' + esc(WP.lim.why.join('; '))) + '.</p>') + (S.ekip && (S.ara || S.dur) ? (S.ara ? '<p class="sub">' + eirSoz('k.ara') + '</p>' : '') : '<p class="sub">Bu haftanın hedefi ' + WP.n + ' koşu, toplam ' + num(WP.targetKm, WP.targetKm % 1 ? 1 : 0) + ' km.' + (!WP.k4 ? ' Bu bir başlangıç önerisi.' : ' Normalde haftada yaklaşık ' + num(WP.k4) + ' km koşuyorsun' + (WP.targetKm > WP.k4 + Math.min(WP.k4 * 0.2, 2.5) + 0.5 ? '; koşular çok kısalmasın diye toplam bunun üstünde.' : '.')) + (WP.az ? ' Daha çok koşu yük sınırına ancak çok kısa koşularla sığardı, bu hafta ' + WP.n + ' koşu yazdım.' : '') + (WP.doneKm ? ' Bu hafta ' + num(WP.doneKm, 1) + ' km koştun.' : '') + ' Koşu sayısını Ayarlar\'dan değiştirebilirsin.</p>');
  safe(renderBesin, renderGoal, renderDetr, renderWeek);
  // gözlemler: önem sırasına göre ilk 4, kalanlar açılır listede; antrenörün notunun bugün anlattığı konular tekrar edilmez
  const NK = {Yük: 'Yük artışı', Gelişim: 'Kolay tempo', VDOT: 'VDOT'}, told = nt.said.map(k => NK[k] || k), yazildi = i => (i.ks || [i.k]).some(k => told.includes(k));
  const ins = COACH.insights(A, A30).filter(i => !yazildi(i)), row = i => '<div class="ins"><b>' + (S.ekip && i.kim ? esc(EKIP.ayar.ad[i.kim]) + ' · ' : '') + esc(INSAD[i.k] || i.k) + '</b><p>' + esc(i.t) + '</p></div>';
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
const formAd = t => t < -30 ? 'Aşırı yorgun' : t < -10 ? 'Yorgun ama gelişiyor' : t < 5 ? 'Dengede' : t < 25 ? 'Dinç, yarışa hazır' : 'Fazla dinlenmiş';
const simdiForm = () => A.formAt(Date.now()); // ekranda görünen Form her yerde bu: koşu biter bitmez düşer, saatler geçtikçe toparlanır
const formCip = () => { const f = simdiForm().form; return 'Form ' + num(f) + ', ' + formAd(f).split(',')[0].toLocaleLowerCase('tr'); };
function gauge(tsb) {
  // −40…+30 aralığı: aşırı yorgun / yorgun ama gelişiyor / dengede / dinç / fazla dinlenmiş (Coggan)
  const lo = -40, hi = 30, a = v => Math.PI * (1 - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)), R = 104, g = 1.1, P = v => [Math.cos(a(v)) * R, -Math.sin(a(v)) * R].map(f1).join(' ');
  const zones = [[-40, -30, 'var(--bad)'], [-30, -10, 'var(--caution)'], [-10, 5, 'var(--ink-2)'], [5, 25, 'var(--good)'], [25, 30, 'var(--caution)']]; // 10.3 renk = anlam
  const lab = formAd(tsb), at = zones.find(z => tsb < z[1]) || zones[4], ang = 180 - a(tsb) * 180 / Math.PI;
  $('gauge').innerHTML = zones.map(z => { const d = 'M' + P(z[0] + g) + 'A' + R + ' ' + R + ' 0 0 1 ' + P(z[1] - g); return z === at ? iz(d, z[2], 3) : '<path d="' + d + '" fill="none" stroke="' + z[2] + '" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>'; }).join('') +
    '<g id="ndl" style="transform:rotate(' + (reduce ? ang : $('gauge')._son || 0) + 'deg);transition:transform 1.3s cubic-bezier(.3,1.2,.5,1)">' + nur(-R, 0, 24, 'nur', 4) + '</g><text class="n" y="-26" text-anchor="middle">' + num(tsb) + '</text><text y="-2" text-anchor="middle">' + esc(lab) + '</text>';
  // 5.7 renk dilimlerinin anlamı (aralıklar form puanı)
  const zl = [['Aşırı yorgun', '−30 altı'], ['Yorgun', '−30 ile −10'], ['Dengede', '−10 ile +5'], ['Dinç', '+5 ile +25'], ['Fazla dinlenmiş', '+25 üstü']];
  if ($('gaugeLeg')) $('gaugeLeg').innerHTML = zones.map((z, i) => '<span><i style="background:' + z[2] + '"></i>' + zl[i][0] + ' <b>' + zl[i][1] + '</b></span>').join('');
  $('gauge')._son = ang; if (!reduce) requestAnimationFrame(() => requestAnimationFrame(() => { const n = $('ndl'); if (n) n.style.transform = 'rotate(' + ang + 'deg)'; }));
}

/* ---------- hedef yarış ---------- */
const gTyaz = () => { $('gTb').textContent = $('gT').value ? new Date($('gT').value + 'T12:00').toLocaleDateString('tr-TR', {day: 'numeric', month: 'long', year: 'numeric'}) : 'Seçilmedi'; };
$('gD').value = S.goalD || ''; $('gT').value = S.goalT || ''; gTyaz();
for (const id of ['gD', 'gT']) $(id).addEventListener('change', () => { S.goalD = $('gD').value; S.goalT = $('gT').value; gTyaz(); LS.set('kl.set', S); recompute(); });
function renderGoal() {
  const box = $('goal'); if (!A) return;
  const d = +S.goalD, t = S.goalT ? new Date(S.goalT + 'T09:00:00+03:00').getTime() : null;
  if (!d || !t) { box.innerHTML = '<p class="mute">Bir yarış mesafesi ve tarih seçince bugünkü formundan başlayan haftalık bir plan hazırlanır.</p>'; return; }
  const p = COACH.racePlan(A, d, t);
  if(COACH.contextOf(A).goal?.left===0){box.textContent='Bugün yarış günün. Ek antrenman yok.';return;} if (!p) { box.innerHTML = '<p class="mute">Tarih 1–30 hafta arasında olmalı.</p>'; return; }
  const wk = w => '<div class="gw' + (w.i === 1 ? ' now' : '') + '"><div class="gh"><b>' + w.i + '. hafta</b><span class="kind" style="--k:' + ({Baz: 'var(--ph-base)', 'Gelişim': 'var(--ph-build)', Zirve: 'var(--ph-peak)', Azaltma: 'var(--ph-taper)'})[w.ph] + '">' + w.ph + '</span><span class="mute">' + dshort(w.t) + '</span></div><div class="rm"><b>' + num(w.targetKm,1) + ' km</b><span>' + w.sessions + ' koşu</span>' + (w.long ? '<span>en uzunu ' + num(w.long, w.long % 1 ? 1 : 0) + ' km</span>' : '') + '</div><p>' + esc(w.key) + '</p></div>';
  box.innerHTML = '<p><b>' + esc(p.nm[0].toLocaleUpperCase('tr') + p.nm.slice(1)) + '</b>, ' + p.days + ' gün sonra. ' + (p.pred > 0 && COACH.raceEvidence(A,d).supported ? 'Tahminin <b>' + fmtT(p.pred) + '</b> (' + F(p.pred / d * 1000) + '/km).' : 'Süre tahmini için en az bir hızlı koşu gerekiyor.') + ' Plan, son 4 haftana göre haftada ' + p.weeks[0].sessions + ' koşu ve yaklaşık ' + num(p.k0) + ' km ile başlıyor.</p>' + p.weeks.slice(0, 2).map(wk).join('') + (p.W > 2 ? more('Tüm haftalar (' + p.W + ')', p.weeks.slice(2).map(wk).join('')) : '');
  const ctx=COACH.contextOf(A), hist=(LS.get('kl.cm',{}).plans||[]).filter(q=>q.id===S.goalT+'/'+S.goalD && q.ws<COACH.weekStart(A.now));
  box.insertAdjacentHTML('beforeend','<p class="sub">'+esc(COACH.raceEvidence(A,d,BT??=COACH.backtest(dataD(),S,A)).text)+'</p>'+(hist.length?more('Geçmiş haftaların planı',hist.map(q=>'<p><b>'+dshort(q.ws)+' haftası, '+num(q.km,1)+' km:</b> '+esc(q.rows.join(' '))+'</p>').join('')):''));
  
}

/* ---------- ara verme (detraining) ---------- */
// Hesap COACH.araEtki'de; burada yalnız yazı ve çizim var. Renk yolu: yeşil yerinde, sarı azalır, kırmızı belirgin azalır; nokta bugün.
// Durum sözü tek, gündelik fiil (Kerem, 30 Ara: "Yükseliyor desek yeter"); beklenti mi ölçüm mü olduğunu satırın altındaki açıklama söyler.
const ARAEV = {yeni: ['koşu yeni bitti', 'Terle giden sıvı bu saatlerde yerine gelir. Su içmeyi unutma.'], artis: ['plazman yükseliyor', 'Sert koşudan sonraki iki günde kanın sıvı kısmı artar.'],
  tam: ['dinleniyorsun', 'Bu kadar ara seni dinlendirir, kazandıkların duruyor.'], plazma: ['plazman azalıyor', 'Uzayan arada önce kanın sıvı kısmı azalır. Koşmaya başlayınca ilk geri gelen de odur.'],
  kalp: ['kalbin daha çok çalışıyor', 'Kanın sıvı kısmı azalınca kalbin aynı tempoda daha hızlı atar. İlk koşuda nabzına uy.'], vo2: ['dayanıklılığın düşüyor', 'Bu haftalarda VO2max da düşmeye başlar. Temelin duruyor, düzenli koşunca geri gelir.'], uzun: ['uzun bir ara', 'Kazandıklarının bir kısmı geri gitti ama sıfırdan başlamıyorsun. Koşuyu yavaş yavaş artır.']};
const ARASOZ = {pv: ['korunuyor', 'azalıyor', 'azaldı', 'çok azaldı'], hr: ['aynı', 'yükseliyor', 'yükseldi', 'çok yükseldi'], vo2: ['değişmedi', 'düşüyor', 'düştü', 'çok düştü'], enz: ['korunuyor', 'azalıyor', 'azaldı', 'çok azaldı']};
const araP = d => Math.min(100, Math.log(1 + d) / Math.log(61) * 100); // yolun ölçeği: 0–60 gün, logaritmik (ilk günler sıkışmasın)
function araYol(E, nHrRuns) {
  const D = E.D, soz = k => ARASOZ[k][R[k].lv], R = Object.fromEntries(E.rows.map(r => [r.k, r]));
  const satir = (k, ad, yazi, alt, isr) => { const {z, lv} = R[k], p = araP(E.n).toFixed(1); return '<div class="ayol"><div><span>' + ad + '</span><b class="' + ['ok', 'warn', 'warn', 'bad'][lv] + '">' + (isr ? '<i aria-hidden="true">' + isr + '</i> ' : '') + yazi + '</b></div><div class="ayl" aria-hidden="true" style="background:linear-gradient(90deg,var(--good) ' + araP(z[0]).toFixed(1) + '%,var(--caution) ' + araP(z[1]).toFixed(1) + '%,var(--bad) ' + araP(z[2]).toFixed(1) + '%)"><u style="left:' + p + '%"></u><em style="left:' + p + '%"></em></div><p>' + alt + '</p></div>'; };
  const asagi = lv => lv ? '▼' : '', pv = R.pv.lv, hr = R.hr.lv, off = E.off, erken = E.erken;
  return '<p class="sub">Koşmadıkça vücudunda ne, ne zaman değişir? Nokta bugünü gösterir.</p>' +
    '<div class="ayt" aria-hidden="true">' + [[2, '2 gün'], [7, '1 hafta'], [14, '2 hafta'], [28, '1 ay']].map(([d, t]) => '<span style="left:' + araP(d).toFixed(1) + '%">' + t + '</span>').join('') + '<span class="s">2 ay</span></div>' +
    satir('pv', 'Kan plazması', E.evre === 'yeni' ? 'toparlanıyor' : E.artis ? 'yükseliyor' : soz('pv'),
      E.evre === 'yeni' ? 'İlk saatlerde terle giden sıvı tamamlanır.' : E.artis ? 'Son iki günde sert ya da çok uzun koştun; böyle koşulardan sonra 48 saate kadar arttığı ölçüldü.' :
      E.h < 48 ? (E.nabizsiz ? 'Son koşunda nabız kaydı yok. Sert geçtiyse plazman bu iki günde yükselir.' : 'Artış yalnız sert ya da çok uzun koşulardan sonra ölçüldü. Son koşun öyle değildi, ama kaybın da yok.') :
      !pv ? 'Araştırmalar belirgin düşüşü ancak 10. günde ölçtü.' : pv < 3 ? 'Koşucularda 10 ile 14 gün arasında yaklaşık %5 azaldığı ölçüldü.' : 'Sporcularda iki ile dört hafta arasında %12 kadar azaldığı ölçüldü.', E.artis ? '▲' : asagi(pv)) +
    satir('hr', 'Aynı tempoda nabzın', erken ? 'henüz erken' : off != null ? (Math.abs(off) < 0.5 ? 'aynı' : num(Math.abs(off), 1) + ' atım ' + (off > 0 ? 'yüksek' : 'düşük')) : soz('hr'),
      erken ? 'Senin ölçümün koşunun ertesi gününden başlar.' : off != null ? 'Senin ' + D.pts.length + ' koşundan ölçüldü: ' + D.gMed + ' günlük olağan arana göre ' + (Math.abs(off) < 0.5 ? 'fark yok.' : off > 0 ? 'kalbin biraz daha çok çalışıyor.' : 'kalbin daha az çalışıyor.') :
      !D ? (nHrRuns < 15 ? 'Senin ölçümün için nabzı kayıtlı 15 koşu gerekiyor, şu an ' + nHrRuns + '. O zamana kadar renkler araştırmalardan.' : 'Senin ölçümün için biraz daha koşu birikmeli. O zamana kadar renkler araştırmalardan.') :
      E.G.gap > D.maxGap ? 'Bugüne kadarki en uzun aran ' + D.maxGap + ' gün. Bundan ötesini araştırmalar söylüyor: koşucularda 14 günde 11 atım yükseldi.' : 'Aranın senin nabzını değiştirdiği henüz net görünmüyor. Renkler araştırmalardan.', off != null ? '' : hr ? '▲' : '') +
    satir('vo2', 'VO2max', soz('vo2'), !R.vo2.lv ? 'Koşucularda ilk 10 günde değişmediği ölçüldü.' : R.vo2.lv < 2 ? 'Koşucularda 10. günde aynıydı, 14. günde %5 kadar düşmüştü.' : 'Sporcularda iki haftada %5, sekiz haftada %16 kadar düştüğü ölçüldü.', asagi(R.vo2.lv)) +
    satir('enz', 'Kas enzimleri', soz('enz'), 'Kasların oksijenle enerji üretmesini sağlar. ' + (R.enz.lv < 2 ? 'İlk küçük düşüş 6. günde ölçüldü.' : 'Sporcularda iki haftada dörtte bir kadar azaldığı ölçüldü.'), asagi(R.enz.lv)) +
    '<div class="legend"><span><i style="background:var(--good)"></i>kayıp yok</span><span><i style="background:var(--caution)"></i>kayıp başlar</span><span><i style="background:var(--bad)"></i>kayıp büyür</span></div>' +
    '<p class="sub">Nabız dışındakileri saat ölçemez, onlar araştırmalardan gelen beklenti. Kayıpların çoğu çok koşan sporcularda ölçüldü, sende daha küçük olabilir.</p>';
}
function renderDetr() {
  const box = $('detr'); if (!box || !A || !A.runs.length) return;
  box.setAttribute('aria-label','Ara sonrası tahminler');
  const E = COACH.araEtki(A, Date.now()), g = E.g, d0 = COACH.dayStart(Date.now());
  const D = E.D, ev = ARAEV[E.evre];
  // son 12 hafta takvimi (pazartesi başlar), km'ye göre büyüyen ışık
  const w0 = new Date(COACH.weekStart(+d0)); w0.setDate(w0.getDate() - 11 * 7);
  const km = new Map(), rid = new Map(); for (const r of A.runs) { const k = COACH.dayStart(r.t); km.set(k, (km.get(k) || 0) + r.dist / 1000); if (!rid.has(k) || !A.part?.[r.id]) rid.set(k, r.id); }
  // en uzun ara: iki koşu günü arasındaki gün farkı (geçmiş aralar takvim günüyle; süren ara koşunun bitişinden sayılır, COACH.araEtki), son 12 haftada; süren ara da sayılır
  const rd = [...km.keys()].sort((a, b) => a - b); let gMax = g;
  for (let i = 1; i < rd.length; i++) if (rd[i] >= +w0) gMax = Math.max(gMax, Math.round((rd[i] - rd[i - 1]) / DAY));
  let cal = '';
  for (let i = 0; i < 84; i++) { const t = new Date(w0); t.setDate(t.getDate() + i); const k = t.getTime(), v = km.get(k) || 0, fut = k > +d0;
    cal += '<' + (v ? 'a href="#kosu/' + esc(rid.get(k)) + '"' : 'i') + ' class="' + (fut ? 'fut' : v >= 10 ? 'k3' : v >= 6 ? 'k2' : v ? 'k1' : '') + (k === +d0 ? ' now' : '') + '" title="' + esc(dshort(k) + (v ? ', ' + num(v, 1) + ' km' : '')) + '"></' + (v ? 'a' : 'i') + '>'; }
  // ay adları: ayın ilk haftasının sütununda; ilk sütun yalnız sonraki ay hemen yanında değilse
  const mon = Array.from({length: 12}, (_, w) => { const t = new Date(w0); t.setDate(t.getDate() + w * 7 + 6); return t; }), mTx = mon.map((t, w) => !w || t.getMonth() !== mon[w - 1].getMonth() ? t.toLocaleDateString('tr-TR', {month: 'short'}) : ''); if (mTx[1]) mTx[0] = '';
  const G = E.G, me = D && G.gap <= D.maxGap ? G.off : null;
  let h = '<div class="calw"><div class="calm">' + mTx.map(t => '<span>' + t + '</span>').join('') + '</div><div class="cald">' + ['Pzt', '', 'Çar', '', 'Cum', '', 'Paz'].map(t => '<span>' + t + '</span>').join('') + '</div><div class="cal">' + cal + '</div></div><p class="calk">12 haftada en uzun ara ' + gMax + ' gün. Koştuğun güne dokununca o koşu açılır.</p>' +
    '<div class="legend"><span><i class="kk" style="background:var(--edge)"></i>koşu yok</span><span><i class="kk" style="background:var(--data);transform:scale(.6)"></i>6 km altı</span><span><i class="kk" style="background:var(--data);transform:scale(.8)"></i>6–10 km</span><span><i class="kk" style="background:var(--data)"></i>10 km ve üstü</span></div>' + // 5.7 takvimin renk anlamı
    '';
  const EV = {kalp: 3, vo2: 4, uzun: 5}[E.evre]; // yeni ekipte Atlas'ın sözü; kısa araların sözü iki düzende de aynı
  h = (E.h < 48 ? oz(Math.max(1, Math.floor(E.h)), 'saat oldu', '<b>' + esc(ev[0]) + '</b><br>' + esc(ev[1])) : oz(g, 'gün ara', '<b>' + esc(ev[0]) + '</b><br>' + esc(S.ekip && EV ? COACH.N(A, 'yuk', 'ara.evre.' + EV) : ev[1]))) + h + araYol(E, nHr());
  // kişisel karşılaştırma: ara gruplarına göre aradan sonraki koşuda nabız farkı, sen ve literatür yan yana
  // fark tipik araya göre (sende önceki koşuların ortalaması, literatürde tipik aradaki etki): tipik aradan kısa aralarda eksi çıkar, 0 değil
  const h0 = h; h = '<p class="sub">Aradan sonraki ilk koşuda, aynı tempoda nabzın kaç atım değişiyor? ' + (D ? 'Sayılar, olağan arandan (' + D.gMed + ' gün) sonraki nabzınla karşılaştırır: daha uzun aradan sonra genelde artı, daha kısasından sonra eksi çıkar. Bütün geçmişindeki ' + D.pts.length + ' koşudan hesaplandı.' : '') + '</p>';
  if (!D) h += empty('Bunu hesaplamak için nabzı kayıtlı en az 15 koşu gerekiyor.', nHr(), 15);
  else {
    const rows = D.B.map(q => ({lab: q.b > 900 ? q.a + '+ gün' : q.a + '–' + q.b + ' gün', me: q.n >= 2 ? q.d : null, n: q.n, lit: D.lit(Math.sqrt(q.a * Math.min(q.b, 42))), now: G.gap >= q.a && G.gap <= q.b}));
    const mx = Math.max(8, ...rows.map(r => Math.max(Math.abs(r.me || 0), Math.abs(r.lit)))), z0 = 30, P = v => z0 + v / mx * (v >= 0 ? 100 - z0 : z0); // sıfır %30'da
    const hb = (v, c) => v == null ? '' : '<i class="' + c + '" style="left:' + Math.min(P(0), P(v)).toFixed(1) + '%;width:0" data-w="' + Math.abs(P(v) - P(0)).toFixed(1) + '"></i>';
    const sg = v => { if (v == null) return '–'; const q = Math.round(v * 10) / 10; return (q > 0 ? '+' : q < 0 ? '−' : '') + num(Math.abs(q), 1); };
    h += '<div class="legend"><span><i class="me"></i>Sen</span><span><i class="lit"></i>Araştırmalar</span></div>' + rows.map(r => '<div class="cmp' + (r.now ? ' now' : '') + '"><div class="cl"><b>' + r.lab + '</b><span>' + (r.now ? 'şu an' : r.n + ' koşu') + '</span></div><div class="cb"><em style="left:' + z0 + '%"></em>' + hb(r.me, 'me') + hb(r.lit, 'lit') + '</div><div class="cv"><b>' + sg(r.me) + '</b><span>' + sg(r.lit) + '</span></div></div>').join('');
    const g14 = Math.max(14, D.gMed + 7), p14 = D.pers(g14), l14 = D.lit(g14), ratio = l14 > 0 ? p14 / l14 : null;
    const NA = (k, d) => esc(COACH.N(A, 'yuk', 'ara.etki.' + k, d));
    h += '<p class="verdict">' + (S.ekip ? (!D.sig ? NA('yok') + (me != null && Math.abs(me) >= 0.5 ? ' Şu an ' + num(Math.abs(me), 1) + ' atım.' : '') : ratio != null && ratio < 0.6 ? NA('az', {o: ratio < 0.4 ? 'üçte biri' : 'yarısı'}) : NA(ratio != null && ratio > 1.4 ? 'cok' : 'ayni')) : !D.sig ? 'Ara vermek senin nabzını henüz belirgin biçimde değiştirmiyor. Bu yüzden koşu raporundaki beklenen nabza araştırmalardaki kadar değil, yalnız senin verinin gösterdiği kadar ekleme yapılıyor' + (me == null || Math.abs(me) < 0.5 ? '; bu şu an neredeyse sıfır.' : ': şu an ' + (me > 0 ? '+' : '−') + num(Math.abs(me), 1) + ' atım.') : (ratio != null && ratio < 0.6 ? 'Ara seni, araştırmalardaki koşuculardan daha az etkiliyor (' + (ratio < 0.4 ? 'üçte biri kadar' : 'yarısı kadar') + ').' : ratio != null && ratio > 1.4 ? 'Ara seni, araştırmalardaki koşuculardan daha çok etkiliyor; kısa da olsa sık koşmak sana iyi gelir.' : 'Ara seni, araştırmalardaki koşucular kadar etkiliyor.') + ' Koşu raporundaki beklenen nabız bunu hesaba katıyor.') + '</p>' +
      more('Nasıl hesaplandı?', '<p>' + D.pts.length + ' koşunun nabzı, aynı hız' + (D.fitT ? ' ve sıcaklıkta' : 'ta') + ' beklenen nabızla ve aradan önceki son koşularınla karşılaştırıldı. Ara iki katına çıkınca nabzın <b>' + sg(D.perDbl) + ' atım</b> değişiyor (belirsizlik ' + num(D.se * Math.LN2, 1) + ' atım). ' + g14 + ' günlük bir arada senin verin ' + sg(p14) + ' atım, araştırmalar ' + sg(l14) + ' atım öngörüyor. Sonuç ne kadar belirsizse beklenen nabza o kadar az eklenir; şu an etkinin %' + Math.round(G.k * 100) + ' kadarı kullanılıyor.</p><p class="mute">Az koşanlarda kan plazması hem az artar hem az düşer; araştırmalardaki sayılar bu yüzden sana büyük gelebilir. Bugüne kadarki en uzun aran ' + D.maxGap + ' gün; daha uzunu için sayılar tahmindir.</p>');
  }
  const kiyas = more('Ara senin nabzını ne kadar değiştiriyor?', h); h = h0;
  // antrenör notu: kısa hâli görünür, ayrıntısı açılır bölümde
  h += (S.ekip ? '' : '<div class="cn">' + cn(g >= 10 ? g + ' gündür ara veriyorsun; koşmadığın her gün etki büyür. İlk koşuyu kolay tut, tempoya değil nabza göre koş.' : 'Bu kadar arada kayıp önemsiz; plandaki günde koşman yeterli.') + '</div>') +
    kiyas + more('Ara uzayınca vücutta ne olur?', '<p class="bp"><b>İlk 2 gün</b> Sert bir koşuda kan plazması önce azalır, bir saat kadar sonra eski düzeyine döner. Araştırmalarda 24 saat sonra %4 ile %10, 48 saat sonra %7 kadar fazla ölçüldü (Gillen 1991, Nelson 2023, Gorini Pereira 2024). Aynı iş kolay tempoda yapılınca belirgin bir değişiklik çıkmadı. Ölçümler sağlıklı ama az antrenmanlı gençlerden; bu yüzden sana yüzde söylemiyoruz.</p><p class="bp"><b>İlk hafta</b> Koşudan gelen artış söner. Tam hangi gün söndüğü ölçülmemiş. Altı günlük bir antrenmanın kazandırdığı plazma, altı gün koşmayınca geri gitti (Mujika ve Padilla 2001). Her gün koşanlarda kan hacmi daha ilk iki günde azalmaya başlayabilir.</p><p class="bp"><b>2. hafta</b> Koşucularda plazma 10 ile 14 günde yaklaşık %5 azaldı (Thompson 1984, Houmard 1992), aynı tempoda nabız 11 atım yükseldi, VO2max %5 kadar düştü (Houmard 1992).</p><p class="bp"><b>2–4 hafta</b> Plazma da kalbin bir atışta pompaladığı kan da yaklaşık %12 azalır (Coyle 1986).</p><p class="bp"><b>8 hafta</b> VO2max yaklaşık %16, kaslardaki aerobik enzimler %40 kadar azalır (Coyle 1984).</p><p class="bp"><b>İyi haber</b> Koşmaya dönünce önce plazma yerine gelir (Convertino 1991). Daha seyrek koşsan bile sert koşuları bırakmazsan VO2max haftalarca korunur (Hickson 1981, 1985). Yoğun bir haftada 20–30 dakikalık tek bir kolay koşu bile arayı böler.</p>');
  // antrenörün kullandığı kuralla aynı (COACH.limits)
  const R = [[9, 'Plana kaldığın yerden devam et.'], [14, 'İlk koşuyu kolay koş, sonra plana dön.'], [28, 'İlk 3 koşuyu kolay koş; uzun ve sert koşuları sonraya bırak.'], [1e9, 'İlk 5 koşuyu kolay koş. Önce koşu sayısını, sonra mesafeyi, en son hızı artır.']];
  h += more('Dönüş rehberi', '<table class="lt3"><tr><th>Ara</th><th>Ne yapmalı?</th></tr>' + R.map(([m, t], i) => '<tr' + (g <= m && (i === 0 || g > R[i - 1][0]) ? ' class="hl"' : '') + '><td style="white-space:nowrap">' + (i === 0 ? '9 güne kadar' : i === 3 ? '4 haftadan uzun' : (R[i - 1][0] + 1) + '–' + m + ' gün') + '</td><td>' + t + '</td></tr>').join('') + '</table><p class="mute">' + (S.ekip ? 'Kheiron' : 'Antrenör') + ' dönüşte bu tabloyu uygular. Genel bir antrenörlük kuralıdır; kontrollü bir deneyden gelmez.</p>');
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
  const olc = (v, mx, lab, sub) => '<div><div class="n">' + lab + '</div><span>' + sub + '</span><div class="zb izb" style="--c:' + (v >= mx ? 'var(--good)' : 'var(--data)') + '"><i style="width:' + (mx ? Math.min(100, v / mx * 100) : 0).toFixed(1) + '%"></i></div></div>'; // arada hedef sıfırdır
  // gün şeridi: koşulan gün karşı kıyıda yanan ışık (koşuya gider), takvimin koyduğu gün boş halka
  const V = COACH.planView(P, COACH.coach(A)), CAL = COACH.calendar(A, P), d0L = COACH.lday(ws + 12 * 36e5), today = COACH.lday(Date.now());
  const gun = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((n, i) => {
    const d = d0L + i, rs = wr.filter(r => COACH.lday(r.t) === d), m = rs.length ? rs.reduce((a, r) => r.time > a.time ? r : a) : null, k = m && COACH.classify(m, A), c = m ? null : CAL.days.find(x => x.d === d && x.si != null && (!CAL.serbest || d === today)), s = c && V[c.si];
    const v = m ? rs.reduce((t, r) => t + r.dist, 0) / 1000 : s ? s.km : null, kd = m ? k.k : s && s.k, nm = m ? k.name : s && s.name, tx = v == null ? '–' : num(v, v < 10 ? 1 : 0);
    return {n, d, m, s, v, tx, nm, c: KCOL[kd] || 'var(--ink-2)'}; }), mx = Math.max(12, ...gun.map(g => g.v || 0));
  const isik = (g, i) => { const X = 23, Y = 18, b = (g.v || 0) / mx * 96, y = k => f1(Y + b * k); // yansıma aşağı indikçe genişleyip söner
    const yol = (w, k) => 'M' + (X - 1) + ' ' + Y + 'C' + (X - w * .5) + ' ' + y(k * .35) + ' ' + (X - w) + ' ' + y(k * .7) + ' ' + (X - w) + ' ' + y(k) + 'H' + (X + w) + 'C' + (X + w) + ' ' + y(k * .7) + ' ' + (X + w * .5) + ' ' + y(k * .35) + ' ' + (X + 1) + ' ' + Y + 'Z';
    if (g.v == null) return '<circle cx="23" cy="18.5" r="' + (g.d === today ? 3 : 1.8) + '" fill="var(--' + (g.d === today ? 'ink' : 'ink-2') + ')"/>';
    if (!g.m) return '<path d="M23 25V' + y(1) + '" stroke="' + g.c + '" stroke-width="1.6" stroke-linecap="round" stroke-dasharray=".1 5" opacity=".7"/><circle cx="23" cy="18.5" r="4.5" fill="var(--zem)" stroke="' + g.c + '" stroke-width="1.6"/>';
    return '<defs><linearGradient id="yk' + i + '" x1="0" x2="0" y1="0" y2="1"><stop stop-color="' + g.c + '" stop-opacity=".95"/><stop offset=".5" stop-color="' + g.c + '" stop-opacity=".42"/><stop offset="1" stop-color="' + g.c + '" stop-opacity="0"/></linearGradient></defs><path d="' + yol(13, 1.05) + '" fill="url(#yk' + i + ')" filter="url(#kpus)" opacity=".75"/><path d="' + yol(6.5, 1) + '" fill="url(#yk' + i + ')" filter="url(#kpus2)"/><path d="' + yol(1.6, .62) + '" fill="url(#yk' + i + ')"/><circle cx="23" cy="18.5" r="7" fill="' + g.c + '" filter="url(#kpus2)"/><circle cx="23" cy="18.5" r="2.7" fill="var(--cek)"/>'; };
  const strip = '<div class="wk">' + gun.map((g, i) => '<' + (g.m ? 'a href="#kosu/' + esc(g.m.id) + '"' : 'div') + ' class="' + (g.m ? 'did' : g.s ? 'pl' : '') + (g.d === today ? ' now' : '') + '" aria-label="' + esc(g.n + (g.v == null ? ': koşu yok' : ': ' + g.tx + ' km ' + g.nm + (g.m ? ', koşuldu' : ', planlanan'))) + '"><b>' + g.tx + '</b><svg viewBox="0 0 46 122" aria-hidden="true">' + isik(g, i) + '</svg><span>' + (g.d === today ? 'Bugün' : g.n) + '</span></' + (g.m ? 'a' : 'div') + '>').join('') + '</div><p class="sub">Yanan ışıklar koştuğun günler, halkalar planlanan koşular; üstlerindeki sayı kilometre. Işık ne kadar uzunsa koşu o kadar uzun, rengi ne kadar sıcaksa o kadar sert.</p>';
  box.innerHTML = '<div class="olc">' + olc(nS, tN, nS + '<small> / ' + tN + '</small>', 'koşu') + olc(km, tKm, num(km, km ? 1 : 0) + '<small> / ' + num(tKm, tKm % 1 ? 1 : 0) + '</small>', 'km') + '</div>' + strip + '<p class="sub">' + (geceYarisi(Date.now()) ? 'Pazara kadar ' + left + ' gün var, bu gece dahil: uyumadan koşarsan önceki güne sayılır.' : left === 1 ? 'Bugün haftanın son günü.' : 'Pazara kadar ' + left + ' gün var, bugün dahil.') + (nS >= tN ? ' Koşu hedefi tamam!' : '') + '</p>';
}
// Monotonluk (Foster 1998): haftalık zorlanma çubukları + bu haftanın monotonluğu
function renderMono() {
  const M = COACH.monotony(A), w = M[M.length - 1], valid = M.slice(0,-1).filter(x=>x.strain!=null), avg = valid.length ? valid.reduce((s,x)=>s+x.strain,0)/valid.length : null;
  chart('chMono', M.filter(x=>x.strain!=null).map(x => ({x: x.t, y: Math.round(x.strain)})), {type: 'bar', cop: true, barCol: p => p.x === w.t ? 'var(--brand)' : 'var(--data)', y0: 0, yf: v => num(v), xf: t => dshort(t - 6 * DAY) + '–' + dshort(t), unit: 'zorlanma'});
  const hi = w.mono != null && w.mono > 2, sp = avg > 0 && w.strain > 1.5 * avg;
  $('monoTxt').innerHTML = oz(w.strain == null ? '–' : Math.round(w.strain), '', '<b>bu haftanın zorlanması</b><br>' + (avg == null ? '' : 'Önceki 7 haftanın ortalaması ' + Math.round(avg) + '. ') + (w.mono != null ? 'Günlerin birbirine benzerliği (tekdüzelik) ' + num(w.mono, 1) + '; 2\'nin altı iyi.' : '')) + (t => t && '<p class="verdict">' + t + '</p>')(
    w.strain == null ? 'Günlerin yükü eşit olduğu için tekdüzelik ve zorlanma hesaplanamıyor.' : !w.days ? 'Bu hafta henüz koşu yok.' : hi ? '' : sp ? 'Bu haftanın zorlanması önceki 7 haftanın ortalamasının ' + num(w.strain / avg, 1) + ' katı; önümüzdeki günleri hafif tut.' : '');
}
function renderReady() {
  const R = COACH.readiness(A), g = +S.goalD;
  // dört halka: her mesafe için hazırlığın ne kadarı tamam
  $('ready').innerHTML = '<div class="hlk">' + R.rows.map(x => { const p = Math.round(x.p * 100), c = 'var(--' + (x.p >= 0.9 ? 'good' : x.p >= 0.6 ? 'caution' : 'bad') + ')'; return '<div' + (x.d === g ? ' class="goal"' : '') + '><svg viewBox="0 0 72 72" role="img" aria-label="' + esc(x.n) + ' hazırlığı %' + p + '"><circle cx="36" cy="36" r="31" stroke="var(--line)"/>' + (p ? '<circle cx="36" cy="36" r="31" stroke="' + c + '" pathLength="100" stroke-dasharray="' + Math.min(100, p) + ' 200" transform="rotate(-90 36 36)"/>' : '') + '<text x="36" y="42" text-anchor="middle">%' + p + '</text></svg><span>' + esc(x.n) + '</span>' + (x.d === g ? '<small>hedefin</small>' : '') + '</div>'; }).join('') + '</div>' +
    '<p class="sub">Son ' + COACH.WIN.readyWk / 7 + ' haftada haftalık ortalaman ' + num(R.wk, 1) + ' km, en uzun üç koşunun ortalaması ' + num(R.lg, 1) + ' km.</p>';
}
// Ayakkabılar: 600 km'de uyarı, 800 km'de değiştir (yaygın öneri, kesin bir bilimsel sınır yok). Ayakkabı yoksa kart hiç görünmez, ekleme yeri Ayarlar'dadır
function renderShoes() {
  const sh = A.ayak.filter(x => !x.retired).sort((a, b) => b.primary - a.primary || b.km - a.km);
  const warnAt=+S.shoeReminder||600;
  $('shoes').closest('.card').hidden = !sh.length;
  $('shoes').innerHTML = sh.map(x => { const n = A.runs.filter(r => r.gear === x.id), last = n.length ? n[n.length - 1].t : null; return '<div class="dbar"><span>' + esc(x.name) + (x.primary && sh.length > 1 ? ' (şimdi giydiğin)' : '') + '</span><b>' + num(x.km) + ' km</b><div class="zb"><i style="left:0;width:0;background:' + (x.km>=warnAt+200 ? 'var(--bad)' : x.km>=warnAt ? 'var(--caution)' : 'var(--good)') + '" data-w="' + Math.min(100, x.km * 100 / (warnAt+200)).toFixed(1) + '"></i></div>' + (x.km>=warnAt || last ? '<p class="sub" style="grid-column:1/-1">' + (x.km>=warnAt+200 ? 'Değiştirme zamanı gelmiş olabilir. ' : x.km>=warnAt ? 'Tabanının aşınmasını kontrol et. ' : '') + (last ? 'Son koşu: ' + new Date(last).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'}) : '') + '</p>' : '') + '</div>'; }).join('');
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
  svg._ch = {X, Y, series, o, W}; ciz(svg, JSON.stringify(data));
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
  const son = H.rows[H.rows.length - 1].hr[k]; $('hrNow').innerHTML = son == null ? '' : oz(Math.round(son), 'nabız', '<b>' + F(1000 / z.v) + '/km koşarken</b><br>Bugünkü formunla nabzın ortalama bu kadar olur.');
  putCn('hrTr', S && S.text.join(' '), 'Bu kart planını değiştirmez; gelişimini anlatırken buradaki aylara bakarım.');
  box.innerHTML = more('Ay ay beklenen nabız', '<div class="mgrid" role="table" aria-label="Ay ay beklenen nabız">' + H.rows.map(cell).join('') + '</div>') +
    more('Nasıl okunur?', '<p>Her sayı, o ayki formunla ' + F(1000 / z.v) + '/km koşsaydın nabzının kaç olacağını gösterir. Altındaki küçük sayı bir önceki aya göre farktır: yeşilse nabzın düşmüş, yani dayanıklılığın artmış; kırmızıysa yükselmiş.' + (hasGap ? ' Boş aylarda o tarihe kadar yeterli koşu yok.' : '') + '</p>' + (S && S.why ? '<p>' + esc(S.why) + '</p>' : '') + '<p class="mute">Bu tempo, bugün nabzını ' + z.name + ' bölgesinin ortasında (' + Math.round(z.mid) + ') tutan tempodur.' + (H.Tref != null ? ' Mevsim etkisi karışmasın diye sıcaklık bütün aylarda ' + H.Tref + ' °C kabul edildi.' : '') + '</p>');
}
/* ---------- ANALİZ ---------- */
// Analiz > Bölgelere göre gücün: yandaki kartın ikizi, ama soru tersinden: aynı nabızda kaç watt?
let gucZ = null;
function renderGuc() {
  const G = COACH.gucTrend(A, kgOf()), box = $('gucTr'), seg = $('gucZ'); if (!box) return;
  if (!G) { seg.innerHTML = $('gucNow').innerHTML = ''; putCn('gucTr'); chart('chGuc', []); box.innerHTML = empty('Veri birikiyor: nabız–hız modeli için en az 6 nabızlı koşu gerekiyor.', nHr(), 6); return; }
  const k = gucZ != null ? gucZ : G.main, z = G.zones[k], last = G.rows.at(-1).t, c = ZCOL[k + 1], ay = (t, o) => t === last ? 'Bugün' : new Date(t).toLocaleDateString('tr-TR', o || {month: 'short'}), ok = G.rows.filter(r => r.w[k] != null);
  seg.innerHTML = G.zones.map((x, i) => '<button type="button" data-i="' + i + '" aria-pressed="' + (i === k) + '">' + x.name + '<small>' + Math.round(x.w) + ' W</small></button>').join('');
  seg.onclick = e => { const b = e.target.closest('button'); if (b) { gucZ = +b.dataset.i; renderGuc(); putCn('gucTr', ...((S.ekip ? EKN : CN).gucTr() || [])); } };
  $('gucNow').innerHTML = oz(Math.round(z.w), 'W', '<b>nabzın ' + z.lo + '–' + z.hi + ' iken</b><br>' + ['Kolay koşuda', 'Tempo koşusunda', 'Eşiğinin hemen altında', 'Eşiğinin hemen üstünde'][k] + ' ürettiğin güç. Kilogram başına ' + num(z.w / G.kg, 1) + ' watt.');
  chart('chGuc', ok.map(r => ({x: r.t, y: r.w[k]})), {alan: true, basamak: true, span: 16, cols: [c], xa: t => ay(t), xf: t => ay(t, {month: 'long', year: 'numeric'}), yf: v => num(v), vf: v => num(v) + ' W'});
  box.innerHTML = more('Ay ay güç', '<div class="mgrid" role="table" aria-label="Ay ay güç">' + G.rows.map((r, i) => { const v = r.w[k], p = G.rows[i - 1] && G.rows[i - 1].w[k], d = v != null && p != null ? Math.round(v) - Math.round(p) : 0; return '<div' + (r.t === last ? ' class="now"' : '') + '><span>' + ay(r.t) + '</span><b class="n">' + (v == null ? '–' : Math.round(v)) + '</b><i' + (d ? ' class="' + (d > 0 ? 'dn' : 'up') + '"' : '') + '>' + (d ? (d > 0 ? '+' : '−') + Math.abs(d) : '') + '</i></div>'; }).join('') + '</div>') +
    more('Nasıl okunur?', '<p>Aynı nabızda daha çok watt üretmek, kalbin aynı çalışırken daha hızlı koşmak demektir. Çizginin yükselmesi gelişmedir.</p><p class="mute">Güç düz yol için, bugünkü kilonla (' + num(G.kg, G.kg % 1 ? 1 : 0) + ' kg) tahmin edildi. Kilo bütün aylarda aynı tutulur; değişen yalnız formundur.' + (k === 3 ? ' Z5 için eşiğin hemen üstü alındı, çünkü daha yüksek nabızlarda koşuların azdır.' : '') + '</p>');
}
// Bölge satırı: ad + değer tek satırda (kırılmaz), altında ortak eksende bölgenin kapladığı aralık (a–b, 0–100)
function zoneRows(rows) {
  return rows.map((z, i) => '<div class="zone kal"><span>' + esc(z.name) + '</span><b>' + esc(z.t) + '</b><div class="zb"><i style="left:' + z.a.toFixed(1) + '%;width:0;background:' + ZCOL[Math.min(i, 6)] + '" data-w="' + Math.max(2, z.b - z.a).toFixed(1) + '"></i></div></div>').join('');
}
// 5.1 Analiz › Gelişim ve yük: form, yük çeşitliliği, yoğunluk dağılımı, yarış hazırlığı, ayakkabılar (Antrenör'den taşındı)
function renderForm() {
  const an = simdiForm(); gauge(an.form);
  // Haftada 1–2 koşuda günlük ATL testere dişi çizer; grafik haftalık ortalamaları gösterir (en sağdaki nokta ve gösterge şu an)
  const wk = []; const ld = A.load.slice(-126); for (let i = ld.length % 7; i + 7 <= ld.length; i += 7) { const w = ld.slice(i, i + 7), m = k => w.reduce((s, d) => s + d[k], 0) / 7; wk.push({t: w[6].t, ctl: m('ctl'), tsb: m('tsb')}); }
  if (wk.length) Object.assign(wk.at(-1), {ctl: an.ctl, tsb: an.form}); // sürmekte olan hafta: göstergedeki sayıyla aynı
  chart('chLoad', [wk.map(d => ({x: d.t, y: d.ctl})), wk.map(d => ({x: d.t, y: d.tsb}))], {multi: true, names: ['Kondisyon', 'Form'], alan: true});
}
function renderLoad() {
  renderForm(); safe(renderPir, renderMono, renderReady, renderShoes);
}
/* ---------- Antrenman piramidi: tebeşir üçgen ---------- */
// Tuval yalnız ekrana girince çizilir; aynı şekil, ölçü ve tema bir kez hesaplanır (telefonda bir çizim yarım saniyeyi bulabilir)
const TEB = new Map(), tebCiz = c => { const [w, h, yap] = c._teb, r = isDark() ? TEBESIR.GECE : TEBESIR.GUNDUZ, dpr = Math.min(2, devicePixelRatio || 1), L = yap(r), k = JSON.stringify([w, h, dpr, L]); if (c._k === k) return; c._k = k; let t = TEB.get(k);
  if (!t) { t = document.createElement('canvas'); TEBESIR.ciz(t, w, h, L, dpr); TEB.set(k, t); if (TEB.size > 8) TEB.delete(TEB.keys().next().value); } c.width = t.width; c.height = t.height; c.getContext('2d').drawImage(t, 0, 0); };
const tebGoz = new IntersectionObserver(L => { for (const e of L) if (e.isIntersecting) { tebGoz.unobserve(e.target); setTimeout(tebCiz, 0, e.target); } }, {rootMargin: '200px'});
function tebesir(c, w, h, yap) { c.style.width = w + 'px'; c.style.height = h + 'px'; c._teb = [w, h, yap]; tebGoz.unobserve(c); tebGoz.observe(c); }
const tebTema = () => { for (const c of document.querySelectorAll('canvas.teb')) if (c._teb) { tebGoz.unobserve(c); tebGoz.observe(c); } };
const KATD = {'-1': ['küçük kaldı', '--ink-2'], 0: ['iyi gidiyor', '--good'], 1: ['fazla büyüdü', '--brand']};
const pirGoz = new ResizeObserver(() => { if (A && A.runs.length) renderPir(); }); pirGoz.observe($('pir'));
let PIRA = {}; const pira = () => PIRA.a === A ? PIRA.g : (PIRA = {a: A, g: COACH.piramit(A)}).g;
function pirSay() { if (!A || !A.runs.length) return null; const G = pira(); return COACH.piramitSay(A, G); }
function renderPir() {
  const el = $('pir'), G = pira(); if (!el) return;
  if (!G.hazir || !G.tamam) { el._k = ''; el.innerHTML = empty(G.okunuyor ? 'Koşuların yeniden okunuyor. Çoğu bitince piramit burada görünür.' : G.hazir ? 'Son koşularının çoğunda saniye saniye kayıt yok, piramit bu yüzden çizilemiyor.' : 'Piramit, saniye saniye kaydı olan en az 8 koşu ve 4 haftalık geçmiş birikince çizilir.', G.n, !G.okunuyor && !G.hazir && G.n < PIRAMIT.KOSU ? PIRAMIT.KOSU : 0); return; }
  const ic = el.clientWidth; if (!ic) return; // kapalı sekmede eni ölçülemez; açılınca pirGoz yeniden çağırır
  const k = JSON.stringify([ic, G.en.map(x => x.toFixed(2)), G.boy.toFixed(2), G.et, G.kaba > 0.2]); if (el._k === k) return; el._k = k;
  el.innerHTML = '<div class="pirk"><canvas class="teb" role="img"></canvas><div class="pirl">' + PIRAMIT.KAT.map((n, i) => '<div><b>' + n + '</b><span style="color:var(' + KATD[G.et[i]][1] + ')">' + KATD[G.et[i]][0] + '</span></div>').reverse().join('') + '</div></div><p class="sub pirn"><span class="gcz">Beyaz</span><span class="gdz">Koyu</span> çizgi dengeli üçgenin. Dışına taşan kat fazla, içinde kalan az çalışmış.' + (G.kaba > 0.2 ? ' Eski koşularının bir kısmı henüz yeniden okunmadı, şekil biraz değişebilir.' : '') + '</p>' + more('Her kat ne işe yarar?', '<dl class="ynt">' + PIRAMIT.KAT.map((n, i) => '<dt>' + n + '</dt><dd><b>Büyürse:</b> ' + esc(PIRAMIT.ETKI[i][0]) + '<br><b>Küçük kalırsa:</b> ' + esc(PIRAMIT.ETKI[i][1]) + '</dd>').reverse().join('') + '</dl>');
  // yer önce yazılarındır (telefonun yazı boyutu büyük olabilir), üçgen kalana sığar; katların aralığı yazının boyundan küçülmez
  const Y = el.querySelector('.pirl'), yb = Math.max(...[...Y.children].map(d => d.offsetHeight)) + 8, w = Math.min(238, ic - Y.offsetWidth - 12), O = TEBESIR.yerles(G, w, yb);
  Y.style.marginTop = O.y0 - O.H - O.ara / 2 + 'px'; Y.style.height = O.H + O.ara + 'px';
  const c = el.querySelector('canvas'); c.setAttribute('aria-label', 'Antrenman piramidi. ' + PIRAMIT.KAT.map((n, i) => n + ' ' + KATD[G.et[i]][0]).join(', ') + '.');
  tebesir(c, w, O.h, r => TEBESIR.ucgen({...O, renk: r}).liste);
}
/* ---------- Yöntemler ve kaynaklar: her yöntem kendi satırında. Kapalıyken tek cümle; açılınca kısa cümleler, adlı satırlar, formül ve kaynak ---------- */
// bölüm: [ad, içerik] satırları alt alta; adı üstte, açıklaması altında
const ynt = rows => '<dl class="ynt">' + rows.map(([k, t]) => '<dt>' + LAT(esc(k)) + '</dt><dd>' + esc(t) + '</dd>').join('') + '</dl>';
function yontemler() {
  const p = t => '<p>' + esc(t) + '</p>', f = t => '<p class="frm">' + esc(t) + '</p>', ara = t => '<h5>' + esc(t) + '</h5>',
    liste = a => '<ul>' + a.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>';
  const B = [
    ['Formun', [
      ['VDOT', 'En iyi eforundan bulunan koşu düzeyin', p('1 milden uzun en iyi eforlarının en yükseği alınır. Eskidikçe payı azalır; böylece formun düşmeden puanın birden düşmez.') +
        ynt([['İlk dört ay', 'Efor tam sayılır.'], ['Dört aydan sonra', 'Payı haftada 0,15 VDOT azalır.'], ['Bir yıldan sonra', 'Efor artık sayılmaz.']]) +
        p('Hesapta iki formül var. Biri bir hızın kaç oksijen istediğini, öteki o oksijen düzeyinin ne kadar süre taşınabildiğini verir.'), 'Daniels ve Gilbert 1979'],
      ['Eşik temposu', 'Yaklaşık bir saat sürdürülebilen tempo', p('En iyi eforundan bulunan VDOT\'un %88\'ine denk gelen hızdır.'), 'Daniels'],
      ['Eşik nabzı (LTHR)', 'En çok iki yöntemin ortalaması', ynt([['Nabız modeli', 'Kişisel modelinin eşik temposu için verdiği nabız.'], ['Sert koşu', 'En az 30 dakikalık sert bir koşunun 10. ile 30. dakikası arasındaki ortalama nabız.'], ['Sert koşu yoksa', 'Yerine en sert 25–70 dakikalık koşunun ortalama nabzı geçer.'], ['Hiç tam güç koşun yoksa', 'Yaşına göre beklenen maksimum nabzın %90\'ı alınır.']]) +
        p('Koşudan gelen nabız modelin verdiğinden düşükse sayılmaz, çünkü o koşu yeterince sert olmamıştır.'), 'Friel'],
      ['Bölgeler', 'Yedi nabız bölgesi, beş antrenman temposu', ynt([['Nabız', 'Bölgeler eşik nabzının yüzdeleridir (Friel).'], ['Tempo', 'Kolay, maraton, eşik, interval ve tekrar tempoları Daniels\'ın tablosundan gelir.']]), 'Friel · Daniels'],
      ['Yarış tahmini', 'Daniels tablosu, senin yavaşlamana göre düzeltilmiş', p('Tablodaki süre, uzun mesafede ne kadar yavaşladığına göre düzeltilir. Bu yavaşlama yarış hızındaki eforlarından bulunur.') +
        ara('Hangi eforlar sayılır?') + liste(['En az 3 km', 'Koşunun en az dörtte üçü', 'Eşik nabzının en az %93\'ü', 'Son bir yıldan; en yeni eforundan ne kadar eskiyse payı o kadar az']) +
        ara('Eforun azsa') + p('Birkaç efor bu sayıyı çok oynatır. Bu yüzden sonuç, çoğu koşucuda beklenen yavaşlamayla birleştirilir; eforların çoğaldıkça kendi değerin ağır basar. Farklı mesafede eforun yoksa yalnız beklenen yavaşlama kullanılır: ln(mesafe) başına 1 VDOT.'), 'Daniels'],
      ['Koşu başına performans', 'Her koşunun kaç VO2max\'a denk geldiği', p('Koşunun hızı, kişisel nabız modelinle eşik nabzındaki hıza çevrilir. Daniels\'a göre bu hız VO2max\'ın %88\'idir. Sonuç, yarış hızındaki eforlarının VDOT\'una göre ayarlanır.') +
        p('Herkes için aynı olan nabız ve VO2max formülü (Swain 1994) denemelerde 3–5 puan şaştığı için kullanılmaz.'), 'Daniels · fikir Runalyze\'dan']]],
    ['Koşuların ve yükün', [
      ['Koşu türü', 'Her koşunun adı nabız ve tempo kaydından', p('Koşunun 30 saniyelik nabız parçalarına bakılır. İlk 10 ve son 5 dakika ısınma ve soğuma sayılıp çıkarılır. Parça kaydı yoksa ortalama nabız kullanılır. Yüzdeler eşik nabzına göredir.') +
        ynt([['Toparlanma', 'Sürenin en az %80\'i kolay aralığın altında geçmiştir.'], ['Kolay', 'Kolay aralığın üst sınırı aşılmamıştır.'], ['Tempo', 'Nabız toplam 15 dakika %90\'ın üstündedir.'], ['Eşik', 'Nabız toplam 12 dakika %94\'ün üstündedir.'], ['Yarış eforu', 'Nabız kesintisiz en az 15 dakika %97\'nin üstündedir.'],
          ['Uzun', 'En az 60 dakika sürer ya da son 30 günün en uzun koşusunun %80\'ini bulur.'], ['Uzun tempo', 'Uzun koşunun dörtte üçü %90\'ın üstünde geçer. Sınır yüksektir, çünkü uzun koşuda nabız kendiliğinden yükselir.'],
          ['İnterval', 'Hızlı bölümler yavaşlardan en az %15 hızlıdır, en az üç kez tekrarlanır ve her tekrar nabzı kolay sınırın üstüne çıkarır. Uzun ve eşit iki tekrar da yeter. Aralarda dakikada 140 adımın altı yürüyüş sayılır (Chase 2023).'],
          ['Yarım kalan tempo', 'Nabzın eşiğe yakınken yürümek zorunda kalıp sonra aynı tempoya dönmüşsündür ve bölümlerin uzunlukları birbirinden çok farklıdır.'], ['Progresif', 'Giderek hızlanan koşu: son kilometreler ilk kilometrelerden en az %7 hızlıdır.']]), 'Chase 2023'],
      ['Koşunun mesafesi', 'Aynı yoldan geçen koşularınla düzeltilir', p('GPS aynı yolu her koşuda birkaç metre farklı ölçer. Bir bölümden en az üç başka koşunda aynı yönde geçtiysen, hepsinin ölçtüğü uzunlukların ortancası alınır.') +
        p('Tempo ve 3 km\'den uzun rekorlar düzeltilmiş mesafeden hesaplanır. Daha kısa rekorlarda bu fark GPS hatasından ayrılamadığı için saatin ölçtüğü kalır. Düzeltme, bütün koşuların izleri telefona inince uygulanır.')],
      ['Rekor sırası', 'Koşunun her mesafede kaçıncı en hızlın olduğu', p('Koşunun içindeki en hızlı 1K, 5K, 10K gibi bölümler, bütün koşularındaki aynı mesafeyle karşılaştırılır. Başlıkta 1 km ve daha uzun, en az beş koşunda bulunan mesafeler öne çıkar.')],
      ['Koşu gücü', 'Saat ölçmediyse hızdan, yokuştan ve kilondan tahmin', f('güç = kilo × hız × 0,25 × metre başına harcanan enerji') + p('Metre başına enerji düz yolun 3,8 joule\'üne hava direnci ve yokuşun farkı eklenerek bulunur. Yokuş, yükselti kaydının 100 metrelik bölümlerinden okunur. Saatin gücü kaydettiyse tahmin yerine o kayıt gösterilir.') +
        p('Tahmin rüzgârı hesaba katmaz. Güç ölçen saatler farklı yöntemler kullandığı için onların değeriyle bire bir tutmaz.'), 'Minetti 2002 · di Prampero'],
      ['Bölgelere göre güç', 'Aynı nabızda kaç watt ürettiğin', p('Kişisel nabız modelin her ayın sonunda, yalnız o güne kadarki koşularla yeniden kurulur. Modele bölgenin ortasındaki nabız sorulur, çıkan hız düz yoldaki güce çevrilir.') +
        p('Koşu sayfasındaki basamaklar da buradan gelir: bölge sınırlarındaki nabızların bugünkü güç karşılığı. Kilo bütün aylarda bugünkü değerinde tutulur. Gücü saatin ölçtüyse basamaklar gösterilmez, çünkü iki yöntemin sayıları birbirini tutmaz.')],
      ['Koşudan koşuya', 'Her koşu kendi türüyle karşılaştırılır', ynt([['Kolay', 'Toparlanma ve kolay koşular.'], ['Uzun', 'Uzun koşular ve uzun tempolar.'], ['Tempo', 'Tempo, eşik ve giderek hızlanan koşular.'], ['Yarış eforu', 'Yalnız yarış eforları.'], ['İnterval', 'Ortalama yerine tekrarlar karşılaştırılır: tempoları, tepe nabızları, aralardaki en düşük nabız ve bir dakikadaki iniş. En az iki benzeri varsa yalnız tekrar süresi yakın olanlar alınır.']])],
      ['Koşunun verimliliği', 'Aynı nabızda hangi hızda koştuğun', p('Koşunun hızı, kişisel nabız modelinle Verimlilik statının nabzına taşınır. Böylece kolay ve sert koşular aynı ölçüyle okunur ve son 90 günle karşılaştırılır.') +
        p('İnterval, 15 dakikadan kısa koşu ve o nabızdan 30 atımdan uzak koşu için hesaplanmaz.')],
      ['Antrenman yükü', 'Bir koşunun seni ne kadar yorduğu', f('yük = dakika × y × 0,64 × e^(1,92 × y)') + p('y, nabzının dinlenik nabzınla maksimum nabzın arasındaki yeridir (0 ile 1). Eşik nabzında 1 saat 100 sayılır; Intervals.icu ve TrainingPeaks de aynı ölçeği kullanır.') +
        p('Yük 30 saniyelik nabız parçalarından toplanır. Parça kaydı yoksa ortalama nabızdan, nabız hiç yoksa kişisel modelin tahmininden hesaplanır.') +
        ynt([['Kondisyon', 'Son 42 günün üstel ortalaması.'], ['Yorgunluk', 'Son 7 günün üstel ortalaması.'], ['Form', 'Kondisyondan yorgunluk çıkarılınca kalan.']]) + p('Koşunun yükü koşu bitince eklenir, sonra saat saat azalır. Plandaki dinlenme kararı için sabahki form kullanılır.'), 'Banister · Coggan'],
      ['Antrenman piramidi', 'Koşularının saniyeleri dört kata dağıtılır', ynt([['Aerobik taban', 'Nabız, eşik nabzının %90\'ının altında.'], ['Tempo ve eşik', 'Bunun üstü, eşik hızının %5 üstüne kadar.'], ['Aerobik tavan', 'Hız eşik hızının %5 üstünü ya da nabız eşik nabzının %2, maksimum nabzının %95 üstünü geçer.'], ['Anaerobik tavan', 'Hız, VO2max hızının %5 üstünü geçer.']]) +
        p('Eşiğin üstünde hıza, altında nabza bakılır, çünkü kısa hızlı bölümlerde nabız geriden gelir. Tekrardan sonraki 90 saniyede yüksek kalan nabız tempoya yazılmaz. Birkaç saniyelik GPS sıçramaları sayılmaz.') +
        ara('Zamanla nasıl küçülür?') + f('kalan pay = 0,7 × e^(−gün ÷ 57) + 0,3 × e^(−gün ÷ 365)') + p('Eğri, antrenmanı bırakan sporcularda ölçülen kayba göre kuruldu. Bir koşunun payı 30 günde yaklaşık %30, 60 günde %50 azalır. Ara verince üçgen küçülür ama şekli bozulmaz.') +
        ara('Dengeli şekil') + p('Taban %76, tempo ve eşik %15, aerobik tavan %7, anaerobik tavan %2. Oranlar dayanıklılık sporcularının dağılımlarından geliyor; son ikisinin kendi arasındaki bölüşümü ve katların "küçük" ya da "fazla" sayıldığı sınırlar bu uygulamanın seçimidir.'), 'Filipas 2022 · Haugen 2022 · Coyle 1984 · Jones 2019'],
      ['Yük çeşitliliği', 'Sert ve kolay günlerin ne kadar ayrıştığı', f('tekdüzelik = 7 günün ortalama yükü ÷ günlük yüklerin standart sapması') + f('zorlanma = haftalık yük × tekdüzelik'), 'Foster 1998'],
      ['Ara verme', 'Araştırmalar ve senin kendi araların', p('Genel eğriler araştırmalardan gelir:') +
        ynt([['14 gün', 'Kan plazması %5 azalır, nabız 11 atım artar (Houmard vd. 1992).'], ['2–4 hafta', 'Plazma yaklaşık %12 azalır, aynı tempoda nabız yaklaşık %11 artar (Coyle vd. 1986).'], ['VO2max', '12–21 günde yaklaşık %7, 56 günde %16 düşer (Coyle vd. 1984).']]) +
        ara('Senin değerin') + p('Kendi koşularından gelir: aradan sonraki koşunun nabzı beklenenden ne kadar yüksek ve bu fark ara uzadıkça nasıl değişiyor? Koşu raporundaki beklenen nabza bu etki eklenir.') +
        p('Verin azsa ya da dağınıksa etki sıfıra doğru küçültülür. Bugüne kadarki en uzun arandan daha uzun aralara uygulanmaz.'), 'Houmard vd. 1992 · Coyle vd. 1984, 1986'],
      ['Rüzgâr', 'Aynı güçle tutabileceğin hız', p('Hava tahmini rüzgârı yerden 10 metre yüksekte verir; hesap bunu koşucunun boyuna (2 metre) indirir.') + p('Koşmak, kilogram ve metre başına 3,8 joule harcatır. Buna rüzgâra karşı harcanan güç eklenir ve aynı toplam güçle tutabileceğin hız bulunur.'), 'di Prampero · Pugh 1971'],
      ['Nabız kayması', 'İkinci yarıda yükselen nabız sebeplerine ayrılır', p('İlk 10 dakika, duruşlar, yürüyüş, dik yokuşlar ve bunların ardından gelen 2 dakika çıkarılır. Kalan bölüm ikiye bölünür; iki yarının hızı %12\'den çok ayrılıyorsa kıyas yapılmaz.') + f('kalan = nabız artışı − tempo − yokuş − rüzgâr − sıcak') +
        ynt([['Tempo ve yokuş', 'Hız farkının nabız karşılığı kişisel nabız modelinden gelir. Nabız hızı yaklaşık bir dakika geriden izlediği için hız da öyle geciktirilir.'], ['Rüzgâr', 'Her yönde geçen süre için rüzgâra karşı harcanan güç, durgun havadaki hıza çevrilir. Etki araştırmadaki değerle başlar, koşuların biriktikçe senin yollarına göre değişir, ama dörtte birinin altına inmez.'], ['Sıcak', 'En az 20 koşunda, 12 derecelik bir aralıkta, nabzının havayla arttığı açıkça görülüyorsa 15 derecenin üstü ayrılır.'], ['Geri kalan', 'İlk yarının nabzına bölünür: %3\'ün altı rahat, %5 ve üstü zorlu sayılır. Bu sınırlar yaygın bir alışkanlıktan gelir, kesin değildir.']]), 'Hunt 2015 · Davies 1980 · da Silva 2022 · Wingo 2005'],
      ['Koşu içindeki olaylar', 'Nabız sıçraması, hızlanma, duruş ve bant kopması', ynt([['Nabız yükselmesi', 'Tempon sabitken nabzın en az 45 saniye beklenenden belirgin yüksek kalır ve kendiliğinden iner. Bu bölüm hesaplarda tempoya uygun nabızla değiştirilir, antrenman yükü ham nabızla hesaplanır.'],
          ['Hızlanma', 'Olağan hızından en az %15 hızlı ve 30 saniyeden uzun bölüm. Nabız modeline girmez.'], ['Duruş', 'Nabız modeline girmez.'],
          ['Bant teması', 'Göğüs bandı kuru tende teması kaybederse nabız dakikalarca düşük ya da donuk kalır, sonra saniyeler içinde 20 atımdan çok sıçrar. Tempo değişmediyse bu ölçüm hatası sayılır; bölüm tempoya uygun nabızla doldurulur ve yük de düzeltilmiş nabızla hesaplanır.']]) +
        p('Sebep tahmini o saatin yağışına ve sıcaklığına, nabzın ne kadar ani değiştiğine ve temponun düşüp düşmediğine dayanır.')]]],
    ['Puanların ve planın', [
      ['Statlar', 'Dünya düzeyine göre 0–99 puan', p('İlk dört stat, dünya düzeyinin yüzdesidir. Puanlar ve harfler herkes için aynıdır, yaşa ve cinsiyete göre değişmez. Harf doğrudan puandan gelir. Yaşına göre karşılaştırma, Gelişim bölümündeki ayrı karttadır.') +
        ynt([['Aerobik motor', 'VDOT\'un verdiği 10K süresi.'], ['Eşik', 'Bir saat taşıyabileceğin hız.'], ['Sürat', '5K süren. 3K eforunun Daniels karşılığı daha iyiyse o kullanılır.'], ['Verimlilik', 'Nabız aralığının dörtte üçündeki hızın.'], ['Dayanıklılık', 'En uzun koşunla maraton düzeyinin ortalaması. Uzun koşu için ölçüt 35 km\'dir.'], ['Kondisyon', 'Günlük ortalama yükün. Ölçüt 120\'dir.']]) +
        p('Uzun koşuda ve kondisyonda ölçüte oranın karekökü alınır: ilk kilometreler çok, sonrakiler az kazandırır. Bu bir oyun kuralıdır, ölçüm değildir.'), 'WMA yaş derecesi tabloları 2025'],
      [S.ekip ? 'Kheiron\'un planı' : 'Antrenörün planı', 'Haftanın hedefi, günleri ve sınırları', ara('Ne kadar?') +
        liste(['Haftanın hedefi, son dört haftanın ortancasını en fazla %20 ve 2,5 km aşar. Koşular çok kısalacaksa hedef bunun üstüne çıkar, yük sınırının altında kalır.', 'Haftanın toplamı 14 günlük yük sınırını aşmaz; sınır dolarsa uzun koşu en çok %10 kısalır.', 'Uzun koşu, son 30 günün en uzunu kadardır.', 'Hiçbir koşu son 30 günün en uzununu %10\'dan fazla geçmez (Frandsen ve ark. 2025).', 'Kalite antrenmanı ısınma, en az iki tekrar ve soğuma kadardır.', 'Kolay koşu, senin kısa koşularından kısa olmaz: son altı aydaki koşularının dörtte biri bu uzunluğun altındadır. Sekiz koşudan az kayıtta en az 3 km\'dir. Yük sınırı buna yetmiyorsa o koşu bu hafta yazılmaz.', 'Kolay koşuyu atlarsan sıradaki kolay koşu gün başına %10, en çok %20 uzar. Uzun koşunu ve yük sınırını geçmez; kaçan kilometre eklenmez.', 'Ertesi gün uzun ya da sert koşu varsa kolay koşu uzatılmaz.', 'Hastalıkta, ağrıda, 10 günü geçen aradan dönüşte, yarıştan önce ve hafif haftada koşular bilerek kısadır.']) +
        ara('Hangi gün?') + p('Günler alıştığın günlere göre seçilir ve Bugün kartı o takvimin bugünkü koşusunu söyler.') + liste(['İki sert seans arasında en az 72 saat vardır.', 'Haftada dört ve daha az koşuda sert ya da uzun koşunun ertesi dinlenmedir.', 'Mümkünse art arda iki koşu günü olmaz.']) +
        ara('Ne zaman kolaya çevrilir?') + p('Şunlardan biri varsa sert ve uzun koşunun yerine kolay koşu gelir:') + liste(['10 gün ya da daha uzun aradan dönüş', 'Son 14 günün kilometresi, ondan önceki altı haftanın en yüksek iki haftalık toplamını hem %30 hem 5 km aşıyor', 'İki zayıf toparlanma göstergesi', 'Haftalık HRV normal aralığın altında']) + p('Form −25\'in altındaysa o gün dinlenmedir.') +
        ara('Kalite antrenmanı') + p('En zayıf iki kalite statını haftalık dönüşümle, yarış yaklaşınca yarış temposunu hedefler.'), 'Frandsen ve ark. 2025'],
      ['Uyku', 'Borç, düzen ve koşuyla ilişkisi', ynt([['Uyku borcu', '8 saatten eksik uykunun birikimidir; eski gecelerin etkisi yedi günlük bir hızla söner (Rajdev 2013; Ramakrishnan 2016).'], ['Uyku düzeni', 'Son 60 gecenin standart sapmasıdır; sınırları 60, 90 ve 120 dakikadır (Huang 2020).'], ['Koşunun saati ve uykun', 'Koşunun yükü de hesaba katılır (Leota 2025).'], ['Uyku ve dinlenik nabız', 'Yalnız koşudan uzak günlere bakılır ve ardışık günlerin birbirine benzemesi düzeltilir.']]), 'Rajdev 2013 · Ramakrishnan 2016 · Huang 2020 · Leota 2025'],
      ['Gözlemler', 'En önemli dördü gösterilir', p('Her gözlem değişimin büyüklüğüne, riskine ve bir rekora yakınlığına göre puanlanır.')]]]];
  return '<p class="sub">Bir başlığa dokununca nasıl hesaplandığı ve kaynağı açılır.</p>' + B.map(([g, Y]) => '<h4 class="ytg">' + esc(g) + '</h4>' + Y.map(([ad, kisa, ic, kay]) =>
    '<details class="yt"><summary><span><b>' + esc(ad) + '</b><small>' + esc(kisa) + '</small></span></summary><div class="mc">' + ic + (kay ? '<p class="kyn"><b>Kaynak</b> ' + esc(kay) + '</p>' : '') + '</div></details>').join('')).join('') +
    '<p class="sub yts">En iyi eforların antrenman koşularından geliyor. Gerçek bir yarış ya da test koşusu bütün bu sayıları daha isabetli yapar.</p>';
}
function renderAnaliz() {
  if (!A) return;
  safe(renderCls);
  // 10 dk'dan kısa koşular nabız işlemine girmez; saat nabız kaydetmediyse koşu işlenmiş ama nabızsız sayılır
  const doneN = st.runs.length - (st.perfLeft || 0), hrN = st.runs.filter(r => st.perf[r.id] && st.perf[r.id].hr).length, y1 = st.runs.filter(r => r.t > Date.now() - 365 * DAY), full = doneN >= st.runs.length;
  // 5.2 üç yöntem tabloda; hesap en çok ikisinin ortalaması (model + Friel; Friel yoksa en sert koşu), metin bunu söylesin
  const LT3 = [['Kişisel model', 'eşik temponda modelin beklediği nabız', A.lA, A.lA != null], ['Friel testi', (A.frielConfirmed ? 'test olarak işaretlediğin koşunun' : 'en az 30 dakikalık sert bir koşunun') + ' 10. ile 30. dakikası arasındaki ortalama nabız', A.lB, A.lB != null && A.lBok], ['En sert koşu', '25–70 dakikalık koşularındaki en yüksek ortalama nabız', A.lC, A.lC != null && A.lB == null && A.lBok]];
  if (A.zorsuz && !A.frielConfirmed) { for (const r of LT3) r[3] = false; LT3.unshift(['Yaşına göre', 'henüz tam güç koşun yok; beklenen maksimum nabzının %90\'ı', A.lthrAuto, true]); }
  if (A.manual) {
    for (const r of LT3) r[3] = false;
    LT3.unshift(['Senin yazdığın', +S.lthr === A.lthr ? 'Ayarlar\'dan geliyor' : 'maksimum nabzına çok yakın olduğu için düşürüldü', A.lthr, true]);
  }
  const lt = LT3.filter(x => x[3]).map(x => [x[0], x[2]]);
  const spread = lt.length > 1 ? Math.max(...lt.map(x => x[1])) - Math.min(...lt.map(x => x[1])) : null;
  BT ??= COACH.backtest(dataD(),S,A);
  const btMae = BT.length ? BT.reduce((s, b) => s + Math.abs(b.err), 0) / BT.length : null;
  const d50 = RM.danielsTime(50, 5000);
  const WC = COACH.windCheck(A, decoded, kgOf());
  const tile = (t, v, ok, txt, k) => '<div class="tile"><span>' + LAT(t) + ' ' + inf(k) + '</span><div class="n">' + v + '</div><b class="' + (ok ? 'ok">' : 'warn">') + txt + '</b></div>';
  $('valid').innerHTML = '<h3 data-ik="guven">Sayılara ne kadar güvenilir?</h3>' + (full ? '' : '<p class="sub">Koşular işleniyor: ' + doneN + '/' + st.runs.length + '. Bitene kadar sayılar değişebilir.</p>') + '<div class="tiles">' +
    tile('Nabız modeli', A.reg ? '±' + num(A.regMAE, 1) : '–', A.regMAE != null && A.regMAE < 5, A.reg ? 'Bir koşunun ortalama nabzını genelde bu kadar atım farkla tahmin ediyor.' : 'Tahmin için yeterli nabızlı koşu yok.', 'm_reg') +
    tile('Eşik nabzı', Math.round(A.lthr), spread == null || spread <= 4, A.manual ? 'Ayarlar\'a sen yazdın.' : lt.length > 1 ? 'İki ayrı hesabın ortalaması; ' + (spread < 0.5 ? 'ikisi de aynı sonucu verdi.' : 'aralarında ' + num(spread) + ' atım fark var.') : lt.length ? 'Tek hesaptan geliyor; karşılaştıracak ikinci bir hesap yok.' : 'Veri az olduğu için maksimum nabzının %92\'si alındı.', 'm_lthr') +
    tile('Yarış tahmini', btMae != null ? '%' + num(btMae * 100, 1) : '–', btMae != null && btMae < 0.03, btMae != null ? 'Geçmişteki ' + BT.length + ' hızlı koşunun süresini ortalama bu kadar farkla bildi.' : 'Sınamak için yarış hızında bir koşu gerekiyor.', 'm_pred') +
    tile('Rüzgâr modeli', WC.sd ? '~' + Math.round(WC.eff) + ' sn' : '–', false, WC.sd ? 'Rüzgâr koşu süreni ortalama bu kadar değiştiriyor' + (WC.eff < WC.sd / 3 ? '; bu, koşularınla doğrulanamayacak kadar küçük.' : '.') : 'Rüzgâr kaydı olan koşular biriktikçe hesaplanacak.', 'm_wind') + '</div>' +
    more('Eşik nabzının kaynağı', '<table class="lt3"><tr><th>Yöntem</th><th class="r">Nabız</th><th class="r">Kullanılıyor</th></tr>' + LT3.map(x => '<tr><td>' + x[0] + '<br><small class="mute">' + x[1] + '</small></td><td class="r">' + (x[2] != null ? Math.round(x[2]) : 'yok') + '</td><td class="r">' + (x[3] ? 'evet' : x[2] != null ? 'hayır' : '–') + '</td></tr>').join('') + '</table>' +
    '<p class="sub">' + (A.manual ? 'Ayarlar\'a yazdığın eşik kullanılıyor; öteki yöntemler yalnız karşılaştırma için.' : lt.length > 1 ? 'Eşik nabzın, "evet" yazan iki yöntemin ortalaması: ' + Math.round(A.lthr) + '. ' + (spread <= 4 ? 'İkisi birbirine yakın, sonuç güvenilir.' : 'Aralarında ' + num(spread) + ' atım fark var; biri yanılıyor olabilir.') : lt.length ? 'Eşik nabzın tek bir yöntemden geliyor. İkinci yöntem için veri oluşunca ikisi karşılaştırılacak.' : 'Yöntemlerin hiçbiri için veri yok; maksimum nabzının %92\'si kullanılıyor.') + '</p>') +
    '<h4 class="mh">VDOT ve Daniels nedir?</h4><p class="sub">VDOT, koşu gücünün tek sayıyla özetidir. En iyi eforlarının mesafesi ve süresinden, koşu bilimci Jack Daniels\'ın formülüyle hesaplanır. Aynı formül tersten de çalışır: VDOT\'undan her mesafe için yarış süreni ve antrenman tempolarını verir.</p>' +
    '<div class="flow"><span>En iyi eforun<br><small>' + (A.V.e ? esc(num(A.V.e.d / 1000, 1) + ' km, ' + fmtT(A.V.e.s)) : 'mesafe ve süre') + '</small></span><i>→</i><span>Daniels formülü</span><i>→</i><span>VDOT<br><small>' + (A.V.v ? num(A.V.v, 1) : '–') + '</small></span><i>→</i><span>Tahmin ve tempolar</span></div>' +
    '<details class="more"><summary>Nasıl doğrulandı?</summary><div class="mc">' +
    '<p class="bp"><b>Veri</b> ' + st.runs.length + ' koşun var, ' + hrN + ' tanesi nabızlı. Son bir yıldaki ' + y1.length + ' koşunun ' + y1.filter(r => r.wx && Number.isFinite(r.wx.temperature)).length + ' tanesinde hava kaydı var; sıcaklık ve rüzgâr hesapları yalnız onlara dayanır.</p>' +
    '<p class="bp"><b>Nabız modeli</b> ' + (A.reg ? 'Son ' + A.poolWin + ' günün ' + (A.pool ? A.pool.length : 0) + ' nabızlı koşusu tek tek modelden çıkarıldı ve nabzı öteki koşulardan tahmin edildi. Yukarıdaki sayı, bu tahminlerin gerçek nabızdan ortalama farkı. İnterval koşuları ve 15 dakikadan kısa koşular sayılmadı. Nabzındaki değişimin yaklaşık %' + num(A.reg.r2 * 100) + ' kadarı koşu hızınla açıklanıyor (R² ' + num(A.reg.r2, 2) + ').' : 'Yeterli nabızlı koşu birikince sınanacak.') + '</p>' +
    easyCheckP(COACH.easyCheck(A)) +
    advCheckP(COACH.advCheck(A, LS.get('kl.cm', {}).adv || [])) +
    '<p class="bp"><b>Yarış tahmini</b> Son bir yılda yarış hızında koştuğun her eforun süresi, yalnız o günden önceki verinle tahmin edildi.' + (BT.length ? ' Yukarıdaki yüzde, tahminlerin gerçek süreden ortalama farkı.' : ' Henüz böyle bir efor yok.') + '</p>' +
    (BT.length ? '<div class="scroll"><table><tr><th>Mesafe</th><th>Tarih</th><th class="r">Gerçek</th><th class="r">Tahmin</th><th class="r">Fark</th></tr>' + BT.map(b => '<tr><td>' + esc({Fastest3k: '3K', Fastest2Mile: '2 mil', Fastest5k: '5K', Fastest10k: '10K', Fastest15k: '15K', Fastest10Mile: '10 mil', Fastest20k: '20K', FastestHalfMarathon: 'Yarı maraton', Fastest30k: '30K', FastestMarathon: 'Maraton'}[b.k] || b.k.replace('Fastest', '')) + '</td><td>' + dshort(b.t) + '</td><td class="r">' + fmtT(b.actual) + '</td><td class="r">' + fmtT(b.pred) + '</td><td class="r ' + (Math.abs(b.err) < 0.03 ? 'ok' : 'warn') + '">' + (b.err > 0 ? '+' : '−') + '%' + num(Math.abs(b.err) * 100, 1) + '</td></tr>').join('') + '</table></div>' : '') +
    '<p class="bp"><b>Rüzgâr modeli</b> ' + (WC.sd ? 'Son bir yılın rüzgâr kaydı olan ' + WC.n + ' koşusunda rüzgârın etkisi o saatin hava kaydıyla hesaplandı ve koşunun nabzına göre beklenen süresiyle karşılaştırıldı. Rüzgâr süreni ortalama ' + Math.round(WC.eff) + ' saniye değiştiriyor, ama süren aynı nabızda bile koşudan koşuya yaklaşık ' + (WC.sd >= 90 ? Math.round(WC.sd / 60) + ' dakika' : Math.round(WC.sd) + ' saniye') + ' oynuyor. ' + (WC.eff < WC.sd / 3 ? 'Bu yüzden rüzgârın payı kendi koşularınla kesin olarak ayırt edilemiyor; hesap fizik formüllerine dayanıyor. ' : '') + (Number.isFinite(WC.gain) ? Math.abs(WC.gain) < 0.0005 ? 'Rüzgâr hesaba katılınca süre tahmininin hatası değişmedi.' : 'Rüzgâr hesaba katılınca süre tahmininin hatası %' + num(Math.abs(WC.gain) * 100, 1) + (WC.gain > 0 ? ' azaldı.' : ' arttı.') : '') : 'Sınamak için rota çizgisi, hava kaydı ve nabzı olan en az 8 koşu gerekiyor.') + '</p>' +
    '<p class="bp"><b>Formül</b> Daniels\'ın kendi tablosunda VDOT 50 için 5K süresi 19:57, eşik temposu 4:15/km. Uygulama aynı değerler için ' + fmtT(d50) + ' ve ' + F(1000 / RM.vAtVO2(50 * 0.88)) + '/km buluyor.</p></div></details>';
  // trendler
  const vt=[];for(let i=11;i>=0;i--){
    const now=new Date(A.now-36e5),end=Math.min(A.now,Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-i+1,1,1)-1);
    const m=COACH.guc(A.runs,A.perf,end).V;if(m.v)vt.push({x:end,y:m.v});
  }
  const ayK = t => new Date(t).toLocaleDateString('tr-TR', {month: 'short'});
  chart('chVdot', vt, {basamak: true, alan: true, cols: ['var(--brand)'], xa: ayK, xf: t => new Date(t).toLocaleDateString('tr-TR', {month: 'long', year: 'numeric'}), yf: v => num(v), vf: v => 'VDOT ' + num(v, 1)});
  { const v3 = vt[vt.length - 4], vy = vt.length > 6 && vt[0]; $('vdotNow').innerHTML = A.V.v ? oz(num(A.V.v, 1), '', '<b>bugünkü VDOT\'un</b>' + (v3 ? '<br>3 ay önce ' + num(v3.y, 1) + (vy ? ', ' + (vt.length - 1) + ' ay önce ' + num(vy.y, 1) : '') + '.' : '')) : ''; $('vdotOl').innerHTML = A.V.v ? vdotOlcek(A.V.v) + '<p class="sub">Basamakların altında o VDOT ile koşulan 5K süresi yazıyor. Seninki ' + fmtT(RM.danielsTime(A.V.v, 5000)) + ' eder; VDOT\'un 1 artınca ' + Math.round(RM.danielsTime(A.V.v, 5000) - RM.danielsTime(A.V.v + 1, 5000)) + ' saniye kısalır.</p>' : ''; }
  const E = COACH.effVO2(A);
  $('effTxt').innerHTML = E ? oz(E.now ? num(E.now, 1) : '–', '', '<b>son 30 günün ortalaması</b>' + (E.prev && E.now ? '<br>Önceki 30 gün ' + num(E.prev, 1) + '.' : '')) : empty('Kişisel nabız modelin için daha çok nabızlı koşu gerekiyor.');
  $('effMore').innerHTML = E ? more('Ayrıntı', '<p>Yukarıdaki sayı, son 30 gündeki ' + E.nNow + ' koşunun ortalaması. Çizgiyle gösterilen VDOT ise yalnız en iyi eforlarından gelir.</p><p>' + (E.nCal ? 'Tahmin, yarış hızında koştuğun ' + E.nCal + ' eforun VDOT\'una göre ayarlandı (düzeltme katsayısı ' + num(E.k, 2) + ').' : 'Yarış hızında bir eforun olmadığı için tahmin henüz ayarlanmadı; biraz yüksek ya da düşük olabilir.') + '</p>') : '';
  $('effHd').hidden = !E || !A.V.v; if (A.V.v) $('effHd').lastChild.textContent = 'VDOT ' + num(A.V.v, 1);
  chart('chEff', E ? E.series.filter(x => x.t > Date.now() - 365 * DAY).map(x => ({x: x.t, y: x.v})) : [], {dots: true, nk: 'var(--data)', smooth: true, ref: E && A.V.v || null, yf: v => num(v), vf: v => 'Koşu performans tahmini ' + num(v, 1)});
  const ef = efSeries(), e5 = ef.slice(-5);
  chart('chEf', ef, {smooth: true, alan: true, yf: v => num(v, 2), vf: v => num(v, 2) + ' m/atım'});
  $('efNow').innerHTML = e5.length ? oz(num(e5.reduce((t, p) => t + p.y, 0) / e5.length, 2), 'm', '<b>her kalp atışında aldığın yol</b><br>Son 5 koşunun ortalaması. Kendi geçmişinle karşılaştırmak için; başkalarına göre yerin <a href="#karakter">Verimlilik statında</a>.') : '';
  safe(renderHrTrend, renderGuc);
  const wk = [], w0 = new Date(COACH.weekStart(Date.now())); // antrenman günü 04:00'te değişir
  for (let i = 15; i >= 0; i--) { const s = w0.getTime() - i * 7 * DAY; wk.push({x: s, y: st.runs.filter(r => { const d = COACH.dayStart(r.t); return d >= s && d < s + 7 * DAY; }).reduce((t, r) => t + r.dist / 1000, 0)}); }
  const WP = COACH.weekPlan(A), bw = wk[wk.length - 1];
  $('weekNow').innerHTML = oz(num(bw.y, bw.y ? 1 : 0), 'km', '<b>bu hafta</b><br>Hedefin ' + num(WP.targetKm, WP.targetKm % 1 ? 1 : 0) + ' km.'); $('weekHed').hidden = !(WP.targetKm > bw.y);
  chart('chWeek', wk, {type: 'bar', y0: 0, hedef: WP.targetKm, barCol: p => p === bw ? 'var(--brand)' : 'var(--data)', xf: t => dshort(t) + '–' + dshort(t + 6 * DAY), vf: v => num(v, 1), unit: 'km'});
  safe(renderWell, renderUyku, renderKg, renderLoad);
  // bölgeler
  const hz = RM.hrZones(A.lthr);
  // bölge merdiveni: soğuktan sıcağa bitişik renk basamakları
  $('zHr').innerHTML = '<div class="mrd">' + RM.zoneRows(A.lthr, A.hrmax).map((z, i) => { const [k, ...ad] = z.name.split(' '); return '<div style="--k:' + ZCOL[Math.min(i, 6)] + '"><i' + (i >= ZLT ? ' class="lt"' : '') + '>' + esc(k) + '</i><span>' + esc(ad.join(' ')) + '</span><b>' + z.say + '</b></div>'; }).join('') + '</div><p class="sub">Dakikadaki atım. Sınırlar Friel\'in yöntemiyle eşik nabzından (' + Math.round(A.lthr) + ') hesaplanır. Maksimum nabzın ' + Math.round(A.hrmax) + '.</p>';
  const pz = A.V.v ? RM.paceZones(A.V.v) : null, v0 = pz && pz[0].slow * 0.97, v1 = pz && pz[4].fast * 1.02, vp = v => (v - v0) / (v1 - v0) * 100;
  $('zPace').innerHTML = pz ? zoneRows(pz.map(z => ({name: z.name, t: F(1000 / z.fast) + '–' + F(1000 / z.slow), a: vp(z.slow), b: vp(z.fast)}))) + '<div class="zax"><span>yavaş</span><span>hızlı</span></div><p class="mute">Kilometre başına dakika; Daniels tablosunda VDOT\'unun (' + num(A.V.v, 1) + ') karşılığı.' + (COACH.easyZone(A) && COACH.easyZone(A).src === 'model' ? ' Kendi nabız verine göre kolay tempon ' + F(1000 / COACH.easyZone(A).vHi) + '–' + F(1000 / COACH.easyZone(A).vLo) + '/km.' : '') + '</p>' : '<p class="mute">Tempo bölgelerin için en az bir hızlı koşu gerekiyor.</p>';
  bars($('zPace'));
  const dists = [['5K', 5000], ['10K', 10000], ['Yarı maraton', 21097.5], ['Maraton', 42195]];
  BT ??= COACH.backtest(dataD(), S, A); const pR = (d, t) => { const q = COACH.predRange(BT, d, t); return q ? '<br><small class="mute">' + fmtT(q.lo) + '–' + fmtT(q.hi) + '</small>' : ''; };
  $('tPred').innerHTML = '<tr><th>Mesafe</th><th class="r">Tahminin</th><th class="r">Tempo</th><th class="r" lang="en">Daniels</th></tr>' + (A.V.v ? dists.map(([n, d]) => { const t1 = RM.danielsTime(A.V.v, d), t2 = A.pred(d); return '<tr><td>' + n + '</td><td class="r big2">' + fmtT(t2) + pR(d, t2) + '</td><td class="r">' + F(t2 / d * 1000) + '</td><td class="r mute">' + fmtT(t1) + '</td></tr>'; }).join('') : '');
  $('methods').innerHTML = yontemler();
  safe(renderCn);
}

/* ---------- Antrenörün kısa notu: her grafik ve tablonun altında ne anlama geldiği ve antrenörün önerisini nasıl etkilediği ----------
   Kerem (20 Ara): "antrenör tablolarda, grafiklerde alta küçük not düşsün; analizlerin antrenör yorumlarına etkisi de görünsün".
   Not, karttaki bir öğenin id'sine bağlanır; [ne anlama geliyor, antrenöre etkisi]. Veri yoksa not yok. */
function putCn(id, say, eff) {
  const el = $(id), card = el && el.closest('.card'); if (!card) return; let n = card.querySelector(':scope > .cn');
  if (!say && !eff) { if (n) n.remove(); return; }
  const K = S.ekip && A && COACH.ekip(A), kim = K && (id === 'chKg' ? 'beden' : EKB[card.closest('.anp')?.id]);
  if (kim) { // ekip açıkken: çizim ve ad hep görünür, yorum önemli günde kendiliğinden açık
    const r = K.satir.find(x => x.kim === kim && x.yon < 0 && EKK[kim](x.sinyal) === id), ac = n ? n.open : !!(r && r.acik);
    if (n) n.remove(); n = document.createElement('details'); n.className = 'cn ekn' + (r && r.acik ? ' uy' : ''); n.open = ac;
    n.innerHTML = ekBas(kim) + '<div class="mc">' + (r ? '<p class="lead">' + esc(r.metin) + '</p>' : prg(say)) + (eff && !(r && EKIP.soz.istekMi(r.key)) ? '<p class="eff">' + esc(eff) + '</p>' : '') + '</div>';
    card.appendChild(n); if (ac) ekOyna(n); return;
  }
  if (!n) { n = document.createElement('div'); n.className = 'cn'; card.appendChild(n); }
  n.innerHTML = cn(say, eff);
}

const CN = {
  // Toparlanma
  chRhr: () => { const R = REC, h = R && R.rhr; if (!h || h.base == null) return null; const up = h.up || h.trend === 1, lt = h.lt != null && Math.abs(h.lt) >= h.ltThr, gun = h.live ? 'Bugün' : recDay(h.t).replace(/^./, c => c.toLocaleUpperCase('tr'));
    return [(h.trend === 1 ? 'Dinlenik nabzın bir haftadır normalinin üstünde. Bu genelde biriken yorgunluk, az uyku, sıcak ya da başlayan bir hastalık demektir (Buchheit 2014).'
      : !h.up && h.trend === -1 ? 'Dinlenik nabzın normalinin altında: iyi toparlanıyorsun. Aerobik gelişim de dinlenik nabzı zamanla düşürür.'
      : h.up ? gun + ' dinlenik nabzın normalinden ' + Math.round(h.d) + ' atım yüksek. Tek gün önemsiz olabilir; yarın da yüksekse yorgunluk birikiyor demektir.'
      : h.live && h.live.est == null && h.d >= h.thr1 ? 'Dinlenik nabzın bugün şu ana kadar normalinden ' + Math.round(h.d) + ' atım yüksek. Akşama kadar düşebilir, o yüzden henüz yorgunluk işareti saymıyorum.'
      : [h.fresh && h.d <= -2 ? (h.live ? 'Bugün şu ana kadar' : gun) + ' dinlenik nabzın normalinden ' + Math.round(-h.d) + ' atım düşük; iyi toparlandığını gösteriyor.' : h.fresh && h.d >= 2 ? (h.live ? 'Bugün şu ana kadar' : gun) + ' dinlenik nabzın normalinden ' + Math.round(h.d) + ' atım yüksek, uyarı sınırının (' + Math.round(h.thr1) + ' atım) altında.' : 'Dinlenik nabzın normalinde; yorgunluk işareti yok.',
        h.w7 != null && Math.abs(h.w7) >= 1 ? 'Son 7 günün ortalaması geçen haftaya göre ' + num(Math.abs(h.w7), 1) + ' atım ' + (h.w7 > 0 ? 'yükseldi' + (h.d7 > 0 ? '; birkaç gün daha yükselirse yorgunluk birikiyor demektir.' : ', ama normalinin altında.') : 'düştü.') : ''].join(' ').trim()
      ) + (lt ? ' Üç ay öncesine göre ortalaman ' + num(Math.abs(h.lt), 1) + ' atım ' + (h.lt < 0 ? 'düştü: düzenli koşunun kalbini güçlendirdiğinin işareti (Buchheit 2014).' : 'yükseldi. Uzun aralar, az uyku ya da yük artışı bunu yapar; form kaybıyla da yükselir (Buchheit 2014).') : ''),
      ekEtki('chRhr', 'Bugünkü planını etkilemiyor. Normalinden ' + Math.round(h.thr1) + ' atım yüksek çıkarsa ya da haftalık ortalaman normal aralığını aşarsa seni uyarırım.', up ? (R.level >= 2 ? 'Uykun ya da HRV\'n de iyi olmadığı için bugün sert antrenman yok.' : 'Bu tek başına planını değiştirmez. Uykun ya da HRV\'n de kötüleşirse sert antrenmanı kolaya çeviririm.')
        : 'Bugünkü planını etkilemiyor. Bir gün normalinden ' + Math.round(h.thr1) + ' atım yüksek çıkarsa ya da haftalık ortalaman normal aralığını aşarsa seni uyarırım.')]; },
  chHrv: () => { const R = REC, H = R && R.hrv; if (!H) return null;
    if (H.base == null) return ['Önce normal aralığını bulmam gerekiyor; bunun için ' + H.need + ' gece lazım. Sonra HRV\'nin ne anlattığını burada yazacağım.', null];
    const say = H.drop ? (H.drop === 'two' ? 'HRV\'n son iki gecedir normalinin belirgin altında.' : 'Bu sabah HRV\'n normalinin çok altında.') + ' Ani düşüş genelde toparlanamadığını gösterir: ağır yük, kısa uyku ya da stres. ' + (H.both ? 'Dinlenik nabzın da yükseldi; bu ikili başlayan bir hastalığın erken işareti olabilir (Mishra 2020; Hirten 2021). Kendini halsiz hissediyorsan dinlen.' : 'Birkaç gün sürer ve dinlenik nabzın da yükselirse hastalık başlıyor olabilir; bu gece erken yat.')
      : H.low7 ? 'HRV\'nin haftalık ortalaması normalinin %' + num(Math.abs(Math.round(H.pct7))) + ' altında. Vücudun yükü henüz karşılayamıyor; birkaç gün kolay koşu ve iyi uyku genelde yeter.'
      : H.st7 === 1 ? 'HRV\'n normalinin %' + num(Math.abs(Math.round(H.pct7))) + ' üstünde: toparlanman iyi, sert antrenman için uygun bir dönem.'
      : H.z != null && H.z <= -1 ? 'Haftalık ortalaman normal ama bu sabahki değer belirgin düşük. Geç yemek, stres ya da kötü uyku tek gecenin değerini düşürebilir; yarın da düşükse dikkat et.'
      : H.rise ? 'HRV\'n son gecelerde yükselişte (' + H.rise.map(Math.round).join(', ') + ' ms), normal aralığının üstünde. İyi uyku ve dinlenme böyle görünür. Geceden geceye oynamanın artması da bu yükselişten; kötü bir işaret değil.'
      : H.cvUp ? 'Ortalaman normal ama HRV\'n geceden geceye her zamankinden çok değişiyor. Düzensiz uyku saati ya da stres buna yol açar; hep aynı saatte yatmak işe yarar.'
      : H.r7 != null ? 'HRV\'n normal aralığında; iyi toparlanıyorsun.' : 'Haftalık ortalama için son 7 günde en az 3 gece gerekiyor.';
    const eff = H.drop && H.both ? 'Bu yüzden bugün dinlenme önerdim.' : H.low7 ? 'Bu yüzden normal aralığına dönene kadar sert antrenman ve uzun koşu önermiyorum.'
      : H.rise || H.st7 === 1 ? 'Planına engel yok; sert antrenman için iyi bir dönem. Haftalık ortalaman normal aralığının altına inerse sert antrenmanı ertelerim.'
      : H.drop || (H.z != null && H.z <= -1) ? 'Bu tek başına planını değiştirmez. Dinlenik nabzın ya da uykun da kötüyse sert antrenmanı kolaya çeviririm.'
      : 'Bugünkü planını etkilemiyor. Haftalık ortalaman normal aralığının altına inerse sert antrenmanı ertelerim; iki gece art arda düşerse seni uyarırım.';
    return [say, ekEtki('chHrv', eff, eff)]; },
  wHrvT: () => { const H = REC && REC.hrv; if (!H || !H.base || !A) return null;
    const km = k0 => A.runs.filter(r => { const k = COACH.lday(r.t); return k >= k0 && k < k0 + 7; }).reduce((t, r) => t + r.dist, 0) / 1000;
    const ws = H.weeks.filter(w => w.n >= 3).map(w => ({...w, km: km(w.k0), p: (w.avg / H.base - 1) * 100})); if (ws.length < 4) return null;
    const hi = ws.reduce((a, b) => b.km > a.km ? b : a), lo = ws.reduce((a, b) => b.km < a.km ? b : a), dS = t => new Date(t + 4 * 36e5).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'});
    const r4 = ws.slice(0, 4), p4 = ws.slice(4, 8), g = a => Math.exp(a.reduce((s, w) => s + Math.log(w.avg), 0) / a.length), tr = p4.length >= 2 ? (g(r4) / g(p4) - 1) * 100 : null;
    const sens = hi.km - lo.km >= 3 && hi.p - lo.p <= -3;
    const fk = p => Math.abs(p) < 0.5 ? 'normalindeydi' : 'normalinden %' + num(Math.abs(Math.round(p))) + (p > 0 ? ' yüksekti' : ' düşüktü');
    return ['En çok koştuğun haftada (' + dS(hi.t0) + ', ' + num(hi.km, 1) + ' km) HRV ortalaman ' + fk(hi.p) + ', en az koştuğun haftada (' + num(lo.km, 1) + ' km) ' + fk(lo.p) + '. ' +
      (hi.km - lo.km < 3 ? 'Haftaların kilometresi birbirine çok yakın; koşunun HRV\'ne etkisi bu kadar küçük farkla anlaşılmaz.' : sens ? 'Çok koştuğun hafta HRV\'nin düşmesi olağan; ertesi hafta normale dönüyorsa bu yüke uyum sağlıyorsun.' : 'Bu kadar koşmak HRV\'ni belirgin biçimde düşürmüyor; yükü rahat taşıyorsun.') +
      (tr != null && Math.abs(tr) >= 3 ? ' Son 4 haftanın ortalaması önceki haftalara göre %' + num(Math.abs(Math.round(tr))) + (tr > 0 ? ' yüksek: aylar içinde yükselen HRV, antrenmana olumlu uyumun işaretidir (Plews 2012).' : ' düşük: aylar içinde düşen HRV yorgunluğun birikiyor olabileceğini gösterir.') : ''),
      'Bu tablo planını değiştirmez; günlük karar için son 7 gecenin ortalamasına bakıyorum.']; },
  wHrvResp: () => { const Q = REC && REC.hrvResp; if (!Q || Q.missing) return null; const m1 = Q.hard.j[1], dn = m1.n >= 3 && m1.m + m1.ci < 0;
    return [A && COACH.sertIki(A) ? null : dn ? 'Sert koşudan sonraki sabah HRV\'n normalinden ortalama %' + num(Math.abs(Math.round(m1.m))) + ' düşük oluyor. ' + (Q.rt > 3 ? 'Üç sabah sonra bile normale dönmüyor; sert günler arasına en az üç gün koy.' : 'Toparlanman ' + (Q.rt - 1 === 1 ? 'bir' : 'iki') + ' gün sürüyor; sert günleri en az ' + Q.rt + ' gün arayla koy.') : 'Sert koşulardan sonra bile HRV\'n düşmüyor; bir gecede toparlanıyorsun.',
      'Planını değiştirmez. Sert günlerin arasına kaç gün koyman gerektiğini söylerken buna bakıyorum.']; },
  wResp: () => { const R = REC, RP = R && R.resp; if (!RP || RP.missing || !A) return null; const kh = COACH.lastHard(A, RP.cut, Date.now()), g = kh != null ? COACH.lday(Date.now()) - kh : null;
    const iki = COACH.sertIki(A);
    return [iki ? iki.obs + (iki.act ? ' ' + iki.act : '') : RP.rt === 1 ? 'Sert koşulardan sonraki sabah bile dinlenik nabzın normal: hızlı toparlanıyorsun.' : RP.rt > 3 ? 'Sert koşulardan sonra dinlenik nabzın üç günden uzun yüksek kalıyor; sert günleri seyrek tut.' : 'Sert bir koşudan sonra dinlenik nabzın ' + (RP.rt === 2 ? 'bir' : 'iki') + ' gün yüksek kalıyor. Bu olağan: vücut sert bir antrenmandan 24–48 saatte toparlanır (Stanley 2013).',
      'Bu kart planını tek başına değiştirmez. İki sert koşunun arasına her durumda en az 72 saat koyuyorum' + (g == null ? '.' : g < 3 ? '; son sert koşunun üstünden henüz bu kadar geçmedi.' : '; son sert koşunun üstünden bu süre geçti.')]; },
  chSleep: () => { const sl = REC && REC.sleep, SL = COACH.SLEEP_LOW; if (!sl || sl.avg7 == null) return null; const low = sl.h < SL || sl.avg7 < SL;
    return [sl.avg7 < SL ? 'Bu hafta uykun kısa; toparlanmanın önündeki en büyük engel bu. Uyku eksiği fark edilmeden birikir (Van Dongen 2003).' : sl.avg7 < 7 ? 'Önerilen 7 saatin ' + Math.max(5, Math.round((7 - sl.avg7) * 12) * 5) + ' dakika altındasın; o kadar erken yatmak yeter.' : 'Uykun yeterli. Toparlanmana en çok yardım eden şey bu.',
      ekEtki('chSleep', 'Bugünkü planını etkilemiyor. Uykun olağan sürenin bir saat altına inerse seni uyarırım.', low ? (REC.level >= 2 ? 'Dinlenik nabzın ya da HRV\'n de iyi olmadığı için bugün sert antrenman yok.' : 'Bu tek başına planını değiştirmez; bugün tempoya değil nabzına göre koş.') : 'Bugünkü planını etkilemiyor. Son gece ya da son 7 gecenin ortalaması 6 saatin altına düşerse seni uyarırım.')]; },
  chDebt: () => { const B = REC && REC.sleep && REC.sleep.debt; if (!B) return null;
    return [B.st === 2 ? 'Haftalardır az uyuyorsun ve vücudun bunu taşıyor. Tek bir uzun gece yetmez; birkaç gece üst üste erken yat.' : B.st === 1 ? 'Biraz uyku borcun var. Yarış ya da sert hafta öncesinde birkaç gece uzun uyuyup borcu azaltmak işe yarar (Roberts 2019).' : 'Uyku borcun düşük; sert bir hafta için uykun yeterli.',
      'Bu sayı planını tek başına değiştirmez; karar için dün gecenin ve son 7 gecenin süresine bakıyorum.']; },
  wReg: () => { const sl = REC && REC.sleep, G = sl && sl.reg, W = sl && sl.week; if (!G || G.sd == null) return null;
    return [(G.c === 0 ? 'Uykun düzenli; süre kadar düzen de önemli.' : G.c === 1 ? 'Uyku süren geceden geceye biraz değişiyor ama bu kadarı olağan.' : 'Uykun geceden geceye çok değişiyor. Kısa geceyi uzunla kapatmak yerine her gece benzer süre uyumak daha iyi.') + (W && W.sig && W.d > 0.5 ? ' Hafta sonuna uyandığın geceler ' + Math.round(W.d * 60) + ' dakika daha uzun: hafta içi eksik uyuyorsun, vücudun hafta sonu bunu kapatmaya çalışıyor.' : '') + (G.ch === -1 ? ' Son iki ayda uykun belirgin biçimde düzene girmiş.' : G.ch === 1 ? ' Son iki ayda uyku düzenin bozulmuş.' : ''),
      G.c >= 2 ? 'Planını değiştirmez ama sana düzenli uyumayı hatırlatırım.' : 'Planını etkilemiyor.']; },
  wLate: () => { const E = REC && REC.late; if (!E || !E.bins) return null; const kotu = E.sig && E.b <= -5;
    return [kotu ? 'Koşun geç bittikçe uykun kısalıyor. Sert koşuları günün erken saatine al; geç kaldığın akşam kolay koş.' : E.sig && E.b >= 5 ? 'Geç koştuğun akşamlar uykun kısalmıyor, hatta biraz uzuyor; akşam koşmak sana dokunmuyor.' : 'Akşam geç koşmak uykunu belirgin biçimde kısaltmıyor. Yine de sert koşuyu yatmaya çok yakın bitirmemek iyi olur (Leota 2025).',
      kotu ? 'Planındaki günleri ve koşu türlerini değiştirmez; yalnız sana hatırlatırım.' : 'Planını etkilemiyor. Uykun belirgin biçimde kısalmaya başlarsa söylerim.']; },
  wDose: () => { const Q = REC && REC.dose; if (!Q || !Q.bins || (Q.sig && Q.b > 0)) return null;
    return [Q.sig ? 'Az uyuduğun gecenin ertesinde dinlenik nabzın yükseliyor. Yüksek çıkarsa önce dün gece ne kadar uyuduğuna bak.' : 'Uyku süren dinlenik nabzına belirgin biçimde yansımıyor; nabzın yükselirse sebebi büyük olasılıkla uyku değil.',
      'Bu kart planını değiştirmez. Dinlenik nabzın normalinin belirgin üstüne çıkarsa seni ayrıca uyarırım.']; },
  wPerf: () => { const PF = REC && REC.perf; if (!PF) return null; const ok = (c, sg) => c && c.sig && c.stable !== false && Math.sign(c.b) === sg;
    const y = [ok(PF.sleep, -1) ? 'az uyuduğun gecenin ertesinde' : null, ok(PF.rhr, 1) ? 'dinlenik nabzın yüksekken' : null, ok(PF.hrv, -1) ? 'HRV\'n düşükken' : null].filter(Boolean);
    return [y.length ? 'Senin verinde ' + y.join(', ').replace(/, ([^,]*)$/, ' ve $1') + ' aynı tempo daha ağır geliyor. Böyle günlerde temponu değil nabzını hedef al.' : 'Şimdilik uyku, dinlenik nabız ya da HRV\'nin koşu nabzına belirgin bir etkisi görünmüyor; veri arttıkça değişebilir.',
      y.length ? 'Böyle bir günde sana bunu hatırlatırım; sert antrenman kararını bu kart değiştirmez.' : 'Planını etkilemiyor. Belirgin bir etki çıkarsa böyle günlerde nabzına göre koşmanı söylerim.']; },
  chKg: () => { const K = kgTrend(HC.d && HC.d.days), W = K && K.W; if (!W) return null;
    if (W.old > 21) return ['Son ölçümün üzerinden ' + W.old + ' gün geçti, bu yüzden şu anki gidişini söyleyemiyorum. Haftada bir iki kez, sabah aç karnına tartılman yeter.', null];
    if (W.rate == null) return ['Son dört haftada ' + W.n28 + ' ölçüm var; kilonun gidişini söylemek için en az 5 ölçüm gerekiyor. Haftada iki kez, sabah aç karnına tartılırsan yorumlayabilirim.', null];
    const dk = W.km - W.km0, fark = Math.abs(dk) >= 3 && Math.abs(dk) >= 0.2 * Math.max(W.km, W.km0), tempo = 'Antrenman tempolarını kilondan değil en iyi koşularından hesaplıyorum; bu değişim koşularına yansıdıkça tempoların da değişir.';
    const kq = A && COACH.kgAsk(A); if (kq && kq.an) return kq.an;
    if (W.fast) return ['Kilon hızlı düşüyor: haftada vücut ağırlığının %' + num(-W.pct, 1) + ' kadarı. Bu hızda yağla birlikte kas da gidebilir ve toparlanman zorlaşır (Garthe 2011). Koşu günlerinde öğün atlama, yeterince protein ve karbonhidrat ye. Bilerek kilo vermiyorsan bir doktora görün.',
      REC && REC.level >= 2 ? 'Toparlanman da eksik göründüğü için bugün sert antrenman yok.' : kq ? 'Sebebini yukarıda seçersen planını ona göre ayarlarım.' : 'Planını etkilemiyor.'];
    if (W.jump) { const j = W.jump, up = j.d > 0; return [new Date(j.x).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'}) + ' ölçümünde kilon ' + j.days + ' gün öncekinden ' + num(Math.abs(j.d), 1) + ' kg ' + (up ? 'fazlaydı' : 'azdı') + (j.back >= 0.5 ? '; sonra farkın çoğu geri ' + (up ? 'indi' : 'geldi') + '.' : '.') + ' Bu kadar kısa sürede ' + (up ? 'alınan' : 'verilen') + ' kilonun çoğu yağ değil, su ve yemektir' + (up ? '; tuzlu yemek ya da karbonhidratlı günler bunu yapar.' : '; terle kaybettiğin suyu yerine koy.') + (j.back >= 0.5 ? '' : ' Kalıcı olup olmadığını sonraki birkaç ölçüm gösterir.'), 'Planını etkilemiyor. Kilonun gidişine tek ölçümle değil, dört haftanın bütün ölçümleriyle bakıyorum.']; }
    if (W.dir < 0) return ['Kilon son dört haftada yavaş yavaş düşüyor. Bu hız güvenli sınırın içinde; toparlanman ve uykun iyi kaldıkça sorun değil.' + (fark && dk > 0 ? ' Bu sürede daha çok da koştun: haftada ' + num(W.km0) + ' km yerine ' + num(W.km) + ' km.' : '') + ' Sert koşu günlerinde az yeme, antrenmanın verimi düşer.', tempo];
    if (W.dir > 0) return ['Kilon son dört haftada artıyor.' + (fark && dk < 0 ? ' Aynı sürede daha az koştun: haftada ' + num(W.km0) + ' km yerine ' + num(W.km) + ' km. Sebeplerden biri bu olabilir.' : fark && dk > 0 ? ' Bu sürede daha çok koştun; artan antrenmanda vücut kasta daha çok su ve karbonhidrat tutar, artışın bir kısmı bundan olabilir.' : ' Koştuğun kilometre pek değişmedi; sebep daha çok yeme düzenin olabilir.') + ' Sürerse aynı tempo biraz daha ağır gelir.', tempo];
    return ['Kilonda son dört haftada belirgin bir değişim yok. Bu dönemde tempon ya da nabzın değiştiyse sebebi büyük olasılıkla kilon değil; antrenmana, uykuya ve havaya bak.', 'Planını etkilemiyor.']; },
  // Gelişim ve yük
  chLoad: () => { if (!A) return null; const { form: t, ctl: c } = simdiForm(), c4 = A.load.length > 28 ? A.formAt(Date.now() - 28 * DAY).ctl : null, asiri = A.L.tsb < -25; // plan kararı dün geceye kadarki formdan
    return [(t < -25 ? 'Yorgunluğun kondisyonunun çok üstünde; sakatlık riski artar.' : t < -10 ? 'Yorgunsun: son günlerin yükü kondisyonunun üstünde. Birkaç gün hafif tut.' : t > 15 ? 'Çok dinlenmişsin; uzun sürerse kondisyon düşer, yükü artırabilirsin.' : t > 5 ? 'Dinçsin: sert antrenman ya da yarış için iyi bir zaman.' : 'Yükün ve dinlenmen dengede.') +
      (c4 != null && Math.abs(c - c4) >= 2 ? ' Kondisyonun 4 hafta önce ' + Math.round(c4) + ' idi, şimdi ' + Math.round(c) + '.' : ''),
      asiri ? 'Yorgunluğun sınırı aştığı için bugün dinlenme önerdim.' : 'Form sabah −25\'in altındaysa o gün dinlenme öneririm. Haftada birkaç kez koşunca tek bir koşu bile formu çok değiştirir; bu yüzden koşuyu birden artırıp artırmadığına son 14 günün kilometresinden bakıyorum.']; },
  chMono: () => { if (!A) return null; const M = COACH.monotony(A), w = M[M.length - 1]; if (!w || w.mono == null) return null;
    return [w.mono > 2 ? 'Günlerin birbirine çok benziyor. Aynı yükü her gün tekrarlamak yorgunluğu artırır (Foster 1998); bir kolay, bir sert gün yap.' : 'Kolay ve sert günlerin birbirinden ayrılıyor; bu iyi.', 'Planını değiştirmez; haftalık planı zaten kolay ve sert günleri ayıracak şekilde kuruyorum.']; },
  pir: () => [pirSay()],
  ready: () => { if (!A) return null; const R = COACH.readiness(A), g = +S.goalD, r = R.rows.find(x => x.d === g), ok = R.rows.filter(x => x.p >= 0.9).pop(), best = R.rows.reduce((a, b) => b.p > a.p ? b : a);
    return [r ? 'Hedefin için hazırlığın %' + Math.round(r.p * 100) + '. ' + (r.p >= 0.9 ? 'Haftalık kilometren ve uzun koşun yeterli; tempo çalışmasına ağırlık verebilirsin.' : r.a < r.b ? 'Eksik olan haftalık km; uzun koşu yerinde.' : 'Eksik olan uzun koşu; haftada bir uzun koşuyu yavaş yavaş uzat.') : ok ? 'Şu anki haftalık kilometrenle rahatça koşabileceğin en uzun mesafe ' + ok.n + '.' : 'Haftalık kilometren henüz hiçbir yarış mesafesi için tam yeterli değil; en yakını ' + best.n + ' (%' + Math.round(best.p * 100) + ').',
      r ? 'Haftalık planını bu hazırlık düzeyinden başlatıyorum.' : 'Hedef yarış seçersen haftalık planını bu hazırlık düzeyinden başlatırım.']; },
  chVdot: () => { if (!A || !A.V.v) return null; return ['VDOT en iyi eforlarından gelir; yalnız gerçekten zorladığın koşularda yükselir. Ara sıra bir 5K testi ya da yarış koşarsan sayı daha isabetli olur.', 'Antrenman tempoların (kolay, eşik, interval) ve yarış tahminlerin bu sayıdan hesaplanır.']; },
  chEff: () => { const E = A && COACH.effVO2(A); if (!E || !E.now) return null; const d = E.prev ? E.now - E.prev : null;
    return [(A.V.v - E.now > 2 ? 'Son koşularında aynı nabızla daha yavaşsın. Yorgunluk, ara ya da hava etkisi olabilir.' : 'Son koşuların en iyi eforlarının düzeyinde.') + (d != null && Math.abs(d) >= 1 ? ' Önceki 30 güne göre ' + (d > 0 ? num(d, 1) + ' puan yukarıdasın.' : num(-d, 1) + ' puan aşağıdasın.') : ''), 'Planını değiştirmez. Formundaki değişimi VDOT\'tan daha çabuk gösterir.']; },
  chEf: () => { const s = efSeries(), f = FE; if (s.length < 8 || !f || f.rows.length < 6) return null;
    const m = a => a.reduce((t, p) => t + p.y, 0) / a.length, n = Math.min(5, Math.floor(s.length / 2)), raw = (m(s.slice(-n)) / m(s.slice(0, n)) - 1) * 100, d = f.d * 100, p0 = F(1000 / f.rows[0].v), p1 = F(1000 / f.v), hr = Math.round(f.hr), ay = new Date(f.rows[0].t).toLocaleDateString('tr-TR', {month: 'long'}).toLocaleLowerCase('tr') + ' sonunda ';
    return [(Math.abs(d) < 2 ? 'Aynı nabızdaki hızın değişmedi: nabzın ' + hr + ' iken ' + ay + p0 + '/km koşardın, bugün ' + p1 + '/km.' : 'Nabzın ' + hr + ' iken ' + ay + p0 + '/km koşardın, bugün ' + p1 + '/km koşarsın. ' + (d > 0 ? 'Bu, aerobik gelişimin en açık işareti.' : 'Kolay koşu payını artırmak bunu düzeltir.')) +
      (raw <= -2 && d > -2 ? ' Grafiğin inmesi seni yanıltmasın: her atımda aldığın yol, koşu kolaylaşınca kendiliğinden azalır.' : raw >= 2 && d < 2 ? ' Grafiğin çıkması seni yanıltmasın: her atımda aldığın yol, koşu sertleşince kendiliğinden artar.' : ''), 'Planını değiştirmez; gelişimini anlatırken buna bakıyorum.']; },
  gucTr: () => { const G = A && COACH.gucTrend(A, kgOf()), k = gucZ ?? (G ? G.main : 0), s = COACH.gucTrendSay(G, k); if (!s) return null;
    return ['Aynı nabızda ' + s.ay + ' sonunda ' + s.w0 + ' watt üretirdin, bugün ' + s.w1 + '. ' + (Math.abs(s.d) < 4 ? 'Gücünü koruyorsun.' : s.d > 0 ? 'Kalbin aynı çalışırken bacakların daha çok iş yapıyor.' : 'Düzenli kolay koşular bunu geri getirir.'), 'Planını değiştirmez; antrenmanlarını watt ile değil nabız ve tempoyla veriyorum.']; },
  chWeek: () => { if (!A) return null; const P = COACH.weekPlan(A);
    return ['Sakatlık riskini en çok tek bir koşunun son 30 gündeki en uzun koşunu %10\'dan fazla aşması artırıyor (Frandsen ve ark. 2025); haftalık toplamın artışı o kadar belirleyici değil.', 'Bu haftanın hedefi ' + num(P.targetKm, 1) + ' km.' + (P.L30 >= 3 ? ' Uzun koşu son 30 günün en uzununa (' + num(P.L30, 1) + ' km) bağlı, hiçbir koşu onu %10\'dan fazla aşmıyor.' : '')]; },
  // Model
  valid: () => { if (!A) return null; const ez = COACH.easyZone(A);
    return [A.regMAE != null ? (A.regMAE < 5 ? 'Nabız modelin seni iyi tanıyor; sana verdiğim tempolara güvenebilirsin.' : 'Nabız modelin henüz çok şaşıyor; verdiğim tempoları nabzına bakarak uygula.') : 'Seni tanımam için daha çok nabızlı koşu gerekiyor.',
      ez && ez.src === 'model' ? 'Kolay temponu nabız modelinden alıyorum. Model zayıflarsa Daniels tablosuna dönerim.' : 'Nabız modelin henüz yeterli olmadığı için kolay temponu Daniels tablosundan alıyorum.']; },
  zHr: () => { if (!A) return null; const z = RM.hrZones(A.lthr); return ['Z1 ve Z2 kolay koşudur: kolay günlerde nabzın ' + COACH.easyHi(A) + '\'' + COACH.sfx(COACH.easyHi(A), true) + ' geçmesin; eşik antrenmanı ' + z[3].lo + '–' + z[3].hi + ' aralığında.', 'Önerilerimdeki bütün nabız sınırları bu bölgelerden geliyor.']; },
  zPace: () => A && A.V.v ? [null, 'Tempo önerilerim bu tablodan geliyor. Yalnız kolay temponu, yeterli veri varsa, senin nabzından buluyorum.'] : null,
  tPred: () => { if (!A || !A.V.v) return null; const t = A.pred(10000); return ['Bugünkü formunla 10K\'yı yaklaşık ' + fmtT(t) + ' sürede bitirirsin. Tahmin, senin uzun mesafede ne kadar yavaşladığını da hesaba katıyor; Daniels sütunundaki süre bunu katmıyor.' + (COACH.predRange(BT, 10000, t) ? ' Küçük yazılan aralık, geçmişteki tahminlerin ne kadar şaştığını gösterir.' : ''), 'Hedef yarış planını ve tempo antrenmanlarını bu tahmine göre kuruyorum.']; },
};
// Aynı notların ekip dilindeki hâli ("Antrenör ekibi" açıkken). Koşullar yukarıdaki CN ile aynıdır, sözler ekip/not.js'te.
const N = (kim, k, d, i) => COACH.N(A || {now: Date.now()}, kim, k, d, i), J = (...a) => a.filter(Boolean).join(' '), r = Math.round, us = x => num(Math.abs(r(x))), ist = kim => !!A && COACH.istedi(A, kim), sayi = EKIP.ortak.sayi;
const tarih = t => new Date(t).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'}), kucuk = s => s[0].toLocaleLowerCase('tr') + s.slice(1), buyuk = s => s[0].toLocaleUpperCase('tr') + s.slice(1);
// Benzer iki söz tek sözde (Kerem, 2 Ocak 2027): saat iki bilgiyi de verdiyse biri ötekini de söyler, öteki kart o sözü tekrarlamaz. Kartta antrenörün uyarısı yazıyorsa o kartın kendi sözü görünmez, o zaman birleşmez.
const uyariSoz = kim => A && COACH.ekip(A)?.satir.find(x => x.kim === kim && x.yon < 0) || null;
const nabizHal = h => h.trend === 1 ? 'hafta' : h.trend === -1 && !h.up ? 'dusuk7' : h.up ? 'bugun' : h.live && h.live.est == null && h.d >= h.thr1 ? 'erken' : h.fresh && h.d <= -2 ? 'altta' : h.fresh && h.d >= 2 ? 'ustte' : 'normal';
const hrvHal = H => H.drop ? 'ani' : H.low7 ? 'hafta' : H.st7 === 1 ? 'yuksek' : H.z != null && H.z <= -1 ? 'sabah' : H.rise ? 'yukselis' : H.cvUp ? 'oynama' : H.r7 != null ? 'normal' : 'az';
const hrvIyi = H => !H.drop && !H.low7 && !!(H.rise || H.st7 === 1);
// Dinlenik nabız ve HRV kartı: {iyi: ikisi de iyi yönde, normal: ikisi de yerinde → sözü nabız kartı söyler; kotu: ikisi de kötü → sözü HRV kartı söyler; kotuN: nabız kartındaki uyarı HRV'yi de söyledi}
function kalpIki() {
  const h = REC && REC.rhr, H = REC && REC.hrv; if (!h || h.base == null || !H || H.base == null) return null;
  const u = uyariSoz('gece'), I = A && COACH.haftaIki(A), d = { r: r(H.r7), lo: r(H.lo), hi: r(H.hi) };
  if (u) return u.sinyal === 'nabiz1' && h.up && H.both ? { hal: 'kotuN' } : u.sinyal === 'ikili' ? { hal: 'kotu' } : EKK.gece(u.sinyal) === 'chRhr' && H.both ? { hal: 'ayri' } : null;
  if (H.both) return !['ani', 'hafta'].includes(hrvHal(H)) ? null : { hal: 'kotu', say: I && I.k === 'hafta.iki.kotu' ? N('gece', I.k, I.d) : null };
  if (I) return { hal: 'iyi', say: N('gece', I.k, I.d, I.i) };
  return nabizHal(h) === 'normal' && !(h.w7 != null && Math.abs(h.w7) >= 1) && hrvHal(H) === 'normal' ? { hal: 'iyi', say: N('gece', 'normal.iki', d) } : null;
}
// Uyku kartı ile borç kartı aynı yöndeyse tek söz
function uykuIki() {
  const s = REC && REC.sleep, B = s && s.debt; if (!B || s.avg7 == null || uyariSoz('uyku')) return null;
  const i = s.avg7 >= 7 ? B.st === 0 ? 1 : null : B.st ? s.avg7 < COACH.SLEEP_LOW ? 2 : 0 : null;
  return i == null ? null : N('uyku', 'chSleep.borc', { m: Math.max(5, r((7 - s.avg7) * 12) * 5) }, i);
}
const EKN = {
  detr() { if (!A || !A.runs.length) return null; const g = Math.max(0, Math.round((COACH.dayStart(Date.now()) - COACH.dayStart(A.runs[A.runs.length - 1].t)) / DAY)); return [N('yuk', g >= 10 ? 'ara.simdi' : 'ara.kisa', {d: g}), null]; },
  chRhr() {
    const h = REC && REC.rhr; if (!h || h.base == null) return null;
    const gun = h.live ? 'bugün şu ana kadar' : recDay(h.t), d = { d: sayi(Math.abs(h.d)), gun, s: r(h.thr1) }, bugun = gun === 'bugün', up = h.up || h.trend === 1, w = h.w7 != null && Math.abs(h.w7) >= 1, W = { w: sayi(Math.abs(h.w7)) }, l = { l: sayi(Math.abs(h.lt)) };
    const ust = () => N('gece', 'nabiz.ustte', d);
    const K = kalpIki(), iyiH = REC.hrv && REC.hrv.base != null && hrvIyi(REC.hrv);
    const say = K && K.hal === 'iyi' ? K.say : K && K.hal === 'kotu' ? null : h.trend === 1 ? N('gece', 'nabiz.hafta', { d: sayi(h.d7), r: r(h.r7), b: r(h.base) }) : h.trend === -1 && !h.up ? N('gece', 'nabiz.dusuk7', { d: sayi(-h.d7) }) : h.up ? N('gece', 'nabiz.bugun', { ...d, gun: h.live ? 'bugün' : gun }, h.live || bugun ? null : 0)
      : h.live && h.live.est == null && h.d >= h.thr1 ? N('gece', 'nabiz.erken', d)
      : J(h.fresh && h.d <= -2 ? N('gece', 'nabiz.altta', d, h.live || bugun ? null : 0) : h.fresh && h.d >= 2 ? (h.live ? 'Şu ana kadar ' + kucuk(ust()) : ust()) : N('gece', 'nabiz.normal', {}, w ? 1 : null), w && (h.w7 < 0 ? N('gece', 'nabiz.iniyor', W) : h.d7 > 0 ? N('gece', 'nabiz.artiyor', W) : N('gece', 'nabiz.artiyor2', W)));
    return [J(say, h.lt != null && Math.abs(h.lt) >= h.ltThr && N('gece', h.lt < 0 ? 'nabiz.ay3.iyi' : 'nabiz.ay3.kotu', l)),
      K && K.hal === 'kotu' ? null : !up ? N('gece', iyiH || K && K.hal === 'iyi' ? 'plan.iki' : 'nabiz.plan.yok', d) : ist('gece') ? N('gece', REC.level >= 2 ? 'nabiz.plan.iki' : 'nabiz.plan.tek', {}, 0) : null];
  },
  chHrv() {
    const H = REC && REC.hrv; if (!H) return null;
    if (H.base == null) return [N('gece', 'hrv.alisma', { k: Math.max(1, H.need + 7 - H.n) }), null];
    const d = { v: r(H.now), b: r(H.base), r: r(H.r7), lo: r(H.lo), hi: r(H.hi), p: us(H.pct7) }, iyi = hrvIyi(H), h = REC.rhr, ani = H.drop, tek = H.z != null && H.z <= -1, K = kalpIki(), hal = K && K.hal, iki = H.both && hal !== 'ayri'; if (hal === 'iyi') return null; // sözü dinlenik nabız kartında
    return [hal === 'kotuN' ? null : hal === 'kotu' && K.say ? K.say : ani ? (iki ? N('gece', 'hrv.dusus.ikili', d) : N('gece', 'hrv.dusus', d, ani === 'two' ? 0 : 1)) : H.low7 ? N('gece', 'hrv.hafta', d, iki ? 2 : COACH.gunde(A, 2)) : H.st7 === 1 ? N('gece', 'hrv.yuksek7', d) : tek ? N('gece', 'hrv.sabah')
      : H.rise ? N('gece', 'hrv.yukselis', { u: H.rise.map(r).join(', ').replace(/, (\d+)$/, ' ve $1') }) : H.cvUp ? N('gece', 'hrv.oynama') : H.r7 != null ? N('gece', 'hrv.normal', d) : N('gece', 'hrv.azgece'),
      ani && H.both ? ist('gece') && N('gece', 'hrv.plan.dinlen', {}, 0) : H.low7 ? ist('gece') && N('gece', 'hrv.plan.hafta', {}, 0) : iyi ? h && h.base != null && !h.up && h.trend !== 1 ? null : N('gece', 'hrv.plan.iyi') : ani || tek ? N('gece', 'hrv.plan.sabah') : null];
  },
  wHrvT() {
    const H = REC && REC.hrv; if (!H || !H.base || !A) return null;
    const km = k0 => A.runs.filter(x => { const k = COACH.lday(x.t); return k >= k0 && k < k0 + 7; }).reduce((t, x) => t + x.dist, 0) / 1000;
    const ws = H.weeks.filter(w => w.n >= 3).map(w => ({ ...w, km: km(w.k0), p: (w.avg / H.base - 1) * 100 })); if (ws.length < 4) return null;
    const hi = ws.reduce((a, b) => b.km > a.km ? b : a), lo = ws.reduce((a, b) => b.km < a.km ? b : a), r4 = ws.slice(0, 4), p4 = ws.slice(4, 8), g = a => Math.exp(a.reduce((s, w) => s + Math.log(w.avg), 0) / a.length), tr = p4.length >= 2 ? (g(r4) / g(p4) - 1) * 100 : null;
    const f = p => Math.abs(p) < 0.5 ? 'normalindeydi' : 'normalinden yüzde ' + us(p) + (p > 0 ? ' yüksekti' : ' düşüktü');
    return [J(N('gece', 'km.kiyas', { t: tarih(hi.t0 + 4 * 36e5), km1: num(hi.km), km0: num(lo.km), f1: f(hi.p), f0: f(lo.p) }), N('gece', hi.km - lo.km < 3 ? 'km.yakin' : hi.p - lo.p <= -3 ? 'km.dusuk' : 'km.fark'), tr != null && Math.abs(tr) >= 3 && N('gece', tr > 0 ? 'km.ay.yuksek' : 'km.ay.dusuk', { p: us(tr) })), N('gece', 'km.plan')];
  },
  wHrvResp() {
    const Q = REC && REC.hrvResp; if (!Q || Q.missing) return null; const m = Q.hard.j[1], dn = m.n >= 3 && m.m + m.ci < 0, d = { p: us(m.m), n: m.n, a: Math.max(3, Q.rt), g: Q.rt === 2 ? 'bir günde' : 'iki günde' };
    return [COACH.sertIki(A) ? null : N('gece', !dn ? 'sert.hrv.yok' : Q.rt > 3 ? 'sert.hrv.uzun' : 'sert.hrv.kisa', d), N('gece', 'sert.hrv.plan')];
  },
  wResp() {
    const Q = REC && REC.resp; if (!Q || Q.missing || !A) return null; const m = Q.hard.j[1];
    const iki = COACH.sertIki(A); if (iki) return [iki.obs, null]; // HRV'yi de söyler
    return [N('gece', Q.rt === 1 ? m.m + m.ci <= 2 ? 'sert.nabiz.kesin' : 'sert.nabiz.yok' : Q.rt > 3 ? 'sert.nabiz.uzun' : 'sert.nabiz.kisa', { n: m.n, d: sayi(m.m), a: Math.max(3, Q.rt), g: Q.rt === 2 ? 'bir gün' : 'iki gün' }), null];
  },
  chSleep() {
    const s = REC && REC.sleep, SL = COACH.SLEEP_LOW; if (!s || s.avg7 == null) return null;
    return [uykuIki() || N('uyku', s.avg7 < SL ? 'chSleep.1' : s.avg7 < 7 ? 'chSleep.2' : 'chSleep.3', { m: Math.max(5, r((7 - s.avg7) * 12) * 5) }), s.h < SL || s.avg7 < SL ? ist('uyku') && N('uyku', REC.level >= 2 ? 'chSleep.4' : 'chSleep.5', {}, 0) : N('uyku', 'chSleep.6')];
  },
  chDebt() {
    const B = REC && REC.sleep && REC.sleep.debt; if (!B) return null; const s = REC.sleep, SL = COACH.SLEEP_LOW; return [uykuIki() ? null : N('uyku', ['chDebt.3', 'chDebt.2', 'chDebt.1'][B.st]), s.avg7 == null || s.h < SL || s.avg7 < SL ? N('uyku', 'chDebt.4') : null]; } /* uyku kartı planı zaten söylediyse burada yinelenmez */,
  wReg() {
    const s = REC && REC.sleep, G = s && s.reg, W = s && s.week; if (!G || G.sd == null) return null;
    return [J(N('uyku', G.c === 0 ? 'wReg.1' : G.c === 1 ? 'wReg.2' : 'wReg.3'), W && W.sig && W.d > 0.5 && N('uyku', 'wReg.4', { m: r(W.d * 60) }), G.ch === -1 ? N('uyku', 'wReg.5') : G.ch === 1 && N('uyku', 'wReg.6')), G.c >= 2 ? N('uyku', 'wReg.7') : null];
  },
  wLate() { const L = REC && REC.late; if (!L || !L.bins) return null; const kotu = L.sig && L.b <= -5; return [N('uyku', kotu ? 'wLate.1' : L.sig && L.b >= 5 ? 'wLate.2' : 'wLate.3'), N('uyku', kotu ? 'wLate.4' : 'wLate.5')]; },
  wDose() { const Q = REC && REC.dose; return !Q || !Q.bins || (Q.sig && Q.b > 0) ? null : [N('uyku', Q.sig ? 'wDose.1' : 'wDose.2'), N('uyku', 'wDose.3')]; },
  wPerf() {
    const P = REC && REC.perf; if (!P) return null; const ok = (c, s) => c && c.sig && c.stable !== false && Math.sign(c.b) === s;
    const y = [ok(P.sleep, -1) && 'az uyuduğun gecenin ertesinde', ok(P.rhr, 1) && 'dinlenik nabzın yüksekken', ok(P.hrv, -1) && 'HRV\'n düşükken'].filter(Boolean);
    return y.length ? [N('gece', 'etki.var', { k: buyuk(y.join(', ').replace(/, ([^,]*)$/, ' ve $1')) }), N('gece', 'etki.plan.var')] : [N('gece', 'etki.yok'), null];
  },
  chKg() {
    const K = kgTrend(HC.d && HC.d.days), W = K && K.W, B = (k, d, i) => N('beden', 'kart.' + k, d, i); if (!W) return null;
    if (W.old > 21) return [B('eski', { d: W.old }), null];
    if (W.rate == null) return [B('az', { n: W.n28 }), null];
    const dk = W.km - W.km0, fark = Math.abs(dk) >= 3 && Math.abs(dk) >= 0.2 * Math.max(W.km, W.km0), kq = A && COACH.kgAsk(A); if (kq && kq.an) return kq.an;
    if (W.fast) return [B('hizli', { p: num(-W.pct, 1) }), kq ? B('hizli.sebep') : null];
    if (W.jump) { const j = W.jump; return [B('sicrama', { t: tarih(j.x), g: j.days, kg: num(Math.abs(j.d), 1) }, j.d > 0 ? 0 : 1), B('sicrama.plan')]; }
    if (W.dir < 0) { const s = B('dusuyor'); return [fark && dk > 0 ? s.replace('. ', '. ' + 'Bu sürede haftada ' + num(W.km0) + ' km yerine ' + num(W.km) + ' km koşmuşsun. ') : s, B('tempo')]; }
    if (W.dir > 0) return [B('artiyor', {}, fark ? (dk < 0 ? 0 : 1) : 2), B('tempo')];
    return [B('sabit'), null];
  },
  chLoad() {
    if (!A) return null; const { form: t, ctl: c } = simdiForm(), c4 = A.load.length > 28 ? A.formAt(Date.now() - 28 * DAY).ctl : null;
    return [J(N('yuk', 'form.' + (t < -25 ? 'asiri' : t < -10 ? 'yorgun' : t > 15 ? 'dinlenmis' : t > 5 ? 'dinc' : 'denge')), c4 != null && Math.abs(c - c4) >= 2 && N('yuk', 'form.dort', { a: r(c4), b: r(c) }, c > c4 ? 0 : 1)), A.L.tsb < -25 ? ist('yuk') && N('yuk', 'form.plan.asiri', {}, 0) : t < -25 ? null : N('yuk', COACH.weekPlan(A).L30 >= 3 ? 'form.plan.kisa' : 'form.plan.yok')]; // en uzun koşu sınırını haftalık mesafe kartı söylüyor
  },
  chMono() { if (!A) return null; const M = COACH.monotony(A), w = M[M.length - 1]; return !w || w.mono == null ? null : [w.mono > 2 ? N('yuk', 'gun.benzer') : w.cv != null && w.cv < 0.15 ? N('yuk', 'gun.kosubenzer') : w.days < 7 ? N('yuk', 'gun.ayri', {}, w.cv > 0.3 ? COACH.gunde(A, 2) : 0) : null, null]; },
  pir: () => [pirSay()],
  ready() {
    if (!A) return null; const R = COACH.readiness(A), g = +S.goalD, x = R.rows.find(x => x.d === g), ok = R.rows.filter(x => x.p >= 0.9).pop(), best = R.rows.reduce((a, b) => b.p > a.p ? b : a), p = { p: r((x || best).p * 100), n: (ok || best).n };
    return [x ? (x.p >= 0.9 ? N('gelisim', 'hazir.yeter', p) : N('gelisim', 'hazir.eksik', p, x.a < x.b ? 0 : 1)) : N('gelisim', 'hazir.yok', p, ok ? 0 : 1), N('gelisim', 'hazir.plan', {}, x ? 0 : 1)];
  },
  chVdot: () => A && A.V.v ? [N('gelisim', 'hiz.vdot.not'), N('gelisim', 'hiz.vdot.plan')] : null,
  chEff() { const Q = A && COACH.effVO2(A); if (!Q || !Q.now) return null; const d = Q.prev ? Q.now - Q.prev : 0; return [J(N('gelisim', A.V.v - Q.now > 2 ? 'hiz.form.geride' : 'hiz.form.yerinde'), Math.abs(d) >= 1 && N('gelisim', 'hiz.form.fark', { m: num(Math.abs(d), 1) }, d > 0 ? 0 : 1)), N('gelisim', 'hiz.form.plan')]; },
  chEf() {
    const s = efSeries(), f = FE; if (s.length < 8 || !f || f.rows.length < 6) return null;
    const m = a => a.reduce((t, p) => t + p.y, 0) / a.length, n = Math.min(5, Math.floor(s.length / 2)), raw = (m(s.slice(-n)) / m(s.slice(0, n)) - 1) * 100, d = f.d * 100, ay = new Date(f.rows[0].t).toLocaleDateString('tr-TR', { month: 'long' }).toLocaleLowerCase('tr') + ' sonunda';
    return [J(N('gelisim', Math.abs(d) < 2 ? 'hiz.ayni.degismedi' : d > 0 ? 'hiz.ayni.iyi' : 'hiz.ayni.kotu', { ay, n: r(f.hr), t0: F(1000 / f.rows[0].v), t1: F(1000 / f.v) }), raw <= -2 && d > -2 ? N('gelisim', 'hiz.ayni.grafik', {}, 0) : raw >= 2 && d < 2 && N('gelisim', 'hiz.ayni.grafik', {}, 1)), N('gelisim', 'hiz.ayni.plan')];
  },
  gucTr() {
    const G = A && COACH.gucTrend(A, kgOf()), k = gucZ ?? (G ? G.main : 0), s = COACH.gucTrendSay(G, k); if (!s) return null;
    return [N('gelisim', 'guc.ay', { ay: s.ay, w0: s.w0, w1: s.w1, m: Math.abs(s.d) }, Math.abs(s.d) < 4 ? 1 : s.d > 0 ? 0 : 2), N('gelisim', 'guc.plan')];
  },
  chWeek() {
    if (!A) return null; const P = COACH.weekPlan(A), h = N('yuk', 'km.hedef', { h: num(P.targetKm, 1), l: num(P.L30, 1), m: num(P.L30 * 1.1, 1) });
    return [N('yuk', 'km.ilke'), P.L30 >= 3 ? h : h.replace(/(koydu\.) .*/, '$1')];
  },
  valid() { if (!A) return null; const z = COACH.easyZone(A); return [N('hoca', 'model.guven', {}, A.regMAE == null ? 2 : A.regMAE < 5 ? 0 : 1), N('hoca', 'model.kolay', {}, z && z.src === 'model' ? 0 : 1)]; },
  zHr() { if (!A) return null; const z = RM.hrZones(A.lthr), h = COACH.easyHi(A); return [N('hoca', 'model.nabiz', { hiyi: h + '\'' + COACH.sfx(h, true), z: z[3].lo + ' ile ' + z[3].hi }, 0), N('hoca', 'model.nabiz', {}, 1)]; },
  zPace: () => A && A.V.v ? [null, N('hoca', 'model.tempo')] : null,
  tPred() { if (!A || !A.V.v) return null; const t = A.pred(10000); return [J(N('hoca', 'model.tahmin', { t: COACH.suredeDe(t) }, 0), COACH.predRange(BT, 10000, t) && N('hoca', 'model.tahmin', {}, 1)), N('hoca', 'model.tahmin', {}, 2)]; },
};
function renderCn() { for (const [id, f] of Object.entries(S.ekip ? EKN : CN)) { let r = null; try { r = f(); } catch (e) { console.warn('antrenör notu', id, e); } putCn(id, ...(r || [])); } }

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
const OVERPASS = ['https://overpass.private.coffee/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
const CELL = 0.04, cellOf = (la, lo) => Math.floor(la / CELL) + ',' + Math.floor(lo / CELL);
function runCells() {
  const set = new Set();
  for (const id in PS.p) { const q = decoded(id); if (q) for (let i = 0; i < q.length; i += 4) for (const dl of [-0.01, 0, 0.01]) for (const dn of [-0.013, 0, 0.013]) set.add(cellOf(q[i][0] + dl, q[i][1] + dn)); }
  return [...set];
}
const sonYer = () => { let y = null; for (const r of st.runs) if (r.sport !== 'VirtualRun' && !(y && y.t > r.t)) { const p = decoded(r.id)?.[0]; if (p) y = {t: r.t, p}; } return y && y.p; }; // konumu bilinen en yeni koşunun başladığı yer
function mapMsg(t) { BASE.msg = t; const e = $('mapState'); if (e) e.textContent = t; }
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
    if (!BASE.d) { const m = sonYer(); if (!m) return mapMsg('Harita, konumu olan ilk koşundan sonra iner.'); const kutu = (a, b) => [m[0] - a, m[1] - b, m[0] + a, m[1] + b].map(x => x.toFixed(3)).join(',');
      mapMsg('Haritanın ana yolları ve kıyısı indiriliyor…');
      const d = baseFromOverpass(await overpass('[out:json][timeout:90];(way["highway"~"^(motorway|trunk|primary|secondary|tertiary)(_link)?$"](' + kutu(.18, .32) + ');way["natural"="coastline"](' + kutu(.22, .38) + '););out geom qt;'));
      if (!d.major.length && !d.coast.length) throw new Error('boş yanıt');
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
    mapMsg('Harita telefonda, son indirme ' + new Date(BASE.d.at).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'}) + '.');
    if (!$('ruzgar').hidden) renderRoute(); if (RD && !$('runDet').hidden) drawRun();
  } catch (e) { mapMsg((BASE.d ? 'Haritanın bir kısmı indirilemedi' : 'Harita indirilemedi') + ' (' + (e.message || e) + '). Yenile düğmesine basınca yeniden denenir.'); console.warn('taban haritası', e); } finally { BASE.busy = false; }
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
  const EZ = COACH.easyZone(A), m = EZ && EZ.src === 'model', mt = m ? 'Tempo, son ' + A.poolWin + ' gündeki ' + (A.pool ? A.pool.length : 0) + ' nabızlı koşunda bu nabızda ne kadar hızlı koştuğundan çıkar' + (A.regT && A.Tref != null ? '; hava ' + A.Tref + ' °C varsayılır.' : '.') : 'Nabız kaydın az olduğu için tempo, VDOT değerinden (' + num(A.V.v, 1) + ') hesaplanır.';
  if (!EZ) return '';
  if (k === 'thr' && A.mlss) return 'Yaklaşık bir saat dayanabileceğin eşik temposu. En iyi eforlarından hesaplanır; dört aydan eskilerin payı azalır.';
  return (k === 'long' ? 'Uzun koşuda hedef nabız ' + EZ.lo + ', kolay aralığın alt ucu.' : 'Kolay koşuda hedef nabız ' + Math.round(EZ.mid) + ', kolay aralığın (' + EZ.lo + '–' + EZ.hi + ') ortası.') + ' ' + mt;
}
$('wType').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; wType = b.dataset.k; if (!rtUser) $('rRoute').value = pickRoute() || ''; WX.sel = null; wDir = null; renderRoute(); });
$('wDir').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; wDir = b.dataset.k; renderRoute(); });

// AccuWeather
// Eir için: telefonun saat dilimi ve haritası gelmeyen son koşu (rota listesi bu oturumda alındıysa)
const ufakKoy = () => { const r = st.runs[0] && st.runs.reduce((a, b) => b.t > a.t ? b : a); A.saatDilimi = -new Date().getTimezoneOffset() / 60; A.ayak = ayakAl().L; A.yolsuz = polyDone && r && (r.src === 'icu' ? PS.p[r.id] === '' : !PS.p[r.id]) ? r.id : null; };
// Takvim (Bugün kartı ve plan) ve Eir tahmini buradan okur. wxYakin: son koşular seçili şehirde mi; değilse hava sözü söylenmez
const havaKoy = () => { A.wxFc = WX.slots; A.wxAt = WX.at || 0; const L = st.runs.slice(-5); A.wxYakin = L.some(r => kNearWeather(r, WX.key)); A.wxYer = WX.key; // wxUzak: yeri bilinen son koşuların hepsi seçili şehrin dışındaysa şehrin adı
  const Y = L.filter(r => r.sport !== 'VirtualRun' && !r.timeUncertain && decoded(r.id)?.[0]); A.wxUzak = WX.key && WX.place && Y.length >= 3 && !Y.some(r => kNearWeather(r, WX.key)) ? WX.place : null; };
async function loadWx(query) {
  if (!src) return; const msg = $('fMsg');
  try {
    if (query || !WX.key) {
      const rl = ROUTES[0] && ROUTES[0].loc ? ROUTES[0].loc.split(/[\s,]/)[0] : null;
      const q = query || rl || (st.profile && st.profile.location && st.profile.location.city) || '', y = !q && sonYer();
      if (!q && !y) { msg.textContent = 'Koştuğun şehri yaz, hava tahmini gelsin.'; return; }
      if (y) { Object.assign(WX, {key: y.map(x => x.toFixed(2)).join(','), place: 'Koştuğun yer', q: ''}); LS.set('kl.lockey', WX.key); LS.set('kl.locname', WX.place); LS.set('kl.locq', ''); } else {
      msg.textContent = 'Konum aranıyor…';
      const f = (await src.wxSearch(q))[0]; if (!f) { msg.textContent = '"' + q + '" bulunamadı.'; return; }
      Object.assign(WX, {key: f.key, place: f.name, q}); LS.set('kl.lockey', f.key); LS.set('kl.locname', f.name); LS.set('kl.locq', q); }
    }
    msg.textContent = 'Tahmin alınıyor…';
    WX.slots = await src.wxForecast(WX.key); WX.sel = null; WX.at = Date.now(); ensureWxHist(); sahne();
    msg.textContent = '';
    $('locName').textContent = WX.place; $('fLoc').value = WX.q;
    if (!$('ruzgar').hidden) renderRoute(); if (A && S.ekip) { havaKoy(); if (COACH.eir.bakim(A)) LS.set('kl.set', S); } if (!$('antrenor').hidden) renderAntrenor();
  } catch (e) {
    const c = DATA.errCode(e);
    msg.textContent = !NATIVE && (c === 'server_not_connected' || c === 'not_in_manifest') ? 'AccuWeather bağlı değil ya da izin verilmedi. claude.ai\'de Ayarlar › Bağlayıcılar\'dan bağlayabilirsin.' : 'Hava tahmini alınamadı. Yenile\'ye basınca tekrar denenir.';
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
  if (!rt) { $('wBest').innerHTML = polyDone ? empty('GPS kayıtlı koşu bulunamadı; rüzgâr hesabı için rota gerekiyor.') : '<p class="mute">Rotaların yükleniyor…</p>'; return; }
  const pace = typePace(wType), base = {pace, mass: kgOf(), z0: 0.1}, pts0 = decoded(rt.id);
  $('wPace').textContent = (W_TYPES.find(t => t[0] === wType) || [, ''])[1] + ' koşu temposu ' + F(pace) + '/km' + (!A || !(wType === 'thr' && A.mlss) && !COACH.easyZone(A) ? ' (henüz verin az olduğu için genel bir değer).' : wType === 'thr' && A.mlss ? ', en iyi eforlarından hesaplandı.' : COACH.easyZone(A).src==='model' ? ', kendi nabız kayıtlarından hesaplandı.' : ', VDOT değerinden hesaplandı.');
  $('wDir').hidden = $('rKm').closest('.card').hidden = !WX.slots.length;
  if (!WX.slots.length) { $('wBest').innerHTML = '<div class="k">En iyi zaman</div><p>' + esc($('fMsg').textContent || 'Hava tahmini bekleniyor…') + '</p>'; RW = {pts: pts0, res: null}; renderMap(); $('rOut').innerHTML = ''; $('rKm').innerHTML = ''; $('fSlots').innerHTML = ''; return; }
  const ev = slotEval(pts0, base, rt.dist), ch = chooseSlot(ev), i = WX.slots[WX.sel] ? WX.sel : Math.max(0,ch.pick), s = WX.slots[i], e = ev[i];
  const dir = wDir || e.best, res = dir === 'rev' ? e.b : e.a, pts = dir === 'rev' ? pts0.slice().reverse() : pts0;
  for (const b of $('wDir').querySelectorAll('button')) { b.setAttribute('aria-pressed', b.dataset.k === dir); b.querySelector('small').textContent = sgn((b.dataset.k === 'rev' ? e.b : e.a).delta); }
  RW = {pts, res, par: {...base, windFrom: s.dir, u10: s.kmh / 3.6, T: s.temp}};
  // üst kart: karar
  const habTxt = ch.hh.txt ? 'Genelde ' + ch.hh.txt + ' arası koşuyorsun' : '';
  const other = e.best === 'rev' ? e.a : e.b, gain = other.delta - Math.min(e.a.delta, e.b.delta);
  $('wBest').innerHTML = '<div class="k">' + (WX.sel == null ? (ch.pick<0 ? 'Uygun saat yok, örnek olarak' : 'Rüzgâra göre önerilen saat') : 'Seçtiğin saat') + ', ' + esc(WX.place || '') + '</div><div class="n">' + esc(hourLab(s)) + '</div>' +
    (ch.pick<0 && WX.sel==null ? '<p>Yağış olasılığı %40\'ın altında olan bir saat bulunamadı ya da tahmin eskidi. Aşağıdaki değerlere yalnız fikir vermesi için bak.</p>' : '<p>'+(gain>=5?(e.best==='rev'?'Ters yön':'Normal yön')+'de koşarsan öbür yöne göre yaklaşık '+Math.round(gain)+' saniye kazanırsın.':'Rotayı hangi yönde koştuğun süreni pek değiştirmez.')+'</p>')+
    '<div class="chips"><span>Rüzgâr ' + yonden(s.dir) + ' ' + Math.round(s.kmh) + ' km/sa</span><span>' + Math.round(s.temp) + '°, hissedilen ' + Math.round(s.feel) + '°</span><span>Yağış olasılığı ' + (Number.isFinite(s.rain)?'%'+Math.round(s.rain):'bilinmiyor') + '</span><span>' + (Math.round(e.d) ? 'Rüzgâr ' + COACH.durS(Math.max(5, Math.abs(e.d))) + (e.d > 0 ? ' kaybettirir' : ' kazandırır') : 'Rüzgâr süreni değiştirmez') + '</span></div>' +
    (ch.pick>=0 && WX.sel == null && habTxt ? '<p class="why">' + habTxt + (ch.hab ? '; bu saatlerin içinden rüzgârın seni en az yavaşlatacağı saat seçildi.' : '. O saatler için uygun bir tahmin yok; bu yüzden bütün saatlerin en iyisi seçildi.') + '</p>' : '');
  // saat dilimleri
  $('fSlots').innerHTML = WX.slots.map((x, k) => '<button type="button" class="slot" data-i="' + k + '" aria-pressed="' + (k === i) + '"><span class="mute">' + esc(slotDay(x)) + '</span><b>' + esc(x.lab) + '</b><svg viewBox="-13 -13 26 26"><g transform="rotate(' + (x.dir + 180) + ')"><path d="M0,9 L0,-8 M-5,-3 L0,-9 L5,-3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></g></svg><span>' + Math.round(x.kmh) + ' km/sa</span><span>' + Math.round(x.temp) + '°</span><span class="ef ' + (ev[k].d > 0 ? 'bad' : 'ok') + '">' + sgn(ev[k].d) + '</span><span class="mute">yağış %' + (Number.isFinite(x.rain)?Math.round(x.rain):'–') + '</span>' + (k === ch.pick ? '<span class="best">Önerilen</span>' : ch.hh.has(new Date(x.t).getHours()) && !x.coarse ? '<span class="mute">alışık saat</span>' : '') + '</button>').join('');
  // sonuç
  let h1 = 0, h2 = 0, acc = 0; for (const g of RM.pieces(res.segs,res.dist/2)) { g.i===0 ? h1 += g.head * g.len : h2 += g.head * g.len; acc += g.len; }
  const v = 1000 / pace, effV = res.segs.reduce((t, g) => t + RM.effortEquivalent(v, g.head, base.mass, s.temp) * g.len, 0) / res.dist;
  const hr = A && A.regT ? A.regT.a + A.regT.b * effV + A.regT.c * s.temp : A && A.reg ? A.reg.a + A.reg.b * effV : null, zone = hr && A ? RM.hrZones(A.lthr).find(z => hr <= z.hi + 0.5) : null;
  const ref = st.runs.find(r => r.id === rt.id), refP = A && A.perf[rt.id], refHr = refP && (refP.hr0 || refP.hr), tn = (W_TYPES.find(t => t[0] === wType) || [, ''])[1];
  const basis = more('Neye göre hesaplandı?', '<dl class="basis">' +
    '<dt>Rota</dt><dd>' + num(rt.dist / 1000, 2) + ' km. Bu rotayı ' + rt.n + ' kez koştun' + (dir === 'rev' ? '; hesap ters yöne göre' : '') + '. Haritadaki çizgi en son koşundan alındı: ' + esc(new Date(rt.t).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'})) + (ref && ref.name ? ', "' + esc(ref.name) + '"' : '') + '.</dd>' +
    '<dt>Tempo</dt><dd><b>' + F(pace) + '/km</b>. ' + esc(paceBasis(wType)) + ' Koşu türü, ' + (S.ekip ? 'Kheiron\'un' : 'antrenörün') + ' bugünkü önerisine göre seçili gelir; üstteki düğmelerden değiştirebilirsin.</dd>' +
    '<dt>Hava</dt><dd>' + esc(hourLab(s)) + ' için tahmin: rüzgâr ' + yonden(s.dir) + ' ' + Math.round(s.kmh) + ' km/sa, sıcaklık ' + Math.round(s.temp) + '°. Rüzgârın etkisi kilona göre değişir; hesapta ' + num(kgOf(), kgOf() % 1 ? 1 : 0) + ' kg kullanıldı.</dd>' +
    (ref ? '<dt>Son koşun</dt><dd>Bu rotadaki son koşunun süresi ' + fmtT(ref.time) + ' (' + F(ref.time / ref.dist * 1000) + '/km' + (refHr ? ', nabız ' + Math.round(refHr) : '') + ').</dd>' : '') + '</dl>');
  $('rOut').innerHTML = '<h3 data-ik="saat">Bu havada tahmini süren</h3><p class="sub">' + num(res.dist / 1000, 2) + ' km. Durgun havada ' + F(pace) + '/km koşacağın eforla.</p><div class="big">' + fmtT(res.windy) + '</div>' +
    '<div class="chips"><span>Rüzgârsız havada ' + fmtT(res.still) + '</span><span style="color:' + (res.delta > 0 ? 'var(--bad)' : 'var(--good)') + '">Rüzgârın etkisi ' + sgn(res.delta) + '</span>' + (hr ? '<span>Beklenen nabız ' + Math.round(hr) + '</span>' : '') + '</div>' +
    (S.ekip ? '<div class="ebk">' + ekBol('hoca', '<p>' + esc(N('hoca', Math.abs(h1 - h2) < res.dist * 0.3 ? 'hava.dengeli' : h1 > h2 ? 'hava.basta' : 'hava.sonda') + (s.gust > s.kmh * 1.6 && s.gust > 30 ? ' ' + N('hoca', 'hava.esinti', {g: Math.round(s.gust)}) : '')) + '</p>') + '</div>' : '<div class="cn">' + cn((Math.abs(h1 - h2) < res.dist * 0.3 ? 'Rüzgâr rotaya dengeli dağılıyor; tempoyu nabza göre ayarla.' : h1 > h2 ? 'Karşı rüzgâr ilk yarıda: taze bacaklarla gir, dönüşte arka rüzgârla hızlan.' : 'Karşı rüzgâr ikinci yarıda: ilk yarıda tempoyu biraz düşük tutup enerji sakla.') + (s.gust > s.kmh * 1.6 && s.gust > 30 ? ' Ani esintilerde rüzgâr ' + Math.round(s.gust) + ' km/sa olabilir.' : '')) + '</div>') +
    more('Ayrıntı', '<p>Yere yakın rüzgâr daha zayıftır: senin boyunda yaklaşık ' + num(res.w2 * 3.6) + ' km/sa. Rotanın %' + Math.round(res.headShare * 100) + '\'' + COACH.sfx(Math.round(res.headShare * 100)) + ' karşı rüzgârlı.</p>' +
    '<p>' + F(pace) + '/km\'yi sabit tutarsan harcadığın efor, rüzgârsız havada <b>' + F(1000 / effV) + '/km</b> koşmakla aynı olur' + (hr ? '; nabzının ortalama <b>' + Math.round(hr) + '</b>' + (zone ? ' (' + esc(zone.name) + ')' : '') + ' olması beklenir.' : '.') + '</p>') + basis;
  if (S.ekip) ekOyna($('rOut'));
  const km = []; let d0 = 0;
  for (const g of RM.pieces(res.segs,1000)) { const k = g.i; (km[k] ||= {h: 0, l: 0, dt: 0}); km[k].h += g.head * g.len; km[k].l += g.len; km[k].dt += g.dt; d0 += g.len; }
  $('rKm').innerHTML = '<tr><th>Km</th><th class="r">Karşı rüzgâr</th><th class="r">Fark</th><th class="r">Tempo</th></tr>' + km.map((k, n) => '<tr><td>' + (n + 1) + '</td><td class="r">' + num(k.h / k.l * 3.6, 1) + ' km/sa</td><td class="r" style="color:' + (Math.round(k.dt) ? k.dt > 0 ? 'var(--bad)' : 'var(--good)' : 'var(--ink-2)') + '">' + sgnN(k.dt) + ' sn</td><td class="r">' + F((k.l / v + k.dt) / k.l * 1000) + '</td></tr>').join('');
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
const listeGel = () => { const L = $('runList'); if (L.hidden || GORU.liste === L._imza) return; GORU.liste = L._imza; sirala(L.querySelectorAll('.run')); };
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
  $('runList').innerHTML = h; $('runList')._imza = listF + ' ' + all[0]?.r.id; if (!$('kosular').hidden) listeGel();
  const mb = $('more'); if (mb) mb.onclick = () => { listN += 60; renderKosular(); };
  $('listSeg').onclick = e => { const b = e.target.closest('button'); if (b) { listF = b.dataset.k; listN = 40; renderKosular(); } };
  // yıl çubuğunda bir aya dokununca o aya iner; ay henüz listede değilse önce liste uzar
  for (const el of document.querySelectorAll('.ybar')) el.onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; const at = all.findLastIndex(x => x.y + '-' + x.m === b.dataset.m) + 1; if (at > listN) { listN = at; renderKosular(); } $('ay-' + b.dataset.m).scrollIntoView({block: 'start', behavior: reduce ? 'auto' : 'smooth'}); };
}
const SCACHE = new Map();
const INSAD = {'Tür': 'Koşunun türü', 'Seri': 'Aynı türdeki koşuların', 'Bölge': 'Nabız bölgeleri', 'Olay': 'Nabız sıçraması', 'Bant': 'Göğüs bandı', 'Temiz': 'Hesaplara etkisi', 'Öncesi': 'Koşudan önce', 'Kayma': 'Nabız kayması', 'Kıyas': 'Karşılaştırma', 'Km': 'Kilometreler', 'Adım': 'Adım frekansı', 'Kadans': 'Bu tempoda adımın', 'Verim': 'Verimlilik', 'Güç': 'Koşu gücü', 'Model beklentisi': 'Aynı tempoda nabzın', 'Model': 'Aynı tempoda nabzın', 'Stat': 'Karakter puanın', 'Hacim': 'Haftalık kilometre', 'VDOT': 'Bu eforun değeri', 'Yük': 'Antrenman yükü'}; // koşu raporundaki konu anahtarlarının ekrandaki adı
const insRow = x => '<div class="ins"><b>' + esc(INSAD[x.k] || x.k) + '</b><p>' + esc(x.kt || x.t) + '</p></div>';
// Diğer bulgular: yeni düzende her bulgu konunun antrenöründen, aynı antrenörünkiler bir arada
const bulgu = L => S.ekip ? [...new Set(L.map(x => x.kim || 'gelisim'))].map(k => ekBol(k, L.filter(x => (x.kim || 'gelisim') === k).map(insRow).join(''))).join('') : L.map(insRow).join('');
const runTitle = c => c.k === 'race' ? 'Yarış eforu' : COACH.krun(c);
// Bu koşuda giyilen ayakkabı: hiç ayakkabı yoksa görünmez
function rdAyk(r) { const Y = ayakAl(), g = Y.of(r), L = Y.L.filter(x => !x.retired || x.id === g); return L.length ? '<div class="form" style="margin-top:24px"><label>Bu koşudaki ayakkabın<select id="rdAyk"><option value="">Seçilmedi</option>' + L.map(x => '<option value="' + esc(x.id) + '"' + (x.id === g ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label></div>' : ''; }
async function renderRun(id) {
  const r = st.runs.find(x => x.id === id), box = $('runDet');
  if (!r || !A) { box.innerHTML = '<a class="back" href="#kosular">‹ Koşular</a><p class="mute">Koşu bulunamadı.</p>'; return; }
  const d = new Date(r.t), p = st.perf[r.id], c0 = COACH.classify(r, A);
  const at = st.runs.indexOf(r), nav = (x, t, p) => x ? '<a class="icon" href="#kosu/' + esc(x.id) + '" aria-label="' + t + '"><svg viewBox="0 0 24 24"><path d="' + p + '"/></svg></a>' : '<span class="icon off"><svg viewBox="0 0 24 24"><path d="' + p + '"/></svg></span>';
  box.innerHTML = '<div class="rnav"><a class="back" href="#kosular">‹ Koşular</a>' + nav(st.runs[at + 1], 'Önceki koşu', 'm15 5-7 7 7 7') + nav(st.runs[at - 1], 'Sonraki koşu', 'm9 5 7 7-7 7') + '<button type="button" class="icon" id="rdShare" aria-label="Paylaşım kartı"><svg viewBox="0 0 24 24"><path d="M12 15V3M7 8l5-5 5 5M5 13v8h14v-8"/></svg></button></div><div class="fade"><div class="gun">' + esc(d.toLocaleDateString('tr-TR', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}) + ', ' + d.toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})) + '</div><h1 id="rdTitle">' + esc(runTitle(c0.k)) + '</h1>' +
    '<div class="vitals six">' + [[num(r.dist / 1000, 2), 'km'], [fmtT(r.time), 'süre'], [F(r.time / r.dist * 1000), '/km'], [hOf(r) ? Math.round(hOf(r)) : '–', 'ort. nabız'], [r.cad ? Math.round(r.cad) : '–', 'adım/dk'], [r.elev != null ? Math.round(r.elev) + ' m' : '–', 'tırmanış']].map(([v, l]) => '<div><div class="n">' + esc(v) + '</div><span>' + l + '</span></div>').join('') + '</div>' + (x => x ? '<p class="sub">Bu koşu ' + xpSay(x) + '</p>' : '')(LV.rows.find(x => x.r.id === id)) +
    '<div class="card"><h3 data-ik="soz">' + (S.ekip ? 'Koşunun yorumu' : 'Antrenör yorumu') + '</h3><div id="rdRep"><p class="mute">Koşunun saniye saniye kaydı alınıyor…</p></div></div>' +
    '<div class="card" id="rdIv" hidden></div><div class="card" id="rdRek" hidden></div>' +
    '<div class="card"><div class="mapbox"><svg class="map" id="rdMap" role="img" aria-label="Nabız bölgesine göre renklendirilmiş rota"></svg></div><div class="legend" id="rdLeg"></div></div>' +
    '<div class="card" id="rdKay" hidden></div><div class="card" id="rdPir" hidden></div>' +
    '<div class="card" id="rdRev" hidden><h3 data-ik="goz">Koşu incelemesi</h3><div id="rdRevB"></div><svg class="ch" id="rdDrift" hidden></svg><div id="rdRevC"></div></div>' +
    '<div class="card"><h3 data-ik="atim">Tempo, nabız ve yükselti</h3><p class="sub">Grafiğe dokunduğun ya da parmağını gezdirdiğin yerin tempo, nabız ve yükselti değeri yazar.</p><svg class="ch tall" id="rdTrace"></svg><div id="rdBol" data-noswipe></div></div><div class="card" id="rdOlc" hidden></div>' +
    '<div class="card" id="rdGuc" hidden></div><div class="card"><h3 data-ik="basamak">Nabız bölgelerinde süre</h3><div class="split" id="rdZbar"></div><div id="rdZ"></div></div>' +
    '<div class="card"><h3 data-ik="yol">Kilometreler</h3><table id="rdKm" class="nums"></table></div>' +
    '<div class="card" id="rdSeri" hidden></div>' +
    '<div class="card" id="rdSame" hidden><h3 data-ik="don">Aynı rotada</h3><p class="mute" id="rdSameTxt"></p><svg class="ch" id="rdSameCh"></svg><div class="scroll"><table id="rdSameT"></table></div></div>' +
    (r.ham && r.ham.k && Math.abs(r.dist - r.ham.dist) >= 10 ? '<p class="mute" style="margin-top:24px">Saatin ' + num(r.ham.dist / 1000, 2) + ' km ölçtü. Aynı yoldan geçen öteki koşularınla karşılaştırınca ' + num(r.dist / 1000, 2) + ' km çıkıyor; tempo ve rekorlar buna göre.</p>' : '') +
    (w => w ? '<p class="mute" style="margin-top:24px">Koştuğun saatte hava: ' + esc(w) + '.</p>' : '')(r.wx ? [Number.isFinite(r.wx.temperature) ? Math.round(r.wx.temperature) + ' °C' : null, RM.compassDeg(r.wx.wind_direction) != null && Number.isFinite(r.wx.wind_speed) ? yonden(RM.compassDeg(r.wx.wind_direction)) + ' ' + Math.round(r.wx.wind_speed * 3.6) + ' km/sa rüzgâr' : null, Number.isFinite(r.wx.humidity) ? 'nem %' + r.wx.humidity : null, r.wx.precip >= 0.1 ? 'koşu sırasında ' + num(r.wx.precip, 1) + ' mm yağış' : r.wx.rain12 >= 0.5 ? 'koşudan önceki 12 saatte ' + num(r.wx.rain12, 1) + ' mm yağış' : null].filter(Boolean).join(', ') : '') + rdAyk(r) + '</div>';
  $('rdShare').onclick = () => runCard(r); sayilar(box, 'k' + id); if ($('rdAyk')) $('rdAyk').onchange = e => { const R = S.aykR = {...S.aykR}; delete R[id]; if ((ayakAl().of(r) || '') !== e.target.value) R[id] = e.target.value; aykKaydet(); };
  scrollTo(0, 0);
  let s = SCACHE.get(id);
  if (!s && src) { try { s = await src.streams(id); SCACHE.set(id, s); if(SCACHE.size>6)SCACHE.delete(SCACHE.keys().next().value); } catch (e) { s = null; } }
  if (s && A && st.perf[id] && !DATA.decCur(st.dec[id], COACH.kisi(A))) { st.dec[id] = DATA.decOf(RM, s, r, A.reg && A.reg.b, RM.hrZones(A.lthr)[1].hi, COACH.kisi(A)); DATA.save(st); } // olay özeti: bir sonraki hesapta modele girer
  if (location.hash !== '#kosu/' + id) return;
  const pts = s && s.location && s.location.length > 2 ? s.location : decoded(id);
  let wind = null;
  if (r.wx && pts && Number.isFinite(r.wx.wind_speed) && RM.compassDeg(r.wx.wind_direction) != null) {
    const w = RM.windRoute(RM.scaledPath(pts,r.dist), {windFrom: RM.compassDeg(r.wx.wind_direction), u10: r.wx.wind_speed, T: Number.isFinite(r.wx.temperature) ? r.wx.temperature : 15, pace: r.time / r.dist * 1000, mass: kgOf(), z0: 0.1});
    wind = {delta: w.delta, kmh: r.wx.wind_speed * 3.6, dirTr: yonden(RM.compassDeg(r.wx.wind_direction))};
  }
  const rep = COACH.runReport(r, s || {}, A, {wind, kg: kgOf()});
  $('rdTitle').textContent = rep.part ? (rep.part.after ? 'Antrenmanın devamı' : 'Antrenmanın ilk kaydı') : runTitle(rep.kind);
  $('rdRep').innerHTML = (s ? '' : '<p class="mute">Koşunun ayrıntılı kaydı alınamadı. Bu yorum yalnız mesafe, süre ve ortalama nabza dayanıyor.' + (String(r.id)[0] === 'd' ? ' Koşunun dosyasını yeniden eklersen ayrıntısı da gelir.' : '') + '</p>') + (S.ekip ? '<details class="cn ekn" open>' + ekBas('gelisim') + '<div class="mc">' : '<div class="cn ses">') + (lead => rep.lead.length >= 3 ? '<ul class="lead">' + rep.lead.map(x => '<li>' + esc(x.t) + '</li>').join('') + '</ul>' : '<p class="lead">' + esc(lead) + '</p>')(COACH.runNote(rep, r)) + (S.ekip ? '</div></details>' : '</div>') + (rest => rest.length ? more('Diğer bulgular (' + rest.length + ')', bulgu(rest)) : '')(rep.items.filter(i => !rep.lead.includes(i) && i.k !== 'Kayma').slice(0, 12));
  $('rdRep').insertAdjacentHTML('beforeend',kJournal(r)+(!s&&src?'<button type="button" id="retryStream">Ayrıntılı kaydı yeniden iste</button>':''));
  if (S.ekip) ekOyna($('rdRep'));
  if($('retryStream'))$('retryStream').onclick=()=>{SCACHE.delete(id);renderRun(id)};
  RD = {s, pts, rep, r}; drawRun(); sameRoute(r); runReview(r, s, rep); runRekor(r); runGuc(r, rep); runOlcu(r); runSeri(r); runBolum();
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
  g.textBaseline = 'alphabetic'; g.fillStyle = c('ink'); yaz(108, 560); g.fillText(runTitle(kindOf(r)), M, 1560, W - 2 * M);
  g.fillStyle = c('ink-2'); yaz(38, 440); g.fillText(new Date(r.t).toLocaleDateString('tr-TR', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}), M, 1622);
  cells.forEach(([v, l], i) => { g.fillStyle = c('ink'); yaz(76, 500); g.fillText(v, M + cw * i, 1752, cw - 24); g.fillStyle = c('ink-2'); yaz(36, 440); g.fillText(l, M + cw * i, 1802); });
  yaz(30, 440); g.fillText('K.A.U · Koşu Analiz Uygulaması', M, H - 52);
  const go = $('rcGo'); if (!go) return; go.disabled = false;
  go.onclick = async () => { go.disabled = true; try { const b = await new Promise(ok => cv.toBlob(ok, 'image/png')); await shareFile(new Uint8Array(await b.arrayBuffer()), 'kau-kosu-' + new Date(r.t).toLocaleDateString('sv-SE') + '.png', 'image/png', 'Koşum'); } catch (e) { if (!/cancel|abort/i.test((e && (e.name + e.message)) || '')) $('rcSt').textContent = 'Paylaşılamadı: ' + ((e && e.message) || e); } finally { go.disabled = false; } };
}
let RD = null, polyDone = false;
// Nabız kayması kartı: ikinci yarıdaki artış sebeplerine ayrılır, çubuklar uç uca eklenir. Yorum yukarıda söylendiyse burada yinelenmez
function kaymaCard(D, rep, r) {
  const box = $('rdKay'); if (!box) return; box.hidden = !D; if (!D) return;
  const soz = t => S.ekip ? '<div class="rdk">' + ekBol('gelisim', '<p>' + esc(t) + '</p>') + '</div>' : '<p>' + esc(t) + '</p>', bas = '<h3 data-ik="atim">Nabız kayması ' + inf('drift') + '</h3>';
  if (D.x) { box.innerHTML = bas + soz(S.ekip ? COACH.N({now: r.t}, 'gelisim', 'uzun.kosu.not') : 'İki yarının temposu birbirinden çok farklı olduğu için ölçülemedi. Kıyas için daha eşit tempolu bir koşu gerekir.'); if (S.ekip) ekOyna(box); return; }
  const Y = [['Tempo', D.tempo, '--data'], ['Yokuş', D.yokus, '--z1'], ...(D.ruzgar == null ? [] : [['Rüzgâr', D.ruzgar, '--z3', D.ruzgarHam]]), ...(D.sicak == null ? [] : [['Sıcak', D.sicak, '--z4']]), ['Geri kalan', D.kalan, '--hr']];
  let x = 0; const P = Y.map(([n, v, r, ham]) => { const a = x, uc = ham != null && Math.abs(ham) > Math.abs(v) && ham * v >= 0 && Math.abs(ham) >= 1 ? a + ham : null; x += v; return {n, v, r, a, b: x, uc}; });
  const lo = Math.min(0, ...P.map(p => Math.min(p.b, p.uc ?? 0))), hi = Math.max(lo + 8, ...P.map(p => Math.max(p.b, p.uc ?? 0))), X = v => (v - lo) / (hi - lo) * 100, kut = (a, b, c) => '<i class="' + c + '" style="left:' + X(Math.min(a, b)).toFixed(1) + '%;width:' + (X(Math.max(a, b)) - X(Math.min(a, b))).toFixed(1) + '%"></i>';
  const yaz = (v0, v1, t) => X(v1) < 62 ? '<small style="left:calc(' + X(v1).toFixed(1) + '% + 9px)">' + t + '</small>' : '<small style="right:calc(' + (100 - X(v0)).toFixed(1) + '% + 9px)">' + t + '</small>';
  const sat = P.map((p, i) => { const az = Math.abs(p.v) < 1 && p.uc == null, a = Math.min(p.a, p.b, p.uc ?? p.a), b = Math.max(p.a, p.b, p.uc ?? p.a);
    return '<div class="kys' + (az ? ' az' : '') + '" style="--k:var(' + p.r + ')"><span>' + p.n + '</span><div>' + (az ? '<i class="nk" style="left:' + X(p.b).toFixed(1) + '%"></i>' + yaz(p.b, p.b, 'payı yok') : (p.uc != null ? kut(p.a, p.uc, 'sl') : '') + kut(p.a, p.b, '') + (p.uc != null ? yaz(a, b, 'en çok bu kadar') : '')) + (i < P.length - 1 ? '<u style="left:' + X(p.b).toFixed(1) + '%"></u>' : '') + '</div></div>'; }).join('');
  const it = rep.items.find(i => i.k === 'Kayma'), sicak = D.T >= KAYMA.SICAK && KAYMA.seviye(D) > 0, pos = RM.clamp(D.p / .086 * 100, 2, 98);
  box.innerHTML = bas + '<p class="sub">' + (D.artis >= 1 ? 'İkinci yarıda nabzın neden yükseldi?' : D.artis <= -1 ? 'İkinci yarıda nabzın neden düştü?' : 'İkinci yarıda nabzın neredeyse aynı kaldı.') + '</p><div class="kyc">' + sat + '</div>' +
    (sicak ? '<p class="sub" style="margin-top:14px">Hava ' + Math.round(D.T) + ' dereceydi. Bu sıcakta tek koşudan karar çıkmaz, ölçek bu yüzden yok.</p>' : '<div class="kyo" role="img" aria-label="' + ['Bu süreyi rahat taşıdın', 'Bu süre seni biraz zorladı', 'Bu süre seni zorladı'][KAYMA.seviye(D)] + '"><i></i><i></i><i></i><b style="left:' + pos.toFixed(1) + '%"></b></div><div class="kyu"><span>rahat taşıdın</span><span>zorladı</span></div>') + (it && !rep.lead.includes(it) ? soz(it.t) : '');
  if (S.ekip) ekOyna(box);
}
// Bu koşu neyi çalıştırdı: piramidin katları, bu koşunun doldurduğu kadar
function pirCard(G, r) {
  const box = $('rdPir'); if (!box) return; box.hidden = !G; if (!G) return; const dk = x => x >= .45 ? Math.max(1, Math.round(x)) + ' dk' : 'yok', t = S.ekip ? COACH.N({now: r.t}, 'gelisim', 'kosu.calistirdi', {}, G.main) : ['Bu koşu en çok aerobik tabanını geliştirir: uzun süre yorulmadan koşmanı sağlayan kısım.', 'Bu koşu en çok eşiğini geliştirir: sert bir tempoyu daha uzun süre taşırsın.', 'Bu koşu en çok aerobik tavanını geliştirir: kalbinin taşıyabildiği en yüksek hız büyür.', 'Bu koşu en çok yüksek hızdaki gücünü geliştirir.'][G.main];
  box.innerHTML = '<h3 data-ik="piramit">Bu koşu neyi çalıştırdı ' + inf('pir') + '</h3><div class="pirm"><canvas class="teb" role="img" aria-label="Katların bu koşuda ne kadar dolduğunu gösteren küçük üçgen"></canvas><dl>' + PIRAMIT.KAT.map((n, i) => '<div' + (G.min[i] >= .45 ? '' : ' class="az"') + '><dt>' + n + '</dt><dd>' + dk(G.min[i]) + '</dd></div>').reverse().join('') + '</dl></div>' + (S.ekip ? '<div class="rdk">' + ekBol('gelisim', '<p>' + esc(t) + '</p>') + '</div>' : '<p>' + esc(t) + '</p>');
  tebesir(box.querySelector('canvas'), 132, 126, r => TEBESIR.kucuk({cx: 66, y0: 118, B: 118, H: 108, dolu: G.dolu, renk: r})); if (S.ekip) ekOyna(box);
}
// 5.4 Koşu incelemesi kartı: tekrarlar, plana uyum, benzer koşular, sonraki koşu. Kayma ve çalıştırdığı katlar kendi kartlarında
function runReview(r, s, rep) {
  const w = COACH.lastRun(A)?.id === r.id ? COACH.coach(A) : null, nx = w ? (w.kind === 'done' ? w.tomorrow : w) : null;
  const V = COACH.runReview(r, s || {}, rep, A, {adv: LS.get('kl.cm', {}).adv, next: nx && {type: nx.type, text: nx.text}}), h = [], c = [], hk = S.ekip ? [] : h;
  if (V.iv) ivCard(V.iv);
  kaymaCard(V.drift, rep, r); pirCard(V.gain, r);
  const yn = !!S.ekip, Nk = (kim, k, d, i) => esc(COACH.N(A, kim, k, d, i));
  if (V.plan && yn) hk.push('<p>' + (V.plan.say ? '<b>Plana uyum:</b> ' + esc(V.plan.say) : Nk('hoca', 'uyum.rapor', {tur: V.plan.said, tur2: V.plan.did}, V.plan.ok == null ? 2 : V.plan.ok ? 0 : 1).replace(/^Plana uyum:/, '<b>$&</b>') + (V.plan.more ? ' ' + esc(V.plan.more) : '')) + '</p>');
  else if (V.plan) h.push(V.plan.say ? '<p><b>Plana uyum:</b> ' + esc(V.plan.say) + '</p>' : '<p><b>Plana uyum:</b> o günün önerisi ' + esc(V.plan.said) + ' idi; ' + (V.plan.ok == null ? 'nabız kaydı olmadığı için uyup uymadığın belli değil.' : V.plan.ok ? 'öyle yaptın.' : 'sen ' + esc(V.plan.did) + ' yaptın.') + (V.plan.more ? ' ' + esc(V.plan.more) : '') + '</p>');
  const FT = COACH.fuSay(A, LS.get('kl.cm', {}).fu || [], r); // takip: bu koşu bir önerinin sonucu mu, yeni bir öneri mi doğurdu
  if (FT) hk.push('<p><b>Takip:</b> ' + esc(FT.page) + '</p>');
  if (V.km.length >= 2) h.push('<p class="sub">Grafik, kalbinin her atımında kaç metre gittiğini kilometre kilometre gösterir. Çizginin yükseldiği yerde aynı nabızla daha hızlı koşmuşsun.</p>');
  if (V.similar) c.push('<h4 class="mh">Benzer koşular</h4><p>' + (yn ? (t => V.similar.adjusted ? t : t.replace('Tempo farkını düşünce nabzın', 'Nabzın'))(Nk('gelisim', 'kosu.benzer', {n: V.similar.rows.length - 1, m: Math.round(Math.abs(V.similar.d))}, Math.abs(V.similar.d) < 1 ? 0 : V.similar.d < 0 ? 1 : 2)) : 'Mesafesi ve temposu buna yakın ' + (V.similar.rows.length - 1) + ' koşun daha var. ' + (V.similar.adjusted ? 'Tempo farkları hesaba katılınca nabzın' : 'Nabzın') + (Math.abs(V.similar.d) < 1 ? ' o koşulardakiyle aynı.' : ' o koşulardakinden ' + Math.round(Math.abs(V.similar.d)) + ' atım ' + (V.similar.d < 0 ? 'düşük; bu tempo sana daha kolay geldi.' : 'yüksek; bu tempo sana daha zor geldi.'))) + '</p><div class="scroll"><table class="nums"><tr><th>Tarih</th><th class="r">Tempo</th><th class="r">Nabız</th><th class="r">Eşit tempoda</th></tr>' + V.similar.rows.map(x => '<tr' + (x.id === r.id ? ' class="hl"' : '') + '><td>' + dyear(x.t) + '</td><td class="r">' + F(x.pace) + '</td><td class="r">' + Math.round(x.hr) + '</td><td class="r">' + Math.round(x.adj) + '</td></tr>').join('') + '</table></div><svg class="ch" id="rdSim"></svg><p class="sub">Tablonun son satırı bu koşu. "Eşit tempoda" sütunu, öbür koşuları da bu koşunun temposunda koşsaydın nabzının kaç olacağını gösterir; grafikte bu değerler var, büyük nokta bu koşu. Çizgi iniyorsa aynı tempoyu daha düşük nabızla koşuyorsun.</p>');
  const box = $('rdRev'); if (!box) return; box.hidden = !(h.length || c.length);
  // yeni düzende plana uyum, takip ve sonraki koşu Kheiron'un; koşunun kendisi Atalanta'nın bölümünde
  const son = V.next ? '<p><b>Sonraki koşu:</b> ' + esc(V.next.type) + '. ' + esc(V.next.text) + '</p>' : '';
  if (yn) { const K = hk.concat(son || []); $('rdRevB').innerHTML = (K.length ? ekBol('hoca', K.join('')) : '') + (h.length || c.length ? ekBol('gelisim', h.join('')) : ''); $('rdRevC').innerHTML = c.join(''); box.hidden = !(K.length || h.length || c.length); for (const x of box.querySelectorAll('.ebl')) ekOyna(x); }
  else { $('rdRevB').innerHTML = h.join(''); $('rdRevC').innerHTML = c.join('') + son; box.hidden = !(h.length || c.length || son); } bars(box);
  if (V.similar) chart('rdSim', V.similar.rows.map(x => ({x: x.t, y: x.adj})), {dots: true, hl: r.t, xf: dyear, yf: v => Math.round(v), vf: v => Math.round(v) + ' atım'}); // benzer koşularda aynı tempodaki nabız eğilimi
  // SVG'de .hidden özelliği yok (yalnız HTML öğelerinde): özniteliği açıkça değiştir
  const dr = V.km.length >= 2; $('rdDrift').toggleAttribute('hidden', !dr); if (dr) chart('rdDrift', V.km.map(x => ({x: x.km, y: x.ef})), {dots: true, xa: k => Math.round(k) + '. km', xf: k => k + '. km', yf: v => num(v, 2), vf: v => num(v, 2) + ' m/atım'});
}
// İnterval kartı: kaç tekrar, aralar yürüyüş mü koşu mu, aralarda nabız nereye indi, tekrarlar ne kadar tutarlı
function ivCard(I) {
  const v = I.sum, box = $('rdIv'), KS = {run: 'koşu', walk: 'yürüyüş', stop: 'duruş', mix: 'karışık'};
  const md = new Set(I.recs.map(c => c.mode)), hr = v.lo != null, P = I.past;
  box.innerHTML = '<h3 data-ik="cesit">İnterval ' + inf('iv') + '</h3>' + oz(v.n, 'tekrar', 'Her biri ortalama <b>' + fmtT(v.dur) + '</b> ve <b>' + F(v.p) + '/km</b>. ' + esc(I.say.how)) +
    '<h4 class="mh">' + (hr ? 'Nabzın aralarda ne kadar indi?' : 'Tekrarlar ve aralar') + '</h4><svg class="ch" id="ivNabiz" role="img" aria-label="Tekrarlar, aralar ve nabız"></svg><div class="legend"><span><i class="bn" style="background:var(--data)"></i>tekrar</span>' + (md.has('run') || md.has('mix') ? '<span><i class="bn" style="background:color-mix(in srgb,var(--data) 35%,transparent)"></i>yavaş koşu</span>' : '') + (md.has('walk') || md.has('mix') ? '<span><i class="bn" style="background:color-mix(in srgb,var(--ink-2) 45%,transparent)"></i>yürüyüş</span>' : '') + (hr ? '<span><i style="background:var(--hr)"></i>nabız</span>' : '') + '</div>' + (I.say.low ? '<p>' + esc(I.say.low) + '</p>' : '') +
    '<h4 class="mh">Tekrar tempon</h4><svg class="ch kisa" id="ivTempo" role="img" aria-label="Her tekrarın temposu ve süresi"></svg>' + (I.say.zone || I.above >= 30 ? '<p>' + esc([I.say.zone, I.above >= 30 ? 'Nabzın toplam ' + COACH.durS(I.above) + ' eşik nabzının (' + Math.round(A.lthr) + ') üstünde kaldı.' : ''].filter(Boolean).join(' ')) + '</p>' : '') +
    more('Bütün tekrarlar', '<table class="nums"><tr><th>#</th><th class="r">Metre</th>' + (hr ? '<th class="r">Tepe</th>' : '') + '<th class="r">Ara</th>' + (hr ? '<th class="r">En düşük</th><th class="r">1 dk</th>' : '') + '</tr>' + I.reps.map((x, i) => { const c = I.recs[i]; return '<tr><td>' + (i + 1) + '</td><td class="r">' + Math.round(x.dist) + '</td>' + (hr ? '<td class="r">' + (x.pk || '–') + '</td>' : '') + '<td class="r">' + (c ? fmtT(c.dur) + '<br><small class="mute">' + KS[c.mode] + (c.vRun && c.mode === 'run' ? ' ' + F(1000 / c.vRun) : '') + '</small>' : '') + '</td>' + (hr ? '<td class="r">' + (c && c.lo || '') + '</td><td class="r">' + (c && c.d60 != null ? '−' + Math.max(0, c.d60) : '') + '</td>' : '') + '</tr>'; }).join('') + '</table>' + (hr ? '<p class="sub">Tepe: tekrardaki en yüksek nabız. En düşük: ardından gelen aradaki en düşük nabız. 1 dk: tekrar bittikten bir dakika sonra nabız tepeden kaç atım inmişti.</p>' : '')) +
    (P.rows.length ? more('Önceki interval koşuların (' + P.rows.length + ')', (P.same && P.same.vr && v.vr ? '<p>' + esc('Tekrar süresi buna yakın son interval koşunda (' + dyear(P.same.t) + ') tempon ' + F(P.same.p) + '/km' + (P.same.lo && hr ? ', aralardaki en düşük nabzın ortalama ' + Math.round(P.same.lo) + ' idi; bu kez ' + F(v.p) + '/km ve ' + Math.round(v.lo) + '.' : ' idi; bu kez ' + F(v.p) + '/km.')) + '</p>' : '') + '<table class="nums"><tr><th>Tarih</th><th class="r">Tekrar</th><th class="r">Tempo</th><th class="r">Ara</th><th class="r">En düşük</th></tr>' + P.rows.map(q => '<tr><td><a href="#kosu/' + esc(q.id) + '">' + dyear(q.t) + '</a></td><td class="r">' + q.n + ' × ' + fmtT(q.dur) + '</td><td class="r">' + F(q.p) + '</td><td class="r">' + fmtT(q.rd) + '<br><small class="mute">' + KS[q.md] + '</small></td><td class="r">' + (q.lo ? Math.round(q.lo) : '–') + '</td></tr>').join('') + '</table>') : '') +
    '<p class="sub">İnterval koşusunda nabız sürekli inip çıkar. Bu yüzden bu koşu nabız modelinin, kolay koşu temponun ve eşik nabzının hesabına katılmaz; antrenman yüküne ve en iyi eforlarına sayılır.</p>';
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
  sv.innerHTML = g; ciz(sv, RD.r.id);
  // tekrar başına bir sütun: yükseklik hız (en yavaş ile en hızlı arası büyütülmüş), üstünde tempo, altında süre
  const n = I.reps.length, w = s2.clientWidth / n, h2 = s2.clientHeight, a = Math.min(...I.reps.map(x => x.v)) * .96, z = Math.max(...I.reps.map(x => x.v)), k = Math.ceil(30 / w), bw = Math.min(34, w * .62);
  s2.innerHTML = I.reps.map((x, i) => { const h = (.3 + .7 * (x.v - a) / (z - a)) * (h2 - 44), cx = w * (i + .5), y = h2 - 20 - h; return '<rect x="' + (cx - bw / 2).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3" fill="var(--data)"/>' + (i % k ? '' : '<text class="cv" x="' + cx.toFixed(1) + '" y="' + (y - 7).toFixed(1) + '" text-anchor="middle">' + F(x.dur / x.dist * 1000) + '</text><text x="' + cx.toFixed(1) + '" y="' + (h2 - 4) + '" text-anchor="middle">' + fmtT(x.dur) + '</text>'); }).join('');
}
// Aynı rotadaki koşular: zaman içinde tempo ve aynı tempoda nabız
function sameRoute(r) {
  const key = routeKey(r), same = key ? st.runs.filter(x => routeKey(x) === key) : [], box = $('rdSame');
  if (!box) return; if (same.length < 3) { box.hidden = true; return; }
  box.hidden = false;
  const rank = [...same].sort((a, b) => a.time - b.time).findIndex(x => x.id === r.id) + 1, ef = x => hOf(x) && kindOf(x).k !== 'int' && !kindOf(x).brk ? x.v * 60 / hOf(x) : null; // intervalde ortalama nabız ortalama tempoyla kıyaslanmaz
  const efs = same.map(ef).filter(Boolean), e0 = ef(r), better = e0 ? efs.filter(x => x > e0).length : null;
  $('rdSameTxt').textContent = 'Bu rotayı ' + same.length + ' kez koştun. Bu koşu süre olarak ' + rank + '. sırada' + (e0 && efs.length >= 3 ? '; nabzına göre ne kadar hızlı koştuğuna bakınca ' + (better + 1) + '. sırada.' : '.');
  // Ekip açıkken Atalanta bu koşuyu aynı yoldaki, en az dört hafta önceki, mesafesi ve nabzı yakın son koşuyla karşılaştırır: nabız ayrıysa süre farkı çabadan gelir.
  const eski = S.ekip && e0 && same.filter(x => x.t < r.t - 28 * 864e5 && ef(x) && Math.abs(x.dist / r.dist - 1) < 0.02 && Math.abs(hOf(x) - hOf(r)) <= 5).sort((a, b) => b.t - a.t)[0], sureS = s => Math.round(s / 60) + ' dakika';
  box.querySelector('.ekn')?.remove();
  if (eski) { const h = Math.round(hOf(r)), h0 = Math.round(hOf(eski)), d = r.v / eski.v - 1;
    $('rdSameTxt').insertAdjacentHTML('afterend', ekNot('gelisim', '<p class="lead">' + esc(COACH.N(A, 'gelisim', 'yol.ayni', {tarih: new Date(eski.t).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long', ...(r.t - eski.t > 330 * 864e5 && {year: 'numeric'})}), t0: sureS(eski.time), h0, t1: sureS(r.time), h1: h}) + ' ' + COACH.N(A, 'gelisim', 'yol.sonuc', {}, Math.abs(d) < 0.02 ? 0 : d > 0 ? 1 : 2)) + '</p>')); }
  chart('rdSameCh', same.map(x => ({x: x.t, y: x.time / x.dist * 1000})).reverse(), {dots: true, flip: true, yf: v => F(v), vf: v => F(v) + '/km', hl: r.t});
  $('rdSameT').innerHTML = '<tr><th>Tarih</th><th class="r">Süre</th><th class="r">Tempo</th><th class="r">Nabız</th></tr>' + same.slice(0, 8).map(x => '<tr' + (x.id === r.id ? ' class="hl"' : '') + '><td><a href="#kosu/' + esc(x.id) + '">' + dyear(x.t) + '</a></td><td class="r">' + fmtT(x.time) + '</td><td class="r">' + F(x.time / x.dist * 1000) + '</td><td class="r">' + (hOf(x) ? Math.round(hOf(x)) : '–') + '</td></tr>').join('');
}

// Rekorlar: koşunun içindeki her mesafenin bütün koşular arasındaki yeri
const ilkBuyuk = t => t[0].toLocaleUpperCase('tr') + t.slice(1);
function runRekor(r) {
  const box = $('rdRek'), L = INCELEME.rekorlar(A.runs, A.perf, r); if (!box) return; if (!L.length) { box.hidden = true; return; }
  const b = INCELEME.onde(L), ad = k => INCELEME.AD[k];
  box.innerHTML = '<h3 data-ik="kupa">Rekorlarına göre ' + inf('rekor') + '</h3>' + (b && b.sira > 10 ? '<p>Bu koşuda rekorlarına yaklaşan bir süre yok.</p>' : b ? oz(b.sira + '.', '', (b.sira === 1 ? '<b>' + ilkBuyuk(ad(b.k)) + '</b> rekorun bu koşuda: <b>' + fmtT(b.s) + '</b>.' + (b.en ? ' Ondan sonraki en iyi süren ' + fmtT(b.en.s) + '.' : '') : 'En hızlı ' + b.sira + '. <b>' + INCELEME.senin(b.k) + '</b>: <b>' + fmtT(b.s) + '</b>. Rekorun ' + fmtT(b.en.s) + ', ' + dyear(b.en.t) + '.')) : '') +
    '<table class="nums"><tr><th>Mesafe</th><th>Süre</th><th class="r">Sıra</th><th class="r">Rekora</th></tr>' + L.map(x => '<tr' + (x.sira === 1 && x.n > 1 ? ' class="hl"' : '') + '><td>' + esc(ilkBuyuk(ad(x.k))) + (x.o && x.sira > 1 ? '<br><small class="mute">o gün rekordu</small>' : '') + '</td><td><div class="pbar"><b>' + fmtT(x.s) + '</b><i style="width:' + Math.max(4, x.en ? 100 - Math.max(0, x.fark) / x.en.s * 250 : 100).toFixed(0) + '%;background:var(--' + (x.sira === 1 && x.n > 1 ? 'brand' : 'data') + ')"></i></div></td><td class="r">' + (x.n > 1 ? x.sira + '. <small class="mute">/ ' + x.n + '</small>' : 'ilk') + '</td><td class="r">' + (x.sira === 1 ? x.n > 1 ? 'rekor' : '–' : '<a href="#kosu/' + esc(x.en.id) + '">+' + fmtT(x.fark) + '</a>') + '</td></tr>').join('') + '</table>' +
    '<p class="sub">Sürenin altındaki çizgi dolduğunda rekorundasın. Sıra, içinde bu mesafe geçen bütün koşuların arasındaki yerin. Son sütun rekorunun ne kadar gerisinde kaldığını gösterir; dokununca rekor koşun açılır.</p>';
  box.hidden = false;
}
// Bir değerin anlamı, iki ortak parça. basamak(): renkli basamaklar, üstünde oku; x: kaçıncı basamağın neresi (2,5 = üçüncünün ortası)
const basamak = (x, B, ad) => '<div class="dbs" role="img" aria-label="' + esc(ad) + '"><i style="left:' + f1(Math.max(.02, Math.min(B.length - .02, x)) / B.length * 100) + '%"></i>' + B.map((b, j) => '<div' + (b.cls || j === Math.min(B.length - 1, Math.floor(x)) ? ' class="' + [b.cls, j === Math.min(B.length - 1, Math.floor(x)) && 'now'].filter(Boolean).join(' ') + '"' : '') + (b.c ? ' style="color:' + b.c + '"' : '') + '><b>' + b.b + '</b>' + [].concat(b.s || '').map(t => '<span>' + t + '</span>').join('') + '</div>').join('') + '</div>';
const yerBul = (v, T) => { let i = 0; while (i < T.length - 2 && v >= T[i + 1]) i++; return i + Math.max(0, Math.min(1, (v - T[i]) / (T[i + 1] - T[i]))); }; // T: basamak sınırları, ilki ve sonuncusu ölçeğin ucu
// serit(): önceki koşular soluk nokta, olağan aralık (ortadaki yarısı) kalın çizgi, bu koşu parlak nokta
const serit = (v, L, f, sol, sag) => { const o = [...L].sort((a, b) => a - b), a = Math.min(v, o[0]), k = Math.max(v, o.at(-1)) - a || 1, X = y => f1(3 + (y - a) / k * 94), q = p => o[Math.round((o.length - 1) * p)];
  return '<div class="srt" role="img" aria-label="' + esc('Bu koşu ' + f(v) + ', önceki ' + L.length + ' koşu ' + f(o[0]) + ' ile ' + f(o.at(-1)) + ' arasında') + '"><s style="left:' + X(q(.25)) + '%;width:' + f1(X(q(.75)) - X(q(.25))) + '%"></s>' + o.map(y => '<i style="left:' + X(y) + '%"></i>').join('') + '<b style="left:' + X(v) + '%"></b></div><div class="zax"><span>' + f(a) + ' · ' + sol + '</span><span>' + sag + ' · ' + f(a + k) + '</span></div>'; };
// VDOT'un anlamı: her on puanda 5K kaç dakika eder
const vdotOlcek = v => { const T = [20, 30, 40, 50, 60, 70, 80]; return basamak(yerBul(v, T), T.slice(0, -1).map((t, i) => ({b: t, s: fmtT(RM.danielsTime(t, 5000)), c: 'color-mix(in srgb,var(--brand) ' + (20 + 16 * i) + '%,var(--rule))'})), 'VDOT ' + num(v, 1) + ', 5K karşılığı ' + fmtT(RM.danielsTime(v, 5000))); };
// Koşunun kendi ölçüleri: her satırda değer, önceki koşular arasındaki yeri ve bir cümle
function runOlcu(r) {
  const box = $('rdOlc'), L = [], K = INCELEME.kadans(A, A.runs.find(x => x.id === r.id) || r), E = INCELEME.verim(A, r), y = A.loadOf(r); if (!box) return;
  const satir = (ad, v, g, p) => L.push('<div class="ins"><div class="olb"><b>' + ad + '</b><span class="n">' + v + '</span></div>' + g + '<p>' + p + '</p></div>'), yet = a => a && a.length >= 5;
  if (E) { const t = F(1000 / E.v), t0 = E.ort && F(1000 / E.ort), sn = E.ort && Math.round(1000 / E.ort) - Math.round(1000 / E.v);
    satir('Aerobik verimlilik ' + inf('eco'), (E.g ? rarB(E.g) + ' ' : '') + t + '<small>/km</small>', yet(E.L) ? serit(E.v, E.L, x => F(1000 / x), 'düşük', 'yüksek') : '', 'Nabzın ' + Math.round(E.hr) + ' olsaydı bu koşudaki tempon bu olurdu. ' + (t0 ? Math.abs(sn) >= 2 ? 'Son üç aydaki olağan değerinden kilometrede ' + Math.abs(sn) + ' saniye ' + (sn > 0 ? 'daha iyi.' : 'daha yavaş.') : 'Son üç aydaki olağan değerinle aynı.' : 'Karşılaştırmak için önceki üç ayda yeterli koşu yok.')); }
  const V = COACH.effVO2(A), v = V && V.series.find(x => x.id === r.id), o = v && V.series.filter(x => x.t < r.t && x.t > r.t - 30 * DAY).map(x => x.v);
  if (v) satir('VO2max tahmini ' + inf('effv'), num(v.v, 1), vdotOlcek(v.v), 'Sayıların altında o düzeyde koşulan 5K süresi yazıyor; bu koşunun değeri ' + fmtT(RM.danielsTime(v.v, 5000)) + ' eder.' + (o.length >= 3 ? ' Önceki 30 günün ortalaması ' + num(o.reduce((a, x) => a + x, 0) / o.length, 1) + '.' : ''));
  if (K) satir('Kadans ' + inf('cad'), Math.round(K.c) + '<small>adım/dk</small>', yet(K.L) ? serit(K.c, K.L, x => String(Math.round(x)), 'seyrek', 'sık') : '', K.bek == null ? 'Karşılaştırmak için yeterli koşu yok.' : (K.tempo ? 'Bu tempoda genelde ' : 'Genelde ') + Math.round(K.bek) + ' adım atıyorsun.' + (K.fark ? K.d > 0 ? ' Bu koşuda adımların belirgin biçimde sıktı.' : ' Bu koşuda adımların belirgin biçimde seyrekti.' : ''));
  if (y > 0) { const B = A.runs.filter(x => x.t < r.t && x.t > r.t - 56 * DAY).map(A.loadOf).filter(Boolean), m = B.length >= 4 ? B.reduce((a, b) => a + b, 0) / B.length : null;
    satir('Antrenman yükü ' + inf('trimp'), Math.round(y), yet(B) ? serit(y, B, x => String(Math.round(x)), 'hafif', 'ağır') : '', m ? 'Son sekiz haftada ortalama koşunun yükü ' + Math.round(m) + '.' : 'Eşik nabzında bir saat koşmak 100 eder.'); }
  box.hidden = !L.length; box.innerHTML = '<h3 data-ik="tablo">Koşunun ölçüleri</h3>' + (/class="srt"/.test(L.join('')) ? '<div class="legend"><span><i class="nk" style="background:var(--brand);opacity:1"></i>bu koşu</span><span><i class="nk" style="background:var(--data)"></i>önceki koşular</span><span><i style="background:var(--data)"></i>olağan aralık</span></div>' : '') + L.join('');
}
// Koşu gücü: watt tek başına bir şey söylemez; kişinin kendi bölge güçleri üzerinde okunur ve koşu boyunca çizilir
const GUCAD = ['çok hafif', 'kolay', 'tempo', 'eşik altı', 'eşik üstü'];
function runGuc(r, rep) {
  const box = $('rdGuc'), G = rep.guc, s = RD && RD.s, v = RD.iv && RD.iv.sum; if (!box) return; if (!G || !s) { box.hidden = true; return; }
  const Z = !G.olculen && COACH.gucTrend(A, kgOf()), T = Z && Z.olcek, x = T && yerBul(G.ort, T), i = T && Math.min(4, Math.floor(x)), t = s.time, ort = (a, b) => { let q = 0, d = 0; for (let j = 1; j < t.length; j++) if (t[j] > a && t[j] <= b && G.P[j - 1] > 0) { const e = Math.min(30, t[j] - t[j - 1]); q += G.P[j - 1] * e; d += e; } return d ? q / d : null; };
  const I = RD.iv, te = I && ort2(I.reps.map(q => ort(q.t0, q.t1))), ar = I && ort2(I.recs.map(q => ort(q.t0, q.t1)));
  const anlam = I && te ? '<b>tekrarlarda ortalama</b><br>' + (ar ? 'Aralarda ' + Math.round(ar) + ' W, bütün koşuda ' + Math.round(G.ort) + ' W.' : 'Bütün koşuda ' + Math.round(G.ort) + ' W.') : T ? ['<b>Çok hafif</b>, toparlanma düzeyinde bir güç.', '<b>Kolay koşu</b> düzeyinde bir güç.', '<b>Tempo koşusu</b> düzeyinde bir güç.', '<b>Eşiğinin hemen altında</b> bir güç.', '<b>Eşiğinin üstünde</b>, uzun süre taşınamayan bir güç.'][i] : '<b>koşunun ortalaması</b>';
  const w = I && te || G.ort;
  box.hidden = false; box.innerHTML = '<h3 data-ik="simsek">Koşu gücü ' + inf('guc') + '</h3>' + oz(Math.round(w), 'W', anlam + (G.wkg && !I ? '<br>Kilogram başına ' + num(G.wkg, 1) + ' watt.' : '')) +
    (T ? basamak(yerBul(w, T), GUCAD.map((n, j) => ({b: 'Z' + (j + 1), s: [j ? Math.round(T[j]) + '+' : '< ' + Math.round(T[1]), n], c: ZCOL[j]})), Math.round(w) + ' watt, ' + GUCAD[Math.min(4, Math.floor(yerBul(w, T)))]) + '<p class="sub">Basamaklar senin güçlerin: nabzın o bölgedeyken düz yolda kaç watt ürettiğin. Ok bu koşuyu gösterir.</p>' : '') +
    '<h4 class="mh">Koşu boyunca gücün</h4><svg class="ch kisa" id="rdGucCh" role="img" aria-label="Koşu boyunca güç"></svg><p class="sub">' + (T ? 'Renkler yukarıdaki basamaklar. ' : '') + (rep.gEsik ? 'Noktalı çizgi eşik temponun gücü, ' + Math.round(G.ort / rep.gEsik) + ' W. ' : '') + (G.olculen ? 'Gücü saatin ölçtü.' : 'Güç hız, yokuş ve kilondan hesaplandı.') + '</p>';
  RD.gucT = T; RD.gucE = rep.gEsik ? G.ort / rep.gEsik : null; gucDraw();
}
const ort2 = a => { const b = a.filter(Boolean); return b.length ? b.reduce((x, y) => x + y, 0) / b.length : null; };
function gucDraw() {
  const sv = $('rdGucCh'), G = RD && RD.rep && RD.rep.guc, s = RD && RD.s; if (!sv || !G || !sv.clientWidth) return;
  const W = sv.clientWidth, H = sv.clientHeight, L = 34, B = 20, t = s.time, t0 = t[0], T1 = t.at(-1) - t0, n = Math.min(Math.floor((W - L) / 5), Math.max(12, Math.floor(T1 / 15))), q = Array.from({length: n}, () => [0, 0]);
  for (let i = 1; i < t.length; i++) { const d = Math.min(30, t[i] - t[i - 1]), k = Math.min(n - 1, Math.floor((t[i] - t0) / T1 * n)); if (G.P[i - 1] > 0) { q[k][0] += G.P[i - 1] * d; q[k][1] += d; } }
  const P = q.map(x => x[1] ? x[0] / x[1] : 0), e = RD.gucE, tk = axis(0, Math.max(...P, e || 0), v => num(v)), mx = tk.at(-1), Y = v => 8 + (1 - v / mx) * (H - B - 8), bw = (W - L) / n;
  let g = tk.map(v => '<line x1="' + L + '" x2="' + W + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="var(--line)"/><text x="' + (L - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + Math.round(v) + '</text>').join('') +
    P.map((v, i) => v ? '<rect x="' + f1(L + i * bw + .5) + '" width="' + f1(Math.max(1, bw - 1)) + '" y="' + f1(Y(v)) + '" height="' + f1(Y(0) - Y(v)) + '" rx="1.5" fill="' + (RD.gucT ? ZCOL[Math.min(4, Math.floor(yerBul(v, RD.gucT)))] : 'var(--data)') + '"/>' : '').join('');
  if (e) g += '<line x1="' + L + '" x2="' + W + '" y1="' + Y(e) + '" y2="' + Y(e) + '" stroke="var(--ink)" stroke-width="1.6" stroke-dasharray=".1 5" stroke-linecap="round"/>';
  for (let i = 0; i < 4; i++) g += '<text x="' + f1(L + (W - L) * i / 3) + '" y="' + (H - 4) + '" text-anchor="' + (i === 3 ? 'end' : i ? 'middle' : 'start') + '">' + Math.round(T1 * i / 180) + ' dk</text>';
  sv.innerHTML = g; ciz(sv, 'g' + RD.r.id);
}
// Koşudan koşuya: bu koşu ve aynı türden önceki 19 koşu. Kolay kolayla, tempo tempoyla; intervalde tekrarlar tekrarlarla
let SERI = 'cad', SERIV = 'p';
const SERIL = {cad: ['Kadans', v => String(Math.round(v)), ' adım/dk'], adim: ['Adım', v => num(v, 2), ' m'], hr: ['Nabız', v => String(Math.round(v)), ' atım/dk'], tempo: ['Tempo', F, '/km'], verim: ['Verim', F, '/km'],
  p: ['Tempo', F, '/km'], pk: ['Tepe', v => String(Math.round(v)), ' atım/dk'], lo: ['Ara', v => String(Math.round(v)), ' atım/dk'], d60: ['İniş', v => String(Math.round(v)), ' atım']};
const KUMAD = {easy: 'kolay koşu', long: 'uzun koşu', tempo: 'tempo koşusu', race: 'yarış eforu', int: 'interval'};
function runSeri(r) {
  const box = $('rdSeri'), kind = kindOf(r).k, g = INCELEME.KUME[kind] || 'easy', ad = KUMAD[g], iv = g === 'int', v = iv && (RD.iv && RD.iv.sum || (A.dec[r.id] || {}).iv); if (!box) return;
  const Q = v && INCELEME.seriIv(A, r, v), K = iv ? ['p', 'pk', 'lo', 'd60'] : ['cad', 'adim', 'hr', 'tempo', 'verim'], D = iv ? Q ? Q.olcu : {} : Object.fromEntries(K.map(k => [k, INCELEME.seri(A, r, k, x => (INCELEME.KUME[kindOf(x).k] || 'easy') === g)])), var_ = K.filter(k => D[k] && D[k].rows.length >= 3), bas = '<h3 data-ik="artis">Koşudan koşuya</h3><p class="kind" style="--k:' + KCOL[kind] + '">';
  box.hidden = false; if (!var_.length) { box.innerHTML = bas + ilkBuyuk(ad) + '</p>' + empty('Bu koşu yalnız kendi türüyle karşılaştırılır. En az üç ' + ad + ' birikince değişim burada çizilir.'); return; }
  const k = var_.includes(iv ? SERIV : SERI) ? iv ? SERIV : SERI : var_[0], q = D[k], [, f, br] = SERIL[k], a = q.y != null && f(q.y), b = q.ort != null && f(q.ort), az = q.y < q.ort;
  const not = {cad: 'Hızlı koşularda adım sıklaşır.', adim: 'Bir adımda aldığın yol. Hızlandıkça adım uzar.', hr: 'Nabız tempoya göre değişir; aynı temponun nabzını Verim gösterir.', tempo: 'Grafikte yukarısı daha hızlı.', verim: 'Her koşunun temposu ' + Math.round(A.hrFair) + ' nabza çevrildi. Yukarısı daha iyi.',
    p: 'Tekrarlarının ortalama temposu. Yukarısı daha hızlı.', pk: 'Tekrarların en yüksek nabızlarının ortalaması.', lo: 'Aralarda nabzının indiği en düşük yerin ortalaması. Aynı tempoda düşmesi, daha iyi toparlandığını gösterir.', d60: 'Tekrar bittikten bir dakika sonra nabzının kaç atım indiği. Yükselmesi, daha çabuk toparlandığını gösterir.'}[k];
  const esik = {cad: 2, adim: .02, hr: 2, tempo: 5, verim: 5, p: 3, pk: 2, lo: 2, d60: 2}[k], fark = {cad: az ? 'adımın daha seyrek' : 'adımın daha sık', adim: az ? 'adımın daha kısa' : 'adımın daha uzun', hr: az ? 'nabzın daha düşük' : 'nabzın daha yüksek', tempo: az ? 'daha hızlı koştun' : 'daha yavaş koştun', verim: az ? 'bu koşu daha verimli' : 'bu koşu daha az verimli', p: az ? 'tekrarların daha hızlı' : 'tekrarların daha yavaş', pk: az ? 'nabzın daha az yükseldi' : 'nabzın daha çok yükseldi', lo: az ? 'nabzın aralarda daha çok indi' : 'nabzın aralarda daha az indi', d60: az ? 'nabzın daha yavaş indi' : 'nabzın daha çabuk indi'}[k];
  box.innerHTML = bas + (iv ? Q.yakin ? 'Tekrarları ' + fmtT(v.dur) + ' dolayında olan intervaller' : 'Bütün intervallerin' : {easy: 'Kolay koşuların', long: 'Uzun koşuların', tempo: 'Tempo koşuların', race: 'Yarış eforların'}[g]) + '</p><div class="seg" role="group" aria-label="Ölçü">' + var_.map(x => '<button type="button" data-k="' + x + '" aria-pressed="' + (x === k) + '">' + SERIL[x][0] + '</button>').join('') + '</div><p>' + (a ? (iv ? {p: 'Tekrar tempon', pk: 'Tekrarlarda tepe nabzın', lo: 'Aralarda en düşük nabzın', d60: 'Bir dakikada nabzın'}[k] : 'Bu koşuda') + ' <b>' + a + br + '</b>' + (k === 'd60' ? ' indi.' : '.') + (b ? ' Önceki ' + q.n + ' koşunun ortalaması ' + b + (Math.abs(q.y - q.ort) < esik ? ', yani neredeyse aynı.' : '; ' + fark + '.') : '') : 'Bu koşuda bu ölçü yok; grafik önceki koşularını gösteriyor.') + '</p><svg class="ch" id="rdSeriCh"></svg><p class="sub">' + not + (iv && !Q.yakin ? ' Tekrar süreleri birbirinden farklı; kısa tekrar hızlı, uzun tekrar yavaş koşulur.' : '') + ' Büyük nokta bu koşu.</p>';
  box.querySelector('.seg').onclick = e => { const x = e.target.closest('button'); if (x) { if (iv) SERIV = x.dataset.k; else SERI = x.dataset.k; runSeri(r); } };
  chart('rdSeriCh', q.rows, {dots: true, hl: r.t, flip: ['tempo', 'verim', 'p'].includes(k), xf: dyear, yf: f, vf: v => f(v) + br});
}
// Bölüm seçimi: iki tutamaçla kilometre ya da dakika aralığı, yanında koşunun tamamı
function runBolum() {
  const box = $('rdBol'), s = RD && RD.s; if (!box) return; if (!s || !s.distance || !s.time || s.distance.at(-1) < 500) { box.innerHTML = ''; return; }
  const q = {...s, heart_rate: RD.rep.hr || s.heart_rate}, P = RD.rep.guc && RD.rep.guc.P, top = {km: s.distance.at(-1), dk: s.time.at(-1) - s.time[0]}, adim = {km: top.km > 15000 ? 500 : 100, dk: top.dk > 5400 ? 60 : 30};
  const tum = INCELEME.bolum(q, 0, top.km + 1, 'km', P); if (!tum) { box.innerHTML = ''; return; }
  RD.bol = {u: 'km', a: 0, b: 1};
  const kur = () => {
    const B = RD.bol, n = Math.ceil(top[B.u] / adim[B.u]), al = i => Math.min(top[B.u], i * adim[B.u]), ad = x => B.u === 'km' ? num(x / 1000, x === top.km ? 2 : 1) + ' km' : fmtT(x);
    B.a = 0; B.b = Math.max(1, Math.round(n / 2));
    box.innerHTML = '<h4 class="mh">Bir bölümü incele</h4><div class="seg" role="group" aria-label="Bölüm birimi"><button type="button" data-u="km" aria-pressed="' + (B.u === 'km') + '">Kilometre</button><button type="button" data-u="dk" aria-pressed="' + (B.u === 'dk') + '">Dakika</button></div><p class="bolt" id="bolT" aria-live="polite"></p><div class="cift"><i></i><input type="range" id="bolA" aria-label="Bölümün başı" min="0" max="' + n + '" value="' + B.a + '"><input type="range" id="bolB" aria-label="Bölümün sonu" min="0" max="' + n + '" value="' + B.b + '"></div><table class="nums" id="bolV"></table>';
    const yaz = () => {
      const x = al(B.a), y = al(B.b), o = INCELEME.bolum(q, x, y, B.u, P), iz = box.querySelector('.cift i'); iz.style.left = 'calc(15px + (100% - 30px)*' + B.a / n + ')'; iz.style.width = 'calc((100% - 30px)*' + (B.b - B.a) / n + ')';
      $('bolA').style.zIndex = B.a > n / 2 ? 2 : 1; $('bolA').setAttribute('aria-valuetext', ad(x)); $('bolB').setAttribute('aria-valuetext', ad(y)); $('bolT').textContent = ad(x) + ' ile ' + ad(y) + ' arası'; bolIsik(x, y);
      const sat = (ad, f) => { const c = z => { const v = z && f(z); return v == null ? '–' : v; }, t = c(tum); return t === '–' ? '' : '<tr><td>' + ad + '</td><td class="r"><b>' + c(o) + '</b></td><td class="r">' + t + '</td></tr>'; }, yv = v => v == null ? null : Math.round(v);
      $('bolV').innerHTML = '<tr><th></th><th class="r">Bu bölüm</th><th class="r">Bütün koşu</th></tr>' + sat('Mesafe', z => num(z.dist / 1000, 2) + ' km') + sat('Süre', z => fmtT(z.sure)) + sat('Tempo', z => F(z.pace) + '/km') + sat('Ortalama nabız', z => yv(z.hr)) + sat('En yüksek nabız', z => yv(z.mx)) + sat('Kadans', z => yv(z.cad)) + sat('Adım boyu', z => z.adim && num(z.adim, 2) + ' m') + sat('Yükselti farkı', z => z.al == null ? null : sgnN(z.al) + ' m') + sat(RD.rep.guc && RD.rep.guc.olculen ? 'Güç' : 'Güç (tahmin)', z => z.guc && yv(z.guc) + ' W') + sat('Atım başına yol', z => z.ef && num(z.ef, 2) + ' m');
    };
    $('bolA').oninput = e => { B.a = Math.min(+e.target.value, B.b - 1); e.target.value = B.a; yaz(); };
    $('bolB').oninput = e => { B.b = Math.max(+e.target.value, B.a + 1); e.target.value = B.b; yaz(); };
    box.querySelector('.seg').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.u !== B.u) { B.u = b.dataset.u; kur(); } };
    RD.bol.yaz = yaz; yaz();
  };
  kur();
}
// seçilen bölüm tempo grafiğinde aydınlık kalır, dışı soluklaşır
function bolIsik(a, b) {
  const g = $('trBol'), s = RD && RD.s, X = $('rdTrace') && $('rdTrace')._X; if (!g || !X) return; const d = s.distance, m = t => { const i = s.time.findIndex(x => x - s.time[0] >= t); return d[i < 0 ? d.length - 1 : i]; }, [x, y] = RD.bol.u === 'km' ? [a, b] : [m(a), m(b)], e = X(d.at(-1)), [p, q] = g.children;
  p.setAttribute('width', Math.max(0, X(x) - X(0))); q.setAttribute('x', X(y)); q.setAttribute('width', Math.max(0, e - X(y)));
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
    $('rdLeg').innerHTML = s && s.heart_rate ? z.map((q, i) => '<span><i style="background:' + ZCOL[i] + '"></i>' + esc(q.name.split(' ')[0]) + '</span>').join('') + '<span><i class="kk" style="box-shadow:inset 0 0 0 2px var(--ink)"></i>başlangıç</span><span><i class="kk" style="background:var(--brand)"></i>bitiş</span>' : '<span>' + nabizYok(r) + '</span>';
  } else if (svg && !pts) (svg.parentNode.classList.contains('mapbox') ? svg.parentNode : svg).outerHTML = empty('Bu koşuda GPS verisi yok.').replace('<p ', '<p id="rdMap" ');
  trace(); ivDraw(); gucDraw();
  if (rep.zt) {
    const T = rep.zt.reduce((a, b) => a + b, 0) || 1;
    // 10.5 etiket bölge adından (önce Z6, Z7 yazıyordu)
    $('rdZbar').innerHTML = rep.zt.map((t, i) => '<i style="--k:' + ZCOL[i] + ';width:' + (t / T * 100).toFixed(1) + '%">' + (t / T >= 0.08 ? esc(z[i].name.split(' ')[0]) : '') + '</i>').join('');
    $('rdZ').innerHTML = rep.zt.map((t, i) => t > 0 ? '<div class="zone"><span>' + esc(z[i].name) + '</span><b>' + fmtT(t) + ' · %' + Math.round(t / T * 100) + '</b><div class="zb"><i style="left:0;width:' + (t / T * 100).toFixed(1) + '%;background:' + ZCOL[i] + '"></i></div></div>' : '').join('');
  } else { $('rdZbar').style.display = 'none'; $('rdZ').innerHTML = empty(nabizYok(r)); }
  const sp = rep.splits;
  if (sp.length) {
    const fast = Math.min(...sp.map(x => x.pace)), slow = Math.max(...sp.map(x => x.pace));
    $('rdKm').innerHTML = '<tr><th>Km</th><th>Tempo</th><th class="r">Nabız</th><th class="r">Adım</th><th class="r">Yükselti</th></tr>' + sp.map(x => '<tr><td>' + (x.len < 950 ? num(x.len / 1000, 2) : x.km) + '</td><td><div class="pbar"><b>' + F(x.pace) + '</b><i style="width:' + (100 - (x.pace - fast) / ((slow - fast) || 1) * 55).toFixed(0) + '%;background:' + (x.hr ? ZCOL[zi(x.hr)] : 'var(--edge)') + '"></i></div></td><td class="r">' + (x.hr ? Math.round(x.hr) : '–') + '</td><td class="r">' + (x.cad ? Math.round(x.cad) : '–') + '</td><td class="r">' + (x.dAlt != null ? (Math.round(x.dAlt) > 0 ? '+' : Math.round(x.dAlt) < 0 ? '−' : '') + Math.abs(Math.round(x.dAlt)) : '–') + '</td></tr>').join('');
  } else $('rdKm').innerHTML = '<tr><td class="mute">Kilometre verisi yok.</td></tr>';
}
function trace() {
  const svg = $('rdTrace'); if (!svg || !RD || !svg.clientWidth) return;
  const s = RD.s; if (!s || !s.distance) { svg.innerHTML = '<text x="12" y="30">Bu koşunun ayrıntılı kaydı yok.</text>'; return; }
  const W = svg.clientWidth, H = svg.clientHeight, L = 40, R = 36, T = 24, B = 22, d = s.distance, n = d.length, dx = d[n - 1] / 1000;
  const X = x => L + x / 1000 / dx * (W - L - R);
  // tempo zamana göre yumuşatılır: telefonda kayıt saniye saniye gelir, nokta sayısıyla yumuşatınca GPS gürültüsü kalıyordu. Tekrar ve hızlanma varsa pencere kısa ki tepeler törpülenmesin
  const tm = s.time || [], v0 = s.velocity_smooth || [], yw = RD.rep?.iv || RD.rep?.brk || RD.rep?.ev?.some(e => e.k === 'srg') ? 15 : 25; let wa = 0, wb = 0;
  const pc = v0.map((x, i) => { while (tm[i] - tm[wa] > yw) wa++; while (tm[wb] - tm[i] <= yw) wb++; const w = v0.slice(wa, wb).filter(y => y > 1.4); return x > 1.4 && w.length ? 1000 * w.length / w.reduce((a, b) => a + b, 0) : null; }), pv = pc.filter(Boolean).sort((a, b) => a - b);
  // eksen en az 90 sn/km: düz koşuda birkaç saniyelik oynama bütün yüksekliği kaplamasın
  const q0 = pv[Math.floor(pv.length * 0.01)] || 240, q1 = pv[Math.floor(pv.length * 0.99)] || 480, ek = Math.max(0, 90 - (q1 - q0)) / 2, p0 = q0 - ek, p1 = q1 + ek, YP = p => T + (Math.min(p1, Math.max(p0, p)) - p0) / (p1 - p0) * (H - T - B) * 0.62;
  const hr = s.heart_rate || [], hv = hr.filter(x => x > 40), h0 = Math.min(...hv), h1 = Math.max(...hv), YH = h => T + (1 - (h - h0) / ((h1 - h0) || 1)) * (H - T - B) * 0.62;
  const al = s.altitude || [], a0 = Math.min(...al), a1 = Math.max(...al), YA = a => H - B - (a - a0) / ((a1 - a0) || 1) * (H - T - B) * 0.28;
  let g = '';
  // koşu içi olaylar: nabız sapması (turuncu), hızlanma (mavi) ve duruş (gri) bantları
  const ix = t => { const i = tm.findIndex(x => x >= t); return i < 0 ? n - 1 : i; };
  for (const e of (RD.rep && RD.rep.ev) || []) { const a = X(d[ix(e.t0)]), b = Math.max(a + 3, X(d[ix(e.t1)])), c = e.k === 'hr' ? 'var(--hr)' : e.k === 'stop' || e.k === 'lo' ? 'var(--mute)' : 'var(--data)'; g += '<rect x="' + a.toFixed(1) + '" width="' + (b - a).toFixed(1) + '" y="' + T + '" height="' + (H - T - B) + '" fill="' + c + '" fill-opacity=".14"/><text x="' + (b > W - R - 40 ? b : (a + b) / 2).toFixed(1) + '" y="' + (H - B - 4) + '" text-anchor="' + (b > W - R - 40 ? 'end' : 'middle') + '" style="fill:' + c + ';font-weight:600">' + (e.k === 'hr' ? 'nabız' : e.k === 'stop' ? 'duruş' : e.k === 'lo' ? 'bant' : 'hızlanma') + '</text>'; }
  if (al.length) g += '<path d="M' + X(d[0]) + ',' + (H - B) + al.map((a, i) => 'L' + X(d[i]).toFixed(1) + ',' + YA(a).toFixed(1)).join('') + 'L' + X(d[n - 1]) + ',' + (H - B) + 'Z" fill="var(--mute)" fill-opacity=".18"/><text x="' + (W - R + 4) + '" y="' + (H - B - 2) + '">' + Math.round(a1 - a0) + ' m</text>';
  for (let k = 0; k <= Math.floor(dx); k += Math.max(1, Math.ceil(dx / 6))) g += '<line x1="' + X(k * 1000) + '" x2="' + X(k * 1000) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="var(--line)"/><text x="' + X(k * 1000) + '" y="' + (H - 5) + '" text-anchor="middle">' + k + ' km</text>';
  const line = (vals, Y, col) => { let p = '', on = false; vals.forEach((y, i) => { if (y == null || !(y > 0)) { on = false; return; } p += (on ? 'L' : 'M') + X(d[i]).toFixed(1) + ',' + Y(y).toFixed(1); on = true; }); return iz(p, col, 1.8, '', .8); };
  if (pc.length) g += line(pc, YP, 'var(--data)') + '<text x="' + (L - 4) + '" y="' + (T + 4) + '" text-anchor="end" style="fill:var(--data)">' + F(p0) + '</text><text x="' + (L - 4) + '" y="' + (YP(p1) + 4) + '" text-anchor="end" style="fill:var(--data)">' + F(p1) + '</text>';
  if (hv.length) g += line(hr.map(x => x > 40 ? x : null), YH, 'var(--hr)') + '<text x="' + (W - R + 4) + '" y="' + (T + 4) + '" style="fill:var(--hr)">' + h1 + '</text><text x="' + (W - R + 4) + '" y="' + (YH(h0) + 4) + '" style="fill:var(--hr)">' + h0 + '</text>';
  g += '<g id="trBol" fill="var(--zem)" fill-opacity=".62" pointer-events="none">' + ('<rect x="' + X(0) + '" width="0" y="' + T + '" height="' + (H - T - B) + '"/>').repeat(2) + '</g>';
  g += '<g id="trCur" visibility="hidden"><line id="trL" y1="' + T + '" y2="' + (H - B) + '" stroke="var(--ink)" stroke-opacity=".5"/><rect id="trB" y="-4" height="24" rx="8" fill="var(--surface)" stroke="var(--line)"/><text id="trT" y="12.5" style="fill:var(--ink);font-weight:560"></text></g>';
  // başlık etiketleri; imleç kutusu görünürken gizlenir (üst üste binmesin)
  g = '<g id="trLeg"><text x="' + L + '" y="10" style="fill:var(--data);font-weight:600">tempo</text><text x="' + (L + 48) + '" y="10" style="fill:var(--hr);font-weight:600">nabız</text><text x="' + (L + 92) + '" y="10" style="font-weight:600">yükselti</text></g>' + g;
  svg.innerHTML = g; svg._X = X; if (RD.bol && RD.bol.yaz) RD.bol.yaz(); ciz(svg, RD.r.id);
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
// Kutulardaki sayı sınırın dışındaysa yazılmaz, sebebi altında yazar: yanlış bir rakam bütün hesapları bozmasın
const ALAN = [['sRest', 'rest'], ['sMax', 'max'], ['sLthr', 'lthr'], ['sKg', 'kg'], ['sBy', 'by'], ['sWkN', 'wkN']];
function alanTam(el, adim) { const ok = el.checkValidity(); el.classList.toggle('bad', !ok); const n = $(el.id + 'Src'); if (n) { n._y ??= n.textContent; n.textContent = ok ? n._y : el.min + ' ile ' + el.max + ' arasında ' + (adim || 'bir sayı yaz'); if (ok) delete n._y; } return ok; }
for (const [id, k] of ALAN) $(id).addEventListener('change', () => { if (!alanTam($(id))) return; if(k==='wkN'&&A){
    const wk=t=>COACH.lday(COACH.weekStart(t)+12*3600000);
    S.weekGoals||={};const now=wk(A.now);
    for(const r of A.runs)if(wk(r.t)<now)S.weekGoals[wk(r.t)]??=A.wkN;
  }S[k] = $(id).value; LS.set('kl.set', S); recompute(); });
$('sEkK').addEventListener('click', ekKiyas);
const ekA = () => { for (const b of $('sEk').children) b.setAttribute('aria-pressed', b.dataset.k === (S.ekip || '')); }; ekA();
// Eir'in iki bildirim ayarı: koşu günü sorusu ve hava haberi
// ve ne sıklıkta soracağı; "Bunu bir daha sorma" denen konular dokununca geri açılır
// Koşu günleri: Eir'in defterindeki "hafta" notu, buradan da değişir
const HF_NOT = {ayni: 'Koşular alıştığın günlere yazılır.', degisken: 'Eir pazar akşamı boş günlerini sorar, koşular o günlere yazılır.', gunluk: 'Koşular güne yazılmaz, sırada bekler. Uygun olduğun gün sıradakini koşarsın.'};
function hfAy() { const L = $('sHfL'), v = ((S.eir && S.eir.not || []).find(n => n.konu === 'hafta') || {}).deger || 'ayni'; if (L) { L.hidden = !S.ekip; $('sHf').value = v; $('sHfN').textContent = HF_NOT[v]; } const O = $('sNotif')?.options[0]; if (O) O.text = 'Koşudan önce, saati ' + (S.ekip ? 'Kheiron' : 'antrenör') + ' seçsin'; }
$('sHf')?.addEventListener('change', e => { if (!A) return hfAy(); COACH.eir.haftaYaz(COACH.eir.ctx(A), e.target.value); eirYaz(); hfAy(); recompute(); });
const eirAy = () => { hfAy(); const E = COACH.eir, Q = $('sEirQ'), k = S.eirSik || 'dengeli'; if (Q) { Q.hidden = !S.ekip; Q.innerHTML = S.ekip ? '<p class="sub">' + eirSoz('ay.ac') + '</p><b class="eirh">' + eirSoz('ay.baslik') + '</b>' + [['az', 'Az', 'ay.az'], ['dengeli', 'Dengeli', 'ay.denge'], ['sik', 'Sık', 'ay.sik']].map(([v, ad, q]) => '<label class="eirk"><input type="radio" name="eirSik" data-eirsik="' + v + '"' + (v === k ? ' checked' : '') + '><span><b>' + ad + '</b><br>' + eirSoz(q) + '</span></label>').join('') + '<p class="sub">' + eirSoz('ay.not') + '</p>' + (S.eirSus && S.eirSus.length ? '<b class="eirh">' + eirSoz('ay.sormadiklarim') + '</b><div class="btns">' + S.eirSus.map(q => '<button type="button" class="ghost" data-eirsus="' + esc(q) + '">' + esc(E.SOZ[q]?.b || q) + '</button>').join('') + '</div>' : '') : ''; }
  const B = $('sEirB'); if (B) B.innerHTML = S.ekip ? [['eirBil', 'ay.bildirim'], ['eirHava', 'ay.hava']].map(([k, q]) => '<label class="eirk"><input type="checkbox" data-eirk="' + k + '"' + (S[k] === 0 ? '' : ' checked') + '><span>' + eirSoz(q) + '</span></label>').join('') : ''; }; eirAy();
$('sEirQ')?.addEventListener('change', e => { const v = e.target.dataset.eirsik; if (v) { S.eirSik = v; eirYaz(); } });
$('sEirQ')?.addEventListener('click', e => { const b = e.target.closest('[data-eirsus]'); if (b) { S.eirSus = S.eirSus.filter(q => q !== b.dataset.eirsus); if (!S.eirSus.length) delete S.eirSus; eirYaz(); eirAy(); } });
$('sEirB')?.addEventListener('change', e => { const k = e.target.dataset.eirk; if (!k) return; if (e.target.checked) delete S[k]; else S[k] = 0; LS.set('kl.set', S); notify(); });
$('sEk').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b || b.dataset.k === (S.ekip || '')) return; S.ekip = b.dataset.k; LS.set('kl.set', S); ekA(); eirAy(); recompute(); });
const cins = () => { for (const b of $('sSex').children) b.setAttribute('aria-pressed', b.dataset.k === (S.female || '')); }; cins();
$('sSex').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b || b.dataset.k === (S.female || '')) return; S.female = b.dataset.k; LS.set('kl.set', S); cins(); recompute(); });
for (const name of ['modelSport', 'shoeReminder']) $(name).onchange = () => { const el = $(name); if (!alanTam(el, '50\'nin katı bir sayı yaz')) return; S[name] = el.value; LS.set('kl.set', S); recompute(); };
// Ayakkabılar: ekle, şimdi giydiğini seç, emekli et, sil. Yanlış dokunuş alttaki "Geri al" ile döner
function aykKaydet() { LS.set('kl.set', S); recompute(); aykYaz(); ayOzet(); }
const aykTyaz = () => { $('aykT').value ||= new Date().toLocaleDateString('sv-SE'); $('aykTb').textContent = new Date($('aykT').value + 'T12:00').toLocaleDateString('tr-TR', {day: 'numeric', month: 'long', year: 'numeric'}); };
function aykYaz() {
  const d = (k, x, ad, c = 'ghost') => '<button type="button" class="' + c + '" data-ayk="' + k + '" data-id="' + esc(x.id) + '">' + ad + '</button>', L = ayakAl().L.filter(x => x.el || !x.retired).sort((a, b) => a.retired - b.retired || b.primary - a.primary || b.km - a.km);
  $('aykL').innerHTML = L.map(x => '<div class="dbar"><span>' + esc(x.name) + '</span><b>' + num(x.km) + ' km</b><p class="sub" style="grid-column:1/-1">' + (x.retired ? 'Artık giymiyorsun.' : x.primary ? 'Yeni koşuların buna yazılıyor.' : 'Şu an başka ayakkabı giyiyorsun.') + (x.el ? '' : ' Strava\'dan geliyor.') + '</p><div class="btns" style="grid-column:1/-1">' + (x.retired ? d('don', x, 'Yeniden giy') : (x.primary ? '' : d('giy', x, 'Bunu giyiyorum')) + (x.el ? d('son', x, 'Artık giymiyorum') : '')) + (x.el ? d('sil', x, 'Sil', 'danger') : '') + '</div></div>').join(''); aykTyaz();
}
$('aykT').addEventListener('change', aykTyaz);
$('aykL').addEventListener('click', e => { const b = e.target.closest('[data-ayk]'); if (!b) return; const {ayk: k, id} = b.dataset, t = Date.now(), simdi = ayakAl().L.find(x => x.primary)?.id, E = S.ayk || [], V = S.aykV || [];
  if (k === 'giy' || k === 'don') S.aykV = [...V, {t, id}]; if (k === 'don') S.ayk = E.map(({son, ...x}) => x.id === id ? x : son ? {...x, son} : x);
  if (k === 'son') { S.ayk = E.map(x => x.id === id ? {...x, son: t} : x); if (simdi === id) S.aykV = [...V, {t, id: ''}]; }
  if (k === 'sil') { S.ayk = E.filter(x => x.id !== id); S.aykV = V.filter(v => v.id !== id); if (S.aykR) S.aykR = Object.fromEntries(Object.entries(S.aykR).filter(([, v]) => v !== id)); }
  aykKaydet(); });
$('aykEkle').addEventListener('click', () => { const ad = $('aykAd').value.trim().replace(/\s+/g, ' '), km = $('aykKm').value.trim().replace(',', '.') || '0', say = t => { $('aykMsg').textContent = t; }, kucuk = x => x.toLocaleLowerCase('tr-TR');
  if (!ad) return say('Ayakkabının adını yaz.'); if (!(+km >= 0 && +km <= 5000)) return say('Kilometreyi 0 ile 5000 arasında yaz.');
  const ayni = ayakAl().L.find(x => kucuk(x.name) === kucuk(ad)); if (ayni) return say(ayni.el ? 'Bu adda bir ayakkabın zaten var.' : 'Bu ayakkabı Strava\'dan zaten geliyor, kilometresi orada birikiyor. Yeniden eklemen gerekmez.');
  const t = Math.min(Date.now(), COACH.dayStart(+new Date($('aykT').value + 'T12:00'))), id = 'k' + Date.now(); S.ayk = [...(S.ayk || []), {id, ad, km0: +km, t}]; S.aykV = [...(S.aykV || []), {t, id}]; // daha eski tarihli eklenen, sonraki ayakkabının gününe kadar geçerlidir
  aykKaydet(); const x = ayakAl().L.find(x => x.id === id); say(ad + ' eklendi, ' + num(x.km) + ' km.'); $('aykAd').value = $('aykKm').value = $('aykT').value = ''; aykTyaz(); });
// Bütün alanları kayıttaki hâline getirir (açılışta ve geri alınca)
function ayarYaz() {
  for (const [id, k] of ALAN) $(id).value = S[k] || ''; $('modelSport').value = S.modelSport || ''; $('shoeReminder').value = S.shoeReminder || 600; $('sNotif').value = notifAt(); $('sHrv').value = S.hrvAt || '';
  for (const id of ['sRest', 'sMax', 'sLthr', 'sKg', 'sBy', 'shoeReminder']) alanTam($(id), '50\'nin katı bir sayı yaz'); ekA(); cins(); eirAy(); aykYaz(); baglantiYaz(); autoFields();
}
// Kapalı bölümlerin altında şu anki seçim yazar
function ayOzet() {
  const y = (id, t) => { $(id + 'O').textContent = t; }, kisi = S.ekip ? 'Kheiron' : 'antrenör', sec = id => $(id).selectedOptions[0]?.text || '', kg = +S.kg || icuKg() || (st.profile && st.profile.weight);
  y('aySen', [S.female ? 'Kadın' : 'Erkek', S.by ? S.by + ' doğumlu' : 'doğum yılı girilmedi', kg && num(kg, kg % 1 ? 1 : 0) + ' kg'].filter(Boolean).join(', '));
  y('ayPlan', 'Haftada ' + (+S.wkN || 2) + ' koşu'); { const L = ayakAl().L.filter(x => !x.retired), x = L.find(x => x.primary) || L[0]; y('ayAyk', x ? x.name + ', ' + num(x.km) + ' km' : 'Henüz ayakkabı eklenmedi'); }
  y('ayEkip', S.ekip ? 'Yeni ekip, Eir ' + ({az: 'az', sik: 'sık'}[S.eirSik] || 'dengeli') + ' sorar' : 'Eski düzen, tek antrenör');
  y('ayBil', !notifAt() ? 'Kapalı' : notifAt() === 'auto' ? 'Koşudan önce, saatini ' + kisi + ' seçer' : 'Koşu günlerinde saat ' + notifAt());
  y('ayHrv', S.hrvAt ? 'Her sabah sorulur, saat ' + S.hrvAt : 'Sabah sorusu kapalı');
  y('ayBag', !NATIVE ? '' : bagli() ? 'Koşuların ' + (icuOnce() ? 'Intervals.icu' : 'Strava') + '\'dan geliyor' : KUR.saglik.on ? 'Koşuların Health Connect\'ten geliyor' : st.runs.some(r => r.yer) ? 'Koşuların eklediğin dosyalardan' : 'Henüz bağlı hesap yok');
  y('ayGor', {dark: 'Gece', light: 'Gündüz', auto: 'Telefonun temasına uyar'}[theme] || ''); y('ayVeri', st.runs.length + ' koşu telefonda kayıtlı');
}
// Yanlışlıkla değişen ayar tek dokunuşla geri alınır. Sayfadaki her değişiklik buradan geçer: önce kaydın kopyası alınır, bir şey değiştiyse altta "Geri al" çıkar
const GERI = {ayk: () => 'Ayakkabıların değişti', aykV: () => 'Şimdi giydiğin ayakkabı değişti', aykR: () => 'Koşuların ayakkabısı değişti', female: v => v ? 'Cinsiyet kadın oldu' : 'Cinsiyet erkek oldu', by: v => v ? 'Doğum yılın ' + v + ' oldu' : 'Doğum yılın silindi', kg: v => v ? 'Kilon ' + num(+v, +v % 1 ? 1 : 0) + ' kg oldu' : 'Kilon otomatiğe döndü', rest: v => v ? 'Dinlenik nabzın ' + v + ' oldu' : 'Dinlenik nabız otomatiğe döndü', max: v => v ? 'En yüksek nabzın ' + v + ' oldu' : 'En yüksek nabız otomatiğe döndü', lthr: v => v ? 'Eşik nabzın ' + v + ' oldu' : 'Eşik nabzı otomatiğe döndü',
  wkN: v => 'Planın artık haftada ' + (+v || 2) + ' koşu', eir: () => 'Koşu günlerin değişti', shoeReminder: v => 'Ayakkabı uyarısı ' + v + ' km oldu', modelSport: v => 'Nabzın artık ' + ({TrailRun: 'patika', VirtualRun: 'sanal'}[v] || 'yol') + ' koşularından öğrenilecek', ekip: v => v ? 'Yeni ekibe geçtin' : 'Eski düzene geçtin', eirSik: v => 'Eir artık ' + ({az: 'az', sik: 'sık'}[v] || 'dengeli') + ' soracak', eirSus: () => 'Eir bu konuyu yeniden sorabilir',
  eirBil: v => v === 0 ? 'Koşu günü bildirimi kapandı' : 'Koşu günü bildirimi açıldı', eirHava: v => v === 0 ? 'Hava haberleri kapandı' : 'Hava haberleri açıldı', notif: v => !v ? 'Koşu hatırlatması kapandı' : v === 'auto' ? 'Hatırlatma saatini ' + (S.ekip ? 'Kheiron' : 'antrenör') + ' seçecek' : 'Hatırlatma saati ' + v + ' oldu', hrvAt: v => v ? 'HRV her sabah ' + v + ' saatinde sorulacak' : 'Sabah HRV sorusu kapandı', src: v => 'Yeni koşular ' + (v === 'strava' ? 'Strava\'dan' : 'Intervals.icu\'dan') + ' gelecek', tema: v => ({dark: 'Gece', light: 'Gündüz', auto: 'Telefonun'}[v]) + ' görünümüne geçtin'};
const ayarKopya = () => JSON.stringify(Object.fromEntries([...Object.keys(GERI), 'weekGoals'].map(k => [k, k === 'eir' ? S.eir && S.eir.not : k === 'tema' ? theme : S[k]]))); let AYO = null, geriT = 0;
for (const o of ['change', 'click']) { $('ayarlar').addEventListener(o, () => { AYO = ayarKopya(); }, true); $('ayarlar').addEventListener(o, () => { if (!AYO) return; const once = JSON.parse(AYO), son = JSON.parse(ayarKopya()); AYO = null; ayOzet();
  const F = Object.keys(son).concat(Object.keys(once)).filter((k, i, L) => L.indexOf(k) === i && JSON.stringify(once[k]) !== JSON.stringify(son[k])), ana = F.find(k => k !== 'eir' && k !== 'weekGoals') || F.find(k => k === 'eir'); if (ana) geriAl(GERI[ana](son[ana]), () => {
    for (const k of F) if (k === 'tema') { theme = once.tema; LS.set('kl.theme', theme); reTheme(); } else if (k === 'eir') { if (S.eir) S.eir.not = once.eir || []; } else if (once[k] === undefined) delete S[k]; else S[k] = once[k];
    LS.set('kl.set', S); ayarYaz(); if (F.includes('src')) kaynakDegis(); if (A) recompute(); notify(); hrvNotify(); ayOzet(); }); }); }
function geriAl(yazi, fn) {
  document.querySelector('.geri')?.remove(); clearTimeout(geriT); const el = document.createElement('div'); el.className = 'geri'; el.setAttribute('role', 'status');
  el.innerHTML = '<span>' + esc(yazi) + '</span><button type="button">Geri al</button>'; el.lastChild.onclick = () => { el.remove(); fn(); }; document.body.appendChild(el); geriT = setTimeout(() => el.remove(), 8000);
}
$('forgetBase').onclick=async()=>{if(BASE.busy)return banner('Harita yenileniyor. Tamamlandığında tekrar dene.');
  if(!await sor('Haritayı sil','İndirilen harita telefondan silinsin mi? İnternet varken kendisi yeniden iner. Koşularına ve rotalarına dokunulmaz.','Sil'))return;
  await idb('readwrite',s=>s.delete('yalova2'));BASE.d=null;mapMsg('Harita silindi. Hava sayfasını açınca yeniden iner.');};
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
const pingOf = (x, id, ch) => ({...ch, id, title: x.title, body: x.body, largeBody: x.body, isExactNotification: false, smallIcon: 'ic_stat_kosu', iconColor: '#F2B056', ...(x.eir && !/^(pazar|hava\.)/.test(x.eir.q) && {actionTypeId: EIR_TIP[/hatirlat/.test(x.eir.q) ? 2 : /gecti/.test(x.eir.q) ? 1 : 0]}), extra: {tab: 'antrenor', k: x.k, ...(x.eir && {eir: x.eir})}});
if ($('sNotif')) { $('sNotif').addEventListener('change', async () => { S.notif = $('sNotif').value; if (S.eir && S.eir.not) S.eir.not = S.eir.not.filter(n => n.konu !== 'hatirlat'); // buradaki seçim Eir'e söylenenin yerine geçer
  const plugin=NATIVE&&Capacitor.Plugins.LocalNotifications;
  if(S.notif&&plugin?.requestPermissions)try{
    if((await plugin.requestPermissions()).display!=='granted')banner('Bildirim izni kapalı. Android ayarlarından izin verebilirsin.');
  }catch{banner('Bildirim izni kontrol edilemedi.')} LS.set('kl.set', S); notify(); }); }
const EIR_TIP = ['eir_once', 'eir_gecti', 'eir_hatirlat'], KART_ID = 120; // Eir'in bildirim düğmeleri; Kheiron'un karar bildirimi hep aynı kimlikte
// Konuşmadan sonra uygulamadan çıkana Kheiron'un kararı tek bildirimle gelir; kart görülünce iptal olur
async function kartKur() {
  const LN = NATIVE && Capacitor.Plugins.LocalNotifications; if (!LN || !A || !S.ekip) return;
  try { await LN.cancel({notifications: [{id: KART_ID}]}); const b = notifAt() && COACH.eir.kartBildirim(A); if (b) await LN.schedule({notifications: [{...pingOf({...b, k: 'kart'}, KART_ID, await reminderChannel(LN)), schedule: {at: new Date(b.at), allowWhileIdle: true}}]}); } catch (e) { console.warn('kart bildirimi', e); }
}
async function notify() {
  const LN = NATIVE && Capacitor.Plugins.LocalNotifications; if (!LN || !A) return;
  try {
    let perm = await LN.checkPermissions?.();
    // Android 13+: izin istenmeden hiçbir bildirim görünmez. Bir kez kendiliğinden sorulur, reddedilirse Ayarlar'dan açılır.
    if (perm && perm.display !== 'granted' && notifAt() && !LS.get('kl.notifAsk', 0)) { LS.set('kl.notifAsk', 1); perm = await LN.requestPermissions(); }
    if (perm && perm.display !== 'granted') return;
    await LN.cancel({notifications: NOTIF_IDS.map(id => ({id}))});
    if (!notifAt()) return kosuWatch();
    if (S.ekip) await LN.registerActionTypes({types: ['gun.once.kolay', 'gun.gecti', 'gun.hatirlat'].map((q, i) => ({id: EIR_TIP[i], actions: COACH.eir.EYLEM(q)}))}).catch(() => {});
    const ch = await reminderChannel(LN), o = {hm: notifAt(), name: st.profile?.first_name, stale: Date.now() - st.lastSync > 6 * 36e5 || st.perfLeft > 0, eir: kaynakVar()}, L = COACH.pings(A, o).slice(0, NOTIF_IDS.length), out = L.map((x, i) => ({...pingOf(x, NOTIF_IDS[i], ch), schedule: {at: new Date(x.at), allowWhileIdle: true}}));
    if (S.ekip) { COACH.eir.bilYaz(A, L.filter(x => x.eir && x.eir.sor).map(x => ({at: x.at, q: x.eir.q, d: x.eir.d}))); eirYaz(); }
    if (out.length) await LN.schedule({notifications: out});
    kosuWatch(out, S.ekip ? COACH.eir.havaHazir(A, L.map((x, i) => ({id: NOTIF_IDS[i], at: x.at, k: x.k, hava: x.eir && /^hava\./.test(x.eir.q)})), () => COACH.pings(A, {...o, havasiz: true})) : []);
  } catch (e) { console.warn('bildirim', e); }
}
// Koşu Intervals.icu'ya ya da Strava'ya düşünce uygulama kapalıyken haber (KosuJob.java; Intervals.icu APK 1.17'den beri): anahtarlar, son koşunun bitişi ve antrenörün hazır cümleleri telefona yazılır.
// Eski APK'da eklenti yoktur, sessizce atlanır.
const kosuP = () => NATIVE && Capacitor.isPluginAvailable?.('Kosu') && Capacitor.Plugins.Kosu || null;
function kosuWatch(sent = [], hava = []) {
  const K = kosuP(); if (!K) return;
  const c = AUTH.c, r = st.runs[0], on = !!(notifAt() && kaynakVar() && r), son = r ? Math.floor(r.t / 1000) + Math.round(r.time || 300) : 0; // son: bundan önce başlayan koşu haber verilmez. Aynı koşu öteki hesapta birkaç saniye geç başlasa da koşunun içinde kalır, iki kez haber verilmez
  // after: eski APK'lar yalnız bunu bilir ve yalnız Strava'ya bakar; Strava yoksa 0 gider. Ne Strava ne Intervals.icu varsa telefon arkada koşu aramaz, yalnız havaya bakar
  K.set({on, id: c.id || '', secret: c.secret || '', access: c.access || '', refresh: c.refresh || '', exp: c.exp || 0, after: c.refresh ? son : 0, son, icuKey: icuOnce() ? ICU.key : '', icuId: ICU.id || '', say: on ? JSON.stringify({...COACH.runPings(A), pings: sent.map(x => ({id: x.id, at: +x.schedule.at, k: x.extra.k})), hava}) : ''}).catch(() => {});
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
      out.push({id: HRV_IDS[k], channelId: 'kau_hrv_v1', title: 'Sabah HRV', body: 'Bu geceki HRV kaç? Değer ' + hrvYer() + ' yazar. Buraya yazıp gönderebilirsin.', actionTypeId: 'kau_hrv', schedule: {at, allowWhileIdle: true}, smallIcon: 'ic_stat_kosu', iconColor: '#F2B056', extra: {hrv: d}});
    }
    if (out.length) await LN.schedule({notifications: out});
  } catch (e) { console.warn('hrv bildirimi', e); }
}
if ($('sHrv')) { $('sHrv').addEventListener('change', async () => { S.hrvAt = $('sHrv').value; LS.set('kl.set', S);
  const plugin = NATIVE && Capacitor.Plugins.LocalNotifications;
  if (S.hrvAt && plugin?.requestPermissions) try { if ((await plugin.requestPermissions()).display !== 'granted') banner('Bildirim izni kapalı. Android ayarlarından izin verebilirsin.'); } catch { banner('Bildirim izni kontrol edilemedi.'); }
  hrvNotify(); renderRec(); }); }
if (NATIVE && Capacitor.Plugins.LocalNotifications) Capacitor.Plugins.LocalNotifications.addListener('localNotificationActionPerformed', e => {
  const d = e && e.notification && e.notification.extra && e.notification.extra.hrv, q = e && e.notification && e.notification.extra && e.notification.extra.eir;
  location.hash = 'antrenor';
  if (q && COACH.eir.SOZ[q.q]) { EIRB = {...q, n: /^\d$/.test(e.actionId) ? +e.actionId : null}; return void setTimeout(eirBekleyen, 1500); } // eşitleme sürüyorsa bitince açılır (sync)
  if (!d || !/^\d{4}-\d\d-\d\d$/.test(d)) return;
  const v = hrvVal(e.inputValue);
  if (e.actionId === 'gir' && v != null) { const q = LS.get('kl.hrvQ', {}); q[d] = v; LS.set('kl.hrvQ', q); if (hrvFlush()) hrvSaved(); banner('HRV kaydedildi: ' + v + ' ms.'); }
  else { if (e.actionId === 'gir') banner('HRV okunamadı: 10 ile 250 arasında bir sayı yaz.'); hrvFocus = 1; if (HC.ready) renderRec(); }
});

/* ---------- çizim yönlendirici ---------- */
function renderHeader() {
  const name = st.profile ? ((st.profile.first_name || '') + ' ' + (st.profile.last_name || '')).trim() : '';
  $('who').textContent = name || 'Koşucu'; bosYaz();
}
// Hiç koşu yokken sekmelerin yerine ne yapılacağı yazar (yalnız Ayarlar açık kalır)
function bosYaz() {
  const bos = NATIVE && !st.runs.length, v = bos && kaynakVar(); document.body.classList.toggle('bos', bos); if (!bos) return;
  $('bosMetin').innerHTML = busy ? '<h2>Koşuların alınıyor</h2><p>Geçmişin uzunsa bu birkaç dakika sürebilir.</p>' : v ? '<h2>Henüz koşun yok</h2><p>Bağlantın kurulu. İlk koşunu yapıp saatini telefonunla eşitleyince seviyen, planın ve koşunun incelemesi burada açılır.</p><button type="button" class="go" data-bos="bak">Koşulara yeniden bak</button><button type="button" class="ghost" data-bos="kur">Bağlantını gözden geçir</button>'
    : '<h2>Koşularını bağla</h2><p>Saatini ya da koşu dosyalarını ekleyince seviyen, planın ve koşularının incelemesi burada açılır.</p><button type="button" class="go" data-bos="kur">Saatini bağla</button>';
}
$('bosMetin').addEventListener('click', e => { const k = e.target.dataset.bos; if (k === 'bak') { if (src) sync(true); else basla(); bosYaz(); } else if (k) location.hash = 'kurulum/saat'; });
// Her sekme veri değişince bir kez çizilir (animasyonlar tekrar oynar)
function render() {
  renderHeader(); if (KUR.acik) return; // kurulum açıkken sayfa görünmez, grafikler ölçülemez; kapanınca route çizer
  const id = [...TABS, 'ayarlar', 'defter'].find(t => !$(t).hidden) || 'karakter';
  if (!shown[id]) {
    if (id === 'defter') return DFO.ilk || !DEFTER.suruyor() ? renderDefter() : undefined; // arkada süren eşitleme açılışı yarıda kesmesin
    yapSayfa(id); shown[id] = true;
  }
  if (id === 'kosular') listeGel(); if (id !== 'karakter') canli($(id), id); onHazirla();
}
const yapSayfa = id => COACH.toplu(() => { if (id === 'ayarlar') { safe(renderInv); safe(ayOzet); } else if (id === 'karakter') renderKarakter(); else if (id === 'antrenor') renderAntrenor(); else if (id === 'analiz') renderAnaliz(); else if (id === 'kosular') renderKosular(); else renderRoute(); });
// Koşular ve Analiz, telefon boştayken arkada hazırlanır: sekmeye basınca bekletmez. Dokunma ve kaydırma sürerken başlamaz
let onT = 0, sonDok = 0; for (const e of ['pointerdown', 'touchmove', 'scroll']) addEventListener(e, () => { sonDok = Date.now(); }, {passive: true});
function onHazirla() {
  clearTimeout(onT); onT = setTimeout(() => {
    const id = A && !document.hidden && ['kosular', 'analiz'].find(t => !shown[t] && $(t).hidden); if (!id) return;
    (window.requestIdleCallback || (f => f()))(() => { if (shown[id] || !$(id).hidden) return; if (Date.now() - sonDok < 700) return onHazirla(); try { yapSayfa(id); shown[id] = true; } catch (e) { return console.warn('arkada hazırlanamadı', id, e); } onHazirla(); });
  }, 1200);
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
const ICUS = () => (ICUS.k === ICU.key + '|' + ICU.id ? ICUS.s : (ICUS.k = ICU.key + '|' + ICU.id, ICUS.s = DATA.intervalsSource(ICU)));
// İlk kurulum ve saat bağlama ekranları (kurulum.js)
const KUR = KURULUM({$, esc, num, LS, st, PS, HC, S, NATIVE, DATA, SAAT, DOSYA, ICU, AUTH, icuBagla, stravaGit, recompute, sync, basla, ayarYaz, bagli: () => kaynakVar(), mesgul: () => busy || HC.busy, kilo: () => icuKg() || (st.profile && st.profile.weight) || null});
// Koşular bir hesaptan, Health Connect'ten ya da dosyadan gelebilir: biri varsa uygulama çalışır
const kaynakVar = () => bagli() || KUR.saglik.on || st.runs.some(r => r.yer);
// kim: 'strava' ya da 'icu' verilirse doğrudan onun adımı açılır
function setupScreen(msg, kim) { KUR.ac(msg, kim); }
function stravaGit(id, secret) {
  if (!/^\d+$/.test(id) || secret.length < 20) return setupScreen('Client ID sayı, Client Secret uzun bir metin olmalı.', 'strava');
  AUTH.c = {id, secret};
  // 6 OAuth state: dönüşteki kod yalnız bu uygulamanın başlattığı isteğe aitse kabul edilir (başka bir uygulamanın kosulab:// bağlantısıyla kod sokmasına karşı)
  const state = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); LS.set('kl.oauth', state);
  Capacitor.Plugins.Browser.open({url: DATA.STRAVA.oauth + '/mobile/authorize?client_id=' + id + '&redirect_uri=' + encodeURIComponent(REDIRECT) + '&response_type=code&approval_prompt=auto&scope=read,activity:read_all,profile:read_all&state=' + state});
}
// Anahtar önce denenir, çalışıyorsa yazılır: yanlış yapıştırılan anahtar çalışan bağlantıyı bozmaz. Bağlandıysa true döner
async function icuBagla(key, id, yaz) {
  if (!key) return yaz('Önce API key\'i yapıştır.'); yaz('Deneniyor…');
  try { const L = await DATA.intervalsSource({key, id}).list(Date.now() - 30 * DAY); if (L.owner && st.icuOwner && L.owner !== st.icuOwner) return yaz(icuHata('other_owner')); }
  catch (e) { return yaz(e.code === 'needs_reauth' ? 'Intervals.icu bu anahtarı kabul etmedi. Developer Settings sayfasındaki API key\'i yeniden kopyala.' : icuHata(e.code || 'offline')); }
  ICU.key = key; ICU.id = id; LS.set('kl.icu', ICU); banner(''); yaz('Bağlandı.'); $('icuForm').open = false; hcSync(true).then(basla); return true;
}
const REST = DATA.restSource(AUTH), mkSrc = o => DATA.kaynak(REST, ICUS(), {strava: !!AUTH.c.refresh, icu: !!ICU.key, ...o}, id => st.runs.find(r => r.id === id));
function basla() { src = mkSrc(); ensureBase(); wxFresh(); hcSync(); sync(); baglantiYaz(); KUR.tani(); } // hava ve harita senkronu beklemez
// Kaynak değişince: Strava'ya dönülürse geçiş anı unutulur, Intervals'a yeniden geçişte o güne kadarki koşular yine olduğu gibi kalır
function kaynakDegis() { if (S.src === 'strava') { delete st.icuFrom; delete st.icuFull; DATA.save(st); } sync(); }
function baglantiYaz() {
  if (!NATIVE) return; const str = !!AUTH.c.refresh, dur = (id, on) => { $(id).textContent = on ? 'Bağlı' : 'Bağlı değil'; $(id).className = on ? 'ok' : ''; };
  dur('icuDur', ICU.key); dur('strDur', str); $('kayS').hidden = !(str && ICU.key); for (const r of $('kayS').querySelectorAll('input')) r.checked = r.value === (icuOnce() ? 'icu' : 'strava');
  $('icuFormT').textContent = ICU.key ? 'Bağlantıyı değiştir' : 'Nasıl bağlanır?'; $('icuBak').hidden = $('icuKes').hidden = !ICU.key; if (document.activeElement !== $('icuKey')) { $('icuKey').value = ICU.key || ''; $('icuId').value = ICU.id || ''; }
  $('strForm').hidden = !str; $('strGoB').hidden = str; $('strTxt').textContent = str ? 'Strava\'daki ayakkabıların ve Intervals.icu\'da bulunmayan koşuların buradan gelir.' : 'Koşularını Strava\'dan da okuyabilirsin. Bunun için Strava\'nın verdiği bir API anahtarı gerekir, Strava bunu yalnız ücretli üyelere açıyor.';
  const h = KUR.saglik, n = st.runs.filter(r => r.src === 'dosya').length; $('hcnS').hidden = !KUR.hcVar; $('notKapali').hidden = bagli(); dur('hcnDur', h.on); $('hcnGo').hidden = !!h.on; $('hcnKes').hidden = !h.on; $('hcnRota').innerHTML = h.on ? KUR.rotaYer() : '';
  $('dosDur').textContent = n ? n + ' koşu' : ''; $('dosGeri').hidden = !LS.get('kl.dosya', []).some(id => st.runs.some(r => r.id === id));
  $('hwKart').hidden = !!S.saat && S.saat !== 'huawei'; $('hrvYer').textContent = S.saat === 'huawei' ? 'Huawei bunu başka uygulamalara göndermiyor, bu yüzden sabahları kendin yazarsın. Değeri ' + hrvYer() + ' bulursun.' : 'Saatin HRV\'yi paylaşıyorsa değer kendiliğinden gelir. Paylaşmıyorsa sabahları kendin yazabilirsin. Değer ' + hrvYer() + ' yazar.';
  ayOzet();
}
$('hcnGo').addEventListener('click', async () => { if (await KUR.saglikBagla(t => { $('hcnMsg').textContent = t; })) { $('hcnMsg').textContent = ''; basla(); } });
$('hcnKes').addEventListener('click', async () => { if (!await sor('Bağlantıyı kes', 'Health Connect\'ten artık koşu, uyku ve nabız gelmeyecek. Telefondaki kayıtların silinmez.', 'Bağlantıyı kes')) return; KUR.saglikKes(); if (kaynakVar()) basla(); else { src = null; syncUI('err', 'Bağlı hesap yok'); baglantiYaz(); } });
$('hcnRota').addEventListener('click', e => { if (e.target.dataset.kur === 'rota') KUR.rotaAl(t => { $('hcnMsg').textContent = t; }); });
$('dosGo').addEventListener('click', () => KUR.dosyaIste(t => { $('dosMsg').textContent = t; }, baglantiYaz));
$('dosGeri').addEventListener('click', async () => { const n = LS.get('kl.dosya', []).filter(id => st.runs.some(r => r.id === id)).length; if (!await sor('Son eklenenleri çıkar', 'Dosyadan en son eklediğin ' + n + ' koşu uygulamadan silinecek. Dosyaların durur, istersen yeniden ekleyebilirsin.', 'Çıkar')) return; await KUR.dosyaGeri(); $('dosMsg').textContent = n + ' koşu çıkarıldı.'; baglantiYaz(); });
$('kayS').addEventListener('change', e => { S.src = e.target.value; LS.set('kl.set', S); kaynakDegis(); });
$('icuKes').addEventListener('click', async () => { if (!await sor('Bağlantıyı kes', 'Intervals.icu\'dan artık koşu, uyku ve dinlenik nabız gelmeyecek. Telefondaki kayıtların silinmez. Yeniden bağlamak için API key gerekir.', 'Bağlantıyı kes')) return; ICU.key = ''; ICU.id = ''; LS.set('kl.icu', ICU); hcMsg(''); if (kaynakVar()) basla(); else { src = null; syncUI('err', 'Bağlı hesap yok'); baglantiYaz(); } });
async function nativeBoot() {
  const {App, Browser} = Capacitor.Plugins;
  if (!nativeBoot.on) { nativeBoot.on = 1; // Yenile boot()'u yeniden çağırabilir: dinleyiciler bir kez eklenir
  App.addListener('appUrlOpen', async ({url}) => {
    if (url.startsWith('kosulab://antrenor')) { location.hash = 'antrenor'; if (src) sync(); return; } // koşu bildirimine dokunuldu
    if (!url.startsWith(REDIRECT)) return; Browser.close().catch(() => {});
    const q = new URL(url.replace(REDIRECT, 'https://localhost')).searchParams;
    const want = LS.get('kl.oauth', null); localStorage.removeItem('kl.oauth');
    if (!want || q.get('state') !== want) return setupScreen('Bu bağlantı isteği uygulamadan başlatılmamış ya da süresi geçmiş. "Strava ile bağlan"a yeniden bas.', 'strava');
    if (!q.get('code')) return setupScreen('Strava izni verilmedi. Tekrar dene ve izinleri onayla.', 'strava');
    if (!/activity:read_all/.test(q.get('scope') || '')) return setupScreen('Koşuları okuma izni ("activities") işaretli değildi. Tekrar dene ve tüm kutuları işaretle.', 'strava');
    try { await AUTH.exchange({code: q.get('code'), grant_type: 'authorization_code'}); banner(''); basla(); if (KUR.acik) KUR.sonrasi(); } catch (e) { setupScreen('Bağlantı kurulamadı: Client ID ya da Secret yanlış olabilir.', 'strava'); }
  });
  App.addListener('resume', () => { hcSync(); if (Date.now() - st.lastSync < 10 * 60e3) return; if (src) { sync(); wxFresh(); ensureBase(); } }); // 5.8 10 dakikadan kısa aradan dönünce Strava'ya yeniden gidilmez
  }
  baglantiYaz(); if (!kaynakVar()) { syncUI('err', 'Bağlı hesap yok'); KUR.basta(INFO && INFO + ' Anahtarlar yedeğe girmediği için bağlantıyı yeniden kur.'); return; }
  basla();
}
if (NATIVE) for (const e of document.querySelectorAll('.nat')) e.hidden = false;
ayarYaz(); ayOzet();
for (const id of ['stravaGo', 'stravaYen']) $(id).addEventListener('click', () => setupScreen('', 'strava'));
$('stravaReset').addEventListener('click', async () => { if (!await sor('Bağlantıyı kes', (ICU.key ? 'Yeni koşuların Intervals.icu\'dan gelmeye devam eder, Strava\'dan gelen ayakkabılarına yeni koşuların yazılsın istersen Ayarlar › Ayakkabıların bölümünden giydiğini seç.' : 'Uygulamaya yeni koşu gelmeyecek.') + ' Telefondaki koşuların silinmez. Yeniden bağlamak için Client ID ve Client Secret gerekir.', 'Bağlantıyı kes')) return;
  AUTH.c = {}; delete REST.budget.owner; if (kaynakVar()) return basla(); src = null; syncUI('err', 'Bağlı hesap yok'); baglantiYaz(); notify(); });
$('perfRetry').addEventListener('click', () => { for (const id in st.perf) { const p = st.perf[id]; if (p.err) { if (p.hr || Object.keys(p.be || {}).length) delete p.err; else delete st.perf[id]; } } DATA.save(st); sync(true); }); // indirilemeyen nabız kayıtlarını hemen yeniden dene

async function boot() {
  if (!boot.db) { boot.db = 1; const O = await DATA.open(st, PS); HC.d = O.well || null; HC.ready = 1; hrvFlush(); hrvState(); const nA = await aynaOku(); if (nA) { INFO = 'Telefondaki veri silinmişti; uygulama klasöründeki yedekten ' + nA + ' koşu geri yüklendi.'; banner(''); } } // 4.1 Yenile boot'u yeniden çağırır: yükleme bir kez
  kEksikler();
  buildRoutes(); route(); dbState();
  // İlk çizim başarıyla biterse hazır sinyali ver.
  if (st.runs.length) { recompute(); syncUI('', 'Telefonda ' + st.runs.length + ' koşu'); }
  if (window.appReady && !screenFailures.size) appReady(); // ilk çizim hatasız bitti: güncelleme paketi sağlam (update.js)
  if (NATIVE) return nativeBoot();
  const mcp = window.claude ? await window.claude.use('mcp') : null;
  if (!mcp) { syncUI('err', st.runs.length?'Bağlantı yok, '+st.runs.length+' koşu':'Bağlantı yok'); if(st.runs.length)return banner('Strava\'ya ulaşılamıyor; telefonda kayıtlı koşuları görüyorsun.'+(st.lastSync?' Son güncelleme: '+new Date(st.lastSync).toLocaleString('tr-TR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+'.':'')); banner('Bu uygulama Strava verini claude.ai üzerinden okur. Claude uygulamasında ya da claude.ai\'da, Strava bağlıyken aç.'); return; }
  src = DATA.mcpSource(mcp);
  await sync(); wxFresh();
}
boot();
}

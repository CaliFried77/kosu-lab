// Antrenör laboratuvarı (Aşama 1): sentetik koşucular antrenörün dediğini 16 hafta boyunca yaşar ya da kendi bildiğini koşar;
// her gün Bugün önerisi, haftalık plan ve gerekçe değişmezlere göre denetlenir. Kerem'in verisi depoya girmez: "sert" koşucu
// onun 1 Eyl–20 Ara 2026 düzenini taklit eder (çarşamba 5–7,5 km eşik üstü, pazar 10,7 km rahat uzun koşu).
// Çalıştır: node test/lab.js   (LAB_DUMP=dosya: gün gün döküm; KOSU_SRC: kaynak dizini)
process.env.TZ = 'Europe/Istanbul';
const SRC = process.env.KOSU_SRC || require('path').join(__dirname, '../app');
global.RM = require(SRC + '/model.js'); const C = require(SRC + '/coach.js');
const DAY = 864e5, LT = 184, S0 = { rest: 55, max: 197, lthr: LT };
const START = Date.parse('2026-09-07T00:00:00+03:00'), WEEKS = 16; // pazartesi
const vAt = hr => 3.25 + (hr - LT) / 30; // gerçek nabız–hız ilişkisi (m/s)
const HARD = ['thr', 'int', 'spd', 'long'], Q = ['thr', 'int', 'spd'], RUN = ['easy', 'rec', 'long', 'thr', 'int', 'spd'];
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function mkRun(D, t, km, hr) {
  const v = vAt(hr), id = 'r' + D.runs.length, dist = km * 1000, be = {};
  const f = hr >= 0.95 * LT ? 1 : 1.04; // sert koşuda en iyi eforlar ortalamaya yakın
  if (dist >= 1000) be.Fastest1k = 1000 / (v * 1.04 / f); if (dist >= 1609) be.FastestMile = 1609 / (v * 1.03 / f);
  if (dist >= 5000) be.Fastest5k = 5000 / v; if (dist >= 10000) be.Fastest10k = 10000 / v;
  D.runs.push({ id, t, dist, time: Math.round(dist / v), v, sport: 'Run', name: 'Koşu', wx: null });
  D.perf[id] = { hr, mx: Math.min(197, hr + 12), be };
}
// koşucunun geçmişi: başlangıçtan önceki 12 hafta kendi düzeni
function history(kind) {
  const D = { runs: [], perf: {}, lt: {}, dec: {} };
  for (let w = 12; w >= 1; w--) {
    const mon = START - w * 7 * DAY;
    if (kind === 'sert') { mkRun(D, mon + 2 * DAY + 22 * 36e5, w % 2 ? 5 : 7.5, 0.99 * LT); mkRun(D, mon + 6 * DAY + 22 * 36e5, 10.7, 0.885 * LT); }
    else if (kind === 'dort') { for (const d of [0, 2, 4]) mkRun(D, mon + d * DAY + 19 * 36e5, 7, 0.86 * LT); mkRun(D, mon + 6 * DAY + 10 * 36e5, 12, 0.86 * LT); }
    else { mkRun(D, mon + 1 * DAY + 19 * 36e5, 7, 0.86 * LT); mkRun(D, mon + 5 * DAY + 10 * 36e5, w % 2 ? 9 : 5, w % 2 ? 0.86 * LT : 0.97 * LT); }
  }
  return D;
}
// önerinin uygulanması: metindeki km, yoksa dakika
function execute(D, t, w) {
  const km = /(\d+(?:,\d)?) km/.exec(w.text), mm = /(\d+)–(\d+) dk/.exec(w.text), cap = /En fazla (\d+) dk/.exec(w.text);
  const hr = { easy: 0.86, long: 0.86, rec: 0.81, thr: 0.93, int: 0.92, spd: 0.93 }[w.kind] * LT;
  const dist = km ? +km[1].replace(',', '.') : (mm ? (+mm[1] + +mm[2]) / 2 : cap ? cap[1] * 0.85 : 35) * 60 * vAt(hr) / 1000;
  if (dist > 0.5) mkRun(D, t, dist, hr);
}
const isHardRun = (A, r) => { const c = C.classify(r, A); return ['race', 'thr', 'tempo', 'int', 'prog', 'ltempo'].includes(c.k) || c.k === 'long' && c.f >= 0.9; };
const isLongRun = (A, r) => C.classify(r, A).k === 'long' || C.classify(r, A).k === 'ltempo';
const calDays = (a, b) => Math.round((C.dayStart(a) - C.dayStart(b)) / DAY);
const median = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };

const athletes = [
  { name: 'uyumlu-2', base: 'uyumlu', wkN: 2, mode: 'follow' },
  { name: 'uyumlu-4', base: 'dort', wkN: 4, mode: 'follow' },
  { name: 'ikiden üçe', base: 'sert', wkN: 3, mode: 'follow' }, // haftada 2 sert düzenden 3 koşuya geçen, planı izleyen
  { name: 'uyumlu-5', base: 'dort', wkN: 5, mode: 'follow' },
  { name: 'sert (Kerem düzeni)', base: 'sert', wkN: 2, mode: 'own' },
  { name: 'düzensiz', base: 'uyumlu', wkN: 3, mode: 'skip' },
];
const fails = [], dump = [], report = [];
for (const a of athletes) {
  seed = 7; const D = history(a.base), S = { ...S0, wkN: a.wkN }, V = {}, bad = (k, t, info) => { (V[k] = V[k] || []).push(new Date(t).toISOString().slice(0, 10) + ' ' + info); };
  let deloads = 0, longWeeks = 0, weeks = 0, prevTarget = null, weekLong = false, firstT = null, lastT = null, pause = 0;
  for (let d = 0; d < WEEKS * 7; d++) {
    const t = START + d * DAY + 18 * 36e5, A = C.analyze(D, S, t), w = C.coach(A), P = C.weekPlan(A), dow = d % 7;
    const txt = [w.type, w.text, w.why].join(' ');
    dump.push(a.name + ' ' + new Date(t).toLocaleDateString('tr-TR', { weekday: 'short', day: '2-digit', month: '2-digit' }) + ' | ' + w.type + ' | ' + w.text + ' | ' + w.why + ' | plan ' + P.targetKm + ' km ' + P.ses.map(s => s.k + (s.opt ? '?' : '') + ':' + s.km + (s.done ? '✓' : '')).join(' '));
    if (dow === 0) { if (P.L30 >= 3 && P.ses.some(s => s.km > P.L30 * 1.1 + 0.05)) bad('tek seans sıçraması (> L30 × 1,1)', t, P.L30 + ' / ' + P.ses.map(s => s.km)); if (P.deload) deloads++; prevTarget = P.targetKm; if (d) { weeks++; if (weekLong) longWeeks++; } weekLong = false; if (d === 7 * 4) firstT = P.targetKm; lastT = P.targetKm; }
    if (w.kind === 'long') weekLong = true;
    if (/NaN|undefined|null|\[object/.test(txt)) bad('bozuk metin', t, txt.slice(0, 80));
    // V1 sert günün ertesi sert yok
    const yest = A.runs.filter(r => C.lday(r.t) === C.lday(t) - 1);
    if (HARD.includes(w.kind) && yest.some(r => isHardRun(A, r) || isLongRun(A, r))) bad('ardışık sert gün', t, w.type);
    // V2 plan dışı koşu: haftada 2–3 koşana toparlanma koşusu, plan bitmişken koşu
    const open = P.ses.filter(s => !s.done && !s.opt);
    if (w.kind === 'rec' && a.wkN <= 3 && !P.ses.some(s => s.k === 'rec')) bad('plan dışı toparlanma koşusu', t, w.text.slice(0, 50));
    if (RUN.includes(w.kind) && !open.length) bad('plan bitmişken koşu', t, w.type);
    // V4 bu hafta sert koşu yapıldıysa ikinci kalite yok (haftada ≤ 3 koşu)
    const wk = A.runs.filter(r => r.t >= C.weekStart(t) && r.t <= t && !(A.part && A.part[r.id]));
    if (Q.includes(w.kind) && a.wkN <= 3 && wk.some(r => isHardRun(A, r))) bad('haftada ikinci sert seans', t, w.type);
    // V7 Bugün kartı ile planın aynı seansı
    if (w.ses >= 0 && !w.cut && P.ses[w.ses] && P.ses[w.ses].k !== w.kind) bad('Bugün ≠ plan', t, w.kind + ' / ' + P.ses[w.ses].k);
    // V9 olağan ara için plazma uyarısı
    const gaps = A.recent.slice(1).map((r, i) => calDays(r.t, A.recent[i].t)).filter(g => g > 0), cd = A.runs.length ? calDays(t, A.runs.at(-1).t) : 99;
    if (/plazma/.test(w.why) && gaps.length >= 3 && cd < Math.max(...gaps)) bad('olağan arada plazma uyarısı', t, cd + ' gün, en uzun olağan ara ' + Math.max(...gaps));
    // V10 hedef olağan haftadan düşük (düzenli koşucu)
    const k4 = [1, 2, 3, 4].map(i => A.runs.filter(r => r.t >= C.weekStart(t) - i * 7 * DAY && r.t < C.weekStart(t) - (i - 1) * 7 * DAY).reduce((s, r) => s + r.dist / 1000, 0));
    if (dow === 0 && !P.deload && k4.every(x => x > 0) && P.targetKm < 0.9 * median(k4)) bad('hedef olağan haftadan düşük', t, P.targetKm + ' < ' + median(k4).toFixed(1));
    // V11 haftalık takvim değişmezleri: geçmiş güne oturum yok, güne en çok bir oturum, sert oturumlar arası ≥ 2 gün (kalite-kalite ≥ 3)
    {
      const cal = C.calendar(A, P), todayD = C.lday(t), placed = cal.days.filter(x => x.si != null);
      if (cal.days.some(x => x.d < todayD)) bad('takvimde geçmiş gün', t, cal.days.map(x => x.d).join());
      if (new Set(cal.days.map(x => x.d)).size !== cal.days.length || new Set(placed.map(x => x.si)).size !== placed.length) bad('takvimde güne birden fazla oturum', t, JSON.stringify(placed.map(x => [x.d, x.si])));
      const hards = placed.filter(x => HARD.includes(x.k));
      for (let i = 0; i < hards.length; i++) for (let j = i + 1; j < hards.length; j++) {
        const minGap = Q.includes(hards[i].k) && Q.includes(hards[j].k) ? 3 : 2;
        if (Math.abs(hards[i].d - hards[j].d) < minGap) bad('takvimde sert oturumlar yakın', t, hards[i].k + '@' + hards[i].d + ' ' + hards[j].k + '@' + hards[j].d);
      }
      const say = C.calSay(cal, cal.days[0].d);
      if (/NaN|undefined|null|\[object|\d\.\d|\//.test(say)) bad('takvim söylemi bozuk', t, say);
    }
    // V12 Bugün kartı takvimin bugünkü oturumudur (22 Ara: takvim "yarın interval" derken ertesi gün kart "kolay koşu" diyordu); 5 koşuda sert günün ertesi kolay, toparlanma olur
    { const k0 = C.calendar(A, P).days[0].k || 'rest'; if (!w.cut && w.kind !== 'done' && w.kind !== k0 && !(a.wkN === 5 && k0 === 'easy' && w.kind === 'rec')) bad('Bugün ≠ takvim', t, w.kind + ' / ' + k0); }
    // V13 planı birebir izleyen koşucu kendi yük kapımıza takılmaz; V14 anlamsız kısa oturum yok
    if (a.mode === 'follow' && C.load14(A).spike) bad('planı izleyen yük kapısına takıldı', t, JSON.stringify(C.load14(A)));
    if (P.L30 >= 3 && P.ses.some(s => !s.done && !s.opt && s.km < 3)) bad('3 km altı oturum', t, P.ses.map(s => s.km).join());
    // V15 boş gün varken art arda koşu yok (haftada en çok 3 koşu)
    if (a.mode === 'follow' && a.wkN <= 3 && RUN.includes(w.kind) && yest.length) bad('art arda koşu günü', t, w.type);
    // koşucunun hareketi
    if (a.mode === 'own') { if (dow === 2) mkRun(D, t + 4 * 36e5, d % 14 < 7 ? 5 : 7.5, 0.99 * LT); if (dow === 6) mkRun(D, t + 4 * 36e5, 10.7, 0.885 * LT); }
    else if (RUN.includes(w.kind)) {
      if (a.mode === 'skip') { if (pause > 0) { pause--; continue; } if (rnd() < 0.05) { pause = 9; continue; } if (rnd() < 0.3) continue; }
      execute(D, t + 36e5, w);
    }
  }
  // V3 uyumlu koşucu haftada wkN'den fazla koşmaz; V5 uzun koşu haftaların en az yarısında önerilir
  if (a.mode === 'follow') for (let wkI = 0; wkI < WEEKS; wkI++) { const n = D.runs.filter(r => r.t >= START + wkI * 7 * DAY && r.t < START + (wkI + 1) * 7 * DAY).length; if (n > a.wkN) bad('haftada fazla koşu', START + wkI * 7 * DAY, n + ' > ' + a.wkN); }
  if (a.mode === 'follow' && (deloads < 3 || deloads > 4)) bad('3 + 1 hafifletme haftası', START, deloads + ' / 16 hafta');
  if (a.mode !== 'skip' && longWeeks < weeks / 2) bad('uzun koşu önerilmiyor', START, longWeeks + '/' + weeks + ' hafta');
  const sim = D.runs.filter(r => r.t >= START), hardT = sim.filter(r => D.perf[r.id].hr >= 0.9 * LT).reduce((s, r) => s + r.time, 0) / (sim.reduce((s, r) => s + r.time, 0) || 1);
  report.push(a.name.padEnd(20) + ' koşu ' + sim.length + ', hedef ' + firstT + ' → ' + lastT + ' km, hafif hafta ' + deloads + ', uzun koşulu hafta ' + longWeeks + '/' + weeks + ', sert süre payı %' + Math.round(hardT * 100));
  for (const [k, l] of Object.entries(V)) { fails.push(a.name + ': ' + k + ' ×' + l.length + ' (' + l.slice(0, 2).join('; ') + ')'); }
}
if (process.env.LAB_DUMP) require('fs').writeFileSync(process.env.LAB_DUMP, dump.join('\n'));
console.log(report.join('\n'));
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('laboratuvar tamam');

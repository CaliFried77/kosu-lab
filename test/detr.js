// Sentetik: bilinen ara etkisi (k atım × ln(ara)) olan koşucu; detraining() eğimi geri bulmalı
// Çalıştır: node test/detr.js   (kaynak: KOSU_SRC ya da ../app)
const SRC=process.env.KOSU_SRC||process.argv[2]||require('path').join(__dirname,'../app'); global.RM=require(SRC+'/model.js'); const C=require(SRC+'/coach.js');
let seed=3; const fails=[]; const rnd=()=>(seed=seed*16807%2147483647)/2147483647, gauss=()=>Math.sqrt(-2*Math.log(rnd()))*Math.cos(2*Math.PI*rnd());
for (const k of [0, 3, 6]) { const runs=[],perf={}; let t=Date.UTC(2025,0,1);
  for (let i=0;i<150;i++){ const gap=[1,2,2,3,3,4,5,7,9,14,21][Math.floor(rnd()*11)]; t+=gap*864e5; const v=2.5+rnd()*1.2, id='r'+i;
    runs.push({id,t,dist:v*2400,time:2400,v,wx:null}); perf[id]={hr:95+22*v+k*Math.log(gap)+gauss()*3, mx:190, be:{}}; }
  const A=C.analyze({runs,perf,lt:{}},{},t+864e5), D=C.detraining(A);
  console.log('gerçek k·ln2 =', (k*Math.LN2).toFixed(2), ' bulunan', D.perDbl.toFixed(2), '±', (D.se*Math.LN2).toFixed(2), 'anlamlı', D.sig, 'n', D.pts.length);
  if (Math.abs(D.perDbl-k*Math.LN2) > 3*D.se*Math.LN2) fails.push('k='+k+': eğim 3 standart hatadan fazla saptı');
  if (D.sig !== (k>0)) fails.push('k='+k+': anlamlılık '+D.sig+' (beklenen '+(k>0)+')'); }
// Kart: koşudan saatler sonra kayıp yazılmaz (Kerem, 30 Ara: gece yarısını geçince 15 saat "1 gün ara" sayılıp plazma −%0,8 yazıyordu); artış yalnız sert ya da çok uzun koşudan sonra
{ const H=36e5, now=new Date(2026,11,30,15,16).getTime(), chk=(n,ok,i)=>{ if(!ok) fails.push(n+' '+JSON.stringify(i)); };
  const kur=(saat,{sert=0,dk=39,n=60,ara=3,hr=1,gun=now}={})=>{ const runs=[],perf={}; let son=gun-saat*H; for(let i=0;i<n;i++){ const q=i?i%3===0:sert, v=q?3.16:2.6, time=(i?39:dk)*60; runs.unshift({id:'k'+i,t:son-time*1e3,dist:v*time,time,v,wx:null}); if(hr) perf['k'+i]={hr:q?179:157,mx:195,be:{}}; son-=ara*24*H; }
    return C.araEtki(C.analyze({runs,perf,lt:{},dec:{}},{rest:52,max:197,lthr:188},gun),gun); };
  const lv=E=>E.rows.map(r=>r.lv).join(''), s15=kur(15,{sert:1}); chk('sert koşudan 15 saat sonra',s15.G.gap===1&&s15.evre==='artis'&&lv(s15)==='0000',s15);
  for(const gun of [now,new Date(2026,11,30,1).getTime(),new Date(2026,11,30,23,50).getTime()]) for(let h=0;h<=48;h+=3) for(const sert of [0,1]) for(const o of [{},{n:4},{hr:0}]){ const E=kur(h,{sert,gun,...o}); chk('ilk 48 saatte kayıp yok, saat '+h,lv(E)==='0000',E); }
  for(const [ad,son] of [['gece yarısını aşan',new Date(2026,11,30,0,15)],['akşam biten',new Date(2026,11,29,19,40)],['sabah biten',new Date(2026,11,29,8,5)]]) for(const [h,g] of [[47,1],[48,2],[49,2],[71.9,2],[72,3],[240,10]]){ const E=kur(h,{gun:+son+h*H}); chk(ad+' koşuda '+h+'. saat',E.g===g&&Math.abs(E.n-h/24)<1e-6,[E.g,E.n]); }
  chk('ilk saatlerde artış denmez',kur(1,{sert:1}).evre==='yeni'); chk('kolay koşudan sonra artış denmez',kur(15).evre==='tam'); chk('48 saatten sonra artış denmez',kur(50,{sert:1}).evre==='tam'); chk('kısa sert koşu yetmez',kur(15,{sert:1,dk:10}).evre==='tam'); chk('çok uzun koşu kolay da olsa',kur(15,{dk:180}).evre==='artis');
  let once='0000'; for(let g=2;g<90;g++){ const E=kur(g*24+1), l=lv(E); chk('kayıp geri dönmez, gün '+g,[...l].every((x,i)=>x>=once[i]),l); chk('renk sırası',E.rows.every(r=>r.z[0]<r.z[1]&&r.z[1]<r.z[2]),E.rows); once=l; } chk('90 günde hepsi belirgin',once==='3333',once);
  chk('her gün koşanda plazma 3. günde',kur(73,{ara:1}).rows[0].lv===1&&kur(73).rows[0].lv===0); }
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('detr tamam');

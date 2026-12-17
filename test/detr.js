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
if (fails.length) { console.log('BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('detr tamam');

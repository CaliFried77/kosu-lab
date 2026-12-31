// Fizyolojisi bilinen uydurma koşucu: kritik hız + D' + uzun mesafe yorgunluğu + bireysel eşik oranı. Daniels tablosu KULLANILMAZ (uygulamanın varsayımını sınamak için).
const APP=process.env.KOSU_SRC || require('path').join(__dirname, '../app');global.RM=global.RM||require(APP+'/model.js');const RM=global.RM;
const DAY=864e5,NOW=Date.parse('2026-12-10T20:00:00+03:00');
function rng(s){let x=s*7919%2147483647||1;return()=>(x=x*16807%2147483647)/2147483647}
function kosucu(o){ // o: {CS,Dp,f,mlss,L,M,rest,tC,p:{tip:oran},hafta,gun,seed}
  const R=rng(o.seed),bt=(a,b)=>a+(b-a)*R(),g=s=>(R()+R()+R()+R()-2)*s*1.73;
  const vT=t=>t<=1200?o.CS+o.Dp/t:(o.CS+o.Dp/1200)*Math.pow(t/1200,-o.f), vM=vT(o.tte); // süreye göre en yüksek ortalama hız; laktat dengesi (MLSS) ~45–70 dk sürdürülebilen hızdır
  const tD=d=>{let a=60,b=36000;for(let i=0;i<60;i++){const m=(a+b)/2;vT(m)*m<d?a=m:b=m}return(a+b)/2};
  const slopeHR=(o.L-o.rest)*(o.ks||1)/vM; // %nabız aralığı ~ %hız (Swain); m/s başına atım
  const hrAt=(v,T)=>{const x=(v-vM)*slopeHR+(T-15)*o.tC,m=o.M-o.L;return o.L+(x>0?m*(1-Math.exp(-x/m)):x)}; // eşiğin üstünde azami nabza doyar
  const runs=[],perf={},lt={},dec={};let id=1;const tip=Object.entries(o.p);
  for(let d=o.gun||365;d>0;d-=(7/o.hafta)*bt(.6,1.4)){
    const t=Math.round(NOW-d*DAY-bt(0,3)*36e5),T=15+12*Math.cos(2*Math.PI*(d-140)/365)+g(3);let q=R(),k=tip[0][0];for(const[a,w]of tip){if(q<w){k=a;break}q-=w}
    const gunluk=g(.012),gH=g(2.5);let seg; // [mesafe, hız]
    const E=vM*bt(.70,.80),U=o.uz||1;
    if(k==='kolay')seg=[[bt(4500,9000)*U,E]];
    if(k==='uzun')seg=[[bt(11000,16000)*U,E*.97]];
    if(k==='tempo')seg=[[bt(5000,8000)*U,vM*bt(.92,1.0)]];
    if(k==='yaris5'){seg=[[5000+(R()<.5?bt(0,400):0),5000/tD(5000)*bt(.965,1)]]}
    if(k==='yaris10')seg=[[10000+bt(0,150),10000/tD(10000)*bt(.97,1)]];
    if(k==='isit5')seg=[[1500,E],[3000*U,3000/tD(3000)*bt(.93,.98)],[1000,E*.9]];
    if(k==='int'){seg=[[1500,E]];for(let i=0;i<5;i++)seg.push([800,1000/tD(1000)*bt(.92,.98)],[400,E*.7]);seg.push([1000,E*.9])}
    // saniyelik akış
    const v=[],h=[];let H=o.rest+35,s=0,ar=0;const amp=bt(.01,.03),per=bt(200,500),fz=R()*6;
    for(const[L,V]of seg){let x=0;while(x<L){ar=.97*ar+g(.02);let y=V*(1+gunluk*(k[0]==='y'?0:1)+amp*Math.sin(s/per*6.28+fz)+ar*.15);y=Math.max(1,y);v.push(y);x+=y;s++;
      const hedef=Math.min(o.M,hrAt(y,T)+gH+ (y>vM?0:0) + Math.max(0,s-1200)/3600*(o.dr??5));H+=(hedef-H)/45;h.push(H)}}
    const cum=[0];for(const y of v)cum.push(cum.at(-1)+y);const dist=cum.at(-1),time=v.length,be={};
    for(const key in RM.DIST){const D=RM.DIST[key];if(D>dist)continue;let b=1e9,j=0;for(let i=0;i<cum.length;i++){while(j<cum.length&&cum[j]-cum[i]<D)j++;if(j>=cum.length)break;const over=(cum[j]-cum[i]-D)/(cum[j]-cum[j-1]);b=Math.min(b,j-i-over)}if(b<1e9)be[key]=Math.round(b)}
    const r={id:String(id++),t,dist,time,v:dist/time,name:k,sport:'Run',wx:o.havasiz?null:{temperature:T}};runs.push(r);
    perf[r.id]={hr:h.reduce((a,b)=>a+b)/h.length,mx:Math.round(Math.max(...h)),be,v:2};
    const tt=v.map((_,i)=>i),fw=RM.frielWindow(tt,h);if(fw)lt[r.id]=fw;if(k==='int')dec[r.id]={k:'int',dh:0,dv:0};
  }
  return{D:{runs,perf,lt,dec},truth:{vM,L:o.L,CS:o.CS,Dp:o.Dp,t5:tD(5000),t10:tD(10000),tH:tD(21097.5),vE:v2(o.L*.875),hrAt,rest:o.rest,M:o.M}};
  function v2(h){return vM+(h-o.L)/slopeHR}
}
const TIP={
 yapili:{hafta:4,p:{kolay:.5,uzun:.2,tempo:.13,int:.1,yaris5:.04,yaris10:.03}},
 yarissiz:{hafta:3,p:{kolay:.8,uzun:.2}},
 yari_sert:{hafta:2,p:{tempo:.55,kolay:.3,yaris5:.15}}, // çoğu koşusu orta-sert, ara ara tam gaz 5K
 tek5:{hafta:3,p:{kolay:.75,uzun:.13,yaris5:.12}},
 karma:{hafta:3,p:{kolay:.55,uzun:.15,isit5:.15,int:.15}},
 yeni:{hafta:3,gun:42,p:{kolay:.7,tempo:.2,yaris5:.1}},
};
const SEV={yavas:{CS:2.35,Dp:130,rest:68,L:166,M:186,uz:.7},orta:{CS:3.2,Dp:170,rest:58,L:172,M:192},hizli:{CS:4.3,Dp:220,rest:48,L:174,M:190}};
module.exports={kosucu,TIP,SEV,NOW,DAY,APP,rng};

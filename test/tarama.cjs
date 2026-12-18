// Tek bir örnek sporcuya ait varsayımların duyarlılığı. Gözlemsel sıklık değildir.
process.env.TZ='Europe/Istanbul';
const path=require('node:path'),C=require(path.resolve(process.argv[2]||path.join(__dirname,'../app'),'coach.js'));
const base=Date.parse('2026-12-14T19:00:00+03:00'),day=86400000,S={rest:55,max:197,lthr:184};
function data(when,days,km=8){
 const perf={},runs=days.map((age,i)=>{const id='d'+i;perf[id]={hr:150,mx:197,be:{}};return {id,dist:km*1000,t:when-age*day,time:360*km,v:1000/360,sport:'Run',name:'Örnek'}});
 return {runs,perf,dec:{},lt:{}};
}
const days=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'],gaps=[6,7,13,14,27,28,35,100],hard=['thr','int','spd','long'];
const grid=[];
for(const gap of gaps)for(const [i,d] of days.entries()){
 const now=base+i*day,D=data(now,Array.from({length:20},(_,j)=>gap+j*3)),A=C.analyze(D,S,now),c=C.coach(A),lim=C.limits(A);
 grid.push({gap,d,kind:c.kind,name:c.type,restrictedExpected:gap>=7,hard:hard.includes(c.kind),allowedHard:lim.hard});
}
const scope=grid.filter(r=>r.restrictedExpected);
const volumes=[];
for(const km of [1,2,3,4,5,6,7,8,9,10,12,15,20,25,30,35])for(let wkN=1;wkN<=5;wkN++){
 const now=base+4*day,A=C.analyze(data(now,[7,14,21,28],km),{...S,wkN},now),P=C.weekPlan(A),c=C.coach(A),w=C.weekKm(A);
 volumes.push({km,wkN,week:w.km,up:w.km>w.k4*1.10+1e-7,hasZero:P.ses.some(s=>s.km===0),finishedEarly:!P.doneKm&&/planı tamam/.test(c.why),sum:P.ses.reduce((a,b)=>a+b.km,0),target:P.ses.map(x=>x.km)});
}
const starts=[];
for(const group of [0,1,2])for(const when of [1,2,3,6,7,8,14,21])for(const dist of [5000,10000,21097.5,42195]){
 const now=base+4*day,A=C.analyze(data(now,[1,8,15,22,29],5),S,now);
 A.rec={level:group,flags:['kısa uyku','yüksek nabız'].slice(0,group)};
 const first=C.racePlan(A,dist,now+when*day).weeks[0];
 starts.push({group,when,dist,text:first.key,repeat:/3 × 1 km/.test(first.key),long:first.long});
}
const count=(arr,key)=>arr.filter(x=>x[key]).length;
const flagged=starts.filter(s=>s.group===2&&s.when<=7);
const summary={gap:{n:scope.length,hard:count(scope,'hard'),allowed:count(scope,'allowedHard')},volume:{n:volumes.length,zero:count(volumes,'hasZero'),over10:count(volumes,'up'),finishedEarly:count(volumes,'finishedEarly'),sumDiff:volumes.filter(x=>x.sum!==x.week).length},race:{n:starts.length,flaggedWeek:flagged.length,repeat:count(flagged,'repeat')}};
console.log(JSON.stringify({summary,conditions:['14–20 Aralık 2026, 19.00 Türkiye. Dinlenik 55, eşik 184, en yüksek 197. Koşular 6:00/km, ortalama nabız 150.','Ara deneyi 20 kez üç günde bir 8 km. Günler arasında aynı geçmiş geriye doğru kayar. Varsayılan haftalık hedef. 6 gün kontrol.','Hacim deneyi dört kez yedi günde bir koşu, 16 hacim ve 1–5 hedef. Cuma.','Yarış deneyi beş kez yedi günde bir 5 km, cuma. 3 toparlanma × 8 süre × 4 mesafe. Tekrar bayrağı sadece 3 × 1 km metnini arar.'],grid,volumes,starts},null,2));

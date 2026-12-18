'use strict';
process.env.TZ='Europe/Istanbul';
const C=require('../app/coach.js'),M=require('../app/model.js'),{DATA}=require('../app/data.js');
const assert=require('node:assert/strict');
let n=0;
const test=(title,truth)=>{assert.ok(truth,title);console.log('GEÇTİ',++n,title)};
const D=864e5,t=Date.parse('2026-12-14T16:00:00Z'),day=C.lday(t),base={rest:53,lthr:180,max:196,wkN:3};
function fixture(ages,km=8){
 const perf={},dec={},lt={},runs=ages.map((a,i)=>{
 const id='r'+a,dist=km*1000,time=km*360;perf[id]={hr:150,mx:190,be:{}};
 return {t:t-a*D,id,time,dist,v:dist/time,sport:'Run',name:'Örnek'};
 });return {perf,runs,lt,dec};
}
const run=(data,over={})=>C.analyze(data,{...base,...over},t);
const regular=fixture(Array.from({length:36},(_,i)=>2+3*i));
const check=(state,minutes)=>run(regular,{journal:{['day'+day]:{state,minutes}}});
const A=check('stop',30);
// 19 Ara: bugünkü his yalnız bugünün kararını değiştirir, haftanın planını (limits) değil
test('Dinlenme isteği',C.coach(A).kind==='rest'&&C.limits(A).hard===C.limits(run(regular)).hard);
test('Süre bilgisi yarına taşınmaz',!C.contextOf({...A,now:t+D}).limit);
test('Ön plan ile bugünkü karar ayrı',C.forecast(A,t+D).provisional&&C.forecast(A,t).kind==='rest');
const limited=C.coach(check('tired',15));
test('Yorgun gün ve 15 dakika',limited.kind==='easy'&&/15 dk/.test(limited.text));
test('İki uyarı yoğunluğu kısıtlar',!C.limits({...run(regular),rec:{level:2}}).hard);
test('Yarış günü ek koşu yok',C.coach(run(regular,{goalT:'2026-12-14',goalD:10000})).kind==='rest');
const G=run(regular,{goalT:'2026-12-19',goalD:10000});
test('Yarış haftası hacmi azaltıldı',C.weekKm(G).km<=.5*C.weekKm(A).km);
const g=C.racePlan(G,10000,t+5*D);
test('İlk haftanın hedefi ve tarih hizası',g.days===5&&g.weeks[0].targetKm===C.weekPlan(G).targetKm&&g.weeks[0].t===C.weekStart(t));
const small=C.weekPlan(run(fixture([7,14,21,28],6),{wkN:5}));
test('6 km geçmiş ve tam 6,6 km tavan',small.targetKm===6.6&&small.ses.every(q=>q.km>0)&&Math.abs(small.ses.reduce((s,x)=>s+x.km,0)-6.6)<1e-9);
let doses=0;
for(let km=3;km<29;km++)for(let wkN=1;wkN<6;wkN++){
 const P=C.weekPlan(run(fixture(Array.from({length:72},(_,i)=>3+i*3),km),{wkN}));
 assert(P.ses.every(q=>q.km>0&&(!q.dose||q.dose.km<=q.km+1e-7)));
 doses+=P.ses.filter(x=>x.dose).length;
}
test('130 ayrı hacim ve sıklık bileşiminde tekrarlar bütçeye sığıyor',doses>0);
const p=fixture([1,5,8,9,12,15,16,19,22,23,26,29,30]);
for(const a of [1,9,16,23,30])p.perf['r'+a].hr=176;
const journal=Object.fromEntries([5,8,12,15,19,22,26,29].map((age,i)=>['runr'+age,{effort:i%2?6:3}]));
const learner=run(p,{journal}),pattern=C.responsePattern(learner);
test('Dört bağımsız eşleşme, ortanca efor farkı 3',pattern.active&&pattern.mid===3&&pattern.n===4);
test('Kontrol günleri tekrar kullanılmadı',new Set(pattern.pairs.map(x=>x.b)).size===4);
test('Kişisel bulgu karara bağlandı',!C.limits(learner).hard&&C.debrief(learner).points.some(x=>x.k==='Zor günün ertesi'));
test('Etiketli farklı koşullar dışarıda',!C.responsePattern(run(p,{journal:{...journal,runr8:{effort:6,reason:'heat'}}})).active);
test('Aynı kayıtlar efor puanı olmadan çıkarım üretmez',C.responsePattern(run(p)).n===0);
test('İki zor hissedilen kolay koşu',C.contextOf(run(regular,{journal:{runr2:{effort:7},runr5:{effort:7}}})).soft);
const last=A.runs.at(-1),adv={d:C.dayStart(last.t),at:last.t-2000,km:6,type:'Kolay koşu',kind:'easy',e2:145};
const review=C.debrief(A,{adv:[adv,{...adv,at:last.t+3000,km:8}]});
test('Koşu sonrası yazılan plan kanıt sayılamaz',review.planned===adv&&review.points.some(x=>x.t.includes('Mesafe farkın +2')));
const field={...regular,lt:{r2:169,r5:179}};
test('İşaretlenmiş test otomatik adaydan önce gelir',run(field,{journal:{runr2:{field:'yes'}}}).lB===169);
test('Dışlanan pencere seçilemez',run(field,{journal:{runr5:{field:'no'}}}).lB===169);
test('Model dışı hız tahmini yok',C.pulseAt(A,9,20)==null);
const raw=run({...regular,dec:{r2:{dh:-6,dv:0,s:1,e:[]}}});
test('Ham yük ve düzeltilmiş profil ayrılır',raw.perf.r2.hr===144&&Math.abs(raw.loadOf(last)*raw.lu-M.trimp(last.time/60,150,53,196,true))<1e-7);
const today=fixture([0,2,4,6,8,11,15]);
test('Bugün tamamladıysa yarın taslağı var',!!C.coach(run(today)).tomorrow);
for(const tz of ['UTC','Europe/Istanbul','America/New_York']){
 process.env.TZ=tz;const cut=Date.parse('2026-12-14T01:00:00Z');
 test('TR 04.00 ve pazartesi sınırı · '+tz,C.lday(cut)===C.lday(cut-1)+1&&C.ldayT(C.lday(cut))===cut&&C.weekStart(cut)-C.weekStart(cut-1)===7*D);
}
process.env.TZ='Europe/Istanbul';
const bits=M.pieces([{len:2400,dt:600}],1000);
test('Mesafe ve süre korunuyor',bits.map(x=>x.len).join()==='1000,1000,400'&&bits.reduce((s,x)=>s+x.dt,0)===600);
const path=Array.from({length:50},(_,i)=>[40+i*.001,29+i*.0002]),samples=M.pathSamples(path);
test('Ters rota ve farklı parkur',M.samePath(samples,M.pathSamples(path.slice().reverse()))&&!M.samePath(samples,M.pathSamples(path.map(([a,b],i)=>[a,b+(i%10)*.006]))));
const store=DATA.store();store.owner='a';
const backup={kau:1,st:{...regular,owner:'a'},ls:{'kl.set':'{"wkN":2}'}};
test('Ön izleme veri değiştirmez',DATA.restore(store,{p:{}},null,backup,true).runs===36&&!store.runs.length);
for(const [k,b] of Object.entries({profil:{...backup,st:{...regular,owner:'b'}},tarih:{...backup,well:{days:[{d:'2026-02-31'}]}},ayar:{...backup,ls:{'kl.set':'[]'}},tekrar:{...backup,st:{runs:[last,last]}},akış:{...backup,st:{...regular,dec:{r2:{e:4}}}}})){
 assert.throws(()=>DATA.restore(store,{p:{}},null,b));test('Bozuk yedek canlı kayda ulaşmaz · '+k,!store.runs.length)
}
(async()=>{
 let calls=0;
 const src=DATA.restSource({token:async()=>''});
 global.fetch=async()=>{calls++;return {status:429,ok:false,headers:{get:k=>k==='Retry-After'?'3600':null}}};
 const r=await Promise.allSettled([src.runs(0,10),src.perf(1)]);
 test('Kota uyarısı kuyruktaki isteği de bekletir',calls===1&&r.every(x=>x.reason?.code==='rate_limited')&&src.budget.resume>Date.now()+3500e3);
 console.log(n,'ek davranış kontrolü geçti')
})().catch(e=>{console.error(e);process.exitCode=1});

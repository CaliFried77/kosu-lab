// K.A.U a3a2ce9 üzerinde ek davranış incelemesi. Yerel, sentetik ve salt okunur.
// node KAU/Teknik/inceleme.cjs [kod/app]     Node 22+
// Çıkış 1, beklenen davranışla fark bulunduğunu gösterir. Mevcut paketin testlerini değiştirmez.
process.env.TZ='Europe/Istanbul';
const path=require('node:path'), fs=require('node:fs');
const dir=path.resolve(process.argv[2] || path.join(__dirname,'../app'));
const M=require(path.join(dir,'model.js')), C=require(path.join(dir,'coach.js'));
const day=86400000, now=Date.parse('2026-12-18T19:00:00+03:00');
const cfg={rest:55,max:197,lthr:184}, list=[];
function check(id,name,ok,observed,expected){
  list.push({id,name,ok:Boolean(ok),observed,expected});
}
const round=x=>Math.round(x*100)/100;
const input=(rows,at=now)=>{
 const perf={},dec={},lt={};
 const runs=rows.map(([ago,km=8,hr=150,sec=km*360,dh=0,be={},mx=197],i)=>{
 const id='r'+i; if(hr!=null)perf[id]={hr,mx,be};if(dh)dec[id]={dh,dv:0,e:[]};
 return {id,t:at-ago*day,time:sec,dist:km*1000,v:km*1000/sec,sport:'Run',name:'Deneme'};
 }).sort((a,b)=>b.t-a.t);
 return {runs,perf,lt,dec};
};
const hard=x=>['long','thr','int','spd'].includes(x);
const reportLoad=A=>C.runReport(A.runs.at(-1),null,A).items.find(x=>x.k==='Yük').t;
const cases=[['kadın profili','1',0],['olay ayıklanmış erkek profili','',-10],['erkek profili, olay yok','',0]];
for (const [i,[label,female,dh]] of cases.entries()){
 const A=C.analyze(input([[1,10,184,3600,dh]]),{...cfg,female},now);
 const daily=round([...A.byDay.values()][0]), week=round(C.monotony(A).at(-1).load), txt=reportLoad(A);
 check('T0'+(i+1),'Tek eşik koşusu • '+label,daily===100&&week===100&&/yükü 100 /.test(txt),{daily,week,txt},'Gün, 7 günlük toplam ve rapor 100');
}
{
 const A=C.analyze(input([[2,7,154]]),{},now);
 check('T04','Tek normal koşudan eşik ve yarış etiketi',C.classify(A.runs[0],A).k!=='race',{threshold:A.lthr,kind:C.classify(A.runs[0],A).name},'Yarış kanıtı yokken otomatik yarış sayma');
 check('T05','En iyi efor bulunamadığında motor puanı',A.stats[0].score==null,{score:A.stats[0].score,raw:A.stats[0].raw,ovr:A.ovr},'Puan eksik, ortalamaya girmez');
 const B=C.analyze(input([[1,6,155]]),{...cfg,rest:100,lthr:95},now);
 check('T06','Eşik dinlenik nabızdan düşük girilirse',Number.isFinite(B.L.ctl)&&B.lu>0,{unit:B.lu,ctl:String(B.L.ctl),atl:String(B.L.atl)},'Geçersiz ayarı reddet veya güvenli değere dön');
}
{
 const rows=Array.from({length:20},(_,i)=>[35+i*3,8]);
 const A=C.analyze(input(rows),cfg,now), w=C.coach(A);
 check('T07','35 günlük aradan sonraki ilk öneri',!hard(w.kind)&&!C.limits(A).hard,{type:w.type,text:w.text,why:w.why,lim:C.limits(A)},'İlk dönüşten önce de kolay sınırı');
 const B=C.analyze(input(rows,now+day),cfg,now+day), y=C.coach(B);
 check('T08','Ara sonrası ilk cumartesi',!hard(y.kind),[y.type,y.text,y.why],'Kolay dönüş');
 const D=C.analyze(input([[1,5],[8,5],[15,5],[22,5],[29,5]]),cfg,now);
 D.rec={level:2,flags:['kısa uyku','yüksek nabız']};
 let p=C.racePlan(D,10000,now+3*day);
 check('T09','İki toparlanma uyarısı varken yarış haftası',!/3 × 1 km/.test(p.weeks[0].key),p.weeks[0],'Kısıt varken yoğun tekrar önerme');
 p=C.racePlan(D,42195,now+21*day);
 check('T10','Yarış planında kolay hafta ve uzun sütunu',!p.weeks[0].long,p.weeks[0],'Kısıtlı ilk haftada uzun sütunu boş');
}
{
 const D=input([[7,3],[14,3],[21,3],[28,3]]);
 const A=C.analyze(D,{...cfg,wkN:5},now), P=C.weekPlan(A);
 check('T11','3 km/hafta geçmiş ve 5 oturum',P.ses.every(s=>s.km>0),P.ses.map(s=>[s.k,s.km,s.opt]),'Sıfır km seans üretme, hacim yetersiz uyarısı ver');
 const R=C.weekKm(A);
 check('T12','Haftalık +%10 üst sınırı',R.km<=R.k4*1.10,R,'Açıklanan üst sınır korunur');
 const X=C.analyze(input([[7,6],[14,6],[21,6],[28,6]]),cfg,now), wp=C.weekPlan(X);
 const today=C.coach(X).text,range=today.match(/(\d+)[–-](\d+) dk/);
 const historyMinPerKm=X.runs.reduce((sum,r)=>sum+r.time/60,0)/X.runs.reduce((sum,r)=>sum+r.dist/1000,0);
 const impliedMin=round(wp.ses[0].km*historyMinPerKm);
 check('T13','Hafta mesafesinin geçmiş tempodaki süresi ile gün hedefi',!!range && impliedMin>=+range[1] && impliedMin<=+range[2],{week:wp.ses[0].text,today,historyMinPerKm,impliedMin},'Bu örneğin sabit temposunda günlük süre aralığıyla uyum veya gerekçeli sapma');
 const R2=C.weekKm(X);check('T14','6 km/hafta geçmişte büyüme',R2.km<=R2.k4*1.10,R2,'En çok 6,6 km veya yuvarlama açıklaması');
 const small=C.analyze(input([[7,1],[14,1],[21,1],[28,1]]),{...cfg,wkN:3},now);
 check('T15','Az hacimde bütün seanslar isteğe bağlıyken',!/tamam/.test(C.coach(small).why),[C.weekPlan(small).doneKm,C.coach(small).why],'Hiç koşulmadan tamamlandı yazılmaz');
}
{
 const D=input([[2,7,150,2300],[5,7,152,2250],[8,7,154,2200],[11,7,156,2150],[14,7,158,2100],[17,7,160,2050],[1,8,null,2200]]);
 const A=C.analyze(D,cfg,now);
 check('T16','Ölçülmeyen nabzın yoğunluğa girmesi',A.easyShare===1,{measured:A.withHr.length,total:A.recent.length,easy:A.easyShare,predicted:A.hrOf(A.runs.at(-1))},'Ölçülmüş altı koşu %100 kolay veya tahmin etiketi');
 const r=A.runs.at(-1), rep=C.runReport(r,null,A), adv=[{d:C.dayStart(r.t),kind:'easy',type:'Kolay koşu'}];
 const rev=C.runReview(r,null,rep,A,{adv});
 check('T17','Nabızsız koşuda plana uyum',rev.plan?.ok==null,rev.plan,'Ölçülemiyor');
 const H={days:[{d:'2026-12-19',rhr:55,sl:7}]};
 let res; try {res=C.wellness(H,A,Date.parse('2026-12-19T01:00:00+03:00'));} catch(e){res=e.message}
 check('T18','01.00, yalnız bugünün Huawei verisi',res===null,res,'Eski gün verisi yoksa null, istisna yok');
 const n=C.wellness({days:[{d:'2026-12-17',rhr:51},{d:'2026-12-18',rhr:95}]},A);
 check('T19','Gün içi dinlenik nabzı kesin değerlere karışmaz',n.rest===51&&n.rhr.live.v===95&&!n.rhr.up,[n.rest,n.rhr.live],'51 hesapta, 95 bugünün ara değeri');
}
{
 const t=Date.parse('2026-12-14T03:59:59+03:00'),pre=C.lday(t),post=C.lday(t+1000);
 check('T20','Pazartesi 04.00 geçişi',post-pre===1&&C.weekStart(t+1000)-C.weekStart(t)===7*day,[pre,post],'Gün ve hafta birlikte değişir');
 const D=input(Array.from({length:12},(_,i)=>[1+i*2,6,150]),Date.parse('2026-12-18T01:00:00+03:00'));
 const A=C.analyze(D,cfg,now),owl=C.abilities(A).find(a=>a.key==='owl'), ins=C.insights(A).find(i=>i.k==='Saat');
 check('T21','Gece 01.00 koşularının Saat gözlemi',!!ins&&owl.state==='open',[owl.state,ins||'Saat gözlemi yok'],'Aynı 21.00–04.00 tanımı');
}
{
 const t=[0,60,120,180,240,300,360,420,480,540,600,610,620,630,640,650,660,670,680,690,700,1800],h=t.map(x=>x===700?180:150);
 check('T22','Friel penceresi seyrek örneklerle',M.frielWindow(t,h)===null,round(M.frielWindow(t,h)),'1.100 saniye boşluk varken yetersiz veri');
 const x=Array.from({length:161},(_,i)=>i),v=x.map(i=>i>=130||(i>=10&&i<40)||(i>=70&&i<100)?4:3);
 check('T23','Üçüncü tekrar tam bitişte',M.reps(x,v).length===3,M.reps(x,v),'Üç adet 30 saniyelik tekrar');
 const s={distance:[0,990,1030,1990,2100],time:[0,300,320,620,655],heart_rate:[130,150,170,180,170]};
 const sp=M.kmSplits(s);
 check('T24','2,10 km kaydın bölüm toplamı',sp.reduce((a,b)=>a+b.len,0)===2100,sp.map(z=>[z.km,z.len,z.dt]),'Son 100 m tabloda veya dipnotta');
 const z=M.hrZones(184),b=M.zoneTime([0,10],[165.5,165.5],184);
 check('T25','Ondalıklı nabız bölge kararı',b[1]===10&&z[1].hi===165,{hi:z[1].hi,seconds:b},'165,5 < 165,6 olduğundan Z2');
 const ramp=M.criticalSpeed([{d:1000,s:260},{d:2000,s:490},{d:3000,s:705}]);
 check('T26','Negatif D′ ile kritik hız',!ramp||ramp.dprime>=0,ramp,'Fiziksel uygunluk kontrolü, geçersizse yedek');
}
{
 const q=Array.from({length:8},(_,i)=>[i+1,6,147+i,2400-i*40,0,{},i===2?203:188]);
 const A=C.analyze(input([...q,[366,7,145,2400,0,{},210]]),{lthr:184},now);
 check('T27','Son 365 günde filtresiz zirve',A.hrmax===203,A.hrmax,'203, daha eski 210 hariç');
 const r=M.vdot(5000,1500),s=M.danielsTime(r,5000);check('T28','Daniels ileri ve ters işlem',Math.abs(s-1500)<1e-5,[round(r),round(s)],'1.500 saniye');
 const t=M.windRoute([{len:10000,brg:90}],{windFrom:90,u10:0,T:15,pace:360,mass:75,z0:0.1});
 check('T29','Sakin havada ek süre',Math.abs(t.delta)<1e-6,round(t.delta),'0 sn');
 const p=M.loadSeries([{t:0,load:100},{t:1,load:0}]);
 check('T30','Form bir önceki gün sonu bakiyesi',p[0].tsb===0&&p[1].tsb===p[0].ctl-p[0].atl,p.map(x=>round(x.tsb)),'İlk gün 0, ikinci gün negatif');
}

{
 // Bitmiş ve halen süren araları ayrıştır. Tek gün sayısı değil, koşu geçmişi de değişir.
 const rows=[5,8,11,14,17,20,23,26,29,32,35,38,41,44,47].map(t=>[t,5,150,1800]);
 const D=input(rows), A=C.analyze(D,cfg,now);
 const wp=C.weekPlan(A), w=C.coach(A);
 const dose=s=>{const m=s.match(/(\d+)\s*[×x]\s*(\d+) dk eşik/);return m?+m[1]*+m[2]:null};
 const weekly=dose(wp.ses[0].text),daily=dose(w.text);
 check('T31','Sık koşuda hafta ve gün eşik süresi',weekly!=null&&weekly===daily,{weekly:wp.ses[0].text,daily:w.text,thresholdMinutes:[weekly,daily],hard:C.limits(A).hard},'Aynı gün için aynı toplam eşik süresi');
 const a=input([[1,8,150,2100]]), B=C.analyze(a,cfg,now);
 const time=Array.from({length:421},(_,i)=>5*i),s={time,velocity_smooth:time.map(()=>3.8),heart_rate:time.map(()=>150),distance:time.map(x=>x*3.8)};
 const report=C.runReport(a.runs[0],s,B);
 check('T32','35 dakika sabit koşuda nabız kayması',!report.dec,report.dec,'40 dk sınırı rapor ve özette aynı');
 const D2=input([[2,8,154,2400,0,{Fastest5k:1500}],[5,8,160,2400,0,{Fastest5k:1500}]]);
 const tg=C.analyze(D2,cfg,now),tie=C.runReport(D2.runs[0],null,tg).items.find(x=>x.k==='Rekor');
 check('T33','Eski rekor ile eşit derece',!tie||!/Yeni/.test(tie.t),tie?.t,'Rekoru tekrarladın');
 const runDates=Array.from({length:12},(_,i)=>[380+3*i,8,144+i,3200-35*i]);
 const p=C.analyze(input(runDates),cfg,now), H=C.hrTrend(p), say=H&&C.hrTrendSay(p,H.main);
 check('T34','Kalan en son model eskiyse bugün anlatımı',!say||!say.text.join(' ').includes('bugün'),{last:H?.rows.at(-1),text:say?.text},'Son geçerli tarih gösterilir');
 const single=input([[2,12,145,4500]]);
 const l=C.analyze(single,cfg,now),adv=[{d:C.dayStart(single.runs[0].t),kind:'easy',type:'Kolay koşu'}];
 const N=C.note(l,l,{mem:{adv}}).topics.find(x=>x.k==='Uyum'), R=C.runReview(single.runs[0],null,C.runReport(single.runs[0],null,l),l,{adv});
 check('T35','Kolay öneriye uzun kolay koşu ile uyum',!N||R.plan.ok===(N.tone==='good'),[N?.obs,R.plan],'Not ve inceleme aynı kararı verir');
}
(async()=>{
 const vm=require('node:vm');
 const store=new Map(),localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k),key:i=>[...store.keys()][i],get length(){return store.size;}};
 let body={};
 const ctx={RM:M,localStorage,structuredClone,Date,fetch:async()=>({ok:true,json:async()=>body})};
 vm.runInNewContext(fs.readFileSync(path.join(dir,'data.js'),'utf8'),ctx);
 const D=ctx.DATA, st=D.store(), src=D.restSource({token:async()=>''});
 const record={sport_type:'Run',distance:1500,moving_time:450,average_speed:1500/450,start_date_local:'2026-12-17T22:00:00Z',id:11,has_heartrate:true,max_heartrate:201};
 body=[record];await D.syncRuns(src,st,null,true);
 body={...record,average_heartrate:170,best_efforts:[{name:'1K',elapsed_time:300}]};
 await D.syncPerf(src,st);
 check('T36','7,5 dakikalık Strava koşusunun zirvesi',st.perf['11']?.mx===201,st.perf['11']||'Detay alınmadı','Zirve 201 ve 1 km eforu tutulur');
 body={best_efforts:['1K','2K','3K','5K','5 mile','10K','15K','10 mile','20K','Half-Marathon','30K','Marathon'].map(name=>({name,elapsed_time:500}))};
 const p=await src.perf('11');
 check('T37','Olası REST efor isimlerini eşleme',!!(p.be.Fastest3k&&p.be.Fastest2k&&p.be.Fastest5Mile),Object.keys(p.be),'2K, 3K, 5 mile gelirse sessiz kaybolmaz');
 body=[{...record,id:9007199254740992,id_str:'9007199254740993'}];
 const ids=await src.runs(0,10);
 check('T38','Büyük sayısal kimlik ve id_str',ids.items[0].id==='9007199254740993',ids.items[0].id,'9007199254740993');
 const old=D.store();
 old.runs=[{id:'i7',src:'icu',t:now-2*day,dist:7100,time:2400,v:7100/2400}];
 old.perf.i7={hr:147,mx:184,be:{},v:2};
 body=[record];
 await D.syncRuns(src,old,null,true);
 check('T39','Yalnız Strava seçimine geri dönüş',C.analyze(old,cfg,now).runs.every(r=>r.src!=='icu'),old.runs.map(r=>r.id),'Diğer kaynağı silmeden aktif hesaptan ayır');
 body={time:{data:Array.from({length:14401},(_,i)=>i)},heartrate:{data:Array(14401).fill(150)}};
 const ss=await src.streams(11);
 check('T40','Dört saatlik koşuda örnek aralığı',ss.time[1]-ss.time[0]<=8,{points:ss.time.length,step:ss.time[1]-ss.time[0]},'8 sn duruşu sınayabilecek çözünürlük');
 const state=D.store(),ps=D.polyStore();
 const yedek={kau:1,st:{runs:[],wxh:{a:[2,90,11,0,0]},perf:{}},polys:{p:{a:'abc'}},well:{days:[{d:'2026-12-01',sl:8}]}};
 const b=D.restore(state,ps,{days:[{d:'2026-12-01',rhr:48}]},yedek);
 check('T41','Aynı günün eksik uyku alanını tamamla',b.well.days[0].sl===8&&b.well.days[0].rhr===48,b.well.days,'Nabız 48 kalır, uyku 8 eklenir');
 const item=input([[1,10,165,3333]]);const q=D.store();
 D.restore(q,D.polyStore(),null,{kau:1,st:{...item,wxh:{r0:[2,90,11,0,0]}}});
 check('T42','Hava önbelleği yedekten geri gelir',!!q.wxh?.r0,!!q.wxh,'wxh aktarımı veya tekrar indirme bilgisi');
 const days=Array.from({length:12},(_,i)=>[400+7*i,7,145,2600]);
 const prev=C.analyze(input(days),{...cfg,wkN:1},now-400*day);
 const later=C.analyze(input(days),{...cfg,wkN:1},now);
 const ch=A=>C.abilities(A).find(x=>x.key==='chain').state;
 check('T43','Bir yıldan eski Zincir kazanımı',ch(later)==='sleep',[ch(prev),ch(later)],'Açıldıktan sonra uykuda kalır');
 const st2=D.store();st2.runs=input([[2,10,155]]).runs;st2.perf={r0:{hr:155,mx:183,v:2,be:{}}};
 let called=0; const mock={perfV:2,runs:async()=>({items:[{...st2.runs[0],dist:8700}],next:null}),perf:async()=>{called++;return {hr:149,mx:182,v:2,be:{}}}};
 await D.syncRuns(mock,st2,null,true);await D.syncPerf(mock,st2);
 check('T44','Düzenlenen eski aktivitenin ayrıntısı',called>0,{distance:st2.runs[0].dist,hr:st2.perf.r0.hr,called},'Özet değiştiğinde bağlı kayıtları geçersiz kıl');
 const st3=D.store();st3.runs=input([[1,6,160,2200]]).runs;st3.perf={r0:{hr:160,mx:190,be:{}}};
 const z0=await D.syncLT({hrStream:async()=>{throw Error('Temsili bağlantı kesintisi')}},st3,155);
 check('T45','Friel akışı indirilemediğinde sayaç',z0===0,{count:z0,saved:Object.keys(st3.lt).length},'Kaydedilen 0, denenmek istenen 1');
 const d4=D.store();let accepted=false;
 try{D.restore(d4,D.polyStore(),null,{kau:1,st:{runs:[{t:now,id:'a'}]}});accepted=d4.runs.length>0}catch{}
 check('T46','Mesafe ve süre içermeyen kayıt',!accepted,accepted?'Eksik kayıt eklendi':'Reddedildi','Ön doğrulama veya hatalı satırı ayırma');
 const d5=D.store();const extra=input([[1,7,158]]);
 const b1=D.restore(d5,D.polyStore(),null,{kau:1,st:extra}),b2=D.restore(d5,D.polyStore(),null,{kau:1,st:extra});
 check('T47','Aynı yedeğin iki kere yüklenmesi',b1.n.runs===1&&b2.n.runs===0,[b1.n.runs,b2.n.runs],'İlkinde 1, ikincide 0');
 const z1=M.hrZones(184);
 check('T48','Bölgeler bitişik',z1.every((x,i)=>i===0||z1[i-1].hi+1===x.lo),z1.map(x=>[x.lo,x.hi]),'Boş veya örtüşen tam sayı yok');

{
 const h=165.55,seconds=M.zoneTime([0,10],[h,h],184);
 check('T49','Kesirli akış ve doğrudan eşik karşılaştırması',seconds[1]===10,{h,limit:184*M.EASY_MAX,seconds},'Yuvarlanmamış 165,55 değeri 165,60 sınırının altında');
 const A=C.analyze(input([[1,4],[7,21],[14,21],[21,21],[28,21]]),{...cfg,wkN:4},now),wp=C.weekPlan(A);
 const open=wp.ses.filter(x=>!x.done&&!x.opt).map(x=>x.km),sum=wp.doneKm+open.reduce((s,x)=>s+x,0);
 check('T50','Kısmi gerçekleşme sonrası toplam',sum<=wp.km+.1&&sum>wp.doneKm,{target:wp.km,done:wp.doneKm,open,sum},'Toplam hedefi aşmaz; eksik km kalan seanslara yığılmaz (19 Ara)');
 const ref={...A,stats:[{key:'thr',score:40},{key:'aero',score:30},{key:'spd',score:50}],V:{v:42}};
 const days=['16','17'].map(d=>Date.parse('2026-12-'+d+'T19:00:00+03:00'));
 const qs=days.map(t=>({start:C.weekStart(t),type:C.qualKind({...ref,now:t}).k}));
 check('T51','Sabit özelliklerle çarşamba ve perşembe kalite seçimi',qs[0].start===qs[1].start&&qs[0].type===qs[1].type,qs,'Pazartesi başlayan tek hafta, aynı kalite seçimi');
 const one=C.wellness({days:[{d:'2026-11-18',rhr:56}]},A,now);
 check('T52','Bir ay eski tek dinlenik nabız',!one||one.rest==null||one.level==null,{rest:one?.rest,fresh:one?.rhr?.fresh,level:one?.level},'Güncel veri yok veya sonuç belirsiz');
 const equal=C.analyze(input(Array.from({length:7},(_,i)=>[i,10,184,3600])),cfg,now);
 const e=C.monotony(equal).at(-1);
 check('T53','Yedi eşit günlük yükün zorlanma karşılığı',e.mono==null&&e.strain==null,e,'Sıfır standart sapmada iki alan da tanımsız, boş hafta ayrı');
 const raceData=input([[2,5,183,1350,0,{Fastest5k:1350}],[20,5,183,1400,0,{Fastest5k:1400}],[50,5,183,1450,0,{Fastest5k:1450}],[80,5,183,1500,0,{Fastest5k:1500}]]);
 const RA=C.analyze(raceData,cfg,now),B=C.backtest(raceData,cfg,RA);
 check('T54','Dört ayrı 5 km eforuyla kronolojik geri test',B.length===3,{eligibleAfterWarmup:3,selected:B.length,actual:B.map(x=>x.actual)},'İlk efordan sonraki üç yarış tek tek sınanır');
 const w=C.wellness({days:[{d:'2026-12-18',sl:5},{d:'2026-12-17',sl:8},{d:'2026-12-16',sl:7},{d:'2026-12-14',sl:5.5}]},A,now);
 check('T55','Kısmi uyku haftasında borç hesabı',w.sleep.n7===4&&w.sleep.debt===undefined,{coverage:w.sleep.n7,debt:w.sleep.debt},'Uyku borcu için en az 21 gece gerekir');
 const q=C.analyze(input([[1,6,152],[4,7,155],[7,8,148],[10,6,153],[13,7,151],[16,5,145]]),cfg,now);
 check('T56','Aynı hızdaki altı kayıtta regresyon',q.reg===null,{speeds:q.pool.map(r=>r.v),reg:q.reg,mae:q.regMAE},'Hız değişmeyince model kurulmaz');
 const r1=M.linreg([2,2.5,3,3.5],[130,142,154,166]);
 check('T57','Bilinen tek değişkenli doğru',Math.abs(r1.a-82)<1e-8&&Math.abs(r1.b-24)<1e-8&&Math.abs(r1.r2-1)<1e-8,r1,'82 + 24 × hız');
 const vx=[2,2.5,3,3.5,2,2.5,3,3.5],tx=[10,10,10,10,20,20,20,20],r2=M.linreg2(vx,tx,vx.map((v,i)=>82+24*v+.5*tx[i]));
 check('T58','Bilinen sıcaklık katsayısını geri bulma',Math.abs(r2.a-82)<1e-8&&Math.abs(r2.b-24)<1e-8&&Math.abs(r2.c-.5)<1e-8,r2,'82 + 24 × hız + 0,5 × sıcaklık');
 const eo=C.analyze(input([[1,10,180,3600],[2,10,165,3600]]),cfg,now);
 const same=input([[1,10,180,3600],[2,10,165,3600]]);same.runs.reverse();
 const er=C.analyze(same,cfg,now);
 check('T59','Girdi sırası değişince yük değişmez',Math.abs(eo.L.ctl-er.L.ctl)<1e-10,[eo.L.ctl,er.L.ctl],'Aynı takvimde aynı yük');
 const w0={u10:4,T:15,pace:360,mass:75,z0:.1};
 const signs=[90,270,0].map(windFrom=>round(M.windRoute([{len:5000,brg:90}],{windFrom,...w0}).delta));
 check('T60','Doğu yönünde karşı, arka ve yan rüzgâr',signs[0]>0&&signs[1]<0&&signs[2]===0,signs,'Boyuna bileşen modelinde artı, eksi, sıfır saniye');
 const seq=[100,0,50,100,10,0,0],l=M.loadSeries(seq.map((load,i)=>({t:i,load})));
 const independent=tau=>seq.reduce((acc,y,i)=>acc+y*(1-Math.exp(-1/tau))*Math.exp(-(seq.length-1-i)/tau),0);
 check('T61','Üstel yüklerin doğrudan ağırlıklı toplamla kontrolü',Math.abs(l.at(-1).ctl-independent(42))<1e-10&&Math.abs(l.at(-1).atl-independent(7))<1e-10,[l.at(-1).ctl,l.at(-1).atl],[independent(42),independent(7)]);
 const fresh=C.analyze(input([[1,5,125],[4,5,155]]),cfg,now), grp=C.readiness(fresh);
 check('T62','Hazırlıkta iki uzun kayıtla payda',grp.lg===5&&Math.abs(grp.wk-10/6)<1e-10,{lg:grp.lg,wk:grp.wk},'En uzun iki kayıt ortalama 5 km, haftalık 10/6 km');
 const iso=C.analyze(input([[1,5,140],[7,5,180]]),cfg,now),future=C.analyze(input([[-1,40,194],[1,5,140],[7,5,180]]),cfg,now);
 check('T63','İleri tarihli aktiviteyi ana hesaptan dışlama',future.runs.length===2&&Math.abs(iso.L.ctl-future.L.ctl)<1e-10,future.runs.length,'İki geçerli koşu');
 const f=M.friendPct(42.4,33,false);
 check('T64','FRIEND dayanak noktası ve desteklenmeyen yaş',f.p===50&&M.friendPct(42.4,40,false)==null,[f.p,M.friendPct(42.4,40,false)],'33 yaş erkek için 50, 40 yaş satırı yok');
}
{
 body=Array.from({length:12},(_,i)=>({...record,id:80+i,start_date:'2026-12-'+String(17-i).padStart(2,'0')+'T00:00:01Z',start_date_local:'2026-12-'+String(17-i).padStart(2,'0')+'T00:00:01Z',moving_time:2400,distance:6600,average_speed:2.75}));
 const tm=await src.runs(0,20),nightA=C.analyze({runs:tm.items,perf:{},dec:{},lt:{}},cfg,now);
 const badge=C.abilities(nightA).find(x=>x.key==='owl');
 check('T65','Gizlenmiş saate benzeyen 12 kayıt',badge.state!=='open',{status:badge.state,localHour:new Date(tm.items[0].t).getHours()},'Zamanı belirsiz kaydı gece/şafak hesabına kesin saat gibi alma');
 const dd=input(Array.from({length:9},(_,i)=>[i+1,6,145+i,2250-i*50]));
 dd.runs.forEach((r,i)=>{r.sport=i%3===0?'VirtualRun':i%3===1?'TrailRun':'Run'});
 const q=C.analyze(dd,cfg,now);
 check('T66','Sanal koşu, patika ve yol koşusunun tek modele girmesi',!q.pool.some(x=>x.sport==='VirtualRun'),q.pool.map(x=>x.sport),'Sanal ve açık hava ölçümlerinin dahil edilmesi açık bir tercih olmalı');
 const ag=[100,101,106].map(age=>M.ageGrade('Fastest5k',2400,age,false));
 check('T67','Yaş tablosu dışındaki değer',ag[1]==null&&ag[2]==null,ag,'Tablo sınırı açıklanır veya 100 yaş üzeri verilmez');
 const weekOnce=C.analyze(input(Array.from({length:8},(_,i)=>[2+i*7,6])),{...cfg,wkN:1},now);
 const lim=C.limits(weekOnce);
 check('T68','Her hafta bir düzenli koşu',!lim.ret,lim.ret,'Haftada bir hedefine uyan profil her hafta dönüşte sayılmamalı');
 const man=C.analyze(input([[3,7,152]]),{...cfg,lthr:205},now);
 check('T69','Elle eşik üst sınırının uygulanması',man.lthr===194,man.lthr,'197 − 3 = 194. Ekran uyumu ayrıca sınanmalı');
 const z=M.trimp(60,184,55,197,true),zF=M.trimp(60,184,55,197,false);
 check('T70','Ham iki TRIMP katsayısı',Math.abs(z-60*(129/142)*.64*Math.exp(1.92*129/142))<1e-7&&Math.abs(zF-60*(129/142)*.86*Math.exp(1.67*129/142))<1e-7,[round(z),round(zF)],'Formüller kendi katsayılarıyla aynı');
 const pair=C.analyze(input([[.1,10,184,3600],[.4,10,184,3600]]),cfg,now);
 const combined=Array.from(pair.byDay.values());
 check('T71','Aynı antrenman gününde iki yük',combined.length===1&&Math.abs(combined[0]-200)<1e-7,combined,'100 + 100 = 200');
 const art=C.analyze(input([[10,5,149],[13,6,151]]),cfg,now),dur=C.racePlan(art,5000,now+31*7*day);
 check('T72','Otuz hafta dışı yarış',dur===null,dur,'31 haftalık plan üretilmez');
}
const dif=list.filter(x=>!x.ok);
console.log(JSON.stringify({total:list.length,different:dif.length,checks:list},null,2));
process.exitCode=dif.length?1:0;
})().catch(e=>{console.error(e);process.exitCode=2});

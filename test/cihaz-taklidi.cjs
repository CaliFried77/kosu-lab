// Android çağrılarının JavaScript tarafı. Telefon, dış bağlantı ve gerçek bildirim yok.
process.env.TZ='Europe/Istanbul';
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const text=fs.readFileSync(path.join(__dirname,'../app/app.js'),'utf8');
const section=(a,b)=>{const i=text.indexOf(a),j=text.indexOf(b,i+1);assert(i>=0&&j>i);return text.slice(i,j)};
const C=require('../app/coach.js'),now=Date.parse('2026-12-14T16:00:00+03:00'), DAY=864e5;
class Clock extends Date{constructor(...a){super(...(a.length?a:[now]))}static now(){return now}}
const perf={},runs=Array.from({length:30},(_,i)=>{const id='r'+i;perf[id]={hr:145,mx:192,be:{}};return {id,t:now-(2+i*3)*DAY,v:2.5,time:3000,dist:7500,sport:'Run'}});
const S={rest:55,max:196,lthr:179,notif:'19:00'},st={runs,perf,lastSync:now,perfLeft:0},A=C.analyze(st,S,now),cache={};
const sent=[],channels=[],medals=[],cancelled=[];
let perm='granted',asked=0;
const LN={checkPermissions:async()=>({display:perm}),requestPermissions:async()=>{asked++;return {display:'denied'}},createChannel:async c=>channels.push(c),schedule:async x=>sent.push(x.notifications),cancel:async p=>cancelled.push(p)};
const Capacitor={Plugins:{LocalNotifications:LN,Ovr:{set:async x=>medals.push({...x})}}};
const env=vm.createContext({Date:Clock,st,S,A,CL:{g:'C'},LV:{L:47,into:124},lvlM:()=>[25,'d'],COACH:C,DAY,dataD:()=>st,window:{Capacitor},Capacitor,NATIVE:true,bagli:()=>true,AUTH:{c:{id:'1',secret:'s',access:'a',refresh:'r',exp:9}},LS:{get:(k,d)=>cache[k]??d,set:(k,v)=>cache[k]=v},$:()=>null,console});
vm.runInContext(section('function ovrP()', 'async function medalState()')+section('const NOTIF_IDS =','if (NATIVE && Capacitor.Plugins.LocalNotifications)'),env);
(async()=>{
 const plan=C.pings(A,{hm:'19:00'});await env.notify(); const batch=sent[0];
 assert.deepEqual(Array.from(batch,x=>[+x.schedule.at,x.title,x.body]),plan.map(x=>[x.at,x.title,x.body]));assert.equal(cancelled[0].notifications.length,12);
 assert(channels[0].importance===4&&batch.every(x=>x.channelId===channels[0].id&&x.extra.tab==='antrenor'));
 console.log('1. Antrenörün mesajları sesli kanala, saatiyle kuruldu');
 st.lastSync-=DAY;await env.notify();assert(/işlemedim/.test(sent.at(-1).find(x=>/ var$/.test(x.title)).body));
 console.log('2. Eşitleme eskiyse ilk mesaj koşuyu görmediğini söyler');
 S.notif='';await env.notify();assert.equal(sent.length,2);assert.equal(cancelled.length,3);
 S.notif='auto';perm='prompt';asked=0;await env.notify();await env.notify();assert.equal(asked,1);assert.equal(sent.length,2);
 console.log('3. Kapatma; izin yalnız bir kez kendiliğinden sorulur');
 const kosu=[];Capacitor.Plugins.Kosu={set:async x=>kosu.push(x)};Capacitor.isPluginAvailable=()=>true;perm='granted';await env.notify();
 assert(kosu[0].on&&kosu[0].refresh==='r'&&kosu[0].after===Math.floor(runs[0].t/1000)+300&&JSON.parse(kosu[0].say).t.easy.length===2&&JSON.parse(kosu[0].say).pings.length===sent.at(-1).length);
 S.notif='';await env.notify();assert(!kosu[1].on);S.notif='auto';
 console.log('4. Arka plan koşu habercisine anahtar, son koşu ve cümleler gitti; kapatınca durdu');
 const w={ovr:Math.round(A.ovr),derece:'C',seviye:47,metal:'d',xp:124/C.XP.level},bekle=()=>new Promise(r=>setImmediate(r));
 cache['kl.ovrW']=w.ovr;env.medalSync();await bekle();env.medalSync();assert.deepEqual(medals,[w]);
 env.medalSync.sent=false;env.medalSync();await bekle();assert.equal(medals.length,2);env.LV.L=48;env.medalSync();assert.equal(medals[2].seviye,48);
 console.log('5. Puan, derece ve seviye widget\'lara; değişmedikçe yeniden gitmez, açılışta ve değişince gider');
})().catch(e=>{console.error(e);process.exitCode=1})

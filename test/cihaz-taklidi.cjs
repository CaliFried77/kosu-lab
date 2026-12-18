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
let perm='granted';
const LN={checkPermissions:async()=>({display:perm}),createChannel:async c=>channels.push(c),schedule:async x=>sent.push(x.notifications),cancel:async p=>cancelled.push(p)};
const Capacitor={Plugins:{LocalNotifications:LN,Ovr:{set:async x=>medals.push(x.ovr)}}};
const env=vm.createContext({Date:Clock,st,S,A,COACH:C,DAY,dataD:()=>st,window:{Capacitor},Capacitor,NATIVE:true,LS:{get:k=>cache[k],set:(k,v)=>cache[k]=v},$:()=>null,console});
vm.runInContext(section('function ovrP()', 'async function medalState()')+section('const NOTIF_IDS =','if (NATIVE && Capacitor.Plugins.LocalNotifications)'),env);
(async()=>{
 await env.notify(); const batch=sent[0];assert.equal(batch.length,7);assert.equal(cancelled[0].notifications.length,7);
 assert.equal(batch[0].body,C.coach(A).text);assert(batch.slice(1).every(x=>x.title.includes('gözden geçir')));
 assert(channels[0].importance===2&&batch.every(x=>x.channelId===channels[0].id));
 console.log('1. Güncel plan ve altı genel hatırlatma, düşük önem kanalı');
 st.lastSync-=DAY;await env.notify();assert(sent.at(-1).every(x=>x.title.includes('gözden geçir')));
 console.log('2. Eski kayıtta kişisel seans bildirilmedi');
 S.notif='';await env.notify();assert.equal(sent.length,2);assert.equal(cancelled.length,3);
 perm='denied';S.notif='19:00';await env.notify();assert(cache['kl.notifyState'].includes('kapalı'));assert.equal(sent.length,2);
 console.log('3. Kapatma ve izin reddi');
 cache['kl.ovrW']=Math.round(A.ovr);env.medalSync();await new Promise(resolve=>setImmediate(resolve));env.medalSync();assert.equal(medals.length,1);
 env.medalSync.sent=false;env.medalSync();assert.deepEqual(medals,[Math.round(A.ovr),Math.round(A.ovr)]);
 console.log('4. Puan değişmeden açılış ve geri yükleme sonrası madalya yenileme');
})().catch(e=>{console.error(e);process.exitCode=1})

import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {catalogSeed,settingsSeed,quote} from './school-catalog.js';
import {completeLesson,finishOrder} from './school-orders.js';
for(const p of Object.values(catalogSeed)){
 for(const monthly of [true,false]){
  const first=quote(p,settingsSeed,monthly,true,'Online Class'),renew=quote(p,settingsSeed,monthly,false,'Online Class');
  assert.equal(first.total,monthly?p.monthly:p.offer);assert.equal(renew.total,monthly?p.monthlyRegular:p.regular);
  assert.equal(quote(p,settingsSeed,monthly,true,'Offline Class').total,first.total+15000*first.sessions);
  assert.equal(quote(p,{...settingsSeed,offerEnabled:false},monthly,true,'Online Class').price,renew.price);
 }
}
const docs=new Map([['checkout/user',{uid:'user',status:'verified',offer:true,sessions:4,verifiedAt:1}],['paymentProofs/user',{uid:'user'}]]);
let sequence=0;const ctx={db:{},ref:(...parts)=>parts.join('/'),s:{doc:col=>({id:'invoice'+ ++sequence,toString(){return col+'/'+this.id}}),collection:(_,col)=>col,serverTimestamp:()=>1,runTransaction:async(_,fn)=>{const ops=[];await fn({get:async ref=>({exists:()=>docs.has(String(ref)),data:()=>docs.get(String(ref))}),set:(r,d)=>ops.push(()=>docs.set(String(r),d)),update:(r,d)=>ops.push(()=>docs.set(String(r),{...docs.get(String(r)),...d})),delete:r=>ops.push(()=>docs.delete(String(r)))});ops.forEach(f=>f())}}};
await finishOrder(ctx,'user',0,'Faza','Senin',0);await assert.rejects(finishOrder(ctx,'user',0,'Faza','Senin',0));
assert.ok(docs.has('buyers/user'));assert.equal(docs.get('packages/invoice1').completed,0);
docs.set('lessons/one',{pkg:'invoice1',status:'open'});await completeLesson(ctx,'invoice1','one');await assert.rejects(completeLesson(ctx,'invoice1','one'));assert.equal(docs.get('packages/invoice1').completed,1);
for(const path of ['account','enroll','programs','trial','admin/pricing','admin/materials','admin/settings','admin/payments'])await access('dist/'+path+'/index.html');
const html=await readFile('dist/index.html','utf8');assert.ok(html.includes('Your Musical Journey'));console.log('Pricing, activation, session balance and school routes passed.');


import {normalizeWhatsApp,trialRequestUrl,trialConfirmationUrl,validateMeeting,ADMIN_WHATSAPP} from './school-whatsapp.js';
assert.equal(normalizeWhatsApp('0859 1715 21040'),ADMIN_WHATSAPP);
assert.equal(normalizeWhatsApp('+62 812 3456 7890'),'6281234567890');
assert.throws(()=>normalizeWhatsApp('abc'));assert.throws(()=>validateMeeting('http://example.com'));
const trial={name:'Ayu',contact:'081234567890',program:'Piano Lessons',schedule:'Sabtu 10.00 WIB'};
assert.equal(new URL(trialRequestUrl(trial)).pathname,'/'+ADMIN_WHATSAPP);
const confirmation=new URL(trialConfirmationUrl(trial,trial.schedule,'https://meet.example.com/abc'));
assert.equal(confirmation.pathname,'/6281234567890');assert.match(confirmation.searchParams.get('text'),/Sabtu 10.00 WIB/);assert.match(confirmation.searchParams.get('text'),/https:\/\/meet.example.com\/abc/);

import assert from 'node:assert/strict';
import {catalogSeed,settingsSeed} from './school-catalog.js';
if(!process.env.FIRESTORE_EMULATOR_HOST||!process.env.FIREBASE_AUTH_EMULATOR_HOST)throw Error('Start the Auth and Firestore emulators.');
const project='demo-fazaswara',base='http://'+process.env.FIRESTORE_EMULATOR_HOST+'/v1/projects/'+project+'/databases/(default)/documents';
const auth='http://'+process.env.FIREBASE_AUTH_EMULATOR_HOST+'/identitytoolkit.googleapis.com/v1/accounts:signUp?key=test';
async function user(email){const response=await fetch(auth,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'Local-test-only-482!',returnSecureToken:true})});assert.ok(response.ok);return response.json()}
function value(v){if(Array.isArray(v))return {arrayValue:{values:v.map(value)}};if(v===null)return {nullValue:null};return typeof v==='number'?{integerValue:String(v)}:typeof v==='boolean'?{booleanValue:v}:{stringValue:v}}
async function document(path,token,data){return fetch(base+'/'+path,{method:data?'PATCH':'GET',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:data?JSON.stringify({fields:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,value(v)]))}):undefined})}
const a=await user('first@example.test'),b=await user('second@example.test');
const check=async(p,code)=>{const r=await p;assert.equal(r.status,code,await r.text())};
await check(document('programs/piano',null,{...catalogSeed.piano,regular:1}),403);
await check(document('programs/piano',null,catalogSeed.piano),200);
await check(document('schoolSettings/public',null,settingsSeed),200);
await check(document('programs/piano',a.idToken,{...catalogSeed.piano,regular:1}),403);
async function order(total){const uid=a.localId;const data={uid,email:a.email,program:'piano',name:'Piano Lessons',spec:'Jazz Piano',monthly:true,method:'Online Class',schedule:'Senin',regular:340000,price:220000,total,sessions:4,duration:45,status:'payment',offer:true};
return fetch(base+':commit',{method:'POST',headers:{Authorization:'Bearer '+a.idToken,'Content-Type':'application/json'},body:JSON.stringify({writes:[{update:{name:'projects/'+project+'/databases/(default)/documents/checkout/'+uid,fields:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,value(v)]))},updateTransforms:[{fieldPath:'createdAt',setToServerValue:'REQUEST_TIME'}]}]})})}
await check(order(1),403);await check(order(220000),200);await check(order(220000),403);await check(document('checkout/'+a.localId,b.idToken),403);
await check(document('buyers/'+a.localId,a.idToken,{firstPurchase:'fake'}),403);
const pack={uid:a.localId,status:'active',grade:1,expires:null};await check(document('packages/test',a.idToken,pack),403);await check(document('packages/test','owner',pack),200);
await check(document('materials/test','owner',{uid:a.localId,pkg:'test',grade:1}),200);
await check(document('materials/test',a.idToken),200);await check(document('materials/test',b.idToken),403);
await check(document('packages/test','owner',{...pack,status:'expired'}),200);await check(document('materials/test',a.idToken),403);
console.log('Emulator verified pricing, enrollment ownership, immutable checkout and package access.');


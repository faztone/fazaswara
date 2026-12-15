import {catalogSeed,settingsSeed} from './school-catalog.js';
import {firebaseConfig} from './firebase-config.js';
const base='https://firestore.googleapis.com/v1/projects/'+firebaseConfig.projectId+'/databases/(default)/documents';
function encode(value){
 if(Array.isArray(value))return {arrayValue:{values:value.map(encode)}};
 if(typeof value==='boolean')return {booleanValue:value};
 if(typeof value==='number')return {integerValue:String(value)};
 return {stringValue:value};
}
async function seed(collection,id,data){
 const url=new URL(base+'/'+collection);url.searchParams.set('documentId',id);url.searchParams.set('key',firebaseConfig.apiKey);
 const existing=await fetch(base+'/'+collection+'/'+id+'?key='+firebaseConfig.apiKey);
 if(existing.ok)return;if(existing.status!==404)throw Error('Cannot read '+collection+'/'+id+': '+existing.status);
 const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,encode(v)]))})});
 if(!res.ok&&res.status!==409)throw Error('Cannot initialize '+collection+'/'+id+': '+await res.text());
}
await seed('schoolSettings','public',settingsSeed);
for(const [id,p] of Object.entries(catalogSeed))await seed('programs',id,p);
console.log('Program catalog initialized.');


import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import {catalogSeed,settingsSeed} from './school-catalog.js';
if(!process.env.FIRESTORE_EMULATOR_HOST||!process.env.FIREBASE_AUTH_EMULATOR_HOST)throw Error('Emulators required.');
const origin='http://127.0.0.1:5000', project='demo-fazaswara';
const authURL='http://'+process.env.FIREBASE_AUTH_EMULATOR_HOST,dbURL='http://'+process.env.FIRESTORE_EMULATOR_HOST;
function encode(v){if(v===null)return {nullValue:null};if(Array.isArray(v))return {arrayValue:{values:v.map(encode)}};return typeof v==='number'?{integerValue:String(v)}:typeof v==='boolean'?{booleanValue:v}:{stringValue:v}}
async function put(path,data){const r=await fetch(dbURL+'/v1/projects/'+project+'/databases/(default)/documents/'+path,{method:'PATCH',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({fields:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,encode(v)]))})});assert.ok(r.ok,await r.text())}
for(const [id,p] of Object.entries(catalogSeed))await put('programs/'+id,p);
await put('schoolSettings/public',{...settingsSeed,payment:'Instruksi uji emulator'});
const ar=await fetch(authURL+'/identitytoolkit.googleapis.com/v1/accounts:signUp?key=test',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'admin@example.test',password:'Emulator123!',returnSecureToken:true})});const admin=await ar.json();await put('admins/'+admin.localId,{enabled:true});
const browser=await chromium.launch({headless:true,channel:'chrome'});const errors=[];
const patched=(await readFile('dist/backend.js','utf8')).replaceAll('initializeApp(firebaseConfig','initializeApp({...firebaseConfig,projectId:"demo-fazaswara",apiKey:"test-key"}').replace('return { auth: authSdk.getAuth(app)',"authSdk.connectAuthEmulator(authSdk.getAuth(app),'"+authURL+"',{disableWarnings:true}); dbSdk.connectFirestoreEmulator(dbSdk.getFirestore(app),'127.0.0.1',8080); return { auth: authSdk.getAuth(app)");
async function page(viewport){const ctx=await browser.newContext({viewport});await ctx.route('**/backend.js',r=>r.fulfill({contentType:'application/javascript',body:patched}));
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(18000);p.on('dialog',d=>d.accept());return p}
try{
 const student=await page({width:390,height:844});
 await student.goto(origin);await student.getByRole('button',{name:'Monthly Package',exact:true}).click();assert.equal(await student.locator('.price-card').count(),3);assert.match(await student.locator('.price-amount').first().innerText(),/180.000/);
 assert.ok(await student.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await student.locator('.price-card').first().getByText('View Program Details').click();await student.getByRole('heading',{name:'Guitar Lessons',exact:true,level:1}).waitFor();
 await student.getByText('Get Started',{exact:true}).click();for(let i=0;i<2;i++)await student.getByRole('button',{name:'Lanjut',exact:true}).click();
 await student.getByLabel('Paket',{exact:true}).selectOption('Monthly Package');assert.match(await student.locator('.offer-summary').innerText(),/180.000/);assert.match(await student.locator('.offer-summary').innerText(),/Hemat/);
 await student.getByLabel('Paket',{exact:true}).selectOption('Single Session');for(let i=0;i<2;i++)await student.getByRole('button',{name:'Lanjut',exact:true}).click();
 await student.getByLabel(/Preferensi hari/).fill('Sabtu 10.00');await student.getByText('Lanjut',{exact:true}).click();
 await student.getByRole('heading',{name:'Akun murid',exact:true}).waitFor();await student.locator('.school-panel select').last().selectOption('Daftar');await student.getByLabel('Email',{exact:true}).fill('murid@example.test');await student.getByLabel('Kata sandi').fill('Student123!');await student.getByText('Lanjut',{exact:true}).click();await student.getByText('Ajukan enrollment').click();
 await student.locator('input[type=file]').setInputFiles({name:'receipt.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 TEST')});await student.getByText('Unggah bukti pembayaran').click();await student.getByText(/Bukti pembayaran sudah dikirim/).waitFor();
 const teacher=await page({width:1280,height:800});await teacher.goto(origin+'/admin/');await teacher.getByText('Silakan login sebagai admin.').waitFor();await teacher.getByLabel('Email',{exact:true}).fill('admin@example.test');await teacher.getByLabel('Kata sandi').fill('Emulator123!');await teacher.getByRole('button',{name:'Masuk',exact:true}).click();await teacher.locator('#dashboard').waitFor({state:'visible'});await teacher.goto(origin+'/admin/settings/');
 await teacher.locator('input[type=file]').waitFor();await teacher.locator('input[type=file]').setInputFiles({name:'qris.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a8ioAAAAASUVORK5CYII=','base64')});await teacher.getByText('Simpan QRIS').click();await student.reload();await student.locator('img[alt="QRIS pembayaran atas nama Faza Gaming Store"]').waitFor();await teacher.goto(origin+'/admin/enrollments/');
 await teacher.locator('.school-panel').filter({hasText:'murid@example.test'}).getByText('Verifikasi pembayaran',{exact:true}).click();
 await teacher.getByLabel('Pengajar',{exact:true}).first().waitFor().catch(async e=>{throw Error('Verification did not complete: '+await teacher.locator('#school-status').textContent()+' | '+await teacher.locator('body').innerText()+' | '+e.message)});await teacher.getByLabel('Pengajar',{exact:true}).first().fill('Pengajar uji');await teacher.getByText('Setujui & aktifkan').first().click();
 await student.reload();await student.getByText('Download invoice').waitFor();await student.getByText('My Package',{exact:true}).click();await student.getByText('Renew Package').waitFor();await student.getByText('Renew Package').click();await student.getByText('Lanjut',{exact:true}).click();await student.getByText('Lanjut',{exact:true}).click();assert.match(await student.locator('.school-panel').innerText(),/75.000/);
 assert.deepEqual(errors,[]);console.log('Mobile pricing, real Auth enrollment, proof upload, admin approval, package access, invoices and renewal passed in browser.');
}finally{await browser.close()}


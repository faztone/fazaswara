import {context,node,button,link,field,notice,dataUrl} from './school-ui.js';
import {catalogSeed,settingsSeed,rupiah} from './school-catalog.js';
import {trialConfirmationUrl,validateMeeting} from './school-whatsapp.js';
import {finishOrder,completeLesson,download} from './school-orders.js';
const root=document.querySelector('#school-content'),view=location.pathname.split('/')[2];
const pages={pricing:'Program & Harga',enrollments:'Pendaftaran & Pembayaran',trials:'Permintaan Trial',payments:'Pembayaran',packages:'Paket Murid',curriculum:'Kurikulum',materials:'Materi',schedule:'Jadwal',assignments:'Tugas',progress:'Progres Murid',certificates:'Sertifikat',settings:'Pengaturan',songs:'Perpustakaan Lagu'};
function portalTypes(collection) {
 if(collection==='assignments')return ['assignment'];
 if(collection==='lessons')return ['schedule'];
 if(collection==='materials')return ['material'];
 if(collection==='modules')return ['curriculum'];
 if(collection==='awards')return ['certificate'];
 if(collection==='evaluations')return ['feedback','assessment'];
 return [];
}
function portalEntry(ctx,collection,id,data,type) {
 const body=[data.body,data.objective&&('Tujuan: '+data.objective),data.requirement&&('Syarat: '+data.requirement),
   Array.isArray(data.skills)&&data.skills.length&&('Kompetensi: '+data.skills.join(', ')),
   Array.isArray(data.scores)&&('Nilai: '+data.scores.join(' · ')),
   data.feedback&&('Feedback: '+data.feedback),Number.isFinite(data.score)&&('Nilai: '+data.score)]
   .filter(Boolean).join('\n');
 return {type,title:data.title||pages[collection]||'Pembelajaran',date:data.date||'',body,grade:data.grade??0,
   pkg:data.pkg||'',schoolCollection:collection,schoolId:id,skills:Array.isArray(data.skills)?data.skills:[],
   objective:data.objective||'',requirement:data.requirement||'',meeting:data.meeting||'',hasPdf:Boolean(data.pdfParts),done:false,createdAt:data.createdAt||ctx.s.serverTimestamp()};
}
async function writePortalRecords(ctx,collection,id,data,includeSource=false,pdfParts=null,previousParts=0) {
 const types=portalTypes(collection);
 if(!data.uid||!types.length) { if(includeSource)await ctx.s.setDoc(ctx.ref(collection,id),data); return; }
 const studentRef=ctx.ref('students',data.uid),packageRef=data.pkg?ctx.ref('packages',data.pkg):null;
 const [student,packageSnapshot]=await Promise.all([ctx.s.getDoc(studentRef),packageRef?ctx.s.getDoc(packageRef):Promise.resolve(null)]);
 const existing=student.exists()?student.data():{},packageData=packageSnapshot?.exists()?packageSnapshot.data():{};
 const program=data.program||packageData.program||'';
 const instrument=program==='guitar'?'Gitar':program==='piano'?'Piano':
   String(data.name||packageData.name||'').toLowerCase().includes('guitar')?'Gitar':String(data.name||packageData.name||'').toLowerCase().includes('piano')?'Piano':'Music Technology';
 const batch=ctx.s.writeBatch(ctx.db);
 if(includeSource)batch.set(ctx.ref(collection,id),data);
 if(pdfParts){pdfParts.forEach((bytes,i)=>batch.set(ctx.ref('awards',id,'pdfParts',String(i)),{bytes:ctx.s.Bytes.fromUint8Array(bytes)}));for(let i=pdfParts.length;i<previousParts;i++)batch.delete(ctx.ref('awards',id,'pdfParts',String(i)));}
 batch.set(studentRef,{name:existing.name||data.email||packageData.email||'Murid',email:existing.email||data.email||packageData.email||'',instrument:existing.instrument||instrument,grade:Number.isInteger(existing.grade)?existing.grade:Number(data.grade??packageData.grade)||0,completed:existing.completed||[]},{merge:true});
 types.forEach(type=>batch.set(ctx.ref('students',data.uid,'entries','school-'+type+'-'+collection+'-'+id),portalEntry(ctx,collection,id,data,type)));
 await batch.commit();
}
async function syncPortalRecords(ctx,collection,id,data) {
 const types=portalTypes(collection);if(!data.uid||!types.length)return;
 const studentRef=ctx.ref('students',data.uid),packageRef=data.pkg?ctx.ref('packages',data.pkg):null;
 const [student,packageSnapshot]=await Promise.all([ctx.s.getDoc(studentRef),packageRef?ctx.s.getDoc(packageRef):Promise.resolve(null)]);
 const existing=student.exists()?student.data():{},packageData=packageSnapshot?.exists()?packageSnapshot.data():{};
 const program=data.program||packageData.program||'';
 const instrument=program==='guitar'?'Gitar':program==='piano'?'Piano':
   String(data.name||packageData.name||'').toLowerCase().includes('guitar')?'Gitar':String(data.name||packageData.name||'').toLowerCase().includes('piano')?'Piano':'Music Technology';
 const batch=ctx.s.writeBatch(ctx.db);
 batch.set(studentRef,{name:existing.name||data.email||packageData.email||'Murid',email:existing.email||data.email||packageData.email||'',instrument:existing.instrument||instrument,grade:Number.isInteger(existing.grade)?existing.grade:Number(data.grade??packageData.grade)||0,completed:existing.completed||[]},{merge:true});
 types.forEach(type=>batch.set(ctx.ref('students',data.uid,'entries','school-'+type+'-'+collection+'-'+id),portalEntry(ctx,collection,id,data,type),{merge:true}));
 await batch.commit();
}
async function ensurePortalRecords(ctx,collection,id,data) {
 const types=portalTypes(collection);if(!data.uid||!types.length)return;
 const refs=types.map(type=>ctx.ref('students',data.uid,'entries','school-'+type+'-'+collection+'-'+id));
 const [existing,student]=await Promise.all([Promise.all(refs.map(ref=>ctx.s.getDoc(ref))),ctx.s.getDoc(ctx.ref('students',data.uid))]);
 if(existing.every(snap=>snap.exists())&&student.exists())return;
 await syncPortalRecords(ctx,collection,id,data);
}
const CERTIFICATE_MAX_BYTES=5*1024*1024, CERTIFICATE_PART_BYTES=600000;
async function publishCertificate(ctx,id,data,file,previousParts=0){
 if(!file||!file.size||file.size>CERTIFICATE_MAX_BYTES)throw Error('Pilih PDF maksimal 5 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(String.fromCharCode(...bytes.subarray(0,5))!=='%PDF-')throw Error('File harus berupa PDF yang valid.');
 const parts=[];for(let offset=0;offset<bytes.length;offset+=CERTIFICATE_PART_BYTES)parts.push(bytes.slice(offset,offset+CERTIFICATE_PART_BYTES));
 const record={...data,pdfParts:parts.length,pdfSize:bytes.length,pdfName:(file.name||'sertifikat.pdf').slice(0,250)};
 await writePortalRecords(ctx,'awards',id,record,true,parts,Math.min(9,Math.max(0,Number(previousParts)||0)));
}
async function start(){const ctx=await context('admin'),u=ctx.auth.currentUser;
 if(!u||!(await ctx.s.getDoc(ctx.ref('admins',u.uid))).data()?.enabled){root.replaceChildren(link('Masuk sebagai admin','/admin/'));return}
 const cfgRef=ctx.ref('schoolSettings','public');
 // Seed missing documents only and recheck inside a transaction for concurrent admins.
 const expected=[[cfgRef,settingsSeed],...Object.entries(catalogSeed).map(([id,p])=>[ctx.ref('programs',id),p])];
 if(!(await ctx.s.getDoc(cfgRef)).exists())await ctx.s.runTransaction(ctx.db,async tx=>{const snaps=await Promise.all(expected.map(([ref])=>tx.get(ref)));snaps.forEach((snap,i)=>{if(!snap.exists())tx.set(...expected[i])})});
 else {const techRef=ctx.ref('programs','technology');if(!(await ctx.s.getDoc(techRef)).exists())await ctx.s.setDoc(techRef,catalogSeed.technology)}
 let cfg=(await ctx.s.getDoc(cfgRef)).data();if(view==='settings'&&!('qrisMerchant' in cfg)){const additions={qrisBytes:null,qrisType:'',qrisName:'',qrisMerchant:'Faza Gaming Store'};await ctx.s.updateDoc(cfgRef,additions);cfg={...cfg,...additions}}root.replaceChildren(node('h1',pages[view]));const menu=node('details',undefined,'school-admin-nav'),summary=node('summary','Menu admin · '+pages[view]),nav=node('nav');nav.setAttribute('aria-label','Navigasi dashboard admin');nav.append(link('Ringkasan','/admin/'));for(const [key,label] of Object.entries(pages)){const item=link(label,'/admin/'+key+'/');if(key===view)item.setAttribute('aria-current','page');nav.append(item)}menu.append(summary,nav);root.append(menu);
 const pageHelp={curriculum:'Modul dan kompetensi yang disimpan di sini langsung muncul di menu Skill Challenges murid.',materials:'Materi yang ditambahkan di sini langsung muncul di menu Learning Materials murid.',schedule:'Jadwal sesi yang ditambahkan di sini langsung muncul di Lesson Schedule murid.',assignments:'Tugas langsung muncul di Practice Assignment. Kiriman murid tersedia di sini untuk ditinjau.',progress:'Catatan perkembangan dan nilai tampil di Teacher Feedback serta Assessment murid.',certificates:'Unggah PDF sertifikat untuk dikirim ke menu Sertifikat murid. Maksimal 5 MB per file.',songs:'Lagu di sini tampil di Song Library murid sesuai instrumen dan grade.'};
 if(pageHelp[view])root.append(node('p',pageHelp[view],'school-linked-help'));
 const panel=title=>{const el=node('section',undefined,'school-panel');el.append(node('h2',title));root.append(el);return el};
 const reload=()=>location.reload();
 function edit(parent,data,schema,save){const f=node('form');const controls={};for(const [k,label] of Object.entries(schema)){const val=data[k];const input=field(f,label,Array.isArray(val)?val.join(' | '):String(val??''),typeof val==='boolean'?['true','false']:null,typeof val==='number'?'number':'text');if(typeof val==='number'){input.min='0';input.max='999999999';input.required=true}controls[k]=input}
 const b=node('button','Simpan','school-button');f.append(b);f.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{const next={...data};for(const [k,i] of Object.entries(controls)){const old=data[k];next[k]=typeof old==='number'?Number(i.value):typeof old==='boolean'?i.value==='true':Array.isArray(old)?i.value.split('|').map(s=>s.trim()).filter(Boolean):i.value.trim()}await save(next);notice('Perubahan tersimpan.')}catch(err){notice(err.message)}finally{b.disabled=false}};parent.append(f)}
 if(view==='settings'){
   const el=panel('Instruksi pembayaran');
   el.append(node('p','Isi instruksi transfer dan nama merchant. Murid akan melihatnya di Payment History.'));
   edit(el,{payment:cfg.payment||'',qrisMerchant:cfg.qrisMerchant||'Faza Gaming Store'},{payment:'Instruksi transfer / rekening',qrisMerchant:'Nama merchant QRIS'},async d=>ctx.s.updateDoc(cfgRef,d));
   const qr=node('section',undefined,'school-panel');qr.append(node('h2','QRIS'));
   const upload=field(qr,'Unggah QRIS (PNG, JPG, WebP · maks. 500 KB)','',null,'file');upload.accept='image/png,image/jpeg,image/webp';
   qr.append(node('p',cfg.qrisName?'QRIS aktif: '+cfg.qrisName+' · '+(cfg.qrisMerchant||'Nama merchant belum diisi'):'QRIS belum diunggah. Murid belum bisa melihat kode QR.'));
   if(cfg.qrisBytes){const image=node('img');image.alt='QRIS '+(cfg.qrisName||'pembayaran');image.width=220;image.src=dataUrl(cfg.qrisBytes,cfg.qrisType);qr.append(image)}
   qr.append(button('Simpan QRIS',async()=>{const file=upload.files[0];if(!file)throw Error('Pilih gambar QRIS terlebih dahulu.');if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>500000)throw Error('Gunakan PNG, JPG, atau WebP maksimal 500 KB.');await ctx.s.updateDoc(cfgRef,{qrisBytes:ctx.s.Bytes.fromUint8Array(new Uint8Array(await file.arrayBuffer())),qrisType:file.type,qrisName:file.name});reload()}));
   root.append(qr);
   const policy=node('details',undefined,'school-panel');policy.append(node('summary','Kebijakan, biaya, dan batas file'));
   edit(policy,{offline:cfg.offline,registration:cfg.registration,trialPrice:cfg.trialPrice,trialMinutes:cfg.trialMinutes,expiryDays:cfg.expiryDays,offerEnabled:cfg.offerEnabled,reschedule:cfg.reschedule,maxBytes:cfg.maxBytes,types:cfg.types},{offline:'Tambahan offline per sesi',registration:'Biaya pendaftaran',trialPrice:'Biaya trial',trialMinutes:'Durasi trial (menit)',expiryDays:'Masa paket (hari, 0 tanpa batas)',offerEnabled:'Aktifkan penawaran murid baru',reschedule:'Kebijakan perubahan jadwal',maxBytes:'Batas file (byte, maksimal 700000)',types:'Tipe file yang diizinkan (pisahkan dengan |)'},async d=>{if(d.maxBytes<1||d.maxBytes>700000)throw Error('Batas file 1–700000 byte.');await ctx.s.updateDoc(cfgRef,d)});
   root.append(policy);return
 }
 if(view==='songs'){
   const saved=await ctx.list('songLibrary');
   const create=node('section',undefined,'school-panel');create.append(node('h2','Tambah lagu ke Student Portal'),node('p','Lagu yang disimpan akan tampil untuk instrumen dan grade yang dipilih.'));
   const addForm=node('div'),addInstrument=field(addForm,'Instrumen','Piano',['Piano','Gitar','Music Technology']),addTitle=field(addForm,'Judul lagu'),addGrade=field(addForm,'Grade','0',['0','1','2','3','4','5']),addFocus=field(addForm,'Fokus latihan'),addUrl=field(addForm,'Tautan audio / materi HTTPS');
   addUrl.placeholder='https://…';
   create.append(addForm,button('Tambah lagu',async()=>{
     if(!addTitle.value.trim()||!addFocus.value.trim())throw Error('Isi judul lagu dan fokus latihan.');
     let url=addUrl.value.trim();if(url){let parsed;try{parsed=new URL(url)}catch{throw Error('Masukkan tautan lengkap, contoh https://…')}if(parsed.protocol!=='https:')throw Error('Tautan harus menggunakan HTTPS.');url=parsed.href}
     const ref=ctx.s.doc(ctx.s.collection(ctx.db,'songLibrary'));
     await ctx.s.setDoc(ref,{instrument:addInstrument.value,title:addTitle.value.trim(),grade:Number(addGrade.value),focus:addFocus.value.trim(),url});
     notice('Lagu berhasil ditambahkan ke Song Library murid.');await new Promise(resolve=>setTimeout(resolve,900));location.reload();
   }));root.append(create);
   if(!saved.length)root.append(node('p','Belum ada lagu tambahan. Murid masih dapat melihat lagu bawaan kurikulum.'));
   for(const song of saved){
     const card=node('section',undefined,'school-panel');card.append(node('h2',song.title||'Lagu tanpa judul'));
     const form=node('div'),instrument=field(form,'Instrumen',song.instrument||'Piano',['Piano','Gitar','Music Technology']),title=field(form,'Judul lagu',song.title||''),grade=field(form,'Grade',String(song.grade??0),['0','1','2','3','4','5']),focus=field(form,'Fokus latihan',song.focus||''),url=field(form,'Tautan audio / materi HTTPS',song.url||'');
     url.placeholder='https://…';card.append(form);
     card.append(button('Simpan perubahan',async()=>{
       if(!title.value.trim()||!focus.value.trim())throw Error('Isi judul lagu dan fokus latihan.');
       let nextUrl=url.value.trim();if(nextUrl){let parsed;try{parsed=new URL(nextUrl)}catch{throw Error('Masukkan tautan lengkap, contoh https://…')}if(parsed.protocol!=='https:')throw Error('Tautan harus menggunakan HTTPS.');nextUrl=parsed.href}
       await ctx.s.updateDoc(ctx.ref('songLibrary',song.id),{instrument:instrument.value,title:title.value.trim(),grade:Number(grade.value),focus:focus.value.trim(),url:nextUrl});
       notice('Perubahan lagu tersimpan.');await new Promise(resolve=>setTimeout(resolve,900));location.reload();
     }));
     card.append(button('Hapus lagu',async()=>{if(!confirm('Hapus lagu ini dari Song Library murid?'))return;await ctx.s.deleteDoc(ctx.ref('songLibrary',song.id));location.reload()}));
     root.append(card);
   }
   return;
 }
 if(view==='pricing'){const schema={name:'Nama program',description:'Tujuan belajar',group:'Kategori (piano, guitar, technology)',specializations:'Spesialisasi (pisahkan dengan |)',regular:'Harga reguler sesi',offer:'Harga sesi pertama',monthlyRegular:'Harga reguler paket',monthly:'Harga paket pertama',duration:'Menit per sesi',sessions:'Jumlah sesi paket',active:'Aktif',offerEnabled:'Promo aktif',benefits:'Benefit (pisahkan dengan |)'};
 function editor(id,data,parent){edit(parent,data,schema,async d=>{if(!d.name||!d.sessions||!d.duration||!d.specializations.length||!['piano','guitar','technology'].includes(d.group)||d.offer>d.regular||d.monthly>d.monthlyRegular)throw Error('Periksa kategori, durasi, sesi, dan harga.');await ctx.s.setDoc(ctx.ref('programs',id),d)})}
 for(const {id,...p} of await ctx.list('programs')){const details=node('details',undefined,'school-panel');details.append(node('summary',p.name));editor(id,p,details);root.append(details)}const newId=ctx.s.doc(ctx.s.collection(ctx.db,'programs')).id;editor(newId,{...catalogSeed.technology,name:'',active:false},panel('Tambah program'));return}
 if(view==='trials'){
 const trials=await ctx.list('trialRequests');if(!trials.length)panel('Belum ada permintaan trial');
 for(const t of trials){const el=panel(t.name);el.append(node('p',[t.program,t.contact,t.schedule,t.status].join(' · ')));
 const dt=field(el,'Jadwal konfirmasi (sertakan zona waktu)',t.schedule),meeting=field(el,'Tautan pertemuan HTTPS (opsional)',t.meeting||'',null,'url');
 const uid=field(el,'ID murid untuk akses trial',t.uid||''),material=field(el,'Materi trial (URL HTTPS)',t.material||''),placement=field(el,'Hasil placement assessment',t.placement||'');
 const openChat=(url)=>{const a=link('Buka WhatsApp ke calon murid',url);a.target='_blank';a.rel='noopener noreferrer';el.append(a);location.assign(url)};
 if(t.status==='confirmed'){try{el.append(link('Kirim ulang konfirmasi WhatsApp',trialConfirmationUrl(t, t.schedule, t.meeting||'')))}catch(err){el.append(node('p',err.message))}}
 else el.append(button('Konfirmasi & buka WhatsApp',async()=>{
  const schedule=dt.value.trim();if(!schedule)throw Error('Isi jadwal konfirmasi terlebih dahulu.');
  const meetingUrl=validateMeeting(meeting.value);const url=trialConfirmationUrl(t,schedule,meetingUrl);
  await ctx.s.updateDoc(ctx.ref('trialRequests',t.id),{status:'confirmed',schedule,meeting:meetingUrl,uid:uid.value.trim(),material:material.value.trim(),placement:placement.value.trim()});
  notice('Jadwal disimpan. Kirim pesan konfirmasi melalui WhatsApp.');openChat(url);
 }));
 }return}
 if(view==='payments'||view==='enrollments'){
 const orders=await ctx.list('checkout');if(!orders.length)panel('Belum ada enrollment yang menunggu');
 for(const d of orders){const el=panel(d.email);el.append(node('p',[d.name,d.spec,d.method,d.schedule,rupiah(d.total),d.status].join(' · ')));const ref=ctx.ref('checkout',d.id);
 if(d.status==='quotation'){const transport=field(el,'Total biaya transportasi (Rp)','',null,'number');el.append(button('Tetapkan total',async()=>{const n=Number(transport.value);if(!transport.value||!Number.isSafeInteger(n)||n<0)throw Error('Masukkan biaya transportasi.');await ctx.s.runTransaction(ctx.db,async tx=>{const snap=await tx.get(ref);if(snap.data()?.status!=='quotation')throw Error('Sudah diproses.');tx.update(ref,{transport:n,total:snap.data().total+n,status:'payment'})});reload()}))}
 if(['payment','verified'].includes(d.status)){const proof=await ctx.s.getDoc(ctx.ref('paymentProofs',d.id));if(proof.exists())el.append(button('Unduh bukti pembayaran',async()=>download((await ctx.s.getDoc(ctx.ref('paymentProofs',d.id))).data())));else el.append(node('p','Murid belum mengunggah bukti pembayaran.','payment-state'))}
 if(d.status==='payment')el.append(button('Verifikasi pembayaran',async()=>{if(!confirm('Pembayaran sudah diterima sesuai total?'))return;await ctx.s.runTransaction(ctx.db,async tx=>{const proof=await tx.get(ctx.ref('paymentProofs',d.id)),order=await tx.get(ref);if(!proof.exists()||order.data()?.status!=='payment')throw Error('Periksa bukti dan status transaksi.');tx.update(ref,{status:'verified',verifiedAt:ctx.s.serverTimestamp()})});reload()}));
 if(d.status==='verified'){const gr=field(el,'Grade awal','0',['0','1','2','3','4','5']),teacher=field(el,'Pengajar'),schedule=field(el,'Jadwal final',d.schedule);el.append(button('Setujui & aktifkan',async()=>{await finishOrder(ctx,d.id,Number(gr.value),teacher.value,schedule.value,cfg.expiryDays);reload()}))}
 else el.append(button('Tolak enrollment',async()=>{if(!confirm('Tolak permohonan ini?'))return;const archive=ctx.s.doc(ctx.s.collection(ctx.db,'orderHistory'));await ctx.s.runTransaction(ctx.db,async tx=>{const snap=await tx.get(ref);if(!snap.exists()||snap.data().status==='verified')throw Error('Transaksi sudah berubah.');tx.set(archive,{...snap.data(),status:'rejected'});tx.delete(ref);tx.delete(ctx.ref('paymentProofs',d.id))});reload()}))}
 if(view==='payments')for(const p of await ctx.list('packages')){const el=panel('Invoice '+p.id);el.append(node('p',p.email+' · '+rupiah(p.total)+(p.offer?' · New Student Offer':'')),button('Unduh bukti',async()=>download((await ctx.s.getDoc(ctx.ref('receipts',p.id))).data())))}return}
 const packages=await ctx.list('packages');if(!packages.length){panel('Belum ada paket yang sudah diaktifkan');return}
 for(const p of packages){const el=panel(p.email+' · '+p.name);el.append(node('p',p.spec+' · Grade '+p.grade+' · '+(p.sessions-p.completed)+' sesi tersisa'));
 if(view==='schedule'){for(const req of await ctx.list('reschedules',ctx.s.where('pkg','==',p.id))){el.append(node('p','Usulan jadwal: '+req.request),button('Konfirmasi perubahan jadwal',async()=>{const batch=ctx.s.writeBatch(ctx.db);batch.update(ctx.ref('lessons',req.id),{date:req.request});batch.delete(ctx.ref('reschedules',req.id));await batch.commit();reload()}))}}
 if(view==='packages'){edit(el,{teacher:p.teacher,grade:p.grade,status:p.status},{teacher:'Pengajar',grade:'Grade 0–5',status:'Status (active / expired)'},async v=>{if(v.grade>5||!['active','expired'].includes(v.status))throw Error('Periksa grade dan status.');await ctx.s.updateDoc(ctx.ref('packages',p.id),v);const studentRef=ctx.ref('students',p.uid),student=await ctx.s.getDoc(studentRef);if(student.exists())await ctx.s.updateDoc(studentRef,{grade:v.grade})});continue}
 const collection={schedule:'lessons',assignments:'assignments',materials:'materials',progress:'evaluations',certificates:'awards',curriculum:'modules'}[view];if(!collection)continue;
 const records=await ctx.list(collection,ctx.s.where('pkg','==',p.id));if(view==='certificates'){
   for(const row of records){
     await ensurePortalRecords(ctx,collection,row.id,row);
     const box=node('section',undefined,'school-panel');box.append(node('h3',row.title||'Sertifikat'),node('p',[row.date,row.pdfName||'PDF belum diunggah'].filter(Boolean).join(' · ')));
     const file=field(box,row.pdfParts?'Ganti PDF sertifikat':'Unggah PDF sertifikat','',null,'file');file.accept='application/pdf,.pdf';
     box.append(button(row.pdfParts?'Ganti PDF':'Kirim PDF ke murid',async()=>{
       const {id,...data}=row;await publishCertificate(ctx,id,data,file.files[0],row.pdfParts||0);
       notice('PDF sertifikat sudah dikirim ke portal murid.');await new Promise(resolve=>setTimeout(resolve,900));reload();
     }));el.append(box);
   }
   const title=field(el,'Judul sertifikat','Sertifikat Kelulusan'),date=field(el,'Tanggal terbit',new Date().toLocaleDateString('sv-SE'),null,'date'),file=field(el,'File sertifikat PDF (maks. 5 MB)','',null,'file');
   file.accept='application/pdf,.pdf';
   el.append(button('Terbitkan PDF sertifikat',async()=>{
     if(!title.value.trim()||!date.value)throw Error('Isi judul dan tanggal terbit.');
     const ref=ctx.s.doc(ctx.s.collection(ctx.db,'awards'));
     await publishCertificate(ctx,ref.id,{uid:p.uid,pkg:p.id,grade:p.grade,title:title.value.trim(),date:date.value,status:'open'},file.files[0]);
     notice('PDF sertifikat sudah dikirim ke portal murid.');await new Promise(resolve=>setTimeout(resolve,900));reload();
   }));continue;
 }
 for(const row of records){await ensurePortalRecords(ctx,collection,row.id,row);el.append(node('p',[row.title,row.date,row.status,row.body].filter(Boolean).join(' · ')));
 if(view==='schedule'&&row.status!=='completed')el.append(button('Konfirmasi sesi selesai',async()=>{if(confirm('Kurangi satu sesi untuk pertemuan ini?')){await completeLesson(ctx,p.id,row.id);reload()}}));
 if(view==='curriculum'){edit(el,{title:row.title,body:row.body,objective:row.objective||'',skills:row.skills||[],requirement:row.requirement||'',sequence:row.sequence||0,grade:row.grade},{title:'Judul',body:'Modul',objective:'Tujuan belajar',skills:'Kompetensi',requirement:'Syarat kelulusan',sequence:'Urutan',grade:'Grade'},async data=>{await ctx.s.updateDoc(ctx.ref(collection,row.id),data);await syncPortalRecords(ctx,collection,row.id,{...row,...data})})}
 if(view==='assignments'){
   const submissionPanel=node('div');el.append(submissionPanel);
   ctx.s.onSnapshot(ctx.ref('submissions',row.id),snap=>{
     submissionPanel.replaceChildren();
     if(!snap.exists()){submissionPanel.append(node('p','Belum ada kiriman tugas dari murid.'));return}
     const sub=snap.data();submissionPanel.append(node('p','Kiriman diterima: '+sub.name));
     submissionPanel.append(button('Unduh kiriman murid',()=>download(sub)));
     edit(submissionPanel,{feedback:row.feedback||'',score:row.score||0},{feedback:'Feedback untuk murid',score:'Nilai'},async v=>{await ctx.s.updateDoc(ctx.ref(collection,row.id),v);await syncPortalRecords(ctx,collection,row.id,{...row,...v})});
   },error=>notice(error.message));
 }
}
 const title=field(el,'Judul'),body=field(el,view==='schedule'?'Catatan / tautan pertemuan':'Instruksi, materi atau evaluasi'),date=field(el,'Tanggal','',null,'date');let upload;const meeting=view==='schedule'?field(el,'Tautan meeting HTTPS'):null;if(meeting)meeting.placeholder='https://meet.google.com/…';if(view==='schedule')date.required=true;const assessment=view==='progress'?['Teknik','Pemahaman musikal','Performa'].map(label=>field(el,label+' (0–100)','',null,'number')):null;const curriculumFields=[];if(view==='curriculum')for(const label of ['Tujuan belajar','Kompetensi (pisahkan dengan |)','Syarat kelulusan','Urutan modul'])curriculumFields.push(field(el,label));
 if(view==='materials')upload=field(el,'File materi','',null,'file');if(view==='schedule')el.append(node('p','Isi judul dan tanggal, lalu tekan Tambah agar jadwal tersimpan dan langsung dikirim ke portal murid. Tautan pertemuan opsional; gunakan URL lengkap yang diawali https://.','school-linked-help'));el.append(button('Tambah',async()=>{if(!title.value.trim())throw Error('Isi judul.');const ref=ctx.s.doc(ctx.s.collection(ctx.db,collection)),data={uid:p.uid,pkg:p.id,title:title.value.trim(),body:body.value.trim(),date:date.value,grade:p.grade,status:'open'};if(meeting){let meetingUrl=meeting.value.trim();if(meetingUrl){let parsed;try{parsed=new URL(meetingUrl)}catch{throw Error('Masukkan tautan lengkap, contoh https://meet.google.com/…')}if(parsed.protocol!=='https:')throw Error('Tautan meeting harus menggunakan HTTPS.');meetingUrl=parsed.href}data.meeting=meetingUrl;if(!data.date)throw Error('Pilih tanggal jadwal terlebih dahulu.')}if(assessment){const scores=assessment.map(i=>i.value===''?NaN:Number(i.value));if(scores.some(n=>!Number.isFinite(n)||n<0||n>100))throw Error('Isi ketiga nilai antara 0 dan 100.');data.scores=scores}if(view==='curriculum'){const [objective,skills,requirement,sequence]=curriculumFields;Object.assign(data,{objective:objective.value,skills:skills.value.split('|').map(v=>v.trim()).filter(Boolean),requirement:requirement.value,sequence:Number(sequence.value)||0})}let record=data;if(upload){const file=upload.files[0];if(!file||!file.size||file.size>Math.min(700000,cfg.maxBytes)||!cfg.types.includes(file.type))throw Error('Pilih file yang diizinkan maksimal '+Math.floor(Math.min(700000,cfg.maxBytes)/1000)+' KB.');record={...data,name:file.name,type:file.type,bytes:ctx.s.Bytes.fromUint8Array(new Uint8Array(await file.arrayBuffer())),createdAt:ctx.s.serverTimestamp()}}await writePortalRecords(ctx,collection,ref.id,record,true);notice(view==='schedule'?'Jadwal tersimpan dan dikirim ke Lesson Schedule murid.':'Data tersimpan dan dikirim ke portal murid.');await new Promise(resolve=>setTimeout(resolve,900));reload()}))}
}
start().catch(e=>notice(e.message));

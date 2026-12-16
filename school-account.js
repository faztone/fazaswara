import {context,node,button,link,field,notice,dataUrl} from './school-ui.js';
import {rupiah} from './school-catalog.js';
import {saveFile,download} from './school-orders.js';
const root=document.querySelector('#school-content');
const pages={overview:'Overview',learning:'My Learning',materials:'Learning Materials',schedule:'My Schedule',assignments:'Assignments',progress:'Progress & Assessment',packages:'My Package',payments:'Payment History',certificates:'Certificates',profile:'Profile & Settings'};
async function start(){const ctx=await context(),u=ctx.auth.currentUser;if(!u){root.replaceChildren(node('h1','Akun murid'),link('Masuk ke portal','/student/'));return}
 const view=new URLSearchParams(location.search).get('view')||'overview';const own=ctx.s.where('uid','==',u.uid);
 const [packages,cfgSnap,order]=await Promise.all([ctx.list('packages',own),ctx.s.getDoc(ctx.ref('schoolSettings','public')),ctx.s.getDoc(ctx.ref('checkout',u.uid))]);const cfg=cfgSnap.data();
 root.replaceChildren(node('h1',pages[view]||'Ruang belajar'));const nav=node('nav');for(const [id,label] of Object.entries(pages))nav.append(link(label,'/account/?view='+id));nav.append(link('Portal kurikulum','/student/'));root.append(nav);
 const panel=title=>{const e=node('section',undefined,'school-panel');e.append(node('h2',title));root.append(e);return e};
 if(view==='profile'){const ref=ctx.ref('preferences',u.uid),prefs=(await ctx.s.getDoc(ref)).data()||{};const el=panel(u.email);el.append(node('small','ID murid '+u.uid));const name=field(el,'Nama',u.displayName||''),phone=field(el,'Kontak',prefs.phone||''),photo=field(el,'URL foto HTTPS',u.photoURL||''),notify=field(el,'Preferensi notifikasi',prefs.notify||'Aktif',['Aktif','Nonaktif']);el.append(button('Simpan profil',async()=>{if(photo.value&&!/^https:\/\//i.test(photo.value))throw Error('Gunakan URL HTTPS.');await ctx.authSdk.updateProfile(u,{displayName:name.value,photoURL:photo.value||null});await ctx.s.setDoc(ref,{phone:phone.value,notify:notify.value});notice('Profil tersimpan.')}),button('Kirim email reset kata sandi',async()=>{await ctx.authSdk.sendPasswordResetEmail(ctx.auth,u.email);notice('Email reset dikirim.')}));return}
 if(view==='payments'){if(order.exists()){const d=order.data(),el=panel(d.name);el.append(node('p',d.spec+' · '+d.schedule+' · '+rupiah(d.total)));
 if(d.status==='quotation')el.append(node('p','Menunggu konfirmasi biaya transportasi.'));
 if(d.status==='verified')el.append(node('p','Pembayaran terverifikasi. Menunggu persetujuan enrollment.'));
 if(d.status==='payment'){
   const instructions=typeof cfg?.payment==='string'?cfg.payment.trim():'';
   if(instructions||cfg?.qrisBytes){
     el.append(node('h3','Instruksi pembayaran'));
     if(instructions)el.append(node('p',instructions));
     if(cfg?.qrisBytes){const image=node('img');image.src=dataUrl(cfg.qrisBytes,cfg.qrisType);image.alt='QRIS pembayaran atas nama '+(cfg.qrisMerchant||'merchant');image.width=260;image.loading='lazy';el.append(node('p','QRIS · '+(cfg.qrisMerchant||'Nama merchant belum diisi')),image,node('p','Scan QRIS dengan aplikasi pembayaran kamu, pastikan nama merchant sesuai, lalu selesaikan pembayaran.'))}
     el.append(node('p','Setelah transfer, unggah foto struk atau PDF konfirmasi transaksi. Admin akan memeriksa pembayaran sebelum mengaktifkan akses belajar.','payment-help'));
     const proof=await ctx.s.getDoc(ctx.ref('paymentProofs',u.uid));
     if(proof.exists())el.append(node('p','Bukti pembayaran sudah dikirim. Menunggu verifikasi admin.','payment-state'));
     else{
       el.append(node('p','Belum ada bukti pembayaran. Unggah setelah transfer selesai.','payment-state'));
       const input=field(el,'Bukti transfer berupa foto struk atau konfirmasi transaksi (JPG, PNG, PDF)','',null,'file');
       input.accept='image/jpeg,image/png,application/pdf';
       el.append(button('Unggah bukti pembayaran',async()=>{await saveFile(ctx,ctx.ref('paymentProofs',u.uid),input.files[0],cfg,{uid:u.uid},['image/jpeg','image/png','application/pdf']);location.reload()}));
     }
   }else el.append(node('h3','Menunggu instruksi pembayaran'),node('p','Admin belum mengisi instruksi atau mengunggah QRIS. Kamu belum perlu transfer atau mengunggah bukti. Cek halaman ini lagi setelah admin mengirim instruksi.','payment-state'));
 }}
 for(const p of packages){const el=panel('Invoice '+p.id);el.append(node('p',[p.name,p.paidAt.toDate().toLocaleDateString('id-ID'),rupiah(p.total),'Lunas'].join(' · ')),button('Download invoice',()=>{const content=['FAZASWARA','Invoice '+p.id,u.email,p.name,p.spec,p.sessions+' sesi','Total '+rupiah(p.total),'Lunas '+p.paidAt.toDate().toLocaleDateString('id-ID')].join('\n');download({name:'Invoice-'+p.id+'.txt',bytes:{toUint8Array:()=>new TextEncoder().encode(content)}})}))}
 for(const d of await ctx.list('orderHistory',own))panel(d.name+' · Pendaftaran ditolak');if(!packages.length&&!order.exists())panel('Belum ada pembayaran');return}
 if(!packages.length){for(const t of await ctx.list('trialRequests',own)){const trial=panel('Free trial · '+t.program);trial.append(node('p',t.schedule+' · '+t.status),node('p',t.placement||''));if(t.meeting?.startsWith('https://'))trial.append(link('Buka pertemuan trial',t.meeting));if(t.material?.startsWith('https://'))trial.append(link('Buka materi trial',t.material))}const el=panel(order.exists()?'Enrollment sedang diproses':'Belum ada paket');el.append(link(order.exists()?'Lihat status pembayaran':'Pilih program',order.exists()?'/account/?view=payments':'/enroll/'));return}
 for(const p of packages){const active=p.status==='active'&&(!p.expires||p.expires.toMillis()>Date.now());const el=panel(view==='overview'?'Halo, '+(u.displayName||u.email.split('@')[0]):p.name);
 el.append(node('p',[p.name,p.spec,'Grade '+p.grade,p.teacher].join(' · ')));
 const byPackage=ctx.s.where('pkg','==',p.id);
 if(['overview','packages','progress'].includes(view)){const meter=node('progress');meter.max=p.sessions;meter.value=p.completed;el.append(node('p',p.completed+' selesai · '+(p.sessions-p.completed)+' sesi tersisa'),meter)}
 if(view==='overview'||view==='packages'){el.append(node('p',p.schedule+' · '+p.duration+' menit/sesi · '+(active?'Aktif':'Kedaluwarsa')),node('p','Berlaku hingga '+(p.expires?p.expires.toDate().toLocaleDateString('id-ID'):'tanpa tanggal akhir')));const program=(await ctx.s.getDoc(ctx.ref('programs',p.program))).data();if(program)el.append(node('p','Harga perpanjangan dasar '+rupiah(p.monthly?program.monthlyRegular:program.regular)),link('Renew Package','/enroll/?program='+encodeURIComponent(p.program)+'&package='+(p.monthly?'monthly':'single')))}
 const collections={overview:['lessons','evaluations'],learning:['modules'],progress:['evaluations'],schedule:['lessons'],materials:['materials'],assignments:['assignments'],certificates:['awards'],packages:['lessons']}[view]||[];
 for(const col of collections){if(['materials','modules','assignments'].includes(col)&&!active){el.append(node('p','Perpanjang paket untuk membuka materi dan tugas.'));continue}
 const cond=[own,byPackage];
 const rows=['materials','modules','assignments'].includes(col) ? (await Promise.all(Array.from({length:p.grade+1},(_,grade)=>ctx.list(col,...cond,ctx.s.where('grade','==',grade))))).flat() : await ctx.list(col,...cond);rows.sort((a,b)=>(a.date||'').localeCompare(b.date||''));if(!rows.length)el.append(node('p','Belum ada '+({lessons:'jadwal',evaluations:'evaluasi',materials:'materi',modules:'modul',assignments:'tugas',awards:'sertifikat'}[col])+'.'));
 if(col==='modules')rows.sort((a,b)=>(a.sequence||0)-(b.sequence||0));for(const r of rows){const art=node('article');art.append(node('h3',r.title),node('p',[r.date,r.body,r.status==='completed'?'Selesai':'',r.feedback,r.score!=null?'Nilai '+r.score:''].filter(Boolean).join(' · ')));
 if(col==='modules'){art.append(node('p',r.objective||''),node('p',r.requirement||''));const ref=ctx.ref('moduleProgress',r.id);const done=(await ctx.s.getDoc(ref)).data()?.completed||[];for(const [i,skill] of (r.skills||[]).entries()){const label=node('label',skill),check=node('input');check.type='checkbox';check.checked=done.includes(i);check.onchange=async()=>{check.disabled=true;try{await ctx.s.setDoc(ref,{uid:u.uid,pkg:p.id,completed:check.checked?ctx.s.arrayUnion(i):ctx.s.arrayRemove(i)},{merge:true})}catch(e){check.checked=!check.checked;notice(e.message)}finally{check.disabled=false}};label.prepend(check);art.append(label)}}
 if(col==='materials')art.append(button('Unduh materi',()=>download(r)));
 if(col==='awards')art.append(button('Cetak sertifikat',()=>window.print()));
 if(col==='assignments'){const sub=await ctx.s.getDoc(ctx.ref('submissions',r.id));art.append(node('p',sub.exists()?'Tugas sudah dikumpulkan.':'Menunggu pengumpulan.'));const input=field(art,'File tugas','',null,'file');input.accept=cfg.types.join(',');art.append(button('Kirim tugas',async()=>{await saveFile(ctx,ctx.ref('submissions',r.id),input.files[0],cfg,{uid:u.uid,pkg:p.id});location.reload()}))}
 if(col==='lessons'&&view==='schedule'&&r.status!=='completed'){const pref=field(art,'Usulan jadwal baru');art.append(node('p',cfg.reschedule),button('Ajukan perubahan',async()=>{if(!pref.value.trim())throw Error('Isi usulan jadwal.');await ctx.s.setDoc(ctx.ref('reschedules',r.id),{uid:u.uid,pkg:p.id,request:pref.value.trim()});notice('Permintaan diterima.')}))}
 el.append(art)}}
 }}
start().catch(e=>notice(e.message));

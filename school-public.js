import {context,catalog,node,button,link,notice,field,card,showBenefits,groupNames} from './school-ui.js';
import {normalizeWhatsApp,trialRequestUrl} from './school-whatsapp.js';
import {quote,rupiah} from './school-catalog.js';
const root=document.querySelector('#school-content'), params=new URLSearchParams(location.search);
async function start(){
 const ctx=await context(),{programs,settings}=await catalog(ctx);
 if(!settings||!programs.length){root.textContent='Katalog harga sedang disiapkan.';return}
 root.replaceChildren();
 if(location.pathname.startsWith('/trial'))return trial(ctx,settings);
 if(location.pathname.startsWith('/enroll'))return enroll(ctx,programs,settings);
 if(location.pathname.startsWith('/programs')){
 const p=programs.find(x=>x.id===params.get('id'));if(!p){root.append(node('h1','Programs'),...programs.map(x=>link(x.name,'?id='+encodeURIComponent(x.id))));return}
 root.append(node('h1',p.name),node('p',p.description),node('h2','Pilihan spesialisasi'));
 if(p.group==='technology')for(const x of programs.filter(x=>x.group===p.group&&x.id!==p.id))root.append(link(x.name,'?id='+encodeURIComponent(x.id)));
 showBenefits(root,p.specializations);root.append(node('h2','Kurikulum & tujuan belajar'),node('p',p.description+' Grade 0–5 mencakup dasar, teknik, penerapan, interpretasi, pengembangan mandiri, dan proyek akhir.'),node('h2','Metode & pengajar'),node('p','Sesi privat online, offline, atau kunjungan rumah. Admin mengonfirmasi pengajar dan jadwal sesuai pilihan kelas.'));
 pricing(root,[p],settings);root.append(node('h2','Student Access Included'));showBenefits(root,p.benefits);
 const faq=node('details');faq.append(node('summary','Kapan dashboard bisa digunakan?'),node('p','Setelah pembayaran diverifikasi dan enrollment disetujui admin.'));root.append(faq);return}
 pricing(root,['guitar','piano','technology'].map(id=>programs.find(x=>x.id===id)).filter(Boolean),settings);
 const benefits=node('details');benefits.append(node('summary','Student benefits included'));showBenefits(benefits,programs[0].benefits);root.append(benefits);
}
function pricing(parent,programs,settings){const bar=node('div',undefined,'school-actions'),grid=node('div',undefined,'school-grid');let monthly=false;
 const controls=['Single Session','Monthly Package'].map((name,i)=>button(name,()=>{monthly=Boolean(i);render()}));
 function render(){controls.forEach((b,i)=>b.setAttribute('aria-pressed',String(Boolean(i)===monthly)));grid.replaceChildren(...programs.map(p=>card(p,settings,monthly)))}
 bar.append(...controls);parent.append(bar,grid);render()}
function trial(ctx,cfg){root.append(node('h1','Book a Free Trial'),node('p',cfg.trialMinutes+' menit · '+rupiah(cfg.trialPrice)));const f=node('form',undefined,'school-panel');
 const name=field(f,'Nama'),contact=field(f,'WhatsApp'),group=field(f,'Program','Piano Lessons',Object.values(groupNames)),when=field(f,'Preferensi hari dan jam');for(const x of [name,contact,when]){x.required=true;x.maxLength=100}
 const send=node('button','Kirim permintaan','school-button');f.append(send);root.append(f);
 f.onsubmit=async e=>{e.preventDefault();if(send.disabled)return;send.disabled=true;
 try{const phone=normalizeWhatsApp(contact.value);if(!name.value.trim()||!when.value.trim())throw Error('Isi nama dan preferensi jadwal.');
 const request={uid:ctx.auth.currentUser?.uid||'',name:name.value.trim(),contact:phone,program:group.value,schedule:when.value.trim(),status:'pending'};
 const url=trialRequestUrl(request);
 await ctx.s.addDoc(ctx.s.collection(ctx.db,'trialRequests'),{...request,createdAt:ctx.s.serverTimestamp()});
 const chat=link('Buka WhatsApp ke FAZASWARA',url);chat.target='_blank';chat.rel='noopener noreferrer';
 root.replaceChildren(node('h1','Permintaan trial diterima'),node('p','Jadwal menunggu konfirmasi admin. Kirim pesan WhatsApp agar permintaanmu mudah ditemukan.'),chat);
 location.assign(url);
 }catch(err){notice(err.message)}finally{send.disabled=false}}}
async function enroll(ctx,programs,cfg){
 const initial=programs.find(x=>x.id===params.get('program'))||programs[0];
 let group=initial.group,p=initial,spec=p.specializations[0],monthly=params.get('package')==='monthly',method='Online Class',when='',step=1,eligible=false,saving=false;
 async function account(){const u=ctx.auth.currentUser;if(!u)return;const pending=await ctx.s.getDoc(ctx.ref('checkout',u.uid));if(pending.exists()){location.replace('/account/?view=payments');return}
 eligible=!(await ctx.s.getDoc(ctx.ref('buyers',u.uid))).exists()}
 await account();const stages=['Program','Spesialisasi','Paket','Metode','Preferensi jadwal','Akun murid','Ringkasan'];
 function render(){root.replaceChildren(node('small','ENROLLMENT · '+step+' / 10'),node('h1',stages[step-1]));const progress=node('progress');progress.max=10;progress.value=step;root.append(progress);const f=node('form',undefined,'school-panel');root.append(f);
 if(step===1){const choices=[...new Set(programs.map(x=>x.group))];const pick=field(f,'Program',groupNames[group],choices.map(x=>groupNames[x]));pick.onchange=()=>{group=choices.find(x=>groupNames[x]===pick.value);p=programs.find(x=>x.group===group);spec=p.specializations[0]}}
 if(step===2){const list=programs.filter(x=>x.group===group).flatMap(x=>x.specializations.map(s=>({p:x,s})));const pick=field(f,'Spesialisasi',spec,list.map(x=>x.s));pick.onchange=()=>{const row=list[pick.selectedIndex];p=row.p;spec=row.s}}
 if(step===3){const pick=field(f,'Paket',monthly?'Monthly Package':'Single Session',['Single Session','Monthly Package']);pick.setAttribute('aria-label','Paket');pick.onchange=()=>{monthly=pick.selectedIndex===1;render()};summary(f);const benefits=node('details');benefits.append(node('summary','Fasilitas yang termasuk'));showBenefits(benefits,p.benefits);f.append(benefits)}
 if(step===4){const pick=field(f,'Cara belajar',method,['Online Class','Offline Class','Home Visit']);pick.onchange=()=>{method=pick.value;render()};summary(f)}
 if(step===5){const i=field(f,'Preferensi hari dan jam (contoh Sabtu 10.00 WIB)',when);i.required=true;i.maxLength=100;i.oninput=()=>when=i.value;f.append(node('p','Admin akan mengonfirmasi jadwal final.'))}
 let authenticate;
 if(step===6){if(ctx.auth.currentUser)f.append(node('p',ctx.auth.currentUser.email));else{f.append(node('p','Baru pertama kali? Daftar akun dengan email. Jika sudah punya akun, pilih Masuk. Penawaran diperiksa otomatis tanpa kode promo.','offer-help'));const mode=field(f,'Akun','Daftar',['Masuk','Daftar']);const email=field(f,'Email','',null,'email'),pw=field(f,'Kata sandi','',null,'password');email.required=pw.required=true;authenticate=async()=>{const fn=mode.value==='Daftar'?ctx.authSdk.createUserWithEmailAndPassword:ctx.authSdk.signInWithEmailAndPassword;await fn(ctx.auth,email.value.trim(),pw.value);await account()}}}
 if(step===7){summary(f);f.append(node('p',when+' · '+ctx.auth.currentUser.email));showBenefits(f,p.benefits)}
 const actions=node('div',undefined,'school-actions');if(step>1)actions.append(button('Kembali',()=>{step--;render()}));const next=node('button',step===7?'Ajukan enrollment':'Lanjut','school-button');actions.append(next);f.append(actions);
 f.onsubmit=async e=>{e.preventDefault();if(saving)return;saving=true;next.disabled=true;try{if(authenticate)await authenticate();if(step<7){step++;render();return}
 const u=ctx.auth.currentUser,q=quote(p,cfg,monthly,eligible,method);await ctx.s.setDoc(ctx.ref('checkout',u.uid),{uid:u.uid,email:u.email,program:p.id,name:p.name,spec,monthly,method,schedule:when,regular:q.regular,price:q.price,total:q.total,sessions:q.sessions,duration:p.duration,createdAt:ctx.s.serverTimestamp(),status:method==='Home Visit'?'quotation':'payment',offer:q.price<q.regular});
 location.assign('/account/?view=payments')}catch(err){notice(err.message)}finally{next.disabled=false;saving=false}}}
 function summary(f){
  const signedIn=Boolean(ctx.auth.currentUser),q=quote(p,cfg,monthly,signedIn?eligible:true,method);
  f.append(node('h3',p.name),node('p',spec+' · '+q.sessions+' sesi × '+p.duration+' menit · '+method));
  const box=node('section',undefined,'offer-summary');box.setAttribute('aria-label','Ringkasan harga');
  const saved=q.regular-q.price;
  if(saved>0){
   box.append(node('strong',signedIn?'Penawaran murid baru aktif':'Penawaran murid baru'),node('del',rupiah(q.regular)),node('p',rupiah(q.price)+' · Hemat '+rupiah(saved),'offer-price'));
   box.append(node('small',signedIn?'Diskon diterapkan otomatis pada pembelian pertama.':'Harga perkiraan. Daftar atau masuk untuk memeriksa kelayakan akun.'));
  }else{
   box.append(node('strong','Harga reguler'),node('p',rupiah(q.price),'offer-price'));
   box.append(node('small',!cfg.offerEnabled||!p.offerEnabled?'Penawaran program ini sedang tidak aktif.':signedIn&&!eligible?'Akun ini sudah pernah mengaktifkan paket. Penawaran berlaku untuk pembelian pertama.':'Belum ada potongan harga untuk pilihan ini.'));
  }
  const registration=cfg.registration||0,extra=q.total-q.price-registration;
  if(extra>0)box.append(node('p','Tambahan offline '+rupiah(extra)));
  if(registration>0)box.append(node('p','Biaya pendaftaran '+rupiah(registration)));
  box.append(node('p','Total '+rupiah(q.total),'offer-total'));
  if(method==='Home Visit')box.append(node('small','Biaya transportasi dikonfirmasi admin.'));
  f.append(box);
  if(!signedIn)f.append(node('p','Cara mendapatkan penawaran: lanjutkan formulir, daftar atau masuk, lalu periksa total sebelum mengajukan. Tidak perlu kode promo.','offer-help'));
 }
 render()}
start().catch(e=>{root.textContent='Data belum dapat dimuat.';notice(e.message)});


export const benefits = ['Private 1-on-1 Lessons','Personalized Learning Path','Structured Music Curriculum','Student Dashboard Access','Digital Learning Materials','Learning Progress Tracking','Practice Assignments','Personalized Teacher Feedback','Lesson Scheduling','Learning History','Digital Certificate setelah lulus'];
const rows = [
 ['guitar','Guitar Lessons',45,75000,50000,180000,'Dari petikan pertama hingga improvisasi di atas progresi akor.','Acoustic Guitar|Electric Guitar|Fingerstyle Guitar|Lead Guitar|Rhythm Guitar|Jazz & Blues Guitar'],
 ['piano','Piano Lessons',45,85000,60000,220000,'Bangun koordinasi tangan, baca notasi, dan iringi lagu pilihanmu.','Pop Piano|Classical Piano|Jazz Piano|Worship Piano|Piano Accompaniment|Piano Improvisation'],
 ['technology','Music Technology',60,95000,65000,240000,'Kenali alur kerja DAW dari rekaman pertama sampai ekspor audio.','Basic Music Technology'],
 ['production','Music Production',60,125000,80000,300000,'Kembangkan ide musik menjadi produksi lengkap.'],
 ['arrangement','Music Arrangement',60,125000,80000,300000,'Susun harmoni, tekstur, dan bentuk lagu untuk ansambel.'],
 ['recording','Audio Recording',60,110000,75000,280000,'Atur mikrofon, gain, dan alur sinyal untuk merekam take yang bersih.'],
 ['mixing','Mixing & Mastering',60,150000,100000,360000,'Latih keseimbangan level, EQ, dinamika, dan persiapan master.'],
 ['midi','MIDI Programming',60,110000,70000,260000,'Program not, velocity, dan artikulasi instrumen virtual.'],
 ['beats','Beat Making',60,110000,70000,260000,'Bangun groove melalui programming drum, bass, dan sampling.'],
 ['vocal','Vocal Production',60,125000,80000,300000,'Rekam, pilih take, dan susun layer vokal.']
];
export const catalogSeed = Object.fromEntries(rows.map(([id,name,duration,regular,offer,monthly,description,spec])=>[id,{
 name,duration,regular,offer,monthly,monthlyRegular:regular*4,sessions:4,group:['piano','guitar'].includes(id)?id:'technology',description,
 specializations:(spec||name).split('|'),benefits,active:true,offerEnabled:true
}]));
export const settingsSeed={offline:15000,registration:0,trialMinutes:30,trialPrice:0,payment:'',qrisBytes:null,qrisType:'',qrisName:'',qrisMerchant:'Faza Gaming Store',expiryDays:0,offerEnabled:true,reschedule:'Ajukan perubahan jadwal kepada pengajar.',maxBytes:700000,types:['application/pdf','audio/mpeg','audio/wav','audio/midi','audio/x-midi','video/mp4','application/zip','image/jpeg','image/png']};
export function quote(program,settings,monthly,eligible,method) {
 const regular=monthly?program.monthlyRegular:program.regular;
 const sessions=monthly?program.sessions:1;
 const price=eligible && settings.offerEnabled && program.offerEnabled ? (monthly?program.monthly:program.offer):regular;
 const fee=method==='Offline Class'?sessions*settings.offline:0;
 return {regular,price,sessions,total:price+fee+settings.registration,discount:regular?Math.round(100*(regular-price)/regular):0};
}
export const rupiah=n=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n);


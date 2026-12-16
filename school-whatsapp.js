export const ADMIN_WHATSAPP='62859171521040';
export function normalizeWhatsApp(value){
 let n=String(value||'').trim().replace(/[\s().-]/g,'');
 if(n.startsWith('+'))n=n.slice(1);
 if(n.startsWith('0'))n='62'+n.slice(1);
 if(!/^[1-9]\d{8,14}$/.test(n))throw Error('Masukkan nomor WhatsApp yang valid, misalnya 0859…');
 return n;
}
export function validateMeeting(value){
 const s=String(value||'').trim();if(!s)return '';
 let url;try{url=new URL(s)}catch{throw Error('Tautan pertemuan harus berupa URL HTTPS lengkap.')}
 if(url.protocol!=='https:'||url.username||url.password)throw Error('Gunakan tautan HTTPS yang valid.');
 return url.href;
}
const wa=(phone,message)=>'https://wa.me/'+normalizeWhatsApp(phone)+'?text='+encodeURIComponent(message);
export function trialRequestUrl(t){
 return wa(ADMIN_WHATSAPP,['Halo FAZASWARA, aku ingin mengajukan Free Trial.','Nama: '+t.name,'WhatsApp: '+t.contact,'Program: '+t.program,'Preferensi jadwal: '+t.schedule].join('\n'));
}
export function trialConfirmationUrl(t,schedule,meeting=''){
 if(!String(schedule||'').trim())throw Error('Isi jadwal konfirmasi terlebih dahulu.');
 const url=validateMeeting(meeting);
 return wa(t.contact,['Halo '+t.name+', Free Trial FAZASWARA kamu sudah dikonfirmasi.','Program: '+t.program,'Jadwal: '+schedule,...(url?['Tautan pertemuan: '+url]:['Info pertemuan akan disampaikan oleh admin.']),'Sampai bertemu!'].join('\n'));
}

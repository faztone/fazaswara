export async function finishOrder(ctx,uid,grade,teacher,schedule,expiryDays){
 const pending=ctx.ref('checkout',uid),buyer=ctx.ref('buyers',uid),record=ctx.s.doc(ctx.s.collection(ctx.db,'packages')),proof=ctx.ref('paymentProofs',uid),student=ctx.ref('students',uid);
 await ctx.s.runTransaction(ctx.db,async tx=>{
 const [order,history,receipt,studentRecord]=await Promise.all([tx.get(pending),tx.get(buyer),tx.get(proof),tx.get(student)]);
 if(!order.exists()||order.data().status!=='verified'||!receipt.exists())throw Error('Verifikasi bukti pembayaran terlebih dahulu.');
 const data=order.data();if(data.offer&&history.exists())throw Error('Penawaran sudah digunakan.');
 if(!Number.isInteger(grade)||grade<0||grade>5||!teacher.trim()||!schedule.trim())throw Error('Lengkapi grade, pengajar, dan jadwal.');
 const expires=expiryDays>0?ctx.s.Timestamp.fromMillis(Date.now()+expiryDays*86400000):null;
 const instrument=data.program==='guitar'?'Gitar':data.program==='piano'?'Piano':'Music Technology';
 const previousStudent=studentRecord.exists()?studentRecord.data():{};
 tx.set(student,{name:previousStudent.name||data.email,email:data.email,instrument,grade,completed:previousStudent.completed||[]},{merge:true});
 tx.set(record,{...data,status:'active',grade,teacher,schedule,completed:0,expires,paidAt:data.verifiedAt,approvedAt:ctx.s.serverTimestamp()});
 if(!history.exists())tx.set(buyer,{firstPurchase:record.id,offer:data.offer,createdAt:ctx.s.serverTimestamp()});
 tx.set(ctx.ref('receipts',record.id),receipt.data());tx.delete(proof);tx.delete(pending);
 });
}
export async function completeLesson(ctx,pkgId,lessonId){
 const lesson=ctx.ref('lessons',lessonId),pkg=ctx.ref('packages',pkgId);
 await ctx.s.runTransaction(ctx.db,async tx=>{const [l,p]=await Promise.all([tx.get(lesson),tx.get(pkg)]);const data=p.data();
 if(!data||!l.exists()||l.data().pkg!==pkgId||l.data().status==='completed'||data.completed>=data.sessions)throw Error('Sesi tidak dapat dikurangi lagi.');
 tx.update(lesson,{status:'completed',completedAt:ctx.s.serverTimestamp()});tx.update(pkg,{completed:data.completed+1});});
}
export async function saveFile(ctx,ref,file,cfg,extra,types=cfg.types){
 if(!file||!file.size||file.size>Math.min(700000,cfg.maxBytes)||!types.includes(file.type))throw Error('Pilih file dengan tipe yang diizinkan dan ukuran maksimal '+Math.floor(Math.min(700000,cfg.maxBytes)/1000)+' KB.');
 await ctx.s.setDoc(ref,{...extra,name:file.name,type:file.type,bytes:ctx.s.Bytes.fromUint8Array(new Uint8Array(await file.arrayBuffer())),createdAt:ctx.s.serverTimestamp()});
}
export function download(data){const url=URL.createObjectURL(new Blob([data.bytes.toUint8Array()],{type:'application/octet-stream'}));const a=document.createElement('a');a.href=url;a.download=data.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}


export async function approveStudent(db, sdk, uid, grade = 0, selectedInstrument) {
  if (!uid || uid.includes('/') || !Number.isInteger(grade) || grade < 0 || grade > 5) {
    throw new Error('Data persetujuan tidak valid.');
  }
  const applicationRef = sdk.doc(db,'studentApplications',uid);
  const studentRef = sdk.doc(db,'students',uid);
  await sdk.runTransaction(db, async tx => {
    const [application, student] = await Promise.all([tx.get(applicationRef),tx.get(studentRef)]);
    if (!application.exists() || application.data().status !== 'pending') {
      throw new Error('Permohonan sudah diproses atau tidak ditemukan.');
    }
    if (student.exists()) throw new Error('Murid sudah terdaftar.');
    const data = application.data();
    const instrument = selectedInstrument || data.instrument;
    if (!['Piano','Gitar','Music Technology'].includes(instrument)) throw new Error('Pilih instrumen terlebih dahulu.');
    tx.set(studentRef,{ name:data.name, email:data.email, instrument, grade, completed:[] });
    tx.update(applicationRef,{ status:'approved' });
  });
}
export async function rejectStudent(db, sdk, uid) {
  if (!uid || uid.includes('/')) throw new Error('Permohonan tidak valid.');
  const ref = sdk.doc(db,'studentApplications',uid);
  await sdk.runTransaction(db, async tx => {
    const application = await tx.get(ref);
    if (!application.exists() || application.data().status !== 'pending') {
      throw new Error('Permohonan sudah diproses atau tidak ditemukan.');
    }
    tx.update(ref,{status:'rejected'});
  });
}

// Keep account creation and the Firestore application recoverable independently.
export function applicationDetails(user, draft = {}) {
  const email = user.email || '';
  const fallback = (user.displayName || email.split('@')[0] || 'Murid').trim();
  const name = (draft.name || fallback).trim().slice(0,80) || 'Murid';
  const instrument = ['Piano','Gitar'].includes(draft.instrument) ? draft.instrument : '';
  return { name, email, instrument };
}
export async function ensureStudentApplication(db, sdk, user, draft) {
  const details = applicationDetails(user,draft);
  if (!details.email) throw new Error('Akun memerlukan alamat email.');
  const ref = sdk.doc(db,'studentApplications',user.uid);
  return sdk.runTransaction(db, async tx => {
    const existing = await tx.get(ref);
    if (existing.exists()) return false;
    tx.set(ref, { ...details, status:'pending', createdAt:sdk.serverTimestamp() });
    return true;
  });
}

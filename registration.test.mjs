import assert from 'node:assert/strict';
import { applicationDetails, ensureStudentApplication } from './student-registration.js';
import { approveStudent, rejectStudent } from './approve-student.js';

const documents = new Map();
const sdk = {
  doc: (_db, collection, id) => collection + '/' + id,
  serverTimestamp: () => 'server-time',
  runTransaction: async (_db, callback) => {
    const writes = [];
    const result = await callback({
      get: async ref => ({ exists: () => documents.has(ref), data: () => documents.get(ref) }),
      set: (ref, data) => writes.push(() => documents.set(ref, data)),
      update: (ref, data) => writes.push(() => documents.set(ref, { ...documents.get(ref), ...data }))
    });
    writes.forEach(write => write());
    return result;
  }
};
const user = { uid:'student1', email:'piano@example.com' };
assert.deepEqual(applicationDetails(user), { name:'piano', email:user.email, instrument:'' });
assert.equal(await ensureStudentApplication(null,sdk,user,{name:' Faza ',instrument:'Piano'}), true);
assert.equal(await ensureStudentApplication(null,sdk,user,{name:'Changed',instrument:'Gitar'}), false);
assert.equal(documents.get('studentApplications/student1').name, 'Faza');
await approveStudent(null,sdk,user.uid,0);
assert.equal(documents.get('students/student1').instrument, 'Piano');
assert.equal(documents.get('studentApplications/student1').status, 'approved');
await assert.rejects(approveStudent(null,sdk,user.uid,0));
await assert.rejects(rejectStudent(null,sdk,user.uid));
const recovered = { uid:'student2', email:'gitar@example.com' };
await ensureStudentApplication(null,sdk,recovered);
await assert.rejects(approveStudent(null,sdk,recovered.uid,0));
assert.equal(documents.has('students/student2'), false);
await rejectStudent(null,sdk,recovered.uid);
assert.equal(documents.get('studentApplications/student2').status, 'rejected');
await assert.rejects(approveStudent(null,sdk,recovered.uid,0,'Gitar'));
console.log('Registration and approval checks passed.');

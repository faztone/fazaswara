import { connect, errorText } from './backend.js';
import { criteria } from './curriculum.js';
import { firebaseConfig } from './firebase-config.js';
import { showAdminPage } from './admin-nav.js';
const $ = s => document.querySelector(s);
let svc, students = [], unsub, entriesUnsub, songUnsub, applicationsUnsub, generation = 0;
const say = msg => { $('#learning-status').textContent = msg; };
for (const id of ['placement-rubric','assessment-rubric']) {
  const root = $('#' + id);
  criteria.forEach(([label,weight],i) => {
    const row = document.createElement('label'), input = document.createElement('input');
    row.textContent = label + ' (' + weight + '%)';
    input.type = 'number'; input.name = 'score' + i; input.min = '0'; input.max = '100'; input.step = '1'; input.required = true;
    row.append(input); root.append(row);
  });
}
function rubric(form) {
  const scores = criteria.map((_,i) => Number(form.elements['score' + i].value));
  const total = criteria.reduce((sum,[,weight],i) => sum + scores[i] * weight / 100,0);
  return 'Skor ' + total.toFixed(1) + '/100 · ' + criteria.map(([label],i) => label + ': ' + scores[i]).join(', ');
}
function option(value, label) {
  const o = document.createElement('option'); o.value = value; o.textContent = label; return o;
}
function selected() { return $('#student-select').value; }
function renderStudents() {
  const select = $('#student-select'), previous = select.value;
  select.replaceChildren(option('','Pilih murid'), ...students.map(p => option(p.id,p.name + ' · ' + p.instrument + ' · Grade ' + p.grade)));
  if (students.some(p => p.id === previous)) select.value = previous;
  if (select.value !== previous) watchEntries();
  $('#count-students').textContent = students.length;
  const root = $('#student-list'); root.replaceChildren();
  if (!students.length) root.append(node('p','Belum ada murid terdaftar.','empty-state'));
  students.forEach(p => {
    const row = node('div','','record'), info = node('div');
    info.append(node('strong',p.name), node('p',p.instrument + ' · Grade ' + p.grade));
    const button = node('button','Kelola pembelajaran','outline'); button.type = 'button';
    button.onclick = () => { select.value = p.id; watchEntries(); showAdminPage('learning'); };
    row.append(info,button); root.append(row);
  });
}
function node(tag, text, cls) {
  const n = document.createElement(tag);
  if (text) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}
function watchEntries() {
  if (entriesUnsub) entriesUnsub();
  const root = $('#learning-entries'); root.replaceChildren();
  if (!selected() || !svc) return;
  const { db, dbSdk:s } = svc;
  entriesUnsub = s.onSnapshot(s.collection(db,'students',selected(),'entries'), snap => {
    root.replaceChildren();
    snap.docs.forEach(d => {
      const item = d.data(), p = document.createElement('p');
      p.textContent = [item.date,item.type,item.title].filter(Boolean).join(' · '); root.append(p);
    });
  }, e => say(errorText(e)));
}
$('#student-select').onchange = watchEntries;
$('#song-form').onsubmit = async e => {
  e.preventDefault(); if (!svc) return;
  const form = e.currentTarget, f = form.elements, button = form.querySelector('button');
  button.disabled = true;
  try {
    const url = f.url.value.trim();
    if (url && new URL(url).protocol !== 'https:') throw new Error('Gunakan tautan HTTPS.');
    const { db, dbSdk:s } = svc;
    await s.addDoc(s.collection(db,'songLibrary'), {
      title:f.title.value.trim(), instrument:f.instrument.value, grade:Number(f.grade.value),
      focus:f.focus.value.trim(), url
    });
    form.reset(); say('Lagu ditambahkan ke perpustakaan.');
  } catch(e) { say(errorText(e)); } finally { button.disabled = false; }
};
const enroll = $('#enroll-form');
let activeApproval = null;
function syncPassword() {
  const existing = Boolean(enroll.elements.uid.value.trim());
  enroll.elements.password.required = !existing;
  $('#enroll-password-label').hidden = existing;
  if (existing) enroll.elements.password.value = '';
}
function resetEnrollment() {
  activeApproval = null;
  enroll.reset(); enroll.elements.uid.readOnly = false; enroll.elements.email.readOnly = false;
  $('#enroll-context').textContent = 'Gunakan formulir ini untuk mendaftarkan murid secara manual.';
  enroll.querySelector('button').textContent = 'Daftarkan murid';
  const panel = $('#enroll-panel'); panel.querySelector('summary').textContent = 'Tambah atau setujui murid';
  panel.open = false; $('#student-form-slot').append(panel); syncPassword();
}
enroll.elements.uid.oninput = syncPassword;
document.addEventListener('admin:page', e => {
  if (activeApproval && e.detail !== 'approvals') resetEnrollment();
});
function renderApplications(snapshot) {
  const root = $('#student-applications'); root.replaceChildren();
  const count = snapshot.size;
  $('#count-pending').textContent = count; $('#nav-pending').textContent = count; $('#nav-pending').hidden = !count;
  if (snapshot.empty) {
    root.append(node('p','Tidak ada permohonan akun yang menunggu.','empty-state'));
  }
  snapshot.docs.forEach(doc => {
    const app = doc.data(), row = node('div','','record'), info = node('div');
    info.append(node('strong',app.name), node('p',app.email), node('p',app.instrument + ' · Menunggu persetujuan'));
    const actions = document.createElement('div'); actions.className = 'record-actions';
    const review = document.createElement('button'); review.type = 'button'; review.className = 'primary'; review.textContent = 'Tinjau & tentukan grade';
    review.onclick = () => {
      resetEnrollment(); activeApproval = doc.id;
      for (const key of ['name','email','instrument']) enroll.elements[key].value = app[key];
      enroll.elements.uid.value = doc.id; enroll.elements.uid.readOnly = true; enroll.elements.email.readOnly = true;
      syncPassword();
      const panel = $('#enroll-panel'); $('#approval-form-slot').append(panel);
      panel.querySelector('summary').textContent = 'Persetujuan untuk ' + app.name;
      $('#enroll-context').textContent = 'Tentukan grade dan isi penilaian awal untuk menyetujui akun ini.';
      enroll.querySelector('button').textContent = 'Setujui akun murid';
      panel.open = true; panel.scrollIntoView({behavior:'smooth', block:'start'}); enroll.elements.grade.focus({preventScroll:true});
    };
    const reject = document.createElement('button'); reject.type = 'button'; reject.className = 'outline'; reject.textContent = 'Tolak';
    reject.onclick = async () => {
      if (!confirm('Tolak pendaftaran ini?')) return;
      try { await svc.dbSdk.updateDoc(doc.ref,{status:'rejected'}); say('Pendaftaran ditolak.'); }
      catch (e) { say(errorText(e)); }
    };
    actions.append(review,reject); row.append(info,actions); root.append(row);
  });
}
enroll.onsubmit = async e => {
  e.preventDefault(); if (!svc) return;
  const button = enroll.querySelector('button'); button.disabled = true;
  let secondary, secondaryAuth, uid = enroll.elements.uid.value.trim(), created = false;
  try {
    const { db, dbSdk:s, authSdk:a } = svc;
    const name = enroll.elements.name.value.trim(), email = enroll.elements.email.value.trim();
    if (!uid) {
      const appSdk = await import('https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js');
      secondary = appSdk.initializeApp(firebaseConfig, 'enroll-' + crypto.randomUUID());
      secondaryAuth = a.initializeAuth(secondary, { persistence: a.inMemoryPersistence });
      const result = await a.createUserWithEmailAndPassword(secondaryAuth,email,enroll.elements.password.value);
      uid = result.user.uid; created = true;
    }
    if (!name || !uid || uid.includes('/')) throw new Error('Nama atau UID tidak valid.');
    const ref = s.doc(db,'students',uid);
    await s.runTransaction(db, async tx => {
      if ((await tx.get(ref)).exists()) throw new Error('Murid dengan UID ini sudah terdaftar.');
      const applicationRef = s.doc(db,'studentApplications',uid);
      const application = await tx.get(applicationRef);
      if (application.exists() && application.data().status !== 'pending') throw new Error('Pendaftaran ini sudah diproses.');
      tx.set(ref, { name, email, instrument:enroll.elements.instrument.value,
        grade:Number(enroll.elements.grade.value), completed:[] });
      tx.set(s.doc(s.collection(db,'students',uid,'entries'),'placement'), {
        type:'assessment', title:'Placement Assessment', date:new Date().toLocaleDateString('sv-SE'),
        body:'Grade ' + enroll.elements.grade.value + ' · ' + rubric(enroll)
      });
      if (application.exists()) tx.update(applicationRef,{status:'approved'});
    });
    const approved = Boolean(activeApproval);
    resetEnrollment();
    say(approved ? 'Akun murid disetujui.' : 'Akun murid terdaftar.');
  } catch(e) {
    say(errorText(e) + (created ? ' Akun Auth sudah dibuat. Simpan UID ini untuk melanjutkan pendaftaran: ' + uid : ''));
  } finally {
    if (secondaryAuth) await aSignOut(secondaryAuth);
    if (secondary) {
      const appSdk = await import('https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js');
      await appSdk.deleteApp(secondary).catch(() => {});
    }
    button.disabled = false;
  }
};
async function aSignOut(auth) { await svc.authSdk.signOut(auth).catch(() => {}); }
$('#entry-form').onsubmit = async e => {
  e.preventDefault(); if (!svc || !selected()) { say('Pilih murid terlebih dahulu.'); return; }
  const form = e.currentTarget, button = form.querySelector('button'); button.disabled = true;
  try {
    const { db, dbSdk:s } = svc, f = form.elements;
    await s.addDoc(s.collection(db,'students',selected(),'entries'), {
      type:f.type.value, title:f.title.value.trim(), date:f.date.value, body:f.body.value.trim(), done:false
    });
    form.reset(); say('Materi disimpan.');
  } catch(e) { say(errorText(e)); } finally { button.disabled = false; }
};
$('#assessment-form').onsubmit = async e => {
  e.preventDefault(); if (!svc || !selected()) { say('Pilih murid terlebih dahulu.'); return; }
  const form = e.currentTarget, button = form.querySelector('button'); button.disabled = true;
  const uid = selected(), result = form.elements.result.value, note = form.elements.note.value.trim();
  const date = new Date().toLocaleDateString('sv-SE');
  try {
    const { db, dbSdk:s } = svc;
    const ref = s.doc(db,'students',uid), entries = s.collection(db,'students',uid,'entries');
    const assessment = s.doc(entries);
    await s.runTransaction(db, async tx => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error('Murid tidak ditemukan.');
      const grade = snap.data().grade, cert = s.doc(entries,'certificate-grade-' + grade);
      const existing = await tx.get(cert);
      if (existing.exists()) throw new Error('Sertifikat grade ini sudah diterbitkan.');
      tx.set(assessment, { type:'assessment', title:'Assessment Grade ' + grade, date,
        body:(result === 'pass' ? 'Lulus. ' : 'Perlu latihan lagi. ') + rubric(form) + ' · ' + note });
      if (result === 'pass') {
        tx.set(cert, { type:'certificate', title:'Sertifikat Grade ' + grade, date,
          body:'Lulus kompetensi Grade ' + grade + ' · ' + snap.data().instrument });
        if (grade < 5) tx.update(ref, { grade:grade + 1, completed:[] });
      }
    });
    form.reset(); say(result === 'pass' ? 'Sertifikat diterbitkan. Grade berikutnya diperbarui jika tersedia.' : 'Hasil ujian disimpan.');
  } catch(e) { say(errorText(e)); } finally { button.disabled = false; }
};
connect().then(services => {
  svc = services;
  const { auth, authSdk:a, db, dbSdk:s } = svc;
  a.onAuthStateChanged(auth, async user => {
    const current = ++generation;
    if (unsub) unsub();
    if (entriesUnsub) entriesUnsub();
    if (songUnsub) songUnsub();
    if (applicationsUnsub) applicationsUnsub();
    resetEnrollment(); say('');
    $('#count-pending').textContent = '0'; $('#nav-pending').hidden = true;
    $('#student-applications').replaceChildren();
    $('#admin-song-list').replaceChildren();
    students = []; renderStudents(); $('#learning-entries').replaceChildren();
    if (!user) return;
    try {
      const role = await s.getDoc(s.doc(db,'admins',user.uid));
      if (current !== generation || !role.exists() || role.data().enabled !== true) return;
      unsub = s.onSnapshot(s.collection(db,'students'), snap => {
        students = snap.docs.map(d => ({...d.data(),id:d.id})).sort((a,b) => a.name.localeCompare(b.name));
        renderStudents();
      }, e => say(errorText(e)));
      applicationsUnsub = s.onSnapshot(s.query(s.collection(db,'studentApplications'),s.where('status','==','pending')),
        renderApplications, e => say(errorText(e)));
      songUnsub = s.onSnapshot(s.collection(db,'songLibrary'), snap => {
        const root = $('#admin-song-list'); root.replaceChildren();
        snap.docs.forEach(doc => {
          const item = doc.data(), row = document.createElement('div'), label = document.createElement('span');
          row.className = 'record'; label.textContent = item.title + ' · ' + item.instrument + ' · Grade ' + item.grade;
          const button = document.createElement('button'); button.className = 'outline'; button.textContent = 'Hapus';
          button.onclick = async () => {
            if (!confirm('Hapus lagu ini dari perpustakaan?')) return;
            try { await s.deleteDoc(doc.ref); say('Lagu dihapus.'); } catch(e) { say(errorText(e)); }
          };
          row.append(label,button); root.append(row);
        });
      }, e => say(errorText(e)));
    } catch(e) { say(errorText(e)); }
  });
}).catch(e => say(errorText(e)));

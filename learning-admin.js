import { connect, errorText } from './backend.js';
import { criteria } from './curriculum.js';
import { showAdminPage } from './admin-nav.js';
import { approveStudent, rejectStudent } from './approve-student.js';
import { normalizeInstrument, normalizeGrade } from './student-profile.js';
const $ = s => document.querySelector(s);
let svc, students = [], unsub, entriesUnsub, songUnsub, applicationsUnsub, generation = 0;
const say = msg => { $('#learning-status').textContent = msg; };
for (const id of ['assessment-rubric']) {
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
function profileEditor(student) {
  const details = node('details','','form-panel'), summary = node('summary','Periksa profil');
  const form = node('form','','admin-form');
  const instrument = document.createElement('select'), grade = document.createElement('select');
  instrument.required = grade.required = true;
  instrument.append(option('','Pilih instrumen'),option('Piano','Piano'),option('Gitar','Gitar'),option('Music Technology','Music Technology'));
  instrument.value = normalizeInstrument(student.instrument) || '';
  grade.append(option('','Pilih grade'));
  for (let i = 0; i <= 5; i++) grade.append(option(String(i),'Grade ' + i));
  const currentGrade = normalizeGrade(student.grade);
  grade.value = currentGrade === null ? '' : String(currentGrade);
  const instrumentLabel = node('label','Instrumen'), gradeLabel = node('label','Grade');
  instrumentLabel.append(instrument); gradeLabel.append(grade);
  const save = node('button','Simpan profil','primary'); save.type = 'submit';
  form.append(instrumentLabel,gradeLabel,node('p','Progres yang sudah tercatat tetap disimpan.'),save);
  form.onsubmit = async e => {
    e.preventDefault(); if (!svc || !instrument.value || grade.value === '') return;
    save.disabled = true;
    try {
      const { db, dbSdk:s } = svc;
      await s.updateDoc(s.doc(db,'students',student.id), { instrument:instrument.value, grade:Number(grade.value) });
      say('Profil murid disimpan.');
    } catch (error) { say(errorText(error)); }
    finally { save.disabled = false; }
  };
  details.append(summary,form); return details;
}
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
    const actions = node('div','','student-record-actions');
    actions.append(button,profileEditor(p)); row.append(info,actions); root.append(row);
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
function renderApplications(snapshot) {
  const root = $('#student-applications'); root.replaceChildren();
  const count = snapshot.size;
  $('#count-pending').textContent = count; $('#nav-pending').textContent = count; $('#nav-pending').hidden = !count;
  if (snapshot.empty) root.append(node('p','Tidak ada permohonan akun yang menunggu.','empty-state'));
  snapshot.docs.forEach(doc => {
    const app = doc.data(), row = node('div','','record'), info = node('div');
    info.append(node('strong',app.name), node('p',app.email), node('p',[app.phone,app.instrument,app.package].filter(Boolean).join(' · ')), node('p','Menunggu persetujuan'));
    const actions = node('div','','record-actions'), fields = node('div','','record-fields'), buttons = node('div','','record-buttons');
    actions.append(fields,buttons);
    const gradeLabel = node('label','Grade awal'), grade = document.createElement('select');
    for (let i = 0; i <= 5; i++) grade.append(option(String(i),'Grade ' + i));
    gradeLabel.append(grade); fields.append(gradeLabel);
    let instrument = ['Piano','Gitar','Music Technology'].includes(app.instrument) ? app.instrument : '';
    if (!['Piano','Gitar','Music Technology'].includes(instrument)) {
      const label = node('label','Instrumen'), select = document.createElement('select');
      select.append(option('','Pilih instrumen'),option('Piano','Piano'),option('Gitar','Gitar'),option('Music Technology','Music Technology'));
      select.onchange = () => { instrument = select.value; approve.disabled = !instrument; };
      label.append(select); fields.append(label);
    } else info.append(node('p',instrument));
    const approve = node('button','Setujui','primary'); approve.type = 'button'; approve.disabled = !instrument;
    const reject = node('button','Tolak','outline'); reject.type = 'button';
    approve.onclick = async () => {
      approve.disabled = reject.disabled = true;
      try {
        await approveStudent(svc.db,svc.dbSdk,doc.id,Number(grade.value),instrument);
        say('Akun murid disetujui.');
      } catch (e) { say(errorText(e)); }
      finally { approve.disabled = !instrument; reject.disabled = false; }
    };
    reject.onclick = async () => {
      if (!confirm('Tolak permohonan akun ini?')) return;
      approve.disabled = reject.disabled = true;
      try { await rejectStudent(svc.db,svc.dbSdk,doc.id); say('Permohonan ditolak.'); }
      catch (e) { say(errorText(e)); }
      finally { approve.disabled = !instrument; reject.disabled = false; }
    };
    buttons.append(approve,reject); row.append(info,actions); root.append(row);
  });
}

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
connect('admin').then(services => {
  svc = services;
  const { auth, authSdk:a, db, dbSdk:s } = svc;
  a.onAuthStateChanged(auth, async user => {
    const current = ++generation;
    if (unsub) unsub();
    if (entriesUnsub) entriesUnsub();
    if (songUnsub) songUnsub();
    if (applicationsUnsub) applicationsUnsub();
    say('');
    $('#count-pending').textContent = '0'; $('#nav-pending').hidden = true;
    $('#student-applications').replaceChildren();
    $('#admin-song-list').replaceChildren();
    students = []; renderStudents(); $('#learning-entries').replaceChildren();
    if (!user) return;
    try {
      const role = await s.getDoc(s.doc(db,'admins',user.uid));
      if (current !== generation || !role.exists() || role.data().enabled !== true) return;
      unsub = s.onSnapshot(s.collection(db,'students'), snap => {
        students = snap.docs.map(d => ({...d.data(),id:d.id})).sort((a,b) => String(a.name || a.email || '').localeCompare(String(b.name || b.email || '')));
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

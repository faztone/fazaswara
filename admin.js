import { configured, connect, errorText, sampleCourses } from './backend.js';
const $ = s => document.querySelector(s);
const status = $('#admin-status'), login = $('#login-form'), editor = $('#course-form');
let services, editId = null, unsub = [], courses = [], bookings = [];
const say = message => { status.textContent = message; };
const el = (tag, text, cls) => {
  const n = document.createElement(tag);
  if (text) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
function resetEditor() {
  editId = null; editor.reset(); $('#cancel-edit').hidden = true; $('#course-panel').open = false;
}
function clearDashboard() {
  unsub.forEach(fn => fn()); unsub = []; courses = []; bookings = [];
  $('#dashboard').hidden = true; $('#login-panel').hidden = false; $('#logout').hidden = true;
  $('#admin-courses').replaceChildren(); $('#admin-bookings').replaceChildren();
  resetEditor();
}
function renderCourses() {
  const root = $('#admin-courses'); root.replaceChildren();
  $('#seed-courses').hidden = sampleCourses.every(sample => courses.some(course => course.id === sample.id));
  $('#count-courses').textContent = courses.filter(c => c.active).length;
  if (!courses.length) root.append(el('p', 'Belum ada program.', 'muted'));
  courses.forEach(c => {
    const row = el('div', '', 'record'), info = el('div');
    info.append(el('strong', c.title), el('p', c.instrument + ' · ' + (c.active ? 'Aktif' : 'Disembunyikan')));
    const edit = el('button', 'Edit', 'outline');
    edit.addEventListener('click', () => {
      editId = c.id;
      for (const key of ['title', 'instrument', 'level', 'description']) editor.elements[key].value = c[key];
      editor.elements.active.checked = c.active; $('#cancel-edit').hidden = false;
      $('#course-panel').open = true;
      editor.scrollIntoView({ behavior: 'smooth' });
    });
    row.append(info, edit); root.append(row);
  });
}
$('#seed-courses').addEventListener('click', async () => {
  const button = $('#seed-courses'); button.disabled = true;
  try {
    const { db, dbSdk: s } = services;
    await s.runTransaction(db, async transaction => {
      const refs = sampleCourses.map(c => s.doc(db, 'courses', c.id));
      const existing = await Promise.all(refs.map(ref => transaction.get(ref)));
      sampleCourses.forEach(({ id, ...course }, index) => {
        if (!existing[index].exists()) transaction.set(refs[index], course);
      });
    });
    say('Program contoh yang belum ada berhasil ditambahkan.');
  } catch (e) { say(errorText(e)); }
  finally { button.disabled = false; }
});
function renderBookings() {
  const root = $('#admin-bookings'); root.replaceChildren();
  const newCount = bookings.filter(b => b.status === 'new').length;
  $('#count-new').textContent = newCount;
  $('#nav-bookings').textContent = newCount; $('#nav-bookings').hidden = !newCount;
  $('#count-bookings').textContent = bookings.length;
  const filter = $('#booking-filter').value;
  const visible = bookings.filter(b => filter === 'all' || b.status === filter);
  if (!visible.length) root.append(el('p', 'Belum ada pendaftaran pada status ini.', 'empty-state'));
  const labels = { new: 'Baru', processing: 'Diproses', completed: 'Selesai', cancelled: 'Dibatalkan' };
  visible.forEach(b => {
    const row = el('div', '', 'record'), info = el('div');
    const course = courses.find(c => c.id === b.courseId);
    info.append(el('strong', b.nama + ' · ' + (course?.title || b.courseId)),
      el('p', b.kontak + ' · ' + b.metode + (b.area ? ' · ' + b.area : '')),
      el('p', b.catatan || ''), el('p', b.createdAt?.toDate ? b.createdAt.toDate().toLocaleString('id-ID') : ''));
    const control = el('label', 'Status', 'booking-status'), select = el('select');
    select.setAttribute('aria-label', 'Status ' + b.nama);
    const choices = [b.status, ...(b.status === 'new' ? ['processing', 'cancelled'] : b.status === 'processing' ? ['completed', 'cancelled'] : [])];
    choices.forEach(s => { const option = el('option', labels[s]); option.value = s; select.append(option); });
    select.addEventListener('change', async () => {
      select.disabled = true;
      try {
        const { db, dbSdk: s } = services;
        await s.updateDoc(s.doc(db, 'bookings', b.id), { status: select.value });
        say('Status diperbarui.');
      } catch (e) { select.value = b.status; say(errorText(e)); }
      finally { select.disabled = false; }
    });
    control.append(select); row.append(info, control); root.append(row);
  });
}
$('#booking-filter').addEventListener('change', renderBookings);
function subscribe() {
  const { db, dbSdk: s } = services;
  s.runTransaction(db, async transaction => {
    const refs = sampleCourses.map(course => s.doc(db, 'courses', course.id));
    const snapshots = await Promise.all(refs.map(ref => transaction.get(ref)));
    sampleCourses.forEach(({ id, ...course }, i) => { if (!snapshots[i].exists()) transaction.set(refs[i], course); });
  }).catch(error => say(errorText(error)));
  unsub.push(s.onSnapshot(s.collection(db, 'courses'), snap => {
    courses = snap.docs.map(d => ({ ...d.data(), id: d.id })); renderCourses(); renderBookings();
  }, e => say(errorText(e))));
  unsub.push(s.onSnapshot(s.query(s.collection(db, 'bookings'), s.orderBy('createdAt', 'desc')), snap => {
    bookings = snap.docs.map(d => ({ ...d.data(), id: d.id })); renderBookings();
  }, e => say(errorText(e))));
}
login.addEventListener('submit', async e => {
  e.preventDefault();
  if (!services) return;
  const button = login.querySelector('button'); button.disabled = true;
  try {
    const { auth, authSdk: a } = services;
    await a.signInWithEmailAndPassword(auth, login.elements.email.value.trim(), login.elements.password.value);
    login.reset();
  } catch (error) { say(errorText(error)); }
  finally { button.disabled = false; }
});
$('#logout').addEventListener('click', async () => {
  try { await services.authSdk.signOut(services.auth); } catch (e) { say(errorText(e)); }
});
$('#cancel-edit').addEventListener('click', resetEditor);
editor.addEventListener('submit', async e => {
  e.preventDefault();
  const button = editor.querySelector('[type=submit]'); button.disabled = true;
  const data = Object.fromEntries(new FormData(editor));
  const course = { title: data.title.trim(), instrument: data.instrument, level: data.level.trim(),
    description: data.description.trim(), active: editor.elements.active.checked };
  try {
    const { db, dbSdk: s } = services;
    if (editId) await s.updateDoc(s.doc(db, 'courses', editId), course);
    else await s.addDoc(s.collection(db, 'courses'), course);
    resetEditor(); say('Program disimpan.');
  } catch (error) { say(errorText(error)); }
  finally { button.disabled = false; }
});
if (!configured) {
  say('Isi konfigurasi Firebase FAZASWARA di firebase-config.js untuk mengaktifkan admin.');
  login.querySelector('button').disabled = true;
} else {
  connect('admin').then(svc => {
    services = svc;
    const { auth, authSdk: a, db, dbSdk: s } = svc;
    let generation = 0;
    a.onAuthStateChanged(auth, async user => {
      const current = ++generation;
      clearDashboard();
      if (!user) { say('Silakan login sebagai admin.'); return; }
      try {
        const admin = await s.getDoc(s.doc(db, 'admins', user.uid));
        if (current !== generation) return;
        if (!admin.exists() || admin.data().enabled !== true) {
          $('#logout').hidden = false;
          say('Akun ini tidak memiliki akses admin. Gunakan akun admin untuk melanjutkan.');
          return;
        }
        $('#login-panel').hidden = true; $('#dashboard').hidden = false; $('#logout').hidden = false;
        say(''); subscribe();
      } catch (e) { say(errorText(e)); }
    });
  }).catch(e => say(errorText(e)));
}

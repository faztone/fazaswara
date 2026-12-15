import { connect, errorText } from './backend.js';
import { curriculum, songs, challengeIds, gradeNames } from './curriculum.js';
const $ = s => document.querySelector(s);
const menus = ['My Learning','My Grade','Skill Challenges','Progress Tracker','Song Library','Practice Assignment','Lesson Schedule','Teacher Feedback','Assessment','Certificate'];
const types = { 'Practice Assignment':'assignment', 'Lesson Schedule':'schedule', 'Teacher Feedback':'feedback', Assessment:'assessment', Certificate:'certificate' };
let services, profile, entries = [], library = [], active = menus[0], subscriptions = [], generation = 0;
function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}
function status(message) {
  $('#student-status').textContent = message;
  $('#student-status').hidden = !message;
}
function stat(label, value) {
  const n = el('div', undefined, 'student-stat');
  n.append(el('span', label), el('strong', value)); return n;
}
function render() {
  if (!profile) return;
  const root = $('#student-content'); root.replaceChildren();
  const grade = profile.grade, completed = profile.completed || [];
  const skills = curriculum[profile.instrument]?.[grade] || [];
  const challenges = skills.flatMap(module => module.skills.map(skill => ({ module:module.title, skill })));
  const percent = Math.round(completed.length / challengeIds.length * 100);
  $('#welcome-name').textContent = 'Halo, ' + profile.name;
  $('#welcome-program').textContent = 'Les ' + profile.instrument + ' · Grade ' + grade;
  $('#student-nav').replaceChildren();
  menus.forEach(name => {
    const b = el('button', name); b.type = 'button';
    if (name === active) b.setAttribute('aria-current','page');
    b.onclick = () => { active = name; render(); };
    $('#student-nav').append(b);
  });
  root.append(el('span', 'STUDENT SPACE', 'eyebrow'), el('h2', active));
  if (active === 'My Learning') {
    const grid = el('div', undefined, 'student-stats');
    grid.append(stat('Instrumen', profile.instrument), stat('Grade', String(grade)), stat('Progres', percent + '%'));
    root.append(grid, el('p', 'Lanjutkan latihan sesuai kompetensi grade kamu.'));
    const b = el('button','Buka Skill Challenges','primary'); b.onclick = () => { active = 'Skill Challenges'; render(); }; root.append(b);
  } else if (active === 'My Grade') {
    root.append(el('h3','Grade ' + grade + ' · ' + gradeNames[grade] + ' · ' + profile.instrument), el('p','Kompetensi grade saat ini'));
    skills.forEach((module,i) => root.append(el('div',(i+1) + '. ' + module.title,'student-entry')));
  } else if (active === 'Skill Challenges') {
    root.append(el('p','Centang latihan yang sudah kamu kuasai. Pengajar menentukan kelulusan grade.'));
    challenges.forEach(({skill,module},i) => {
      if (i % 4 === 0) root.append(el('h3','Modul ' + (i/4+1) + ' · ' + module));
      const row = el('label', undefined, 'challenge-row'), check = el('input');
      check.type = 'checkbox'; check.checked = completed.includes(challengeIds[i]);
      row.append(check, el('span', (i+1) + '. ' + skill)); root.append(row);
      check.onchange = async () => {
        check.disabled = true;
        try {
          const { db, dbSdk: s, auth } = services;
          await s.updateDoc(s.doc(db,'students',auth.currentUser.uid), {
            completed: check.checked ? s.arrayUnion(challengeIds[i]) : s.arrayRemove(challengeIds[i])
          }); status('');
        } catch (e) { check.checked = !check.checked; status(errorText(e)); }
        finally { check.disabled = false; }
      };
    });
  } else if (active === 'Progress Tracker') {
    root.append(el('h3', percent + '% selesai'), el('p', completed.length + ' dari ' + challengeIds.length + ' kompetensi dicentang.'));
    const bar = el('div', undefined, 'student-progress'), fill = el('span');
    bar.setAttribute('role','progressbar'); bar.setAttribute('aria-valuenow',String(percent));
    fill.style.width = percent + '%'; bar.append(fill); root.append(bar);
  } else if (active === 'Song Library') {
    root.append(el('p','Referensi lagu untuk latihan ' + profile.instrument + '. Gunakan aransemen sesuai arahan pengajar.'));
    const items = (songs[profile.instrument] || []).map(([title,grade,focus]) => ({title,grade,focus}))
      .concat(library.filter(s => s.instrument === profile.instrument));
    items.filter(s => s.grade <= grade).forEach(({title,grade:g,focus,url}) => {
      const card = el('article',undefined,'student-entry');
      card.append(el('h3',title), el('p','Grade ' + g + ' · ' + focus));
      if (url && /^https:\/\//i.test(url)) {
        const link = el('a','Buka materi ↗','outline');
        link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer'; card.append(link);
      }
      root.append(card);
    });
  } else {
    const rows = entries.filter(e => e.type === types[active]).sort((a,b) => (b.date || '').localeCompare(a.date || ''));
    if (!rows.length) root.append(el('p','Belum ada ' + active.toLowerCase() + ' dari pengajar.'));
    rows.forEach(entry => {
      const card = el('article',undefined,'student-entry');
      card.append(el('h3',entry.title), el('p',entry.date || ''), el('p',entry.body || ''));
      if (entry.type === 'assignment') {
        const b = el('button', entry.done ? 'Selesai ✓' : 'Tandai selesai','outline');
        b.onclick = async () => {
          b.disabled = true;
          try {
            const { db, dbSdk: s, auth } = services;
            await s.updateDoc(s.doc(db,'students',auth.currentUser.uid,'entries',entry.id), { done: !entry.done }); status('');
          } catch(e) { status(errorText(e)); } finally { b.disabled = false; }
        }; card.append(b);
      }
      if (entry.type === 'certificate') {
        const b = el('button','Cetak sertifikat','outline');
        b.onclick = () => { card.classList.add('print-certificate'); window.print(); card.classList.remove('print-certificate'); };
        card.prepend(el('span', 'FAZASWARA · SERTIFIKAT KELULUSAN','eyebrow'), el('h2',profile.name));
        card.append(b);
      }
      root.append(card);
    });
  }
}
let authMode = 'login', registering = false, signedOutMode = 'login';
let registrationUser = null;
function updateRegistrationEmail() {
  const form = $('#student-register-form');
  const sameAccount = Boolean(registrationUser &&
    form.elements.email.value.trim().toLowerCase() === (registrationUser.email || '').toLowerCase());
  $('#register-password').hidden = sameAccount;
  form.elements.password.required = !sameAccount;
  if (sameAccount) form.elements.password.value = '';
}
function authView(mode, user = null) {
  authMode = mode;
  $('#student-login').hidden = false;
  $('#auth-tabs').hidden = Boolean(user);
  $('#student-login-form').hidden = mode !== 'login';
  $('#student-register-form').hidden = mode !== 'register';
  $('#application-status').hidden = mode !== 'pending';
  $('#auth-description').hidden = mode === 'pending';
  $('#auth-description').textContent = user ? 'Lengkapi data pendaftaran murid.' :
    mode === 'login' ? 'Masuk untuk melihat pembelajaranmu.' : 'Daftar untuk mengajukan kelas. Admin akan menentukan grade awalmu.';
  document.querySelectorAll('[data-auth]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.auth === mode)));
  const form = $('#student-register-form');
  registrationUser = mode === 'register' ? user : null;
  const switchButton = $('#switch-student-account');
  if (switchButton) switchButton.hidden = !user;
  if (registrationUser) form.elements.email.value = user.email || '';
  updateRegistrationEmail();
}
$('#student-register-form').elements.email.addEventListener('input', updateRegistrationEmail);
document.querySelectorAll('[data-auth]').forEach(b => {
  b.onclick = () => { status(''); authView(b.dataset.auth); };
});
function clear() {
  subscriptions.forEach(fn => fn()); subscriptions = []; profile = null; entries = []; library = [];
  $('#student-dashboard').hidden = true; authView(signedOutMode);
}
function watchUser(user) {
  const current = ++generation; clear(); status('');
  if (!user) return;
  signedOutMode = 'login';
  const { db, dbSdk:s } = services;
  let profileLoaded = false, applicationLoaded = false, application = null, listening = false;
  function showApplication() {
    if (!profileLoaded || !applicationLoaded || profile) return;
    if (!application) { authView('register',user); return; }
    authView('pending',user);
    $('#application-title').textContent = application.status === 'rejected' ? 'Pendaftaran belum disetujui' : 'Menunggu persetujuan';
    $('#application-message').textContent = application.status === 'rejected'
      ? 'Hubungi admin untuk informasi pendaftaran.' : 'Pendaftaran kamu sudah diterima. Dashboard tersedia setelah admin menyetujui dan menentukan grade awal.';
  }
  subscriptions.push(s.onSnapshot(s.doc(db,'students',user.uid), snap => {
    if (current !== generation) return;
    profileLoaded = true;
    if (!snap.exists()) { profile = null; showApplication(); return; }
    profile = snap.data();
    if (!curriculum[profile.instrument]?.[profile.grade]) { status('Grade belum tersedia. Hubungi pengajar.'); return; }
    $('#student-login').hidden = true; $('#student-dashboard').hidden = false; status(''); render();
    if (listening) return;
    listening = true;
    subscriptions.push(s.onSnapshot(s.collection(db,'students',user.uid,'entries'), data => {
      if (current !== generation) return;
      entries = data.docs.map(d => ({...d.data(), id:d.id})); render();
    }, e => status(errorText(e))));
    subscriptions.push(s.onSnapshot(s.collection(db,'songLibrary'), data => {
      if (current !== generation) return;
      library = data.docs.map(d => d.data()); render();
    }, e => status(errorText(e))));
  }, e => status(errorText(e))));
  subscriptions.push(s.onSnapshot(s.doc(db,'studentApplications',user.uid), snap => {
    if (current !== generation) return;
    applicationLoaded = true; application = snap.exists() ? snap.data() : null; showApplication();
  }, e => status(errorText(e))));
}
$('#student-login-form').onsubmit = async e => {
  e.preventDefault(); if (!services) return;
  const form = e.currentTarget, b = form.querySelector('button'); b.disabled = true;
  try {
    await services.authSdk.signInWithEmailAndPassword(services.auth,form.elements.email.value.trim(),form.elements.password.value);
    form.reset();
  } catch(error) { status(errorText(error)); } finally { b.disabled = false; }
};
$('#student-register-form').onsubmit = async e => {
  e.preventDefault(); if (!services) return;
  const form = e.currentTarget, b = form.querySelector('button'), f = form.elements;
  const name = f.name.value.trim(), email = f.email.value.trim(), instrument = f.instrument.value;
  if (!name) { status('Nama wajib diisi.'); return; }
  registering = true; b.disabled = true; status('');
  let failure;
  try {
    const { auth, authSdk:a, db, dbSdk:s } = services;
    let user = auth.currentUser;
    if (user && (user.email || '').toLowerCase() !== email.toLowerCase()) {
      await a.signOut(auth);
      user = null;
    }
    if (!user) user = (await a.createUserWithEmailAndPassword(auth,email,f.password.value)).user;
    await s.setDoc(s.doc(db,'studentApplications',user.uid), {
      name, email:user.email, instrument, status:'pending', createdAt:s.serverTimestamp()
    });
    form.reset();
  } catch(error) { failure = error; }
  finally {
    registering = false; b.disabled = false;
    watchUser(services.auth.currentUser);
    if (failure && !services.auth.currentUser) {
      signedOutMode = 'register';
      authView('register');
    }
    if (failure) status(errorText(failure));
  }
};
async function signOut() {
  try { await services.authSdk.signOut(services.auth); } catch(e) { status(errorText(e)); }
}
$('#student-logout').onclick = signOut;
$('#application-logout').onclick = signOut;
$('#switch-student-account')?.addEventListener('click', async e => {
  const button = e.currentTarget;
  button.disabled = true;
  try {
    signedOutMode = 'register';
    await services.authSdk.signOut(services.auth);
    $('#student-register-form').reset();
    watchUser(null);
  } catch (e) { signedOutMode = 'login'; status(errorText(e)); }
  finally { button.disabled = false; }
});
connect().then(svc => {
  services = svc;
  svc.authSdk.onAuthStateChanged(svc.auth, user => { if (!registering) watchUser(user); });
}).catch(e => status(errorText(e)));

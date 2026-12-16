import { connect, errorText } from './backend.js';
import { curriculum, songs, challengeIds, gradeNames } from './curriculum.js';
import { icon, hydrateIcons } from './icons.js';
import { ensureStudentApplication } from './student-registration.js';
import { normalizeStudentProfile } from './student-profile.js';
hydrateIcons();
const $ = s => document.querySelector(s);
const menus = ['My Learning','My Grade','Skill Challenges','Progress Tracker','Learning Materials','Song Library','Practice Assignment','Lesson Schedule','Teacher Feedback','Assessment','Certificate'];
const types = { 'Learning Materials':'material', 'Practice Assignment':'assignment', 'Lesson Schedule':'schedule', 'Teacher Feedback':'feedback', Assessment:'assessment', Certificate:'certificate' };
const menuMeta = {
  'My Learning':['Ringkasan belajar','grid','Ruang belajar'],
  'My Grade':['Grade saya','award'],
  'Skill Challenges':['Kompetensi','checklist'],
  'Progress Tracker':['Progres','chart'],
  'Learning Materials':['Materi belajar','book','Materi & aktivitas'],
  'Song Library':['Perpustakaan lagu','music','Materi & aktivitas'],
  'Practice Assignment':['Tugas latihan','clipboard'],
  'Lesson Schedule':['Jadwal les','calendar'],
  'Teacher Feedback':['Feedback pengajar','message'],
  Assessment:['Ujian','file'],
  Certificate:['Sertifikat','award']
};
const studentRoutes = {
  'My Learning':'ringkasan', 'My Grade':'grade', 'Skill Challenges':'kompetensi',
  'Progress Tracker':'progres', 'Learning Materials':'materi', 'Song Library':'lagu', 'Practice Assignment':'tugas',
  'Lesson Schedule':'jadwal', 'Teacher Feedback':'feedback', Assessment:'ujian', Certificate:'sertifikat'
};
function pageFromHash() {
  return menus.find(name => '#' + studentRoutes[name] === location.hash) || menus[0];
}
let services, profile, entries = [], library = [], active = menus[0], subscriptions = [], generation = 0;
let libraryLoaded = false, libraryLoading = false, libraryError = '';
let moduleProgressCache = {}, moduleProgressLoading = new Set(), submissionCache = {}, submissionLoading = new Set();
active = pageFromHash();
window.addEventListener('popstate', () => {
  active = pageFromHash(); if (profile) render();
});
window.addEventListener('hashchange', () => {
  const page = pageFromHash();
  if (page !== active) { active = page; if (profile) render(); }
});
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
function readModuleProgress(module) {
  const id=module.schoolId;if(!id||moduleProgressCache[id]||moduleProgressLoading.has(id)||!services)return;
  moduleProgressLoading.add(id);
  const {db,dbSdk:s}=services;
  s.getDoc(s.doc(db,'moduleProgress',id)).then(snap=>{
    moduleProgressCache[id]=snap.exists()?snap.data():{completed:[]};
  }).catch(error=>{moduleProgressCache[id]={completed:[]};status(errorText(error))}).finally(()=>{
    moduleProgressLoading.delete(id);if(profile&&['Skill Challenges','Progress Tracker','My Learning'].includes(active))render();
  });
}
function downloadBytes(file,name) {
  const bytes=file?.toUint8Array?file.toUint8Array():file;
  if(!bytes)throw new Error('File belum tersedia.');
  const url=URL.createObjectURL(new Blob([bytes]));const a=document.createElement('a');a.href=url;a.download=name||'materi';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
async function downloadSchoolFile(entry) {
  const {db,dbSdk:s}=services;
  const snap=await s.getDoc(s.doc(db,entry.schoolCollection,entry.schoolId));
  if(!snap.exists())throw new Error('File tidak ditemukan.');downloadBytes(snap.data().bytes,snap.data().name);
}
async function downloadCertificate(entry) {
  const {db,dbSdk:s}=services;
  const award=await s.getDoc(s.doc(db,'awards',entry.schoolId));
  if(!award.exists())throw new Error('Sertifikat tidak ditemukan.');
  const data=award.data(),count=data.pdfParts;
  if(!Number.isInteger(count)||count<1||count>9)throw new Error('PDF sertifikat belum tersedia.');
  const parts=await Promise.all(Array.from({length:count},(_,i)=>s.getDoc(s.doc(db,'awards',entry.schoolId,'pdfParts',String(i)))));
  if(parts.some(part=>!part.exists()||!part.data().bytes))throw new Error('PDF sertifikat belum lengkap. Hubungi admin.');
  const blob=new Blob(parts.map(part=>part.data().bytes.toUint8Array()),{type:'application/pdf'});
  if(blob.size!==data.pdfSize)throw new Error('Ukuran PDF tidak sesuai. Hubungi admin.');
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=data.pdfName||'sertifikat.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function loadSubmissionStatus(entry) {
  const id=entry.schoolId;if(!id||Object.hasOwn(submissionCache,id)||submissionLoading.has(id))return;
  submissionLoading.add(id);const {db,dbSdk:s}=services;
  s.getDoc(s.doc(db,'submissions',id)).then(snap=>{submissionCache[id]=snap.exists()?snap.data():null;})
    .catch(error=>{submissionCache[id]=null;status(errorText(error));})
    .finally(()=>{submissionLoading.delete(id);if(profile&&active==='Practice Assignment')render()});
}
function stat(label, value) {
  const n = el('div', undefined, 'student-stat');
  n.append(el('span', label), el('strong', value)); return n;
}
function navigateStudent(name, focusContent = true) {
  if (active !== name) history.pushState({},'', '#' + studentRoutes[name]);
  active = name; render();
  if (focusContent) $('#student-content').focus({ preventScroll:true });
}
function shortcut(name, label, cls = 'student-action') {
  const b = el('button',label,cls); b.type = 'button'; b.append(icon('arrow',17));
  b.onclick = () => navigateStudent(name); return b;
}
function overview(root, grade, percent, challenges, completed, hasCurriculum, completedCount, totalChallenges, nextChallenge, hasSchoolModules) {
  const hero = el('div',undefined,'learning-hero');
  const copy = el('div',undefined,'learning-hero-copy');
  copy.append(el('span','PROGRAM AKTIF','learning-kicker'), el('h2',profile.instrument + ' · Grade ' + grade),
    el('p',hasCurriculum ? ((gradeNames[grade] || 'Pembelajaran terarah') + ' · ' + completedCount + ' dari ' + totalChallenges + ' kompetensi selesai.') : 'Pengajar akan mengatur target dan materi Music Technology untukmu.'));
  copy.append(shortcut('Skill Challenges','Lanjutkan latihan','learning-cta'));
  const ring = el('div',undefined,'progress-ring'); ring.style.setProperty('--progress',percent + '%');
  ring.setAttribute('role','progressbar'); ring.setAttribute('aria-label','Progres kompetensi');
  ring.setAttribute('aria-valuenow',String(percent));
  ring.append(el('strong',hasCurriculum ? percent + '%' : '—'),el('span',hasCurriculum ? 'Progres' : 'Target belajar'));
  hero.append(copy,ring); root.append(hero);
  const nextIndex = nextChallenge ? 0 : (hasSchoolModules ? -1 : challengeIds.findIndex(id => !completed.includes(id)));
  const grid = el('div',undefined,'learning-grid');
  const next = el('article',undefined,'learning-card'); next.append(icon('checklist',22),el('span','LATIHAN BERIKUTNYA','learning-label'));
  next.append(el('h3',nextChallenge?.skill || (nextIndex < 0 ? 'Semua kompetensi dicentang' : challenges[nextIndex]?.skill || 'Kompetensi')),
    el('p',nextChallenge?.module || (nextIndex < 0 ? 'Hubungi pengajar untuk penilaian grade.' : challenges[nextIndex]?.module || '')));
  next.append(shortcut('Skill Challenges','Buka kompetensi'));
  const schedule = entries.filter(e => e.type === 'schedule').sort((a,b) => (a.date || '').localeCompare(b.date || ''));
  const today = new Date().toLocaleDateString('sv-SE');
  const upcoming = schedule.find(e => !e.date || e.date >= today);
  const lesson = el('article',undefined,'learning-card'); lesson.append(icon('calendar',22),el('span','JADWAL LES','learning-label'));
  lesson.append(el('h3',upcoming?.title || 'Belum ada jadwal'),el('p',upcoming ? [upcoming.date,upcoming.body].filter(Boolean).join(' · ') : 'Jadwal dari pengajar akan muncul di sini.'));
  lesson.append(shortcut('Lesson Schedule','Lihat jadwal'));
  const tasks = entries.filter(e => e.type === 'assignment' && !e.done);
  const task = el('article',undefined,'learning-card'); task.append(icon('clipboard',22),el('span','TUGAS LATIHAN','learning-label'),
    el('h3',tasks.length + ' tugas aktif'),el('p',tasks.length ? 'Periksa tugas dari pengajar.' : 'Belum ada tugas yang perlu diselesaikan.'),
    shortcut('Practice Assignment','Lihat tugas'));
  grid.append(next,lesson,task); root.append(grid);
}
function render() {
  if (!profile) return;
  if (active === 'Song Library' && !libraryLoaded && !libraryLoading && !libraryError) loadLibrary();
  const root = $('#student-content'); root.replaceChildren();
  const grade = profile.grade, completed = profile.completed || [];
  const skills = curriculum[profile.instrument]?.[grade] || [];
  const localChallenges = skills.flatMap(module => module.skills.map(skill => ({ module:module.title, skill })));
  const modules = entries.filter(item => item.type === 'curriculum');
  modules.forEach(readModuleProgress);
  const moduleSkills = modules.flatMap(module => (module.skills||[]).map(skill=>({module:module.title,skill,record:module})));
  const linkedCompleted = moduleSkills.filter(item=>moduleProgressCache[item.record.schoolId]?.completed?.includes(item.skill)).length;
  const totalChallenges = moduleSkills.length || challengeIds.length;
  const completedCount = moduleSkills.length ? linkedCompleted : completed.length;
  const challenges = moduleSkills.length ? moduleSkills : localChallenges;
  const nextChallenge = moduleSkills.find(item=>!moduleProgressCache[item.record.schoolId]?.completed?.includes(item.skill));
  const hasCurriculum = Boolean(moduleSkills.length || curriculum[profile.instrument]?.[grade]);
  const percent = hasCurriculum && totalChallenges ? Math.round(completedCount / totalChallenges * 100) : 0;
  $('#welcome-name').textContent = 'Halo, ' + profile.name;
  $('#welcome-program').textContent = 'Les ' + profile.instrument + ' · Grade ' + grade;
  $('#student-nav').replaceChildren();
  menus.forEach(name => {
    const [label, symbol, group] = menuMeta[name];
    if (group) $('#student-nav').append(el('span',group,'student-nav-group'));
    const b = el('button', label); b.type = 'button'; b.prepend(icon(symbol,18));
    if (name === active) b.setAttribute('aria-current','page');
    b.onclick = () => {
      navigateStudent(name,false);
      [...$('#student-nav').querySelectorAll('button')].find(item => item.textContent === label)?.focus({preventScroll:true});
    };
    $('#student-nav').append(b);
  });
  if (active === 'My Learning') {
    overview(root,grade,percent,challenges,completed,hasCurriculum,completedCount,totalChallenges,nextChallenge,modules.length>0);
    if (!hasCurriculum) root.append(el('p','Kurikulum Music Technology sedang disiapkan bersama pengajar. Tugas, jadwal, dan feedback tetap tersedia di dashboard.','notice'));
    return;
  }
  root.append(el('span','RUANG BELAJAR','learning-label'),el('h2',menuMeta[active][0]));
  if (active === 'My Grade') {
    root.append(el('h3','Grade ' + grade + ' · ' + (gradeNames[grade] || 'Pembelajaran terarah') + ' · ' + profile.instrument), el('p',hasCurriculum ? 'Kompetensi grade saat ini' : 'Pengajar akan menentukan kompetensi dan target Music Technology.'));
    skills.forEach((module,i) => root.append(el('div',(i+1) + '. ' + module.title,'student-entry')));
    modules.forEach(module=>root.append(el('div',module.title+' · '+(module.objective||module.body||''),'student-entry')));
  } else if (active === 'Skill Challenges') {
    root.append(el('p',hasCurriculum ? 'Centang kompetensi yang sudah kamu kuasai. Perubahan tersimpan ke progres murid.' : 'Kompetensi Music Technology akan muncul setelah pengajar menambahkannya.'));
    if (modules.length) {
      modules.forEach(module=>{
        root.append(el('h3',module.title));
        if(module.objective)root.append(el('p',module.objective));
        (module.skills||[]).forEach((skill,index)=>{
          const row=el('label',undefined,'challenge-row'),check=el('input'),done=moduleProgressCache[module.schoolId]?.completed||[];
          check.type='checkbox';check.checked=done.includes(skill);
          row.append(check,el('span',(index+1)+'. '+skill));root.append(row);
          check.onchange=async()=>{
            check.disabled=true;
            const next=check.checked?[...new Set([...done,skill])]:done.filter(item=>item!==skill);
            try{
              const {db,dbSdk:s,auth}=services,ref=s.doc(db,'moduleProgress',module.schoolId),snap=await s.getDoc(ref);
              const value={uid:auth.currentUser.uid,pkg:module.pkg,completed:next};
              if(snap.exists())await s.updateDoc(ref,value);else await s.setDoc(ref,value);
              moduleProgressCache[module.schoolId]={completed:next};status('Progres kompetensi tersimpan.');
            }catch(error){check.checked=!check.checked;status(errorText(error))}
            finally{check.disabled=false;render()}
          };
        });
        if(module.requirement)root.append(el('p','Syarat kelulusan: '+module.requirement,'module-requirement'));
      });
    } else challenges.forEach(({skill,module},i) => {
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
    if (hasCurriculum) { root.append(el('h3', percent + '% selesai'), el('p', completedCount + ' dari ' + totalChallenges + ' kompetensi dicentang.')); }
    else root.append(el('p','Progres kompetensi akan muncul setelah pengajar menambahkan kurikulum.'));
    const bar = el('div', undefined, 'student-progress'), fill = el('span');
    bar.setAttribute('role','progressbar'); bar.setAttribute('aria-valuenow',String(percent));
    fill.style.width = percent + '%'; bar.append(fill); root.append(bar);
    entries.filter(item=>['feedback','assessment'].includes(item.type)).forEach(item=>{const card=el('article',undefined,'student-entry');card.append(el('h3',item.title),el('p',[item.date,item.body].filter(Boolean).join(' · ')));root.append(card)});
  } else if (active === 'Learning Materials') {
    const materials=entries.filter(entry=>entry.type==='material');
    if(!materials.length)root.append(el('p','Materi dari pengajar akan muncul di sini.'));
    materials.forEach(entry=>{const card=el('article',undefined,'student-entry');card.append(el('h3',entry.title),el('p',entry.date||''),el('p',entry.body||''));const button=el('button','Unduh materi','outline');button.type='button';button.onclick=async()=>{button.disabled=true;try{await downloadSchoolFile(entry)}catch(error){status(errorText(error))}finally{button.disabled=false}};card.append(button);root.append(card)});
  } else if (active === 'Song Library') {
    root.append(el('p','Referensi lagu untuk latihan ' + profile.instrument + '. Gunakan aransemen sesuai arahan pengajar.'));
    if (libraryLoading) root.append(el('p','Memuat perpustakaan lagu.'));
    if (libraryError) {
      const retry = el('button','Coba muat lagi','outline');
      retry.onclick = () => { libraryError = ''; render(); };
      root.append(el('p',libraryError),retry);
    }
    const items = (songs[profile.instrument] || []).map(([title,grade,focus]) => ({title,grade,focus}))
      .concat(library.filter(s => s.instrument === profile.instrument));
    const availableSongs=items.filter(s => Number(s.grade||0) <= grade);
    if(!availableSongs.length)root.append(el('p','Belum ada lagu untuk instrumen dan grade-mu. Pengajar dapat menambahkannya lewat admin.'));
    availableSongs.forEach(({title,grade:g,focus,url}) => {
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
      if(entry.status)card.append(el('small','Status: '+entry.status,'entry-status'));
      if(entry.type==='material'&&entry.schoolId){const download=el('button','Unduh materi','outline');download.onclick=async()=>{download.disabled=true;try{await downloadSchoolFile(entry)}catch(error){status(errorText(error))}finally{download.disabled=false}};card.append(download)}
      if(entry.type==='schedule'&&entry.meeting&&/^https:\/\//i.test(entry.meeting)){const link=el('a','Buka tautan pertemuan ↗','outline');link.href=entry.meeting;link.target='_blank';link.rel='noopener noreferrer';card.append(link)}
      if (entry.type === 'assignment' && entry.schoolCollection === 'assignments') {
        loadSubmissionStatus(entry);
        const sent=Object.hasOwn(submissionCache,entry.schoolId)&&submissionCache[entry.schoolId];
        card.append(el('p',sent?'Tugas sudah dikirim ke pengajar.':'Unggah hasil latihan untuk dikirim ke pengajar.','entry-status'));
        if(sent){const download=el('button','Unduh kiriman terakhir','outline');download.onclick=()=>downloadBytes(sent.bytes,sent.name);card.append(download)}
        const upload=el('input');upload.type='file';upload.accept='.pdf,.mp3,.wav,.mid,.midi,.mp4,.zip,.jpg,.jpeg,.png';upload.setAttribute('aria-label','Pilih file tugas');
        const send=el('button',sent?'Kirim ulang tugas':'Kirim tugas','outline');send.onclick=async()=>{const file=upload.files[0];if(!file)return status('Pilih file tugas terlebih dahulu.');if(file.size>700000)return status('Ukuran file maksimal 700 KB.');if(!file.type)return status('Jenis file tidak terbaca. Pilih PDF, audio, video, gambar, atau ZIP.');send.disabled=true;try{const {db,dbSdk:s,auth}=services;const ref=s.doc(db,'submissions',entry.schoolId);const data={uid:auth.currentUser.uid,pkg:entry.pkg,bytes:s.Bytes.fromUint8Array(new Uint8Array(await file.arrayBuffer())),type:file.type,name:file.name,createdAt:s.serverTimestamp()};const batch=s.writeBatch(db);batch.set(ref,data);batch.update(s.doc(db,'students',auth.currentUser.uid,'entries',entry.id),{done:true});await batch.commit();submissionCache[entry.schoolId]=data;status('Tugas berhasil dikirim ke pengajar.');render()}catch(error){status(errorText(error))}finally{send.disabled=false}};
        card.append(upload,send);
      } else if (entry.type === 'assignment') {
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
        card.prepend(el('span','FAZASWARA · SERTIFIKAT','eyebrow'));
        if(entry.schoolCollection==='awards'&&entry.hasPdf){
          const b=el('button','Unduh sertifikat PDF','outline');b.type='button';
          b.onclick=async()=>{b.disabled=true;try{await downloadCertificate(entry)}catch(error){status(errorText(error))}finally{b.disabled=false}};
          card.append(b);
        }else if(entry.schoolCollection==='awards'){
          card.append(el('p','PDF sertifikat sedang disiapkan admin.','entry-status'));
        }else{
          const b=el('button','Cetak sertifikat lama','outline');
          b.onclick=()=>{card.classList.add('print-certificate');window.print();card.classList.remove('print-certificate')};card.append(b);
        }
      }
      root.append(card);
    });
  }
}
async function loadLibrary() {
  if (!services || !profile) return;
  const current = generation;
  libraryLoading = true;
  try {
    const { db, dbSdk:s } = services;
    const snapshot = await s.getDocs(s.collection(db,'songLibrary'));
    if (current !== generation) return;
    library = snapshot.docs.map(d => d.data()); libraryLoaded = true;
  } catch (error) {
    if (current === generation) libraryError = errorText(error);
  } finally {
    if (current === generation) { libraryLoading = false; if (active === 'Song Library') render(); }
  }
}
let authMode = 'login', registering = false, signedOutMode = new URLSearchParams(location.search).get('mode') === 'register' ? 'register' : 'login';
let registrationUser = null;
let registrationDraft = null;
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
  const whatsappRequest = $('#whatsapp-request'); if (whatsappRequest && mode !== 'pending') whatsappRequest.hidden = true;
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
if (new URLSearchParams(location.search).get('mode') === 'register') authView('register');
function clear() {
  subscriptions.forEach(fn => fn()); subscriptions = []; profile = null; entries = []; library = [];
  libraryLoaded = false; libraryLoading = false; libraryError = ''; moduleProgressCache={}; moduleProgressLoading=new Set(); submissionCache={}; submissionLoading=new Set();
  $('#student-dashboard').hidden = true; authView(signedOutMode);
}
function watchUser(user) {
  const current = ++generation; clear(); status('');
  if (!user) return;
  signedOutMode = 'login';
  const { db, dbSdk:s } = services;
  let profileLoaded = false, applicationLoaded = false, application = null, listening = false, invalidProfile = false;
  let profileFromCache = true, applicationFromCache = true, attempted = false, appUnsub;
  const retry = $('#retry-application');
  retry.hidden = true;
  function showApplication() {
    if (!profileLoaded || !applicationLoaded || profile || invalidProfile) return;
    authView('pending',user);
    if (!application) {
      $('#application-title').textContent = 'Menyiapkan permohonan';
      $('#application-message').textContent = 'Memeriksa akun dan menyiapkan persetujuan admin.';
      if (profileFromCache || applicationFromCache) {
        $('#application-message').textContent = 'Menunggu koneksi Firebase. Kamu bisa mencoba lagi.';
        retry.hidden = false;
        return;
      }
      retry.hidden = true;
      if (attempted) return;
      attempted = true;
      (async () => {
        try {
          const role = await s.getDocFromServer(s.doc(db,'admins',user.uid));
          if (current !== generation || profile || application) return;
          if (role.exists() && role.data().enabled === true) {
            $('#application-title').textContent = 'Akun admin';
            $('#application-message').textContent = 'Gunakan akun murid untuk masuk ke portal ini.';
            return;
          }
          const draft = registrationDraft?.uid === user.uid ? registrationDraft : {};
          await ensureStudentApplication(db,s,user,draft);
          if (registrationDraft?.uid === user.uid) registrationDraft = null;
        } catch (error) {
          if (current !== generation) return;
          $('#application-title').textContent = 'Permohonan belum tersimpan';
          $('#application-message').textContent = errorText(error);
          retry.hidden = false;
        }
      })();
      return;
    }
    retry.hidden = true;
    status('');
    $('#application-title').textContent = application.status === 'rejected' ? 'Pendaftaran belum disetujui' : 'Menunggu persetujuan';
    $('#application-message').textContent = application.status === 'rejected'
      ? 'Hubungi admin untuk informasi pendaftaran.' : 'Permohonan kamu sudah masuk. Dashboard tersedia setelah admin menyetujui akunmu.';
    const request = $('#whatsapp-request');
    if (application.status === 'pending' && application.phone) {
      const message = `Permintaan pembuatan akun murid FAZASWARA%0ANama: ${encodeURIComponent(application.name || '')}%0AEmail: ${encodeURIComponent(application.email || '')}%0ANomor WhatsApp: ${encodeURIComponent(application.phone)}%0AProgram: ${encodeURIComponent(application.instrument || '')}%0APaket diminati: ${encodeURIComponent(application.package || '')}%0AMohon bantu proses persetujuan akun. (Kata sandi tidak disertakan)`;
      request.href = `https://wa.me/62859171521040?text=${message}`; request.hidden = false;
    } else request.hidden = true;
  }
  subscriptions.push(s.onSnapshot(s.doc(db,'students',user.uid), { includeMetadataChanges:true }, snap => {
    if (current !== generation) return;
    profileLoaded = true; profileFromCache = snap.metadata.fromCache || snap.metadata.hasPendingWrites;
    if (!snap.exists()) { profile = null; invalidProfile = false; showApplication(); return; }
    profile = normalizeStudentProfile(snap.data());
    if (appUnsub) { appUnsub(); appUnsub = null; }
    retry.hidden = true;
    if (!profile) {
      invalidProfile = true;
      authView('pending',user);
      $('#application-title').textContent = 'Profil belajar perlu diperiksa';
      $('#application-message').textContent = 'Login berhasil. Minta admin memeriksa instrumen dan grade di Data murid.';
      return;
    }
    invalidProfile = false;
    $('#student-login').hidden = true; $('#student-dashboard').hidden = false; status(''); render();
    if (listening) return;
    listening = true;
    subscriptions.push(s.onSnapshot(s.collection(db,'students',user.uid,'entries'), data => {
      if (current !== generation) return;
      entries = data.docs.map(d => ({...d.data(), id:d.id})); render();
    }, e => status(errorText(e))));
  }, e => status(errorText(e))));
  appUnsub = s.onSnapshot(s.doc(db,'studentApplications',user.uid), { includeMetadataChanges:true }, snap => {
    if (current !== generation) return;
    applicationFromCache = snap.metadata.fromCache || snap.metadata.hasPendingWrites;
    applicationLoaded = true; application = snap.exists() ? snap.data() : null; showApplication();
  }, e => status(errorText(e)));
  subscriptions.push(() => { if (appUnsub) appUnsub(); });
  retry.onclick = () => {
    if (profileFromCache || applicationFromCache) { watchUser(user); return; }
    attempted = false; retry.hidden = true; showApplication();
  };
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
  const phone = f.phone.value.trim(), packageChoice = f.package.value;
  if (phone.replace(/\D/g,'').length < 8) { status('Masukkan nomor WhatsApp yang aktif.'); return; }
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
    registrationDraft = { uid:user.uid, name, instrument, phone, package:packageChoice };
    await a.updateProfile(user,{displayName:name}).catch(() => {});
    await ensureStudentApplication(db,s,user,registrationDraft);
    const request = $('#whatsapp-request');
    const message = `Permintaan pembuatan akun murid FAZASWARA%0ANama: ${encodeURIComponent(name)}%0AEmail: ${encodeURIComponent(email)}%0ANomor WhatsApp: ${encodeURIComponent(phone)}%0AProgram: ${encodeURIComponent(instrument)}%0APaket diminati: ${encodeURIComponent(packageChoice)}%0AMohon bantu proses persetujuan akun. (Kata sandi tidak disertakan)`;
    request.href = `https://wa.me/62859171521040?text=${message}`;
    request.hidden = false;
    registrationDraft = null;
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

import { mkdir, copyFile, readFile, writeFile, access } from 'node:fs/promises';
import { adminPages } from './admin-nav.js';
await mkdir('dist', { recursive: true });
for (const file of ['index.html','admin.html','styles.css','studio.css','brand.css','experience.css','hero-slider.css','hero-slider.js','icons.js','home-ui.js','admin-ui.css','admin-nav.js','student.html','student.css','student.js','student-registration.js','student-profile.js','approve-student.js','curriculum.js','learning-admin.js','script.js','admin.js','backend.js','firebase-config.js']) {
  await copyFile(file, 'dist/' + file);
}
const adminPage = await readFile('admin.html', 'utf8');
for (const { path } of Object.values(adminPages)) {
  const directory = 'dist' + path;
  await mkdir(directory, { recursive:true });
  await writeFile(directory + 'index.html', adminPage);
}
await mkdir('dist/assets', { recursive: true });
for (const file of ['piano-studio.png', 'guitar-studio.webp', 'fazaswara-mark.svg', 'faza-piano.svg', 'music-technology.svg', 'fazaswara-social.jpg']) {
  await copyFile('assets/' + file, 'dist/assets/' + file);
}
let photoSection = '';
try {
  await access('assets/faza-piano.webp');
  await copyFile('assets/faza-piano.webp', 'dist/assets/faza-piano.webp');
  photoSection = '<section class="section teacher-photo"><img src="assets/faza-piano.webp" alt="Faza bermain piano" loading="lazy"><div><span class="eyebrow">PENGAJAR</span><h2>Kenalan dengan Faza</h2><p>Belajar piano bersama FAZASWARA.</p></div></section>';
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const indexPage = await readFile('index.html','utf8');
await writeFile('dist/index.html', indexPage.replace('<!-- TEACHER_PHOTO -->', photoSection));
await mkdir('dist/student', { recursive: true });
const studentPage = await readFile('student.html', 'utf8');
await writeFile('dist/student/index.html', studentPage.replace('<head>', '<head><base href="../">'));
console.log('Website siap di folder dist.');
await import('./school-build.mjs');

import { mkdir, copyFile, readFile, writeFile } from 'node:fs/promises';
await mkdir('dist', { recursive: true });
for (const file of ['index.html','admin.html','styles.css','studio.css','script.js','admin.js','backend.js','firebase-config.js']) {
  await copyFile(file, 'dist/' + file);
}
await mkdir('dist/admin', { recursive: true });
const adminPage = await readFile('admin.html', 'utf8');
await writeFile('dist/admin/index.html', adminPage.replace('<head>', '<head><base href="../">'));
await mkdir('dist/assets', { recursive: true });
for (const file of ['piano-studio.png', 'guitar-studio.webp']) {
  await copyFile('assets/' + file, 'dist/assets/' + file);
}
console.log('Website siap di folder dist.');

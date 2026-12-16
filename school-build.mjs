import {mkdir,writeFile,copyFile} from 'node:fs/promises';
const pages={programs:'school-public',enroll:'school-public',trial:'school-public',account:'school-account'};
for(const route of ['pricing','enrollments','trials','payments','packages','curriculum','materials','schedule','assignments','progress','certificates','settings','songs'])pages['admin/'+route]='school-admin';
for(const file of ['school-admin.js','school-ui.js','school-account.js','school-catalog.js','school-orders.js','school-public.js','school-whatsapp.js','school.css'])await copyFile(file,'dist/'+file);
for(const [path,module] of Object.entries(pages)){
 const dir='dist/'+path;await mkdir(dir,{recursive:true});
 await writeFile(dir+'/index.html',`<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>FAZASWARA</title><link rel="icon" href="/assets/fazaswara-mark.svg"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/brand.css"><link rel="stylesheet" href="/experience.css"><link rel="stylesheet" href="/school.css?v=3"></head>
<body class="school"><header class="experience-header"><div class="experience-bar"><a class="brand" href="/"><span class="brand-symbol"></span>FAZASWARA</a><a href="${path.startsWith('admin/')?'/admin/':'/student/'}">${path.startsWith('admin/')?'Dashboard admin':'Portal murid'}</a></div></header><main class="school-shell"><p id="school-status" role="status" class="school-status" hidden></p><div id="school-content" aria-live="polite">Memuat data…</div></main><script type="module" src="/${module}.js"></script></body></html>`);
}

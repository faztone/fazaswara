// Publish the built site to the existing Firebase Hosting site.
import { readFile, readdir } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
const project = 'fazaswara-a1a61';
const token = process.env.GOOGLE_OAUTH_ACCESS_TOKEN;
if (!token) throw new Error('GOOGLE_OAUTH_ACCESS_TOKEN is required.');
const base = 'https://firebasehosting.googleapis.com/v1beta1/';
async function api(url, method, body, binary = false) {
  const response = await fetch(url, {
    method, headers: { Authorization:'Bearer ' + token, 'x-goog-user-project':project,
      'Content-Type': binary ? 'application/octet-stream' : 'application/json' },
    body: binary ? body : JSON.stringify(body)
  });
  const text = await response.text();
  if (!response.ok) throw new Error('Hosting API ' + response.status + ': ' + text.slice(0,500));
  return text ? JSON.parse(text) : {};
}
const files = {}, blobs = new Map();
async function walk(dir) {
  for (const entry of await readdir(dir,{withFileTypes:true})) {
    const path = join(dir,entry.name);
    if (entry.isDirectory()) await walk(path);
    else {
      const name = '/' + relative('dist',path).split(sep).join('/');
      const data = gzipSync(await readFile(path));
      const hash = createHash('sha256').update(data).digest('hex');
      files[name] = hash; blobs.set(hash,data);
    }
  }
}
await walk('dist');
for (const required of ['/index.html','/admin/index.html','/student/index.html']) {
  if (!files[required]) throw new Error('Missing build output: ' + required);
}
const site = 'sites/' + project;
const version = await api(base + site + '/versions','POST', {
  config:{
    headers:[{glob:'**',headers:{'Cache-Control':'no-cache, max-age=0, must-revalidate'}}],
    rewrites:[{glob:'/admin',path:'/admin.html'},{glob:'/student',path:'/student.html'}]
  }
});
const populated = await api(base + version.name + ':populateFiles','POST',{files});
for (const hash of populated.uploadRequiredHashes || []) {
  await api(populated.uploadUrl + '/' + hash,'POST',blobs.get(hash),true);
}
await api(base + version.name + '?update_mask=status','PATCH',{status:'FINALIZED'});
const release = await api(base + site + '/releases?versionName=' + encodeURIComponent(version.name),'POST',{});
console.log('Hosting released',release.name);

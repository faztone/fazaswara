// Run in an authenticated Google Cloud Shell for this Firebase project.
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
const project = 'fazaswara-a1a61';
const token = process.env.GOOGLE_OAUTH_ACCESS_TOKEN ||
  execFileSync('gcloud',['auth','print-access-token'],{encoding:'utf8'}).trim();
const base = 'https://firebaserules.googleapis.com/v1/';
const headers = { Authorization:'Bearer ' + token, 'Content-Type':'application/json', 'x-goog-user-project':project };
async function api(path, method = 'GET', body) {
  const response = await fetch(base + path, { method, headers, body:body ? JSON.stringify(body) : undefined });
  const data = await response.json();
  if (!response.ok) throw new Error('Rules API ' + response.status + ' ' + (data.error?.message || 'request failed'));
  return data;
}
try {
  const release = 'projects/' + project + '/releases/cloud.firestore';
  const previous = await api(release);
  const content = await readFile('firestore.rules','utf8');
  const current = await api(previous.rulesetName);
  if (current.source?.files?.some(file => file.name === 'firestore.rules' && file.content === content)) {
    console.log('Firestore rules unchanged');
    process.exit(0);
  }
  const ruleset = await api('projects/' + project + '/rulesets','POST', {
    source:{files:[{name:'firestore.rules',content}]}
  });
  await api(release,'PATCH',{release:{name:release,rulesetName:ruleset.name}});
  console.log('RULES RELEASED',ruleset.name,'previous',previous.rulesetName);
} catch (error) {
  console.error('RULES FAILED',error.message); process.exitCode = 1;
}

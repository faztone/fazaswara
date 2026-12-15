import assert from 'node:assert/strict';
import './registration.test.mjs';
import './school.test.mjs';
import { normalizeStudentProfile, normalizeGrade } from './student-profile.js';
import { access, readFile } from 'node:fs/promises';
import { adminPages } from './admin-nav.js';
import { curriculum, challengeIds, criteria, gradeNames } from './curriculum.js';
assert.equal(gradeNames.length, 6);
assert.equal(challengeIds.length, 40);
assert.equal(new Set(challengeIds).size, 40);
assert.equal(normalizeStudentProfile({ instrument:' Guitar ', grade:'Grade 2' }).instrument, 'Gitar');
assert.equal(normalizeStudentProfile({ instrument:'gitar', grade:'0' }).grade, 0);
assert.equal(normalizeStudentProfile({ instrument:'Piano', grade:5 }).grade, 5);
assert.equal(normalizeStudentProfile({ instrument:'Unknown', grade:0 }), null);
assert.equal(normalizeGrade('Grade 6'), null);
assert.equal(normalizeGrade(null), null);
assert.equal(criteria.reduce((total, [,weight]) => total + weight, 0), 100);
for (const instrument of ['Piano','Gitar']) {
  const grades = curriculum[instrument];
  assert.equal(grades.length, 6);
  for (const modules of grades) {
    assert.equal(modules.length, 10);
    for (const module of modules) {
      assert.ok(module.title);
      assert.equal(module.skills.length, 4);
      assert.ok(module.skills.every(Boolean));
    }
  }
}
for (const path of ['dist/index.html','dist/admin/index.html','dist/student/index.html','dist/student-profile.js',
  'dist/student.js','dist/learning-admin.js','dist/studio.css']) await access(path);
const adminTemplate = await readFile('admin.html','utf8');
for (const [key, page] of Object.entries(adminPages)) {
  assert.ok(adminTemplate.includes('data-admin-page="' + key + '"'));
  assert.ok(adminTemplate.includes('href="' + page.path + '" data-admin-route="' + key + '"'));
  assert.equal(await readFile('dist' + page.path + 'index.html','utf8'), adminTemplate);
}
for (const file of ['dist/admin-ui.css','dist/admin-nav.js']) await access(file);
for (const file of ['dist/experience.css','dist/icons.js','dist/home-ui.js']) await access(file);
for (const file of ['dist/index.html','dist/student/index.html']) {
  const html = await readFile(file,'utf8');
  assert.ok(html.includes('experience.css'));
  assert.ok(html.includes('FAZASWARA'));
}
console.log('Curriculum and build checks passed.');

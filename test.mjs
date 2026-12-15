import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { curriculum, challengeIds, criteria, gradeNames } from './curriculum.js';
assert.equal(gradeNames.length, 6);
assert.equal(challengeIds.length, 40);
assert.equal(new Set(challengeIds).size, 40);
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
for (const path of ['dist/index.html','dist/admin/index.html','dist/student/index.html',
  'dist/student.js','dist/learning-admin.js','dist/studio.css']) await access(path);
console.log('Curriculum and build checks passed.');

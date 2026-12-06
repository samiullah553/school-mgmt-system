const assert = require('assert');
const { getAllowedPages, hasPageAccess } = require('./roleAccess');

assert.deepStrictEqual(getAllowedPages('admin').includes('finance'), true);
assert.deepStrictEqual(getAllowedPages('teacher').includes('finance'), false);
assert.deepStrictEqual(getAllowedPages('teacher').includes('attendance'), true);
assert.deepStrictEqual(getAllowedPages('parent').includes('students'), true);
assert.deepStrictEqual(getAllowedPages('student').includes('tasks'), true);
assert.deepStrictEqual(hasPageAccess('finance', 'teacher'), false);
assert.deepStrictEqual(hasPageAccess('grades', 'teacher'), true);
assert.deepStrictEqual(hasPageAccess('dashboard', 'parent'), true);

console.log('roleAccess tests passed');

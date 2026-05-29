// app.js
// Bootstraps the school management frontend after all modules have loaded.
async function bootApp(){
  console.log('[APP] bootApp start');
  await _load();
  console.log('[APP] load complete, students:', DB.students.length, 'teachers:', DB.teachers.length);
  renderPage(curPage);
  _initUI();
  console.log('[APP] rendered page', curPage);
}
bootApp();

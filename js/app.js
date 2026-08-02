// app.js
// Bootstraps the school management frontend after all modules have loaded.
async function bootApp(){
  console.log('[APP] bootApp start');
  initAuth();
  window.AUTH = AUTH;
  if (!isAuthenticated()) {
    console.log('[APP] no auth token found; showing auth page');
    nav('auth');
    return;
  }
  await _load();
  console.log('[APP] load complete, students:', DB.students.length, 'teachers:', DB.teachers.length);
  if (!isAuthenticated()) {
    nav('auth');
  } else {
    nav(curPage === 'auth' ? 'dashboard' : curPage);
  }
  _initUI();
  console.log('[APP] rendered page', curPage);
}
bootApp();

// app.js
// Bootstraps the school management frontend after all modules have loaded.
async function bootApp(){
  console.log('[APP] bootApp start');
  initAuth();
  window.AUTH = AUTH;

  if (window.location.pathname.endsWith('landing.html')) {
    const existingToken = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
    if (existingToken) {
      window.location.replace('html/index.html');
      return;
    }
  }

  if (!isAuthenticated()) {
    console.log('[APP] no auth token found; showing public Quran catalog');
    nav('quran');
    return;
  }
  await _load();
  console.log('[APP] load complete, students:', DB.students.length, 'teachers:', DB.teachers.length);
  if (!isAuthenticated()) {
    nav('quran');
  } else {
    nav(curPage === 'auth' ? 'dashboard' : curPage);
  }
  _initUI();
  console.log('[APP] rendered page', curPage);
}
bootApp();

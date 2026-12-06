const ROLE_PAGE_ACCESS = {
  guest: ['auth', 'quran'],
  admin: ['auth','dashboard','student','studentTimeline','studentGraduation','students','teachers','teacher','classes','subjects','studyhub','quran','schedule','attendance','grades','finance','tasks','exammaker','announce','library','hostel','settings'],
  teacher: ['auth','dashboard','student','studentTimeline','studentGraduation','students','classes','subjects','studyhub','quran','schedule','attendance','grades','tasks'],
  parent: ['auth','dashboard','student','studentTimeline','studentGraduation','students','tasks','quran'],
  student: ['auth','dashboard','student','studentTimeline','studentGraduation','tasks','quran']
};

function getAllowedPages(role) {
  const normalized = String(role || '').toLowerCase();
  return ROLE_PAGE_ACCESS[normalized] || ROLE_PAGE_ACCESS.guest;
}

function hasPageAccess(page, role) {
  return getAllowedPages(role).includes(page);
}

if (typeof window !== 'undefined') {
  window.roleAccess = { ROLE_PAGE_ACCESS, getAllowedPages, hasPageAccess };
}

if (typeof module !== 'undefined') {
  module.exports = { ROLE_PAGE_ACCESS, getAllowedPages, hasPageAccess };
}

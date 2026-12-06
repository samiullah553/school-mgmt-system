// nav.js
// Navigation and page rendering.
const ptitles = {
  auth: ["Login", "Sign in or register to continue"],
  dashboard: ["Dashboard", "Welcome back, Administrator"],
  student: ["Student Profile", "Individual student overview"],
  studentTimeline: ["Student Timeline", "Chronological student activity"],
  studentGraduation: ["Graduation", "Student completion workflow"],
  students: ["Students", "Manage student records"],
  teachers: ["Teachers", "Teaching staff"],
  teacher: ["Teacher Profile", "View individual teacher details"],
  classes: ["Classes & Sections", "Manage classes"],
  subjects: ["Subjects", "Curriculum"],
  studyhub: ["Study Hub", "Learning resources"],
  quran: ["Quran Learning", "Learn Quran online"],
  schedule: ["Schedule", "Weekly timetable"],
  attendance: ["Attendance", "Mark & track"],
  grades: ["Grades & Results", "Academic performance"],
  finance: ["Finance & Fees", "Fee management"],
  tasks: ["Tasks & Assignments", "Summer and winter assignments"],
  exammaker: ["Exam Maker", "Build exams from JSON question banks"],
  announce: ["Announcements", "School communications"],
  library: ["Library", "Book management"],
  hostel: ["Hostel Management", "Coming soon"],
  settings: ["Settings", "System configuration"],
};
let curPage = "dashboard";
function getCurrentRole() {
  const role = (window.AUTH && AUTH.user && AUTH.user.role) || 'guest';
  return String(role || '').toLowerCase();
}
function isRole(role, expected) {
  return String(role || '').toLowerCase() === String(expected || '').toLowerCase();
}
function getAllowedPages(role) {
  return window.roleAccess && typeof window.roleAccess.getAllowedPages === 'function'
    ? window.roleAccess.getAllowedPages(role)
    : [];
}
function hasPageAccess(page, role) {
  return window.roleAccess && typeof window.roleAccess.hasPageAccess === 'function'
    ? window.roleAccess.hasPageAccess(page, role)
    : false;
}
function applyRoleAccess() {
  const role = getCurrentRole();
  const allowed = new Set(getAllowedPages(role));
  document.querySelectorAll('.ni').forEach((n) => {
    const onclick = n.getAttribute('onclick') || '';
    const match = onclick.match(/nav\('([^']+)'/);
    const page = match ? match[1] : '';
    const shouldShow = allowed.has(page) || page === 'auth';
    n.style.display = shouldShow ? '' : 'none';
  });
  document.body.classList.toggle('role-restricted', !isRole(role, 'admin'));
}
function nav(page, el) {
  applyRoleAccess();
  const role = getCurrentRole();
  // If user navigates to Quran Learning, ensure they are enrolled first.
  if (page === 'quran') {
    const role = getCurrentRole();
    // Allow admins and teachers to access Quran without enrollment
    if (!['admin','teacher'].includes(role)) {
      const enrolledFlag = (window.AUTH && AUTH.user && AUTH.user.enrolledQuran) || localStorage.getItem('quranEnrolled') === 'true';
      if (!enrolledFlag) {
        // Open enrollment form in a new tab and do not navigate to the quran page.
        window.open('enrollment_form.html', '_blank', 'noopener');
        toast('You need to enroll before accessing Quran Learning.', 'i');
        return;
      }
    }
  }
  if (!hasPageAccess(page, role) && page !== 'auth') {
    toast('Access denied for this role.', 'e');
    page = 'dashboard';
    el = document.querySelector(".ni[onclick*='dashboard']");
  }
  document.querySelectorAll(".page").forEach((p) => p.classList.remove("on"));
  document.querySelectorAll(".ni").forEach((n) => n.classList.remove("on"));
  const authMode = page === 'auth';
  document.body.classList.toggle('auth-mode', authMode);
  document.getElementById("p-" + page).classList.add("on");
  if (!authMode) {
    if (el) el.classList.add("on");
    else
      document.querySelectorAll(".ni").forEach((n) => {
        if (n.getAttribute("onclick")?.includes(`'${page}'`))
          n.classList.add("on");
      });
  }
  const [tt, ss] = ptitles[page] || [page, ""];
  // Show school name as the prominent topbar title when authenticated.
  const mainTitle = authMode ? tt : ((window.AUTH && AUTH.user && AUTH.user.school && AUTH.user.school.name) ? AUTH.user.school.name : tt);
  document.getElementById("ptitle").childNodes[0].textContent = mainTitle;
  // Use the subtitle area to show the current page title (keeps page context)
  document.getElementById("psub").textContent = authMode ? ss : tt;
  curPage = page;
  renderPage(page);
}
function renderPage(p) {
  console.log('renderPage: rendering', p);
  ({
    auth: renderAuth,
    dashboard: renderDash,
    student: renderStudentProfilePage,
    studentTimeline: renderStudentTimelinePage,
    studentGraduation: renderStudentGraduationPage,
    students: renderStu,
    teachers: renderTch,
    teacher: renderTeacherProfilePage,
    classes: renderCls,
    subjects: renderSub,
    schedule: renderSched,
    attendance: renderAttPage,
    grades: renderGrd,
    finance: renderFin,
    tasks: renderTasks,
    exammaker: renderEM,
    announce: renderAnn,
    library: renderLib,
    studyhub: renderStudyHub,
    quran: renderQuran,
    hostel: renderHostel,
  })[p]?.();
}

function renderAuth() {
  // no dynamic content needed for the auth form yet
}

function toggleMobNav() {
  const overlay = document.getElementById('mobNavOverlay');
  if (!overlay) return;
  const isOpen = overlay.classList.contains('on');
  if (isOpen) {
    overlay.classList.remove('on');
    document.body.style.overflow = '';
  } else {
    overlay.classList.add('on');
    document.body.style.overflow = 'hidden';
  }
}

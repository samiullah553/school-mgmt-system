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
function nav(page, el) {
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
    hostel: renderHostel,
  })[p]?.();
}

function renderAuth() {
  // no dynamic content needed for the auth form yet
}

function renderHostel() {
  // Placeholder page for future hostel management features.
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

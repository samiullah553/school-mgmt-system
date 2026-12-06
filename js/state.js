// state.js
// Shared authentication and application state.
const AUTH = { token:null, user:null, remember:false };
window.AUTH = AUTH;

function initAuth() {
  const token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
  const userJson = localStorage.getItem('auth_user') || sessionStorage.getItem('auth_user');
  let user = null;
  try { user = userJson ? JSON.parse(userJson) : null; } catch (e) { user = null; }
  AUTH.token = token;
  AUTH.user = user;
  AUTH.remember = Boolean(localStorage.getItem('auth_token'));
}

function setAuthData(token, user, remember = true) {
  AUTH.token = token;
  AUTH.user = user;
  AUTH.remember = remember;
  if (remember) {
    localStorage.setItem('auth_token', token);
    localStorage.setItem('auth_user', JSON.stringify(user));
    sessionStorage.removeItem('auth_token');
    sessionStorage.removeItem('auth_user');
  } else {
    sessionStorage.setItem('auth_token', token);
    sessionStorage.setItem('auth_user', JSON.stringify(user));
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
  }
}

function clearAuthData() {
  AUTH.token = null;
  AUTH.user = null;
  AUTH.remember = false;
  localStorage.removeItem('auth_token');
  localStorage.removeItem('auth_user');
  sessionStorage.removeItem('auth_token');
  sessionStorage.removeItem('auth_user');
}

function isAuthenticated() {
  return Boolean(AUTH.token);
}

// state.js
// Shared application state and API-backed data loading.
const DB = {
  students:[], teachers:[], parents:[], classes:[], subjects:[], timetables:[], tasks:[],
  attendance:{}, attendanceTemplates:[], grades:[], invoices:[], payments:[], announcements:[], library:[], hostelRooms:[],
    studyMaterials:[],
  quranCourses: [],
  quranEnrollments: [],
  settings:{ name:'EduNexus Academy', principal:'Dr. Sarah Johnson', phone:'+1 555-0100', address:'123 Education Blvd' }
};
// meta for paginated collections
DB.meta = { students: { page:1, limit:25, total:0, totalPages:1 } };

const _save = () => { /* persistence disabled; API is source of truth */ };

const normalizeStudyMaterial = m => {
  if(!m) return m;
  if(m._id && !m.id) m.id = m._id;
  if(m.id && !m._id) m._id = m.id;
  return m;
};
const normalizeStudyMaterials = arr => Array.isArray(arr) ? arr.map(normalizeStudyMaterial) : [];
const normalizeStudent = s => {
  if(!s) return s;
  if(s._id && !s.id) s.id = s._id;
  if(s.id && !s._id) s._id = s.id;
  // Handle classId: if it's a populated object from API, extract the ID
  if(s.classId && typeof s.classId === 'object') {
    s.classId = s.classId._id || s.classId.id || s.classId;
  }
  return s;
};
const normalizeStudents = arr => Array.isArray(arr) ? arr.map(normalizeStudent) : [];

const normalizeTeacher = t => {
  if(!t) return t;
  if(t._id && !t.id) t.id = t._id;
  if(t.id && !t._id) t._id = t.id;
  return t;
};
const normalizeTeachers = arr => Array.isArray(arr) ? arr.map(normalizeTeacher) : [];

const normalizeParent = p => {
  if(!p) return p;
  if(p._id && !p.id) p.id = p._id;
  if(p.id && !p._id) p._id = p.id;
  return p;
};
const normalizeParents = arr => Array.isArray(arr) ? arr.map(normalizeParent) : [];

const normalizeClass = c => {
  if(!c) return c;
  if(c._id && !c.id) c.id = c._id;
  if(c.id && !c._id) c._id = c.id;
  if(c.classTeacher && typeof c.classTeacher === 'object') c.classTeacher = c.classTeacher._id || c.classTeacher.id || c.classTeacher;
  return c;
};
const normalizeClasses = arr => Array.isArray(arr) ? arr.map(normalizeClass) : [];

const normalizeSubject = s => {
  if(!s) return s;
  if(s._id && !s.id) s.id = s._id;
  if(s.id && !s._id) s._id = s.id;
  if(s.teacherId && typeof s.teacherId === 'object') s.teacherId = s.teacherId._id || s.teacherId.id || s.teacherId;
  if(Array.isArray(s.classIds)) s.classIds = s.classIds.map(c => {
    if(c && typeof c === 'object') return { ...c, id: c._id || c.id, _id: c._id || c.id };
    return c;
  });
  return s;
};
const normalizeSubjects = arr => Array.isArray(arr) ? arr.map(normalizeSubject) : [];

const normalizeTimetable = t => {
  if(!t) return t;
  if(t._id && !t.id) t.id = t._id;
  if(t.id && !t._id) t._id = t.id;
  if(t.classId && typeof t.classId === 'object') t.classId = { ...t.classId, id: t.classId._id || t.classId.id, _id: t.classId._id || t.classId.id };
  if(t.subjectId && typeof t.subjectId === 'object') t.subjectId = { ...t.subjectId, id: t.subjectId._id || t.subjectId.id, _id: t.subjectId._id || t.subjectId.id };
  if(t.teacherId && typeof t.teacherId === 'object') t.teacherId = { ...t.teacherId, id: t.teacherId._id || t.teacherId.id, _id: t.teacherId._id || t.teacherId.id };
  if(t.dayOfWeek !== undefined && t.dayOfWeek !== null) {
    const dayNum = Number(t.dayOfWeek);
    if (!Number.isNaN(dayNum)) {
      t.dayOfWeek = dayNum;
    } else {
      const dayMap = { Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5 };
      t.dayOfWeek = dayMap[t.dayOfWeek] || t.dayOfWeek;
    }
  }
  if(t.slot !== undefined && t.slot !== null) {
    const slotNum = Number(t.slot);
    if (!Number.isNaN(slotNum)) t.slot = slotNum;
  }
  return t;
};
const normalizeTimetables = arr => Array.isArray(arr) ? arr.map(normalizeTimetable) : [];

const normalizeTask = tk => {
  if(!tk) return tk;
  if(tk._id && !tk.id) tk.id = tk._id;
  if(tk.id && !tk._id) tk._id = tk.id;
  if(tk.classId && typeof tk.classId === 'object') tk.classId = tk.classId._id || tk.classId.id || tk.classId;
  if(tk.subjectId && typeof tk.subjectId === 'object') tk.subjectId = tk.subjectId._id || tk.subjectId.id || tk.subjectId;
  if(tk.createdBy && typeof tk.createdBy === 'object') tk.createdBy = tk.createdBy._id || tk.createdBy.id || tk.createdBy;
  return tk;
};
const normalizeTasks = arr => Array.isArray(arr) ? arr.map(normalizeTask) : [];

const normalizeHostelRoom = room => {
  if (!room) return room;
  if (room._id && !room.id) room.id = room._id;
  if (room.id && !room._id) room._id = room.id;
  return room;
};
const normalizeHostelRooms = arr => Array.isArray(arr) ? arr.map(normalizeHostelRoom) : [];

const normalizeAttendanceTemplate = t => {
  if (!t) return t;
  if (t._id && !t.id) t.id = t._id;
  if (t.id && !t._id) t._id = t.id;
  if (t.classId && typeof t.classId === 'object') t.classId = t.classId._id || t.classId.id || t.classId;
  if (Array.isArray(t.entries)) {
    t.entries = t.entries.map(entry => {
      if (entry._id && !entry.id) entry.id = entry._id;
      if (entry.studentId && typeof entry.studentId === 'object') entry.studentId = entry.studentId._id || entry.studentId.id || entry.studentId;
      return entry;
    });
  }
  return t;
};

const normalizeAttendanceTemplates = arr => Array.isArray(arr) ? arr.map(normalizeAttendanceTemplate) : [];

async function loadAttendanceTemplates() {
  console.log('[STATE] calling loadAttendanceTemplates');
  const data = await _apiCall('/attendance/templates');
  console.log('[STATE] loadAttendanceTemplates received', data);
  if (Array.isArray(data)) {
    DB.attendanceTemplates = normalizeAttendanceTemplates(data);
  }
}

async function loadParents() {
  console.log('[STATE] calling loadParents');
  const data = await _apiCall('/parents');
  console.log('[STATE] loadParents received', data);
  // Unwrap shapes like { success:true, data: { data: [...] } }
  const payload = data && data.data ? data.data : data;
  if (payload && Array.isArray(payload.data)) {
    DB.parents = normalizeParents(payload.data);
  } else if (Array.isArray(payload)) {
    DB.parents = normalizeParents(payload);
  } else if (Array.isArray(data)) {
    DB.parents = normalizeParents(data);
  } else {
    DB.parents = [];
  }
}

async function loadStudents() {
  console.log('[STATE] calling loadStudents');
  // allow callers to pass query params via global UI state variables
  const page = window.STU_PAGE || DB.meta.students.page || 1;
  const limit = window.STU_LIMIT || DB.meta.students.limit || 25;
  const q = window.STU_Q || '';
  const classId = window.STU_CLASS || '';
  const status = window.STU_STATUS || '';
  const year = window.STU_YEAR || '';

  const qs = new URLSearchParams();
  qs.set('page', page);
  qs.set('limit', limit);
  if(q) qs.set('q', q);
  if(classId) qs.set('classId', classId);
  if(status) qs.set('status', status);
  if(year) qs.set('year', year);

  const data = await _apiCall(`/students?${qs.toString()}`);
  console.log('[STATE] loadStudents received', data);
  // Unwrap response shapes: support { success:true, data: { data: [...] , page,... } }
  const payload = data && data.data ? data.data : data;
  if (payload && payload.data && Array.isArray(payload.data)) {
    DB.students = normalizeStudents(payload.data);
    DB.meta.students = { page: payload.page || page, limit: payload.limit || limit, total: payload.total || 0, totalPages: payload.totalPages || 1 };
    console.log('[STATE] loaded students (paginated)', DB.students.length, 'total', DB.meta.students.total);
  } else if (Array.isArray(payload)) {
    // legacy: server returned array directly
    DB.students = normalizeStudents(payload);
    DB.meta.students = { page:1, limit:DB.students.length, total:DB.students.length, totalPages:1 };
    console.log('[STATE] loaded students (legacy-array)', DB.students.length);
  } else {
    console.warn('[STATE] loadStudents returned no data');
  }
}

async function loadTeachers() {
  console.log('[STATE] calling loadTeachers');
  const data = await _apiCall('/teachers');
  console.log('[STATE] loadTeachers received', data);
  if(data) DB.teachers = normalizeTeachers(data);
}

async function loadSubjects() {
  console.log('[STATE] calling loadSubjects');
  const data = await _apiCall('/subjects');
  console.log('[STATE] loadSubjects received', data);
  if(Array.isArray(data)) DB.subjects = normalizeSubjects(data);
}

async function loadStudyMaterials() {
  console.log('[STATE] calling loadStudyMaterials');
  const data = await _apiCall('/study-materials');
  console.log('[STATE] loadStudyMaterials received', data);
  const payload = data && data.data ? data.data : data;
  if (payload && payload.data && Array.isArray(payload.data)) {
    DB.studyMaterials = normalizeStudyMaterials(payload.data);
  } else if (Array.isArray(payload)) {
    DB.studyMaterials = normalizeStudyMaterials(payload);
  } else {
    DB.studyMaterials = [];
  }
}

async function loadQuranCourses() {
  console.log('[STATE] calling loadQuranCourses');
  const schoolCode = AUTH.user?.school?.code ||
    localStorage.getItem('school_code') ||
    new URLSearchParams(window.location.search).get('schoolCode');
  let data = null;
  if (isAuthenticated()) {
    data = await _apiCall('/quran/courses', 'GET', null, { skipAuthRedirect: true });
  } else if (schoolCode) {
    data = await _apiCall(`/quran/public/courses?schoolCode=${encodeURIComponent(schoolCode)}`);
  }
  const items = data?.data?.items || data?.data;
  DB.quranCourses = Array.isArray(items) ? items : [];
  // load enrollments for current user if authenticated
  try {
    if (isAuthenticated()) {
      await loadQuranEnrollments();
    }
  } catch (e) { /* ignore */ }
}

async function loadQuranEnrollments() {
  console.log('[STATE] calling loadQuranEnrollments');
  // Avoid calling enrollments endpoint when no auth token is present
  const token = window.AUTH?.token || localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
  if (!token) {
    DB.quranEnrollments = [];
    return DB.quranEnrollments;
  }

  const data = await _apiCall('/quran/enrollments/my', 'GET', null, { skipAuthRedirect: true });
  console.log('[STATE] loadQuranEnrollments received', data);
  if (!data) {
    DB.quranEnrollments = [];
    return DB.quranEnrollments;
  }
  if (data && data.data && Array.isArray(data.data)) {
    DB.quranEnrollments = data.data.map(e => e.course ? (e.course._id || e.course.id || e.course) : (e.courseId || e.course));
  } else if (Array.isArray(data)) {
    DB.quranEnrollments = data.map(e => e.course ? (e.course._id || e.course.id || e.course) : (e.courseId || e.course));
  } else {
    DB.quranEnrollments = [];
  }
  return DB.quranEnrollments;
}

function isEnrolledInCourse(courseId){
  if(!courseId) return false;
  if(Array.isArray(DB.quranEnrollments) && DB.quranEnrollments.length) return DB.quranEnrollments.some(c => (c==courseId) || (c._id && c._id==courseId) || (c.id && c.id==courseId));
  return false;
}
window.isEnrolledInCourse = isEnrolledInCourse;

async function loadTimetables() {
  console.log('[STATE] calling loadTimetables');
  const data = await _apiCall('/timetables');
  console.log('[STATE] loadTimetables received', data);
  if(Array.isArray(data)) DB.timetables = normalizeTimetables(data);
}

async function ensureClassesLoaded() {
  if (Array.isArray(DB.classes) && DB.classes.length) return DB.classes;

  console.log('[STATE] calling loadClasses');
  const data = await _apiCall('/classes');
  console.log('[STATE] loadClasses received', data);

  let classes = [];
  if (Array.isArray(data)) {
    classes = normalizeClasses(data);
  } else if (data && Array.isArray(data.data)) {
    classes = normalizeClasses(data.data);
  } else if (data && Array.isArray(data.classes)) {
    classes = normalizeClasses(data.classes);
  }

  if (Array.isArray(classes)) DB.classes = classes;
  return DB.classes;
}

async function loadClasses() {
  return ensureClassesLoaded();
}

async function loadTasks() {
  console.log('[STATE] calling loadTasks');
  const data = await _apiCall('/tasks');
  console.log('[STATE] loadTasks received', data);
  if(Array.isArray(data)) DB.tasks = normalizeTasks(data);
}

async function loadGrades() {
  console.log('[STATE] calling loadGrades');
  const data = await _apiCall('/grades');
  console.log('[STATE] loadGrades received', data);
  if(Array.isArray(data)) {
    DB.grades = data.map(g => {
      if(g._id && !g.id) g.id = g._id;
      if(g.studentId && typeof g.studentId === 'object') g.studentId = g.studentId._id || g.studentId.id || g.studentId;
      return g;
    });
  }
}

async function loadHostelRooms() {
  console.log('[STATE] calling loadHostelRooms');
  const data = await _apiCall('/hostel/rooms');
  console.log('[STATE] loadHostelRooms received', data);
  if (Array.isArray(data)) {
    DB.hostelRooms = normalizeHostelRooms(data);
  } else {
    DB.hostelRooms = [];
  }
}

async function _load() {
  console.log('[STATE] _load start');
  try { localStorage.removeItem('enx_db'); } catch(e){}
  await loadParents();
  await loadStudents();
  await loadTeachers();
  await loadClasses();
  await loadSubjects();
  await loadStudyMaterials();
  await loadTimetables();
  await loadTasks();
  await loadGrades();
  await loadHostelRooms();
  console.log('[STATE] _load complete');
}

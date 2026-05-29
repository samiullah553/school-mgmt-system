// state.js
// Shared application state and API-backed data loading.
const DB = {
  students:[], teachers:[], classes:[], subjects:[],
  attendance:{}, grades:[], payments:[], announcements:[], library:[],
  settings:{ name:'EduNexus Academy', principal:'Dr. Sarah Johnson', phone:'+1 555-0100', address:'123 Education Blvd' }
};

const _save = () => { /* persistence disabled; API is source of truth */ };

const normalizeStudent = s => {
  if(!s) return s;
  if(s._id && !s.id) s.id = s._id;
  if(s.id && !s._id) s._id = s.id;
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

async function loadStudents() {
  console.log('[STATE] calling loadStudents');
  const data = await _apiCall('/students');
  console.log('[STATE] loadStudents received', data);
  if(data) {
    DB.students = normalizeStudents(data);
    console.log('[STATE] loaded students', DB.students.length);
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

async function _load() {
  console.log('[STATE] _load start');
  try { localStorage.removeItem('enx_db'); } catch(e){}
  await loadStudents();
  await loadTeachers();
  if(!DB.classes.length) _seed();
  console.log('[STATE] _load complete');
}

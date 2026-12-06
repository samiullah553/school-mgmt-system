// ── Export entire DB as JSON file ──
function exportAll(){
  const blob = new Blob([JSON.stringify(DB, null, 2)], {type:'application/json'});
  _dl(blob, `edunexus_db_${_today()}.json`);
  toast('Database exported as JSON file');
}
// ── Import entire DB from JSON file ──
function importAll(e){
  const f = e.target.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = ev => {
    try{
      DB = JSON.parse(ev.target.result);
      _save(); renderPage(curPage);
      toast('Database imported successfully');
    } catch{ toast('Invalid JSON file','e'); }
  };
  r.readAsText(f); e.target.value='';
}
// ── Export one section ──
function exportSection(sec){
  const blob = new Blob([JSON.stringify(DB[sec], null, 2)], {type:'application/json'});
  _dl(blob, `${sec}_${_today()}.json`);
  toast(`${sec} exported`);
}
// ── Import one section ──
function importSection(sec, e){
  const f = e.target.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = ev => {
    try{
      const p = JSON.parse(ev.target.result);
      DB[sec] = Array.isArray(p) ? p : (Array.isArray(p.data) ? p.data : (() => { throw 0; })());
      if(sec === 'students') DB[sec] = normalizeStudents(DB[sec]);
      if(sec === 'teachers') DB[sec] = normalizeTeachers(DB[sec]);
      _save(); renderPage(sec);
      toast(`${sec} imported — ${DB[sec].length} records`);
    } catch{ toast('Invalid JSON / wrong section','e'); }
  };
  r.readAsText(f); e.target.value='';
}
function clearAll(){
  if(!confirm('Delete ALL data? This cannot be undone.')) return;
  DB={...DB,students:[],teachers:[],classes:[],subjects:[],attendance:{},grades:[],payments:[],announcements:[],library:[]};
  _save(); renderPage(curPage); toast('All data cleared');
}
function _dl(blob, name){ const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click(); }
function _today(){ return new Date().toISOString().split('T')[0]; }

function switchAuthTab(tab) {
  document.getElementById('auth-tab-create').classList.toggle('active', tab === 'create');
  document.getElementById('auth-tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('auth-tab-register').classList.toggle('active', tab === 'register');
  document.getElementById('auth-create-form').classList.toggle('hidden', tab !== 'create');
  document.getElementById('auth-login-form').classList.toggle('hidden', tab !== 'login');
  document.getElementById('auth-register-form').classList.toggle('hidden', tab !== 'register');
}

async function submitCreateSchool(ev) {
  ev.preventDefault();
  const name = document.getElementById('create-name').value.trim();
  const code = document.getElementById('create-code').value.trim().toUpperCase();
  if (!name || !code) { toast('Enter school name and code', 'e'); return; }
  
  try {
    const result = await apiCreateSchool(name, code);
    if (!result || !result._id) { toast('Failed to create school', 'e'); return; }
    
    const schoolId = result._id;
    document.getElementById('register-schoolId').value = schoolId;
    document.getElementById('register-name').value = '';
    document.getElementById('register-email').value = '';
    document.getElementById('register-password').value = '';
    document.getElementById('register-role').value = 'admin';
    document.getElementById('create-name').value = '';
    document.getElementById('create-code').value = '';
    
    toast(`School "${result.name}" created! Now register as first admin.`);
    switchAuthTab('register');
  } catch (err) {
    toast('Error creating school: ' + (err.message || 'Unknown error'), 'e');
  }
}

async function submitLogin(ev) {
  ev.preventDefault();
  const schoolId = document.getElementById('login-schoolId').value.trim();
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  if (!schoolId || !email || !password) { toast('Enter school ID, email and password', 'e'); return; }
  const result = await apiLogin(email, password, schoolId);
  if (!result || !result.token) return;
  setAuthData(result.token, result.user, true);
  toast('Welcome back!');
  await _load();
  nav('dashboard');
  _initUI();
}

async function submitRegister(ev) {
  ev.preventDefault();
  const schoolId = document.getElementById('register-schoolId').value.trim();
  const name = document.getElementById('register-name').value.trim();
  const email = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value;
  const role = document.getElementById('register-role').value;
  if (!schoolId || !name || !email || !password) { toast('Fill all fields', 'e'); return; }
  const result = await apiRegister(email, password, name, role, schoolId);
  if (!result || !result.token) return;
  setAuthData(result.token, result.user, true);
  toast('Account created');
  await _load();
  nav('dashboard');
  _initUI();
}

// ══ SEED ══
function _seed(){
  // Classes should be loaded dynamically from the backend API/state.
  // Do not seed static class data here.
  if(!DB.classes) DB.classes = [];
  if (!DB.teachers) DB.teachers = DB.teachers || [];
  if (!DB.students) DB.students = DB.students || [];
  // Remove static seed data — load dynamically from API/state instead
  DB.subjects = DB.subjects || [];
  DB.grades = DB.grades || [];
  DB.announcements = DB.announcements || [];
  DB.library = DB.library || [];
  DB.attendance = {};
  _save();
}

// ══ CLASSES ══
function renderCls(){
  const g=document.getElementById('cls-grid');
  if(!DB.classes.length){g.innerHTML=`<div class="empty" style="grid-column:1/-1"><i class="ti ti-building-community"></i><p>No classes yet</p></div>`;return;}
  const cols=['var(--blue)','var(--gold)','var(--green)','var(--purple)','var(--orange)','var(--red)'];
  g.innerHTML=DB.classes.map((c,i)=>{
    const tch=getTch(c.classTeacher);const enr=DB.students.filter(s=>s.classId===c.id).length;const pct=c.capacity?Math.round(enr/c.capacity*100):0;
    const institutionLabel = c.institutionType || 'School';
    const levelLabel = c.academicLevel ? ` · ${c.academicLevel}` : '';
    return`<div class="card" style="border-top:3px solid ${cols[i%cols.length]}">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px">
        <div><div style="font-family:'Syne',sans-serif;font-size:19px;font-weight:800">${c.name}</div><div style="font-size:11px;color:var(--w40)">Section ${c.section} · Room ${c.room||'—'} · ${institutionLabel}${levelLabel}</div></div>
        <span class="badge bgold" style="font-size:12px;font-family:'Syne',sans-serif;font-weight:700">${enr}/${c.capacity}</span>
      </div>
      <div style="font-size:12px;margin-bottom:10px"><div style="color:var(--w40);font-size:10.5px;margin-bottom:3px">CLASS TEACHER</div><div style="font-weight:500">${tch?tch.fname+' '+tch.lname:'Not assigned'}</div></div>
      <div style="margin-bottom:11px"><div style="display:flex;justify-content:space-between;font-size:10px;color:var(--w40);margin-bottom:4px"><span>Enrollment</span><span>${pct}%</span></div><div class="pb"><div class="pf" style="background:${cols[i%cols.length]};width:${pct}%"></div></div></div>
      <div style="font-size:12px;color:var(--w40)">Annual Fee: <span style="color:var(--green);font-weight:500">${(c.fee||0).toLocaleString()}</span></div>
      <div style="display:flex;gap:7px;margin-top:13px">
        <button class="btn btn-g btn-sm" style="flex:1" onclick="editCls('${c.id}')"><i class="ti ti-edit"></i>Edit</button>
        <button class="btn btn-d btn-sm" onclick="delCls('${c.id}')"><i class="ti ti-trash"></i></button>
      </div>
    </div>`;
  }).join('');
}
function editCls(id){
  const c = getCls(id);
  if(!c) return;
  _popTch('cf-tch');
  document.getElementById('cf-name').value = c.name;
  document.getElementById('cf-sec').value = c.section;
  document.getElementById('cf-tch').value = c.classTeacher || '';
  document.getElementById('cf-cap').value = c.capacity;
  document.getElementById('cf-room').value = c.room || '';
  document.getElementById('cf-fee').value = c.fee || '';
  document.getElementById('cf-institutionType').value = c.institutionType || 'School';
  document.getElementById('cf-academicLevel').value = c.academicLevel || '';
  document.getElementById('cf-id').value = c.id;
  document.getElementById('mod-class').classList.add('open');
}

async function delCls(id){
  if(!confirm('Delete class?')) return;
  try {
    await _apiCall(`/classes/${id}`, 'DELETE');
    await loadClasses();
    renderCls();
    toast('Class deleted');
  } catch(err){
    toast('Error deleting class','e');
  }
}

async function saveCls(){
  const name = document.getElementById('cf-name').value.trim();
  if(!name){ toast('Enter class name','e'); return; }
  const id = document.getElementById('cf-id').value;
  const payload = {
    name,
    section: document.getElementById('cf-sec').value,
    classTeacher: document.getElementById('cf-tch').value,
    capacity: parseInt(document.getElementById('cf-cap').value) || 30,
    room: document.getElementById('cf-room').value,
    fee: parseFloat(document.getElementById('cf-fee').value) || 0,
    institutionType: document.getElementById('cf-institutionType').value || 'School',
    academicLevel: document.getElementById('cf-academicLevel').value.trim() || undefined
  };
  try {
    if(id){
      await _apiCall(`/classes/${id}`, 'PUT', payload);
      toast('Class updated');
    } else {
      await _apiCall('/classes', 'POST', payload);
      toast('Class created');
    }
    closeMod('mod-class');
    await loadClasses();
    renderCls();
  } catch(err){
    toast('Error saving class','e');
  }
}

// ══ SUBJECTS ══
function renderSub(){
  const tb=document.getElementById('sub-tbody');
  if(!DB.subjects.length){tb.innerHTML=`<tr><td colspan="7"><div class="empty"><i class="ti ti-book"></i><p>No subjects</p></div></td></tr>`;return;}
  const dc={Science:'bb',Mathematics:'bgold',English:'bg','Computer Science':'bp','Social Studies':'bo',Arts:'br'};
  tb.innerHTML=DB.subjects.map(s=>{
    const teacherId = s.teacherId && typeof s.teacherId === 'object' ? (s.teacherId._id || s.teacherId.id) : s.teacherId;
    const t = getTch(teacherId);
    const classes = Array.isArray(s.classIds) ? s.classIds.map(c=>typeof c==='object' ? `${c.name}-${c.section}` : c).join(', ') : s.classes || '';
    return `<tr><td style="font-weight:500">${s.name}</td><td style="color:var(--gold);font-family:'Syne',sans-serif">${s.code}</td><td><span class="badge ${dc[s.dept]||'bb'}">${s.dept}</span></td><td>${t?t.fname+' '+t.lname:'—'}</td><td style="font-size:11.5px;color:var(--w70)">${classes}</td><td><span class="badge bp">${s.credits} cr</span></td><td><button class="btn btn-d btn-sm" onclick="delSub('${s.id}')"><i class="ti ti-trash"></i></button></td></tr>`;
  }).join('');
}
async function delSub(id){
  if(!confirm('Delete subject?')) return;
  await _apiCall(`/subjects/${id}`, 'DELETE');
  await loadSubjects();
  renderSub();
  toast('Subject deleted');
}
async function saveSubj(){
  const name=document.getElementById('sbf-name').value.trim();
  if(!name){toast('Enter subject name','e');return;}
  const payload={
    name,
    code:document.getElementById('sbf-code').value.trim(),
    dept:document.getElementById('sbf-dept').value,
    teacherId:document.getElementById('sbf-tch').value || undefined,
    credits:parseInt(document.getElementById('sbf-cr').value)||3,
  };
  const classesText=document.getElementById('sbf-cls').value.trim();
  if(classesText){
    payload.classIds = classesText.split(',').map(v=>v.trim()).filter(Boolean).map(label=>{
      const match = DB.classes.find(c=>`${c.name}-${c.section}`===label || c.name===label || `${c.name} ${c.section}`===label);
      return match ? (match.id || match._id) : null;
    }).filter(Boolean);
  }
  const result = await _apiCall('/subjects', 'POST', payload);
  if(result){
    await loadSubjects();
    renderSub();
    closeMod('mod-subject');
    toast('Subject added');
  }
}

// ══ SCHEDULE ══
function renderSched(){
  const s=document.getElementById('sched-cls');
  s.innerHTML = '<option value="">Select Class</option>' + DB.classes.map(c=>`<option value="${c.id}">${c.name}-${c.section}${c.institutionType ? ` · ${c.institutionType}` : ''}</option>`).join('');
  loadSched('');
}
async function loadSched(classId){
  const selection = classId || document.getElementById('sched-cls')?.value || '';
  if(selection){
    const data = await _apiCall(`/timetables?classId=${selection}`);
    DB.timetables = Array.isArray(data) ? data.map(t=>normalizeTimetable(t)) : [];
  } else {
    DB.timetables = [];
  }
  const days = ['Mon','Tue','Wed','Thu','Fri','Sat'];
  const slots = [1,2,3,4,5,6,7,8];
  const grid = document.getElementById('sched-grid');
  if(!grid) return;
  if(!selection){
    grid.innerHTML = `<div class="empty" style="grid-column:1/-1"><i class="ti ti-calendar"></i><p>Select a class to view the timetable</p></div>`;
    return;
  }
  const timetable = DB.timetables.filter(entry => {
    const classIdValue = entry.classId && typeof entry.classId === 'object' ? (entry.classId._id || entry.classId.id) : entry.classId;
    return classIdValue === selection;
  });
  const rows = slots.map(slot => {
    return `<div style="display:grid;grid-template-columns:76px repeat(6,1fr);gap:7px;margin-bottom:7px"><div style="display:flex;align-items:center;font-size:10.5px;color:var(--w40);font-weight:500">Slot ${slot}</div>${days.map((day,di)=>{
      const entry = timetable.find(e => e.dayOfWeek === di+1 && e.slot === slot);
      if(!entry) return `<div style="background:var(--w04);border-radius:7px;min-height:72px"></div>`;
      const subjectName = entry.subjectId && typeof entry.subjectId === 'object' ? entry.subjectId.name : '';
      const teacherName = entry.teacherId && typeof entry.teacherId === 'object' ? `${entry.teacherId.fname || ''} ${entry.teacherId.lname || ''}`.trim() : (entry.teacherId ? tchName(entry.teacherId) : '—');
      const room = entry.room ? `Room ${entry.room}` : '';
      const periodName = entry.periodName ? `<div style="font-size:9.5px;color:var(--gold);margin-top:4px">${entry.periodName}</div>` : '';
      const timeLabel = entry.startTime && entry.endTime ? `<div style="font-size:9.5px;color:var(--w40);margin-top:3px">${entry.startTime}-${entry.endTime}</div>` : '';
      const sessionTag = entry.sessionType && entry.sessionType !== 'Regular' ? `<div style="font-size:8.7px;color:var(--blue);margin-top:3px">${entry.sessionType}</div>` : '';
      const label = entry.isBreak ? 'Break' : (subjectName || 'Free');
      return `<div style="background:var(--navy3);border-radius:7px;padding:10px;min-height:72px"><div style="font-size:11.5px;font-weight:700">${label}</div>${periodName}${timeLabel}${sessionTag}<div style="font-size:10px;color:var(--w40);margin-top:4px">${teacherName}</div><div style="font-size:10px;color:var(--w40);margin-top:2px">${room}</div></div>`;
    }).join('')}</div>`;
  }).join('');
  grid.innerHTML = rows;
}

// ══ ATTENDANCE ══
const ATT_REASON_OPTIONS = ['None','Sick','Leave','Remote','Personal','Other'];
const ATT_STATUS_OPTIONS = [
  { value: 'P', label: 'Present' },
  { value: 'A', label: 'Absent' },
  { value: 'L', label: 'Late' },
  { value: 'E', label: 'Excused' },
  { value: 'H', label: 'Half Day' },
  { value: 'O', label: 'Holiday' }
];
function renderAttPage(){
  document.getElementById('att-date').value=_today();
  renderAttTeacherOptions();
  updateAttClassOptions();
  loadAttendanceTemplates().then(renderAttTemplates).catch(() => renderAttTemplates());
  loadAtt();
}

function renderAttTeacherOptions(){
  const tch = document.getElementById('att-tch');
  if(!tch) return;
  tch.innerHTML = '<option value="">All Teachers</option>' +
    DB.teachers.map(t => `<option value="${t._id}">${t.fname} ${t.lname}</option>`).join('');
}

function updateAttClassOptions(){
  const teacherId = document.getElementById('att-tch').value;
  const clsSel = document.getElementById('att-cls');
  const options = (teacherId ? DB.classes.filter(c=>c.classTeacher===teacherId) : DB.classes)
    .map(c=>`<option value="${c.id}">${c.name}-${c.section}</option>`).join('');
  clsSel.innerHTML = '<option value="">Select Class</option>' + options;
  const current = document.getElementById('att-cls').value;
  if(!DB.classes.some(c=>c.id===current && (!teacherId || c.classTeacher===teacherId))) {
    if(teacherId){
      const filtered = DB.classes.filter(c=>c.classTeacher===teacherId);
      clsSel.value = filtered.length===1 ? filtered[0].id : '';
    } else {
      clsSel.value = '';
    }
  }
}

function renderAttTemplates(){
  const tpl = document.getElementById('att-template');
  if(!tpl) return;
  tpl.innerHTML = '<option value="">Load class template</option>' +
    DB.attendanceTemplates.map(t => {
      const id = t.id || t._id;
      const cls = DB.classes.find(c=>c.id===t.classId);
      const label = cls ? `${t.name} (${cls.name}-${cls.section})` : t.name;
      return `<option value="${id}">${label}</option>`;
    }).join('');
}

async function saveAttTemplate(){
  const classId = document.getElementById('att-cls').value;
  if(!classId){
    toast('Select a class before saving a template','e');
    return;
  }
  const name = prompt('Name this class attendance template');
  if(!name) return;

  const rows = Array.from(document.querySelectorAll('#att-tbody tr'));
  if(!rows.length){
    toast('No attendance rows available to save','e');
    return;
  }

  const entries = rows.map(row => {
    const studentId = row.dataset.student;
    const status = row.dataset.status || 'P';
    const reasonSel = row.querySelector('.att-reason');
    const remarksInput = row.querySelector('.att-remark');
    return {
      studentId,
      status,
      reason: reasonSel ? reasonSel.value || 'None' : 'None',
      remarks: remarksInput ? remarksInput.value || '' : ''
    };
  });

  try {
    const payload = { name, classId, entries };
    const result = await _apiCall('/attendance/templates', 'POST', payload);
    if (!result) return;
    if (result._id) result.id = result._id;
    DB.attendanceTemplates.unshift(result);
    renderAttTemplates();
    document.getElementById('att-template').value = result.id;
    toast('Template saved');
  } catch(err) {
    toast('Failed to save template: ' + (err.message || 'Unknown error'), 'e');
  }
}

function selectAttTemplate(templateId){
  if(!templateId) return;
  const template = DB.attendanceTemplates.find(t=> (t.id || t._id) === templateId);
  if(!template) return;
  document.getElementById('att-cls').value = template.classId;
  loadAtt(template.entries);
}

async function loadAtt(templateEntries){
  let date=document.getElementById('att-date').value;
  const cls=document.getElementById('att-cls').value;
  const tb=document.getElementById('att-tbody');
  const reportContainer = document.getElementById('att-report-container');
  if (reportContainer) reportContainer.innerHTML = '';
  
  if(!date){
    document.getElementById('att-date').value = _today();
    date = _today();
  }

  if(!cls){
    tb.innerHTML=`<tr><td colspan="5"><div class="empty"><i class="ti ti-clipboard-check"></i><p>Select a class to mark attendance</p></div></td></tr>`;
    return;
  }
  
  const stus=DB.students.filter(s=>s.classId===cls);
  if(!stus.length){
    tb.innerHTML=`<tr><td colspan="5"><div class="empty"><i class="ti ti-users"></i><p>No students found for this class</p></div></td></tr>`;
    return;
  }
  
  const records = await _apiCall(`/attendance?date=${date}&classId=${cls}`);
  const attMap = {};
  if(Array.isArray(records)) {
    records.forEach(r => { attMap[r.studentId] = r; });
  }

  if (Array.isArray(templateEntries) && templateEntries.length) {
    templateEntries.forEach(entry => {
      const studentId = entry.studentId && typeof entry.studentId === 'object' ? (entry.studentId._id || entry.studentId.id) : entry.studentId;
      if (!studentId || attMap[studentId]) return;
      attMap[studentId] = {
        studentId,
        status: entry.status || 'P',
        reason: entry.reason || 'None',
        remarks: entry.remarks || ''
      };
    });
  }

  DB.attendance[date] = stus.reduce((acc, s) => {
    acc[s._id] = attMap[s._id]?.status || 'P';
    return acc;
  }, {});
  
  tb.innerHTML=stus.map((s,i)=>{
    const rec = attMap[s._id] || {};
    const status = rec.status || 'P';
    const reason = rec.reason || 'None';
    const showReason = !['P', 'O'].includes(status);
    return `<tr data-student="${s._id}" data-status="${status}">
      <td><select class="att-status fc2" style="min-width:118px;height:32px" onchange="updateAttendanceStatus('${s._id}','${date}',this)">${ATT_STATUS_OPTIONS.map(opt=>`<option value="${opt.value}" ${opt.value===status?'selected':''}>${opt.label}</option>`).join('')}</select></td>
      <td><div class="fc">${avHTML(s.fname+' '+s.lname,i)}<span style="font-weight:500">${s.fname} ${s.lname}</span></div></td>
      <td style="color:var(--gold)">${s.roll}</td>
      <td><select class="att-reason fc2" style="max-width:150px;height:32px;display:${showReason?'block':'none'}" onchange="updateAttReason('${s._id}','${date}',this)">${ATT_REASON_OPTIONS.map(r=>`<option value="${r}" ${r===reason?'selected':''}>${r}</option>`).join('')}</select></td>
      <td><input type="text" class="att-remark fc2" style="max-width:190px;height:29px" placeholder="Remark…" value="${rec.remarks || ''}"></td>
    </tr>`;
  }).join('');
}

async function updateAttendanceStatus(sid, date, el){
  const row = el.closest('tr');
  const classId = document.getElementById('att-cls').value;
  const status = el.value;
  const reasonEl = row.querySelector('.att-reason');
  const showReason = !['P', 'O'].includes(status);
  reasonEl.style.display = showReason ? 'block' : 'none';
  if(!showReason) reasonEl.value = 'None';
  const remarks = row.querySelector('.att-remark').value;
  const reason = showReason ? (reasonEl.value || 'None') : 'None';
  const result = await _apiCall('/attendance', 'POST', {date, classId, studentId: sid, status, remarks, reason});
  if(result){
    row.dataset.status = status;
    DB.attendance[date] = DB.attendance[date] || {};
    DB.attendance[date][sid] = status;
  }
}

async function updateAttReason(sid, date, el){
  const row = el.closest('tr');
  const classId = document.getElementById('att-cls').value;
  const status = row.dataset.status || 'P';
  const remarks = row.querySelector('.att-remark').value;
  const reason = el.value;
  await _apiCall('/attendance', 'POST', {date, classId, studentId: sid, status, remarks, reason});
}

async function saveAtt(){
  const date = document.getElementById('att-date').value;
  const classId = document.getElementById('att-cls').value;
  
  if(!classId) {
    toast('Select a class','e');
    return;
  }
  
  const absences = Array.from(document.querySelectorAll('#att-tbody tr')).map(row => {
    const studentId = row.dataset.student;
    const status = row.querySelector('.att-status')?.value || 'P';
    const reasonEl = row.querySelector('.att-reason');
    const reason = !['P', 'O'].includes(status) ? (reasonEl?.value || 'None') : 'None';
    const remarks = row.querySelector('.att-remark').value || '';
    return { studentId, status, reason, remarks };
  });
  
  if(!absences.length) {
    toast('No attendance data to save','e');
    return;
  }
  
  try {
    const result = await _apiCall('/attendance/bulk', 'POST', {date, classId, absences});
    if(result) {
      toast(`Attendance saved for ${absences.length} students`);
      loadAtt();
    }
  } catch(err) {
    toast('Error saving attendance: ' + (err.message || 'Unknown error'), 'e');
  }
}

async function loadClassAttendanceReport(){
  const classId = document.getElementById('att-cls').value;
  const startDate = document.getElementById('att-report-start').value;
  const endDate = document.getElementById('att-report-end').value;
  const container = document.getElementById('att-report-container');
  if(!container) return;
  if(!classId){
    toast('Select a class to generate report','e');
    return;
  }
  const qs = new URLSearchParams();
  qs.set('classId', classId);
  if(startDate) qs.set('startDate', startDate);
  if(endDate) qs.set('endDate', endDate);

  const data = await _apiCall(`/attendance/classes/report?${qs.toString()}`);
  if(!data) return;

  const studentRows = Array.isArray(data.studentSummaries) && data.studentSummaries.length
    ? data.studentSummaries.map(s => `<tr><td>${s.roll || '—'}</td><td>${s.name || 'Unknown'}</td><td>${s.total}</td><td>${s.present}</td><td>${s.absent}</td><td>${s.late}</td><td>${s.excused || 0}</td><td>${s.halfDay || 0}</td><td>${s.holiday || 0}</td><td>${s.attendanceRatePercent}%</td></tr>`).join('')
    : `<tr><td colspan="10"><div class="empty"><p>No student attendance records found</p></div></td></tr>`;

  const dailyRows = data.dailyTotals && Object.keys(data.dailyTotals).length
    ? Object.entries(data.dailyTotals).map(([date, totals]) => `<tr><td>${date}</td><td>${totals.total}</td><td>${totals.present}</td><td>${totals.absent}</td><td>${totals.late}</td><td>${totals.excused || 0}</td><td>${totals.halfDay || 0}</td><td>${totals.holiday || 0}</td></tr>`).join('')
    : `<tr><td colspan="8"><div class="empty"><p>No daily attendance data available</p></div></td></tr>`;

  container.innerHTML = `
    <div style="display:grid;gap:14px;margin-top:18px;">
      <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:12px;">
        <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Total Records</div><div style="font-size:24px;font-weight:700">${data.totalRecords || 0}</div></div>
        <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Present</div><div style="font-size:24px;font-weight:700">${data.present || 0}</div></div>
        <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Absent</div><div style="font-size:24px;font-weight:700">${data.absent || 0}</div></div>
        <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Late</div><div style="font-size:24px;font-weight:700">${data.late || 0}</div></div>
        <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Excused</div><div style="font-size:24px;font-weight:700">${data.excused || 0}</div></div>
        <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Rate</div><div style="font-size:24px;font-weight:700">${data.attendanceRatePercent || 0}%</div></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
        <div style="background:var(--navy3);border-radius:12px;padding:14px;overflow:auto;max-height:280px;">
          <div style="font-size:12px;color:var(--w40);letter-spacing:1px;margin-bottom:10px">Class Student Summary</div>
          <table class="dt" style="width:100%"><thead><tr><th>Roll</th><th>Student</th><th>Total</th><th>P</th><th>A</th><th>L</th><th>E</th><th>H</th><th>O</th><th>Rate</th></tr></thead><tbody>${studentRows}</tbody></table>
        </div>
        <div style="background:var(--navy3);border-radius:12px;padding:14px;overflow:auto;max-height:280px;">
          <div style="font-size:12px;color:var(--w40);letter-spacing:1px;margin-bottom:10px">Daily Attendance Totals</div>
          <table class="dt" style="width:100%"><thead><tr><th>Date</th><th>Total</th><th>P</th><th>A</th><th>L</th><th>E</th><th>H</th><th>O</th></tr></thead><tbody>${dailyRows}</tbody></table>
        </div>
      </div>
    </div>
  `;
}

// ══ GRADES ══
function renderGrd(){
  const s=document.getElementById('grd-cls');s.innerHTML='<option value="">Select Class</option>'+DB.classes.map(c=>`<option value="${c.id}">${c.name}-${c.section}</option>`).join('');
  loadGrades();
}
async function loadGrades(){
  const cls=document.getElementById('grd-cls').value;const tb=document.getElementById('grd-tbody');const hd=document.getElementById('grd-head');
  if(!cls){tb.innerHTML=`<tr><td colspan="2"><div class="empty"><i class="ti ti-award"></i><p>Select a class</p></div></td></tr>`;return;}
  try{
    const grades = await _apiCall(`/grades?classId=${cls}`);
    if(Array.isArray(grades)){
      DB.grades = [...grades];
    }
    if(grades && grades.length){
      const subs=[...new Set(grades.map(g=>g.subject))];
      const stus=DB.students.filter(s=>s.classId===cls);
      hd.innerHTML=`<tr><th>Student</th><th>Roll</th>${subs.map(s=>`<th>${s}</th>`).join('')}<th>Avg</th></tr>`;
      tb.innerHTML=stus.map((s,i)=>{const mks=subs.map(sub=>{const g=grades.find(gr=>(gr.studentId===s._id||gr.studentId===s.id)&&gr.subject===sub);return g?Math.round((g.marks/g.total)*100):null;});const vld=mks.filter(m=>m!==null);const avg=vld.length?Math.round(vld.reduce((a,b)=>a+b,0)/vld.length):null;return`<tr><td><div class="fc">${avHTML(s.fname+' '+s.lname,i)}<span style="font-weight:500">${s.fname} ${s.lname}</span></div></td><td style="color:var(--gold)">${s.roll}</td>${mks.map(m=>m!==null?`<td><span class="g${grade(m)}" style="font-weight:700">${grade(m)}</span><span style="font-size:10px;color:var(--w40);margin-left:3px">${m}%</span></td>`:`<td style="color:var(--w40)">—</td>`).join('')}<td>${avg!==null?`<span class="g${grade(avg)}" style="font-weight:800;font-size:14px">${grade(avg)}</span><span style="font-size:10px;color:var(--w40);margin-left:3px">${avg}%</span>`:'—'}</td></tr>`;}).join('');
    }else{
      tb.innerHTML=`<tr><td colspan="2"><div class="empty"><p>No grades recorded yet</p></div></td></tr>`;
    }
  }catch(err){
    console.error('loadGrades error', err);
    tb.innerHTML=`<tr><td colspan="2"><div class="empty"><p>Error loading grades</p></div></td></tr>`;
  }
}
async function saveGrd(){
  const sid=document.getElementById('gf-stu').value;const sub=document.getElementById('gf-sub').value;const mks=parseFloat(document.getElementById('gf-mks').value);const tot=parseFloat(document.getElementById('gf-tot').value)||100;if(!sid||!sub||isNaN(mks)){toast('Fill all fields','e');return;}const payload={subject:sub,marks:mks,total:tot,type:document.getElementById('gf-type').value,term:document.getElementById('gf-term').value};const result=await _apiCall(`/grades/student/${sid}`,'POST',payload);if(result){result.id=result._id;result.studentId=sid;DB.grades.push(result);closeMod('mod-grade');loadGrades();toast('Grade saved');}
}

// ══ FINANCE ══
async function renderFin(){
  let invoices = [];
  let payments = [];
  try {
    [invoices, payments] = await Promise.all([
      _apiCall('/fees/invoices'),
      _apiCall('/fees/payments')
    ]);
  } catch (err) {
    console.error('renderFin fetch error', err);
  }

  const invoiceTotals = Object.create(null);
  const paymentTotals = Object.create(null);
  if (Array.isArray(invoices)) {
    DB.invoices = invoices;
    invoices.forEach(inv => {
      const sid = inv.studentId && typeof inv.studentId === 'object'
        ? (inv.studentId._id || inv.studentId.id || '')
        : (inv.studentId || '');
      if (!sid) return;
      invoiceTotals[sid] = (invoiceTotals[sid] || 0) + (inv.amountDue || 0);
    });
  }
  if (Array.isArray(payments)) {
    DB.payments = payments;
    payments.forEach(pay => {
      const sid = pay.studentId && typeof pay.studentId === 'object'
        ? (pay.studentId._id || pay.studentId.id || '')
        : (pay.studentId || '');
      if (!sid) return;
      paymentTotals[sid] = (paymentTotals[sid] || 0) + (pay.amount || 0);
    });
  }

  const defaultTotal = DB.students.reduce((s,x)=>s+(x.fee||0),0);
  const defaultPaid = DB.students.reduce((s,x)=>s+(x.paid||0),0);
  const tot = Array.isArray(invoices) ? Object.values(invoiceTotals).reduce((s,x)=>s+x,0) : defaultTotal;
  const col = Array.isArray(payments) ? Object.values(paymentTotals).reduce((s,x)=>s+x,0) : defaultPaid;
  const classSummary = Object.create(null);
  DB.students.forEach(s => {
    const sid = s._id || s.id;
    const due = invoiceTotals[sid] != null ? invoiceTotals[sid] : (s.fee || 0);
    const paid = paymentTotals[sid] != null ? paymentTotals[sid] : (s.paid || 0);
    const cls = getCls(s.classId);
    const classKey = cls ? (cls._id || cls.id || `${cls.name}-${cls.section || ''}`) : (s.classId || 'unassigned');
    const label = cls ? `${cls.name}${cls.section ? `-${cls.section}` : ''}` : 'Unassigned';
    if (!classSummary[classKey]) {
      classSummary[classKey] = { label, students: 0, expected: 0, collected: 0, pending: 0 };
    }
    classSummary[classKey].students += 1;
    classSummary[classKey].expected += due;
    classSummary[classKey].collected += paid;
    classSummary[classKey].pending += Math.max(due - paid, 0);
  });
  const classSelect = document.getElementById('fin-class-select');
  if (classSelect) {
    const classOptions = Object.values(classSummary)
      .sort((a, b) => a.label.localeCompare(b.label))
      .map(item => `<option value="${item.label}">${item.label}</option>`)
      .join('');
    classSelect.innerHTML = `<option value="">All classes</option>${classOptions}`;
  }
  const classSummaryHtml = Object.values(classSummary)
    .sort((a, b) => a.label.localeCompare(b.label))
    .map(item => `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;padding:10px;border:1px solid var(--w10);border-radius:10px;background:var(--navy3)">
        <div>
          <div style="font-size:11px;color:var(--w40);margin-bottom:4px">Class</div>
          <div style="font-weight:700">${item.label}</div>
        </div>
        <div>
          <div style="font-size:11px;color:var(--w40);margin-bottom:4px">Students</div>
          <div style="font-weight:700">${item.students}</div>
        </div>
        <div>
          <div style="font-size:11px;color:var(--w40);margin-bottom:4px">Expected</div>
          <div style="font-weight:700">${item.expected.toLocaleString()}</div>
        </div>
        <div>
          <div style="font-size:11px;color:var(--w40);margin-bottom:4px">Collected</div>
          <div style="font-weight:700;color:var(--green)">${item.collected.toLocaleString()}</div>
        </div>
        <div>
          <div style="font-size:11px;color:var(--w40);margin-bottom:4px">Pending</div>
          <div style="font-weight:700;color:${item.pending>0?'var(--red)':'var(--green)'}">${item.pending.toLocaleString()}</div>
        </div>
      </div>
    `).join('');
  const bodyRows = DB.students.map((s,i)=>{
    const sid = s._id||s.id;
    const due = invoiceTotals[sid] != null ? invoiceTotals[sid] : (s.fee||0);
    const paid = paymentTotals[sid] != null ? paymentTotals[sid] : (s.paid||0);
    const bal = due - paid;
    const st = bal === 0 ? 'Paid' : paid === 0 ? 'Unpaid' : 'Partial';
    const c = getCls(s.classId);
    return `<tr><td><div class="fc">${avHTML(s.fname+' '+s.lname,i)}<span style="font-weight:500">${s.fname} ${s.lname}</span></div></td><td>${c?c.name+'-'+c.section:'—'}</td><td>${due.toLocaleString()}</td><td style="color:var(--green)">${paid.toLocaleString()}</td><td style="color:${bal>0?'var(--red)':'var(--green)'}">${bal.toLocaleString()}</td><td style="font-size:11.5px;color:var(--w40)">Jun 30, 2025</td><td><span class="badge ${st==='Paid'?'bg':st==='Unpaid'?'br':'bo'}">${st}</span></td><td>${bal>0?`<button class="btn btn-p btn-sm" onclick="payAnnualFee('${s._id||s.id}')"><i class="ti ti-cash"></i>Pay Annual</button>`:`<span class="badge bg">Paid</span>`}</td></tr>`;
  }).join('');

  document.getElementById('fin-col').textContent=col.toLocaleString();
  document.getElementById('fin-pen').textContent=Math.max(tot-col,0).toLocaleString();
  document.getElementById('fin-tot').textContent=tot.toLocaleString();
  const classSummaryHost = document.getElementById('fin-class-summary');
  if (classSummaryHost) {
    const selectedClass = document.getElementById('fin-class-select')?.value || '';
    const filteredSummaryHtml = selectedClass
      ? classSummaryHtml.split('</div>').filter(html => html.includes(selectedClass)).map(html => html + '</div>').join('')
      : classSummaryHtml;
    classSummaryHost.innerHTML = filteredSummaryHtml || '<div style="padding:10px;border:1px dashed var(--w10);border-radius:10px;color:var(--w40)">No class fee data yet.</div>';
  }
  document.getElementById('fin-tbody').innerHTML=bodyRows;
  if (typeof loadFinanceTotals === 'function') loadFinanceTotals();
}
function renderFinanceClassDetails(){
  const classSelect = document.getElementById('fin-class-select');
  const classSummaryHost = document.getElementById('fin-class-summary');
  if (!classSummaryHost || !classSelect) return;
  const selectedClass = classSelect.value || '';
  const cards = classSummaryHost.children;
  Array.from(cards).forEach(card => {
    const text = card.textContent || '';
    card.style.display = selectedClass && !text.includes(selectedClass) ? 'none' : 'grid';
  });
}
function qPay(sid){const sel=document.getElementById('pf-stu');sel.innerHTML='<option value="">Select Student</option>'+DB.students.map(s=>`<option value="${s.id}" ${s.id===sid?'selected':''}>${s.fname} ${s.lname} (${s.roll})</option>`).join('');document.getElementById('pf-date').value=_today();['pf-amt','pf-rec','pf-rem'].forEach(id=>document.getElementById(id).value='');document.getElementById('mod-payment').classList.add('open');}
async function savePay(){
  const sid=document.getElementById('pf-stu').value;
  const amt=parseFloat(document.getElementById('pf-amt').value)||0;
  if(!sid||!amt){toast('Fill required fields','e');return;}
  const method=document.getElementById('pf-mth').value;
  const receipt=document.getElementById('pf-rec').value.trim();
  const student=DB.students.find(s=>s._id===sid||s.id===sid);
  if(!student){toast('Student not found','e');return;}

  const invoicePayload={
    studentId: student._id||student.id,
    amountDue: amt,
    items:[{name:'Manual fee payment',amount:amt}],
    dueDate:_today()
  };
  const invoice = await _apiCall('/fees/invoices','POST',invoicePayload);
  if(!invoice) return;

  const paymentPayload={
    invoiceId: invoice._id,
    amount: amt,
    method,
    gatewayRef: receipt
  };
  const result = await _apiCall('/fees/payments','POST', paymentPayload);
  if(!result || !result.payment) return;

  closeMod('mod-payment');
  if(typeof loadStudents==='function') await loadStudents();
  renderFin();
  if(typeof loadFinanceTotals==='function') loadFinanceTotals();
  if(typeof renderDash==='function') renderDash();
  toast('Payment recorded');
}

// ══ ANNOUNCEMENTS ══
function renderAnn(){
  document.getElementById('ann-cnt').textContent=DB.announcements.length;
  const list=document.getElementById('ann-list');
  if(!DB.announcements.length){list.innerHTML=`<div class="empty"><i class="ti ti-speakerphone"></i><p>No announcements</p></div>`;return;}
  const ico={General:'ti-bell',Academic:'ti-book',Event:'ti-calendar-event',Holiday:'ti-beach',Exam:'ti-file-text',Sports:'ti-trophy'};
  list.innerHTML=DB.announcements.slice().reverse().map(a=>`<div class="card" style="margin-bottom:10px"><div style="display:flex;gap:12px"><div class="ann-ico" style="background:var(--gold-dim)"><i class="ti ${ico[a.cat]||'ti-bell'}" style="color:var(--gold)"></i></div><div style="flex:1"><div style="display:flex;align-items:center;gap:7px;margin-bottom:5px;flex-wrap:wrap"><div style="font-family:'Syne',sans-serif;font-size:14px;font-weight:700">${a.title}</div><span class="badge ${a.priority==='Urgent'?'br':a.priority==='High'?'bo':'bb'}">${a.priority}</span><span class="badge bgold">${a.cat}</span></div><div style="font-size:12.5px;color:var(--w70);line-height:1.65;margin-bottom:9px">${a.msg}</div><div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:10.5px;color:var(--w40)">By ${a.author} · ${a.date}</div><button class="btn btn-d btn-sm" onclick="delAnn('${a.id}')"><i class="ti ti-trash"></i></button></div></div></div></div>`).join('');
}
function saveAnn(){const ttl=document.getElementById('af-ttl').value.trim();const msg=document.getElementById('af-msg').value.trim();if(!ttl||!msg){toast('Fill required fields','e');return;}DB.announcements.push({id:uid(),title:ttl,cat:document.getElementById('af-cat').value,priority:document.getElementById('af-pri').value,msg,date:_today(),author:'Admin'});_save();closeMod('mod-ann');renderAnn();toast('Announcement published');}
function delAnn(id){if(!confirm('Delete announcement?'))return;DB.announcements=DB.announcements.filter(a=>a.id!==id);_save();renderAnn();}

// ══ LIBRARY ══
function renderLib(list){
  if(!list)list=DB.library;
  const tb=document.getElementById('lib-tbody');
  if(!list.length){tb.innerHTML=`<tr><td colspan="7"><div class="empty"><i class="ti ti-library"></i><p>No books</p></div></td></tr>`;return;}
  const cc={Science:'bb',Mathematics:'bgold',Literature:'bg',History:'bo',Reference:'bp'};
  tb.innerHTML=list.map(b=>`<tr><td style="font-weight:500">${b.title}</td><td style="font-size:11px;color:var(--w40)">${b.isbn}</td><td>${b.author}</td><td><span class="badge ${cc[b.cat]||'bb'}">${b.cat}</span></td><td style="text-align:center">${b.copies}</td><td style="text-align:center"><span style="color:${b.available>0?'var(--green)':'var(--red)'};font-weight:600">${b.available}</span></td><td><div style="display:flex;gap:4px"><button class="btn btn-g btn-sm" onclick="issueBook('${b.id}')"><i class="ti ti-book-upload"></i>Issue</button><button class="btn btn-g btn-sm" onclick="returnBook('${b.id}')"><i class="ti ti-book-download"></i>Return</button><button class="btn btn-d btn-sm" onclick="delBook('${b.id}')"><i class="ti ti-trash"></i></button></div></td></tr>`).join('');
}
function filterBooks(v){renderLib(DB.library.filter(b=>`${b.title} ${b.author}`.toLowerCase().includes(v.toLowerCase())));}
function filterBooksCat(v){renderLib(v?DB.library.filter(b=>b.cat===v):DB.library);}
function issueBook(id){const i=DB.library.findIndex(b=>b.id===id);if(DB.library[i].available>0){DB.library[i].available--;_save();renderLib();toast('Book issued');}else toast('No copies available','e');}
function delBook(id){DB.library=DB.library.filter(b=>b.id!==id);_save();renderLib();}
function saveBook(){const ttl=document.getElementById('bf-ttl').value.trim();if(!ttl){toast('Enter title','e');return;}const c=parseInt(document.getElementById('bf-cop').value)||1;DB.library.push({id:uid(),title:ttl,isbn:document.getElementById('bf-isbn').value,author:document.getElementById('bf-auth').value,cat:document.getElementById('bf-cat').value,copies:c,available:c,publisher:document.getElementById('bf-pub').value});_save();closeMod('mod-book');renderLib();toast('Book added');}

// ══ SETTINGS ══
function saveCfg(){DB.settings={name:document.getElementById('cfg-name').value,principal:document.getElementById('cfg-princ').value,phone:document.getElementById('cfg-phone').value,address:document.getElementById('cfg-addr').value};_save();toast('Settings saved');}

// ═══════════════════════════════════════════════════
//  EXAM MAKER
// ═══════════════════════════════════════════════════
let BANKS = { easy:null, medium:null, hard:null };
let SELECTED = {};        // { qid: marks }
let CUR_LV = 'easy';
let CUR_QT = 'mcq';

// ── Load a question bank JSON ──
// ── Load class-specific JSON file ──
async function loadClassQuestions(classId){
  const cls=getCls(classId);
  if(!cls) return;

  try{
    // Fetch questions from backend for this class
    const qs = new URLSearchParams();
    qs.set('classId', classId);
    const data = await _apiCall(`/questions?${qs.toString()}`);

    if(!Array.isArray(data) || data.length===0){
      toast(`No questions found on server for ${cls.name}-${cls.section}`,'w');
      autoLoadSampleAndSelect(classId);
      return;
    }

    // Group into BANKS by difficulty and type
    const allByLevel = { easy:{mcq:[],short:[],long:[]}, medium:{mcq:[],short:[],long:[]}, hard:{mcq:[],short:[],long:[]} };
    data.forEach(q=>{
      const lvl = (q.difficulty||'easy').toString().toLowerCase();
      const typ = (q.type||'mcq').toString().toLowerCase();
      if(!allByLevel[lvl]) allByLevel[lvl] = { mcq:[], short:[], long:[] };
      if(!allByLevel[lvl][typ]) allByLevel[lvl][typ] = [];
      allByLevel[lvl][typ].push(q);
    });

    BANKS = { easy:null, medium:null, hard:null };
    Object.entries(allByLevel).forEach(([level,types])=>{
      BANKS[level] = { level, questions: types };
    });

    // Set sane defaults and auto-select
    document.getElementById('em-mcq-cnt').value=5;
    document.getElementById('em-sq-cnt').value=3;
    document.getElementById('em-lq-cnt').value=2;
    autoSelectQuestions();
    toast(`✓ Loaded ${data.length} questions for ${cls.name}-${cls.section}`);

  }catch(err){
    console.error('loadClassQuestions error', err);
    toast('Error loading questions from server, using sample','w');
    autoLoadSampleAndSelect(classId);
  }
}

// ── Load sample questions and auto-select ──
function autoLoadSampleAndSelect(classId){
  loadSampleQuestionsForClass(classId);
  
  // Set default counts
  document.getElementById('em-mcq-cnt').value=5;
  document.getElementById('em-sq-cnt').value=3;
  document.getElementById('em-lq-cnt').value=2;
  
  // Auto-select immediately
  console.log('Auto-selecting from sample data...');
  autoSelectQuestions();
}

// ── Load sample questions for class ──
function loadSampleQuestionsForClass(classId){
  BANKS.easy={level:'easy',questions:{
    mcq:[
      {id:'e1',subject:'Mathematics',topic:'Arithmetic',question:'What is 12 + 8?',options:['18','20','22','24'],answer:'20',marks:1},
      {id:'e2',subject:'Science',topic:'Solar System',question:'Which planet is closest to the Sun?',options:['Venus','Earth','Mercury','Mars'],answer:'Mercury',marks:1},
      {id:'e3',subject:'English',topic:'Grammar',question:'Which word is a noun?',options:['Run','Quickly','Beautiful','School'],answer:'School',marks:1},
      {id:'e4',subject:'Mathematics',topic:'Fractions',question:'What is ½ + ¼?',options:['1/6','2/6','3/4','2/4'],answer:'3/4',marks:1},
      {id:'e5',subject:'Science',topic:'Physics',question:'Unit of electric current?',options:['Volt','Watt','Ampere','Ohm'],answer:'Ampere',marks:1},
      {id:'e6',subject:'Geography',topic:'Capitals',question:'Capital of France?',options:['Berlin','Madrid','Rome','Paris'],answer:'Paris',marks:1},
    ],
    short:[
      {id:'es1',subject:'Science',topic:'Biology',question:'What is photosynthesis? Where does it take place?',answer:'Photosynthesis converts sunlight, water and CO₂ into glucose and oxygen. It occurs in chloroplasts of plant cells.',marks:3,wordLimit:50},
      {id:'es2',subject:'English',topic:'Grammar',question:'What is a verb? Give three examples.',answer:'A verb expresses an action or state. Examples: run, eat, sleep.',marks:3,wordLimit:40},
      {id:'es3',subject:'Geography',topic:'Oceans',question:'Name the five oceans of the world.',answer:'Pacific, Atlantic, Indian, Southern, Arctic.',marks:3,wordLimit:30},
    ],
    long:[
      {id:'el1',subject:'Science',topic:'Solar System',question:'Describe the solar system. Name all eight planets in order from the Sun and briefly describe each.',answer:'Mercury – smallest. Venus – hottest. Earth – life. Mars – red planet. Jupiter – largest. Saturn – rings. Uranus – sideways rotation. Neptune – farthest.',marks:10,wordLimit:200},
      {id:'el2',subject:'English',topic:'Creative Writing',question:'Write a short story (min 150 words) about a student who discovers a hidden library in their school.',answer:'Creative story with clear beginning, middle and end.',marks:10,wordLimit:200},
    ]
  }};
  BANKS.medium={level:'medium',questions:{
    mcq:[
      {id:'m1',subject:'Mathematics',topic:'Algebra',question:'Solve: 3x + 12 = 33',options:['5','7','9','11'],answer:'7',marks:2},
      {id:'m2',subject:'Science',topic:'Biology',question:'Powerhouse of the cell?',options:['Nucleus','Ribosome','Mitochondria','Membrane'],answer:'Mitochondria',marks:2},
      {id:'m3',subject:'English',topic:'Literature',question:"Author of 'Romeo and Juliet'?",options:['Dickens','Shakespeare','Austen','Twain'],answer:'Shakespeare',marks:2},
      {id:'m4',subject:'Computer Science',topic:'Basics',question:'CPU stands for?',options:['Central Processing Unit','Computer Personal Unit','Core Processing Utility','Central Program Unit'],answer:'Central Processing Unit',marks:2},
      {id:'m5',subject:'History',topic:'Modern',question:'Berlin Wall fell in?',options:['1987','1988','1989','1990'],answer:'1989',marks:2},
      {id:'m6',subject:'Mathematics',topic:'Percentages',question:'15% of 240?',options:['30','36','40','45'],answer:'36',marks:2},
    ],
    short:[
      {id:'ms1',subject:'Mathematics',topic:'Algebra',question:'Explain the difference between an equation and an expression. Give one example of each.',answer:'Expression has no equals sign (3x+2). Equation has equals sign (3x+2=8).',marks:5,wordLimit:80},
      {id:'ms2',subject:'Computer Science',topic:'Networking',question:'What is the difference between LAN and WAN?',answer:'LAN – local area. WAN – wide geographical area. Internet is largest WAN.',marks:5,wordLimit:80},
      {id:'ms3',subject:'History',topic:'World Wars',question:'State the MAIN causes of World War I.',answer:'Militarism, Alliance systems, Imperialism, Nationalism, plus assassination of Archduke Franz Ferdinand.',marks:5,wordLimit:80},
    ],
    long:[
      {id:'ml1',subject:'Science',topic:'Human Body',question:'Describe the structure and function of the human heart. Explain how blood circulation works.',answer:'4 chambers: L/R atria and ventricles. Pulmonary circuit (lungs) and systemic circuit (body). Acts as a pump.',marks:15,wordLimit:300},
      {id:'ml2',subject:'English',topic:'Essay',question:'Write a persuasive essay arguing for OR against smartphones in schools. (min 250 words)',answer:'Thesis + 3 supporting arguments + counterargument + conclusion.',marks:15,wordLimit:350},
    ]
  }};
  BANKS.hard={level:'hard',questions:{
    mcq:[
      {id:'h1',subject:'Mathematics',topic:'Calculus',question:'Derivative of f(x) = x³ + 4x² − 2x + 7?',options:['3x²+8x+2','3x²+8x−2','3x²−8x−2','x²+8x−2'],answer:'3x²+8x−2',marks:3},
      {id:'h2',subject:'Computer Science',topic:'Algorithms',question:'Time complexity of binary search?',options:['O(n)','O(n²)','O(log n)','O(n log n)'],answer:'O(log n)',marks:3},
      {id:'h3',subject:'Science',topic:'Quantum Physics',question:'Principle: position & momentum cannot both be precisely determined?',options:['Pauli Exclusion','Heisenberg Uncertainty','Schrödinger\'s','Bohr\'s'],answer:'Heisenberg Uncertainty',marks:3},
      {id:'h4',subject:'Science',topic:'Thermodynamics',question:'Law stating entropy always increases in an isolated system?',options:['Zeroth','First','Second','Third'],answer:'Second',marks:3},
      {id:'h5',subject:'Mathematics',topic:'Linear Algebra',question:'Determinant of [[3,2],[1,4]]?',options:['10','12','14','16'],answer:'10',marks:3},
      {id:'h6',subject:'Mathematics',topic:'Trigonometry',question:'Value of sin(60°) + cos(30°)?',options:['√3/2','1','√3','2'],answer:'√3',marks:3},
    ],
    short:[
      {id:'hs1',subject:'Computer Science',topic:'OOP',question:'Explain the four pillars of Object-Oriented Programming with brief examples.',answer:'Encapsulation, Inheritance, Polymorphism, Abstraction.',marks:8,wordLimit:120},
      {id:'hs2',subject:'Mathematics',topic:'Calculus',question:'Explain the concept of limits. How does a limit differ from the actual value at a point?',answer:'A limit describes the value approached as x→a, not necessarily f(a). Function may be undefined at that point.',marks:8,wordLimit:120},
      {id:'hs3',subject:'Science',topic:'Relativity',question:"State Einstein's Special Theory of Relativity and its two main postulates.",answer:'1) Laws of physics are the same in all inertial frames. 2) Speed of light is constant. Consequences: time dilation, E=mc².',marks:8,wordLimit:120},
    ],
    long:[
      {id:'hl1',subject:'Mathematics',topic:'Calculus',question:'Explain differentiation and integration as inverse operations. State the Fundamental Theorem of Calculus with a worked example for each.',answer:'FTC: d/dx[∫f(t)dt]=f(x). Example: f(x)=x², f\'(x)=2x; ∫2x dx = x²+C.',marks:20,wordLimit:400},
      {id:'hl2',subject:'Computer Science',topic:'System Design',question:'Design a scalable library management system. Describe its database schema, key modules, and how you would handle concurrent users.',answer:'Entities: Book, Member, Loan. Modules: catalog, lending, returns. Concurrency: transactions, locks, connection pooling.',marks:20,wordLimit:450},
    ]
  }};
  toast('✓ Loaded sample questions. Please select a class to load class-specific questions.');
  renderEM();
}

// ── Render Exam Maker page ──
async function renderEM(){
  await ensureClassesLoaded();
  await loadSubjects();

  const cs=document.getElementById('em-cls');
  if(cs){
    cs.innerHTML='<option value="">Select Class</option>'+DB.classes.map(c=>`<option value="${c._id || c.id}">${c.name}-${c.section}</option>`).join('');
  }

  updateSubjectsByClass();
  document.getElementById('em-date').value=_today();
  
  const anyLoaded=Object.values(BANKS).some(b=>b!==null);
  if(anyLoaded){
    const first=Object.keys(BANKS).find(k=>BANKS[k]!==null)||'easy';
    switchLv(first);
    updSummary();
  }
  loadExamDrafts();
}

async function loadExamDrafts(){
  const clsId=document.getElementById('em-cls')?.value;
  const subjId=document.getElementById('em-subj')?.value;
  const list=document.getElementById('em-drafts-list');
  if(!list) return;

  if(!clsId || !subjId){
    list.innerHTML='<div class="empty"><p>Select a class and subject to view saved drafts</p></div>';
    return;
  }

  const qs=new URLSearchParams();
  qs.set('classId', clsId);
  qs.set('subjectId', subjId);
  const exams = await _apiCall(`/exams?${qs.toString()}`);

  if(!Array.isArray(exams) || !exams.length){
    list.innerHTML='<div class="empty"><p>No saved drafts</p></div>';
    return;
  }

  list.innerHTML = exams.slice(0, 5).map(exam => `
    <div class="card" style="margin:0;padding:10px">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap">
        <div>
          <div style="font-family:'Syne',sans-serif;font-size:13px;font-weight:700">${exam.title || 'Untitled exam'}</div>
          <div style="font-size:11px;color:var(--w40)">${exam.totalMarks || 0} marks · ${new Date(exam.date || exam.createdAt).toLocaleDateString()}</div>
        </div>
        <div style="display:flex;gap:6px">
          <button class="btn btn-g btn-sm" onclick="loadExamDraft('${exam._id}')">Load</button>
          <button class="btn btn-d btn-sm" onclick="deleteExamDraft('${exam._id}')">Delete</button>
        </div>
      </div>
    </div>
  `).join('');
}

async function loadExamDraft(examId){
  const exam = await _apiCall(`/exams/${examId}`);
  if(!exam) return;

  document.getElementById('em-ttl').value = exam.title || '';
  document.getElementById('em-cls').value = exam.classId && (exam.classId._id || exam.classId) || '';
  document.getElementById('em-subj').value = exam.subjectId && (exam.subjectId._id || exam.subjectId) || '';
  document.getElementById('em-date').value = exam.date ? new Date(exam.date).toISOString().split('T')[0] : _today();
  document.getElementById('em-dur').value = exam.duration || '';
  document.getElementById('em-marks').value = exam.totalMarks || 0;

  const selectedMap = {};
  (exam.questions || []).forEach((q, idx) => {
    const id = q.questionId && (q.questionId._id || q.questionId);
    if(id){ selectedMap[id] = Number(q.marks) || 1; }
  });

  SELECTED = selectedMap;
  const bank = BANKS.easy || BANKS.medium || BANKS.hard;
  if(bank){
    Object.values(BANKS).forEach(b => {
      if(!b) return;
      ['mcq','short','long'].forEach(type => {
        (b.questions?.[type] || []).forEach(q => {
          const qid = q._id || q.id;
          const c = document.getElementById('qc-' + qid);
          if(c) c.classList.toggle('sel', !!SELECTED[qid]);
        });
      });
    });
  }
  updSummary();
  toast('Exam draft loaded');
}

async function deleteExamDraft(examId){
  if(!confirm('Delete this saved exam draft?')) return;
  const res = await _apiCall(`/exams/${examId}`, 'DELETE');
  if(res && res.deleted){
    toast('Draft deleted');
    loadExamDrafts();
  }
}

function saveExamDraft(){
  const title = document.getElementById('em-ttl').value.trim();
  const classId = document.getElementById('em-cls').value;
  const subjectId = document.getElementById('em-subj').value;
  if(!title){ toast('Enter an exam title first','e'); return; }
  if(!classId || !subjectId){ toast('Select a class and subject first','e'); return; }

  const all = _allSelected();
  if(!all.length){ toast('Select at least one question before saving the draft','e'); return; }

  const selectedChapters = Array.from(document.getElementById('em-chap')?.options || []).filter(opt => opt.selected).map(opt => opt.value);
  const questionCounts = {
    mcq: all.filter(q => q.qtype === 'mcq').length,
    short: all.filter(q => q.qtype === 'short').length,
    long: all.filter(q => q.qtype === 'long').length
  };

  const payload = {
    title,
    classId,
    subjectId,
    chapters: selectedChapters,
    date: document.getElementById('em-date').value || _today(),
    duration: document.getElementById('em-dur').value || '2 Hours',
    totalMarks: Number(document.getElementById('em-marks').value || 0),
    status: 'draft',
    questionCounts,
    questions: all.map((q, index) => ({
      questionId: q._id || q.id,
      type: q.qtype,
      difficulty: q.difficulty || 'medium',
      marks: Number(q.marks) || 1,
      chapter: q.chapter || '',
      topic: q.topic || '',
      order: index + 1
    })),
    instructions: ['Answer all questions carefully.', 'Show complete working for short and long questions.']
  };

  _apiCall('/exams', 'POST', payload).then((result) => {
    if(result && result._id){
      toast('Exam draft saved');
      loadExamDrafts();
    }
  });
}

// ── Update subjects based on selected class & auto-load questions ──
async function updateSubjectsByClass(){
  await ensureClassesLoaded();
  await loadSubjects();

  const clsId=document.getElementById('em-cls').value;
  const subjSelect=document.getElementById('em-subj');
  let subjects=[];

  if(clsId){
    const cls = DB.classes.find(c => (c._id || c.id) == clsId);
    if(cls){
      subjects = DB.subjects.filter(s => {
        if(!Array.isArray(s.classIds)) return false;
        return s.classIds.some(ci => String(ci && (ci._id || ci.id || ci)) === String(clsId));
      });
      loadClassQuestions(clsId);
    }
  } else {
    subjects=DB.subjects;
  }

  subjSelect.innerHTML = '<option value="">All Subjects</option>' + subjects.map(s=>`<option value="${s._id || s.id}">${s.name}</option>`).join('');
  updateChaptersBySubject();
}

// ── Update chapters based on selected subject ──
function updateChaptersBySubject(){
  const subjId=document.getElementById('em-subj').value;
  const chapSelect=document.getElementById('em-chap');

  // If no subject selected, clear chapters
  if(!subjId){
    chapSelect.innerHTML='';
    return;
  }

  // Call backend to get chapters for this class+subject
  (async ()=>{
    try{
      const clsId=document.getElementById('em-cls').value;
      if(!clsId){ chapSelect.innerHTML=''; return; }
      const qs=new URLSearchParams();
      qs.set('classId', clsId);
      qs.set('subjectId', subjId);
      const chapters = await _apiCall(`/questions/chapters?${qs.toString()}`);
      if(!Array.isArray(chapters) || chapters.length===0){
        chapSelect.innerHTML='';
        return;
      }
      const sorted = chapters.sort();
      chapSelect.innerHTML = sorted.map(ch=>`<option value="${ch}">${ch}</option>`).join('');
      // select all by default
      Array.from(chapSelect.options).forEach(opt=>{ if(opt.value) opt.selected=true; });
    }catch(err){
      console.error('updateChaptersBySubject error', err);
      chapSelect.innerHTML='';
    }
  })();
}

function getBlueprintMix(){
  const easy = parseInt(document.getElementById('em-easy-pct')?.value || '40', 10) || 40;
  const medium = parseInt(document.getElementById('em-medium-pct')?.value || '40', 10) || 40;
  const hard = parseInt(document.getElementById('em-hard-pct')?.value || '20', 10) || 20;
  const total = easy + medium + hard;
  return total > 0 ? { easy: easy / total, medium: medium / total, hard: hard / total } : { easy: 0.4, medium: 0.4, hard: 0.2 };
}

function distributeTargetByDifficulty(typeNeed, weights){
  const plan = { easy: 0, medium: 0, hard: 0 };
  if (!typeNeed) return plan;

  let remaining = typeNeed;
  const order = ['easy', 'medium', 'hard'];
  order.forEach((level) => {
    const raw = typeNeed * (weights[level] || 0);
    const assigned = Math.floor(raw);
    plan[level] = assigned;
    remaining -= assigned;
  });

  let i = 0;
  while (remaining > 0) {
    const level = order[i % order.length];
    plan[level] += 1;
    remaining -= 1;
    i += 1;
  }

  return plan;
}

function shuffleArray(arr){
  const copy = [...arr];
  for(let i = copy.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function selectBalancedQuestions(levelPool, type, need, weights){
  if (need <= 0 || !type) return [];

  const plan = distributeTargetByDifficulty(need, weights);
  const selected = [];
  const selectedIds = new Set();

  ['easy', 'medium', 'hard'].forEach((level) => {
    const pool = (levelPool[level]?.[type]) || [];
    const picks = shuffleArray(pool).slice(0, plan[level]);
    picks.forEach((q) => {
      const key = q._id || q.id;
      if (!key || selectedIds.has(key)) return;
      selectedIds.add(key);
      selected.push(q);
    });
  });

  const remaining = need - selected.length;
  if (remaining > 0) {
    const fallbackPool = ['easy', 'medium', 'hard']
      .flatMap((level) => (levelPool[level]?.[type] || []))
      .filter((q) => {
        const key = q._id || q.id;
        return !selectedIds.has(key);
      });

    const extra = shuffleArray(fallbackPool).slice(0, remaining);
    extra.forEach((q) => {
      const key = q._id || q.id;
      if (!key || selectedIds.has(key)) return;
      selectedIds.add(key);
      selected.push(q);
    });
  }

  return selected;
}

// ── Auto-select questions based on counts ──
function autoSelectQuestions(){
  (async ()=>{
    const clsId=document.getElementById('em-cls').value;
    const subjVal=document.getElementById('em-subj').value;
    const mcqNeeded=parseInt(document.getElementById('em-mcq-cnt').value)||0;
    const sqNeeded=parseInt(document.getElementById('em-sq-cnt').value)||0;
    const lqNeeded=parseInt(document.getElementById('em-lq-cnt').value)||0;

    if(!mcqNeeded && !sqNeeded && !lqNeeded){toast('Enter number of questions needed','e');return;}
    if(!clsId){toast('Select a class first','e');return;}

    const chapSelect=document.getElementById('em-chap');
    const selectedChapters=Array.from(chapSelect?.options || []).filter(opt=>opt.selected).map(opt=>opt.value);

    const qs = new URLSearchParams();
    qs.set('classId', clsId);
    if(subjVal) qs.set('subjectId', subjVal);
    const data = await _apiCall(`/questions?${qs.toString()}`);
    if(!Array.isArray(data)){
      toast('No questions returned from server','e');
      return;
    }

    const filtered = data.filter(q=>{
      if(selectedChapters.length===0) return true;
      return q.chapter && selectedChapters.includes(q.chapter);
    });

    const allByLevel = { easy:{mcq:[],short:[],long:[]}, medium:{mcq:[],short:[],long:[]}, hard:{mcq:[],short:[],long:[]} };
    filtered.forEach(q=>{
      const lvl = (q.difficulty||'easy').toString().toLowerCase();
      const typ = (q.type||'mcq').toString().toLowerCase();
      if(!allByLevel[lvl]) allByLevel[lvl] = { mcq:[], short:[], long:[] };
      if(!allByLevel[lvl][typ]) allByLevel[lvl][typ] = [];
      allByLevel[lvl][typ].push(q);
    });
    BANKS = { easy:null, medium:null, hard:null };
    Object.entries(allByLevel).forEach(([level,types])=>{ BANKS[level] = { level, questions: types }; });

    const weights = getBlueprintMix();
    SELECTED = {};

    const typeNeeds = { mcq: mcqNeeded, short: sqNeeded, long: lqNeeded };
    const selectedCounts = { mcq: 0, short: 0, long: 0 };
    const shortfalls = [];

    ['mcq', 'short', 'long'].forEach((type) => {
      const picks = selectBalancedQuestions(allByLevel, type, typeNeeds[type], weights);
      picks.forEach((q) => {
        SELECTED[q._id || q.id] = q.marks || 1;
      });
      selectedCounts[type] = picks.length;
      if (picks.length < typeNeeds[type]) {
        shortfalls.push(`${type.toUpperCase()}: requested ${typeNeeds[type]}, available ${picks.length}`);
      }
    });

    if (shortfalls.length) {
      toast(`Blueprint warning: ${shortfalls.join(' · ')}`,'w');
    } else {
      toast('✓ Auto-selected a balanced exam blueprint from the available question bank');
    }

    updSummary();
    loadExamDrafts();
    switchLv('easy');
  })();
}

// ── Update when counts change ──
function updateAutoSelection(){
  // This is called when user changes counts, placeholder for future features
}

function switchLv(lv){
  if(!BANKS[lv]){toast(`${lv}.json not loaded yet`,'e');return;}
  CUR_LV=lv;
  document.querySelectorAll('.ltab').forEach(t=>{
    t.classList.remove('on');
    if(t.dataset.lv===lv) t.classList.add('on');
  });
  renderQList();
}
function switchQt(qt){
  CUR_QT=qt;
  document.querySelectorAll('.qtab').forEach(t=>t.classList.toggle('on',t.dataset.qt===qt));
  renderQList();
}
function renderQList(){
  const bank=BANKS[CUR_LV];
  const qs=(bank?.questions[CUR_QT])||[];
  const container=document.getElementById('qlist');
  if(!qs.length){container.innerHTML=`<div class="empty"><i class="ti ti-question-mark"></i><p>No ${CUR_QT} questions in ${CUR_LV}.json</p></div>`;return;}
  const lv=CUR_LV;
  container.innerHTML=qs.map((q,i)=>{
    const sel=!!SELECTED[q.id];
    let body='';
    if(CUR_QT==='mcq'&&q.options){
      body=`<div class="qopts">${q.options.map((o,oi)=>`<div class="qopt ${o===q.answer?'correct':''}"><div class="qopt-ltr">${'ABCD'[oi]}</div>${o}${o===q.answer?' ✓':''}</div>`).join('')}</div>`;
    } else {
      body=`<div class="qans"><div class="qans-lbl">Model Answer</div>${q.answer}</div>`;
    }
    return`<div class="qcard${sel?' sel':''}" id="qc-${q.id}">
      <div class="qchk" onclick="toggleQ('${q.id}',${q.marks})"></div>
      <div class="qch"><div class="qnum qnum-${lv}">${i+1}</div><div class="qtxt">${q.question}</div></div>
      <div class="qmeta">
        <span class="badge bp" style="font-size:9.5px">${q.subject}</span>
        <span class="badge bb" style="font-size:9.5px">${q.topic}</span>
        <span class="badge bgold" style="font-size:9.5px">${q.marks} mark${q.marks>1?'s':''}</span>
        ${q.wordLimit?`<span class="badge bg" style="font-size:9.5px">~${q.wordLimit} words</span>`:''}
      </div>
      ${body}
    </div>`;
  }).join('');
}
function toggleQ(qid,marks){
  if(SELECTED[qid])delete SELECTED[qid];else SELECTED[qid]=marks;
  const c=document.getElementById('qc-'+qid);if(c)c.classList.toggle('sel',!!SELECTED[qid]);
  updSummary();
}
function selAll(){const bank=BANKS[CUR_LV];if(!bank)return;(bank.questions[CUR_QT]||[]).forEach(q=>{SELECTED[q.id]=q.marks;});renderQList();updSummary();}
function clrAll(){const bank=BANKS[CUR_LV];if(!bank)return;(bank.questions[CUR_QT]||[]).forEach(q=>{delete SELECTED[q.id];});renderQList();updSummary();}
function _allSelected(){
  const all=[];
  Object.values(BANKS).forEach(b=>{if(!b)return;['mcq','short','long'].forEach(qt=>{(b.questions[qt]||[]).forEach(q=>{if(SELECTED[q.id])all.push({...q,qtype:qt,level:b.level});});});});
  return all;
}
function updSummary(){
  const all=_allSelected();
  const mcqC=all.filter(q=>q.qtype==='mcq').length;
  const sqC=all.filter(q=>q.qtype==='short').length;
  const lqC=all.filter(q=>q.qtype==='long').length;
  const totM=all.reduce((s,q)=>s+q.marks,0);
  document.getElementById('sel-mcq').textContent=mcqC;
  document.getElementById('sel-sq').textContent=sqC;
  document.getElementById('sel-lq').textContent=lqC;
  document.getElementById('sel-total').textContent=all.length;
  document.getElementById('sel-mks').textContent=totM;
  document.getElementById('em-marks').value=totM;
}

// ── Generate exam paper ──
function genPaper(){
  const all=_allSelected();
  if(!all.length){toast('Select at least one question','e');return;}
  const ttl=document.getElementById('em-ttl').value||'Examination';
  const subjSelVal=document.getElementById('em-subj').value||'';
  const subjObj = DB.subjects.find(s=> (s.id||s._id) == subjSelVal);
  const subj = subjObj ? subjObj.name : (subjSelVal || 'General');
  const cls=document.getElementById('em-cls');
  const clsNm=cls.options[cls.selectedIndex]?.text||'';
  const date=document.getElementById('em-date').value||_today();
  const dur=document.getElementById('em-dur').value||'2 Hours';
  const totM=document.getElementById('em-marks').value;
  const school=DB.settings.name||'EduNexus Academy';
  const mcqs=all.filter(q=>q.qtype==='mcq');
  const shorts=all.filter(q=>q.qtype==='short');
  const longs=all.filter(q=>q.qtype==='long');
  const lvLabel={'easy':'(Easy)','medium':'(Medium)','hard':'(Hard)'};

  let html=`<div class="epaper" id="printable">
    <div style="text-align:center;padding-bottom:16px;border-bottom:2px solid #222;margin-bottom:4px;">
      <div class="ep-school">${school}</div>
      <div class="ep-title">${ttl}</div>
      <div class="ep-info">
        <span><b>Subject:</b> ${subj}</span><span><b>Class:</b> ${clsNm||'—'}</span>
        <span><b>Date:</b> ${date}</span><span><b>Duration:</b> ${dur}</span><span><b>Total Marks:</b> ${totM}</span>
      </div>
      <div style="margin-top:10px;padding:8px 12px;background:#f5f5f5;border-radius:5px;font-size:11.5px;color:#555;text-align:left;">
        <b>Instructions:</b> Answer all questions carefully. All parts of a question must be answered together. Write legibly.
      </div>
    </div>`;

  if(mcqs.length){
    html+=`<div class="ep-sec">SECTION A — Multiple Choice Questions &nbsp;<span style="font-weight:400;font-size:12px;">(${mcqs.reduce((s,q)=>s+q.marks,0)} Marks)</span></div>`;
    mcqs.forEach((q,i)=>{
      html+=`<div class="ep-q"><b>Q${i+1}.</b> ${q.question} <span style="color:#777;font-size:10.5px;">[${q.marks} mark${q.marks>1?'s':''}] ${lvLabel[q.level]||''}</span>`;
      if(q.options)html+=`<div class="ep-opts">${q.options.map((o,oi)=>`<div class="ep-opt">${'ABCD'[oi]}) ${o}</div>`).join('')}</div>`;
      html+=`</div>`;
    });
  }
  if(shorts.length){
    html+=`<div class="ep-sec">SECTION B — Short Questions &nbsp;<span style="font-weight:400;font-size:12px;">(${shorts.reduce((s,q)=>s+q.marks,0)} Marks)</span></div>`;
    shorts.forEach((q,i)=>{
      html+=`<div class="ep-q"><b>Q${mcqs.length+i+1}.</b> ${q.question} <span style="color:#777;font-size:10.5px;">[${q.marks} marks${q.wordLimit?`, ~${q.wordLimit} words`:''} ${lvLabel[q.level]||''}]</span>`;
      for(let l=0;l<4;l++)html+=`<div class="ep-line"></div>`;
      html+=`</div>`;
    });
  }
  if(longs.length){
    html+=`<div class="ep-sec">SECTION C — Long Questions &nbsp;<span style="font-weight:400;font-size:12px;">(${longs.reduce((s,q)=>s+q.marks,0)} Marks)</span></div>`;
    longs.forEach((q,i)=>{
      html+=`<div class="ep-q"><b>Q${mcqs.length+shorts.length+i+1}.</b> ${q.question} <span style="color:#777;font-size:10.5px;">[${q.marks} marks${q.wordLimit?`, ~${q.wordLimit} words`:''} ${lvLabel[q.level]||''}]</span>`;
      for(let l=0;l<7;l++)html+=`<div class="ep-line"></div>`;
      html+=`</div>`;
    });
  }
  html+=`<div class="ep-footer"><span>Teacher's Signature: _______________________</span><span>Student's Name: _______________________</span><span>Roll No: ___________</span></div></div>`;

  document.getElementById('epaper-content').innerHTML=html;
  document.getElementById('mod-epaper').classList.add('open');
}

function printPaper(){
  const content=document.getElementById('printable')?.outerHTML;
  if(!content){toast('No paper generated','e');return;}
  const win=window.open('','_blank');
  win.document.write(`<!DOCTYPE html><html><head><title>Exam Paper</title><link href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600&family=Syne:wght@700;800&display=swap" rel="stylesheet"><style>*{box-sizing:border-box;margin:0;padding:0;}body{font-family:'DM Sans',sans-serif;padding:24px;}.epaper{max-width:800px;margin:0 auto;}.ep-school{font-family:'Syne',sans-serif;font-size:22px;font-weight:800;color:#111;text-align:center;}.ep-title{font-size:15px;font-weight:600;color:#333;text-align:center;margin-top:4px;}.ep-info{display:flex;justify-content:space-between;font-size:11.5px;margin-top:11px;flex-wrap:wrap;gap:5px;}.ep-sec{font-family:'Syne',sans-serif;font-size:13px;font-weight:700;background:#f3f3f3;padding:7px 12px;border-radius:5px;margin:18px 0 10px;}.ep-q{margin-bottom:13px;font-size:12.5px;line-height:1.65;color:#222;}.ep-opts{display:grid;grid-template-columns:1fr 1fr;gap:3px;margin-top:5px;padding-left:16px;}.ep-opt{font-size:11.5px;color:#444;}.ep-line{border-bottom:1px dashed #ccc;margin:9px 0;height:22px;}.ep-footer{margin-top:28px;border-top:2px solid #ccc;padding-top:12px;display:flex;justify-content:space-between;font-size:11px;color:#777;}@media print{body{padding:0;}}</style></head><body>${content}</body></html>`);
  win.document.close();setTimeout(()=>{win.focus();win.print();},350);
}

// ══ MODALS ══
function openMod(type, contextId){
  if(type==='student'){document.getElementById('stu-mod-t').textContent='Add New Student';document.getElementById('sf-id').value='';['sf-fn','sf-ln','sf-roll','sf-par','sf-con','sf-em','sf-addr','sf-photo-url','sf-emer-name','sf-emer-rel','sf-emer-phone','sf-emer-email','sf-allergies','sf-conditions','sf-med-notes','sf-bld'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});document.getElementById('sf-fee').value='';document.getElementById('sf-stat').value='Active';document.getElementById('sf-photo-file').value='';_popCls('sf-cls');document.getElementById('mod-student').classList.add('open');}
  else if(type==='teacher'){document.getElementById('tch-mod-t').textContent='Add New Teacher';document.getElementById('tf-id').value='';['tf-fn','tf-ln','tf-eid','tf-qual','tf-con','tf-em','tf-subs'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});document.getElementById('mod-teacher').classList.add('open');}
  else if(type==='class'){document.getElementById('cf-id').value='';['cf-name','cf-sec','cf-cap','cf-room','cf-fee','cf-academicLevel'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});document.getElementById('cf-institutionType').value='School';_popTch('cf-tch');document.getElementById('mod-class').classList.add('open');}
  else if(type==='subject'){_popTch('sbf-tch');['sbf-name','sbf-code','sbf-cr','sbf-cls'].forEach(id=>{const el=document.getElementById(id); if(el) el.value='';});document.getElementById('sbf-dept').value='Science';document.getElementById('mod-subject').classList.add('open');}
  else if(type==='timetable'){resetTimetableForm();_popCls('tt-classId');_popSubj('tt-subjectId');_popTch('tt-teacherId');document.getElementById('mod-timetable').classList.add('open');}
  else if(type==='ann'){['af-ttl','af-msg'].forEach(id=>document.getElementById(id).value='');document.getElementById('mod-ann').classList.add('open');}
  else if(type==='payment'){const s=document.getElementById('pf-stu');s.innerHTML='<option value="">Select Student</option>'+DB.students.map(s=>`<option value="${s._id||s.id}">${s.fname} ${s.lname} (${s.roll})</option>`).join('');if(contextId) s.value=contextId;document.getElementById('pf-date').value=_today();['pf-amt','pf-rec','pf-rem'].forEach(id=>document.getElementById(id).value='');document.getElementById('mod-payment').classList.add('open');}
  else if(type==='grade'){const gs=document.getElementById('gf-stu');gs.innerHTML='<option value="">Select Student</option>'+DB.students.map(s=>`<option value="${s.id}">${s.fname} ${s.lname}</option>`).join('');const ss=document.getElementById('gf-sub');ss.innerHTML='<option value="">Select Subject</option>'+DB.subjects.map(s=>`<option value="${s.name}">${s.name}</option>`).join('');document.getElementById('gf-mks').value='';document.getElementById('mod-grade').classList.add('open');}
  else if(type==='book'){['bf-ttl','bf-isbn','bf-auth','bf-cop','bf-pub'].forEach(id=>document.getElementById(id).value='');document.getElementById('mod-book').classList.add('open');}
}

function _popSubj(sel){const s=document.getElementById(sel);s.innerHTML='<option value="">Select Subject</option>'+DB.subjects.map(sub=>`<option value="${sub.id||sub._id}">${sub.name}</option>`).join('');}

function resetTimetableForm(){['tt-classId','tt-dayOfWeek','tt-slot','tt-subjectId','tt-teacherId','tt-institutionType','tt-sessionType','tt-periodName','tt-startTime','tt-endTime','tt-room','tt-note'].forEach(id=>{const el=document.getElementById(id); if(el) el.value='';}); const inst=document.getElementById('tt-institutionType'); if(inst) inst.value='School'; const session=document.getElementById('tt-sessionType'); if(session) session.value='Regular';}

async function saveTimetable(){
  const payload = {
    classId: document.getElementById('tt-classId').value,
    dayOfWeek: Number(document.getElementById('tt-dayOfWeek').value),
    slot: Number(document.getElementById('tt-slot').value),
    subjectId: document.getElementById('tt-subjectId').value || undefined,
    teacherId: document.getElementById('tt-teacherId').value || undefined,
    institutionType: document.getElementById('tt-institutionType').value || undefined,
    sessionType: document.getElementById('tt-sessionType').value || 'Regular',
    periodName: document.getElementById('tt-periodName').value.trim() || undefined,
    startTime: document.getElementById('tt-startTime').value || undefined,
    endTime: document.getElementById('tt-endTime').value || undefined,
    room: document.getElementById('tt-room').value.trim() || undefined,
    note: document.getElementById('tt-note').value.trim() || undefined,
    isBreak: document.getElementById('tt-sessionType').value === 'Break'
  };
  if(!payload.classId || !payload.dayOfWeek || !payload.slot){toast('Please select class, day and slot','e');return;}
  const result = await _apiCall('/timetables','POST',payload);
  if(!result || !result._id) return;
  toast('Timetable entry saved');
  closeMod('mod-timetable');
  await loadSched(document.getElementById('sched-cls')?.value || payload.classId);
}
function openPaymentForStudent(studentId){
  openMod('payment', studentId);
}
function closeMod(id){document.getElementById(id).classList.remove('open');}
document.querySelectorAll('.mo').forEach(o=>o.addEventListener('click',e=>{if(e.target===o)o.classList.remove('open');}));

async function _popCls(sel){
  const s=document.getElementById(sel);
  if(!s) return;
  const classes = await ensureClassesLoaded();
  if (!classes.length) {
    s.innerHTML = '<option value="">No classes available</option>';
    return;
  }
  s.innerHTML = '<option value="">Select Class</option>' + classes.map(c => {
    const id = c.id || c._id || '';
    const label = `${c.name || 'Class'}${c.section ? `-${c.section}` : ''}`;
    return `<option value="${id}">${label}</option>`;
  }).join('');
}
function _popTch(sel){const s=document.getElementById(sel);s.innerHTML='<option value="">Select Teacher</option>'+DB.teachers.map(t=>`<option value="${t._id}">${t.fname} ${t.lname}</option>`).join('');}

// ── Question Bank Manager helpers ──
function openQuestionManager(){
  // populate class/subject selects
  const clsSel = document.getElementById('qm-class');
  const clsIdSel = document.getElementById('qm-class-id');
  const subjSel = document.getElementById('qm-subject');
  const subjIdSel = document.getElementById('qm-subject-id');

  clsSel.innerHTML = '<option value="">Select Class</option>' + DB.classes.map(c=>`<option value="${c._id || c.id}">${c.name}-${c.section}</option>`).join('');
  clsIdSel.innerHTML = '<option value="">Select Class</option>' + DB.classes.map(c=>`<option value="${c._id || c.id}">${c.name}-${c.section}</option>`).join('');
  subjSel.innerHTML = '<option value="">All Subjects</option>' + DB.subjects.map(s=>`<option value="${s._id || s.id}">${s.name}</option>`).join('');
  subjIdSel.innerHTML = '<option value="">Select Subject</option>' + DB.subjects.map(s=>`<option value="${s._id || s.id}">${s.name}</option>`).join('');

  // clear form and load
  qmClearForm();
  qmLoadQuestions();
  document.getElementById('mod-qbank').classList.add('open');
}

async function qmLoadQuestions(){
  const cls = document.getElementById('qm-class').value;
  const subj = document.getElementById('qm-subject').value;
  const diff = document.getElementById('qm-diff').value;
  const type = document.getElementById('qm-type').value;

  const qs = new URLSearchParams();
  if(cls) qs.set('classId', cls);
  if(subj) qs.set('subjectId', subj);
  if(diff) qs.set('difficulty', diff);
  if(type) qs.set('type', type);

  const data = await _apiCall(`/questions?${qs.toString()}`);
  if(!Array.isArray(data)){
    document.getElementById('qm-list').innerHTML='';
    return;
  }
  const rows = data.map(q=>{
    const qtext = (q.question||'').replace(/</g,'&lt;').slice(0,120);
    return `<tr><td>${q.type||''}</td><td>${q.chapter||''}</td><td style="font-size:13px">${qtext}${(q.question||'').length>120?'...':''}</td><td style="text-align:center">${q.marks||0}</td><td style="text-align:center"><button class="btn btn-g btn-sm" onclick="qmEdit('${q._id||q.id}')">Edit</button> <button class="btn btn-d btn-sm" onclick="qmDeleteQuestion('${q._id||q.id}')">Delete</button></td></tr>`;
  }).join('');
  document.getElementById('qm-list').innerHTML = rows || '<tr><td colspan="5"><div class="empty"><p>No questions</p></div></td></tr>';
}

async function qmEdit(id){
  const q = await _apiCall(`/questions/${id}`);
  if(!q) return;
  document.getElementById('qm-id').value = q._id || q.id;
  document.getElementById('qm-class-id').value = q.classId && (q.classId._id || q.classId.id || q.classId) || '';
  document.getElementById('qm-subject-id').value = q.subjectId && (q.subjectId._id || q.subjectId.id || q.subjectId) || '';
  document.getElementById('qm-chapter').value = q.chapter || '';
  document.getElementById('qm-type-id').value = q.type || 'mcq';
  document.getElementById('qm-difficulty-id').value = q.difficulty || 'easy';
  document.getElementById('qm-marks').value = q.marks || 1;
  document.getElementById('qm-text').value = q.question || '';
  document.getElementById('qm-answer').value = q.answer || '';
  document.getElementById('qm-options').value = (q.options && Array.isArray(q.options))? q.options.join('\n') : '';
}

function qmClearForm(){
  ['qm-id','qm-chapter','qm-marks','qm-text','qm-answer','qm-options'].forEach(id=>{const el=document.getElementById(id); if(el) el.value='';});
  document.getElementById('qm-type-id').value='mcq';
  document.getElementById('qm-difficulty-id').value='easy';
}

async function qmSaveQuestion(){
  const id = document.getElementById('qm-id').value || '';
  const payload = {
    classId: document.getElementById('qm-class-id').value,
    subjectId: document.getElementById('qm-subject-id').value,
    chapter: document.getElementById('qm-chapter').value.trim(),
    type: document.getElementById('qm-type-id').value,
    difficulty: document.getElementById('qm-difficulty-id').value,
    marks: parseInt(document.getElementById('qm-marks').value) || 1,
    question: document.getElementById('qm-text').value.trim(),
    answer: document.getElementById('qm-answer').value.trim(),
    options: document.getElementById('qm-options').value.split('\n').map(s=>s.trim()).filter(s=>s)
  };
  if(!payload.classId || !payload.subjectId || !payload.chapter || !payload.type || !payload.question || !payload.answer){
    toast('Please fill required fields (class, subject, chapter, question, answer)','e');
    return;
  }
  try{
    let res;
    if(id){
      res = await _apiCall(`/questions/${id}`,'PUT',payload);
    } else {
      res = await _apiCall('/questions','POST',payload);
    }
    if(!res) return;
    toast('Question saved');
    qmClearForm();
    qmLoadQuestions();
  }catch(err){
    console.error('qmSaveQuestion error', err);
  }
}

async function qmDeleteQuestion(id){
  if(!confirm('Delete question?')) return;
  const res = await _apiCall(`/questions/${id}`,'DELETE');
  if(res && res.deleted){
    toast('Question deleted');
    qmLoadQuestions();
  }
}

// ══ RETURN BOOK ══
function returnBook(id){const i=DB.library.findIndex(b=>b.id===id);if(i>-1&&DB.library[i].available<DB.library[i].copies){DB.library[i].available++;_save();renderLib();toast('Book returned');}else toast('All copies already in','e');}

// ══ STUDENT QUICK VIEW ══
function viewStu(id){
  const s=getStu(id); if(!s) return;
  const classId = s.classId && typeof s.classId === 'object' ? (s.classId._id || s.classId.id) : s.classId;
  const c=getCls(classId);
  const ini=(s.fname[0]+(s.lname[0]||'')).toUpperCase();
  const photoHtml = s.photoUrl ? `<img src="${s.photoUrl}" alt="${s.fname} ${s.lname}" style="width:96px;height:96px;border-radius:18px;object-fit:cover;border:1px solid rgba(255,255,255,.08)"/>` : `<div style="width:96px;height:96px;border-radius:18px;background:rgba(74,142,245,.2);display:flex;align-items:center;justify-content:center;font-family:'Syne',sans-serif;font-size:28px;font-weight:800;color:var(--blue)">${ini}</div>`;
  const bodyHtml = `
    <div style="display:flex;gap:18px;margin-bottom:18px;align-items:flex-start;flex-wrap:wrap">
      ${photoHtml}
      <div style="flex:1;min-width:240px">
        <div style="font-family:'Syne',sans-serif;font-size:22px;font-weight:800">${s.fname} ${s.lname}</div>
        <div style="color:var(--w40);font-size:12.5px;margin-top:4px">${s.roll} &nbsp;·&nbsp; ${c?c.name+'-'+c.section:'—'} &nbsp;·&nbsp; ${s.gender || '—'}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">
          <span class="badge ${s.status==='Active'?'bg':s.status==='Graduated'?'bb':'br'}">${s.status}</span>
          <span class="badge bb">Blood: ${s.blood||'—'}</span>
          <span class="badge bgold">DOB: ${s.dob||'—'}</span>
        </div>
      </div>
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px">
      <button class="btn btn-p btn-sm" onclick="editStu('${id}')"><i class="ti ti-edit"></i>Edit Student</button>
      <button class="btn btn-g btn-sm" onclick="openPaymentForStudent('${id}')"><i class="ti ti-cash"></i>Record Payment</button>
      <button class="btn btn-g btn-sm" onclick="changeStudentProfileTab('${id}','documents')"><i class="ti ti-file-upload"></i>Upload Document</button>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">
      <button class="btn btn-g btn-sm" onclick="changeStudentProfileTab('${id}','personal')">Personal</button>
      <button class="btn btn-g btn-sm" onclick="changeStudentProfileTab('${id}','financial')">Financial</button>
      <button class="btn btn-g btn-sm" onclick="changeStudentProfileTab('${id}','attendance')">Attendance</button>
      <button class="btn btn-g btn-sm" onclick="changeStudentProfileTab('${id}','grades')">Grades</button>
      <button class="btn btn-g btn-sm" onclick="changeStudentProfileTab('${id}','documents')">Documents</button>
    </div>
    <div id="viewstu-content">Loading profile...</div>
  `;

  let vm=document.getElementById('mod-viewstu');
  if(!vm){
    vm=document.createElement('div');vm.id='mod-viewstu';vm.className='mo';
    vm.innerHTML=`<div class="md"><div class="mh"><div class="mt">Student Profile</div><button class="xbtn" onclick="closeMod('mod-viewstu')"><i class="ti ti-x"></i></button></div><div id="viewstu-body"></div><div class="mf"><button class="btn btn-g" onclick="closeMod('mod-viewstu')">Close</button></div></div>`;
    vm.addEventListener('click',e=>{if(e.target===vm)vm.classList.remove('open');});
    document.body.appendChild(vm);
  }
  document.getElementById('viewstu-body').innerHTML = bodyHtml;
  vm.classList.add('open');
  changeStudentProfileTab(id,'personal');
}

async function changeStudentProfileTab(id, tab){
  const buttons = Array.from(document.querySelectorAll('#viewstu-body .btn.btn-g'));
  buttons.forEach(btn => btn.classList.toggle('active', btn.textContent.trim().toLowerCase()===tab));
  const s = getStu(id);
  if(!s) return;
  const content = await renderStudentProfileTab(s, tab);
  const container = document.getElementById('viewstu-content');
  if(container) container.innerHTML = content;
}

async function renderStudentProfileTab(s, tab){
  const classId = s.classId && typeof s.classId === 'object' ? (s.classId._id || s.classId.id) : s.classId;
  const c = getCls(classId);
  const attendanceRecords = Object.entries(DB.attendance || {})
    .map(([date, att]) => {
      let status;
      if (att && typeof att === 'object') {
        status = att[s._id] || att[s.id] || (att.studentId === s._id ? att.status : undefined);
      }
      return { date, status: status || 'P' };
    })
    .filter(r => r.status);
  const totalAttendance = attendanceRecords.length;
  const presentCount = attendanceRecords.filter(r => r.status === 'P').length;
  const absentCount = attendanceRecords.filter(r => r.status === 'A').length;
  const attendanceRate = totalAttendance ? Math.round((presentCount / totalAttendance) * 100) : 0;
  const grades = DB.grades.filter(g => g.studentId === s._id || g.studentId === s.id);
  const gradePercents = grades.map(g => Math.round((g.marks || 0) / (g.total || 1) * 100));
  const avgGrade = gradePercents.length ? Math.round(gradePercents.reduce((a,b)=>a+b,0)/gradePercents.length) : null;
  const gradeLabel = avgGrade !== null ? grade(avgGrade) : '—';
  const docsCount = (s.documents || []).length;
  const personal = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
      <div style="background:var(--navy3);border-radius:12px;padding:14px;">
        <div style="font-size:12px;color:var(--w40);letter-spacing:1px;margin-bottom:10px">PERSONAL DETAILS</div>
        <div style="display:grid;gap:10px;font-size:13px;">
          <div><strong>Class:</strong> ${c?`${c.name}-${c.section}`:'—'}</div>
          <div><strong>Roll:</strong> ${s.roll||'—'}</div>
          <div><strong>Gender:</strong> ${s.gender||'—'}</div>
          <div><strong>Status:</strong> ${s.status||'—'}</div>
          <div><strong>Email:</strong> ${s.email ? `<a href="mailto:${s.email}" style="color:var(--gold)">${s.email}</a>` : '—'}</div>
          <div><strong>Phone:</strong> ${s.contact ? `<a href="tel:${s.contact}" style="color:var(--gold)">${s.contact}</a>` : '—'}</div>
          <div><strong>Address:</strong> ${s.addr||'—'}</div>
          <div><strong>Guardian:</strong> ${s.parent||'—'}</div>
        </div>
      </div>
      <div style="background:var(--navy3);border-radius:12px;padding:14px;">
        <div style="font-size:12px;color:var(--w40);letter-spacing:1px;margin-bottom:10px">EMERGENCY & MEDICAL</div>
        <div style="display:grid;gap:10px;font-size:13px;">
          <div><strong>Emergency Contact:</strong> ${(s.emergencyContacts && s.emergencyContacts[0] && s.emergencyContacts[0].name) || '—'}</div>
          <div><strong>Relationship:</strong> ${(s.emergencyContacts && s.emergencyContacts[0] && s.emergencyContacts[0].relationship) || '—'}</div>
          <div><strong>Emergency Phone:</strong> ${(s.emergencyContacts && s.emergencyContacts[0] && s.emergencyContacts[0].phone) || '—'}</div>
          <div><strong>Allergies:</strong> ${(s.medical && s.medical.allergies) || '—'}</div>
          <div><strong>Conditions:</strong> ${(s.medical && s.medical.conditions) || '—'}</div>
          <div><strong>Medical Notes:</strong> ${(s.medical && s.medical.notes) || '—'}</div>
        </div>
      </div>
    </div>
  `;

  if(tab==='personal') return personal;

  if(tab==='financial'){
    const rawInvoices = await _apiCall(`/fees/invoices?studentId=${s._id}`) || [];
    const rawPayments = await _apiCall(`/fees/payments?studentId=${s._id}`) || [];
    const rawSchedules = await _apiCall(`/fees/schedules?studentId=${s._id}`) || [];
    const unwrapArray = (res) => {
      if (!res) return [];
      if (Array.isArray(res)) return res;
      if (res.data && Array.isArray(res.data)) return res.data;
      if (res.data && res.data.data && Array.isArray(res.data.data)) return res.data.data;
      if (res.rows && Array.isArray(res.rows)) return res.rows;
      return [];
    };
    const invoices = unwrapArray(rawInvoices);
    const payments = unwrapArray(rawPayments);
    const schedules = unwrapArray(rawSchedules);
    const invoiceTotal = invoices.reduce((sum, inv)=>(sum+(inv.amountDue||0)),0);
    const paidTotal = payments.reduce((sum, pay)=>(sum+(pay.amount||0)),0);
    const balance = invoiceTotal - paidTotal;
    const legacyBalance = (s.fee||0) - (s.paid||0);

    const ledgerEntries = [];
    invoices.forEach(inv => {
      const paid = inv.amountPaid || 0;
      const due = (inv.amountDue || 0) - paid;
      const statusText = due <= 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Pending';
      const itemLabel = inv.items && inv.items[0] ? inv.items[0].name : 'Fee';
      ledgerEntries.push({
        name: itemLabel,
        amount: inv.amountDue || 0,
        paid: paid,
        status: statusText,
        dueDate: inv.dueDate
      });
    });
    schedules.forEach(sch => {
      if (!invoices.some(i => i.scheduleId && i.scheduleId._id === sch._id)) {
        const paid = 0;
        const due = sch.totalAmount || 0;
        ledgerEntries.push({
          name: `${sch.category || 'Fee'} (Scheduled)`,
          amount: due,
          paid: paid,
          status: 'Scheduled',
          dueDate: sch.dueDate
        });
      }
    });

    const ledgerRows = ledgerEntries.length ? ledgerEntries.map(e => {
      const statusClass = e.status === 'Paid' ? 'bg' : e.status === 'Scheduled' ? 'bc' : 'br';
      return `<tr><td style="font-weight:500">${e.name}</td><td>${(e.amount||0).toLocaleString()}</td><td style="color:var(--green)">${(e.paid||0).toLocaleString()}</td><td style="color:${e.status!=='Paid'?'var(--red)':''}">${e.status!=='Paid' ? ((e.amount||0)-(e.paid||0)).toLocaleString() : '0'}</td><td><span class="badge ${statusClass}">${e.status}</span></td></tr>`;
    }).join('') : `<tr><td colspan="5"><div class="empty"><p>No fee records found</p></div></td></tr>`;

    const invoiceRows = invoices.length ? invoices.map(inv=>{
      const paid = inv.amountPaid||0;
      const due = (inv.amountDue||0) - paid;
      return `<tr><td>${inv._id.slice(-6)}</td><td>${inv.dueDate?new Date(inv.dueDate).toLocaleDateString():'—'}</td><td>${(inv.amountDue||0).toLocaleString()}</td><td>${paid.toLocaleString()}</td><td>${due.toLocaleString()}</td><td><span class="badge ${inv.status==='Paid'?'bg':inv.status==='Partial'?'bo':'br'}">${inv.status||'Pending'}</span></td><td><button class="btn btn-g btn-sm" onclick="viewInvoice('${inv._id}')">View</button></td></tr>`;
    }).join('') : `<tr><td colspan="7"><div class="empty"><p>No invoices found</p></div></td></tr>`;
    const paymentRows = payments.length ? payments.map(pay=>`<tr><td>${pay._id.slice(-6)}</td><td>${pay.method||'—'}</td><td>${(pay.amount||0).toLocaleString()}</td><td>${pay.gatewayRef||'—'}</td><td>${pay.paidAt?new Date(pay.paidAt).toLocaleDateString():pay.createdAt?new Date(pay.createdAt).toLocaleDateString():'—'}</td></tr>`).join('') : `<tr><td colspan="5"><div class="empty"><p>No payments found</p></div></td></tr>`;

    const scheduleRows = schedules.length ? schedules.map(sch => {
      const assignedTo = sch.studentId && sch.studentId.fname ? `${sch.studentId.fname} ${sch.studentId.lname}` : (sch.classId && sch.classId.name ? `${sch.classId.name}-${sch.classId.section}` : '—');
      return `<tr><td>${sch._id.slice(-6)}</td><td>${sch.category||'Fee'}</td><td>${sch.frequency||'One-time'}</td><td>${(sch.totalAmount||0).toLocaleString()}</td><td>${sch.dueDate?new Date(sch.dueDate).toLocaleDateString():'—'}</td><td>${assignedTo}</td><td><span class="badge ${sch.status==='Active'?'bg':sch.status==='Closed'?'bb':'br'}">${sch.status||'Active'}</span></td></tr>`;
    }).join('') : `<tr><td colspan="7"><div class="empty"><p>No assigned fee schedules</p></div></td></tr>`;

    const historyEvents = [];
    if(Array.isArray(invoices)){
      invoices.forEach(inv=>{
        historyEvents.push({
          date: new Date(inv.createdAt || inv.dueDate || Date.now()),
          type: 'Invoice',
          amount: inv.amountDue || 0,
          label: `Invoice ${inv._id.slice(-6)} (${inv.status||'Pending'})`,
          change: inv.amountDue || 0
        });
      });
    }
    if(Array.isArray(payments)){
      payments.forEach(pay=>{
        historyEvents.push({
          date: new Date(pay.paidAt || pay.createdAt || Date.now()),
          type: 'Payment',
          amount: pay.amount || 0,
          label: `Payment ${pay.method||'Cash'}`,
          change: -(pay.amount || 0)
        });
      });
    }
    historyEvents.sort((a,b)=>a.date - b.date);
    let runningBalance = 0;
    const historyRows = historyEvents.length ? historyEvents.map(ev => {
      runningBalance += ev.change;
      return `<tr><td>${ev.date.toLocaleDateString()}</td><td>${ev.type}</td><td>${ev.label}</td><td>${(ev.amount||0).toLocaleString()}</td><td>${runningBalance.toLocaleString()}</td></tr>`;
    }).join('') : `<tr><td colspan="5"><div class="empty"><p>No balance history yet</p></div></td></tr>`;

    return `
      <div style="display:grid;gap:18px">
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;">
          <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);letter-spacing:1px;margin-bottom:10px">Outstanding Balance</div><div style="font-size:28px;font-weight:800;color:${balance>0?'var(--red)':'var(--green)'}">${Math.abs(balance).toLocaleString()} PKR</div></div>
          <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);letter-spacing:1px;margin-bottom:10px">Total Paid</div><div style="font-size:24px;font-weight:700;color:var(--green)">${paidTotal.toLocaleString()}</div></div>
          <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);letter-spacing:1px;margin-bottom:10px">Legacy Balance</div><div style="font-size:20px;line-height:1.6">${legacyBalance.toLocaleString()}</div></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div style="background:var(--navy3);border-radius:12px;padding:14px;">
            <div style="font-size:12px;color:var(--w40);letter-spacing:1px;margin-bottom:10px">Schedule Assignments</div>
            <table class="dt" style="width:100%"><thead><tr><th>Schedule</th><th>Category</th><th>Frequency</th><th>Amount</th><th>Due</th><th>Assigned</th><th>Status</th></tr></thead><tbody>${scheduleRows}</tbody></table>
          </div>
          <div style="background:var(--navy3);border-radius:12px;padding:14px;">
            <div style="font-size:12px;color:var(--w40);letter-spacing:1px;margin-bottom:10px">Balance History</div>
            <table class="dt" style="width:100%"><thead><tr><th>Date</th><th>Type</th><th>Description</th><th>Amount</th><th>Balance</th></tr></thead><tbody>${historyRows}</tbody></table>
          </div>
        </div>
        <div style="background:var(--navy3);border-radius:12px;padding:14px;overflow:auto;max-height:260px;">
          <div style="font-size:12px;color:var(--w40);letter-spacing:1px;margin-bottom:10px">Invoices</div>
          <table class="dt" style="width:100%"><thead><tr><th>Invoice</th><th>Due</th><th>Amount</th><th>Paid</th><th>Balance</th><th>Status</th><th>Action</th></tr></thead><tbody>${invoiceRows}</tbody></table>
        </div>
        <div style="background:var(--navy3);border-radius:12px;padding:14px;overflow:auto;max-height:260px;">
          <div style="font-size:12px;color:var(--w40);letter-spacing:1px;margin-bottom:10px">Payment History</div>
          <table class="dt" style="width:100%"><thead><tr><th>Payment</th><th>Method</th><th>Amount</th><th>Reference</th><th>Date</th></tr></thead><tbody>${paymentRows}</tbody></table>
        </div>
      </div>
    `;
  }

  if(tab==='attendance'){
    let history = [];
    let summary = null;
    try {
      summary = await _apiCall(`/students/${s._id}/attendance-summary`);
    } catch (err) {
      summary = null;
    }
    try {
      const records = await _apiCall(`/attendance/students/${s._id}/history`);
      if (Array.isArray(records)) {
        history = records.map(r => ({
          date: r.date ? new Date(r.date).toLocaleDateString() : 'Unknown',
          status: r.status || 'P'
        }));
      }
    } catch (err) {
      history = [];
    }

    if (!history.length) {
      history = Object.entries(DB.attendance || {}).map(([date, att]) => ({ date, status: att[s._id] || 'P' })).filter(r => r.status);
    }

    const totalAttendance = summary?.total ?? history.length;
    const presentCount = summary?.present ?? history.filter(r => r.status === 'P').length;
    const absentCount = summary?.absent ?? history.filter(r => r.status === 'A').length;
    const attendanceRate = summary?.attendanceRatePercent ?? (totalAttendance ? Math.round((presentCount / totalAttendance) * 100) : 0);

    const attendanceRows = history.length ? history.map(rec => `<tr><td>${rec.date}</td><td>${rec.status==='A'?'Absent':rec.status==='P'?'Present':rec.status}</td></tr>`).join('') : `<tr><td colspan="2"><div class="empty"><p>No attendance data available</p></div></td></tr>`;
    return `
      <div style="display:grid;gap:14px">
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;">
          <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Total Records</div><div style="font-size:24px;font-weight:700">${totalAttendance}</div></div>
          <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Present</div><div style="font-size:24px;font-weight:700">${presentCount}</div></div>
          <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Absent</div><div style="font-size:24px;font-weight:700">${absentCount}</div></div>
          <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Rate</div><div style="font-size:24px;font-weight:700">${attendanceRate}%</div></div>
        </div>
        <div style="background:var(--navy3);border-radius:12px;padding:14px;overflow:auto;max-height:380px;">
          <div style="font-size:12px;color:var(--w40);letter-spacing:1px;margin-bottom:10px">Attendance History</div>
          <table class="dt" style="width:100%"><thead><tr><th>Date</th><th>Status</th></tr></thead><tbody>${attendanceRows}</tbody></table>
        </div>
      </div>
    `;
  }

  if(tab==='grades'){
    const grades = DB.grades.filter(g => g.studentId===s._id || g.studentId===s.id);
    const gradeRows = grades.length ? grades.map(g=>`<tr><td>${g.subject}</td><td>${g.type||'Exam'}</td><td>${g.marks}/${g.total}</td><td>${Math.round((g.marks||0)/(g.total||1)*100)}%</td><td>${grade(Math.round((g.marks||0)/(g.total||1)*100))}</td></tr>`).join('') : `<tr><td colspan="5"><div class="empty"><p>No grades recorded</p></div></td></tr>`;
    const totalMarks = grades.reduce((sum, g) => sum + (g.marks || 0), 0);
    const totalPossible = grades.reduce((sum, g) => sum + (g.total || 100), 0);
    const overallPercent = totalPossible > 0 ? Math.round((totalMarks / totalPossible) * 100) : 0;
    return `
      <div style="display:grid;gap:14px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
            <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Overall Percentage</div><div style="font-size:28px;font-weight:700">${overallPercent}%</div></div>
            <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Grade</div><div style="font-size:28px;font-weight:700">${gradeLabel}</div></div>
          </div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-g btn-sm" onclick="downloadResultCard('${s._id}')"><i class="ti ti-download"></i>Download Result Card</button>
            <button class="btn btn-p btn-sm" onclick="printResultCard('${s._id}')"><i class="ti ti-printer"></i>Print Result Card</button>
          </div>
        </div>
        <div style="background:var(--navy3);border-radius:12px;padding:14px;overflow:auto;max-height:340px;">
          <div style="font-size:12px;color:var(--w40);letter-spacing:1px;margin-bottom:10px">Academic Grades by Subject</div>
          <table class="dt" style="width:100%"><thead><tr><th>Subject</th><th>Type</th><th>Marks</th><th>Percent</th><th>Grade</th></tr></thead><tbody>${gradeRows}</tbody></table>
        </div>
      </div>
    `;
  }

  if(tab==='documents'){
    const docs = s.documents || [];
    const rows = docs.length ? docs.map(doc=>`<tr><td>${doc.title}</td><td>${doc.type||'Document'}</td><td>${doc.notes||'—'}</td><td>${doc.uploadedAt?new Date(doc.uploadedAt).toLocaleDateString():'—'}</td><td>${doc.url?`<a href="${doc.url}" target="_blank">View</a>`:'—'}</td></tr>`).join('') : `<tr><td colspan="5"><div class="empty"><p>No documents uploaded</p></div></td></tr>`;
    return `
      <div style="display:grid;gap:16px">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Documents</div><div style="font-size:28px;font-weight:700">${docsCount}</div></div>
          <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Last Updated</div><div style="font-size:18px;line-height:1.4">${s.updatedAt?new Date(s.updatedAt).toLocaleDateString():'—'}</div></div>
        </div>
        <div style="background:var(--navy3);border-radius:12px;padding:14px;overflow:auto;max-height:240px;">
          <div style="font-size:12px;color:var(--w40);letter-spacing:1px;margin-bottom:10px">Uploaded Documents</div>
          <table class="dt" style="width:100%"><thead><tr><th>Title</th><th>Type</th><th>Notes</th><th>Uploaded</th><th>Link</th></tr></thead><tbody>${rows}</tbody></table>
        </div>
        <div style="background:var(--navy3);border-radius:12px;padding:14px;">
          <div style="font-size:12px;color:var(--w40);letter-spacing:1px;margin-bottom:10px">Upload Document</div>
          <div class="fi full"><label class="fl">Title</label><input class="fc2" id="doc-title" type="text" placeholder="Certificate / Report"/></div>
          <div class="fi full"><label class="fl">Type</label><input class="fc2" id="doc-type" type="text" placeholder="PDF, Image, Report"/></div>
          <div class="fi full"><label class="fl">File</label><input class="fc2" id="doc-file" type="file" accept=".png,.jpg,.jpeg,.pdf"/></div>
          <div class="fi full"><label class="fl">Notes</label><textarea class="fc2" id="doc-notes" rows="2" placeholder="Optional notes"></textarea></div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn btn-p" onclick="uploadStudentDocument('${s._id}')">Upload</button></div>
        </div>
      </div>
    `;
  }

  if(tab==='idcard'){
    return `
      <div style="display:grid;gap:16px">
        <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap">
          <button class="btn btn-p btn-sm" onclick="printStudentIdCard('${s._id}')"><i class="ti ti-printer"></i>Print</button>
        </div>
        <div style="display:flex;justify-content:center;">
          ${buildStudentIdCardMarkup(s)}
        </div>
      </div>
    `;
  }

  return personal;
}

async function uploadStudentDocument(studentId){
  const title = document.getElementById('doc-title')?.value.trim();
  const type = document.getElementById('doc-type')?.value.trim();
  const notes = document.getElementById('doc-notes')?.value.trim();
  const file = document.getElementById('doc-file')?.files?.[0];
  if(!title || !file){
    toast('Provide a title and file to upload', 'e');
    return;
  }
  let data;
  try { data = await fileToDataURL(file); } catch (err) { console.error(err); toast('Could not read upload file', 'e'); return; }
  const payload = { title, url: data, type, notes };
  const res = await _apiCall(`/students/${studentId}/attachments`, 'POST', payload);
  if(res){
    const student = getStu(studentId);
    if(student){
      student.documents = student.documents || [];
      student.documents.push(res);
    }
    toast('Document uploaded');
    changeStudentProfileTab(studentId,'documents');
  }
}

// Result Card - Generate downloadable/printable result card
function downloadResultCard(studentId){
  const s = getStu(studentId);
  if(!s) return;
  const grades = DB.grades.filter(g => g.studentId===s._id || g.studentId===s.id);
  const totalMarks = grades.reduce((sum, g) => sum + (g.marks || 0), 0);
  const totalPossible = grades.reduce((sum, g) => sum + (g.total || 100), 0);
  const overallPercent = totalPossible > 0 ? Math.round((totalMarks / totalPossible) * 100) : 0;
  const c = getCls(s.classId);
  const schoolName = (window.AUTH?.user?.school?.name) || (DB.settings && DB.settings.name) || 'Result Card';
  const resultHtml = `
    <html>
    <head><title>${schoolName} - Result Card - ${s.fname} ${s.lname}</title>
    <style>body{font-family:Arial,sans-serif;padding:30px;color:#111} .header{text-align:center;margin-bottom:20px} .header h1{font-size:24px;margin:0} .header h2{font-size:16px;color:#666;margin:5px 0} table{width:100%;border-collapse:collapse;margin-top:15px} th,td{border:1px solid #ddd;padding:10px;text-align:left} th{background:#f4f4f4} .totals{margin-top:20px;display:flex;justify-content:space-between;font-weight:bold}</style>
    </head>
    <body>
      <div class="header"><h1>${schoolName}</h1><h2>${s.fname} ${s.lname} (${s.roll}) - ${c?c.name+'-'+c.section:'—'}</h2><div>Generated: ${_today()}</div></div>
      <table><thead><tr><th>Subject</th><th>Type</th><th>Marks</th><th>Percent</th><th>Grade</th></tr></thead><tbody>
        ${grades.map(g=>`<tr><td>${g.subject}</td><td>${g.type||'Exam'}</td><td>${g.marks}/${g.total}</td><td>${Math.round((g.marks||0)/(g.total||1)*100)}%</td><td>${grade(Math.round((g.marks||0)/(g.total||1)*100))}</td></tr>`).join('')}
      </tbody></table>
      <div class="totals"><span>Total: ${totalMarks}/${totalPossible}</span><span>Overall Percentage: ${overallPercent}%</span><span>Grade: ${grade(overallPercent)}</span></div>
    </body>
    </html>
  `;
  const blob = new Blob([resultHtml], {type:'text/html'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `result-card-${s.roll}-${_today()}.html`;
  a.click();
  URL.revokeObjectURL(url);
  toast('Result card downloaded');
}

function printResultCard(studentId){
  const s = getStu(studentId);
  if(!s) return;
  const grades = DB.grades.filter(g => g.studentId===s._id || g.studentId===s.id);
  const totalMarks = grades.reduce((sum, g) => sum + (g.marks || 0), 0);
  const totalPossible = grades.reduce((sum, g) => sum + (g.total || 100), 0);
  const overallPercent = totalPossible > 0 ? Math.round((totalMarks / totalPossible) * 100) : 0;
  const c = getCls(s.classId);
  const schoolName = (window.AUTH?.user?.school?.name) || (DB.settings && DB.settings.name) || 'Result Card';
  const resultHtml = `
    <html>
    <head><title>${schoolName} - Result Card</title>
    <style>body{font-family:Arial,sans-serif;padding:30px;color:#111} .header{text-align:center;margin-bottom:20px} .header h1{font-size:24px;margin:0} .header h2{font-size:16px;color:#666;margin:5px 0} table{width:100%;border-collapse:collapse;margin-top:15px} th,td{border:1px solid #ddd;padding:10px;text-align:left} th{background:#f4f4f4} .totals{margin-top:20px;display:flex;justify-content:space-between;font-weight:bold} @media print{.header h1{color:#000}}</style>
    </head>
    <body>
      <div class="header"><h1>${schoolName}</h1><h2>${s.fname} ${s.lname} (${s.roll}) - ${c?c.name+'-'+c.section:'—'}</h2><div>Generated: ${_today()}</div></div>
      <table><thead><tr><th>Subject</th><th>Type</th><th>Marks</th><th>Percent</th><th>Grade</th></tr></thead><tbody>
        ${grades.map(g=>`<tr><td>${g.subject}</td><td>${g.type||'Exam'}</td><td>${g.marks}/${g.total}</td><td>${Math.round((g.marks||0)/(g.total||1)*100)}%</td><td>${grade(Math.round((g.marks||0)/(g.total||1)*100))}</td></tr>`).join('')}
      </tbody></table>
      <div class="totals"><span>Total: ${totalMarks}/${totalPossible}</span><span>Overall Percentage: ${overallPercent}%</span><span>Grade: ${grade(overallPercent)}</span></div>
    </body>
    </html>
  `;
  const printWindow = window.open('', '_blank', 'width=800,height=600');
  printWindow.document.write(resultHtml);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(()=>printWindow.print(), 500);
}

// Open dedicated student profile page
function openStudentProfilePage(id){
  window.PAGE_STUDENT_ID = id;
  nav('student', null);
}

function buildStudentIdCardMarkup(s) {
  const className = clsName(s.classId);
  const schoolName = (window.AUTH?.user?.school?.name) || (DB.settings && DB.settings.name) || 'School Management';
  const initials = (s.fname || '').split(' ').map(w => w[0]).join('').slice(0,1) + (s.lname || '').split(' ').map(w => w[0]).join('').slice(0,1);
  const photo = s.photoUrl ? `<img src="${s.photoUrl}" alt="${s.fname} ${s.lname}">` : `<div class="sidc-avatar">${(initials || 'ST').toUpperCase()}</div>`;
  return `
    <div class="student-id-card">
      <div class="sidc-header">
        <div class="sidc-brand">
          <div class="sidc-logo"><i class="ti ti-school"></i></div>
          <div>
            <div class="sidc-school">${schoolName}</div>
            <div class="sidc-sub">Student Identity Card</div>
          </div>
        </div>
        <div class="sidc-tag">${s.status || 'Active'}</div>
      </div>
      <div class="sidc-body">
        <div class="sidc-photo">${photo}</div>
        <div class="sidc-info">
          <div class="sidc-name">${s.fname || ''} ${s.lname || ''}</div>
          <div class="sidc-meta">
            <span>Roll: ${s.roll || '—'}</span>
            <span>Class: ${className}</span>
          </div>
          <div class="sidc-meta">
            <span>Student ID</span>
            <span>${(s._id || '').slice(-8).toUpperCase()}</span>
          </div>
        </div>
      </div>
      <div class="sidc-grid">
        <div class="sidc-item"><b>Guardian</b><span>${s.parent || '—'}</span></div>
        <div class="sidc-item"><b>Phone</b><span>${s.contact || '—'}</span></div>
        <div class="sidc-item"><b>Email</b><span>${s.email || '—'}</span></div>
        <div class="sidc-item"><b>Blood Group</b><span>${s.blood || '—'}</span></div>
      </div>
      <div class="sidc-footer">
        <div class="sidc-barcode">${(s._id || '').slice(-12).toUpperCase()}</div>
      </div>
    </div>
  `;
}

function printStudentIdCard(id) {
  const s = getStu(id);
  if (!s) return;
  const printWindow = window.open('', '_blank', 'width=900,height=700');
  if (!printWindow) {
    toast('Popup blocked. Please allow popups to print the ID card.', 'e');
    return;
  }
  const html = `
    <html>
      <head>
        <title>Student ID Card - ${s.fname} ${s.lname}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 0; background: #101830; display: flex; align-items: center; justify-content: center; min-height: 100vh; }
          .card-wrap { width: 100%; display: flex; justify-content: center; padding: 20px; }
          .student-id-card { width: 430px; background: linear-gradient(135deg, #101830, #182040); border: 1px solid rgba(255,255,255,0.08); border-radius: 24px; color: white; overflow: hidden; box-shadow: 0 12px 28px rgba(0,0,0,0.25); }
          .sidc-header { display:flex; align-items:center; justify-content:space-between; padding:18px 18px 12px; border-bottom:1px solid rgba(255,255,255,0.08); }
          .sidc-brand { display:flex; align-items:center; gap:12px; }
          .sidc-logo { width:44px; height:44px; display:flex; align-items:center; justify-content:center; border-radius:12px; background: linear-gradient(135deg, #f5c842, #c8900a); color:#08102a; font-size:20px; }
          .sidc-school { font-size:18px; font-weight:800; color:#f5c842; }
          .sidc-sub { font-size:11px; letter-spacing:1.2px; text-transform:uppercase; color: rgba(255,255,255,0.5); }
          .sidc-tag { padding:7px 10px; border-radius:999px; border:1px solid rgba(245,200,66,0.35); background: rgba(245,200,66,0.08); color:#f5c842; font-size:11px; font-weight:700; letter-spacing:0.8px; text-transform:uppercase; }
          .sidc-body { display:grid; grid-template-columns:120px 1fr; gap:18px; padding:18px; }
          .sidc-photo { width:120px; height:120px; border-radius:18px; border:1px solid rgba(255,255,255,0.08); overflow:hidden; display:flex; align-items:center; justify-content:center; background: rgba(255,255,255,0.04); }
          .sidc-photo img { width:100%; height:100%; object-fit:cover; }
          .sidc-avatar { width:100%; height:100%; display:flex; align-items:center; justify-content:center; background: linear-gradient(135deg, rgba(245,200,66,0.2), rgba(74,142,245,0.15)); color:#f5c842; font-size:36px; font-weight:800; }
          .sidc-name { font-size:28px; font-weight:800; margin-bottom:10px; }
          .sidc-meta { display:flex; flex-wrap:wrap; gap:8px; color:#f4f4f4; font-size:12px; }
          .sidc-meta span { background: rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.06); border-radius:999px; padding:5px 8px; }
          .sidc-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; padding:0 18px 18px; }
          .sidc-item { background: rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06); border-radius: 12px; padding:10px 12px; }
          .sidc-item b { display:block; color: rgba(255,255,255,0.45); font-size:10px; letter-spacing:1px; text-transform:uppercase; margin-bottom:6px; }
          .sidc-footer { padding:0 18px 18px; }
          .sidc-barcode { border:1px solid rgba(255,255,255,0.08); border-radius:10px; padding:10px 12px; background: rgba(255,255,255,0.02); color:#f5c842; font-size:13px; letter-spacing:2px; text-align:center; font-weight:700; }
          @media print { body { background: white; } .card-wrap { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="card-wrap">${buildStudentIdCardMarkup(s)}</div>
      </body>
    </html>
  `;
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => printWindow.print(), 500);
}

async function renderStudentProfilePage(){
  const id = window.PAGE_STUDENT_ID;
  const container = document.getElementById('student-profile-content');
  if(!id || !container){ container && (container.innerHTML = '<div class="empty"><p>No student selected</p></div>'); return; }
  const s = getStu(id);
  if(!s){ container.innerHTML = '<div class="empty"><p>Student not found</p></div>'; return; }
  const header = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      <div style="display:flex;gap:12px;align-items:center">
        <div style="width:88px;height:88px;border-radius:8px;overflow:hidden;background:var(--w04);display:flex;align-items:center;justify-content:center">${avHTML(s.fname+' '+s.lname,0)}</div>
        <div><div style="font-weight:800;font-size:16px">${s.fname} ${s.lname}</div><div style="color:var(--w40)">${s.roll} · ${clsName(s.classId)}</div></div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-p" onclick="openMod('mod-student');editStu('${id}')">Edit</button><button class="btn btn-g" onclick="openPaymentForStudent('${id}')">Record Payment</button><button class="btn btn-y" onclick="printStudentIdCard('${id}')">Student ID Card</button></div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
      <button class="btn btn-g btn-sm" onclick="changeStudentProfilePageTab('${id}','personal')">Personal</button>
      <button class="btn btn-g btn-sm" onclick="changeStudentProfilePageTab('${id}','financial')">Financial</button>
      <button class="btn btn-g btn-sm" onclick="changeStudentProfilePageTab('${id}','attendance')">Attendance</button>
      <button class="btn btn-g btn-sm" onclick="changeStudentProfilePageTab('${id}','grades')">Grades</button>
      <button class="btn btn-g btn-sm" onclick="changeStudentProfilePageTab('${id}','documents')">Documents</button>
      <button class="btn btn-g btn-sm" onclick="changeStudentProfilePageTab('${id}','idcard')">ID Card</button>
    </div>
    <div id="student-profile-body" style="margin-top:12px">Loading...</div>
  `;
  container.innerHTML = header;
  changeStudentProfilePageTab(id,'personal');
}

function openStudentTimelinePage(id){
  window.PAGE_STUDENT_ID = id;
  nav('studentTimeline', null);
}

function openStudentGraduationPage(id){
  window.PAGE_STUDENT_ID = id;
  nav('studentGraduation', null);
}

async function renderStudentTimelinePage(){
  const id = window.PAGE_STUDENT_ID;
  const container = document.getElementById('student-timeline-content');
  if(!id || !container){
    if(container) container.innerHTML = '<div class="empty"><p>No student selected</p></div>';
    return;
  }
  const s = getStu(id);
  if(!s){ container.innerHTML = '<div class="empty"><p>Student not found</p></div>'; return; }

  const events = [];
  if(s.createdAt) events.push({ date: new Date(s.createdAt), label: 'Admission', detail: `${s.fname} ${s.lname} admitted`, type: 'admission' });
  if(s.status === 'Graduated') events.push({ date: new Date(s.updatedAt || Date.now()), label: 'Graduation', detail: 'Student marked as graduated', type: 'graduation' });

  // Fetch financial events from API
  try{
    const invoices = await _apiCall(`/fees/invoices?studentId=${id}`);
    if(Array.isArray(invoices)){
      invoices.forEach(inv => {
        const date = new Date(inv.createdAt || inv.dueDate || Date.now());
        const amount = inv.items?.reduce((sum, it) => sum + (it.amount || 0), 0) || inv.amountDue || 0;
        const paid = inv.amountPaid || 0;
        const status = inv.status || (paid >= amount ? 'Paid' : 'Pending');
        const items = inv.items?.map(it => it.name || 'Fee').join(', ') || 'Fee';
        events.push({ 
          date, 
          label: 'Invoice', 
          detail: `${items}: ${amount} (${status})`, 
          type: 'invoice' 
        });
      });
    }
  }catch(e){/* ignore */}

  try{
    const payments = await _apiCall(`/fees/payments?studentId=${id}`);
    if(Array.isArray(payments)){
      payments.forEach(pay => {
        const date = new Date(pay.createdAt || pay.date || Date.now());
        events.push({ 
          date, 
          label: 'Payment', 
          detail: `Paid ${pay.amount || 0}${pay.method ? ' via ' + pay.method : ''}`, 
          type: 'payment' 
        });
      });
    }
  }catch(e){/* ignore */}

  try{
    const schedules = await _apiCall(`/fees/schedules?studentId=${id}`);
    if(Array.isArray(schedules)){
      schedules.forEach(sch => {
        const date = new Date(sch.createdAt || sch.dueDate || Date.now());
        const amount = sch.totalAmount || 0;
        const items = sch.items?.map(it => it.name || 'Fee').join(', ') || 'Fee';
        const paid = sch.amountPaid || 0;
        const status = sch.status || (paid >= amount ? 'Paid' : 'Scheduled');
        events.push({ 
          date, 
          label: 'Fee Schedule', 
          detail: `${items}: ${amount} (${status})`, 
          type: 'schedule'
        });
      });
    }
  }catch(e){/* ignore */}

  // Fetch scholarships
  try{
    const scholarships = await _apiCall(`/fees/scholarships?studentId=${id}`);
    if(Array.isArray(scholarships)){
      scholarships.forEach(sch => {
        const date = new Date(sch.createdAt || sch.startDate || Date.now());
        events.push({
          date,
          label: 'Scholarship',
          detail: `${sch.type || 'Scholarship'}: ${sch.amount || 0} PKR - ${sch.description || ''}`,
          type: 'scholarship'
        });
      });
    }
  }catch(e){/* ignore */}

  const attendanceData = DB.attendance || {};
  Object.entries(attendanceData).forEach(([date, record]) => {
    const status = record && (record[id] || record[`${id}`]);
    if(status){
      const text = status === 'P' ? 'Present' : status === 'A' ? 'Absent' : status === 'L' ? 'Late' : status;
      events.push({ date: new Date(date), label: 'Attendance', detail: `${text} on ${new Date(date).toLocaleDateString()}`, type: 'attendance' });
    }
  });

  const gradeEvents = (DB.grades || []).filter(g => {
    const sid = g.studentId && typeof g.studentId === 'object' ? (g.studentId._id || g.studentId.id) : g.studentId;
    return sid === id;
  });
  gradeEvents.forEach(g => {
    const date = new Date(g.createdAt || g.date || Date.now());
    events.push({ date, label: 'Grade', detail: `${g.subject || 'Subject'}: ${g.marks}/${g.total || '–'} (${g.type || 'Exam'})`, type: 'grade' });
  });

  (s.documents || []).forEach(doc => {
    const date = new Date(doc.uploadedAt || doc.createdAt || Date.now());
    events.push({ date, label: 'Document', detail: `${doc.title || 'Attachment'}${doc.type ? ' (' + doc.type + ')' : ''}`, type: 'document' });
  });

  events.sort((a,b) => b.date - a.date);

  if(!events.length){
    container.innerHTML = '<div class="empty"><p>No timeline events available for this student.</p></div>';
    return;
  }

  container.innerHTML = `
    <div style="display:grid;gap:14px;">
      ${events.map(evt => `
        <div style="background:var(--navy3);border-radius:12px;padding:14px;display:grid;grid-template-columns:1fr auto;gap:10px;">
          <div>
            <div style="font-weight:700;color:var(--gold);margin-bottom:4px;">${evt.label}</div>
            <div style="font-size:13px;color:var(--w80);">${evt.detail}</div>
          </div>
          <div style="text-align:right;font-size:12px;color:var(--w50);">${evt.date.toLocaleDateString()}${evt.date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
        </div>
      `).join('')}
    </div>
  `;
}

async function renderStudentGraduationPage(){
  const id = window.PAGE_STUDENT_ID;
  const container = document.getElementById('student-graduation-content');
  if(!id || !container){
    if(container) container.innerHTML = '<div class="empty"><p>No student selected</p></div>';
    return;
  }
  const s = getStu(id);
  if(!s){ container.innerHTML = '<div class="empty"><p>Student not found</p></div>'; return; }
  const balance = (s.fee || 0) - (s.paid || 0);
  const alreadyGraduated = s.status === 'Graduated';
  container.innerHTML = `
    <div style="display:grid;gap:14px;">
      <div style="background:var(--navy3);border-radius:12px;padding:16px;display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        <div>
          <div style="font-size:14px;color:var(--w40);margin-bottom:4px">Student</div>
          <div style="font-weight:700;font-size:18px">${s.fname} ${s.lname}</div>
          <div style="font-size:13px;color:var(--w70);">Roll: ${s.roll || '—'} · Class: ${s.classId || '—'}</div>
        </div>
        <div style="display:grid;gap:8px;justify-content:end;align-items:start;text-align:right;">
          <div style="font-size:12px;color:var(--w40)">Status</div>
          <div style="font-size:16px;font-weight:700;">${alreadyGraduated ? 'Graduated' : s.status || 'Active'}</div>
          <div style="font-size:12px;color:${balance > 0 ? 'var(--red)' : 'var(--green)'};">Balance ${balance.toLocaleString()}</div>
        </div>
      </div>
      <div style="background:var(--navy3);border-radius:12px;padding:16px;">
        <div style="font-size:14px;font-weight:700;margin-bottom:8px">Graduation workflow</div>
        <div style="font-size:13px;color:var(--w70);line-height:1.6;">Mark this student as graduated when they complete their program. Once confirmed, the status changes to Graduated and the student is excluded from active class rosters.</div>
      </div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;">
        <button class="btn btn-p" ${alreadyGraduated ? 'disabled' : ''} onclick="graduateStudent('${id}')">${alreadyGraduated ? 'Already Graduated' : 'Mark As Graduated'}</button>
        <button class="btn btn-o" onclick="openStudentTimelinePage('${id}')">View Timeline</button>
      </div>
    </div>
  `;
}

async function graduateStudent(id){
  const student = getStu(id);
  if(!student) return;
  if(student.status === 'Graduated'){
    toast('Student is already graduated');
    return;
  }
  const result = await _apiCall(`/students/${id}`, 'PUT', { status: 'Graduated' });
  if(result){
    normalizeStudent(result);
    const idx = DB.students.findIndex((s) => s._id === id);
    if(idx !== -1) DB.students[idx] = result;
    toast('Student marked as graduated');
    renderStudentGraduationPage();
  }
}

async function changeStudentProfilePageTab(id, tab){
  const body = document.getElementById('student-profile-body');
  if(!body) return;
  const s = getStu(id); if(!s) return;
  const content = await renderStudentProfileTab(s, tab);
  body.innerHTML = content;
  // If financial/attendance/grades need server data, fetch in parallel
  if(tab==='attendance'){
    try{
      const sum = await _apiCall(`/students/${id}/attendance-summary`);
      // show summary at top of attendance if present
      const el = body.querySelector('table.dt');
      // optionally render a small summary block
      const summaryHtml = `<div style="display:flex;gap:12px;margin-bottom:12px"><div style="background:var(--navy3);padding:10px;border-radius:8px">Total: ${sum.total}</div><div style="background:var(--navy3);padding:10px;border-radius:8px">Present: ${sum.present}</div><div style="background:var(--navy3);padding:10px;border-radius:8px">Absent: ${sum.absent}</div><div style="background:var(--navy3);padding:10px;border-radius:8px">Rate: ${sum.attendanceRatePercent}%</div></div>`;
      body.insertAdjacentHTML('afterbegin', summaryHtml);
    }catch(e){/* ignore */}
  }
  if(tab==='grades'){
    try{
      const grades = await _apiCall(`/students/${id}/grades`);
      // If server grades exist, update DB.grades and replace the grades table content
      if(Array.isArray(grades) && grades.length){
        grades.forEach(g => { if(g._id && !g.id) g.id = g._id; if(g.studentId && typeof g.studentId === 'object') g.studentId = g.studentId._id || g.studentId.id || g.studentId; });
        DB.grades = grades;
        const rows = grades.map(g=>`<tr><td>${g.subject}</td><td>${g.type||'Exam'}</td><td>${g.marks}/${g.total}</td><td>${Math.round((g.marks||0)/(g.total||1)*100)}%</td><td>${grade(Math.round((g.marks||0)/(g.total||1)*100))}</td></tr>`).join('');
        const tbl = body.querySelector('table.dt');
        if(tbl) tbl.querySelector('tbody').innerHTML = rows;
      }
    }catch(e){/* ignore */}
  }
}

// Open dedicated teacher profile page
function openTeacherProfilePage(id){
  window.PAGE_TEACHER_ID = id;
  nav('teacher', null);
}

async function renderTeacherProfilePage(){
  const id = window.PAGE_TEACHER_ID;
  const container = document.getElementById('teacher-profile-content');
  if(!id || !container){ container && (container.innerHTML = '<div class="empty"><p>No teacher selected</p></div>'); return; }
  const t = getTch(id);
  if(!t){ container.innerHTML = '<div class="empty"><p>Teacher not found</p></div>'; return; }
  const classes = getTeacherClasses(t._id);
  const subjects = DB.subjects.filter(s => {
    const teacherId = s.teacherId && typeof s.teacherId === 'object' ? (s.teacherId._id || s.teacherId.id) : s.teacherId;
    return teacherId === t._id;
  });
  const header = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      <div style="display:flex;gap:12px;align-items:center">
        <div style="width:88px;height:88px;border-radius:8px;overflow:hidden;background:var(--w04);display:flex;align-items:center;justify-content:center">${avHTML(t.fname+' '+t.lname,1)}</div>
        <div><div style="font-weight:800;font-size:16px">${t.fname} ${t.lname}</div><div style="color:var(--w40)">${t.department || '—'} · ${t.empId || '—'}</div></div>
      </div>
      <div style="display:flex;gap:8px"><button class="btn btn-p" onclick="openMod('teacher');editTch('${id}')">Edit</button></div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
      <button class="btn btn-g btn-sm" onclick="changeTeacherProfileTab('${id}','overview')">Overview</button>
      <button class="btn btn-g btn-sm" onclick="changeTeacherProfileTab('${id}','classes')">Classes</button>
      <button class="btn btn-g btn-sm" onclick="changeTeacherProfileTab('${id}','subjects')">Subjects</button>
      <button class="btn btn-g btn-sm" onclick="changeTeacherProfileTab('${id}','schedule')">Schedule</button>
      <button class="btn btn-g btn-sm" onclick="changeTeacherProfileTab('${id}','salary')">Salary</button>
    </div>
    <div id="teacher-profile-body" style="margin-top:12px">Loading...</div>
  `;
  container.innerHTML = header;
  changeTeacherProfileTab(id,'overview');
}

async function changeTeacherProfileTab(id, tab){
  const body = document.getElementById('teacher-profile-body');
  if(!body) return;
  const t = getTch(id); if(!t) return;
  const content = await renderTeacherProfileTab(t, tab);
  body.innerHTML = content;
}

async function renderTeacherProfileTab(t, tab){
  const assignedClasses = getTeacherClasses(t._id);
  const assignedSubjects = DB.subjects.filter(s => {
    const teacherId = s.teacherId && typeof s.teacherId === 'object' ? (s.teacherId._id || s.teacherId.id) : s.teacherId;
    return teacherId === t._id;
  });
  const scheduleEntries = DB.timetables.filter(entry => {
    const teacherId = entry.teacherId && typeof entry.teacherId === 'object' ? (entry.teacherId._id || entry.teacherId.id) : entry.teacherId;
    return teacherId === t._id;
  });
  if(tab==='overview'){
    return `
      <div style="display:grid;gap:14px">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Department</div><div style="font-size:20px;font-weight:700">${t.department||'—'}</div></div>
          <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Emp ID</div><div style="font-size:20px;font-weight:700">${t.empId||'—'}</div></div>
          <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Monthly Salary</div><div style="font-size:20px;font-weight:700">${(t.monthlySalary||0).toLocaleString()}</div></div>
          <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Status</div><div style="font-size:20px;font-weight:700">${t.status||'—'}</div></div>
        </div>
        <div style="background:var(--navy3);border-radius:12px;padding:14px;display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Contact</div><div style="font-size:14px;">${t.contact||'—'}</div></div>
          <div><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Email</div><div style="font-size:14px;">${t.email||'—'}</div></div>
          <div><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Joined</div><div style="font-size:14px;">${t.joinDate||'—'}</div></div>
          <div><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Experience</div><div style="font-size:14px;">${t.experienceYrs||0} years</div></div>
        </div>
      </div>
    `;
  }
  if(tab==='classes'){
    return `
      <div style="display:grid;gap:12px">
        ${assignedClasses.length ? assignedClasses.map(c=>`<div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:14px;font-weight:700">${c}</div></div>`).join('') : '<div class="empty"><p>No classes assigned</p></div>'}
      </div>
    `;
  }
  if(tab==='subjects'){
    return `
      <div style="background:var(--navy3);border-radius:12px;padding:14px;overflow:auto;">
        ${assignedSubjects.length ? `<table class="dt" style="width:100%"><thead><tr><th>Subject</th><th>Code</th><th>Department</th><th>Credits</th></tr></thead><tbody>${assignedSubjects.map(s=>`<tr><td>${s.name}</td><td>${s.code||'—'}</td><td>${s.dept||'—'}</td><td>${s.credits||0}</td></tr>`).join('')}</tbody></table>` : '<div class="empty"><p>No subjects assigned</p></div>'}
      </div>
    `;
  }
  if(tab==='salary'){
    let payrolls = [];
    try {
      payrolls = await _apiCall(`/fees/payrolls?teacherId=${t._id}`) || [];
    } catch (e) {
      console.error('Could not load teacher payrolls', e);
      payrolls = [];
    }
    const paidTotal = payrolls.filter(p => p.status === 'Paid').reduce((sum, p) => sum + (p.amount || 0), 0);
    const outstandingTotal = payrolls.filter(p => p.status !== 'Paid').reduce((sum, p) => sum + (p.amount || 0), 0);
    return `
      <div style="display:grid;gap:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <div>
            <div style="font-size:16px;font-weight:700">Salary & Payroll</div>
            <div style="font-size:12px;color:var(--w40);margin-top:4px">Payroll history and salary details for ${t.fname} ${t.lname}.</div>
          </div>
          <button class="btn btn-p" onclick="openNewPayrollModal('${t._id}')"><i class="ti ti-plus"></i>New Payroll</button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;">
          <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Monthly Salary</div><div style="font-size:20px;font-weight:700">${(t.monthlySalary||0).toLocaleString()}</div></div>
          <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Paid Total</div><div style="font-size:20px;font-weight:700">${paidTotal.toLocaleString()}</div></div>
          <div style="background:var(--navy3);border-radius:12px;padding:14px;"><div style="font-size:12px;color:var(--w40);margin-bottom:8px">Outstanding</div><div style="font-size:20px;font-weight:700">${outstandingTotal.toLocaleString()}</div></div>
        </div>
        <div style="background:var(--navy3);border-radius:12px;padding:14px;overflow:auto;">
          ${payrolls.length ? `
            <table class="dt" style="width:100%"><thead><tr><th>Period</th><th>Amount</th><th>Status</th><th>Paid On</th><th>Actions</th></tr></thead><tbody>
              ${payrolls.map(pay => `<tr><td>${pay.periodStart ? new Date(pay.periodStart).toLocaleDateString() : '—'} - ${pay.periodEnd ? new Date(pay.periodEnd).toLocaleDateString() : '—'}</td><td>${(pay.amount||0).toLocaleString()}</td><td>${pay.status}</td><td>${pay.payDate ? new Date(pay.payDate).toLocaleDateString() : '—'}</td><td><div style="display:flex;gap:6px;flex-wrap:wrap">${pay.status === 'Pending' ? `<button class="btn btn-p btn-sm" onclick="payPayroll('${pay._id}')">Mark Paid</button>` : ''}<button class="btn btn-g btn-sm" onclick="viewPayrollSlip('${pay._id}')">View</button></div></td></tr>`).join('')}
            </tbody></table>
          ` : '<div class="empty"><p>No payroll records found</p></div>'}
        </div>
      </div>
    `;
  }
  if(tab==='schedule'){
    const days = ['Mon','Tue','Wed','Thu','Fri'];
    const rows = [1,2,3,4,5,6].map(slot=>{
      const rowCells = days.map((day,di)=>{
        const entry = scheduleEntries.find(e => e.dayOfWeek === di+1 && e.slot === slot);
        if(!entry) return `<td style="background:var(--w04);padding:10px;border-radius:8px;min-width:120px;">Free</td>`;
        const subjectName = entry.subjectId && typeof entry.subjectId === 'object' ? entry.subjectId.name : '';
        const room = entry.room ? `Room ${entry.room}` : '';
        return `<td style="background:var(--navy3);padding:10px;border-radius:8px;min-width:120px;"><div style="font-weight:700">${subjectName||'—'}</div><div style="font-size:12px;color:var(--w40);margin-top:4px">${room}</div></td>`;
      }).join('');
      return `<tr><td style="font-weight:700">Slot ${slot}</td>${rowCells}</tr>`;
    }).join('');
    return `<div style="overflow:auto;"><table class="dt" style="width:100%"><thead><tr><th>Slot</th>${days.map(d=>`<th>${d}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  return '<div class="empty"><p>Tab not available</p></div>';
}

// ══ INIT UI ══
function _initUI(){
  document.getElementById('ann-cnt').textContent = DB.announcements.length;
  try {
    const ucard = document.querySelector('.ucard');
    if (ucard && window.AUTH && AUTH.user) {
      const initials = (AUTH.user.name || AUTH.user.email || 'A').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
      // avatar initials
      if (ucard.children[0]) ucard.children[0].textContent = initials;
      // name and school lines
      const nameLine = ucard.children[1] && ucard.children[1].children[0];
      const schoolLine = ucard.children[1] && ucard.children[1].children[1];
      if (nameLine) nameLine.textContent = AUTH.user.name || AUTH.user.email || 'Administrator';
      if (schoolLine) schoolLine.textContent = (AUTH.user.school && AUTH.user.school.name) || 'System Admin';
    }
    // update topbar subtitle with school name if available
    const psub = document.getElementById('psub');
    if (psub && window.AUTH && AUTH.user && AUTH.user.school && AUTH.user.school.name) {
      psub.textContent = AUTH.user.school.name;
    }
  } catch (e) {
    console.warn('_initUI update failed', e);
  }
}

// ══ BOOT handled in app.js ─ ensure app.js is loaded after main.js
// This prevents duplicate startup paths and lets bootApp await data loading.

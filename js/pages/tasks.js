// // js/pages/tasks.js
// // Task management for summer and winter assignments

// const getTsk = id => DB.tasks?.find(t => t.id === id || t._id === id);
// // const getCls = id => DB.classes?.find(c => c.id === id || c._id === id);
// // const getTch = id => DB.teachers?.find(t => t.id === id || t._id === id);

// function populateTaskClassSelects() {
//   const classOptions = (DB.classes || []).map(c => `<option value="${c.id || c._id}">${c.name || '—'}</option>`).join('');
//   const classFilterOptions = `<option value="">All Classes</option>${classOptions}`;
  
//   const taskClassSelect = document.getElementById('task-class-select');
//   if(taskClassSelect) taskClassSelect.innerHTML = `<option value="">Select Class...</option>${classOptions}`;
  
//   const taskClassFilter = document.getElementById('task-class-filter');
//   if(taskClassFilter) taskClassFilter.innerHTML = classFilterOptions;
// }

// function renderTask(t) {
//   const cls = getCls(t.classId);
//   const dueDate = t.dueDate ? new Date(t.dueDate).toLocaleDateString() : '—';
//   return `<tr>
//     <td>${t.title || '—'}</td>
//     <td>${cls?.name || '—'}</td>
//     <td><span class="badge" style="background-color: ${t.type === 'Summer' ? '#FF6B6B' : '#4ECDC4'}">${t.type || '—'}</span></td>
//     <td>${dueDate}</td>
//     <td>${t.marks || 0}</td>
//     <td><span class="badge" style="background-color: ${t.status === 'Active' ? '#51CF66' : t.status === 'Completed' ? '#339AF0' : '#CED4DA'}">${t.status || 'Active'}</span></td>
//     <td class="action-buttons">
//       <button class="btn-sm" onclick="editTsk('${t.id}')" title="Edit">✏️</button>
//       <button class="btn-sm btn-danger" onclick="delTsk('${t.id}')" title="Delete">🗑️</button>
//     </td>
//   </tr>`;
// }

// function renderTasks() {
//   console.log('[TASKS PAGE] renderTasks, total tasks:', DB.tasks?.length);
//   const q = (document.getElementById('task-search') || {}).value?.toLowerCase() || '';
//   const classId = (document.getElementById('task-class-filter') || {}).value || '';
//   const type = (document.getElementById('task-type-filter') || {}).value || '';
//   const status = (document.getElementById('task-status-filter') || {}).value || '';

//   let filtered = DB.tasks || [];
//   if(q) filtered = filtered.filter(t => t.title?.toLowerCase?.().includes(q) || t.instructions?.toLowerCase?.().includes(q));
//   if(classId) filtered = filtered.filter(t => t.classId === classId);
//   if(type) filtered = filtered.filter(t => t.type === type);
//   if(status) filtered = filtered.filter(t => t.status === status);

//   const tbody = document.getElementById('task-table-body');
//   if(!tbody) return;
//   tbody.innerHTML = filtered.length > 0 ? filtered.map(renderTask).join('') : '<tr><td colspan="7" style="text-align:center; padding:20px;">No tasks found</td></tr>';
// }

// function showTaskModal() {
//   const modal = document.getElementById('task-modal');
//   if(!modal) return;
//   document.getElementById('task-id').value = '';
//   document.getElementById('task-title').value = '';
//   document.getElementById('task-class-select').value = '';
//   document.getElementById('task-type-select').value = 'Summer';
//   document.getElementById('task-due-date').value = '';
//   document.getElementById('task-marks').value = '';
//   document.getElementById('task-instructions').value = '';
//   document.getElementById('task-status-select').value = 'Active';
//   modal.style.display = 'flex';
// }

// function editTsk(id) {
//   const t = getTsk(id);
//   if(!t) return alert('Task not found');
//   const modal = document.getElementById('task-modal');
//   if(!modal) return;
//   document.getElementById('task-id').value = t.id;
//   document.getElementById('task-title').value = t.title || '';
//   document.getElementById('task-class-select').value = t.classId || '';
//   document.getElementById('task-type-select').value = t.type || 'Summer';
//   document.getElementById('task-due-date').value = t.dueDate ? t.dueDate.split('T')[0] : '';
//   document.getElementById('task-marks').value = t.marks || '';
//   document.getElementById('task-instructions').value = t.instructions || '';
//   document.getElementById('task-status-select').value = t.status || 'Active';
//   modal.style.display = 'flex';
// }

// async function saveTsk() {
//   const id = document.getElementById('task-id').value;
//   const title = document.getElementById('task-title').value?.trim();
//   const classId = document.getElementById('task-class-select').value;
//   const type = document.getElementById('task-type-select').value;
//   const dueDate = document.getElementById('task-due-date').value;
//   const marks = parseInt(document.getElementById('task-marks').value) || 0;
//   const instructions = document.getElementById('task-instructions').value?.trim();
//   const status = document.getElementById('task-status-select').value;

//   if(!title) return alert('Title is required');
//   if(!classId) return alert('Class is required');
//   if(!type) return alert('Type is required');

//   const payload = { title, classId, type, marks, status, dueDate, instructions };
//   try {
//     if(id) {
//       await _apiCall(`/tasks/${id}`, 'PUT', payload);
//       const idx = DB.tasks.findIndex(t => t.id === id);
//       if(idx >= 0) DB.tasks[idx] = normalizeTask({ ...DB.tasks[idx], ...payload });
//     } else {
//       const res = await _apiCall('/tasks', 'POST', payload);
//       if(res?.id || res?._id) DB.tasks.push(normalizeTask(res));
//     }
//     document.getElementById('task-modal').style.display = 'none';
//     renderTasks();
//   } catch(err) {
//     alert('Error saving task: ' + (err.message || err));
//   }
// }

// async function delTsk(id) {
//   if(!confirm('Delete this task?')) return;
//   try {
//     await _apiCall(`/tasks/${id}`, 'DELETE');
//     DB.tasks = DB.tasks.filter(t => t.id !== id);
//     renderTasks();
//   } catch(err) {
//     alert('Error deleting task: ' + (err.message || err));
//   }
// }

// function closeTaskModal() {
//   const modal = document.getElementById('task-modal');
//   if(modal) modal.style.display = 'none';
// }

// document.addEventListener('DOMContentLoaded', () => {
//   populateTaskClassSelects();
//   renderTasks();
//   const searchEl = document.getElementById('task-search');
//   const classFilterEl = document.getElementById('task-class-filter');
//   const typeFilterEl = document.getElementById('task-type-filter');
//   const statusFilterEl = document.getElementById('task-status-filter');
//   if(searchEl) searchEl.addEventListener('input', renderTasks);
//   if(classFilterEl) classFilterEl.addEventListener('change', renderTasks);
//   if(typeFilterEl) typeFilterEl.addEventListener('change', renderTasks);
//   if(statusFilterEl) statusFilterEl.addEventListener('change', renderTasks);
// });

// js/pages/tasks.js
// Task management — Question Bank + Summer/Winter Assignment Creator

// ── Local state ───────────────────────────────────
const getTsk = id => DB.tasks?.find(t => (t.id || t._id) === id);

let TQ = {
  questions:  [],     // questions loaded from API for current filter
  selected:   {},     // { qId: questionObject }
  chapters:   [],     // chapters for selected class+subject
  loading:    false
};

// ═══════════════════════════════════════════════════
//  MAIN RENDER
// ═══════════════════════════════════════════════════
function renderTasks() {
  const pg = document.getElementById('p-tasks');
  if (!pg) return;

  pg.innerHTML = `
    <div class="sh">
      <div class="st">Tasks & Assignments</div>
      <div style="display:flex;gap:8px;">
        <button class="btn btn-g btn-sm" onclick="openQBankModal()">
          <i class="ti ti-database"></i> Question Bank
        </button>
        <button class="btn btn-p" onclick="openTaskCreator()">
          <i class="ti ti-plus"></i> Create Assignment
        </button>
      </div>
    </div>

    <!-- Stats -->
    <div class="sgrid" style="grid-template-columns:repeat(4,1fr);margin-bottom:16px;">
      ${_taskStatCards()}
    </div>

    <!-- Filters -->
    <div class="fr" style="margin-bottom:14px;">
      <div class="fs">
        <i class="ti ti-search"></i>
        <input type="text" placeholder="Search tasks…"
               oninput="filterTasks()" id="task-search">
      </div>
      <select class="fsel" id="task-class-filter" onchange="filterTasks()">
        <option value="">All Classes</option>
        ${(DB.classes||[]).map(c =>
          `<option value="${c._id||c.id}">${c.name}-${c.section||''}</option>`
        ).join('')}
      </select>
      <select class="fsel" id="task-type-filter" onchange="filterTasks()">
        <option value="">All Types</option>
        <option value="Summer">☀️ Summer</option>
        <option value="Winter">❄️ Winter</option>
      </select>
      <select class="fsel" id="task-status-filter" onchange="filterTasks()">
        <option value="">All Status</option>
        <option value="Active">Active</option>
        <option value="Completed">Completed</option>
        <option value="Cancelled">Cancelled</option>
      </select>
    </div>

    <!-- Table -->
    <div class="card" style="padding:0;overflow:hidden;">
      <table class="dt">
        <thead>
          <tr>
            <th>Title</th><th>Type</th><th>Class</th><th>Subject</th>
            <th>Questions</th><th>Marks</th><th>Due Date</th>
            <th>Status</th><th>Actions</th>
          </tr>
        </thead>
        <tbody id="task-tbody"></tbody>
      </table>
    </div>
  `;

  _renderTaskRows(DB.tasks || []);
}

function _taskStatCards() {
  const tasks   = DB.tasks || [];
  const total   = tasks.length;
  const active  = tasks.filter(t => t.status === 'Active').length;
  const summer  = tasks.filter(t => t.type   === 'Summer').length;
  const winter  = tasks.filter(t => t.type   === 'Winter').length;
  return [
    ['ti-clipboard-list', 'Total Tasks',      total,  'var(--blue)'],
    ['ti-clock',          'Active',           active, 'var(--gold)'],
    ['ti-sun',            'Summer Tasks',     summer, 'var(--orange,#f76707)'],
    ['ti-snowflake',      'Winter Tasks',     winter, 'var(--blue)'],
  ].map(([ic, lb, val, col]) => `
    <div class="sc">
      <div class="sc-ico" style="background:${col}22;">
        <i class="ti ${ic}" style="color:${col};"></i>
      </div>
      <div class="sc-val">${val}</div>
      <div class="sc-lbl">${lb}</div>
    </div>`).join('');
}

// ── Render table rows ─────────────────────────────
function _renderTaskRows(list) {
  const tb = document.getElementById('task-tbody');
  if (!tb) return;
  if (!list.length) {
    tb.innerHTML = `<tr><td colspan="9">
      <div class="empty"><i class="ti ti-clipboard-off"></i>
      <p>No tasks yet. Click "Create Assignment" to get started.</p></div>
    </td></tr>`;
    return;
  }
  const stBadge = { Active:'bo', Completed:'bg', Cancelled:'br' };
  const tyBadge = { Summer:'bo', Winter:'bb' };

  tb.innerHTML = list.map(t => {
    const cls  = (DB.classes||[]).find(c => (c._id||c.id) === t.classId);
    const subj = (DB.subjects||[]).find(s => (s._id||s.id) === t.subjectId);
    const qCnt = t.questions?.length || 0;
    const due  = t.dueDate ? new Date(t.dueDate).toLocaleDateString() : '—';
    return `<tr>
      <td style="font-weight:500;">${t.title}</td>
      <td><span class="badge ${tyBadge[t.type]||'bb'}">${t.type==='Summer'?'☀️':'❄️'} ${t.type}</span></td>
      <td>${cls ? cls.name+(cls.section?'-'+cls.section:'') : '—'}</td>
      <td style="font-size:12px;color:var(--w70);">${subj?.name || t.subject || '—'}</td>
      <td style="text-align:center;">
        <span class="badge bp">${qCnt} Q${qCnt!==1?'s':''}</span>
      </td>
      <td style="color:var(--gold);font-weight:600;">${t.marks||0}</td>
      <td style="font-size:12px;color:var(--w70);">${due}</td>
      <td><span class="badge ${stBadge[t.status]||'bb'}">${t.status}</span></td>
      <td>
        <div style="display:flex;gap:4px;">
          <button class="btn btn-g btn-sm" title="Print assignment"
                  onclick="printTask('${t._id||t.id}')">
            <i class="ti ti-printer"></i>
          </button>
          <button class="btn btn-g btn-sm" title="Edit"
                  onclick="openTaskEditor('${t._id||t.id}')">
            <i class="ti ti-edit"></i>
          </button>
          <button class="btn btn-d btn-sm" title="Delete"
                  onclick="delTsk('${t._id||t.id}')">
            <i class="ti ti-trash"></i>
          </button>
        </div>
      </td>
    </tr>`;
  }).join('');
}

// ── Filter ────────────────────────────────────────
function filterTasks() {
  const q      = document.getElementById('task-search')?.value.toLowerCase() || '';
  const cls    = document.getElementById('task-class-filter')?.value  || '';
  const type   = document.getElementById('task-type-filter')?.value   || '';
  const status = document.getElementById('task-status-filter')?.value || '';
  let list = DB.tasks || [];
  if (q)      list = list.filter(t => t.title?.toLowerCase().includes(q));
  if (cls)    list = list.filter(t => t.classId  === cls);
  if (type)   list = list.filter(t => t.type     === type);
  if (status) list = list.filter(t => t.status   === status);
  _renderTaskRows(list);
}

// ── Delete ────────────────────────────────────────
async function delTsk(id) {
  if (!confirm('Delete this task and its questions?')) return;
  try {
    await _apiCall(`/tasks/${id}`, 'DELETE');
    DB.tasks = (DB.tasks||[]).filter(t => (t._id||t.id) !== id);
    renderTasks();
    toast('Task deleted');
  } catch (err) {
    toast('Delete failed: ' + err.message, 'e');
  }
}

// ═══════════════════════════════════════════════════
//  TASK CREATOR MODAL
// ═══════════════════════════════════════════════════
function openTaskCreator(editId = null) {
  TQ.selected = {};
  TQ.questions = [];

  const task = editId ? getTsk(editId) : null;

  let modal = document.getElementById('modal-task-creator');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-task-creator';
    modal.className = 'mo';
    modal.addEventListener('click', e => {
      if (e.target === modal) modal.classList.remove('open');
    });
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div class="md" style="width:860px;max-height:92vh;display:flex;flex-direction:column;">
      <div class="mh">
        <div class="mt">
          <i class="ti ti-clipboard-plus" style="color:var(--gold);margin-right:8px;"></i>
          ${task ? 'Edit' : 'Create'} Assignment
        </div>
        <button class="xbtn" onclick="document.getElementById('modal-task-creator').classList.remove('open')">
          <i class="ti ti-x"></i>
        </button>
      </div>

      <div style="display:grid;grid-template-columns:300px 1fr;gap:0;flex:1;min-height:0;overflow:hidden;">

        <!-- LEFT: Config panel -->
        <div style="border-right:1px solid var(--w08);padding:18px;overflow-y:auto;display:flex;flex-direction:column;gap:0;">
          <div style="font-size:10px;color:var(--w40);letter-spacing:1px;margin-bottom:12px;">ASSIGNMENT DETAILS</div>

          <div class="fg" style="gap:10px;">
            <div class="fi full">
              <label class="fl">Title *</label>
              <input type="text" class="fc2" id="tc-title"
                     placeholder="e.g. Summer Holiday Assignment"
                     value="${task?.title||''}">
            </div>
            <div class="fi full">
              <label class="fl">Type *</label>
              <select class="fc2" id="tc-type">
                <option value="Summer" ${task?.type==='Summer'?'selected':''}>☀️ Summer Assignment</option>
                <option value="Winter" ${task?.type==='Winter'?'selected':''}>❄️ Winter Assignment</option>
              </select>
            </div>
            <div class="fi full">
              <label class="fl">Class *</label>
              <select class="fc2" id="tc-class" onchange="tcLoadSubjects()">
                <option value="">— Select Class —</option>
                ${(DB.classes||[]).map(c =>
                  `<option value="${c._id||c.id}"
                    ${task?.classId===(c._id||c.id)?'selected':''}>
                    ${c.name}${c.section?'-'+c.section:''}
                  </option>`
                ).join('')}
              </select>
            </div>
            <div class="fi full">
              <label class="fl">Subject *</label>
              <select class="fc2" id="tc-subject" onchange="tcLoadChapters()">
                <option value="">— Select Subject —</option>
              </select>
            </div>
            <div class="fi full">
              <label class="fl">Chapters</label>
              <select class="fc2" id="tc-chapters" multiple
                      style="height:80px;"
                      onchange="tcLoadQuestions()">
              </select>
              <div style="font-size:10px;color:var(--w40);margin-top:3px;">
                Hold Ctrl/Cmd to select multiple
              </div>
            </div>
            <div class="fi full">
              <label class="fl">Difficulty</label>
              <select class="fc2" id="tc-difficulty" onchange="tcLoadQuestions()">
                <option value="">All Levels</option>
                <option value="easy">🟢 Easy</option>
                <option value="medium">🟡 Medium</option>
                <option value="hard">🔴 Hard</option>
              </select>
            </div>
          </div>

          <div style="height:1px;background:var(--w08);margin:14px 0;"></div>
          <div style="font-size:10px;color:var(--w40);letter-spacing:1px;margin-bottom:12px;">PAPER SETTINGS</div>

          <div class="fg" style="gap:10px;">
            <div class="fi full">
              <label class="fl">Due Date</label>
              <input type="date" class="fc2" id="tc-due"
                     value="${task?.dueDate?task.dueDate.split('T')[0]:''}">
            </div>
            <div class="fi full">
              <label class="fl">Instructions</label>
              <textarea class="fc2" id="tc-instructions" rows="3"
                        placeholder="Any special instructions for students..."
              >${task?.instructions||''}</textarea>
            </div>
          </div>

          <!-- Summary box -->
          <div style="background:var(--navy3);border-radius:9px;padding:13px;margin-top:12px;">
            <div style="font-size:10px;color:var(--w40);letter-spacing:1px;margin-bottom:9px;">SELECTION SUMMARY</div>
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px;">
              <span style="color:var(--w40);">Selected Questions</span>
              <span id="tc-sel-count" style="font-weight:700;color:var(--gold);">0</span>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px;">
              <span style="color:var(--w40);">MCQs</span>
              <span id="tc-sel-mcq">0</span>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px;">
              <span style="color:var(--w40);">Short Questions</span>
              <span id="tc-sel-short">0</span>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px;">
              <span style="color:var(--w40);">Long Questions</span>
              <span id="tc-sel-long">0</span>
            </div>
            <div style="height:1px;background:var(--w08);margin:8px 0;"></div>
            <div style="display:flex;justify-content:space-between;font-size:13px;">
              <span style="color:var(--w40);">Total Marks</span>
              <span id="tc-sel-marks" style="font-weight:800;color:var(--gold);font-size:16px;">0</span>
            </div>
          </div>

          <input type="hidden" id="tc-edit-id" value="${task?._id||task?.id||''}">
        </div>

        <!-- RIGHT: Question list -->
        <div style="display:flex;flex-direction:column;overflow:hidden;">
          <div style="padding:14px 18px;border-bottom:1px solid var(--w08);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <div style="font-size:10px;color:var(--w40);letter-spacing:1px;">QUESTION BANK</div>
            <div style="display:flex;gap:7px;">
              <button class="btn btn-g btn-sm" onclick="tcSelectAll()">
                <i class="ti ti-checks"></i> Select All
              </button>
              <button class="btn btn-g btn-sm" onclick="tcClearAll()">
                <i class="ti ti-x"></i> Clear
              </button>
              <!-- Q-type filter tabs -->
              <div style="display:flex;gap:3px;">
                ${['all','mcq','short','long'].map(qt => `
                  <button class="btn btn-sm tc-qtab ${qt==='all'?'btn-p':'btn-g'}"
                          data-qt="${qt}"
                          onclick="tcFilterType('${qt}',this)"
                          style="font-size:11px;padding:5px 10px;">
                    ${qt==='all'?'All':qt==='mcq'?'MCQ':qt==='short'?'Short':'Long'}
                  </button>`).join('')}
              </div>
            </div>
          </div>

          <div id="tc-qlist" style="flex:1;overflow-y:auto;padding:14px 18px;">
            <div class="empty">
              <i class="ti ti-filter"></i>
              <p>Select a class, subject and chapter to load questions.</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div class="mf" style="border-top:1px solid var(--w08);padding:14px 18px;">
        <button class="btn btn-g"
                onclick="document.getElementById('modal-task-creator').classList.remove('open')">
          Cancel
        </button>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-g btn-sm" onclick="tcPreviewPrint()">
            <i class="ti ti-eye"></i> Preview
          </button>
          <button class="btn btn-p" onclick="tcSaveTask()">
            <i class="ti ti-device-floppy"></i> Save Assignment
          </button>
        </div>
      </div>
    </div>
  `;

  modal.classList.add('open');

  // If editing, restore selections
  if (task) {
    setTimeout(() => {
      tcLoadSubjects().then(() => {
        document.getElementById('tc-subject').value = task.subjectId || '';
        return tcLoadChapters();
      }).then(() => tcLoadQuestions());
    }, 100);
  }
}

// Alias for edit
function openTaskEditor(id) { openTaskCreator(id); }

// ── Load subjects for selected class ─────────────
async function tcLoadSubjects() {
  const classId = document.getElementById('tc-class')?.value;
  const sel     = document.getElementById('tc-subject');
  if (!sel) return;

  sel.innerHTML = '<option value="">— Select Subject —</option>';
  document.getElementById('tc-chapters').innerHTML = '';
  document.getElementById('tc-qlist').innerHTML =
    '<div class="empty"><i class="ti ti-filter"></i><p>Select a subject.</p></div>';

  if (!classId) return;

  // Filter subjects for this class from DB
  const cls      = (DB.classes||[]).find(c => (c._id||c.id) === classId);
  const subjects = (DB.subjects||[]).filter(s =>
    s.classes?.includes(cls?.name) ||
    (s.classIds||[]).includes(classId)
  );

  // If DB doesn't have class-subject mapping, load all subjects
  const list = subjects.length ? subjects : (DB.subjects||[]);
  sel.innerHTML =
    '<option value="">— Select Subject —</option>' +
    list.map(s =>
      `<option value="${s._id||s.id}">${s.name}</option>`
    ).join('');
}

// ── Load chapters for selected class+subject ──────
async function tcLoadChapters() {
  const classId   = document.getElementById('tc-class')?.value;
  const subjectId = document.getElementById('tc-subject')?.value;
  const chapSel   = document.getElementById('tc-chapters');
  if (!chapSel) return;

  chapSel.innerHTML = '<option disabled>Loading...</option>';

  if (!classId || !subjectId) {
    chapSel.innerHTML = '';
    return;
  }

  try {
    const chapters = await _apiCall(
      `/questions/chapters?classId=${classId}&subjectId=${subjectId}`
    );
    if (!chapters?.length) {
      chapSel.innerHTML = '<option disabled>No chapters found — add questions first</option>';
      return;
    }
    chapSel.innerHTML = chapters.map(ch =>
      `<option value="${ch}" selected>${ch}</option>`
    ).join('');
    chapSel.size = Math.min(chapters.length, 6);
    // Auto-load questions with all chapters selected
    await tcLoadQuestions();
  } catch (err) {
    chapSel.innerHTML = '<option disabled>Error loading chapters</option>';
    toast('Could not load chapters: ' + err.message, 'e');
  }
}

// ── Load questions from API ───────────────────────
async function tcLoadQuestions() {
  const classId    = document.getElementById('tc-class')?.value;
  const subjectId  = document.getElementById('tc-subject')?.value;
  const chapSel    = document.getElementById('tc-chapters');
  const difficulty = document.getElementById('tc-difficulty')?.value || '';
  const qlist      = document.getElementById('tc-qlist');

  if (!classId || !subjectId || !qlist) return;

  const selectedChaps = Array.from(chapSel?.selectedOptions||[]).map(o => o.value);
  if (!selectedChaps.length) {
    qlist.innerHTML =
      '<div class="empty"><i class="ti ti-filter"></i><p>Select at least one chapter.</p></div>';
    return;
  }

  qlist.innerHTML =
    '<div class="empty"><i class="ti ti-loader ti-spin"></i><p>Loading questions...</p></div>';

  try {
    // Fetch for each chapter in parallel
    const promises = selectedChaps.map(ch => {
      let url = `/questions?classId=${classId}&subjectId=${subjectId}&chapter=${encodeURIComponent(ch)}`;
      if (difficulty) url += `&difficulty=${difficulty}`;
      return _apiCall(url);
    });
    const results  = await Promise.all(promises);
    TQ.questions   = results.flat().filter(Boolean);

    if (!TQ.questions.length) {
      qlist.innerHTML = `
        <div class="empty">
          <i class="ti ti-question-mark"></i>
          <p>No questions found for these filters.</p>
          <p style="font-size:11px;margin-top:6px;">
            <button class="btn btn-g btn-sm" onclick="openQBankModal()">
              + Add Questions to Bank
            </button>
          </p>
        </div>`;
      return;
    }

    // Restore previously selected questions
    TQ.questions.forEach(q => {
      const id = q._id || q.id;
      if (TQ.selected[id]) TQ.selected[id] = q; // refresh object
    });

    tcRenderQList(TQ.questions);
    tcUpdateSummary();
  } catch (err) {
    qlist.innerHTML =
      `<div class="empty"><i class="ti ti-alert-circle"></i><p>Error: ${err.message}</p></div>`;
    toast('Failed to load questions', 'e');
  }
}

// ── Render question cards ─────────────────────────
let tcActiveTypeFilter = 'all';
function tcFilterType(qt, btn) {
  tcActiveTypeFilter = qt;
  document.querySelectorAll('.tc-qtab').forEach(b => {
    b.classList.remove('btn-p');
    b.classList.add('btn-g');
  });
  btn.classList.remove('btn-g');
  btn.classList.add('btn-p');
  tcRenderQList(TQ.questions);
}

function tcRenderQList(questions) {
  const qlist = document.getElementById('tc-qlist');
  if (!qlist) return;

  const filtered = tcActiveTypeFilter === 'all'
    ? questions
    : questions.filter(q => q.type === tcActiveTypeFilter);

  if (!filtered.length) {
    qlist.innerHTML =
      `<div class="empty"><i class="ti ti-question-mark"></i><p>No ${tcActiveTypeFilter} questions.</p></div>`;
    return;
  }

  // Group by chapter
  const grouped = {};
  filtered.forEach(q => {
    const key = q.chapter || 'General';
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(q);
  });

  const diffColor = { easy:'var(--green)', medium:'var(--gold)', hard:'var(--red)' };
  const typeIcon  = { mcq:'ti-list-check', short:'ti-pencil', long:'ti-writing' };

  qlist.innerHTML = Object.entries(grouped).map(([chap, qs]) => `
    <div style="margin-bottom:18px;">
      <div style="font-size:10px;color:var(--w40);letter-spacing:1px;
                  margin-bottom:8px;display:flex;align-items:center;gap:7px;">
        <i class="ti ti-bookmark" style="font-size:12px;"></i>
        ${chap.toUpperCase()}
        <span style="background:var(--w08);border-radius:10px;
                     padding:1px 7px;font-size:9px;">${qs.length}</span>
      </div>
      ${qs.map(q => _tcQCard(q)).join('')}
    </div>
  `).join('');
}

function _tcQCard(q) {
  const id   = q._id || q.id;
  const sel  = !!TQ.selected[id];
  const diffColor = { easy:'var(--green)', medium:'var(--gold)', hard:'var(--red)' };
  const typeLabel = { mcq:'MCQ', short:'Short', long:'Long' };

  let ansBlock = '';
  if (q.type === 'mcq' && q.options?.length) {
    ansBlock = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:3px;margin-top:6px;">
        ${q.options.map((o, i) => `
          <div style="font-size:11px;padding:3px 7px;background:var(--w04);
                      border-radius:4px;${o===q.answer?'border:1px solid var(--green);color:var(--green);':''}">
            ${'ABCD'[i]}) ${o} ${o===q.answer?'✓':''}
          </div>`).join('')}
      </div>`;
  } else if (q.answer) {
    ansBlock = `
      <div style="margin-top:6px;padding:6px 10px;background:var(--navy3);
                  border-radius:5px;font-size:11px;color:var(--w50);
                  border-left:2px solid var(--green);">
        <span style="font-size:9.5px;color:var(--w30);display:block;margin-bottom:2px;">
          MODEL ANSWER
        </span>
        ${q.answer}
      </div>`;
  }

  return `
    <div class="qcard${sel?' sel':''}" id="tcqc-${id}"
         onclick="tcToggleQ('${id}')"
         style="cursor:pointer;margin-bottom:8px;">
      <div style="display:flex;align-items:flex-start;gap:10px;">
        <div style="width:18px;height:18px;border-radius:4px;flex-shrink:0;margin-top:2px;
                    border:2px solid ${sel?'var(--blue)':'var(--w20)'};
                    background:${sel?'var(--blue)':'transparent'};
                    display:flex;align-items:center;justify-content:center;
                    font-size:10px;color:#fff;transition:all .15s;">
          ${sel?'✓':''}
        </div>
        <div style="flex:1;min-width:0;">
          <div style="font-size:13px;font-weight:500;line-height:1.5;margin-bottom:6px;">
            ${q.question}
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <span class="badge bb" style="font-size:9.5px;">${typeLabel[q.type]||q.type}</span>
            <span class="badge" style="font-size:9.5px;background:${diffColor[q.difficulty]||'var(--w08)'}22;color:${diffColor[q.difficulty]||'var(--w50)'};">
              ${q.difficulty||'—'}
            </span>
            <span class="badge bgold" style="font-size:9.5px;">${q.marks} mark${q.marks!==1?'s':''}</span>
            ${q.wordLimit?`<span class="badge bg" style="font-size:9.5px;">~${q.wordLimit} words</span>`:''}
          </div>
          ${ansBlock}
        </div>
      </div>
    </div>`;
}

// ── Toggle question selection ─────────────────────
function tcToggleQ(id) {
  const q = TQ.questions.find(x => (x._id||x.id) === id);
  if (!q) return;
  if (TQ.selected[id]) {
    delete TQ.selected[id];
  } else {
    TQ.selected[id] = q;
  }
  const card = document.getElementById('tcqc-' + id);
  if (card) {
    card.classList.toggle('sel', !!TQ.selected[id]);
    const chk = card.querySelector('div[style*="border-radius:4px"]');
    if (chk) {
      chk.style.background   = TQ.selected[id] ? 'var(--blue)' : 'transparent';
      chk.style.borderColor  = TQ.selected[id] ? 'var(--blue)' : 'var(--w20)';
      chk.textContent        = TQ.selected[id] ? '✓' : '';
    }
  }
  tcUpdateSummary();
}

function tcSelectAll() {
  TQ.questions.forEach(q => { TQ.selected[q._id||q.id] = q; });
  tcRenderQList(TQ.questions);
  tcUpdateSummary();
}

function tcClearAll() {
  TQ.selected = {};
  tcRenderQList(TQ.questions);
  tcUpdateSummary();
}

// ── Update summary panel ──────────────────────────
function tcUpdateSummary() {
  const sel   = Object.values(TQ.selected);
  const total = sel.length;
  const marks = sel.reduce((s, q) => s + (q.marks||0), 0);
  const mcq   = sel.filter(q => q.type === 'mcq').length;
  const short = sel.filter(q => q.type === 'short').length;
  const long  = sel.filter(q => q.type === 'long').length;

  const set = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  set('tc-sel-count', total);
  set('tc-sel-mcq',   mcq);
  set('tc-sel-short', short);
  set('tc-sel-long',  long);
  set('tc-sel-marks', marks);
}

// ── Save task to API ──────────────────────────────
async function tcSaveTask() {
  const title    = document.getElementById('tc-title')?.value.trim();
  const type     = document.getElementById('tc-type')?.value;
  const classId  = document.getElementById('tc-class')?.value;
  const subjectId= document.getElementById('tc-subject')?.value;
  const dueDate  = document.getElementById('tc-due')?.value;
  const instructions = document.getElementById('tc-instructions')?.value.trim();
  const editId   = document.getElementById('tc-edit-id')?.value;

  if (!title)     { toast('Title is required', 'e');   return; }
  if (!type)      { toast('Select assignment type', 'e'); return; }
  if (!classId)   { toast('Select a class', 'e');      return; }
  if (!subjectId) { toast('Select a subject', 'e');    return; }

  const selectedQs = Object.values(TQ.selected);
  if (!selectedQs.length) {
    toast('Select at least one question', 'e');
    return;
  }

  const totalMarks = selectedQs.reduce((s, q) => s + (q.marks||0), 0);

  // Embed question snapshots into the task
  const questions = selectedQs.map(q => ({
    questionId: q._id || q.id,
    question:   q.question,
    type:       q.type,
    difficulty: q.difficulty,
    marks:      q.marks,
    options:    q.options || [],
    answer:     q.answer  || '',
    chapter:    q.chapter || '',
    wordLimit:  q.wordLimit || null,
  }));

  const payload = {
    title, type, classId, subjectId, dueDate, instructions,
    marks:     totalMarks,
    questions,
    // status:    'Active',
  };

  try {
    let result;
    if (editId) {
      result = await _apiCall(`/tasks/${editId}`, 'PUT', payload);
      const idx = (DB.tasks||[]).findIndex(t => (t._id||t.id) === editId);
      if (idx !== -1) DB.tasks[idx] = result;
      toast('Assignment updated ✓');
    } else {
      result = await _apiCall('/tasks', 'POST', payload);
      if (!DB.tasks) DB.tasks = [];
      DB.tasks.unshift(result);
      toast('Assignment created ✓');
    }
    document.getElementById('modal-task-creator').classList.remove('open');
    renderTasks();
  } catch (err) {
    toast('Save failed: ' + err.message, 'e');
  }
}

// ── Preview & Print assignment sheet ─────────────
function tcPreviewPrint(taskId = null) {
  let task = null;
  let questionsToUse = [];

  if (taskId) {
    // Printing a saved task
    task = getTsk(taskId);
    questionsToUse = task?.questions || [];
  } else {
    // Printing from the creator modal (not yet saved)
    questionsToUse = Object.values(TQ.selected).map(q => ({
      ...q,
      questionId: q._id || q.id
    }));
    // Gather header info from modal
    const clsId  = document.getElementById('tc-class')?.value;
    const subjId = document.getElementById('tc-subject')?.value;
    task = {
      title:        document.getElementById('tc-title')?.value || 'Assignment',
      type:         document.getElementById('tc-type')?.value  || 'Summer',
      dueDate:      document.getElementById('tc-due')?.value,
      instructions: document.getElementById('tc-instructions')?.value,
      classId:      clsId,
      subjectId:    subjId,
      marks:        questionsToUse.reduce((s,q)=>s+(q.marks||0),0),
      questions:    questionsToUse
    };
  }

  if (!questionsToUse.length) {
    toast('No questions to preview', 'e');
    return;
  }

  printTask(null, task);
}

// ── Print / generate assignment paper ────────────
function printTask(id, taskObj = null) {
  const task = taskObj || getTsk(id);
  if (!task) { toast('Task not found', 'e'); return; }

  const cls   = (DB.classes||[]).find(c  => (c._id||c.id)  === task.classId);
  const subj  = (DB.subjects||[]).find(s => (s._id||s.id)  === task.subjectId);
  const school= DB.settings?.name || 'EduNexus Academy';
  const qs    = task.questions || [];
  const mcqs  = qs.filter(q => q.type === 'mcq');
  const shorts= qs.filter(q => q.type === 'short');
  const longs = qs.filter(q => q.type === 'long');
  const total = task.marks || qs.reduce((s,q)=>s+(q.marks||0),0);
  const due   = task.dueDate ? new Date(task.dueDate).toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'}) : '—';
  const typeEmoji = task.type === 'Summer' ? '☀️' : '❄️';

  let html = `<!DOCTYPE html><html><head><meta charset="UTF-8">
  <title>${task.title}</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    body { font-family:'Times New Roman',serif; padding:32px 40px; color:#111; font-size:13px; }
    .header { text-align:center; border-bottom:3px double #111; padding-bottom:14px; margin-bottom:16px; }
    .school { font-size:20px; font-weight:700; letter-spacing:.5px; }
    .task-title { font-size:15px; font-weight:600; margin-top:5px; }
    .meta { display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px; font-size:11.5px; margin-top:10px; padding:7px 0; border-top:1px solid #ccc; border-bottom:1px solid #ccc; }
    .instructions { background:#f8f8f8; border-left:3px solid #555; padding:8px 13px; margin-bottom:16px; font-size:12px; font-style:italic; }
    .section-title { font-size:13px; font-weight:700; text-decoration:underline; margin:18px 0 10px; }
    .q { margin-bottom:14px; line-height:1.75; }
    .q-num { font-weight:700; }
    .opts { display:grid; grid-template-columns:1fr 1fr; gap:2px; margin-top:5px; padding-left:18px; font-size:12px; }
    .line { border-bottom:1px dashed #aaa; margin:9px 0; height:24px; }
    .footer { margin-top:32px; border-top:2px solid #999; padding-top:12px; display:flex; justify-content:space-between; font-size:11px; color:#555; }
    @media print { body{padding:0;} @page{margin:2cm;} }
  </style></head><body>
  <div class="header">
    <div class="school">${school}</div>
    <div class="task-title">${typeEmoji} ${task.title}</div>
    <div class="meta">
      <span><b>Class:</b> ${cls?cls.name+(cls.section?'-'+cls.section:''):'—'}</span>
      <span><b>Subject:</b> ${subj?.name||task.subject||'—'}</span>
      <span><b>Type:</b> ${task.type} Assignment</span>
      <span><b>Total Marks:</b> ${total}</span>
      <span><b>Due Date:</b> ${due}</span>
    </div>
  </div>
  ${task.instructions ? `<div class="instructions"><b>Instructions:</b> ${task.instructions}</div>` : ''}
  `;

  let qNum = 1;

  if (mcqs.length) {
    const secM = mcqs.reduce((s,q)=>s+(q.marks||0),0);
    html += `<div class="section-title">Section A — Multiple Choice Questions (${secM} Marks)</div>`;
    mcqs.forEach(q => {
      html += `<div class="q">
        <span class="q-num">Q${qNum++}.</span> ${q.question}
        <span style="color:#666;font-size:10.5px;"> [${q.marks} mark${q.marks!==1?'s':''}]</span>`;
      if (q.options?.length) {
        html += `<div class="opts">${q.options.map((o,i)=>
          `<span>${'ABCD'[i]}) ${o}</span>`).join('')}</div>`;
      }
      html += `</div>`;
    });
  }

  if (shorts.length) {
    const secM = shorts.reduce((s,q)=>s+(q.marks||0),0);
    html += `<div class="section-title">Section B — Short Answer Questions (${secM} Marks)</div>`;
    shorts.forEach(q => {
      html += `<div class="q">
        <span class="q-num">Q${qNum++}.</span> ${q.question}
        <span style="color:#666;font-size:10.5px;"> [${q.marks} marks${q.wordLimit?`, ~${q.wordLimit} words`:''}]</span>`;
      for (let l = 0; l < Math.min(q.marks, 5); l++) html += `<div class="line"></div>`;
      html += `</div>`;
    });
  }

  if (longs.length) {
    const secM = longs.reduce((s,q)=>s+(q.marks||0),0);
    html += `<div class="section-title">Section C — Long Answer Questions (${secM} Marks)</div>`;
    longs.forEach(q => {
      html += `<div class="q">
        <span class="q-num">Q${qNum++}.</span> ${q.question}
        <span style="color:#666;font-size:10.5px;"> [${q.marks} marks${q.wordLimit?`, ~${q.wordLimit} words`:''}]</span>`;
      for (let l = 0; l < Math.min(Math.ceil(q.marks/3), 10); l++) html += `<div class="line"></div>`;
      html += `</div>`;
    });
  }

  html += `
    <div class="footer">
      <span>Student's Name: _______________________________</span>
      <span>Roll No: ____________</span>
      <span>Teacher's Signature: _______________</span>
    </div>
  </body></html>`;

  const win = window.open('', '_blank');
  win.document.write(html);
  win.document.close();
  setTimeout(() => { win.focus(); win.print(); }, 400);
}

// ═══════════════════════════════════════════════════
//  QUESTION BANK MANAGER MODAL
// ═══════════════════════════════════════════════════
function openQBankModal() {
  let modal = document.getElementById('modal-qbank');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-qbank';
    modal.className = 'mo';
    modal.addEventListener('click', e => {
      if (e.target === modal) modal.classList.remove('open');
    });
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div class="md" style="width:780px;max-height:92vh;display:flex;flex-direction:column;">
      <div class="mh">
        <div class="mt">
          <i class="ti ti-database" style="color:var(--gold);margin-right:8px;"></i>
          Question Bank Manager
        </div>
        <button class="xbtn"
                onclick="document.getElementById('modal-qbank').classList.remove('open')">
          <i class="ti ti-x"></i>
        </button>
      </div>

      <!-- Tabs -->
      <div style="display:flex;gap:0;border-bottom:1px solid var(--w08);">
        ${[['browse','ti-list','Browse'],['add','ti-plus','Add Question'],['import','ti-upload','Bulk Import']].map(([id,ic,lb],i)=>`
          <button class="btn btn-sm qb-tab ${i===0?'active':''}"
                  data-tab="${id}"
                  onclick="qbSwitchTab('${id}',this)"
                  style="border-radius:0;border-bottom:2px solid ${i===0?'var(--gold)':'transparent'};
                         padding:11px 18px;font-size:12.5px;background:none;
                         color:${i===0?'var(--gold)':'var(--w50)'};">
            <i class="ti ${ic}" style="margin-right:5px;"></i>${lb}
          </button>`).join('')}
      </div>

      <!-- Browse Tab -->
      <div id="qb-tab-browse" style="flex:1;overflow-y:auto;padding:16px;">
        <div class="fr" style="margin-bottom:12px;flex-wrap:wrap;gap:8px;">
          <select class="fsel" id="qb-cls-flt" onchange="qbLoadList()">
            <option value="">All Classes</option>
            ${(DB.classes||[]).map(c=>
              `<option value="${c._id||c.id}">${c.name}${c.section?'-'+c.section:''}</option>`
            ).join('')}
          </select>
          <select class="fsel" id="qb-subj-flt" onchange="qbLoadList()">
            <option value="">All Subjects</option>
            ${(DB.subjects||[]).map(s=>
              `<option value="${s._id||s.id}">${s.name}</option>`
            ).join('')}
          </select>
          <select class="fsel" id="qb-type-flt" onchange="qbLoadList()">
            <option value="">All Types</option>
            <option value="mcq">MCQ</option>
            <option value="short">Short</option>
            <option value="long">Long</option>
          </select>
          <select class="fsel" id="qb-diff-flt" onchange="qbLoadList()">
            <option value="">All Levels</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
          <div style="margin-left:auto;font-size:12px;color:var(--w40);" id="qb-count"></div>
        </div>
        <div id="qb-list">
          <div class="empty"><i class="ti ti-filter"></i><p>Use filters to browse questions.</p></div>
        </div>
      </div>

      <!-- Add Question Tab -->
      <div id="qb-tab-add" style="display:none;padding:18px;overflow-y:auto;">
        <div class="fg" style="gap:12px;">
          <div class="fi">
            <label class="fl">Class *</label>
            <select class="fc2" id="qb-add-cls">
              <option value="">Select Class</option>
              ${(DB.classes||[]).map(c=>
                `<option value="${c._id||c.id}">${c.name}${c.section?'-'+c.section:''}</option>`
              ).join('')}
            </select>
          </div>
          <div class="fi">
            <label class="fl">Subject *</label>
            <select class="fc2" id="qb-add-subj">
              <option value="">Select Subject</option>
              ${(DB.subjects||[]).map(s=>
                `<option value="${s._id||s.id}">${s.name}</option>`
              ).join('')}
            </select>
          </div>
          <div class="fi">
            <label class="fl">Chapter *</label>
            <input type="text" class="fc2" id="qb-add-chap" placeholder="e.g. Algebra, Forces">
          </div>
          <div class="fi">
            <label class="fl">Topic (optional)</label>
            <input type="text" class="fc2" id="qb-add-topic" placeholder="e.g. Linear Equations">
          </div>
          <div class="fi">
            <label class="fl">Type *</label>
            <select class="fc2" id="qb-add-type" onchange="qbToggleOptions()">
              <option value="mcq">MCQ</option>
              <option value="short">Short Question</option>
              <option value="long">Long Question</option>
            </select>
          </div>
          <div class="fi">
            <label class="fl">Difficulty</label>
            <select class="fc2" id="qb-add-diff">
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
          <div class="fi">
            <label class="fl">Marks</label>
            <input type="number" class="fc2" id="qb-add-marks" value="1" min="1">
          </div>
          <div class="fi">
            <label class="fl">Word Limit (optional)</label>
            <input type="number" class="fc2" id="qb-add-wlimit" placeholder="e.g. 100">
          </div>
          <div class="fi full">
            <label class="fl">Question Text *</label>
            <textarea class="fc2" id="qb-add-qtext" rows="3"
                      placeholder="Write the question here..."></textarea>
          </div>
          <!-- MCQ options -->
          <div id="qb-mcq-block" class="fi full">
            <label class="fl">Options (one per line) *</label>
            <textarea class="fc2" id="qb-add-opts" rows="4"
                      placeholder="Option A&#10;Option B&#10;Option C&#10;Option D"></textarea>
          </div>
          <div class="fi full">
            <label class="fl">Answer / Model Answer *</label>
            <textarea class="fc2" id="qb-add-ans" rows="2"
                      placeholder="Correct answer or marking scheme..."></textarea>
          </div>
        </div>
        <div class="mf" style="padding:0;margin-top:16px;">
          <button class="btn btn-g" onclick="qbClearAddForm()">Clear</button>
          <button class="btn btn-p" onclick="qbSaveQuestion()">
            <i class="ti ti-plus"></i> Add Question
          </button>
        </div>
      </div>

      <!-- Bulk Import Tab -->
      <div id="qb-tab-import" style="display:none;padding:18px;overflow-y:auto;">
        <div style="background:var(--navy3);border-radius:9px;padding:16px;margin-bottom:16px;font-size:12.5px;line-height:1.8;color:var(--w70);">
          <b style="color:var(--gold);">JSON Format for Bulk Import:</b><br>
          Upload a JSON file with an array of questions. Each question needs:
          <code style="background:var(--w08);padding:1px 6px;border-radius:3px;color:var(--gold);">
            classId, subjectId, chapter, type, difficulty, question, marks, answer
          </code>
          <br>For MCQs also include:
          <code style="background:var(--w08);padding:1px 6px;border-radius:3px;color:var(--gold);">
            options: ["Option A", "Option B", "Option C", "Option D"]
          </code>
        </div>

        <!-- Sample JSON download -->
        <button class="btn btn-g btn-sm" style="margin-bottom:14px;"
                onclick="qbDownloadSample()">
          <i class="ti ti-download"></i> Download Sample JSON
        </button>

        <div class="fi full" style="margin-bottom:14px;">
          <label class="fl">Default Class (applied if not in JSON)</label>
          <select class="fc2" id="qb-imp-cls">
            <option value="">— None —</option>
            ${(DB.classes||[]).map(c=>
              `<option value="${c._id||c.id}">${c.name}${c.section?'-'+c.section:''}</option>`
            ).join('')}
          </select>
        </div>
        <div class="fi full" style="margin-bottom:16px;">
          <label class="fl">Default Subject (applied if not in JSON)</label>
          <select class="fc2" id="qb-imp-subj">
            <option value="">— None —</option>
            ${(DB.subjects||[]).map(s=>
              `<option value="${s._id||s.id}">${s.name}</option>`
            ).join('')}
          </select>
        </div>

        <label class="btn btn-p" style="cursor:pointer;display:inline-flex;align-items:center;gap:7px;">
          <i class="ti ti-upload"></i> Choose JSON File & Import
          <input type="file" accept=".json" style="display:none;"
                 onchange="qbBulkImport(event)">
        </label>

        <div id="qb-import-result" style="margin-top:14px;"></div>
      </div>

    </div>
  `;

  modal.classList.add('open');
  qbLoadList();
}

function qbSwitchTab(tabId, btn) {
  ['browse','add','import'].forEach(t => {
    const el = document.getElementById('qb-tab-' + t);
    if (el) el.style.display = t === tabId ? '' : 'none';
  });
  document.querySelectorAll('.qb-tab').forEach(b => {
    b.style.borderBottomColor = 'transparent';
    b.style.color = 'var(--w50)';
  });
  btn.style.borderBottomColor = 'var(--gold)';
  btn.style.color = 'var(--gold)';
}

function qbToggleOptions() {
  const type = document.getElementById('qb-add-type')?.value;
  const block = document.getElementById('qb-mcq-block');
  if (block) block.style.display = type === 'mcq' ? '' : 'none';
}

// ── Browse: load questions list ───────────────────
async function qbLoadList() {
  const container = document.getElementById('qb-list');
  const cntEl     = document.getElementById('qb-count');
  if (!container) return;

  const cls    = document.getElementById('qb-cls-flt')?.value  || '';
  const subj   = document.getElementById('qb-subj-flt')?.value || '';
  const type   = document.getElementById('qb-type-flt')?.value || '';
  const diff   = document.getElementById('qb-diff-flt')?.value || '';

  let url = '/questions?';
  if (cls)  url += `classId=${cls}&`;
  if (subj) url += `subjectId=${subj}&`;
  if (type) url += `type=${type}&`;
  if (diff) url += `difficulty=${diff}&`;

  container.innerHTML =
    '<div class="empty"><i class="ti ti-loader ti-spin"></i><p>Loading...</p></div>';

  try {
    const questions = await _apiCall(url);
    if (!questions?.length) {
      container.innerHTML =
        '<div class="empty"><i class="ti ti-question-mark"></i><p>No questions found.</p></div>';
      if (cntEl) cntEl.textContent = '0 questions';
      return;
    }
    if (cntEl) cntEl.textContent = `${questions.length} question${questions.length!==1?'s':''}`;

    container.innerHTML = questions.map(q => {
      const id = q._id || q.id;
      return `
        <div style="background:var(--navy3);border-radius:8px;padding:12px 14px;margin-bottom:8px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
            <div style="font-size:13px;font-weight:500;flex:1;">${q.question}</div>
            <div style="display:flex;gap:4px;flex-shrink:0;">
              <button class="btn btn-d btn-sm" onclick="qbDeleteQ('${id}')">
                <i class="ti ti-trash"></i>
              </button>
            </div>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">
            <span class="badge bb"    style="font-size:9.5px;">${q.type?.toUpperCase()}</span>
            <span class="badge bgold" style="font-size:9.5px;">${q.difficulty}</span>
            <span class="badge bp"    style="font-size:9.5px;">${q.chapter||'—'}</span>
            <span class="badge bg"    style="font-size:9.5px;">${q.marks} marks</span>
          </div>
        </div>`;
    }).join('');
  } catch (err) {
    container.innerHTML =
      `<div class="empty"><i class="ti ti-alert-circle"></i><p>Error: ${err.message}</p></div>`;
  }
}

// ── Add single question ───────────────────────────
async function qbSaveQuestion() {
  const classId   = document.getElementById('qb-add-cls')?.value;
  const subjectId = document.getElementById('qb-add-subj')?.value;
  const chapter   = document.getElementById('qb-add-chap')?.value.trim();
  const qtext     = document.getElementById('qb-add-qtext')?.value.trim();
  const answer    = document.getElementById('qb-add-ans')?.value.trim();
  const type      = document.getElementById('qb-add-type')?.value;

  if (!classId || !subjectId || !chapter || !qtext || !answer) {
    toast('Fill all required fields (*)', 'e');
    return;
  }

  const payload = {
    classId, subjectId, chapter,
    topic:      document.getElementById('qb-add-topic')?.value.trim() || '',
    type,
    difficulty: document.getElementById('qb-add-diff')?.value || 'medium',
    marks:      parseInt(document.getElementById('qb-add-marks')?.value)  || 1,
    wordLimit:  parseInt(document.getElementById('qb-add-wlimit')?.value) || null,
    question:   qtext,
    answer,
  };

  if (type === 'mcq') {
    const optsRaw = document.getElementById('qb-add-opts')?.value;
    payload.options = optsRaw.split('\n').map(o => o.trim()).filter(Boolean);
    if (payload.options.length < 2) {
      toast('MCQ needs at least 2 options', 'e');
      return;
    }
  }

  try {
    await _apiCall('/questions', 'POST', payload);
    qbClearAddForm();
    qbLoadList();
    toast('Question added to bank ✓', 's');
  } catch (err) {
    toast('Failed to save: ' + err.message, 'e');
  }
}

function qbClearAddForm() {
  ['qb-add-cls','qb-add-subj','qb-add-chap','qb-add-topic',
   'qb-add-qtext','qb-add-opts','qb-add-ans','qb-add-wlimit']
    .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  const marks = document.getElementById('qb-add-marks');
  if (marks) marks.value = '1';
}

// ── Delete question from bank ─────────────────────
async function qbDeleteQ(id) {
  if (!confirm('Remove this question from the bank?')) return;
  try {
    await _apiCall(`/questions/${id}`, 'DELETE');
    qbLoadList();
    toast('Question removed', 's');
  } catch (err) {
    toast('Delete failed: ' + err.message, 'e');
  }
}

// ── Bulk import JSON ──────────────────────────────
async function qbBulkImport(event) {
  const file = event.target.files[0];
  if (!file) return;

  const defaultCls  = document.getElementById('qb-imp-cls')?.value  || null;
  const defaultSubj = document.getElementById('qb-imp-subj')?.value || null;
  const result      = document.getElementById('qb-import-result');

  const reader = new FileReader();
  reader.onload = async e => {
    try {
      let data = JSON.parse(e.target.result);
      if (!Array.isArray(data)) data = data.questions || [];
      if (!data.length) { toast('No questions found in file', 'e'); return; }

      // Apply defaults
      const prepared = data.map(q => ({
        ...q,
        classId:   q.classId   || defaultCls,
        subjectId: q.subjectId || defaultSubj,
      }));

      const res = await _apiCall('/questions/bulk', 'POST', { questions: prepared });
      if (result) {
        result.innerHTML = `
          <div style="background:var(--green-dim,#e8f5e9);border-radius:8px;padding:12px 16px;color:var(--green);">
            <i class="ti ti-circle-check" style="margin-right:6px;"></i>
            <b>${res.inserted}</b> questions imported successfully!
          </div>`;
      }
      qbLoadList();
      toast(`✓ ${res.inserted} questions imported`, 's');
    } catch (err) {
      toast('Import failed: ' + err.message, 'e');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

// ── Download sample JSON template ─────────────────
function qbDownloadSample() {
  const sample = [
    {
      classId:    "<MongoDB ObjectId of the class>",
      subjectId:  "<MongoDB ObjectId of the subject>",
      chapter:    "Algebra",
      topic:      "Linear Equations",
      type:       "mcq",
      difficulty: "easy",
      marks:      1,
      question:   "Solve: x + 5 = 12",
      options:    ["5","6","7","8"],
      answer:     "7"
    },
    {
      classId:    "<MongoDB ObjectId of the class>",
      subjectId:  "<MongoDB ObjectId of the subject>",
      chapter:    "Algebra",
      topic:      "Linear Equations",
      type:       "short",
      difficulty: "medium",
      marks:      3,
      wordLimit:  80,
      question:   "Solve for x: 2x + 4 = 14. Show full working.",
      answer:     "2x = 10, x = 5"
    },
    {
      classId:    "<MongoDB ObjectId of the class>",
      subjectId:  "<MongoDB ObjectId of the subject>",
      chapter:    "Geometry",
      topic:      "Pythagoras Theorem",
      type:       "long",
      difficulty: "hard",
      marks:      10,
      wordLimit:  200,
      question:   "State and prove the Pythagorean theorem. Apply it to find the hypotenuse of a right triangle with legs 5 cm and 12 cm.",
      answer:     "a² + b² = c². Proof by similar triangles. c = √(25+144) = 13 cm."
    }
  ];
  const blob = new Blob([JSON.stringify(sample, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'questions_import_sample.json';
  a.click();
}
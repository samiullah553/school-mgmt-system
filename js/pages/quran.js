// pages/quran.js
// Simple frontend scaffold for Quran Learning section

function renderQuran() {
  // Ensure courses are loaded, then render catalog
  (async () => {
    try {
      await loadQuranCourses();
    } catch (e) { /* ignore */ }
    // If admin, preload enrollment requests
    const role = (window.AUTH && AUTH.user && AUTH.user.role) || '';
    if (['admin','teacher'].includes(String(role).toLowerCase())) {
      try { await loadEnrollmentRequests(); } catch (e) { /* ignore */ }
      try { await loadHifzList(); } catch (e) { /* ignore */ }
    }
    renderQuranCatalog();
  })();
}

async function loadEnrollmentRequests() {
  try {
    const res = await _apiCall('/quran/enroll-requests');
    if (res && res.data && res.data.items) {
      DB.quranEnrollRequests = res.data.items;
      return DB.quranEnrollRequests;
    }
    DB.quranEnrollRequests = [];
    return [];
  } catch (err) { console.error('loadEnrollmentRequests', err); DB.quranEnrollRequests = []; return []; }
}

async function acceptEnrollmentRequest(id) {
  try {
    const res = await showCoursePickerModal(id);
    if (res === null) return; // user cancelled modal, no-op
    if (res && res.success) {
      const enr = res.data && res.data.enrollment;
      if (enr) toast('Request accepted and user enrolled into course');
      else toast('Request accepted');
      await loadEnrollmentRequests();
      renderQuranCatalog();
    } else toast('Accept failed', 'e');
  } catch (err) { console.error(err); toast('Accept failed', 'e'); }
}

// Hifz: load list
async function loadHifzList() {
  try {
    const res = await _apiCall('/quran/hifz', 'GET', null, { skipAuthRedirect: true });
    if (res && res.data && Array.isArray(res.data.items)) {
      DB.hifzList = res.data.items;
      return DB.hifzList;
    }
    DB.hifzList = [];
    return [];
  } catch (err) { console.error('loadHifzList', err); DB.hifzList = []; return []; }
}

function openCreateHifzModal() {
  const role = (window.AUTH && AUTH.user && AUTH.user.role) || '';
  if (!['admin','teacher'].includes(String(role).toLowerCase())) return toast('Permission denied','e');
  const existing = document.getElementById('create-hifz-modal'); if (existing) existing.remove();
  const overlay = document.createElement('div'); overlay.id = 'create-hifz-modal'; overlay.className = 'modal-overlay';
  const modal = document.createElement('div'); modal.className = 'modal-card';
  modal.innerHTML = `
    <div class="modal-head"><div style="font-weight:700">Add Hifz Record</div></div>
    <div class="modal-body">
      <div style="display:grid;grid-template-columns:1fr;gap:10px">
        <div><label>Student name</label><input id="hf-name" class="fc2"/></div>
        <div style="display:flex;gap:8px"><div style="flex:1"><label>Current Juz</label><input id="hf-juz" class="fc2" type="number"/></div><div style="flex:2"><label>Current Surah</label><input id="hf-surah" class="fc2"/></div></div>
        <div style="display:flex;gap:8px"><div style="flex:1"><label>Current Ayah</label><input id="hf-ayah" class="fc2"/></div><div style="flex:1"><label>Today's Sabaq</label><input id="hf-sabaq" class="fc2" placeholder="Ayah 1 - 10"/></div></div>
        <div style="display:flex;gap:8px"><div style="flex:1"><label>Sabqi</label><input id="hf-sabqi" class="fc2" placeholder="Previous 2 pages"/></div><div style="flex:1"><label>Manzil</label><input id="hf-manzil" class="fc2" placeholder="Previous 5 Juz"/></div></div>
        <div><label>Teacher rating (e.g. ★★★★☆)</label><input id="hf-rating" class="fc2" placeholder="★★★★☆"/></div>
        <div><label>Notes</label><textarea id="hf-notes" class="fc2"></textarea></div>
      </div>
    </div>
    <div class="modal-actions"><button class="btn secondary" id="hf-cancel">Cancel</button><button class="btn" id="hf-save">Save</button></div>
  `;
  overlay.appendChild(modal); document.body.appendChild(overlay);
  modal.querySelector('#hf-cancel').addEventListener('click', () => overlay.remove());
  modal.querySelector('#hf-save').addEventListener('click', async () => {
    const name = document.getElementById('hf-name').value.trim();
    if (!name) return toast('Student name required','e');
    const payload = {
      studentName: name,
      currentJuz: Number(document.getElementById('hf-juz').value) || undefined,
      currentSurah: document.getElementById('hf-surah').value.trim(),
      currentAyah: document.getElementById('hf-ayah').value.trim(),
      todaysSabaq: document.getElementById('hf-sabaq').value.trim(),
      sabqi: document.getElementById('hf-sabqi').value.trim(),
      manzil: document.getElementById('hf-manzil').value.trim(),
      teacherRating: document.getElementById('hf-rating').value.trim(),
      notes: document.getElementById('hf-notes').value.trim()
    };
    try {
      const res = await _apiCall('/quran/hifz', 'POST', payload);
      overlay.remove();
      if (res && res.success) {
        toast('Hifz record saved');
        await loadHifzList();
        renderQuranCatalog();
      } else toast('Save failed','e');
    } catch (err) { console.error(err); overlay.remove(); toast('Save failed','e'); }
  });
}

function openEditHifzModal(id) {
  const existing = document.getElementById('edit-hifz-modal'); if (existing) existing.remove();
  const record = (Array.isArray(DB.hifzList) && DB.hifzList.find(r => (r._id||r.id) === id)) || null;
  if (!record) return toast('Record not found','e');
  const overlay = document.createElement('div'); overlay.id = 'edit-hifz-modal'; overlay.className = 'modal-overlay';
  const modal = document.createElement('div'); modal.className = 'modal-card';
  modal.innerHTML = `
    <div class="modal-head"><div style="font-weight:700">Edit Hifz Record</div></div>
    <div class="modal-body">
      <div style="display:grid;grid-template-columns:1fr;gap:10px">
        <div><label>Student name</label><input id="eh-name" class="fc2" value="${escapeHtml(record.studentName||'')}"/></div>
        <div style="display:flex;gap:8px"><div style="flex:1"><label>Current Juz</label><input id="eh-juz" class="fc2" type="number" value="${record.currentJuz||''}"/></div><div style="flex:2"><label>Current Surah</label><input id="eh-surah" class="fc2" value="${escapeHtml(record.currentSurah||'')}"/></div></div>
        <div style="display:flex;gap:8px"><div style="flex:1"><label>Current Ayah</label><input id="eh-ayah" class="fc2" value="${escapeHtml(record.currentAyah||'')}"/></div><div style="flex:1"><label>Today's Sabaq</label><input id="eh-sabaq" class="fc2" value="${escapeHtml(record.todaysSabaq||'')}"/></div></div>
        <div style="display:flex;gap:8px"><div style="flex:1"><label>Sabqi</label><input id="eh-sabqi" class="fc2" value="${escapeHtml(record.sabqi||'')}"/></div><div style="flex:1"><label>Manzil</label><input id="eh-manzil" class="fc2" value="${escapeHtml(record.manzil||'')}"/></div></div>
        <div><label>Teacher rating</label><input id="eh-rating" class="fc2" value="${escapeHtml(record.teacherRating||'')}"/></div>
        <div><label>Notes</label><textarea id="eh-notes" class="fc2">${escapeHtml(record.notes||'')}</textarea></div>
      </div>
    </div>
    <div class="modal-actions"><button class="btn secondary" id="eh-cancel">Cancel</button><button class="btn" id="eh-save">Save</button><button class="btn btn-d" id="eh-delete">Delete</button></div>
  `;
  overlay.appendChild(modal); document.body.appendChild(overlay);

  modal.querySelector('#eh-cancel').addEventListener('click', () => overlay.remove());
  modal.querySelector('#eh-delete').addEventListener('click', async () => {
    if (!confirm('Delete this Hifz record?')) return;
    try { const r = await _apiCall(`/quran/hifz/${id}`, 'DELETE'); overlay.remove(); if (r && r.success) { toast('Deleted'); await loadHifzList(); renderQuranCatalog(); } else toast('Delete failed','e'); } catch (err) { console.error(err); toast('Delete failed','e'); }
  });
  modal.querySelector('#eh-save').addEventListener('click', async () => {
    const payload = { studentName: document.getElementById('eh-name').value.trim(), currentJuz: Number(document.getElementById('eh-juz').value) || undefined, currentSurah: document.getElementById('eh-surah').value.trim(), currentAyah: document.getElementById('eh-ayah').value.trim(), todaysSabaq: document.getElementById('eh-sabaq').value.trim(), sabqi: document.getElementById('eh-sabqi').value.trim(), manzil: document.getElementById('eh-manzil').value.trim(), teacherRating: document.getElementById('eh-rating').value.trim(), notes: document.getElementById('eh-notes').value.trim() };
    try { const r = await _apiCall(`/quran/hifz/${id}`, 'PUT', payload); overlay.remove(); if (r && r.success) { toast('Saved'); await loadHifzList(); renderQuranCatalog(); } else toast('Save failed','e'); } catch (err) { console.error(err); toast('Save failed','e'); }
  });
}

// Modal course picker UI
function showCoursePickerModal(requestId) {
  return new Promise((resolve) => {
    // remove existing
    const existing = document.getElementById('course-picker-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'course-picker-modal';
    overlay.className = 'modal-overlay';

    const modal = document.createElement('div');
    modal.className = 'modal-card';
    modal.innerHTML = `
      <div class="modal-head"><div style="font-weight:700">Select Course (optional)</div><div style="font-size:13px;color:var(--muted)">Choose a course to enroll the student into, or leave blank to use default.</div></div>
      <div class="modal-body"><div id="course-picker-list" class="course-list"></div></div>
      <div class="modal-actions"><button class="btn secondary" id="course-picker-cancel">Cancel</button><button class="btn" id="course-picker-confirm">Confirm</button></div>
    `;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    const listEl = modal.querySelector('#course-picker-list');
    const courses = Array.isArray(DB.quranCourses) ? DB.quranCourses : [];
    if (!courses.length) {
      listEl.innerHTML = '<div class="note">No courses available. Confirming will accept without assigning a specific course.</div>';
    } else {
      listEl.innerHTML = courses.map((c, i) => {
        const title = escapeHtml(c.title || c.id || c._id || `Course ${i+1}`);
        const desc = escapeHtml(c.description || '');
        const meta = escapeHtml(c.level || c.levels?.[0] || '');
        const badge = c.isPublished ? '<span class="badge pub">Published</span>' : '';
        return `<div class="course-item" data-idx="${i}" data-id="${c._id || c.id || ''}" tabindex="0"><div class="course-item-left"><div class="course-title">${title} ${badge}</div><div class="course-desc">${desc}</div></div><div class="course-meta">${meta}</div></div>`;
      }).join('');
    }

    let selectedCourseId = '';
    listEl.addEventListener('click', (ev) => {
      const item = ev.target.closest('.course-item');
      if (!item) return;
      listEl.querySelectorAll('.course-item').forEach(n => n.classList.remove('selected'));
      item.classList.add('selected');
      selectedCourseId = item.getAttribute('data-id') || '';
    });

    listEl.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        const focused = document.activeElement.closest && document.activeElement.closest('.course-item');
        if (focused) { focused.click(); }
      }
    });

    const cleanUp = () => { overlay.remove(); };

    modal.querySelector('#course-picker-cancel').addEventListener('click', () => { cleanUp(); resolve(null); });
    modal.querySelector('#course-picker-confirm').addEventListener('click', async () => {
      try {
        const payload = selectedCourseId ? { courseId: selectedCourseId } : null;
        const res = await _apiCall(`/quran/enroll-requests/${requestId}/accept`, 'POST', payload);
        cleanUp();
        resolve(res);
      } catch (e) {
        console.error('Accept failed', e);
        cleanUp();
        resolve(null);
      }
    });

    // focus first item
    setTimeout(() => {
      const first = listEl.querySelector('.course-item');
      if (first) first.focus();
    }, 40);
  });
}

async function rejectEnrollmentRequest(id) {
  try {
    const res = await _apiCall(`/quran/enroll-requests/${id}/reject`, 'POST');
    if (res && res.success) {
      toast('Request rejected');
      await loadEnrollmentRequests();
      renderQuranCatalog();
    } else toast('Reject failed', 'e');
  } catch (err) { console.error(err); toast('Reject failed', 'e'); }
}

function renderQuranCatalog() {
  const container = document.getElementById('quran-course-list');
  if (!container) return;
  // If admin, prepare enrollment review panel above courses
  const role = (window.AUTH && AUTH.user && AUTH.user.role) || '';
  let panelHTML = '';
  // Admin create course button
  let adminCreateHtml = '';
  if (['admin','teacher'].includes(String(role).toLowerCase())) {
    adminCreateHtml = `<div style="display:flex;justify-content:flex-end;margin-bottom:10px"><button class="btn btn-p btn-sm" onclick="openCreateCourseModal()">Create Course</button></div>`;
  }
  if (['admin','teacher'].includes(String(role).toLowerCase())) {
    const reqs = Array.isArray(DB.quranEnrollRequests) ? DB.quranEnrollRequests : [];
    if (reqs.length) {
      const panel = ['<div class="card" style="padding:12px;margin-bottom:12px">', '<div style="font-weight:700;margin-bottom:8px">Enrollment Requests</div>'];
      panel.push('<div style="display:flex;flex-direction:column;gap:8px">');
      reqs.slice(0,10).forEach(r => {
        panel.push(`<div class="enroll-request-item" style="display:flex;justify-content:space-between;align-items:center;padding:8px;border-radius:8px"><div><div style="font-weight:600">${escapeHtml(r.studentName||r.email||'Unnamed')}</div><div style="font-size:12px;color:var(--w60)">${escapeHtml(r.email||'No email')} · ${new Date(r.createdAt).toLocaleString()}</div></div><div style="display:flex;gap:8px">${r.status === 'pending' ? `<button class="btn btn-p btn-sm" onclick="acceptEnrollmentRequest('${r._id}')">Accept</button><button class="btn btn-o btn-sm" onclick="rejectEnrollmentRequest('${r._id}')">Reject</button>` : `<span style="font-size:12px;color:var(--w60);text-transform:capitalize">${escapeHtml(r.status)}</span>`}</div></div>`);
      });
      panel.push('</div></div>');
      panelHTML = panel.join('');
    }
    // Hifz tracker quick list
    try {
      const hifzList = Array.isArray(DB.hifzList) ? DB.hifzList : [];
      if (hifzList.length) {
        const panel2 = ['<div class="card" style="padding:12px;margin-bottom:12px">', '<div style="font-weight:700;margin-bottom:8px">Hifz Tracker</div>'];
        panel2.push('<div style="display:flex;flex-direction:column;gap:8px">');
        hifzList.slice(0,8).forEach(h => {
          panel2.push(`<div style="display:flex;justify-content:space-between;align-items:center;padding:8px;border-radius:8px"><div><div style="font-weight:600">${escapeHtml(h.studentName||'Unnamed')}</div><div style="font-size:12px;color:var(--w60)">Juz ${h.currentJuz || '-'} · ${escapeHtml(h.currentSurah||'')}:${escapeHtml(h.currentAyah||'')}</div></div><div style="display:flex;gap:8px"><button class="btn btn-p btn-sm" onclick="openEditHifzModal('${h._id}')">Edit</button></div></div>`);
        });
        panel2.push('</div></div>');
        panelHTML += panel2.join('');
      }
    } catch (e) { /* ignore */ }
  }
  const q = (document.getElementById('quran-search')?.value || '').toLowerCase();
  const courses = Array.isArray(DB.quranCourses) ? DB.quranCourses : [];
  const filtered = q ? courses.filter(c => (c.title||'').toLowerCase().includes(q) || (c.description||'').toLowerCase().includes(q)) : courses;
  if (!filtered.length) {
    container.innerHTML = adminCreateHtml + panelHTML + '<div class="empty" style="grid-column:1/-1"><i class="ti ti-book"></i><p>No Quran courses yet</p></div>';
    return;
  }

  const cards = filtered.map(c => {
    const id = c._id || c.id || c.slug || (c.title||'').replace(/\s+/g,'-').toLowerCase();
    const courseId = c._id || c.id || c.slug || id;
    const enrolled = isEnrolledInCourse(courseId);
    const loggedIn = isAuthenticated();
    const enrollAction = loggedIn ? `enrollQuranCourse('${id}')` : `toast('Please login to enroll in a Quran course','e'); nav('auth', null);`;
    const enrollBtn = enrolled
      ? `<button class="btn btn-g btn-sm" disabled>Enrolled</button>`
      : `<button class="btn btn-o btn-sm" onclick="${enrollAction}">${loggedIn ? 'Enroll' : 'Login to enroll'}</button>`;
    const level = escapeHtml(c.level || c.levels?.[0] || 'Beginner');
    const teacher = escapeHtml(c.teacher || c.teacherName || 'Instructor');
    const lessonsCount = Array.isArray(c.lessons) ? c.lessons.length : (Number(c.lessonCount) || 0);
    const status = enrolled ? '<span class="badge" style="background:rgba(16,185,129,.12);color:#6ee7b7;padding:4px 8px;border-radius:999px;font-size:11px">Active</span>' : '<span class="badge" style="background:rgba(250,204,21,.12);color:#facc15;padding:4px 8px;border-radius:999px;font-size:11px">Preview</span>';

    return `<div class="card" style="display:flex;flex-direction:column;gap:10px;min-height:220px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div style="font-weight:700;font-size:16px">${escapeHtml(c.title||'Untitled')}</div>
        ${status}
      </div>
      <div style="font-size:12px;color:var(--w60)">${escapeHtml(c.description||'')}</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;font-size:11px;color:var(--w50)">
        <span style="padding:5px 8px;background:var(--w08);border-radius:999px">${level}</span>
        <span style="padding:5px 8px;background:var(--w08);border-radius:999px">${teacher}</span>
        <span style="padding:5px 8px;background:var(--w08);border-radius:999px">${lessonsCount} lessons</span>
      </div>
      <div style="margin-top:auto;display:flex;gap:8px">
        <button class="btn btn-p btn-sm" onclick="openQuranCourse('${id}')">Open</button>
        ${enrollBtn}
      </div>
    </div>`;
  }).join('');

  container.innerHTML = adminCreateHtml + panelHTML + cards;
}

function filterQuranCourses(q) {
  renderQuranCatalog();
}

async function openQuranCourse(id) {
  const course = DB.quranCourses.find(c => (c._id||c.id||c.slug) === id || (c.title||'').replace(/\s+/g,'-').toLowerCase() === id);
  if (!course) { toast('Course not found','e'); return; }

  const container = document.getElementById('quran-course-list');
  const courseKey = course._id || course.id || course.slug || id;
  const enrolled = isEnrolledInCourse(courseKey);
  const loggedIn = isAuthenticated();
  const level = escapeHtml(course.level || course.levels?.[0] || 'Beginner');
  const teacher = escapeHtml(course.teacher || course.teacherName || 'Instructor');

  const role = (window.AUTH && AUTH.user && AUTH.user.role) || '';
  let actionsHtml = '<button class="btn btn-o" onclick="renderQuran()">Back</button>';
  if (['admin','teacher'].includes(String(role).toLowerCase())) {
    actionsHtml = `<button class="btn btn-p btn-sm" onclick="openCreateLessonModal('${courseKey}')">Add Lesson</button>` + ' ' + actionsHtml;
  }

  container.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><div><div style="font-weight:800;font-size:18px">${escapeHtml(course.title)}</div><div style="color:var(--w60);font-size:13px">${escapeHtml(course.description||'')}</div></div><div>${actionsHtml}</div></div>
    <div class="card" style="margin-bottom:12px">
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;font-size:12px;color:var(--w60)">
        <span style="padding:5px 8px;background:var(--w08);border-radius:999px">${level}</span>
        <span style="padding:5px 8px;background:var(--w08);border-radius:999px">Teacher: ${teacher}</span>
        <span style="padding:5px 8px;background:var(--w08);border-radius:999px">${Array.isArray(course.lessons) ? course.lessons.length : (Number(course.lessonCount) || 0)} lessons</span>
      </div>
      ${!loggedIn ? '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div><strong>Login required</strong><div style="font-size:12px;color:var(--w60)">Sign in to access lessons and save your progress.</div></div><button class="btn btn-p btn-sm" onclick="nav(\'auth\', null)">Login</button></div>' : ''}
      ${loggedIn && !enrolled ? '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div><strong>Course access</strong><div style="font-size:12px;color:var(--w60)">Enroll to unlock all lessons and progress tracking.</div></div><button class="btn btn-o btn-sm" onclick="enrollQuranCourse(\'${escapeHtml(id)}\')">Enroll now</button></div>' : ''}
    </div>
    <div class="card"><div style="font-weight:700">Lessons</div><div id="quran-lesson-list" style="margin-top:8px"></div></div>`;

  const list = document.getElementById('quran-lesson-list');
  let lessons = Array.isArray(course.lessons) ? course.lessons : [];

  if (loggedIn && enrolled) {
    try {
      const res = await _apiCall(`/quran/courses/${courseKey}/lessons`);
      if (res && Array.isArray(res.data)) lessons = res.data;
    } catch (e) {
      console.warn('Could not load enrolled lessons', e);
    }
  }

  if (!lessons.length) {
    list.innerHTML = '<div class="empty"><i class="ti ti-file-text"></i><p>No lessons available yet</p></div>';
    return;
  }

  list.innerHTML = lessons.map(ls => {
    const lid = ls._id || ls.id || ls.title;
    const canPlay = loggedIn && enrolled;
    const playBtn = canPlay
      ? `<button class="btn btn-p btn-sm" onclick="playQuranLesson('${escapeHtml(id)}','${escapeHtml(lid)}')">Play</button>`
      : `<button class="btn btn-p btn-sm" disabled title="${loggedIn ? 'Enroll to play' : 'Login to play'}">Play</button>`;

    // admin controls for lesson
    let adminControls = '';
    if (['admin','teacher'].includes(String(role).toLowerCase())) {
      const upBtn = `<button class="btn btn-g btn-sm" onclick="moveLessonUp('${courseKey}','${lid}')">↑</button>`;
      const downBtn = `<button class="btn btn-g btn-sm" onclick="moveLessonDown('${courseKey}','${lid}')">↓</button>`;
      const editBtn = `<button class="btn btn-p btn-sm" onclick="openEditLessonModal('${courseKey}','${lid}')">Edit</button>`;
      const delBtn = `<button class="btn btn-d btn-sm" onclick="deleteLesson('${courseKey}','${lid}')">Delete</button>`;
      adminControls = `${upBtn}${downBtn}${editBtn}${delBtn}`;
    }

    return `<div style="display:flex;justify-content:space-between;align-items:center;padding:10px;border-bottom:1px solid var(--w08)"><div><div style="font-weight:600">${escapeHtml(ls.title||'Lesson')}</div><div style="font-size:12px;color:var(--w50)">${escapeHtml(ls.duration ? `${ls.duration} sec` : '')}</div></div><div style="display:flex;gap:8px">${playBtn}${adminControls}</div></div>`;
  }).join('');
}

// Course edit/delete
function openEditCourseModal(courseId) {
  const course = DB.quranCourses.find(c => (c._id||c.id||c.slug) === courseId || (c.id||c._id) === courseId);
  if (!course) return toast('Course not found','e');
  const role = (window.AUTH && AUTH.user && AUTH.user.role) || '';
  if (!['admin','teacher'].includes(String(role).toLowerCase())) return toast('Permission denied','e');
  const existing = document.getElementById('edit-course-modal'); if (existing) existing.remove();
  const overlay = document.createElement('div'); overlay.id = 'edit-course-modal'; overlay.className = 'modal-overlay';
  const modal = document.createElement('div'); modal.className = 'modal-card';
  modal.innerHTML = `
    <div class="modal-head"><div style="font-weight:700">Edit Course</div></div>
    <div class="modal-body">
      <div style="display:grid;grid-template-columns:1fr;gap:10px">
        <div><label>Title</label><input id="ec-title" class="fc2" value="${escapeHtml(course.title||'')}"/></div>
        <div><label>Short description</label><input id="ec-short" class="fc2" value="${escapeHtml(course.shortDescription||'')}"/></div>
        <div><label>Description</label><textarea id="ec-desc" class="fc2">${escapeHtml(course.description||'')}</textarea></div>
        <div style="display:flex;gap:8px;align-items:center"><label style="min-width:100px">Level</label><input id="ec-level" class="fc2" value="${escapeHtml(course.level||'')||'Beginner' }" style="flex:1"/></div>
        <div style="display:flex;gap:12px;align-items:center"><label style="min-width:100px">Publish</label><input id="ec-pub" type="checkbox" ${course.isPublished ? 'checked' : ''}/></div>
      </div>
    </div>
    <div class="modal-actions"><button class="btn secondary" id="ec-cancel">Cancel</button><button class="btn" id="ec-save">Save</button></div>
  `;
  overlay.appendChild(modal); document.body.appendChild(overlay);
  modal.querySelector('#ec-cancel').addEventListener('click', () => overlay.remove());
  modal.querySelector('#ec-save').addEventListener('click', async () => {
    const payload = { title: document.getElementById('ec-title').value.trim(), shortDescription: document.getElementById('ec-short').value.trim(), description: document.getElementById('ec-desc').value.trim(), level: document.getElementById('ec-level').value.trim(), isPublished: !!document.getElementById('ec-pub').checked };
    try {
      const res = await _apiCall(`/quran/courses/${courseId}`, 'PUT', payload);
      overlay.remove();
      if (res && res.success) {
        await loadQuranCourses();
        toast('Course updated');
        openQuranCourse(courseId);
      } else toast('Update failed','e');
    } catch (err) { console.error(err); overlay.remove(); toast('Update failed','e'); }
  });
}

async function deleteCourse(courseId) {
  if (!confirm('Delete this course? This cannot be undone')) return;
  try {
    const res = await _apiCall(`/quran/courses/${courseId}`, 'DELETE');
    if (res && res.success) { toast('Course deleted'); await loadQuranCourses(); renderQuranCatalog(); } else toast('Delete failed','e');
  } catch (err) { console.error(err); toast('Delete failed','e'); }
}

// Lesson edit/delete
function openEditLessonModal(courseId, lessonId) {
  const role = (window.AUTH && AUTH.user && AUTH.user.role) || '';
  if (!['admin','teacher'].includes(String(role).toLowerCase())) return toast('Permission denied','e');
  (async () => {
    try {
      // try to fetch lesson from server
      let lesson = null;
      try { const r = await _apiCall(`/quran/lessons/${lessonId}`); if (r && r.data) lesson = r.data; } catch (e) { /* fallback */ }
      if (!lesson) {
        // try to find in loaded course
        const course = DB.quranCourses.find(c => (c._id||c.id||c.slug) === courseId || (c.id||c._id) === courseId);
        lesson = (course && Array.isArray(course.lessons) && course.lessons.find(l => (l._id||l.id||l.title) === lessonId)) || null;
      }
      if (!lesson) return toast('Lesson not found','e');

      const existing = document.getElementById('edit-lesson-modal'); if (existing) existing.remove();
      const overlay = document.createElement('div'); overlay.id = 'edit-lesson-modal'; overlay.className = 'modal-overlay';
      const modal = document.createElement('div'); modal.className = 'modal-card';
      modal.innerHTML = `
        <div class="modal-head"><div style="font-weight:700">Edit Lesson</div></div>
        <div class="modal-body">
          <div style="display:grid;grid-template-columns:1fr;gap:10px">
            <div><label>Title</label><input id="el-title" class="fc2" value="${escapeHtml(lesson.title||'')}"/></div>
            <div><label>Description</label><textarea id="el-desc" class="fc2">${escapeHtml(lesson.description||'')}</textarea></div>
            <div style="display:flex;gap:8px"><div style="flex:1"><label>Audio URL or file</label><input id="el-audio-url" class="fc2" value="${escapeHtml(lesson.audioUrl||'')}" placeholder="https://... or leave blank to upload file"/></div><div style="width:120px"><label>Order</label><input id="el-order" class="fc2" type="number" value="${Number(lesson.order||0)}"/></div></div>
            <div><label>Upload audio file (optional)</label><input id="el-audio-file" type="file" accept="audio/*"/></div>
            <div style="display:flex;gap:12px;align-items:center"><label style="min-width:100px">Preview</label><input id="el-preview" type="checkbox" ${lesson.isPreview ? 'checked' : ''}/></div>
          </div>
        </div>
        <div class="modal-actions"><button class="btn secondary" id="el-cancel">Cancel</button><button class="btn" id="el-save">Save</button></div>
      `;
      overlay.appendChild(modal); document.body.appendChild(overlay);

      modal.querySelector('#el-cancel').addEventListener('click', () => overlay.remove());
      modal.querySelector('#el-save').addEventListener('click', async () => {
        const title = document.getElementById('el-title').value.trim();
        if (!title) return toast('Title required','e');
        const payload = { title, description: document.getElementById('el-desc').value.trim(), order: Number(document.getElementById('el-order').value) || 0, isPreview: !!document.getElementById('el-preview').checked };
        const fileInput = document.getElementById('el-audio-file');
        if (fileInput && fileInput.files && fileInput.files[0]) {
          try {
            const dataUrl = (typeof fileToDataURL === 'function') ? await fileToDataURL(fileInput.files[0]) : await (new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(fileInput.files[0]);}));
            payload.audioUrl = dataUrl;
          } catch (err) { console.error('Read file failed', err); }
        } else {
          const manual = document.getElementById('el-audio-url').value.trim(); if (manual) payload.audioUrl = manual;
        }
        try {
          const res = await _apiCall(`/quran/lessons/${lessonId}`, 'PUT', payload);
          overlay.remove();
          if (res && res.success) { toast('Lesson updated'); openQuranCourse(courseId); } else toast('Update failed','e');
        } catch (err) { console.error(err); overlay.remove(); toast('Update failed','e'); }
      });

    } catch (err) { console.error(err); toast('Could not open edit modal','e'); }
  })();
}

async function deleteLesson(courseId, lessonId) {
  if (!confirm('Delete this lesson?')) return;
  try {
    const res = await _apiCall(`/quran/lessons/${lessonId}`, 'DELETE');
    if (res && res.success) { toast('Lesson deleted'); openQuranCourse(courseId); } else toast('Delete failed','e');
  } catch (err) { console.error(err); toast('Delete failed','e'); }
}

// Move lesson up/down by swapping order with neighbor
async function moveLessonUp(courseId, lessonId) { await moveLesson(courseId, lessonId, -1); }
async function moveLessonDown(courseId, lessonId) { await moveLesson(courseId, lessonId, 1); }
async function moveLesson(courseId, lessonId, dir) {
  try {
    // fetch current lessons for course
    const course = DB.quranCourses.find(c => (c._id||c.id||c.slug) === courseId || (c.id||c._id) === courseId);
    let lessons = [];
    if (course && Array.isArray(course.lessons) && course.lessons.length) lessons = course.lessons.slice();
    else {
      try { const r = await _apiCall(`/quran/courses/${courseId}`); if (r && r.data && r.data.lessons) lessons = r.data.lessons; } catch (e) { /* ignore */ }
    }
    if (!lessons.length) return;
    const idx = lessons.findIndex(l => (l._id||l.id||l.title) === lessonId || (l._id===lessonId));
    if (idx === -1) return;
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= lessons.length) return;
    const a = lessons[idx]; const b = lessons[swapIdx];
    const aOrder = Number(a.order||0); const bOrder = Number(b.order||0);
    // swap orders
    await _apiCall(`/quran/lessons/${a._id || a.id}`, 'PUT', { order: bOrder });
    await _apiCall(`/quran/lessons/${b._id || b.id}`, 'PUT', { order: aOrder });
    openQuranCourse(courseId);
  } catch (err) { console.error('Could not move lesson', err); toast('Could not reorder','e'); }
}

function playQuranLesson(courseId, lessonId) {
  (async () => {
    try {
      if (!isAuthenticated()) {
        toast('Please login to access Quran lessons', 'e');
        nav('auth', null);
        return;
      }

      const course = DB.quranCourses.find(c => (c._id||c.id||c.slug) === courseId || (c.title||'').replace(/\s+/g,'-').toLowerCase() === courseId);
      const courseKey = course ? (course._id||course.id||course.slug||courseId) : courseId;
      if (!isEnrolledInCourse(courseKey)) {
        toast('Enroll in this course before playing lessons', 'e');
        return;
      }

      let lesson = null;
      if (course && Array.isArray(course.lessons)) {
        lesson = course.lessons.find(l => (l._id||l.id||l.title) === lessonId || (l.id||l._id||l.title) === lessonId);
      }
      if (!lesson) {
        const res = await _apiCall(`/quran/lessons/${lessonId}`);
        if (res && res.data) lesson = res.data;
      }
      if (!lesson) { toast('Lesson not found', 'e'); return; }
      if (window.showQuranPlayer) window.showQuranPlayer(lesson, { courseId: courseKey });
    } catch (err) {
      console.error(err);
      toast('Could not open lesson', 'e');
    }
  })();
}

function openCreateQuranCourseModal() {
  // Deprecated local prompt. Use admin modal instead.
  openCreateCourseModal();
}

// Admin modal: create course (persisted)
function openCreateCourseModal() {
  const role = (window.AUTH && AUTH.user && AUTH.user.role) || '';
  if (!['admin','teacher'].includes(String(role).toLowerCase())) { toast('Permission denied','e'); return; }
  // remove existing
  const existing = document.getElementById('create-course-modal'); if (existing) existing.remove();
  const overlay = document.createElement('div'); overlay.id = 'create-course-modal'; overlay.className = 'modal-overlay';
  const modal = document.createElement('div'); modal.className = 'modal-card';
  modal.innerHTML = `
    <div class="modal-head"><div style="font-weight:700">Create Quran Course</div></div>
    <div class="modal-body">
      <div style="display:grid;grid-template-columns:1fr;gap:10px">
        <div><label>Title</label><input id="cc-title" class="fc2" placeholder="Noorani Qaida"/></div>
        <div><label>Short description</label><input id="cc-short" class="fc2" placeholder="Short summary"/></div>
        <div><label>Description</label><textarea id="cc-desc" class="fc2" placeholder="Detailed description"></textarea></div>
        <div style="display:flex;gap:8px;align-items:center"><label style="min-width:100px">Level</label><input id="cc-level" class="fc2" placeholder="Beginner" style="flex:1"/></div>
        <div style="display:flex;gap:12px;align-items:center"><label style="min-width:100px">Publish</label><input id="cc-pub" type="checkbox"/></div>
      </div>
    </div>
    <div class="modal-actions"><button class="btn secondary" id="cc-cancel">Cancel</button><button class="btn" id="cc-create">Create</button></div>
  `;
  overlay.appendChild(modal); document.body.appendChild(overlay);

  modal.querySelector('#cc-cancel').addEventListener('click', () => overlay.remove());
  modal.querySelector('#cc-create').addEventListener('click', async () => {
    const title = document.getElementById('cc-title').value.trim();
    if (!title) return toast('Title is required','e');
    const payload = {
      title,
      shortDescription: document.getElementById('cc-short').value.trim(),
      description: document.getElementById('cc-desc').value.trim(),
      level: document.getElementById('cc-level').value.trim() || 'Beginner',
      isPublished: !!document.getElementById('cc-pub').checked
    };
    try {
      const res = await _apiCall('/quran/courses', 'POST', payload);
      overlay.remove();
      if (res && res.success) {
        await loadQuranCourses();
        toast('Course created');
        // open the created course
        const id = res.data && (res.data._id || res.data.id);
        if (id) openQuranCourse(id);
      } else {
        toast('Could not create course','e');
      }
    } catch (err) {
      console.error('Create course failed', err); toast('Create failed','e'); overlay.remove();
    }
  });
}

// Admin modal: create lesson for a course
function openCreateLessonModal(courseId) {
  const role = (window.AUTH && AUTH.user && AUTH.user.role) || '';
  if (!['admin','teacher'].includes(String(role).toLowerCase())) { toast('Permission denied','e'); return; }
  const existing = document.getElementById('create-lesson-modal'); if (existing) existing.remove();
  const overlay = document.createElement('div'); overlay.id = 'create-lesson-modal'; overlay.className = 'modal-overlay';
  const modal = document.createElement('div'); modal.className = 'modal-card';
  modal.innerHTML = `
    <div class="modal-head"><div style="font-weight:700">Create Lesson</div></div>
    <div class="modal-body">
      <div style="display:grid;grid-template-columns:1fr;gap:10px">
        <div><label>Title</label><input id="cl-title" class="fc2" placeholder="Lesson 1"/></div>
        <div><label>Description</label><textarea id="cl-desc" class="fc2" placeholder="Lesson notes"></textarea></div>
        <div style="display:flex;gap:8px"><div style="flex:1"><label>Audio URL</label><input id="cl-audio" class="fc2" placeholder="https://.../audio.mp3"/></div><div style="width:120px"><label>Order</label><input id="cl-order" class="fc2" type="number" value="1"/></div></div>
        <div style="display:flex;gap:12px;align-items:center"><label style="min-width:100px">Preview</label><input id="cl-preview" type="checkbox"/></div>
      </div>
    </div>
    <div class="modal-actions"><button class="btn secondary" id="cl-cancel">Cancel</button><button class="btn" id="cl-create">Create Lesson</button></div>
  `;
  overlay.appendChild(modal); document.body.appendChild(overlay);

  modal.querySelector('#cl-cancel').addEventListener('click', () => overlay.remove());
  modal.querySelector('#cl-create').addEventListener('click', async () => {
    const title = document.getElementById('cl-title').value.trim();
    if (!title) return toast('Title required','e');
    const payload = {
      title,
      description: document.getElementById('cl-desc').value.trim(),
      audioUrl: document.getElementById('cl-audio').value.trim(),
      order: Number(document.getElementById('cl-order').value) || 0,
      isPreview: !!document.getElementById('cl-preview').checked
    };
    try {
      const res = await _apiCall(`/quran/courses/${courseId}/lessons`, 'POST', payload);
      overlay.remove();
      if (res && res.success) {
        toast('Lesson created');
        // reload course view
        openQuranCourse(courseId);
      } else {
        toast('Could not create lesson','e');
      }
    } catch (err) { console.error('Create lesson failed', err); overlay.remove(); toast('Create failed','e'); }
  });
}

function enrollQuranCourse(id) {
  (async () => {
    try {
      if (!isAuthenticated()) {
        toast('Please login to enroll in Quran courses', 'e');
        nav('auth', null);
        return;
      }

      const course = DB.quranCourses.find(c => (c._id||c.id||c.slug) === id || (c.title||'').replace(/\s+/g,'-').toLowerCase() === id);
      const courseId = course ? (course._id||course.id||course.slug||id) : id;
      const res = await _apiCall(`/quran/courses/${courseId}/enroll`, 'POST');
      if (res && res.data) {
        await loadQuranEnrollments();
        toast('Enrolled successfully');
        renderQuranCatalog();
        openQuranCourse(id);
      } else {
        toast('Enrollment failed', 'e');
      }
    } catch (err) { console.error(err); toast('Enrollment failed', 'e'); }
  })();
}

// minimal html-escape helper
function escapeHtml(s) { return String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]); }

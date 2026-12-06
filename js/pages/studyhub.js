// pages/studyhub.js
console.log('studyhub.js: loaded');
async function renderStudyHub() {
  console.log('renderStudyHub: called');
  const container = document.getElementById('p-studyhub');
  if (!container) return;
  // ensure data loaded
  await loadStudyMaterials();
  console.log('renderStudyHub: data loaded', Array.isArray(DB.studyMaterials) ? DB.studyMaterials.length : 0);
  const list = Array.isArray(DB.studyMaterials) ? DB.studyMaterials : [];
  const out = document.getElementById('studyhub-list');
  if (!out) return;
  if (!list.length) {
    out.innerHTML = '<div class="empty" style="grid-column:1/-1"><i class="ti ti-book"></i><p>No study materials yet</p></div>';
    return;
  }

  out.innerHTML = list.map(item => {
    const subj = item.subjectId && typeof item.subjectId === 'object' ? (item.subjectId.name || '') : '';
    const cls = item.classId || '';
    const resources = (item.resources || []).map(r => `<div><a href="${r.url||'#'}" target="_blank">${r.title||r.url||r.type}</a></div>`).join('\n');
    return `
      <div class="card">
        <div class="ch"><div class="ct">${item.title}</div><div class="ca">${subj}${cls?(' · Class '+cls):''}</div></div>
        <div style="margin-top:8px">${item.notes || ''}</div>
        <div style="margin-top:8px;font-size:13px">${resources}</div>
      </div>`;
  }).join('\n');
}

function filterStudyMaterials(q) {
  q = String(q || '').trim().toLowerCase();
  const list = DB.studyMaterials || [];
  const filtered = list.filter(m => {
    if (!q) return true;
    return (m.title || '').toLowerCase().includes(q) || (m.notes || '').toLowerCase().includes(q);
  });
  const out = document.getElementById('studyhub-list');
  if (!out) return;
  if (!filtered.length) {
    out.innerHTML = '<div class="empty" style="grid-column:1/-1"><i class="ti ti-book"></i><p>No study materials match</p></div>';
    return;
  }
  out.innerHTML = filtered.map(item => `
    <div class="card"><div class="ch"><div class="ct">${item.title}</div></div><div>${item.notes||''}</div></div>`).join('\n');
}

function filterStudyMaterialsBySubject(subjectId) {
  const list = DB.studyMaterials || [];
  const filtered = subjectId ? list.filter(m => String(m.subjectId || '') === String(subjectId)) : list;
  const out = document.getElementById('studyhub-list');
  if (!out) return;
  if (!filtered.length) {
    out.innerHTML = '<div class="empty" style="grid-column:1/-1"><i class="ti ti-book"></i><p>No study materials</p></div>';
    return;
  }
  out.innerHTML = filtered.map(item => `
    <div class="card"><div class="ch"><div class="ct">${item.title}</div></div><div>${item.notes||''}</div></div>`).join('\n');
}

function openNewMaterialModal() {
  toast('Create material UI coming soon — role-based creation will be added later');
}

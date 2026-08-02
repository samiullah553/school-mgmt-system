// pages/students.js
// Student listing, filtering, and CRUD behavior.
let sF = { q: "", cls: "", stat: "" };
function renderStu(list) {
  console.log('[STUDENTS] renderStu called, list:', list?.length, 'DB.students:', DB.students.length);
  if (!list) list = DB.students;
  const cf = document.getElementById("stu-cls-flt");
  cf.innerHTML =
    '<option value="">All Classes</option>' +
    DB.classes
      .map((c) => `<option value="${c.id}">${c.name}-${c.section}</option>`)
      .join("");
  // preserve currently selected class filter if any
  try { cf.value = window.STU_CLASS || ''; } catch(e) { /* ignore */ }
  const tb = document.getElementById("stu-tbody");
  if (!list.length) {
    tb.innerHTML = `<tr><td colspan="8"><div class="empty"><i class="ti ti-users"></i><p>No students found</p></div></td></tr>`;
    renderStuPagination();
    return;
  }
  tb.innerHTML = list
    .map((s, i) => {
      const c = getCls(s.classId);
      const bal = s.fee - s.paid;
      return `<tr>
    <td><div class="fc">${avHTML(s.fname + " " + s.lname, i)}<div><div style="font-weight:500">${s.fname} ${s.lname}</div><div style="font-size:10px;color:var(--w40)">${s.email}</div></div></div></td>
    <td style="color:var(--gold);font-family:'Syne',sans-serif;font-weight:600">${s.roll}</td>
    <td>${c ? c.name + "-" + c.section : "—"}</td><td>${getParentName(s)}</td><td style="font-size:12px">${s.contact}</td>
    <td><div style="font-size:12px"><span style="color:var(--green)">${s.paid.toLocaleString()}</span>/${s.fee.toLocaleString()}</div>${bal > 0 ? `<div style="font-size:10px;color:var(--red)">-${bal.toLocaleString()}</div>` : ""}</td>
    <td><span class="badge ${s.status === "Active" ? "bg" : s.status === "Graduated" ? "bb" : "br"}">${s.status}</span></td>
    <td><div style="display:flex;gap:4px">
      <button class="btn btn-g btn-sm" onclick="openStudentProfilePage('${s._id}')"><i class="ti ti-eye"></i></button>
      <button class="btn btn-g btn-sm" onclick="editStu('${s._id}')"><i class="ti ti-edit"></i></button>
      <button class="btn btn-d btn-sm" onclick="delStu('${s._id}')"><i class="ti ti-trash"></i></button>
    </div></td>
  </tr>`;
    })
    .join("");
}

function renderStuPagination(){
  const meta = DB.meta.students || { page:1, limit:25, total:0, totalPages:1 };
  const container = document.getElementById('stu-pagination');
  if(!container) {
    const card = document.querySelector('#p-students .card');
    if(card){
      const div = document.createElement('div');
      div.id = 'stu-pagination';
      div.style = 'padding:10px;display:flex;justify-content:center;gap:8px;align-items:center';
      card.appendChild(div);
    } else return;
  }
  const c = document.getElementById('stu-pagination');
  const { page, totalPages } = meta;
  // always update page info display even when there's a single page
  updateStuPageInfo();
  if(totalPages <= 1) { c.innerHTML = ''; return; }
  const prevDisabled = page <= 1 ? 'disabled' : '';
  const nextDisabled = page >= totalPages ? 'disabled' : '';
  const pages = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);
  for(let p = start; p <= end; p++) pages.push(p);
  c.innerHTML = `<button class="btn btn-o btn-sm" ${prevDisabled} onclick="goToStudentPage(${page-1})">Prev</button>` +
    pages.map(p=>`<button class="btn btn-sm ${p===page?'btn-p':''}" onclick="goToStudentPage(${p})">${p}</button>`).join('') +
    `<button class="btn btn-o btn-sm" ${nextDisabled} onclick="goToStudentPage(${page+1})">Next</button>`;
  updateStuPageInfo();
}

function updateStuPageInfo(){
  const info = document.getElementById('stu-page-info');
  if(!info) return;
  const meta = DB.meta.students || { page:1, limit:25, total:0, totalPages:1 };
  const { page=1, limit=25, total=0, totalPages=1 } = meta;
  if(!total){
    info.textContent = 'No results';
    return;
  }
  const start = (page - 1) * limit + 1;
  const end = Math.min(total, page * limit);
  info.textContent = `Page ${page} of ${totalPages} — showing ${start}-${end} of ${total}`;
}

async function clearStuFilters(){
  // reset UI
  const sEl = document.getElementById('stu-search');
  const cEl = document.getElementById('stu-cls-flt');
  const stEl = document.getElementById('stu-stat-flt');
  if(sEl) sEl.value = '';
  if(cEl) cEl.value = '';
  if(stEl) stEl.value = '';
  // reset globals used by loadStudents
  window.STU_Q = '';
  window.STU_CLASS = '';
  window.STU_STATUS = '';
  window.STU_PAGE = 1;
  await loadStudents();
  renderStu(DB.students);
  renderStuPagination();
}

async function goToStudentPage(p){
  if(!p || p<1) return;
  window.STU_PAGE = p;
  await loadStudents();
  renderStu(DB.students);
  renderStuPagination();
}
function filterStu(v) {
  sF.q = v;
  window.STU_Q = v;
  window.STU_PAGE = 1;
  loadStudents().then(()=>{ renderStu(DB.students); renderStuPagination(); });
}
function filterStuCls(v) {
  sF.cls = v;
  window.STU_CLASS = v;
  window.STU_PAGE = 1;
  loadStudents().then(()=>{ renderStu(DB.students); renderStuPagination(); });
}
function filterStuStat(v) {
  sF.stat = v;
  window.STU_STATUS = v;
  window.STU_PAGE = 1;
  loadStudents().then(()=>{ renderStu(DB.students); renderStuPagination(); });
}
function _apSF() {
  // server-side filtering replaced by loadStudents calls in individual filter handlers
  loadStudents().then(()=>{ renderStu(DB.students); renderStuPagination(); });
}
function editStu(id) {
  const s = getStu(id);
  if (!s) return;
  populateParentSelect();
  _popCls("sf-cls");
  document.getElementById("stu-mod-t").textContent = "Edit Student";
  document.getElementById("sf-fn").value = s.fname;
  document.getElementById("sf-ln").value = s.lname;
  document.getElementById("sf-roll").value = s.roll;
  document.getElementById("sf-dob").value = s.dob || "";
  document.getElementById("sf-gen").value = s.gender;
  document.getElementById("sf-cls").value = s.classId ? (typeof s.classId === 'object' ? (s.classId._id || s.classId.id || '') : s.classId) : "";
  document.getElementById("sf-photo-url").value = s.photoUrl || "";
  document.getElementById("sf-par").value = s.parent || "";
  document.getElementById("sf-parent-select").value = Array.isArray(s.parentIds) && s.parentIds.length ? s.parentIds[0] : "";
  document.getElementById("sf-emer-name").value = (s.emergencyContacts && s.emergencyContacts[0] && s.emergencyContacts[0].name) || "";
  document.getElementById("sf-emer-rel").value = (s.emergencyContacts && s.emergencyContacts[0] && s.emergencyContacts[0].relationship) || "";
  document.getElementById("sf-emer-phone").value = (s.emergencyContacts && s.emergencyContacts[0] && s.emergencyContacts[0].phone) || "";
  document.getElementById("sf-emer-email").value = (s.emergencyContacts && s.emergencyContacts[0] && s.emergencyContacts[0].email) || "";
  document.getElementById("sf-con").value = s.contact || "";
  document.getElementById("sf-em").value = s.email || "";
  document.getElementById("sf-allergies").value = (s.medical && s.medical.allergies) || "";
  document.getElementById("sf-conditions").value = (s.medical && s.medical.conditions) || "";
  document.getElementById("sf-med-notes").value = (s.medical && s.medical.notes) || "";
  document.getElementById("sf-fee").value = s.fee;
  document.getElementById("sf-stat").value = s.status;
  document.getElementById("sf-bld").value = s.blood || "";
  document.getElementById("sf-addr").value = s.addr || "";
  document.getElementById("sf-id").value = s._id;
  document.getElementById("sf-photo-file").value = null;
  document.getElementById("mod-student").classList.add("open");
}

function openStudentModal() {
  populateParentSelect();
  _popCls('sf-cls');
  document.getElementById('mod-student').classList.add('open');
}
async function delStu(id) {
  if (!confirm("Delete student?")) return;
  const result = await _apiCall(`/students/${id}`, "DELETE");
  if (result) {
    DB.students = DB.students.filter((s) => s._id !== id);
    renderStu();
    renderDash();
    toast("Student deleted");
  }
}

function openPromoteClassModal() {
  const fromSelect = document.getElementById('pc-from-class');
  const toSelect = document.getElementById('pc-to-class');
  if (!fromSelect || !toSelect) return;
  const options = DB.classes.map((c) => `<option value="${c.id || c._id}">${c.name}-${c.section}</option>`).join('');
  fromSelect.innerHTML = '<option value="">Select source class</option>' + options;
  toSelect.innerHTML = '<option value="">Select target class</option>' + options;
  document.getElementById('mod-promote').classList.add('open');
}

async function savePromoteClass() {
  const fromClassId = document.getElementById('pc-from-class')?.value;
  const toClassId = document.getElementById('pc-to-class')?.value;
  if (!fromClassId || !toClassId) {
    toast('Select both source and target class', 'e');
    return;
  }
  if (fromClassId === toClassId) {
    toast('Source and target class must be different', 'e');
    return;
  }
  const result = await _apiCall('/students/promote', 'POST', { fromClassId, toClassId });
  if (!result) return;
  const count = result.modifiedCount || result.matchedCount || 0;
  DB.students = DB.students.map((s) => {
    if ((s.classId === fromClassId || (s.classId && (s.classId._id === fromClassId || s.classId.id === fromClassId)))) {
      return { ...s, classId: toClassId };
    }
    return s;
  });
  renderStu();
  renderDash();
  closeMod('mod-promote');
  toast(`${count} student${count === 1 ? '' : 's'} promoted`);
}

async function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function saveStu() {
  const fn = document.getElementById("sf-fn").value.trim(),
    ln = document.getElementById("sf-ln").value.trim(),
    roll = document.getElementById("sf-roll").value.trim();
  if (!fn || !ln || !roll) {
    toast("Fill required fields", "e");
    return;
  }
  const eid = document.getElementById("sf-id").value;
  const photoFile = document.getElementById("sf-photo-file").files[0];
  const photoUrlField = document.getElementById("sf-photo-url").value.trim();
  let photoUrl = photoUrlField || undefined;
  if (photoFile) {
    try {
      photoUrl = await fileToDataURL(photoFile);
    } catch (err) {
      console.error(err);
      toast("Could not read photo file", "e");
      return;
    }
  }
  const emergencyContacts = [];
  const emerName = document.getElementById("sf-emer-name").value.trim();
  if (emerName) {
    emergencyContacts.push({
      name: emerName,
      relationship: document.getElementById("sf-emer-rel").value.trim(),
      phone: document.getElementById("sf-emer-phone").value.trim(),
      email: document.getElementById("sf-emer-email").value.trim()
    });
  }
  const parentId = document.getElementById("sf-parent-select")?.value || "";
  const d = {
    fname: fn,
    lname: ln,
    roll: roll,
    dob: document.getElementById("sf-dob").value,
    gender: document.getElementById("sf-gen").value,
    classId: document.getElementById("sf-cls").value || undefined,
    parent: document.getElementById("sf-par").value,
    contact: document.getElementById("sf-con").value,
    email: document.getElementById("sf-em").value,
    fee: parseFloat(document.getElementById("sf-fee").value) || 0,
    parentIds: parentId ? [parentId] : [],
    status: document.getElementById("sf-stat").value,
    blood: document.getElementById("sf-bld").value,
    addr: document.getElementById("sf-addr").value,
    emergencyContacts,
    medical: {
      allergies: document.getElementById("sf-allergies").value.trim(),
      conditions: document.getElementById("sf-conditions").value.trim(),
      notes: document.getElementById("sf-med-notes").value.trim()
    }
  };
  if (photoUrl) d.photoUrl = photoUrl;
  if (parentId) {
    d.parentIds = [parentId];
  }

  let result;
  if (eid) {
    result = await _apiCall(`/students/${eid}`, "PUT", d);
    if (result) {
      normalizeStudent(result);
      const i = DB.students.findIndex((s) => s._id === eid);
      if (i !== -1) DB.students[i] = result;
      toast("Student updated");
    }
  } else {
    d.paid = 0;
    result = await _apiCall("/students", "POST", d);
    if (result) {
      normalizeStudent(result);
      DB.students.push(result);
      toast("Student added");
    }
  }
  if (result && parentId && !result.parentIds) {
    result.parentIds = [parentId];
  }
  if (result && parentId && !result.parent) {
    const parent = getParent(parentId);
    result.parent = parent ? `${parent.fname || ''} ${parent.lname || ''}`.trim() : '';
  }
  closeMod("mod-student");
  renderStu();
  renderDash();
}

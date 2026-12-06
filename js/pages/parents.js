// pages/parents.js
// Parent management UI for linking parents to students.

function populateParentSelect() {
  const select = document.getElementById('sf-parent-select');
  if (!select) return;
  const currentValue = select.value || '';
  const options = ['<option value="">Select linked parent</option>'];
  DB.parents.forEach((parent) => {
    const label = `${parent.fname || ''} ${parent.lname || ''}`.trim() || parent.email || 'Parent';
    options.push(`<option value="${parent._id || parent.id || ''}">${label}</option>`);
  });
  select.innerHTML = options.join('');
  if (currentValue) select.value = currentValue;
}

async function refreshParentOptions() {
  await loadParents();
  populateParentSelect();
  toast('Parents refreshed');
}

function openParentModal() {
  document.getElementById('parent-form-id').value = '';
  document.getElementById('parent-form-fname').value = '';
  document.getElementById('parent-form-lname').value = '';
  document.getElementById('parent-form-relationship').value = 'Guardian';
  document.getElementById('parent-form-email').value = '';
  document.getElementById('parent-form-phone').value = '';
  document.getElementById('parent-form-address').value = '';
  document.getElementById('parent-form-occupation').value = '';
  document.getElementById('parent-form-status').value = 'Active';
  document.getElementById('mod-parent').classList.add('open');
}

async function saveParent() {
  const payload = {};
  const fname = document.getElementById('parent-form-fname').value.trim();
  const lname = document.getElementById('parent-form-lname').value.trim();
  const relationship = document.getElementById('parent-form-relationship').value.trim();
  const email = document.getElementById('parent-form-email').value.trim();
  const phone = document.getElementById('parent-form-phone').value.trim();
  const address = document.getElementById('parent-form-address').value.trim();
  const occupation = document.getElementById('parent-form-occupation').value.trim();
  const status = document.getElementById('parent-form-status').value;

  if (fname) payload.fname = fname;
  if (lname) payload.lname = lname;
  if (relationship) payload.relationship = relationship;
  if (email) payload.email = email;
  if (phone) payload.phone = phone;
  if (address) payload.address = address;
  if (occupation) payload.occupation = occupation;
  if (status) payload.status = status;

  if (!payload.fname || !payload.lname) {
    toast('First name and last name are required', 'e');
    return;
  }

  const parentId = document.getElementById('parent-form-id').value;
  const result = parentId
    ? await _apiCall(`/parents/${parentId}`, 'PUT', payload)
    : await _apiCall('/parents', 'POST', payload);

  if (!result) return;
  const parent = normalizeParent(result);
  const exists = DB.parents.some((item) => (item._id || item.id) === (parent._id || parent.id));
  if (exists) {
    DB.parents = DB.parents.map((item) => ((item._id || item.id) === (parent._id || parent.id) ? parent : item));
  } else {
    DB.parents.push(parent);
  }
  populateParentSelect();
  closeMod('mod-parent');
  toast(parentId ? 'Parent updated' : 'Parent created');
}

async function linkParentToCurrentStudent() {
  const studentId = document.getElementById('sf-id').value;
  const parentId = document.getElementById('sf-parent-select').value;
  if (!studentId || !parentId) {
    toast('Choose a student and a parent', 'e');
    return;
  }
  const result = await _apiCall(`/parents/${parentId}/link-student`, 'POST', { studentId, isPrimary: true });
  if (!result) return;
  const student = DB.students.find((item) => (item._id || item.id) === studentId);
  if (student) {
    if (!Array.isArray(student.parentIds)) student.parentIds = [];
    if (!student.parentIds.includes(parentId)) student.parentIds.push(parentId);
    if (!student.parent) {
      const parent = getParent(parentId);
      student.parent = parent ? `${parent.fname || ''} ${parent.lname || ''}`.trim() : '';
    }
  }
  toast('Parent linked to student');
}

function closeParentModal() {
  closeMod('mod-parent');
}

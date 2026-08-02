// pages/teachers.js
// Teacher listing, filtering, and CRUD behavior.
function renderTch(list) {
  if (!list) list = DB.teachers;
  const tb = document.getElementById("tch-tbody");
  if (!list.length) {
    tb.innerHTML = `<tr><td colspan="8"><div class="empty"><i class="ti ti-user-star"></i><p>No teachers</p></div></td></tr>`;
    return;
  }
  tb.innerHTML = list
    .map(
      (t, i) => `<tr>
    <td><div class="fc">${avHTML(t.fname + " " + t.lname, i + 2)}<div><div style="font-weight:500">${t.fname} ${t.lname}</div><div style="font-size:10px;color:var(--w40)">${t.email}</div><div style="font-size:10px;color:var(--w60);margin-top:3px">Class: ${getTeacherClasses(t._id).join(', ')||'—'}</div></div></div></td>
    <td style="color:var(--gold);font-family:'Syne',sans-serif;font-weight:600">${t.empId}</td>
    <td>${t.department}</td>
    <td><div style="display:flex;flex-wrap:wrap;gap:3px">${(() => {
      const assigned = DB.subjects.filter(sub => {
        const tid = sub.teacherId && typeof sub.teacherId === 'object' ? (sub.teacherId._id || sub.teacherId.id) : sub.teacherId;
        return tid === t._id;
      }).map(sub => sub.name);
      const subjects = assigned.length ? assigned : (Array.isArray(t.subjects) ? t.subjects : [t.subjects]).filter(Boolean);
      return subjects.map((s) => `<span class="badge bp" style="font-size:9.5px">${s}</span>`).join("");
    })()}</div></td>
    <td style="font-size:11.5px">${t.qualification}</td>
    <td style="color:var(--green);font-weight:500">${(t.monthlySalary || 0).toLocaleString()}</td>
    <td><span class="badge ${t.status === "Active" ? "bg" : t.status === "On Leave" ? "bo" : "br"}">${t.status}</span></td>
    <td><div style="display:flex;gap:4px">
      <button class="btn btn-g btn-sm" onclick="openTeacherProfilePage('${t._id}')"><i class="ti ti-eye"></i></button>
      <button class="btn btn-g btn-sm" onclick="editTch('${t._id}')"><i class="ti ti-edit"></i></button>
      <button class="btn btn-d btn-sm" onclick="delTch('${t._id}')"><i class="ti ti-trash"></i></button>
    </div></td>
  </tr>`,
    )
    .join("");
}
function filterTch(v) {
  renderTch(
    DB.teachers.filter((t) =>
      `${t.fname} ${t.lname} ${t.empId}`
        .toLowerCase()
        .includes(v.toLowerCase()),
    ),
  );
}
function filterTchDept(v) {
  renderTch(v ? DB.teachers.filter((t) => t.dept === v) : DB.teachers);
}
function editTch(id) {
  const t = getTch(id);
  if (!t) return;
  document.getElementById("tch-mod-t").textContent = "Edit Teacher";
  document.getElementById("tf-fn").value = t.fname;
  document.getElementById("tf-ln").value = t.lname;
  document.getElementById("tf-eid").value = t.empId;
  document.getElementById("tf-dept").value = t.department;
  document.getElementById("tf-qual").value = t.qualification || "";
  document.getElementById("tf-exp").value = t.experienceYrs || "";
  document.getElementById("tf-con").value = t.contact || "";
  document.getElementById("tf-em").value = t.email || "";
  document.getElementById("tf-sal").value = t.monthlySalary || "";
  document.getElementById("tf-join").value = t.joinDate || "";
  document.getElementById("tf-stat").value = t.status;
  document.getElementById("tf-subs").value = Array.isArray(t.subjects)
    ? t.subjects.join(", ")
    : t.subjects || "";
  document.getElementById("tf-id").value = t._id;
  document.getElementById("mod-teacher").classList.add("open");
}
async function delTch(id) {
  if (!confirm("Delete teacher?")) return;
  const result = await _apiCall(`/teachers/${id}`, "DELETE");
  if (result) {
    DB.teachers = DB.teachers.filter((t) => t._id !== id);
    renderTch();
    toast("Teacher deleted");
  }
}
async function saveTch() {
  const fn = document.getElementById("tf-fn").value.trim(),
    ln = document.getElementById("tf-ln").value.trim(),
    eid = document.getElementById("tf-eid").value.trim();
  const qual = document.getElementById("tf-qual").value.trim();
  const contact = document.getElementById("tf-con").value.trim();
  const email = document.getElementById("tf-em").value.trim();
  const salaryValue = document.getElementById("tf-sal").value.trim();
  if (!fn || !ln || !eid) {
    toast("Fill required fields", "e");
    return;
  }
  if (!qual || !contact || !email || !salaryValue) {
    toast("Qualification, contact, email and salary are required", "e");
    return;
  }
  const id = document.getElementById("tf-id").value;
  const d = {
    fname: fn,
    lname: ln,
    empId: eid,
    department: document.getElementById("tf-dept").value,
    qualification: document.getElementById("tf-qual").value,
    experienceYrs: parseInt(document.getElementById("tf-exp").value) || 0,
    contact: document.getElementById("tf-con").value,
    email: document.getElementById("tf-em").value,
    monthlySalary: parseFloat(document.getElementById("tf-sal").value) || 0,
    joinDate: document.getElementById("tf-join").value,
    status: document.getElementById("tf-stat").value,
    subjects: document
      .getElementById("tf-subs")
      .value.split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  };
  let result;
  if (id) {
    result = await _apiCall(`/teachers/${id}`, "PUT", d);
    if (result) {
      normalizeTeacher(result);
      const i = DB.teachers.findIndex((t) => t._id === id);
      if (i !== -1) DB.teachers[i] = result;
      toast("Teacher updated");
    }
  } else {
    result = await _apiCall("/teachers", "POST", d);
    if (result) {
      normalizeTeacher(result);
      DB.teachers.push(result);
      toast("Teacher added");
    }
  }
  closeMod("mod-teacher");
  renderTch();
  renderDash();
}

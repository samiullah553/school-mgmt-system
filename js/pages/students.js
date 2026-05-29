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
  const tb = document.getElementById("stu-tbody");
  if (!list.length) {
    tb.innerHTML = `<tr><td colspan="8"><div class="empty"><i class="ti ti-users"></i><p>No students found</p></div></td></tr>`;
    return;
  }
  tb.innerHTML = list
    .map((s, i) => {
      const c = getCls(s.classId);
      const bal = s.fee - s.paid;
      return `<tr>
    <td><div class="fc">${avHTML(s.fname + " " + s.lname, i)}<div><div style="font-weight:500">${s.fname} ${s.lname}</div><div style="font-size:10px;color:var(--w40)">${s.email}</div></div></div></td>
    <td style="color:var(--gold);font-family:'Syne',sans-serif;font-weight:600">${s.roll}</td>
    <td>${c ? c.name + "-" + c.section : "—"}</td><td>${s.parent}</td><td style="font-size:12px">${s.contact}</td>
    <td><div style="font-size:12px"><span style="color:var(--green)">${s.paid.toLocaleString()}</span>/${s.fee.toLocaleString()}</div>${bal > 0 ? `<div style="font-size:10px;color:var(--red)">-${bal.toLocaleString()}</div>` : ""}</td>
    <td><span class="badge ${s.status === "Active" ? "bg" : s.status === "Graduated" ? "bb" : "br"}">${s.status}</span></td>
    <td><div style="display:flex;gap:4px">
      <button class="btn btn-g btn-sm" onclick="viewStu('${s._id}')"><i class="ti ti-eye"></i></button>
      <button class="btn btn-g btn-sm" onclick="editStu('${s._id}')"><i class="ti ti-edit"></i></button>
      <button class="btn btn-d btn-sm" onclick="delStu('${s._id}')"><i class="ti ti-trash"></i></button>
    </div></td>
  </tr>`;
    })
    .join("");
}
function filterStu(v) {
  sF.q = v;
  _apSF();
}
function filterStuCls(v) {
  sF.cls = v;
  _apSF();
}
function filterStuStat(v) {
  sF.stat = v;
  _apSF();
}
function _apSF() {
  let l = DB.students;
  if (sF.q)
    l = l.filter((s) =>
      `${s.fname} ${s.lname} ${s.roll}`
        .toLowerCase()
        .includes(sF.q.toLowerCase()),
    );
  if (sF.cls) l = l.filter((s) => s.classId === sF.cls);
  if (sF.stat) l = l.filter((s) => s.status === sF.stat);
  renderStu(l);
}
function editStu(id) {
  const s = getStu(id);
  if (!s) return;
  _popCls("sf-cls");
  document.getElementById("stu-mod-t").textContent = "Edit Student";
  document.getElementById("sf-fn").value = s.fname;
  document.getElementById("sf-ln").value = s.lname;
  document.getElementById("sf-roll").value = s.roll;
  document.getElementById("sf-dob").value = s.dob || "";
  document.getElementById("sf-gen").value = s.gender;
  document.getElementById("sf-cls").value = s.classId;
  document.getElementById("sf-par").value = s.parentName;
  document.getElementById("sf-con").value = s.contact;
  document.getElementById("sf-em").value = s.email;
  document.getElementById("sf-fee").value = s.fee;
  document.getElementById("sf-stat").value = s.status;
  document.getElementById("sf-bld").value = s.blood;
  document.getElementById("sf-addr").value = s.addr || "";
  document.getElementById("sf-id").value = s._id;
  document.getElementById("mod-student").classList.add("open");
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
async function saveStu() {
  const fn = document.getElementById("sf-fn").value.trim(),
    ln = document.getElementById("sf-ln").value.trim(),
    roll = document.getElementById("sf-roll").value.trim();
  if (!fn || !ln || !roll) {
    toast("Fill required fields", "e");
    return;
  }
  const eid = document.getElementById("sf-id").value;
  const d = {
    fname: fn,
    lname: ln,
    roll: roll,
    dob: document.getElementById("sf-dob").value,
    gender: document.getElementById("sf-gen").value,
    classId: document.getElementById("sf-cls").value,
    parent: document.getElementById("sf-par").value,
    contact: document.getElementById("sf-con").value,
    email: document.getElementById("sf-em").value,
    fee: parseFloat(document.getElementById("sf-fee").value) || 0,
    status: document.getElementById("sf-stat").value,
    blood: document.getElementById("sf-bld").value,
    addr: document.getElementById("sf-addr").value,
  };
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
  closeMod("mod-student");
  renderStu();
  renderDash();
}

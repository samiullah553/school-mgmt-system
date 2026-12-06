// Dashboard page rendering.
function renderDash() {
  const userNameEl = document.getElementById("dash-user-name");
  if (userNameEl) {
    const name = (window.AUTH && AUTH.user && (AUTH.user.name || AUTH.user.email)) || "Admin";
    userNameEl.textContent = name.split(" ")[0] || "Admin";
  }

  console.log(
    "[DASHBOARD] renderDash called, students:",
    DB.students.length,
    "teachers:",
    DB.teachers.length,
    "classes:",
    DB.classes.length,
  );
  // Student counts with gender breakdown
  const totalStudents = DB.students.length;
  const girls = DB.students.filter((s) => /female/i.test(s.gender || "")).length;
  const boys = DB.students.filter((s) => /male/i.test(s.gender || "")).length;
  const stuEl = document.getElementById("st-stu");
  if (stuEl)
    stuEl.innerHTML = `<div style="font-weight:800">${totalStudents}</div><div style="font-size:12px;color:var(--w40);margin-top:4px">${boys} boys · ${girls} girls</div>`;

  document.getElementById("st-tch").textContent = DB.teachers.length;
  document.getElementById("st-cls").textContent = DB.classes.length;

  // Fees: hide amount by default; reveal when the user clicks the toggle
  const col = DB.students.reduce((s, x) => s + (parseFloat(x.paid) || 0), 0);
  const feeEl = document.getElementById("st-fee");
  if (feeEl) {
    feeEl.innerHTML = `<span id="st-fee-amt" style="display:none">${col.toLocaleString()}</span><button id="st-fee-toggle" style="font-size:11px;padding:6px 8px;border-radius:6px;border:none;background:transparent;cursor:pointer;color:var(--w40)">Show</button>`;
    const btn = document.getElementById("st-fee-toggle");
    btn.onclick = () => {
      const amt = document.getElementById("st-fee-amt");
      if (!amt) return;
      if (amt.style.display === "none") {
        amt.style.display = "inline";
        btn.textContent = "Hide";
        btn.style.color = "var(--gold)";
      } else {
        amt.style.display = "none";
        btn.textContent = "Show";
        btn.style.color = "var(--w40)";
      }
    };
  }
  document.getElementById("dash-stu").innerHTML = DB.students
    .slice(-5)
    .reverse()
    .map(
      (s, i) =>
        `<tr><td><div class="fc">${avHTML(s.fname + " " + s.lname, i)}<div><div style="font-weight:500">${s.fname} ${s.lname}</div><div style="font-size:10px;color:var(--w40)">${s.roll}</div></div></div></td><td>${clsName(s.classId)}</td><td><span class="badge ${s.status === "Active" ? "bg" : s.status === "Graduated" ? "bb" : "br"}">${s.status}</span></td></tr>`,
    )
    .join("");
  const ico = {
    General: "ti-bell",
    Academic: "ti-book",
    Event: "ti-calendar-event",
    Holiday: "ti-beach",
    Exam: "ti-file-text",
    Sports: "ti-trophy",
  };
  document.getElementById("dash-ann").innerHTML = DB.announcements
    .slice(0, 3)
    .map(
      (a) =>
        `<div class="ann-i"><div class="ann-ico" style="background:var(--navy3)"><i class="ti ${ico[a.cat] || "ti-bell"}" style="color:var(--gold)"></i></div><div><div style="font-size:12.5px;font-weight:500">${a.title}</div><div style="display:flex;gap:5px;margin-top:3px"><span class="badge ${a.priority === "Urgent" ? "br" : a.priority === "High" ? "bo" : "bb"}" style="font-size:9.5px">${a.priority}</span><span style="font-size:10px;color:var(--w40)">${a.date}</span></div></div></div>`,
    )
    .join("");
  const vals = [28, 34, 22, 42, 38, 50, 45, 60, 55, 70, 65, 80];
  const mx = Math.max(...vals);
  document.getElementById("feechart").innerHTML = vals
    .map(
      (v) =>
        `<div style="flex:1;border-radius:3px 3px 0 0;background:var(--gold);opacity:${0.22 + (0.78 * v) / mx};height:${(v / mx) * 68}px"></div>`,
    )
    .join("");
  const t = _today();
  const att = DB.attendance[t] || {};
  const p = Object.values(att).filter((v) => v === "P").length;
  const tot = Object.values(att).length;
  const rate = tot ? Math.round((p / tot) * 100) : 0;
  document.getElementById("att-p").textContent = p;
  document.getElementById("att-a").textContent = tot - p;
  document.getElementById("att-r").textContent = rate + "%";
  document.getElementById("att-bar").style.width = rate + "%";
}

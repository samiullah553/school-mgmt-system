// ═══════════════════════════════════════════════════
// DATABASE  — JSON-file-first approach
// ═══════════════════════════════════════════════════
let DB = {
  students:[], teachers:[], classes:[], subjects:[],
  attendance:{}, grades:[], payments:[], announcements:[], library:[],
  settings:{ name:'EduNexus Academy', principal:'Dr. Sarah Johnson', phone:'+1 555-0100', address:'123 Education Blvd' }
};

// Autosave to localStorage (fallback between sessions)
const _save = () => { try{ localStorage.setItem('enx_db', JSON.stringify(DB)); }catch(e){} };
const _load = () => {
  try{ const s=localStorage.getItem('enx_db'); if(s){ DB=JSON.parse(s); return; } } catch(e){}
  _seed();
};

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
  const payload = { section:sec, exportedAt:new Date().toISOString(), data:DB[sec] };
  _dl(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}), `${sec}_${_today()}.json`);
  toast(`${sec}.json exported`);
}
// ── Import one section ──
function importSection(sec, e){
  const f = e.target.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = ev => {
    try{
      const p = JSON.parse(ev.target.result);
      DB[sec] = Array.isArray(p) ? p : (Array.isArray(p.data) ? p.data : (() => { throw 0; })());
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

// ══ SEED ══
function _seed(){
  DB.classes=[
    {id:'c1',name:'Grade 9',section:'A',teacher:'t1',capacity:35,room:'101',fee:4500},
    {id:'c2',name:'Grade 10',section:'A',teacher:'t2',capacity:35,room:'102',fee:5000},
    {id:'c3',name:'Grade 10',section:'B',teacher:'t3',capacity:35,room:'103',fee:5000},
    {id:'c4',name:'Grade 11',section:'A',teacher:'t4',capacity:30,room:'201',fee:5500},
    {id:'c5',name:'Grade 12',section:'A',teacher:'t5',capacity:30,room:'202',fee:6000},
  ];
  DB.teachers=[
    {id:'t1',fname:'Robert',lname:'Mitchell',empid:'TCH-001',dept:'Science',qual:'M.Sc. Physics',exp:8,contact:'+1 555-0101',email:'rmitchell@edu.com',salary:4200,join:'2017-08-15',status:'Active',subjects:['Physics','Chemistry']},
    {id:'t2',fname:'Amanda',lname:'Chen',empid:'TCH-002',dept:'Mathematics',qual:'M.Sc. Mathematics',exp:6,contact:'+1 555-0102',email:'achen@edu.com',salary:4000,join:'2019-07-20',status:'Active',subjects:['Algebra','Calculus']},
    {id:'t3',fname:'James',lname:'Williams',empid:'TCH-003',dept:'English',qual:'M.A. English Literature',exp:10,contact:'+1 555-0103',email:'jwilliams@edu.com',salary:3900,join:'2015-08-01',status:'Active',subjects:['English','Literature']},
    {id:'t4',fname:'Priya',lname:'Sharma',empid:'TCH-004',dept:'Computer Science',qual:'M.Tech CS',exp:5,contact:'+1 555-0104',email:'psharma@edu.com',salary:4500,join:'2020-01-10',status:'Active',subjects:['Programming','Web Dev']},
    {id:'t5',fname:'Carlos',lname:'Rivera',empid:'TCH-005',dept:'Social Studies',qual:'M.A. History',exp:12,contact:'+1 555-0105',email:'crivera@edu.com',salary:3800,join:'2013-09-05',status:'Active',subjects:['History','Geography']},
  ];
  DB.students=[
    {id:'s1',fname:'Ethan',lname:'Parker',roll:'2025-001',dob:'2009-03-15',gender:'Male',classId:'c2',parent:'Mark Parker',contact:'+1 555-1001',email:'eparker@gmail.com',fee:5000,paid:3000,status:'Active',blood:'O+',addr:'45 Oak Lane'},
    {id:'s2',fname:'Sophia',lname:'Turner',roll:'2025-002',dob:'2009-07-22',gender:'Female',classId:'c2',parent:'Helen Turner',contact:'+1 555-1002',email:'sturner@gmail.com',fee:5000,paid:5000,status:'Active',blood:'A+',addr:'78 Maple Ave'},
    {id:'s3',fname:'Liam',lname:'Johnson',roll:'2025-003',dob:'2009-11-05',gender:'Male',classId:'c3',parent:'Sarah Johnson',contact:'+1 555-1003',email:'ljohnson@gmail.com',fee:5000,paid:2500,status:'Active',blood:'B+',addr:'23 Pine Rd'},
    {id:'s4',fname:'Ava',lname:'Martinez',roll:'2025-004',dob:'2010-01-18',gender:'Female',classId:'c1',parent:'Carlos Martinez',contact:'+1 555-1004',email:'amartinez@gmail.com',fee:4500,paid:4500,status:'Active',blood:'AB+',addr:'56 Elm Street'},
    {id:'s5',fname:'Noah',lname:'Wilson',roll:'2025-005',dob:'2008-08-30',gender:'Male',classId:'c4',parent:'David Wilson',contact:'+1 555-1005',email:'nwilson@gmail.com',fee:5500,paid:0,status:'Active',blood:'O-',addr:'12 Cedar Blvd'},
    {id:'s6',fname:'Isabella',lname:'Brown',roll:'2025-006',dob:'2009-05-12',gender:'Female',classId:'c2',parent:'Jennifer Brown',contact:'+1 555-1006',email:'ibrown@gmail.com',fee:5000,paid:5000,status:'Active',blood:'A-',addr:'89 Birch Way'},
    {id:'s7',fname:'Mason',lname:'Davis',roll:'2025-007',dob:'2009-09-25',gender:'Male',classId:'c3',parent:'Thomas Davis',contact:'+1 555-1007',email:'mdavis@gmail.com',fee:5000,paid:2000,status:'Active',blood:'B-',addr:'34 Walnut Dr'},
    {id:'s8',fname:'Charlotte',lname:'Lee',roll:'2025-008',dob:'2007-12-03',gender:'Female',classId:'c5',parent:'Grace Lee',contact:'+1 555-1008',email:'clee@gmail.com',fee:6000,paid:6000,status:'Active',blood:'O+',addr:'67 Spruce St'},
  ];
  DB.subjects=[
    {id:'sb1',name:'Physics',code:'PHY-101',dept:'Science',teacher:'t1',classes:'Grade 10, Grade 11',credits:4},
    {id:'sb2',name:'Mathematics',code:'MAT-101',dept:'Mathematics',teacher:'t2',classes:'Grade 9, Grade 10',credits:5},
    {id:'sb3',name:'English',code:'ENG-101',dept:'English',teacher:'t3',classes:'Grade 9, Grade 10, Grade 11',credits:4},
    {id:'sb4',name:'Computer Science',code:'CS-101',dept:'Computer Science',teacher:'t4',classes:'Grade 11, Grade 12',credits:4},
    {id:'sb5',name:'History',code:'HIS-101',dept:'Social Studies',teacher:'t5',classes:'Grade 10, Grade 11, Grade 12',credits:3},
  ];
  DB.grades=[
    {id:'g1',studentId:'s1',subject:'Physics',type:'Midterm',marks:78,total:100,term:'Term 1'},
    {id:'g2',studentId:'s1',subject:'Mathematics',type:'Midterm',marks:92,total:100,term:'Term 1'},
    {id:'g3',studentId:'s2',subject:'Physics',type:'Midterm',marks:88,total:100,term:'Term 1'},
    {id:'g4',studentId:'s2',subject:'Mathematics',type:'Midterm',marks:95,total:100,term:'Term 1'},
    {id:'g5',studentId:'s3',subject:'English',type:'Midterm',marks:72,total:100,term:'Term 1'},
    {id:'g6',studentId:'s4',subject:'Mathematics',type:'Midterm',marks:68,total:100,term:'Term 1'},
  ];
  DB.announcements=[
    {id:'a1',title:'Annual Sports Day – Registration Open',cat:'Sports',priority:'High',msg:'Registration for Annual Sports Day is now open. Students must register by May 25.',date:'2025-05-10',author:'Admin'},
    {id:'a2',title:'Mid-term Examination Schedule Released',cat:'Exam',priority:'Urgent',msg:'The mid-term examination schedule has been released. Exams commence from June 1, 2025.',date:'2025-05-08',author:'Academic Office'},
    {id:'a3',title:'Parent-Teacher Meeting – Grade 10',cat:'Academic',priority:'Normal',msg:'A Parent-Teacher meeting for Grade 10 is scheduled for May 30 from 10 AM to 2 PM.',date:'2025-05-05',author:'Principal'},
  ];
  DB.library=[
    {id:'lb1',title:'Fundamentals of Physics',isbn:'978-0-13-429',author:'David Halliday',cat:'Science',copies:8,available:5},
    {id:'lb2',title:'Advanced Mathematics',isbn:'978-0-07-154',author:'Erwin Kreyszig',cat:'Mathematics',copies:6,available:4},
    {id:'lb3',title:'English Literature Anthology',isbn:'978-0-19-432',author:'Various',cat:'Literature',copies:10,available:8},
    {id:'lb4',title:'World History',isbn:'978-0-13-567',author:'William McNeill',cat:'History',copies:5,available:3},
    {id:'lb5',title:'Introduction to Programming',isbn:'978-0-07-245',author:'John Zelle',cat:'Science',copies:12,available:9},
  ];
  const t=_today();
  DB.attendance={};DB.attendance[t]={};
  DB.students.forEach(s=>{ DB.attendance[t][s.id]=Math.random()>.15?'P':'A'; });
  _save();
}

// ══ UTILS ══
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,4);
const getCls=id=>DB.classes.find(c=>c.id===id);
const getTch=id=>DB.teachers.find(t=>t.id===id);
const getStu=id=>DB.students.find(s=>s.id===id);
const clsName=id=>{const c=getCls(id);return c?`${c.name}-${c.section}`:'—';};
const tchName=id=>{const t=getTch(id);return t?`${t.fname} ${t.lname}`:'—';};
const AVC=['av-b','av-g','av-gr','av-p','av-r','av-o'];
const avHTML=(name,i)=>{const ini=name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();return`<div class="av ${AVC[i%AVC.length]}">${ini}</div>`;};
const grade=p=>p>=90?'A':p>=80?'B':p>=70?'C':p>=60?'D':'F';

function toast(msg,t='s'){
  const el=document.getElementById('toast');
  el.className=`toast on t${t}`;
  el.querySelector('i').className=t==='s'?'ti ti-circle-check':'ti ti-circle-x';
  document.getElementById('toast-msg').textContent=msg;
  clearTimeout(toast._t); toast._t=setTimeout(()=>el.classList.remove('on'),3200);
}

// ══ NAV ══
const ptitles={
  dashboard:['Dashboard','Welcome back, Administrator'],
  students:['Students','Manage student records'],teachers:['Teachers','Teaching staff'],
  classes:['Classes & Sections','Manage classes'],subjects:['Subjects','Curriculum'],
  schedule:['Schedule','Weekly timetable'],attendance:['Attendance','Mark & track'],
  grades:['Grades & Results','Academic performance'],finance:['Finance & Fees','Fee management'],
  exammaker:['Exam Maker','Build exams from JSON question banks'],
  announce:['Announcements','School communications'],library:['Library','Book management'],
  settings:['Settings','System configuration']
};
let curPage='dashboard';
function nav(page,el){
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('on'));
  document.querySelectorAll('.ni').forEach(n=>n.classList.remove('on'));
  document.getElementById('p-'+page).classList.add('on');
  if(el) el.classList.add('on');
  else document.querySelectorAll('.ni').forEach(n=>{ if(n.getAttribute('onclick')?.includes(`'${page}'`)) n.classList.add('on'); });
  const[tt,ss]=ptitles[page]||[page,''];
  document.getElementById('ptitle').childNodes[0].textContent=tt;
  document.getElementById('psub').textContent=ss;
  curPage=page; renderPage(page);
}
function renderPage(p){
  ({dashboard:renderDash,students:renderStu,teachers:renderTch,classes:renderCls,
    subjects:renderSub,schedule:renderSched,attendance:renderAttPage,grades:renderGrd,
    finance:renderFin,exammaker:renderEM,announce:renderAnn,library:renderLib})[p]?.();
}

// ══ DASHBOARD ══
function renderDash(){
  document.getElementById('st-stu').textContent=DB.students.length;
  document.getElementById('st-tch').textContent=DB.teachers.length;
  document.getElementById('st-cls').textContent=DB.classes.length;
  const col=DB.students.reduce((s,x)=>s+x.paid,0);
  document.getElementById('st-fee').textContent='$'+col.toLocaleString();
  // recent students
  document.getElementById('dash-stu').innerHTML=DB.students.slice(-5).reverse().map((s,i)=>`<tr><td><div class="fc">${avHTML(s.fname+' '+s.lname,i)}<div><div style="font-weight:500">${s.fname} ${s.lname}</div><div style="font-size:10px;color:var(--w40)">${s.roll}</div></div></div></td><td>${clsName(s.classId)}</td><td><span class="badge ${s.status==='Active'?'bg':s.status==='Graduated'?'bb':'br'}">${s.status}</span></td></tr>`).join('');
  // announcements
  const ico={General:'ti-bell',Academic:'ti-book',Event:'ti-calendar-event',Holiday:'ti-beach',Exam:'ti-file-text',Sports:'ti-trophy'};
  document.getElementById('dash-ann').innerHTML=DB.announcements.slice(0,3).map(a=>`<div class="ann-i"><div class="ann-ico" style="background:var(--navy3)"><i class="ti ${ico[a.cat]||'ti-bell'}" style="color:var(--gold)"></i></div><div><div style="font-size:12.5px;font-weight:500">${a.title}</div><div style="display:flex;gap:5px;margin-top:3px"><span class="badge ${a.priority==='Urgent'?'br':a.priority==='High'?'bo':'bb'}" style="font-size:9.5px">${a.priority}</span><span style="font-size:10px;color:var(--w40)">${a.date}</span></div></div></div>`).join('');
  // fee chart
  const vals=[28,34,22,42,38,50,45,60,55,70,65,80];const mx=Math.max(...vals);
  document.getElementById('feechart').innerHTML=vals.map(v=>`<div style="flex:1;border-radius:3px 3px 0 0;background:var(--gold);opacity:${.22+.78*v/mx};height:${(v/mx)*68}px"></div>`).join('');
  // attendance
  const t=_today();const att=DB.attendance[t]||{};
  const p=Object.values(att).filter(v=>v==='P').length;const tot=Object.values(att).length;
  const rate=tot?Math.round(p/tot*100):0;
  document.getElementById('att-p').textContent=p;
  document.getElementById('att-a').textContent=tot-p;
  document.getElementById('att-r').textContent=rate+'%';
  document.getElementById('att-bar').style.width=rate+'%';
}

// ══ STUDENTS ══
let sF={q:'',cls:'',stat:''};
function renderStu(list){
  if(!list) list=DB.students;
  const cf=document.getElementById('stu-cls-flt');
  cf.innerHTML='<option value="">All Classes</option>'+DB.classes.map(c=>`<option value="${c.id}">${c.name}-${c.section}</option>`).join('');
  const tb=document.getElementById('stu-tbody');
  if(!list.length){tb.innerHTML=`<tr><td colspan="8"><div class="empty"><i class="ti ti-users"></i><p>No students found</p></div></td></tr>`;return;}
  tb.innerHTML=list.map((s,i)=>{const c=getCls(s.classId);const bal=s.fee-s.paid;return`<tr>
    <td><div class="fc">${avHTML(s.fname+' '+s.lname,i)}<div><div style="font-weight:500">${s.fname} ${s.lname}</div><div style="font-size:10px;color:var(--w40)">${s.email}</div></div></div></td>
    <td style="color:var(--gold);font-family:'Syne',sans-serif;font-weight:600">${s.roll}</td>
    <td>${c?c.name+'-'+c.section:'—'}</td><td>${s.parent}</td><td style="font-size:12px">${s.contact}</td>
    <td><div style="font-size:12px"><span style="color:var(--green)">$${s.paid.toLocaleString()}</span>/$${s.fee.toLocaleString()}</div>${bal>0?`<div style="font-size:10px;color:var(--red)">-$${bal.toLocaleString()}</div>`:''}</td>
    <td><span class="badge ${s.status==='Active'?'bg':s.status==='Graduated'?'bb':'br'}">${s.status}</span></td>
    <td><div style="display:flex;gap:4px">
      <button class="btn btn-g btn-sm" onclick="viewStu('${s.id}')"><i class="ti ti-eye"></i></button>
      <button class="btn btn-g btn-sm" onclick="editStu('${s.id}')"><i class="ti ti-edit"></i></button>
      <button class="btn btn-d btn-sm" onclick="delStu('${s.id}')"><i class="ti ti-trash"></i></button>
    </div></td>
  </tr>`;}).join('');
}
function filterStu(v){sF.q=v;_apSF();}function filterStuCls(v){sF.cls=v;_apSF();}function filterStuStat(v){sF.stat=v;_apSF();}
function _apSF(){let l=DB.students;if(sF.q)l=l.filter(s=>`${s.fname} ${s.lname} ${s.roll}`.toLowerCase().includes(sF.q.toLowerCase()));if(sF.cls)l=l.filter(s=>s.classId===sF.cls);if(sF.stat)l=l.filter(s=>s.status===sF.stat);renderStu(l);}
function editStu(id){
  const s=getStu(id);if(!s)return;
  _popCls('sf-cls');
  document.getElementById('stu-mod-t').textContent='Edit Student';
  (['fn','ln','roll','dob','gen','par','con','em','fee','stat','bld','addr']).forEach(()=>{});
  document.getElementById('sf-fn').value=s.fname;document.getElementById('sf-ln').value=s.lname;document.getElementById('sf-roll').value=s.roll;
  document.getElementById('sf-dob').value=s.dob||'';document.getElementById('sf-gen').value=s.gender;document.getElementById('sf-cls').value=s.classId;
  document.getElementById('sf-par').value=s.parent;document.getElementById('sf-con').value=s.contact;document.getElementById('sf-em').value=s.email;
  document.getElementById('sf-fee').value=s.fee;document.getElementById('sf-stat').value=s.status;document.getElementById('sf-bld').value=s.blood;
  document.getElementById('sf-addr').value=s.addr||'';document.getElementById('sf-id').value=s.id;
  document.getElementById('mod-student').classList.add('open');
}
function delStu(id){if(!confirm('Delete student?'))return;DB.students=DB.students.filter(s=>s.id!==id);_save();renderStu();renderDash();toast('Student deleted');}
function saveStu(){
  const fn=document.getElementById('sf-fn').value.trim(),ln=document.getElementById('sf-ln').value.trim(),roll=document.getElementById('sf-roll').value.trim();
  if(!fn||!ln||!roll){toast('Fill required fields','e');return;}
  const eid=document.getElementById('sf-id').value;
  const d={fname:fn,lname:ln,roll,dob:document.getElementById('sf-dob').value,gender:document.getElementById('sf-gen').value,classId:document.getElementById('sf-cls').value,parent:document.getElementById('sf-par').value,contact:document.getElementById('sf-con').value,email:document.getElementById('sf-em').value,fee:parseFloat(document.getElementById('sf-fee').value)||0,status:document.getElementById('sf-stat').value,blood:document.getElementById('sf-bld').value,addr:document.getElementById('sf-addr').value};
  if(eid){const i=DB.students.findIndex(s=>s.id===eid);d.paid=DB.students[i].paid;DB.students[i]={...DB.students[i],...d};toast('Student updated');}
  else{d.id=uid();d.paid=0;DB.students.push(d);toast('Student added');}
  _save();closeMod('mod-student');renderStu();renderDash();
}

// ══ TEACHERS ══
function renderTch(list){
  if(!list)list=DB.teachers;
  const tb=document.getElementById('tch-tbody');
  if(!list.length){tb.innerHTML=`<tr><td colspan="8"><div class="empty"><i class="ti ti-user-star"></i><p>No teachers</p></div></td></tr>`;return;}
  tb.innerHTML=list.map((t,i)=>`<tr>
    <td><div class="fc">${avHTML(t.fname+' '+t.lname,i+2)}<div><div style="font-weight:500">${t.fname} ${t.lname}</div><div style="font-size:10px;color:var(--w40)">${t.email}</div></div></div></td>
    <td style="color:var(--gold);font-family:'Syne',sans-serif;font-weight:600">${t.empid}</td>
    <td>${t.dept}</td>
    <td><div style="display:flex;flex-wrap:wrap;gap:3px">${(Array.isArray(t.subjects)?t.subjects:[t.subjects]).map(s=>`<span class="badge bp" style="font-size:9.5px">${s}</span>`).join('')}</div></td>
    <td style="font-size:11.5px">${t.qual}</td>
    <td style="color:var(--green);font-weight:500">$${(t.salary||0).toLocaleString()}</td>
    <td><span class="badge ${t.status==='Active'?'bg':t.status==='On Leave'?'bo':'br'}">${t.status}</span></td>
    <td><div style="display:flex;gap:4px">
      <button class="btn btn-g btn-sm" onclick="editTch('${t.id}')"><i class="ti ti-edit"></i></button>
      <button class="btn btn-d btn-sm" onclick="delTch('${t.id}')"><i class="ti ti-trash"></i></button>
    </div></td>
  </tr>`).join('');
}
function filterTch(v){renderTch(DB.teachers.filter(t=>`${t.fname} ${t.lname} ${t.empid}`.toLowerCase().includes(v.toLowerCase())));}
function filterTchDept(v){renderTch(v?DB.teachers.filter(t=>t.dept===v):DB.teachers);}
function editTch(id){
  const t=getTch(id);if(!t)return;
  document.getElementById('tch-mod-t').textContent='Edit Teacher';
  document.getElementById('tf-fn').value=t.fname;document.getElementById('tf-ln').value=t.lname;document.getElementById('tf-eid').value=t.empid;
  document.getElementById('tf-dept').value=t.dept;document.getElementById('tf-qual').value=t.qual||'';document.getElementById('tf-exp').value=t.exp||'';
  document.getElementById('tf-con').value=t.contact||'';document.getElementById('tf-em').value=t.email||'';document.getElementById('tf-sal').value=t.salary||'';
  document.getElementById('tf-join').value=t.join||'';document.getElementById('tf-stat').value=t.status;
  document.getElementById('tf-subs').value=Array.isArray(t.subjects)?t.subjects.join(', '):t.subjects||'';
  document.getElementById('tf-id').value=t.id;
  document.getElementById('mod-teacher').classList.add('open');
}
function delTch(id){if(!confirm('Delete teacher?'))return;DB.teachers=DB.teachers.filter(t=>t.id!==id);_save();renderTch();toast('Teacher deleted');}
function saveTch(){
  const fn=document.getElementById('tf-fn').value.trim(),ln=document.getElementById('tf-ln').value.trim(),eid=document.getElementById('tf-eid').value.trim();
  if(!fn||!ln||!eid){toast('Fill required fields','e');return;}
  const id=document.getElementById('tf-id').value;
  const d={fname:fn,lname:ln,empid:eid,dept:document.getElementById('tf-dept').value,qual:document.getElementById('tf-qual').value,exp:parseInt(document.getElementById('tf-exp').value)||0,contact:document.getElementById('tf-con').value,email:document.getElementById('tf-em').value,salary:parseFloat(document.getElementById('tf-sal').value)||0,join:document.getElementById('tf-join').value,status:document.getElementById('tf-stat').value,subjects:document.getElementById('tf-subs').value.split(',').map(s=>s.trim()).filter(Boolean)};
  if(id){const i=DB.teachers.findIndex(t=>t.id===id);DB.teachers[i]={...DB.teachers[i],...d};toast('Teacher updated');}
  else{d.id=uid();DB.teachers.push(d);toast('Teacher added');}
  _save();closeMod('mod-teacher');renderTch();renderDash();
}

// ══ CLASSES ══
function renderCls(){
  const g=document.getElementById('cls-grid');
  if(!DB.classes.length){g.innerHTML=`<div class="empty" style="grid-column:1/-1"><i class="ti ti-building-community"></i><p>No classes yet</p></div>`;return;}
  const cols=['var(--blue)','var(--gold)','var(--green)','var(--purple)','var(--orange)','var(--red)'];
  g.innerHTML=DB.classes.map((c,i)=>{
    const tch=getTch(c.teacher);const enr=DB.students.filter(s=>s.classId===c.id).length;const pct=c.capacity?Math.round(enr/c.capacity*100):0;
    return`<div class="card" style="border-top:3px solid ${cols[i%cols.length]}">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px">
        <div><div style="font-family:'Syne',sans-serif;font-size:19px;font-weight:800">${c.name}</div><div style="font-size:11px;color:var(--w40)">Section ${c.section} · Room ${c.room||'—'}</div></div>
        <span class="badge bgold" style="font-size:12px;font-family:'Syne',sans-serif;font-weight:700">${enr}/${c.capacity}</span>
      </div>
      <div style="font-size:12px;margin-bottom:10px"><div style="color:var(--w40);font-size:10.5px;margin-bottom:3px">CLASS TEACHER</div><div style="font-weight:500">${tch?tch.fname+' '+tch.lname:'Not assigned'}</div></div>
      <div style="margin-bottom:11px"><div style="display:flex;justify-content:space-between;font-size:10px;color:var(--w40);margin-bottom:4px"><span>Enrollment</span><span>${pct}%</span></div><div class="pb"><div class="pf" style="background:${cols[i%cols.length]};width:${pct}%"></div></div></div>
      <div style="font-size:12px;color:var(--w40)">Annual Fee: <span style="color:var(--green);font-weight:500">$${(c.fee||0).toLocaleString()}</span></div>
      <div style="display:flex;gap:7px;margin-top:13px">
        <button class="btn btn-g btn-sm" style="flex:1" onclick="editCls('${c.id}')"><i class="ti ti-edit"></i>Edit</button>
        <button class="btn btn-d btn-sm" onclick="delCls('${c.id}')"><i class="ti ti-trash"></i></button>
      </div>
    </div>`;
  }).join('');
}
function editCls(id){const c=getCls(id);if(!c)return;_popTch('cf-tch');document.getElementById('cf-name').value=c.name;document.getElementById('cf-sec').value=c.section;document.getElementById('cf-tch').value=c.teacher;document.getElementById('cf-cap').value=c.capacity;document.getElementById('cf-room').value=c.room||'';document.getElementById('cf-fee').value=c.fee||'';document.getElementById('cf-id').value=c.id;document.getElementById('mod-class').classList.add('open');}
function delCls(id){if(!confirm('Delete class?'))return;DB.classes=DB.classes.filter(c=>c.id!==id);_save();renderCls();toast('Class deleted');}
function saveCls(){const name=document.getElementById('cf-name').value.trim();if(!name){toast('Enter class name','e');return;}const id=document.getElementById('cf-id').value;const d={name,section:document.getElementById('cf-sec').value,teacher:document.getElementById('cf-tch').value,capacity:parseInt(document.getElementById('cf-cap').value)||30,room:document.getElementById('cf-room').value,fee:parseFloat(document.getElementById('cf-fee').value)||0};if(id){const i=DB.classes.findIndex(c=>c.id===id);DB.classes[i]={...DB.classes[i],...d};}else{d.id=uid();DB.classes.push(d);}  _save();closeMod('mod-class');renderCls();toast('Class saved');}

// ══ SUBJECTS ══
function renderSub(){
  const tb=document.getElementById('sub-tbody');
  if(!DB.subjects.length){tb.innerHTML=`<tr><td colspan="7"><div class="empty"><i class="ti ti-book"></i><p>No subjects</p></div></td></tr>`;return;}
  const dc={Science:'bb',Mathematics:'bgold',English:'bg','Computer Science':'bp','Social Studies':'bo',Arts:'br'};
  tb.innerHTML=DB.subjects.map(s=>{const t=getTch(s.teacher);return`<tr><td style="font-weight:500">${s.name}</td><td style="color:var(--gold);font-family:'Syne',sans-serif">${s.code}</td><td><span class="badge ${dc[s.dept]||'bb'}">${s.dept}</span></td><td>${t?t.fname+' '+t.lname:'—'}</td><td style="font-size:11.5px;color:var(--w70)">${s.classes}</td><td><span class="badge bp">${s.credits} cr</span></td><td><button class="btn btn-d btn-sm" onclick="delSub('${s.id}')"><i class="ti ti-trash"></i></button></td></tr>`;}).join('');
}
function delSub(id){DB.subjects=DB.subjects.filter(s=>s.id!==id);_save();renderSub();}
function saveSubj(){const name=document.getElementById('sbf-name').value.trim();if(!name){toast('Enter subject name','e');return;}DB.subjects.push({id:uid(),name,code:document.getElementById('sbf-code').value,dept:document.getElementById('sbf-dept').value,teacher:document.getElementById('sbf-tch').value,classes:document.getElementById('sbf-cls').value,credits:parseInt(document.getElementById('sbf-cr').value)||3});_save();closeMod('mod-subject');renderSub();toast('Subject added');}

// ══ SCHEDULE ══
function renderSched(){
  const s=document.getElementById('sched-cls');s.innerHTML='<option value="">Select Class</option>'+DB.classes.map(c=>`<option value="${c.id}">${c.name}-${c.section}</option>`).join('');
  loadSched('');
}
function loadSched(classId){
  const times=['8:00','9:00','10:00','11:00','12:00','1:00','2:00'];
  const subs=DB.subjects.length?DB.subjects.map(s=>s.name):['Math','Physics','English','History','CS'];
  const cols=['var(--blue)','var(--gold)','var(--green)','var(--purple)','var(--orange)'];
  document.getElementById('sched-grid').innerHTML=times.map((tm,ti)=>`<div style="display:grid;grid-template-columns:76px repeat(5,1fr);gap:7px;margin-bottom:7px"><div style="display:flex;align-items:center;font-size:10.5px;color:var(--w40);font-weight:500">${tm}</div>${[0,1,2,3,4].map(di=>{if(ti===2&&di===2)return`<div style="background:var(--navy3);border-radius:7px;padding:7px;display:flex;align-items:center;justify-content:center;font-size:10.5px;color:var(--w40)">Break</div>`;const has=Math.random()>.22;const sub=subs[(ti+di)%subs.length];const col=cols[(ti+di)%cols.length];return has?`<div style="background:var(--navy3);border-radius:7px;padding:7px;border-left:2px solid ${col}"><div style="font-size:11.5px;font-weight:500">${sub}</div><div style="font-size:10px;color:var(--w40);margin-top:1px">${DB.teachers.length?tchName(DB.teachers[(ti+di)%DB.teachers.length].id):'—'}</div></div>`:`<div style="background:var(--w04);border-radius:7px;min-height:48px"></div>`;}).join('')}</div>`).join('');
}

// ══ ATTENDANCE ══
function renderAttPage(){
  document.getElementById('att-date').value=_today();
  const s=document.getElementById('att-cls');s.innerHTML='<option value="">Select Class</option>'+DB.classes.map(c=>`<option value="${c.id}">${c.name}-${c.section}</option>`).join('');
  loadAtt();
}
function loadAtt(){
  const date=document.getElementById('att-date').value;const cls=document.getElementById('att-cls').value;
  const tb=document.getElementById('att-tbody');
  if(!cls){tb.innerHTML=`<tr><td colspan="4"><div class="empty"><i class="ti ti-clipboard-check"></i><p>Select a class to mark attendance</p></div></td></tr>`;return;}
  const stus=DB.students.filter(s=>s.classId===cls);
  if(!DB.attendance[date])DB.attendance[date]={};
  tb.innerHTML=stus.map((s,i)=>{const st=DB.attendance[date][s.id]||'P';return`<tr><td><div class="fc">${avHTML(s.fname+' '+s.lname,i)}<span style="font-weight:500">${s.fname} ${s.lname}</span></div></td><td style="color:var(--gold)">${s.roll}</td><td><div style="display:flex;gap:6px"><div class="ac ap" style="opacity:${st==='P'?1:.35}" onclick="setAtt('${s.id}','P','${date}',this)">P</div><div class="ac aa" style="opacity:${st==='A'?1:.35}" onclick="setAtt('${s.id}','A','${date}',this)">A</div><div class="ac al" style="opacity:${st==='L'?1:.35}" onclick="setAtt('${s.id}','L','${date}',this)">L</div></div></td><td><input type="text" class="fc2" style="max-width:190px;height:29px" placeholder="Remark…"></td></tr>`;}).join('');
}
function setAtt(sid,stat,date,el){if(!DB.attendance[date])DB.attendance[date]={};DB.attendance[date][sid]=stat;el.closest('tr').querySelectorAll('.ac').forEach(c=>c.style.opacity='.35');el.style.opacity='1';}
function saveAtt(){_save();toast('Attendance saved');}

// ══ GRADES ══
function renderGrd(){
  const s=document.getElementById('grd-cls');s.innerHTML='<option value="">Select Class</option>'+DB.classes.map(c=>`<option value="${c.id}">${c.name}-${c.section}</option>`).join('');
  loadGrades();
}
function loadGrades(){
  const cls=document.getElementById('grd-cls').value;const tb=document.getElementById('grd-tbody');const hd=document.getElementById('grd-head');
  if(!cls){tb.innerHTML=`<tr><td colspan="2"><div class="empty"><i class="ti ti-award"></i><p>Select a class</p></div></td></tr>`;return;}
  const stus=DB.students.filter(s=>s.classId===cls);const subs=[...new Set(DB.grades.map(g=>g.subject))];
  if(!subs.length){tb.innerHTML=`<tr><td colspan="2"><div class="empty"><p>No grades recorded yet</p></div></td></tr>`;return;}
  hd.innerHTML=`<tr><th>Student</th><th>Roll</th>${subs.map(s=>`<th>${s}</th>`).join('')}<th>Avg</th></tr>`;
  tb.innerHTML=stus.map((s,i)=>{const mks=subs.map(sub=>{const g=DB.grades.find(gr=>gr.studentId===s.id&&gr.subject===sub);return g?Math.round(g.marks/g.total*100):null;});const vld=mks.filter(m=>m!==null);const avg=vld.length?Math.round(vld.reduce((a,b)=>a+b,0)/vld.length):null;return`<tr><td><div class="fc">${avHTML(s.fname+' '+s.lname,i)}<span style="font-weight:500">${s.fname} ${s.lname}</span></div></td><td style="color:var(--gold)">${s.roll}</td>${mks.map(m=>m!==null?`<td><span class="g${grade(m)}" style="font-weight:700">${grade(m)}</span><span style="font-size:10px;color:var(--w40);margin-left:3px">${m}%</span></td>`:`<td style="color:var(--w40)">—</td>`).join('')}<td>${avg!==null?`<span class="g${grade(avg)}" style="font-weight:800;font-size:14px">${grade(avg)}</span><span style="font-size:10px;color:var(--w40);margin-left:3px">${avg}%</span>`:'—'}</td></tr>`;}).join('');
}
function saveGrd(){const sid=document.getElementById('gf-stu').value;const sub=document.getElementById('gf-sub').value;const mks=parseFloat(document.getElementById('gf-mks').value);const tot=parseFloat(document.getElementById('gf-tot').value)||100;if(!sid||!sub||isNaN(mks)){toast('Fill all fields','e');return;}DB.grades.push({id:uid(),studentId:sid,subject:sub,type:document.getElementById('gf-type').value,marks:mks,total:tot,term:document.getElementById('gf-term').value});_save();closeMod('mod-grade');loadGrades();toast('Grade saved');}

// ══ FINANCE ══
function renderFin(){
  const tot=DB.students.reduce((s,x)=>s+x.fee,0);const col=DB.students.reduce((s,x)=>s+x.paid,0);
  document.getElementById('fin-col').textContent='$'+col.toLocaleString();
  document.getElementById('fin-pen').textContent='$'+(tot-col).toLocaleString();
  document.getElementById('fin-tot').textContent='$'+tot.toLocaleString();
  document.getElementById('fin-tbody').innerHTML=DB.students.map((s,i)=>{const c=getCls(s.classId);const bal=s.fee-s.paid;const st=bal===0?'Paid':s.paid===0?'Unpaid':'Partial';return`<tr><td><div class="fc">${avHTML(s.fname+' '+s.lname,i)}<span style="font-weight:500">${s.fname} ${s.lname}</span></div></td><td>${c?c.name+'-'+c.section:'—'}</td><td>$${s.fee.toLocaleString()}</td><td style="color:var(--green)">$${s.paid.toLocaleString()}</td><td style="color:${bal>0?'var(--red)':'var(--green)'}">$${bal.toLocaleString()}</td><td style="font-size:11.5px;color:var(--w40)">Jun 30, 2025</td><td><span class="badge ${st==='Paid'?'bg':st==='Unpaid'?'br':'bo'}">${st}</span></td><td><button class="btn btn-p btn-sm" onclick="qPay('${s.id}')"><i class="ti ti-plus"></i>Pay</button></td></tr>`;}).join('');
}
function qPay(sid){const sel=document.getElementById('pf-stu');sel.innerHTML='<option value="">Select Student</option>'+DB.students.map(s=>`<option value="${s.id}" ${s.id===sid?'selected':''}>${s.fname} ${s.lname} (${s.roll})</option>`).join('');document.getElementById('pf-date').value=_today();['pf-amt','pf-rec','pf-rem'].forEach(id=>document.getElementById(id).value='');document.getElementById('mod-payment').classList.add('open');}
function savePay(){const sid=document.getElementById('pf-stu').value;const amt=parseFloat(document.getElementById('pf-amt').value)||0;if(!sid||!amt){toast('Fill required fields','e');return;}const i=DB.students.findIndex(s=>s.id===sid);if(i>-1)DB.students[i].paid=Math.min(DB.students[i].fee,DB.students[i].paid+amt);DB.payments.push({id:uid(),studentId:sid,amount:amt,date:document.getElementById('pf-date').value,method:document.getElementById('pf-mth').value,receipt:document.getElementById('pf-rec').value});_save();closeMod('mod-payment');renderFin();renderDash();toast('Payment recorded');}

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
function loadBank(lv, e){
  const f=e.target.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=ev=>{
    try{
      const data=JSON.parse(ev.target.result);
      if(!data.questions) throw 0;
      BANKS[lv]=data;
      _markDZ(lv);
      toast(`${lv}.json loaded — ${_bankTotal(lv)} questions`);
      renderEM();
    } catch{ toast(`Invalid ${lv}.json — check format`,'e'); }
  };
  r.readAsText(f); e.target.value='';
}

function _bankTotal(lv){const b=BANKS[lv];if(!b)return 0;return((b.questions.mcq||[]).length+(b.questions.short||[]).length+(b.questions.long||[]).length);}

function _markDZ(lv){
  const dz=document.getElementById('dz-'+lv);
  const st=document.getElementById('dz-'+lv+'-st');
  if(BANKS[lv]){dz.classList.add('loaded');st.style.display='inline-block';}
  else{dz.classList.remove('loaded');st.style.display='none';}
}

// ── Load built-in sample banks ──
function loadSampleBanks(){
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
  ['easy','medium','hard'].forEach(_markDZ);
  toast('✓ Sample question banks loaded for all 3 levels!');
  renderEM();
}

// ── Render Exam Maker page ──
function renderEM(){
  const anyLoaded=Object.values(BANKS).some(b=>b!==null);
  document.getElementById('em-builder').style.display=anyLoaded?'block':'none';
  // Populate class select
  const cs=document.getElementById('em-cls');
  cs.innerHTML='<option value="">Select Class</option>'+DB.classes.map(c=>`<option value="${c.id}">${c.name}-${c.section}</option>`).join('');
  document.getElementById('em-date').value=_today();
  if(anyLoaded){
    const first=Object.keys(BANKS).find(k=>BANKS[k]!==null)||'easy';
    switchLv(first);
    updSummary();
  }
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
  const subj=document.getElementById('em-subj').value||'General';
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
function openMod(type){
  if(type==='student'){document.getElementById('stu-mod-t').textContent='Add New Student';document.getElementById('sf-id').value='';['sf-fn','sf-ln','sf-roll','sf-par','sf-con','sf-em','sf-addr'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});document.getElementById('sf-fee').value='';_popCls('sf-cls');document.getElementById('mod-student').classList.add('open');}
  else if(type==='teacher'){document.getElementById('tch-mod-t').textContent='Add New Teacher';document.getElementById('tf-id').value='';['tf-fn','tf-ln','tf-eid','tf-qual','tf-con','tf-em','tf-subs'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});document.getElementById('mod-teacher').classList.add('open');}
  else if(type==='class'){document.getElementById('cf-id').value='';['cf-name','cf-sec','cf-cap','cf-room','cf-fee'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});_popTch('cf-tch');document.getElementById('mod-class').classList.add('open');}
  else if(type==='subject'){_popTch('sbf-tch');document.getElementById('mod-subject').classList.add('open');}
  else if(type==='ann'){['af-ttl','af-msg'].forEach(id=>document.getElementById(id).value='');document.getElementById('mod-ann').classList.add('open');}
  else if(type==='payment'){const s=document.getElementById('pf-stu');s.innerHTML='<option value="">Select Student</option>'+DB.students.map(s=>`<option value="${s.id}">${s.fname} ${s.lname} (${s.roll})</option>`).join('');document.getElementById('pf-date').value=_today();['pf-amt','pf-rec','pf-rem'].forEach(id=>document.getElementById(id).value='');document.getElementById('mod-payment').classList.add('open');}
  else if(type==='grade'){const gs=document.getElementById('gf-stu');gs.innerHTML='<option value="">Select Student</option>'+DB.students.map(s=>`<option value="${s.id}">${s.fname} ${s.lname}</option>`).join('');const ss=document.getElementById('gf-sub');ss.innerHTML='<option value="">Select Subject</option>'+DB.subjects.map(s=>`<option value="${s.name}">${s.name}</option>`).join('');document.getElementById('gf-mks').value='';document.getElementById('mod-grade').classList.add('open');}
  else if(type==='book'){['bf-ttl','bf-isbn','bf-auth','bf-cop','bf-pub'].forEach(id=>document.getElementById(id).value='');document.getElementById('mod-book').classList.add('open');}
}
function closeMod(id){document.getElementById(id).classList.remove('open');}
document.querySelectorAll('.mo').forEach(o=>o.addEventListener('click',e=>{if(e.target===o)o.classList.remove('open');}));

function _popCls(sel){const s=document.getElementById(sel);s.innerHTML='<option value="">Select Class</option>'+DB.classes.map(c=>`<option value="${c.id}">${c.name}-${c.section}</option>`).join('');}
function _popTch(sel){const s=document.getElementById(sel);s.innerHTML='<option value="">Select Teacher</option>'+DB.teachers.map(t=>`<option value="${t.id}">${t.fname} ${t.lname}</option>`).join('');}

// ══ RETURN BOOK ══
function returnBook(id){const i=DB.library.findIndex(b=>b.id===id);if(i>-1&&DB.library[i].available<DB.library[i].copies){DB.library[i].available++;_save();renderLib();toast('Book returned');}else toast('All copies already in','e');}

// ══ STUDENT QUICK VIEW ══
function viewStu(id){
  const s=getStu(id); if(!s)return;
  const c=getCls(s.classId);
  const glist=DB.grades.filter(g=>g.studentId===id);
  const bal=s.fee-s.paid;
  const pct=s.fee?Math.min(100,Math.round(s.paid/s.fee*100)):0;
  const avColors=['av-b','av-g','av-gr','av-p','av-r','av-o'];
  const ini=(s.fname[0]+(s.lname[0]||'')).toUpperCase();
  let html=`<div style="display:flex;gap:18px;margin-bottom:20px;align-items:flex-start">
    <div style="width:64px;height:64px;border-radius:16px;background:rgba(74,142,245,.2);display:flex;align-items:center;justify-content:center;font-family:'Syne',sans-serif;font-size:22px;font-weight:800;color:var(--blue);flex-shrink:0">${ini}</div>
    <div style="flex:1">
      <div style="font-family:'Syne',sans-serif;font-size:20px;font-weight:800">${s.fname} ${s.lname}</div>
      <div style="color:var(--w40);font-size:12.5px;margin-top:3px">${s.roll} &nbsp;·&nbsp; ${c?c.name+'-'+c.section:'—'} &nbsp;·&nbsp; ${s.gender}</div>
      <div style="display:flex;gap:6px;margin-top:8px">
        <span class="badge ${s.status==='Active'?'bg':s.status==='Graduated'?'bb':'br'}">${s.status}</span>
        <span class="badge bb">Blood: ${s.blood}</span>
        <span class="badge bgold">DOB: ${s.dob||'—'}</span>
      </div>
    </div>
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:11px;margin-bottom:18px">
    <div style="background:var(--navy3);border-radius:9px;padding:13px">
      <div style="font-size:9.5px;color:var(--w40);letter-spacing:1px;margin-bottom:8px">CONTACT INFO</div>
      <div style="font-size:12px;display:flex;flex-direction:column;gap:5px">
        <div><span style="color:var(--w40)">Parent:</span> ${s.parent||'—'}</div>
        <div><span style="color:var(--w40)">Phone:</span> ${s.contact||'—'}</div>
        <div><span style="color:var(--w40)">Email:</span> ${s.email||'—'}</div>
        <div><span style="color:var(--w40)">Address:</span> ${s.addr||'—'}</div>
      </div>
    </div>
    <div style="background:var(--navy3);border-radius:9px;padding:13px">
      <div style="font-size:9.5px;color:var(--w40);letter-spacing:1px;margin-bottom:8px">FEE STATUS</div>
      <div style="font-family:'Syne',sans-serif;font-size:28px;font-weight:800;color:var(--green)">$${s.paid.toLocaleString()}</div>
      <div style="font-size:11.5px;color:var(--w40)">Paid of $${s.fee.toLocaleString()}</div>
      ${bal>0?`<div style="font-size:12px;color:var(--red);margin-top:5px">Balance due: $${bal.toLocaleString()}</div>`:`<div style="font-size:12px;color:var(--green);margin-top:5px">✓ Fully paid</div>`}
      <div class="pb" style="margin-top:9px"><div class="pf" style="background:var(--green);width:${pct}%"></div></div>
    </div>
  </div>
  ${glist.length?`<div style="background:var(--navy3);border-radius:9px;padding:13px">
    <div style="font-size:9.5px;color:var(--w40);letter-spacing:1px;margin-bottom:10px">RECENT GRADES</div>
    <div style="display:flex;flex-wrap:wrap;gap:8px">
      ${glist.map(g=>{const pct2=Math.round(g.marks/g.total*100);const gr=grade(pct2);return`<div style="background:var(--navy4);border-radius:7px;padding:8px 13px;text-align:center"><div style="font-size:10px;color:var(--w40);margin-bottom:3px">${g.subject}</div><div style="font-size:18px;font-weight:800" class="g${gr}">${gr}</div><div style="font-size:10px;color:var(--w40)">${g.marks}/${g.total}</div></div>`;}).join('')}
    </div>
  </div>`:''}`;
  // Use a generic view modal
  let vm=document.getElementById('mod-viewstu');
  if(!vm){
    vm=document.createElement('div');vm.id='mod-viewstu';vm.className='mo';
    vm.innerHTML=`<div class="md"><div class="mh"><div class="mt">Student Profile</div><button class="xbtn" onclick="closeMod('mod-viewstu')"><i class="ti ti-x"></i></button></div><div id="viewstu-body"></div><div class="mf"><button class="btn btn-g" onclick="closeMod('mod-viewstu')">Close</button></div></div>`;
    vm.addEventListener('click',e=>{if(e.target===vm)vm.classList.remove('open');});
    document.body.appendChild(vm);
  }
  document.getElementById('viewstu-body').innerHTML=html;
  vm.classList.add('open');
}

// ══ INIT UI ══
function _initUI(){
  document.getElementById('ann-cnt').textContent = DB.announcements.length;
}

// ══ BOOT ══
_load();
renderDash();
_initUI();
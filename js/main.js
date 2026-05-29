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

// ══ SEED ══
function _seed(){
  DB.classes=[
    {id:'c1',name:'Grade 9',section:'A',teacher:'t1',capacity:35,room:'101',fee:4500},
    {id:'c2',name:'Grade 10',section:'A',teacher:'t2',capacity:35,room:'102',fee:5000},
    {id:'c3',name:'Grade 10',section:'B',teacher:'t3',capacity:35,room:'103',fee:5000},
    {id:'c4',name:'Grade 11',section:'A',teacher:'t4',capacity:30,room:'201',fee:5500},
    {id:'c5',name:'Grade 12',section:'A',teacher:'t5',capacity:30,room:'202',fee:6000},
  ];
  if (!DB.teachers.length) DB.teachers = [];
  if (!DB.students.length) DB.students = [];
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
  DB.attendance = {};
  _save();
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
      <div style="font-size:12px;color:var(--w40)">Annual Fee: <span style="color:var(--green);font-weight:500">${(c.fee||0).toLocaleString()}</span></div>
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
  const s=document.getElementById('att-cls');
  s.innerHTML='<option value="">Select Class</option>'+
    DB.classes.map(c=>`<option value="${c.id}">${c.name}-${c.section}</option>`).join('');
  loadAtt();
}

async function loadAtt(){
  let date=document.getElementById('att-date').value;
  const cls=document.getElementById('att-cls').value;
  const tb=document.getElementById('att-tbody');
  
  if(!date){
    document.getElementById('att-date').value = _today();
    date = _today();
  }

  if(!cls){
    tb.innerHTML=`<tr><td colspan="4"><div class="empty"><i class="ti ti-clipboard-check"></i><p>Select a class to mark attendance</p></div></td></tr>`;
    return;
  }
  
  const stus=DB.students.filter(s=>s.classId===cls);
  if(!stus.length){
    tb.innerHTML=`<tr><td colspan="4"><div class="empty"><i class="ti ti-users"></i><p>No students found for this class</p></div></td></tr>`;
    return;
  }
  
  const records = await _apiCall(`/attendance?date=${date}&classId=${cls}`);
  const attMap = {};
  if(Array.isArray(records)) {
    records.forEach(r => { attMap[r.studentId] = r; });
  }
  
  tb.innerHTML=stus.map((s,i)=>{
    const rec = attMap[s._id];
    const st = rec?.status || 'P';
    return `<tr data-student="${s._id}">
      <td><div class="fc">${avHTML(s.fname+' '+s.lname,i)}<span style="font-weight:500">${s.fname} ${s.lname}</span></div></td>
      <td style="color:var(--gold)">${s.roll}</td>
      <td><div style="display:flex;gap:6px">
        <div class="ac ap" style="opacity:${st==='P'?1:.35}" onclick="setAtt('${s._id}','P','${date}',this)">P</div>
        <div class="ac aa" style="opacity:${st==='A'?1:.35}" onclick="setAtt('${s._id}','A','${date}',this)">A</div>
        <div class="ac al" style="opacity:${st==='L'?1:.35}" onclick="setAtt('${s._id}','L','${date}',this)">L</div>
      </div></td>
      <td><input type="text" class="fc2" style="max-width:190px;height:29px" placeholder="Remark…" value="${rec?.remarks || ''}"></td>
    </tr>`;
  }).join('');
}

async function setAtt(sid, stat, date, el){
  const row = el.closest('tr');
  const remarks = row.querySelector('input[type="text"]').value;
  const classId = document.getElementById('att-cls').value;
  
  const data = {date, classId, studentId: sid, status: stat, remarks};
  const result = await _apiCall('/attendance', 'POST', data);
  
  if(result) {
    el.closest('tr').querySelectorAll('.ac').forEach(c=>c.style.opacity='.35');
    el.style.opacity='1';
  }
}

async function saveAtt(){
  toast('Attendance saved');
  // Data is auto-saved via setAtt API calls
  // Optional: Save remarks from all rows
  const rows = document.querySelectorAll('#att-tbody tr');
  for(const row of rows) {
    const sid = row.dataset.student;
    const remarks = row.querySelector('input[type="text"]').value;
    if(remarks) {
      const date = document.getElementById('att-date').value;
      const classId = document.getElementById('att-cls').value;
      await _apiCall('/attendance', 'POST', {
        date, classId, studentId: sid, remarks
      });
    }
  }
}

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
  document.getElementById('fin-col').textContent=col.toLocaleString();
  document.getElementById('fin-pen').textContent=(tot-col).toLocaleString();
  document.getElementById('fin-tot').textContent=tot.toLocaleString();
  document.getElementById('fin-tbody').innerHTML=DB.students.map((s,i)=>{const c=getCls(s.classId);const bal=s.fee-s.paid;const st=bal===0?'Paid':s.paid===0?'Unpaid':'Partial';return`<tr><td><div class="fc">${avHTML(s.fname+' '+s.lname,i)}<span style="font-weight:500">${s.fname} ${s.lname}</span></div></td><td>${c?c.name+'-'+c.section:'—'}</td><td>${s.fee.toLocaleString()}</td><td style="color:var(--green)">${s.paid.toLocaleString()}</td><td style="color:${bal>0?'var(--red)':'var(--green)'}">${bal.toLocaleString()}</td><td style="font-size:11.5px;color:var(--w40)">Jun 30, 2025</td><td><span class="badge ${st==='Paid'?'bg':st==='Unpaid'?'br':'bo'}">${st}</span></td><td><button class="btn btn-p btn-sm" onclick="qPay('${s.id}')"><i class="ti ti-plus"></i>Pay</button></td></tr>`;}).join('');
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
// ── Load class-specific JSON file ──
function loadClassQuestions(classId){
  const cls=getCls(classId);
  if(!cls)return;
  
  const fileName=`../${cls.name.replace(/\s/g,'')}-${cls.section}.json`;
  console.log('Fetching:', fileName);
  
  fetch(fileName)
    .then(r=>{
      console.log('Fetch response:', r.status, r.ok);
      if(!r.ok) throw new Error('File not found');
      return r.json();
    })
    .then(data=>{
      console.log('Data loaded:', data);
      if(!data.subjects) throw new Error('Invalid structure');
      // Transform class-specific JSON into BANKS structure
      BANKS={easy:{},medium:{},hard:{}};
      
      // Aggregate questions from all subjects and difficulties
      const allByLevel={easy:{mcq:[],short:[],long:[]},medium:{mcq:[],short:[],long:[]},hard:{mcq:[],short:[],long:[]}};
      
      Object.entries(data.subjects).forEach(([subj,levels])=>{
        Object.entries(levels).forEach(([level,types])=>{
          ['mcq','short','long'].forEach(qt=>{
            if(types[qt]) allByLevel[level][qt].push(...types[qt]);
          });
        });
      });
      
      // Create BANKS structure with level as key
      Object.entries(allByLevel).forEach(([level,types])=>{
        BANKS[level]={level,questions:types};
      });
      
      console.log('BANKS populated:', BANKS);
      
      // Auto-select default questions: 5 MCQs, 3 Short, 2 Long
      document.getElementById('em-mcq-cnt').value=5;
      document.getElementById('em-sq-cnt').value=3;
      document.getElementById('em-lq-cnt').value=2;
      
      // Trigger auto-selection immediately
      console.log('Calling autoSelectQuestions...');
      autoSelectQuestions();
      
      toast(`✓ Loaded questions for ${cls.name}-${cls.section}`);
    })
    .catch(err=>{
      console.error('Error loading JSON:', err);
      toast(`Using sample questions for ${cls.name}-${cls.section}`,'w');
      autoLoadSampleAndSelect(classId);
    });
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
function renderEM(){
  // Always show builder (no longer hidden)
  // Populate class select
  const cs=document.getElementById('em-cls');
  cs.innerHTML='<option value="">Select Class</option>'+DB.classes.map(c=>`<option value="${c.id}">${c.name}-${c.section}</option>`).join('');
  // Initialize subject select
  updateSubjectsByClass();
  document.getElementById('em-date').value=_today();
  
  const anyLoaded=Object.values(BANKS).some(b=>b!==null);
  if(anyLoaded){
    const first=Object.keys(BANKS).find(k=>BANKS[k]!==null)||'easy';
    switchLv(first);
    updSummary();
  }
}

// ── Update subjects based on selected class & auto-load questions ──
function updateSubjectsByClass(){
  const clsId=document.getElementById('em-cls').value;
  const subjSelect=document.getElementById('em-subj');
  let subjects=[];
  
  if(clsId){
    const cls=getCls(clsId);
    if(cls){
      subjects=DB.subjects.filter(s=>s.classes&&s.classes.includes(cls.name));
      // Auto-load questions for this class
      loadClassQuestions(clsId);
    }
  } else {
    subjects=DB.subjects;
  }
  
  subjSelect.innerHTML='<option value="">All Subjects</option>'+subjects.map(s=>`<option value="${s.name}">${s.name}</option>`).join('');
  updateChaptersBySubject();
}

// ── Update chapters based on selected subject ──
function updateChaptersBySubject(){
  const subjVal=document.getElementById('em-subj').value;
  const chapSelect=document.getElementById('em-chap');
  
  let chapters=new Set();
  
  if(subjVal && BANKS){
    // Extract all unique chapters from the selected subject
    Object.values(BANKS).forEach(bank=>{
      if(bank && bank.questions){
        ['mcq','short','long'].forEach(qtype=>{
          (bank.questions[qtype]||[]).forEach(q=>{
            if(q.subject===subjVal && q.chapter){
              chapters.add(q.chapter);
            }
          });
        });
      }
    });
  }
  
  // Sort chapters and populate select
  const sortedChapters=Array.from(chapters).sort();
  chapSelect.innerHTML=sortedChapters.map(ch=>`<option value="${ch}">${ch}</option>`).join('');
  
  // If there are chapters, select all by default
  if(sortedChapters.length>0){
    Array.from(chapSelect.options).forEach(opt=>{
      if(opt.value) opt.selected=true;
    });
  }
}

// ── Auto-select questions based on counts ──
function autoSelectQuestions(){
  const clsId=document.getElementById('em-cls').value;
  const subjVal=document.getElementById('em-subj').value;
  const mcqNeeded=parseInt(document.getElementById('em-mcq-cnt').value)||0;
  const sqNeeded=parseInt(document.getElementById('em-sq-cnt').value)||0;
  const lqNeeded=parseInt(document.getElementById('em-lq-cnt').value)||0;
  
  if(!mcqNeeded && !sqNeeded && !lqNeeded){toast('Enter number of questions needed','e');return;}
  if(!clsId){toast('Select a class first','e');return;}
  
  // Get selected chapters
  const chapSelect=document.getElementById('em-chap');
  const selectedChapters=Array.from(chapSelect.options).filter(opt=>opt.selected).map(opt=>opt.value);
  
  // Clear previous selections
  SELECTED={};
  
  // Get all questions that match subject and chapter filters
  const matchingQuestions={mcq:[],short:[],long:[]};
  Object.values(BANKS).forEach(bank=>{
    if(!bank)return;
    ['mcq','short','long'].forEach(qtype=>{
      (bank.questions[qtype]||[]).forEach(q=>{
        const matchesSubject=!subjVal||q.subject===subjVal;
        const matchesChapter=selectedChapters.length===0||selectedChapters.includes(q.chapter);
        
        if(matchesSubject && matchesChapter){
          matchingQuestions[qtype].push({...q,qtype,level:bank.level});
        }
      });
    });
  });
  
  // Shuffle and select required questions
  const shuffle=arr=>{for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;};
  
  let selected=[];
  if(mcqNeeded>0){
    const toSelect=shuffle([...matchingQuestions.mcq]).slice(0,mcqNeeded);
    toSelect.forEach(q=>SELECTED[q.id]=q.marks);
    selected.push(`${toSelect.length} MCQs`);
  }
  if(sqNeeded>0){
    const toSelect=shuffle([...matchingQuestions.short]).slice(0,sqNeeded);
    toSelect.forEach(q=>SELECTED[q.id]=q.marks);
    selected.push(`${toSelect.length} Short Questions`);
  }
  if(lqNeeded>0){
    const toSelect=shuffle([...matchingQuestions.long]).slice(0,lqNeeded);
    toSelect.forEach(q=>SELECTED[q.id]=q.marks);
    selected.push(`${toSelect.length} Long Questions`);
  }
  
  updSummary();
  switchLv('easy');
  toast(`✓ Auto-selected: ${selected.join(', ')}`);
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
function _popTch(sel){const s=document.getElementById(sel);s.innerHTML='<option value="">Select Teacher</option>'+DB.teachers.map(t=>`<option value="${t._id}">${t.fname} ${t.lname}</option>`).join('');}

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
      <div style="font-family:'Syne',sans-serif;font-size:28px;font-weight:800;color:var(--green)">${s.paid.toLocaleString()}</div>
      <div style="font-size:11.5px;color:var(--w40)">Paid of ${s.fee.toLocaleString()}</div>
      ${bal>0?`<div style="font-size:12px;color:var(--red);margin-top:5px">Balance due: ${bal.toLocaleString()}</div>`:`<div style="font-size:12px;color:var(--green);margin-top:5px">✓ Fully paid</div>`}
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

// ══ BOOT handled in app.js ─ ensure app.js is loaded after main.js
// This prevents duplicate startup paths and lets bootApp await data loading.

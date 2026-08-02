// ui.js
// General UI helpers and shared utilities.
function _dl(blob, name){ const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; a.click(); }
function _today(){ return new Date().toISOString().split('T')[0]; }
const uid = () => Date.now().toString(36)+Math.random().toString(36).slice(2,4);
const getCls = id => DB.classes.find(c=>c.id===id);
const getTch = id => DB.teachers.find(t=>t._id===id);
const getStu = id => DB.students.find(s=>s._id===id);
const getParent = id => DB.parents.find(p=>p._id===id || p.id===id);
const getParentName = student => {
  if (!student) return '—';
  if (Array.isArray(student.parentIds) && student.parentIds.length) {
    const names = student.parentIds.map(pid => {
      if (typeof pid === 'object') return `${pid.fname || ''} ${pid.lname || ''}`.trim();
      const parent = getParent(pid);
      return parent ? `${parent.fname || ''} ${parent.lname || ''}`.trim() : '';
    }).filter(Boolean);
    if (names.length) return names.join(', ');
  }
  return student.parent || '—';
};
const clsName = id => { const c = getCls(id); return c ? `${c.name}-${c.section}` : '—'; };
const tchName = id => { const t = getTch(id); return t ? `${t.fname} ${t.lname}` : '—'; };
const getTeacherClasses = id => DB.classes.filter(c=>c.classTeacher===id).map(c=>`${c.name}-${c.section}`);
const AVC=['av-b','av-g','av-gr','av-p','av-r','av-o'];
const avHTML = (name,i) => { const ini=name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase(); return `<div class="av ${AVC[i%AVC.length]}">${ini}</div>`; };
const grade = p => p>=90?'A':p>=80?'B':p>=70?'C':p>=60?'D':'F';
function toast(msg,t='s'){
  const el=document.getElementById('toast');
  if(!el) return;
  el.className=`toast on t${t}`;
  el.querySelector('i').className=t==='s'?'ti ti-circle-check':'ti ti-circle-x';
  document.getElementById('toast-msg').textContent=msg;
  clearTimeout(toast._t);
  toast._t=setTimeout(()=>el.classList.remove('on'),3200);
}

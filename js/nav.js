// nav.js
// Navigation and page rendering.
const ptitles = {
  dashboard:['Dashboard','Welcome back, Administrator'],
  students:['Students','Manage student records'], teachers:['Teachers','Teaching staff'],
  classes:['Classes & Sections','Manage classes'], subjects:['Subjects','Curriculum'],
  schedule:['Schedule','Weekly timetable'], attendance:['Attendance','Mark & track'],
  grades:['Grades & Results','Academic performance'], finance:['Finance & Fees','Fee management'],
  exammaker:['Exam Maker','Build exams from JSON question banks'],
  announce:['Announcements','School communications'], library:['Library','Book management'],
  settings:['Settings','System configuration']
};
let curPage='dashboard';
function nav(page,el){
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('on'));
  document.querySelectorAll('.ni').forEach(n=>n.classList.remove('on'));
  document.getElementById('p-'+page).classList.add('on');
  if(el) el.classList.add('on');
  else document.querySelectorAll('.ni').forEach(n=>{ if(n.getAttribute('onclick')?.includes(`'${page}'`)) n.classList.add('on'); });
  const [tt,ss] = ptitles[page] || [page,''];
  document.getElementById('ptitle').childNodes[0].textContent = tt;
  document.getElementById('psub').textContent = ss;
  curPage = page;
  renderPage(page);
}
function renderPage(p){
  ({dashboard:renderDash,students:renderStu,teachers:renderTch,classes:renderCls,
    subjects:renderSub,schedule:renderSched,attendance:renderAttPage,grades:renderGrd,
    finance:renderFin,exammaker:renderEM,announce:renderAnn,library:renderLib})[p]?.();
}

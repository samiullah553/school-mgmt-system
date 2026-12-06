import { useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { clearAuthSession, readAuthSession, saveAuthSession } from './authSession.js'
import LoginPage from './LoginPage.jsx'
import AttendancePage from './AttendancePage.jsx'
import StudentsPage from './StudentsPage.jsx'
import TeachersPage from './TeachersPage.jsx'
import ClassesPage from './ClassesPage.jsx'
import GradesPage from './GradesPage.jsx'
import FinancePage from './FinancePage.jsx'
import TasksPage from './TasksPage.jsx'
import {
  fetchAttendance,
  fetchClasses,
  fetchDailyCollection,
  fetchDashboardStudents,
  fetchGrades,
  fetchInvoices,
  fetchMonthlyCollection,
  fetchPayrollDue,
  fetchProfit,
  fetchRecentStudents,
  fetchTeachers,
  fetchTimetables,
} from './dashboardApi.js'

const navigation = [
  {
    section: 'Main',
    items: [{ path: '/dashboard', label: 'Dashboard', icon: 'ti-layout-dashboard' }],
  },
  {
    section: 'Academic',
    items: [
      { path: '/students', label: 'Students', icon: 'ti-users' },
      { path: '/teachers', label: 'Teachers', icon: 'ti-user-star' },
      { path: '/classes', label: 'Classes & Sections', icon: 'ti-building-community' },
      { path: '/subjects', label: 'Subjects', icon: 'ti-book' },
      { path: '/studyhub', label: 'Study Hub', icon: 'ti-bookmarks' },
      { path: '/quran', label: 'Quran Learning', icon: 'ti-book-open' },
      { path: '/schedule', label: 'Schedule', icon: 'ti-calendar-event' },
    ],
  },
  {
    section: 'Records',
    items: [
      { path: '/attendance', label: 'Attendance', icon: 'ti-clipboard-check' },
      { path: '/grades', label: 'Grades & Results', icon: 'ti-award' },
      { path: '/tasks', label: 'Tasks & Assignments', icon: 'ti-clipboard-list' },
      { path: '/finance', label: 'Finance & Fees', icon: 'ti-cash' },
    ],
  },
  {
    section: 'Exam',
    items: [{ path: '/exammaker', label: 'Exam Maker', icon: 'ti-file-certificate', badge: 'NEW' }],
  },
  {
    section: 'Admin',
    items: [
      { path: '/announce', label: 'Announcements', icon: 'ti-speakerphone' },
      { path: '/library', label: 'Library', icon: 'ti-library' },
      { path: '/hostel', label: 'Hostel Management', icon: 'ti-home-2' },
      { path: '/settings', label: 'Settings', icon: 'ti-settings' },
    ],
  },
]

const pageDetails = Object.fromEntries(
  navigation.flatMap(({ items }) => items.map(({ path, label }) => [path, label])),
)

function getLoginDestination(search) {
  const requestedPath = new URLSearchParams(search).get('next')
  return requestedPath?.startsWith('/') && !requestedPath.startsWith('//') && requestedPath !== '/login'
    ? requestedPath
    : '/dashboard'
}

function Sidebar({ isOpen, onNavigate, user, onSignOut }) {
  const displayName = user?.name || user?.email || 'School user'
  const initials = displayName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const canViewGrades = ['admin', 'teacher', 'parent', 'student'].includes(String(user?.role || '').toLowerCase())

  return (
    <>
      <button
        className={`sidebar-scrim${isOpen ? ' is-open' : ''}`}
        onClick={onNavigate}
        aria-label="Close navigation"
        tabIndex={isOpen ? 0 : -1}
      />
      <aside className={`sb react-sidebar${isOpen ? ' is-open' : ''}`}>
        <div className="sb-logo">
          <div className="logo-box"><i className="ti ti-school" /></div>
          <div className="logo-name">EduMgmt<span>School Management System</span></div>
        </div>
        <nav className="sidebar-navigation" aria-label="Main navigation">
          {navigation.map(({ section, items }) => (
            <div className="sidebar-group" key={section}>
              <div className="sb-sec">{section}</div>
              {items.filter(({ path }) => path !== '/grades' || canViewGrades).map(({ path, label, icon, badge }) => (
                <NavLink
                  className={({ isActive }) => `ni${isActive ? ' on' : ''}`}
                  key={path}
                  onClick={onNavigate}
                  to={path}
                >
                  <i className={`ti ${icon}`} />
                  <span>{label}</span>
                  {badge && <span className="nbadge nb-grad">{badge}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sb-foot">
          <div className="ucard">
            <div className="uav">{initials}</div>
            <div className="sidebar-user-copy">
              <div className="sidebar-user-name">{displayName}</div>
              <div className="sidebar-user-role">{user?.role || 'School account'}</div>
            </div>
            <button className="sidebar-sign-out" type="button" onClick={onSignOut} aria-label="Sign out" title="Sign out">
              <i className="ti ti-logout" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}

function PagePlaceholder({ title }) {
  return (
    <section className="page on react-page">
      <div className="sh">
        <div className="st">{title}</div>
      </div>
      <div className="migration-note">
        <span className="migration-note-icon"><i className="ti ti-code" /></span>
        <div>
          <h2>{title} is ready for migration</h2>
          <p>This route is connected. The existing page workflow will be moved here in a later step.</p>
        </div>
      </div>
    </section>
  )
}

function DashboardPage() {
  const overviewCards = [
    { label: 'Total Students', value: '2,484', change: '+12.4%', tone: 'teal', icon: 'ti-users' },
    { label: 'Teachers', value: '148', change: '+4.8%', tone: 'navy', icon: 'ti-user-star' },
    { label: 'Attendance', value: '94.8%', change: '+1.3%', tone: 'green', icon: 'ti-clipboard-check' },
    { label: 'Fees Collected', value: '$84.2K', change: '+8.1%', tone: 'amber', icon: 'ti-cash' },
  ]

  const performance = [
    { subject: 'Mathematics', value: 86 },
    { subject: 'Science', value: 91 },
    { subject: 'English', value: 78 },
    { subject: 'Quran', value: 95 },
  ]

  const schedule = [
    { time: '08:30 AM', title: 'Assembly', meta: 'Main Hall Â· Grade 1-12' },
    { time: '10:00 AM', title: 'Biology Lab', meta: 'Room 204 Â· Grade 10' },
    { time: '12:30 PM', title: 'Lunch Break', meta: 'Cafeteria' },
    { time: '02:00 PM', title: 'Parent Review', meta: 'Office 4 Â· 24 parents' },
  ]

  const activities = [
    { title: 'New student admissions', detail: '18 students enrolled this week', tag: 'Admissions' },
    { title: 'Exam results published', detail: 'Middle school final scores are live', tag: 'Results' },
    { title: 'Fee reminder sent', detail: '42 overdue notices delivered', tag: 'Finance' },
  ]

  const quickActions = ['Add student', 'Create timetable', 'Issue fee notice', 'Publish notice']

  return (
    <section className="page on react-page dashboard-page">
      <div className="dashboard-header">
        <div>
          <div className="students-eyebrow">OVERVIEW</div>
          <h1>School dashboard</h1>
        </div>
        <button type="button" className="students-primary-button">
          <i className="ti ti-plus" aria-hidden="true" />
          New report
        </button>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-metrics">
          {overviewCards.map(({ label, value, change, tone, icon }) => (
            <article key={label} className={`dashboard-card dashboard-metric metric-${tone}`}>
              <div className="metric-icon">
                <i className={`ti ${icon}`} aria-hidden="true" />
              </div>
              <div className="metric-copy">
                <span>{label}</span>
                <strong>{value}</strong>
                <small>{change} this month</small>
              </div>
            </article>
          ))}
        </div>

        <article className="dashboard-card dashboard-hero">
          <div>
            <div className="students-eyebrow">TODAY</div>
            <h2>Academic performance</h2>
          </div>
          <div className="hero-number">89.4%</div>
          <p>Students are performing above the target average for this term.</p>
          <div className="hero-progress">
            <span style={{ width: '89%' }} />
          </div>
        </article>

        <article className="dashboard-card dashboard-panel">
          <div className="panel-header">
            <h3>Class performance</h3>
            <button type="button" className="panel-link">View details</button>
          </div>
          <div className="performance-list">
            {performance.map(({ subject, value }) => (
              <div key={subject} className="performance-item">
                <div className="performance-meta">
                  <span>{subject}</span>
                  <strong>{value}%</strong>
                </div>
                <div className="performance-bar">
                  <span style={{ width: `${value}%` }} />
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="dashboard-card dashboard-panel">
          <div className="panel-header">
            <h3>Today schedule</h3>
            <button type="button" className="panel-link">Calendar</button>
          </div>
          <ul className="schedule-list">
            {schedule.map(({ time, title, meta }) => (
              <li key={`${time}-${title}`}>
                <span className="schedule-time">{time}</span>
                <div>
                  <strong>{title}</strong>
                  <small>{meta}</small>
                </div>
              </li>
            ))}
          </ul>
        </article>

        <article className="dashboard-card dashboard-panel dashboard-wide">
          <div className="panel-header">
            <h3>Recent activity</h3>
            <button type="button" className="panel-link">All updates</button>
          </div>
          <div className="activity-list">
            {activities.map(({ title, detail, tag }) => (
              <div key={title} className="activity-item">
                <span className="activity-tag">{tag}</span>
                <div>
                  <strong>{title}</strong>
                  <p>{detail}</p>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="dashboard-card dashboard-panel">
          <div className="panel-header">
            <h3>Quick actions</h3>
          </div>
          <div className="quick-actions">
            {quickActions.map((action) => (
              <button key={action} type="button" className="dashboard-action">
                {action}
              </button>
            ))}
          </div>
        </article>
      </div>
    </section>
  )
}

function App() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [session, setSession] = useState(readAuthSession)
  const location = useLocation()
  const navigate = useNavigate()
  const title = location.pathname.startsWith('/teachers/')
    ? 'Teachers'
    : pageDetails[location.pathname] || 'Dashboard'
  const closeMobileNav = () => setMobileNavOpen(false)

  useEffect(() => {
    function handleUnauthorized() {
      clearAuthSession()
      setSession({ token: null, user: null })
      navigate('/login', { replace: true })
    }

    window.addEventListener('app:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('app:unauthorized', handleUnauthorized)
  }, [navigate])

  function handleLogin(authResult, remember) {
    setSession(saveAuthSession(authResult, remember))
  }

  function handleSignOut() {
    clearAuthSession()
    setSession({ token: null, user: null })
    navigate('/login', { replace: true })
  }

  return (
    <div className="react-app-shell">
      {!session.token ? (
        <Routes>
          <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
          <Route path="*" element={<Navigate to={`/login?next=${encodeURIComponent(`${location.pathname}${location.search}${location.hash}`)}`} replace />} />
        </Routes>
      ) : (
        <>
          <Sidebar isOpen={mobileNavOpen} onNavigate={closeMobileNav} user={session.user} onSignOut={handleSignOut} />
          <main className="main react-main">
            <header className="topbar react-topbar">
              <button
                className="ib mobile-menu-button"
                onClick={() => setMobileNavOpen((open) => !open)}
                aria-label="Open navigation"
                aria-expanded={mobileNavOpen}
              >
                <i className={`ti ${mobileNavOpen ? 'ti-x' : 'ti-menu-2'}`} />
              </button>
              <div className="tb-title">EduMgmt<span>{title}</span></div>
              <label className="sbox react-search">
                <i className="ti ti-search" />
                <input aria-label="Search" placeholder="Search students, teachers..." />
              </label>
              <div className="tb-acts">
                <button className="ib" aria-label="Notifications">
                  <i className="ti ti-bell" />
                </button>
              </div>
            </header>
            <Routes>
              <Route path="/" element={<Navigate replace to="/dashboard" />} />
              <Route path="/login" element={<Navigate replace to={getLoginDestination(location.search)} />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              {Object.entries(pageDetails).map(([path, pageTitle]) => (
                <Route
                  key={path}
                  path={path}
                  element={path === '/attendance' ? <AttendancePage user={session.user} /> : path === '/grades' ? <GradesPage user={session.user} /> : path === '/finance' ? <FinancePage user={session.user} /> : path === '/students' ? <StudentsPage /> : path === '/teachers' ? <TeachersPage /> : path === '/classes' ? <ClassesPage /> : path === '/tasks' ? <TasksPage user={session.user} /> : path === '/dashboard' ? <DashboardPage /> : <PagePlaceholder title={pageTitle} />}
                />
              ))}
              <Route path="/teachers/:teacherId" element={<TeachersPage />} />
              <Route path="*" element={<Navigate replace to="/dashboard" />} />
            </Routes>
          </main>
        </>
      )}
    </div>
  )
}

export default App

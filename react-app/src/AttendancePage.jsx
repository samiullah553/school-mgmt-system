import { useEffect, useMemo, useState } from 'react'
import { fetchClasses, fetchStudents } from './studentApi.js'
import {
  fetchAttendanceForSession,
  fetchAttendanceHistory,
  fetchAttendanceReport,
  fetchMyChildren,
  saveAttendance,
} from './attendanceApi.js'

const ATTENDANCE_STATUSES = [
  { code: 'P', label: 'Present', tone: 'present' },
  { code: 'A', label: 'Absent', tone: 'absent' },
  { code: 'L', label: 'Late', tone: 'late' },
  { code: 'E', label: 'Excused', tone: 'excused' },
  { code: 'H', label: 'Half day', tone: 'halfday' },
  { code: 'O', label: 'Holiday', tone: 'holiday' },
]
const REASONS = ['None', 'Sick', 'Leave', 'Remote', 'Personal', 'Other']
const STATUS_BY_CODE = Object.fromEntries(ATTENDANCE_STATUSES.map((item) => [item.code, item]))

function getLocalDateValue(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDate(value, options = {}) {
  if (!value) return '—'
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric', ...options }).format(date)
}

function getClassOptionLabel(classItem) {
  const name = classItem.name || 'Unnamed class'
  const section = classItem.section ? `Section ${classItem.section}` : 'Section not specified'
  return `${name} · ${section}`
}

function getStudentName(student) {
  return `${student.fname || student.firstName || ''} ${student.lname || student.lastName || ''}`.trim() || student.name || 'Unnamed student'
}

function getStudentId(student) {
  return String(student._id || student.id || student.studentId || '')
}

function getRecordStudentId(record) {
  const student = record.studentId
  if (student && typeof student === 'object') {
    const id = student._id || student.id || student
    return typeof id?.toString === 'function' ? id.toString() : String(id || '')
  }
  return String(student || '')
}

function getApiData(result) {
  return result?.data ?? result
}

async function fetchEntireClass(classId, signal) {
  const students = []
  let page = 1
  let totalPages = 1
  let expectedTotal = null
  do {
    const result = await fetchStudents({ page, limit: 200, classId, signal })
    if (!Array.isArray(result.students)) throw new Error('The server returned an invalid student list.')
    if (!result.students.length) break
    students.push(...result.students)
    totalPages = Math.max(1, Number(result.totalPages) || 1)
    expectedTotal = Number.isFinite(Number(result.total)) ? Number(result.total) : null
    page += 1
  } while (page <= totalPages || (expectedTotal !== null && students.length < expectedTotal))
  return students
}

function buildAttendanceMap(records) {
  return Object.fromEntries(records.map((record) => [getRecordStudentId(record), {
    status: String(record.status || '').toUpperCase(),
    reason: record.reason || 'None',
    remarks: record.remarks || '',
  }]).filter(([studentId]) => studentId))
}

function AttendancePage({ user }) {
  const role = String(user?.role || '').toLowerCase()
  if (role === 'parent' || role === 'student') return <FamilyAttendancePage user={user} role={role} />
  return <StaffAttendancePage />
}

function StaffAttendancePage() {
  const [view, setView] = useState('register')
  const [date, setDate] = useState(getLocalDateValue)
  const [classes, setClasses] = useState([])
  const [classesState, setClassesState] = useState({ status: 'loading', error: '' })
  const [classesAttempt, setClassesAttempt] = useState(0)
  const [selectedClassId, setSelectedClassId] = useState('')
  const [roster, setRoster] = useState([])
  const [marks, setMarks] = useState({})
  const [undoMarks, setUndoMarks] = useState(null)
  const [rosterState, setRosterState] = useState({ status: 'idle', error: '' })
  const [rosterAttempt, setRosterAttempt] = useState(0)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [saveError, setSaveError] = useState('')
  const [reportStart, setReportStart] = useState(getLocalDateValue(new Date(new Date().getFullYear(), new Date().getMonth(), 1)))
  const [reportEnd, setReportEnd] = useState(getLocalDateValue)
  const [reportState, setReportState] = useState({ status: 'idle', error: '', data: null })
  const [reportAttempt, setReportAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setClassesState({ status: 'loading', error: '' })
    fetchClasses({ signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return
        setClasses(result)
        setSelectedClassId((current) => result.some((item) => item._id === current) ? current : '')
        setClassesState({ status: 'success', error: '' })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setClassesState({ status: 'error', error: error.message || 'Unable to load classes.' })
      })
    return () => controller.abort()
  }, [classesAttempt])

  useEffect(() => {
    if (!selectedClassId || !date) {
      setRoster([])
      setMarks({})
      setUndoMarks(null)
      setRosterState({ status: 'idle', error: '' })
      return undefined
    }
    const controller = new AbortController()
    setRosterState({ status: 'loading', error: '' })
    setRoster([])
    setMarks({})
    setSaveMessage('')
    setSaveError('')

    Promise.all([
      fetchEntireClass(selectedClassId, controller.signal),
      fetchAttendanceForSession({ date, classId: selectedClassId, signal: controller.signal }),
    ]).then(([students, records]) => {
      if (controller.signal.aborted) return
      setRoster(students)
      setMarks(buildAttendanceMap(records))
      setUndoMarks(null)
      setRosterState({ status: 'success', error: '' })
    }).catch((error) => {
      if (!controller.signal.aborted) setRosterState({ status: 'error', error: error.message || 'Unable to load this class register.' })
    })

    return () => controller.abort()
  }, [selectedClassId, date, rosterAttempt])

  const selectedClass = useMemo(() => classes.find((item) => item._id === selectedClassId), [classes, selectedClassId])
  const markedCount = roster.reduce((total, student) => total + (marks[getStudentId(student)]?.status ? 1 : 0), 0)
  const statusCounts = ATTENDANCE_STATUSES.reduce((counts, status) => {
    counts[status.code] = roster.reduce((total, student) => total + (marks[getStudentId(student)]?.status === status.code ? 1 : 0), 0)
    return counts
  }, {})
  const completion = roster.length ? Math.round(markedCount / roster.length * 100) : 0
  const allMarked = roster.length > 0 && markedCount === roster.length
  const filteredRoster = roster.filter((student) => {
    const studentMark = marks[getStudentId(student)]
    const query = search.trim().toLowerCase()
    const matchesSearch = !query || `${getStudentName(student)} ${student.roll || student.rollNumber || ''}`.toLowerCase().includes(query)
    const matchesFilter = filter === 'all'
      || (filter === 'unmarked' && !studentMark?.status)
      || (filter === 'absent' && studentMark?.status === 'A')
      || (filter === 'late' && studentMark?.status === 'L')
    return matchesSearch && matchesFilter
  })

  function updateMark(studentId, updates) {
    setMarks((current) => ({ ...current, [studentId]: { reason: 'None', remarks: '', ...current[studentId], ...updates } }))
    setUndoMarks(null)
    setSaveMessage('')
    setSaveError('')
  }

  function markAllPresent() {
    setUndoMarks({ ...marks })
    const next = { ...marks }
    roster.forEach((student) => {
      const id = getStudentId(student)
      next[id] = { reason: 'None', remarks: '', ...marks[id], status: 'P' }
    })
    setMarks(next)
    setSaveMessage('')
    setSaveError('')
  }

  function undoMarkAllPresent() {
    if (!undoMarks) return
    setMarks(undoMarks)
    setUndoMarks(null)
    setSaveMessage('')
    setSaveError('')
  }

  async function handleSave() {
    if (!allMarked || saving) return
    setUndoMarks(null)
    setSaving(true)
    setSaveError('')
    setSaveMessage('')
    try {
      const absences = roster.map((student) => {
        const mark = marks[getStudentId(student)]
        return { studentId: getStudentId(student), status: mark.status, reason: mark.reason || 'None', remarks: mark.remarks || '' }
      })
      await saveAttendance({ date, classId: selectedClassId, absences })
      setSaveMessage('Attendance saved for the full class register.')
    } catch (error) {
      setSaveError(error.message || 'Unable to save attendance. Your changes are still here.')
    } finally {
      setSaving(false)
    }
  }

  function loadReport() {
    setReportAttempt((attempt) => attempt + 1)
  }

  useEffect(() => {
    if (view !== 'report' || !selectedClassId || reportAttempt === 0) return undefined
    const controller = new AbortController()
    setReportState({ status: 'loading', error: '', data: null })
    fetchAttendanceReport({ classId: selectedClassId, startDate: reportStart, endDate: reportEnd, signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setReportState({ status: 'success', error: '', data })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setReportState({ status: 'error', error: error.message || 'Unable to load this report.', data: null })
      })
    return () => controller.abort()
  }, [view, selectedClassId, reportStart, reportEnd, reportAttempt])

  return (
    <section className="page on react-page attendance-page">
      <header className="attendance-heading">
        <div>
          <div className="students-eyebrow">SCHOOL RECORDS · ATTENDANCE</div>
          <h1>Attendance</h1>
          <p>Take a clear, complete register and keep class trends in view.</p>
        </div>
        <div className="attendance-view-switch" role="group" aria-label="Attendance view">
          <button type="button" className={view === 'register' ? 'is-active' : ''} aria-pressed={view === 'register'} onClick={() => setView('register')}>
            <i className="ti ti-clipboard-check" aria-hidden="true" /> Daily register
          </button>
          <button type="button" className={view === 'report' ? 'is-active' : ''} aria-pressed={view === 'report'} onClick={() => { setView('report'); if (!reportAttempt) loadReport() }}>
            <i className="ti ti-chart-bar" aria-hidden="true" /> Class report
          </button>
        </div>
      </header>

      <section className="attendance-setup-panel" aria-labelledby="attendance-session-title">
        <div className="attendance-fields">
          {view === 'register' ? (
            <div className="attendance-field">
              <label htmlFor="attendance-date">Attendance date</label>
              <input id="attendance-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </div>
          ) : (
            <>
              <div className="attendance-field">
                <label htmlFor="attendance-report-start">From</label>
                <input id="attendance-report-start" type="date" value={reportStart} max={reportEnd} onChange={(event) => setReportStart(event.target.value)} />
              </div>
              <div className="attendance-field">
                <label htmlFor="attendance-report-end">To</label>
                <input id="attendance-report-end" type="date" value={reportEnd} min={reportStart} onChange={(event) => setReportEnd(event.target.value)} />
              </div>
            </>
          )}
          <div className="attendance-field">
            <label htmlFor="attendance-class">Class and section</label>
            <select
              id="attendance-class"
              value={selectedClassId}
              onChange={(event) => { setSelectedClassId(event.target.value); setReportAttempt(0); setReportState({ status: 'idle', error: '', data: null }) }}
              disabled={classesState.status !== 'success' || classes.length === 0}
            >
              <option value="">{classesState.status === 'loading' ? 'Loading classes…' : 'Choose a class and section'}</option>
              {classes.map((classItem) => <option key={classItem._id} value={classItem._id}>{getClassOptionLabel(classItem)}</option>)}
            </select>
          </div>
          {view === 'report' && (
            <button type="button" className="students-primary-button attendance-report-button" onClick={loadReport} disabled={!selectedClassId || reportState.status === 'loading'}>
              <i className="ti ti-refresh" aria-hidden="true" /> Load report
            </button>
          )}
        </div>
        {classesState.status === 'error' && (
          <div className="attendance-inline-error" role="alert">
            <i className="ti ti-alert-circle" aria-hidden="true" /><span>{classesState.error}</span>
            <button type="button" onClick={() => setClassesAttempt((attempt) => attempt + 1)}>Try again</button>
          </div>
        )}
        {classesState.status === 'success' && classes.length === 0 && <p className="attendance-empty-classes" role="status">No classes are available yet.</p>}
      </section>

      {view === 'register' ? (
        <section aria-labelledby="attendance-session-title">
          <div className="attendance-session-summary">
            <div className="attendance-summary-copy">
              <div className="attendance-summary-kicker">DAILY REGISTER</div>
              <h2 id="attendance-session-title">{selectedClass ? getClassOptionLabel(selectedClass) : 'Choose a class to begin'}</h2>
              <p>{date ? formatDate(date, { weekday: 'long', month: 'long' }) : 'Select an attendance date'}</p>
            </div>
            <div className="attendance-completion">
              <div className="attendance-completion-copy"><strong>{markedCount}<span> / {roster.length}</span></strong><span>{allMarked ? 'Ready to save' : 'students marked'}</span></div>
              <div className="attendance-progress" role="progressbar" aria-label="Register completion" aria-valuemin="0" aria-valuemax={roster.length || 1} aria-valuenow={markedCount}>
                <span style={{ width: `${completion}%` }} />
              </div>
              <small>{completion}% complete</small>
            </div>
          </div>

          {rosterState.status === 'loading' && <div className="attendance-state" role="status"><i className="ti ti-loader-2 students-spinner" aria-hidden="true" /> Loading the full class register and saved marks…</div>}
          {rosterState.status === 'error' && (
            <div className="attendance-state attendance-state-error" role="alert">
              <span>{rosterState.error}</span><button className="students-secondary-button" type="button" onClick={() => setRosterAttempt((attempt) => attempt + 1)}>Retry</button>
            </div>
          )}
          {rosterState.status === 'success' && roster.length === 0 && <div className="attendance-state"><i className="ti ti-users" aria-hidden="true" /><span>No students are enrolled in this class.</span></div>}
          {rosterState.status === 'success' && roster.length > 0 && (
            <>
              <div className="attendance-count-strip" aria-label="Attendance status totals">
                {ATTENDANCE_STATUSES.map((status) => <div key={status.code}><span className={`attendance-status-dot tone-${status.tone}`} /><span>{status.label}</span><strong>{statusCounts[status.code]}</strong></div>)}
              </div>
              <div className="attendance-register-toolbar">
                <label className="attendance-search">
                  <i className="ti ti-search" aria-hidden="true" />
                  <span className="sr-only">Search register</span>
                  <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a student or roll number" />
                </label>
                <div className="attendance-filter" role="group" aria-label="Filter students">
                  {[['all', 'Everyone'], ['unmarked', 'Unmarked'], ['absent', 'Absent'], ['late', 'Late']].map(([key, label]) => (
                    <button type="button" key={key} className={filter === key ? 'is-active' : ''} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>
                  ))}
                </div>
                <button type="button" className="students-secondary-button attendance-mark-all" onClick={markAllPresent}>
                  <i className="ti ti-checks" aria-hidden="true" /> Mark all present
                </button>
                {undoMarks && (
                  <button type="button" className="students-secondary-button attendance-undo" onClick={undoMarkAllPresent} disabled={saving}>
                    <i className="ti ti-arrow-back-up" aria-hidden="true" /> Undo mark all
                  </button>
                )}
              </div>
              <div className="attendance-register">
                {filteredRoster.length === 0 ? (
                  <div className="attendance-state">No students match this search or filter.</div>
                ) : filteredRoster.map((student, index) => {
                  const id = getStudentId(student)
                  const mark = marks[id] || {}
                  return (
                    <article className={`attendance-student-row${mark.status ? '' : ' is-unmarked'}`} key={id || index}>
                      <div className="attendance-student-identity">
                        <span className="attendance-student-index">{String(index + 1).padStart(2, '0')}</span>
                        <div><strong>{getStudentName(student)}</strong><span>Roll {student.roll || student.rollNumber || '—'}</span></div>
                      </div>
                      <div className="attendance-status-controls" role="group" aria-label={`Attendance status for ${getStudentName(student)}`}>
                        {ATTENDANCE_STATUSES.map((status) => (
                          <button
                            type="button"
                            key={status.code}
                            className={`attendance-status-button tone-${status.tone}${mark.status === status.code ? ' is-selected' : ''}`}
                            aria-pressed={mark.status === status.code}
                            onClick={() => updateMark(id, { status: status.code })}
                          >{status.label}</button>
                        ))}
                      </div>
                      {mark.status && !['P', 'O'].includes(mark.status) && (
                        <div className="attendance-exception-fields">
                          <label>
                            <span className="sr-only">{STATUS_BY_CODE[mark.status]?.label || 'Attendance'} reason for {getStudentName(student)}</span>
                            <select value={mark.reason || 'None'} onChange={(event) => updateMark(id, { reason: event.target.value })}>
                              {REASONS.map((reason) => <option key={reason} value={reason}>{reason === 'None' ? 'No reason' : reason}</option>)}
                            </select>
                          </label>
                          <label>
                            <span className="sr-only">Optional note for {getStudentName(student)}</span>
                            <input type="text" maxLength="240" value={mark.remarks || ''} onChange={(event) => updateMark(id, { remarks: event.target.value })} placeholder="Optional note" />
                          </label>
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
              <div className="attendance-save-row">
                <p aria-live="polite">{allMarked ? 'Every student has an explicit mark. This register is ready to save.' : `${roster.length - markedCount} ${roster.length - markedCount === 1 ? 'student is' : 'students are'} still unmarked. Unmarked students will not be saved.`}</p>
                <button type="button" className="students-primary-button attendance-save-button" onClick={handleSave} disabled={!allMarked || saving}>
                  {saving ? <><i className="ti ti-loader-2 students-spinner" aria-hidden="true" /> Saving…</> : <><i className="ti ti-device-floppy" aria-hidden="true" /> Save attendance</>}
                </button>
              </div>
              {saveError && <div className="attendance-inline-error" role="alert"><i className="ti ti-alert-circle" aria-hidden="true" /><span>{saveError}</span></div>}
              {saveMessage && <div className="attendance-inline-success" role="status"><i className="ti ti-circle-check" aria-hidden="true" /><span>{saveMessage}</span></div>}
            </>
          )}
        </section>
      ) : (
        <AttendanceReport reportState={reportState} />
      )}
    </section>
  )
}

function AttendanceReport({ reportState }) {
  const data = reportState.data
  const totals = [
    ['Present', data?.present, 'present'],
    ['Absent', data?.absent, 'absent'],
    ['Late', data?.late, 'late'],
    ['Excused', data?.excused, 'excused'],
    ['Half day', data?.halfDay, 'halfday'],
    ['Holiday', data?.holiday, 'holiday'],
  ]
  return (
    <section className="attendance-report" aria-labelledby="attendance-report-title">
      <div className="attendance-report-heading"><div><div className="students-eyebrow">CLASS OVERVIEW</div><h2 id="attendance-report-title">Attendance report</h2></div></div>
      {reportState.status === 'idle' && <div className="attendance-state">Choose a class and date range, then load the report.</div>}
      {reportState.status === 'loading' && <div className="attendance-state" role="status"><i className="ti ti-loader-2 students-spinner" aria-hidden="true" /> Loading class report…</div>}
      {reportState.status === 'error' && <div className="attendance-state attendance-state-error" role="alert">{reportState.error}</div>}
      {reportState.status === 'success' && (
        <>
          <div className="attendance-report-summary">
            <div className="attendance-rate"><strong>{data?.attendanceRatePercent ?? 0}%</strong><span>present rate</span></div>
            <div className="attendance-report-total"><strong>{data?.totalRecords ?? 0}</strong><span>attendance records</span></div>
            <div className="attendance-report-counts">{totals.map(([label, count, tone]) => <span key={label} className={`tone-${tone}`}>{label}<strong>{count ?? 0}</strong></span>)}</div>
          </div>
          {(data?.studentSummaries || []).length ? (
            <div className="attendance-report-table-wrap">
              <table className="attendance-report-table">
                <caption className="sr-only">Attendance by student during the selected date range</caption>
                <thead><tr><th scope="col">Student</th><th scope="col">Roll</th><th scope="col">Present</th><th scope="col">Absent</th><th scope="col">Late</th><th scope="col">Records</th><th scope="col">Present rate</th></tr></thead>
                <tbody>{data.studentSummaries.map((student) => <tr key={student.studentId}><th scope="row">{student.name || 'Unnamed student'}</th><td>{student.roll || '—'}</td><td>{student.present}</td><td>{student.absent}</td><td>{student.late}</td><td>{student.total}</td><td>{student.attendanceRatePercent}%</td></tr>)}</tbody>
              </table>
            </div>
          ) : <div className="attendance-state">No attendance records were found for this class and period.</div>}
        </>
      )}
    </section>
  )
}

function FamilyAttendancePage({ user, role }) {
  const [students, setStudents] = useState([])
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [studentsState, setStudentsState] = useState({ status: 'loading', error: '' })
  const [studentsAttempt, setStudentsAttempt] = useState(0)
  const [history, setHistory] = useState([])
  const [historyState, setHistoryState] = useState({ status: 'idle', error: '' })
  const [historyAttempt, setHistoryAttempt] = useState(0)
  const [startDate, setStartDate] = useState(getLocalDateValue(new Date(new Date().getFullYear(), 0, 1)))
  const [endDate, setEndDate] = useState(getLocalDateValue)

  useEffect(() => {
    const controller = new AbortController()
    setStudentsState({ status: 'loading', error: '' })
    const loadStudents = role === 'parent'
      ? fetchMyChildren({ signal: controller.signal }).then((result) => {
        const payload = getApiData(result)
        return Array.isArray(payload?.children) ? payload.children : []
      })
      : fetchEntireScopedStudentList(controller.signal)

    loadStudents.then((result) => {
      if (controller.signal.aborted) return
      setStudents(result)
      setSelectedStudentId((current) => result.some((item) => getStudentId(item) === current) ? current : (result.length === 1 ? getStudentId(result[0]) : ''))
      setStudentsState({ status: 'success', error: '' })
    }).catch((error) => {
      if (!controller.signal.aborted) setStudentsState({ status: 'error', error: error.message || 'Unable to load linked student records.' })
    })
    return () => controller.abort()
  }, [role, studentsAttempt])

  useEffect(() => {
    if (!selectedStudentId) {
      setHistory([])
      setHistoryState({ status: 'idle', error: '' })
      return undefined
    }
    const controller = new AbortController()
    setHistoryState({ status: 'loading', error: '' })
    fetchAttendanceHistory({ studentId: selectedStudentId, startDate, endDate, signal: controller.signal })
      .then((records) => {
        if (!controller.signal.aborted) {
          setHistory(records)
          setHistoryState({ status: 'success', error: '' })
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) setHistoryState({ status: 'error', error: error.message || 'Unable to load attendance history.' })
      })
    return () => controller.abort()
  }, [selectedStudentId, startDate, endDate, historyAttempt])

  const selectedStudent = students.find((student) => getStudentId(student) === selectedStudentId)
  const counts = history.reduce((summary, record) => {
    const status = STATUS_BY_CODE[String(record.status || '').toUpperCase()]
    if (status) summary[status.code] += 1
    return summary
  }, { P: 0, A: 0, L: 0, E: 0, H: 0, O: 0 })
  const attendedDays = history.length - counts.O
  const attendanceRate = attendedDays > 0 ? Math.round((counts.P / attendedDays) * 100) : 0

  return (
    <section className="page on react-page attendance-page attendance-family-page">
      <header className="attendance-heading">
        <div><div className="students-eyebrow">STUDENT RECORDS · READ ONLY</div><h1>Attendance history</h1><p>Review a linked student’s attendance for the selected period.</p></div>
        <span className="attendance-readonly-badge"><i className="ti ti-lock" aria-hidden="true" /> Read only</span>
      </header>
      <section className="attendance-setup-panel attendance-family-filters" aria-label="History filters">
        {role === 'parent' && (
          <div className="attendance-field">
            <label htmlFor="attendance-child">Student</label>
            <select id="attendance-child" value={selectedStudentId} onChange={(event) => setSelectedStudentId(event.target.value)} disabled={studentsState.status !== 'success' || !students.length}>
              <option value="">Choose a child</option>
              {students.map((student) => <option key={getStudentId(student)} value={getStudentId(student)}>{getStudentName(student)}{student.roll ? ` · Roll ${student.roll}` : ''}</option>)}
            </select>
          </div>
        )}
        {role === 'student' && selectedStudent && <div className="attendance-family-name"><span>Student</span><strong>{getStudentName(selectedStudent)}</strong></div>}
        <div className="attendance-field"><label htmlFor="attendance-history-start">From</label><input id="attendance-history-start" type="date" max={endDate} value={startDate} onChange={(event) => setStartDate(event.target.value)} /></div>
        <div className="attendance-field"><label htmlFor="attendance-history-end">To</label><input id="attendance-history-end" type="date" min={startDate} value={endDate} onChange={(event) => setEndDate(event.target.value)} /></div>
      </section>
      {studentsState.status === 'loading' && <div className="attendance-state" role="status"><i className="ti ti-loader-2 students-spinner" aria-hidden="true" /> Loading linked records…</div>}
      {studentsState.status === 'error' && <div className="attendance-state attendance-state-error" role="alert"><span>{studentsState.error}</span><button className="students-secondary-button" type="button" onClick={() => setStudentsAttempt((attempt) => attempt + 1)}>Try again</button></div>}
      {studentsState.status === 'success' && !students.length && <div className="attendance-state"><i className="ti ti-user-off" aria-hidden="true" /><span>{role === 'parent' ? 'No linked student records are available for this account.' : 'No student record is linked to this account.'}</span></div>}
      {studentsState.status === 'success' && students.length > 0 && role === 'parent' && !selectedStudentId && <div className="attendance-state">Select a child to view their history.</div>}
      {selectedStudentId && (
        <>
          {historyState.status === 'loading' && <div className="attendance-state" role="status"><i className="ti ti-loader-2 students-spinner" aria-hidden="true" /> Loading attendance history…</div>}
          {historyState.status === 'error' && <div className="attendance-state attendance-state-error" role="alert"><span>{historyState.error}</span><button className="students-secondary-button" type="button" onClick={() => setHistoryAttempt((attempt) => attempt + 1)}>Try again</button></div>}
          {historyState.status === 'success' && (
            <>
              <section className="attendance-family-summary" aria-label="Attendance summary">
                <div className="attendance-family-rate"><strong>{attendanceRate}%</strong><span>present rate</span></div>
                {ATTENDANCE_STATUSES.map((status) => <div key={status.code} className={`attendance-family-stat tone-${status.tone}`}><span>{status.label}</span><strong>{counts[status.code]}</strong></div>)}
              </section>
              <section className="attendance-history-panel" aria-labelledby="attendance-history-title">
                <div className="attendance-report-heading"><div><div className="students-eyebrow">{formatDate(startDate)} — {formatDate(endDate)}</div><h2 id="attendance-history-title">Attendance records</h2></div></div>
                {history.length ? (
                  <ol className="attendance-history-list">
                    {history.map((record, index) => {
                      const status = STATUS_BY_CODE[String(record.status || '').toUpperCase()]
                      return <li key={`${record.date}-${index}`}><time dateTime={String(record.date).slice(0, 10)}>{formatDate(record.date, { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' })}</time><span className={`attendance-history-status tone-${status?.tone || 'holiday'}`}>{status?.label || 'Recorded'}</span><span>{record.reason && record.reason !== 'None' ? record.reason : '—'}</span>{record.remarks && <p>{record.remarks}</p>}</li>
                    })}
                  </ol>
                ) : <div className="attendance-state">No attendance records were found for this period.</div>}
              </section>
            </>
          )}
        </>
      )}
    </section>
  )
}

async function fetchEntireScopedStudentList(signal) {
  const students = []
  let page = 1
  let totalPages = 1
  let expectedTotal = null
  do {
    const result = await fetchStudents({ page, limit: 200, signal })
    if (!Array.isArray(result.students)) throw new Error('The server returned an invalid student list.')
    if (!result.students.length) break
    students.push(...result.students)
    totalPages = Math.max(1, Number(result.totalPages) || 1)
    expectedTotal = Number.isFinite(Number(result.total)) ? Number(result.total) : null
    page += 1
  } while (page <= totalPages || (expectedTotal !== null && students.length < expectedTotal))
  return students
}

export default AttendancePage

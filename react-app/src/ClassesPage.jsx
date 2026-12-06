import { useEffect, useMemo, useRef, useState } from 'react'
import { fetchClasses, fetchStudents } from './studentApi.js'
import { fetchTeachers } from './teacherApi.js'
import { saveClass } from './classesApi.js'

const ROSTER_PAGE_SIZE = 10

function classId(classItem) {
  return classItem?._id || classItem?.id || ''
}

function teacherId(value) {
  return typeof value === 'object' ? value?._id || value?.id || '' : value || ''
}

function teacherName(teacher) {
  if (!teacher || typeof teacher !== 'object') return ''
  return [teacher.fname, teacher.lname].filter(Boolean).join(' ') || teacher.name || ''
}

function studentName(student) {
  return [student.fname, student.lname].filter(Boolean).join(' ') || 'Unnamed student'
}

function classLabel(classItem) {
  return [classItem?.name, classItem?.section ? `Section ${classItem.section}` : ''].filter(Boolean).join(' · ')
}

function initialValues(classItem) {
  return {
    name: classItem?.name || '',
    section: classItem?.section || 'A',
    year: classItem?.year || '',
    classTeacher: teacherId(classItem?.classTeacher),
    capacity: classItem?.capacity ?? 30,
    room: classItem?.room || '',
    fee: classItem?.fee ?? '',
    institutionType: classItem?.institutionType || 'School',
    academicLevel: classItem?.academicLevel || '',
  }
}

function ClassEditor({ classItem, onClose, onSaved }) {
  const editing = Boolean(classItem)
  const [values, setValues] = useState(() => initialValues(classItem))
  const [teachers, setTeachers] = useState([])
  const [teacherLoading, setTeacherLoading] = useState(true)
  const [teacherError, setTeacherError] = useState('')
  const [teacherRetry, setTeacherRetry] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const editorRef = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    setTeacherLoading(true)
    setTeacherError('')
    fetchTeachers({ signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setTeachers(result)
      })
      .catch((requestError) => {
        if (!controller.signal.aborted && requestError.name !== 'AbortError') setTeacherError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setTeacherLoading(false)
      })
    return () => controller.abort()
  }, [teacherRetry])

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape' && !saving) {
        onClose()
        return
      }
      if (event.key !== 'Tab') return
      const focusable = editorRef.current?.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      )
      if (!focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, saving])

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    const payload = {
      name: values.name.trim(),
      section: values.section.trim(),
      year: values.year.trim(),
      classTeacher: values.classTeacher || null,
      capacity: Number(values.capacity),
      room: values.room.trim(),
      fee: values.fee === '' ? undefined : Number(values.fee),
      institutionType: values.institutionType,
      academicLevel: values.academicLevel.trim(),
    }
    if (!payload.name) {
      setError('Enter a class name.')
      return
    }
    if (!payload.section) {
      setError('Enter a section name, such as A or Blue.')
      return
    }
    if (!Number.isInteger(payload.capacity) || payload.capacity < 1 || payload.capacity > 500) {
      setError('Capacity must be a whole number between 1 and 500.')
      return
    }
    if (payload.fee !== undefined && (!Number.isInteger(payload.fee) || payload.fee < 0)) {
      setError('Fee must be a whole number of zero or more.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const saved = await saveClass(classId(classItem), payload)
      await onSaved(saved)
    } catch (requestError) {
      setError(requestError.message || 'The class could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="classes-modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !saving) onClose()
    }}>
      <section ref={editorRef} className="classes-editor" role="dialog" aria-modal="true" aria-labelledby="classes-editor-title">
        <header className="classes-editor-heading">
          <div>
            <span className="students-eyebrow">{editing ? 'CLASS DETAILS' : 'NEW CLASS'}</span>
            <h2 id="classes-editor-title">{editing ? 'Edit class' : 'Add a class'}</h2>
            <p>Each class and section is managed as a separate record.</p>
          </div>
          <button className="classes-icon-button" type="button" aria-label="Close form" onClick={onClose} disabled={saving}>
            <i className="ti ti-x" aria-hidden="true" />
          </button>
        </header>
        <form onSubmit={submit}>
          <div className="classes-form-grid">
            <label className="classes-field">
              <span>Class name <b>Required</b></span>
              <input autoFocus name="name" value={values.name} onChange={(event) => update('name', event.target.value)} required maxLength={100} placeholder="e.g. Grade 7" />
            </label>
            <label className="classes-field">
              <span>Section <small>Required</small></span>
              <input name="section" value={values.section} onChange={(event) => update('section', event.target.value)} required maxLength={30} placeholder="A" />
            </label>
            <label className="classes-field">
              <span>Academic year <small>Optional</small></span>
              <input name="year" value={values.year} onChange={(event) => update('year', event.target.value)} maxLength={30} placeholder="2026–2027" />
            </label>
            <label className="classes-field">
              <span>Academic level <small>Optional</small></span>
              <input name="academicLevel" value={values.academicLevel} onChange={(event) => update('academicLevel', event.target.value)} maxLength={60} placeholder="Middle school" />
            </label>
            <label className="classes-field">
              <span>Institution type</span>
              <select name="institutionType" value={values.institutionType} onChange={(event) => update('institutionType', event.target.value)}>
                <option>School</option>
                <option>College</option>
                <option>Islamic School</option>
              </select>
            </label>
            <label className="classes-field">
              <span>Class teacher <small>Optional</small></span>
              {teacherError ? (
                <span className="classes-teacher-error" role="alert">
                  {teacherError}
                  <button type="button" onClick={() => setTeacherRetry((current) => current + 1)}>Try again</button>
                </span>
              ) : (
                <select name="classTeacher" value={values.classTeacher} onChange={(event) => update('classTeacher', event.target.value)} disabled={teacherLoading}>
                  <option value="">{teacherLoading ? 'Loading teachers…' : 'No teacher assigned'}</option>
                  {teachers.map((teacher) => (
                    <option key={teacher._id || teacher.id} value={teacher._id || teacher.id}>
                      {teacherName(teacher) || 'Unnamed teacher'}{teacher.empId ? ` · ${teacher.empId}` : ''}
                    </option>
                  ))}
                </select>
              )}
            </label>
            <label className="classes-field">
              <span>Room <small>Optional</small></span>
              <input name="room" value={values.room} onChange={(event) => update('room', event.target.value)} maxLength={60} placeholder="Room 204" />
            </label>
            <label className="classes-field">
              <span>Seat capacity</span>
              <input name="capacity" type="number" min="1" max="500" step="1" value={values.capacity} onChange={(event) => update('capacity', event.target.value)} required />
            </label>
            <label className="classes-field">
              <span>Fee <small>Optional</small></span>
              <input name="fee" type="number" min="0" step="1" value={values.fee} onChange={(event) => update('fee', event.target.value)} placeholder="0" />
            </label>
          </div>
          {error && <p className="classes-form-error" role="alert">{error}</p>}
          <footer className="classes-editor-actions">
            <button className="students-secondary-button" type="button" onClick={onClose} disabled={saving}>Cancel</button>
            <button className="students-primary-button" type="submit" disabled={saving || teacherLoading}>
              {saving ? <><i className="ti ti-loader-2 students-spinner" aria-hidden="true" /> Saving…</> : editing ? 'Save changes' : 'Create class'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

function Roster({ classItem, students, total, page, totalPages, query, onQueryChange, loading, error, onRetry, onPageChange }) {
  if (loading) {
    return <div className="classes-state" role="status"><i className="ti ti-loader-2 students-spinner" aria-hidden="true" /> Loading class roster…</div>
  }
  if (error) {
    return (
      <div className="classes-state classes-state-error" role="alert">
        <i className="ti ti-alert-circle" aria-hidden="true" />
        <div><strong>Roster could not be loaded</strong><p>{error}</p></div>
        <button type="button" onClick={onRetry}>Try again</button>
      </div>
    )
  }

  return (
    <section className="classes-roster" aria-labelledby="classes-roster-title">
      <div className="classes-roster-heading">
        <div>
          <span className="students-eyebrow">CLASS ROSTER</span>
          <h3 id="classes-roster-title">Students <span>{total}</span></h3>
        </div>
        <label className="classes-roster-search">
          <i className="ti ti-search" aria-hidden="true" />
          <span className="sr-only">Search students in this class</span>
          <input value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Search roster" />
        </label>
      </div>
      {students.length ? (
        <ul className="classes-roster-list">
          {students.map((student) => (
            <li key={student._id || student.id}>
              <span className="classes-student-avatar" aria-hidden="true">
                {[student.fname, student.lname].filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || '?'}
              </span>
              <span className="classes-student-name">{studentName(student)}<small>{student.studentId || 'Student ID not assigned'}</small></span>
              <span className="classes-roll">Roll {student.roll || '—'}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="classes-roster-empty">
          <i className="ti ti-users" aria-hidden="true" />
          <strong>{query ? 'No students match that search' : 'No students enrolled yet'}</strong>
          <p>{query ? 'Try another name or roll number.' : `Students assigned to ${classLabel(classItem)} will appear here.`}</p>
        </div>
      )}
      {totalPages > 1 && (
        <div className="classes-roster-pagination">
          <span>Page {page} of {totalPages}</span>
          <div>
            <button type="button" onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="Previous roster page"><i className="ti ti-chevron-left" aria-hidden="true" /> Previous</button>
            <button type="button" onClick={() => onPageChange(page + 1)} disabled={page >= totalPages} aria-label="Next roster page">Next <i className="ti ti-chevron-right" aria-hidden="true" /></button>
          </div>
        </div>
      )}
    </section>
  )
}

export default function ClassesPage() {
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reload, setReload] = useState(0)
  const [selectedId, setSelectedId] = useState('')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [yearFilter, setYearFilter] = useState('')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingClass, setEditingClass] = useState(null)
  const [notice, setNotice] = useState('')
  const [roster, setRoster] = useState({ students: [], total: 0, page: 1, totalPages: 1 })
  const [enrollment, setEnrollment] = useState({ status: 'idle', total: 0, error: '' })
  const [rosterQuery, setRosterQuery] = useState('')
  const [rosterSearch, setRosterSearch] = useState('')
  const [rosterPage, setRosterPage] = useState(1)
  const [rosterLoading, setRosterLoading] = useState(false)
  const [rosterError, setRosterError] = useState('')
  const [rosterRetry, setRosterRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError('')
    fetchClasses({ signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return
        setClasses(result)
        setSelectedId((current) => result.some((item) => classId(item) === current) ? current : classId(result[0]))
      })
      .catch((requestError) => {
        if (!controller.signal.aborted && requestError.name !== 'AbortError') setLoadError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [reload])

  const selectedClass = classes.find((item) => classId(item) === selectedId) || null
  const years = useMemo(() => [...new Set(classes.map((item) => item.year).filter(Boolean))].sort(), [classes])
  const filteredClasses = useMemo(() => {
    const term = search.trim().toLowerCase()
    return classes.filter((item) => {
      const teacher = teacherName(item.classTeacher)
      const searchable = [item.name, item.section, teacher, item.year, item.room, item.academicLevel, item.institutionType]
        .filter(Boolean).join(' ').toLowerCase()
      return (!term || searchable.includes(term))
        && (!typeFilter || item.institutionType === typeFilter)
        && (!yearFilter || item.year === yearFilter)
    })
  }, [classes, search, typeFilter, yearFilter])
  const unassignedCount = classes.filter((item) => !teacherName(item.classTeacher)).length

  useEffect(() => {
    const timer = window.setTimeout(() => setRosterSearch(rosterQuery.trim()), 250)
    return () => window.clearTimeout(timer)
  }, [rosterQuery])

  useEffect(() => {
    if (!selectedId) {
      setRoster({ students: [], total: 0, page: 1, totalPages: 1 })
      setRosterLoading(false)
      setRosterError('')
      setEnrollment({ status: 'idle', total: 0, error: '' })
      return undefined
    }
    const controller = new AbortController()
    setRosterLoading(true)
    setRosterError('')
    fetchStudents({
      classId: selectedId,
      query: rosterSearch,
      page: rosterPage,
      limit: ROSTER_PAGE_SIZE,
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) setRoster(result)
      })
      .catch((requestError) => {
        if (!controller.signal.aborted && requestError.name !== 'AbortError') setRosterError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setRosterLoading(false)
      })
    return () => controller.abort()
  }, [selectedId, rosterSearch, rosterPage, rosterRetry])

  useEffect(() => {
    if (!selectedId) return undefined
    const controller = new AbortController()
    setEnrollment({ status: 'loading', total: 0, error: '' })
    fetchStudents({ classId: selectedId, page: 1, limit: 1, signal: controller.signal })
      .then(({ total }) => {
        if (controller.signal.aborted) return
        if (!Number.isFinite(total) || total < 0) throw new Error('The server returned an invalid enrollment total.')
        setEnrollment({ status: 'success', total, error: '' })
      })
      .catch((requestError) => {
        if (!controller.signal.aborted && requestError.name !== 'AbortError') {
          setEnrollment({ status: 'error', total: 0, error: requestError.message || 'Unable to load enrollment total.' })
        }
      })
    return () => controller.abort()
  }, [selectedId, rosterRetry])

  function selectClass(id) {
    setSelectedId(id)
    setRosterPage(1)
    setRosterQuery('')
    setRosterSearch('')
    setNotice('')
  }

  async function handleSaved(saved) {
    const savedId = classId(saved) || classId(editingClass)
    setEditorOpen(false)
    setEditingClass(null)
    setNotice(`${saved.name || 'Class'} ${editingClass ? 'updated' : 'created'} successfully.`)
    if (savedId) setSelectedId(savedId)
    setRosterPage(1)
    setRosterQuery('')
    setRosterSearch('')
    setReload((current) => current + 1)
  }

  const isSelectedFull = selectedClass && enrollment.status === 'success' && enrollment.total >= Number(selectedClass.capacity || 0)
  const attentionCount = unassignedCount

  return (
    <section className="page on react-page classes-page">
      <header className="classes-page-heading">
        <div>
          <span className="students-eyebrow">ACADEMIC DIRECTORY</span>
          <h1>Classes &amp; Sections</h1>
          <p>Organize sections, assign teachers, and keep an eye on each class roster.</p>
        </div>
        <button className="students-primary-button classes-add-button" type="button" onClick={() => { setEditingClass(null); setEditorOpen(true) }}>
          <i className="ti ti-plus" aria-hidden="true" /> Add class
        </button>
      </header>

      {notice && <div className="classes-notice" role="status"><i className="ti ti-circle-check" aria-hidden="true" />{notice}<button type="button" onClick={() => setNotice('')} aria-label="Dismiss notification"><i className="ti ti-x" aria-hidden="true" /></button></div>}

      <div className="classes-summary" aria-label="Class directory summary">
        <article className="classes-summary-card">
          <span className="classes-summary-icon"><i className="ti ti-building-community" aria-hidden="true" /></span>
          <div><span>Classes &amp; sections</span><strong>{loading ? '—' : classes.length}</strong></div>
          <small>Records in this school</small>
        </article>
        <article className="classes-summary-card">
          <span className="classes-summary-icon classes-summary-icon-teal"><i className="ti ti-armchair" aria-hidden="true" /></span>
          <div><span>Total seat capacity</span><strong>{loading ? '—' : classes.reduce((sum, item) => sum + (Number(item.capacity) || 0), 0).toLocaleString()}</strong></div>
          <small>Across listed classes</small>
        </article>
        <article className="classes-summary-card">
          <span className={`classes-summary-icon ${attentionCount ? 'classes-summary-icon-amber' : 'classes-summary-icon-green'}`}><i className={`ti ${attentionCount ? 'ti-alert-triangle' : 'ti-circle-check'}`} aria-hidden="true" /></span>
          <div><span>Needs attention</span><strong>{loading ? '—' : attentionCount}</strong></div>
          <small>Sections without an assigned teacher</small>
        </article>
      </div>

      {loadError ? (
        <div className="classes-state classes-state-error" role="alert">
          <i className="ti ti-alert-circle" aria-hidden="true" />
          <div><strong>Classes could not be loaded</strong><p>{loadError}</p></div>
          <button type="button" onClick={() => setReload((current) => current + 1)}>Try again</button>
        </div>
      ) : (
        <div className="classes-workspace">
          <section className="classes-directory" aria-labelledby="classes-directory-title">
            <div className="classes-directory-heading">
              <div><h2 id="classes-directory-title">Directory</h2><span>{loading ? 'Loading…' : `${filteredClasses.length} ${filteredClasses.length === 1 ? 'section' : 'sections'}`}</span></div>
              <div className="classes-filters">
                <label className="classes-search">
                  <i className="ti ti-search" aria-hidden="true" />
                  <span className="sr-only">Search classes</span>
                  <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Class, teacher, room…" />
                </label>
                <label className="sr-only" htmlFor="classes-type-filter">Filter by institution type</label>
                <select id="classes-type-filter" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
                  <option value="">All types</option>
                  <option>School</option>
                  <option>College</option>
                  <option>Islamic School</option>
                </select>
                {years.length > 0 && <>
                  <label className="sr-only" htmlFor="classes-year-filter">Filter by academic year</label>
                  <select id="classes-year-filter" value={yearFilter} onChange={(event) => setYearFilter(event.target.value)}>
                    <option value="">All years</option>
                    {years.map((year) => <option key={year}>{year}</option>)}
                  </select>
                </>}
              </div>
            </div>
            {loading ? (
              <div className="classes-list-state" role="status"><i className="ti ti-loader-2 students-spinner" aria-hidden="true" /> Loading classes…</div>
            ) : filteredClasses.length ? (
              <ul className="classes-list">
                {filteredClasses.map((item) => {
                  const id = classId(item)
                  const active = id === selectedId
                  const capacity = Number(item.capacity) || 0
                  const assignedTeacher = teacherName(item.classTeacher)
                  return (
                    <li key={id}>
                      <button type="button" className={`classes-list-item${active ? ' is-selected' : ''}`} onClick={() => selectClass(id)} aria-pressed={active}>
                        <span className="classes-class-mark" aria-hidden="true">{(item.name || 'C').slice(0, 1).toUpperCase()}</span>
                        <span className="classes-list-main">
                          <strong>{classLabel(item)}</strong>
                          <small>{assignedTeacher || 'Teacher not assigned'}</small>
                          <span className="classes-list-meta">{[item.year, item.academicLevel, item.room ? `Room ${item.room}` : ''].filter(Boolean).join(' · ') || item.institutionType || 'Class section'}</span>
                        </span>
                        <span className="classes-capacity">
                          <span><i className="ti ti-armchair" aria-hidden="true" /> {capacity} seats</span>
                        </span>
                        <i className="ti ti-chevron-right classes-list-chevron" aria-hidden="true" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="classes-list-state classes-list-empty">
                <i className="ti ti-school" aria-hidden="true" />
                <strong>{classes.length ? 'No matching classes' : 'Your class directory is ready'}</strong>
                <p>{classes.length ? 'Try changing your search or filters.' : 'Create your first class and section to start organizing your school.'}</p>
                {!classes.length && <button className="students-primary-button" type="button" onClick={() => { setEditingClass(null); setEditorOpen(true) }}><i className="ti ti-plus" aria-hidden="true" /> Add class</button>}
              </div>
            )}
          </section>

          <section className="classes-detail" aria-live="polite">
            {!selectedClass ? (
              <div className="classes-detail-empty">
                <span className="classes-detail-empty-icon"><i className="ti ti-layout-list" aria-hidden="true" /></span>
                <h2>{classes.length ? 'Choose a class' : 'A clearer view of every section'}</h2>
                <p>{classes.length ? 'Select a class from the directory to inspect its details and roster.' : 'Your classes, assigned teachers, and student rosters will come together here.'}</p>
              </div>
            ) : (
              <>
                <div className="classes-detail-topline">
                  <span className="classes-detail-pill"><i className="ti ti-school" aria-hidden="true" /> {selectedClass.institutionType || 'School'}</span>
                  <button className="classes-secondary-button classes-edit-button" type="button" onClick={() => { setEditingClass(selectedClass); setEditorOpen(true) }}><i className="ti ti-pencil" aria-hidden="true" /> Edit class</button>
                </div>
                <header className="classes-detail-heading">
                  <span className="classes-detail-mark" aria-hidden="true">{(selectedClass.name || 'C').slice(0, 1).toUpperCase()}</span>
                  <div><span className="students-eyebrow">CLASS OVERVIEW</span><h2>{classLabel(selectedClass)}</h2><p>{[selectedClass.academicLevel, selectedClass.year].filter(Boolean).join(' · ') || 'Academic details not added'}</p></div>
                </header>
                <div className="classes-detail-facts">
                  <div><span><i className="ti ti-user-star" aria-hidden="true" /> Class teacher</span><strong>{teacherName(selectedClass.classTeacher) || 'Not assigned'}</strong></div>
                  <div><span><i className="ti ti-door" aria-hidden="true" /> Room</span><strong>{selectedClass.room || 'Not assigned'}</strong></div>
                  <div className={`classes-seat-fact${isSelectedFull ? ' is-full' : ''}`}>
                    <span><i className="ti ti-armchair" aria-hidden="true" /> Seat capacity</span>
                    <strong>{enrollment.status === 'success' ? `${enrollment.total} / ${selectedClass.capacity || 30}` : enrollment.status === 'loading' ? 'Loading…' : 'Unavailable'}</strong>
                    {enrollment.status === 'success' && (
                      <div className="classes-seat-meter" role="progressbar" aria-label="Class occupancy" aria-valuemin="0" aria-valuemax={Number(selectedClass.capacity || 30)} aria-valuenow={Math.min(enrollment.total, Number(selectedClass.capacity || 30))}>
                        <i style={{ width: `${Math.min(100, (enrollment.total / Number(selectedClass.capacity || 30)) * 100)}%` }} />
                      </div>
                    )}
                    {enrollment.status === 'success'
                      ? <small>{isSelectedFull ? 'At or above capacity' : 'Enrolled students / seats'}</small>
                      : enrollment.status === 'error'
                        ? <small>{enrollment.error} <button className="classes-inline-retry" type="button" onClick={() => setRosterRetry((current) => current + 1)}>Retry</button></small>
                        : <small>Enrolled students / seats</small>}
                  </div>
                </div>
                <Roster
                  classItem={selectedClass}
                  students={roster.students}
                  total={roster.total}
                  page={roster.page}
                  totalPages={roster.totalPages}
                  query={rosterQuery}
                  onQueryChange={(value) => { setRosterQuery(value); setRosterPage(1) }}
                  loading={rosterLoading}
                  error={rosterError}
                  onRetry={() => setRosterRetry((current) => current + 1)}
                  onPageChange={setRosterPage}
                />
              </>
            )}
          </section>
        </div>
      )}

      {editorOpen && <ClassEditor classItem={editingClass} onClose={() => { setEditorOpen(false); setEditingClass(null) }} onSaved={handleSaved} />}
    </section>
  )
}

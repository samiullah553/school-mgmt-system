import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { createTeacher, fetchTeacherById, fetchTeachers, updateTeacher } from './teacherApi.js'

const STATUSES = ['Active', 'Inactive', 'Suspended', 'On Leave']
const FORM_STEPS = ['Personal details', 'Teaching details', 'Review']

function teacherName(teacher) {
  return [teacher?.fname, teacher?.lname].filter(Boolean).join(' ') || 'Unnamed teacher'
}

function initials(teacher) {
  return [teacher?.fname, teacher?.lname].filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || '?'
}

function statusClass(status) {
  return String(status || 'unknown').toLowerCase().replace(/[^a-z0-9]+/g, '-')
}

function listSubjects(subjects) {
  if (Array.isArray(subjects)) return subjects.filter(Boolean)
  if (typeof subjects === 'string') return subjects.split(',').map((subject) => subject.trim()).filter(Boolean)
  return []
}

function showValue(value) {
  return value === 0 ? '0' : value || 'Not provided'
}

function safeReturnQuery(searchParams) {
  const params = new URLSearchParams()
  for (const key of ['q', 'department', 'status']) {
    const value = searchParams.get(key)
    if (value) params.set(key, value)
  }
  return params.toString()
}

function TeacherForm({ teacher, onCancel, onSaved }) {
  const editing = Boolean(teacher)
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [errors, setErrors] = useState({})
  const [values, setValues] = useState(() => ({
    fname: teacher?.fname || '',
    lname: teacher?.lname || '',
    empId: teacher?.empId || '',
    email: teacher?.email || '',
    contact: teacher?.contact || '',
    department: teacher?.department || '',
    qualification: teacher?.qualification || '',
    experienceYrs: teacher?.experienceYrs ?? '',
    status: teacher?.status || 'Active',
    subjects: listSubjects(teacher?.subjects).join(', '),
  }))

  function change(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
    setFormError('')
  }

  function validateStep(currentStep) {
    const nextErrors = {}
    if (currentStep === 0) {
      if (!values.fname.trim()) nextErrors.fname = 'Enter a first name.'
      if (!values.lname.trim()) nextErrors.lname = 'Enter a last name.'
      if (!values.empId.trim()) nextErrors.empId = 'Enter an employee ID.'
      if (!values.email.trim()) nextErrors.email = 'Enter an email address.'
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) nextErrors.email = 'Enter a valid email address.'
      if (!values.contact.trim()) nextErrors.contact = 'Enter a phone number.'
    }
    if (currentStep === 1) {
      if (!values.qualification.trim()) nextErrors.qualification = 'Enter a qualification.'
      if (values.experienceYrs !== '' && (!Number.isFinite(Number(values.experienceYrs)) || Number(values.experienceYrs) < 0)) {
        nextErrors.experienceYrs = 'Enter zero or a positive number of years.'
      }
    }
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  function moveTo(nextStep) {
    if (nextStep > step && !validateStep(step)) return
    setStep(nextStep)
    setFormError('')
  }

  async function submit(event) {
    event.preventDefault()
    if (step < FORM_STEPS.length - 1) {
      moveTo(step + 1)
      return
    }
    if (!validateStep(0) || !validateStep(1)) {
      setStep(validateStep(0) ? 1 : 0)
      return
    }
    setSaving(true)
    setFormError('')
    const payload = {
      fname: values.fname.trim(),
      lname: values.lname.trim(),
      empId: values.empId.trim(),
      email: values.email.trim(),
      contact: values.contact.trim(),
      department: values.department.trim(),
      qualification: values.qualification.trim(),
      experienceYrs: values.experienceYrs === '' ? undefined : Number(values.experienceYrs),
      status: values.status,
      subjects: listSubjects(values.subjects),
    }
    try {
      const saved = editing
        ? await updateTeacher(teacher._id, payload)
        : await createTeacher(payload)
      onSaved(saved)
    } catch (error) {
      setFormError(error.message || 'The teacher could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  function field(name, label, options = {}) {
    const { type = 'text', optional = false, hint, ...attributes } = options
    return (
      <label className={`teacher-field${errors[name] ? ' has-error' : ''}`} key={name}>
        <span>{label}{optional && <small>Optional</small>}</span>
        <input
          {...attributes}
          id={`teacher-${name}`}
          type={type}
          value={values[name]}
          onChange={(event) => change(name, event.target.value)}
          aria-invalid={Boolean(errors[name])}
          aria-describedby={errors[name] ? `teacher-${name}-error` : hint ? `teacher-${name}-hint` : undefined}
        />
        {errors[name] && <small className="teacher-field-error" id={`teacher-${name}-error`}>{errors[name]}</small>}
        {!errors[name] && hint && <small className="teacher-field-hint" id={`teacher-${name}-hint`}>{hint}</small>}
      </label>
    )
  }

  return (
    <section className="teacher-form-view" aria-labelledby="teacher-form-title">
      <button className="teacher-back-link" type="button" onClick={onCancel}>
        <i className="ti ti-arrow-left" aria-hidden="true" /> Back to directory
      </button>
      <header className="teacher-form-heading">
        <div>
          <div className="teacher-eyebrow">STAFF RECORD</div>
          <h1 id="teacher-form-title">{editing ? 'Edit teacher' : 'Add a teacher'}</h1>
          <p>{editing ? 'Keep the staff record current.' : 'Create a staff record for your school.'}</p>
        </div>
        <span className="teacher-form-note"><i className="ti ti-lock" aria-hidden="true" /> Payroll and bank details are not collected here</span>
      </header>

      <ol className="teacher-stepper" aria-label="Form progress">
        {FORM_STEPS.map((label, index) => (
          <li key={label} className={index === step ? 'is-current' : index < step ? 'is-complete' : ''}>
            <span>{index < step ? <i className="ti ti-check" aria-hidden="true" /> : `0${index + 1}`}</span>
            {label}
          </li>
        ))}
      </ol>

      <form className="teacher-form" onSubmit={submit} noValidate>
        {step === 0 && (
          <div className="teacher-form-section">
            <div className="teacher-section-heading">
              <h2>Personal details</h2>
              <p>Basic identity and contact information for this staff member.</p>
            </div>
            <div className="teacher-form-grid">
              {field('fname', 'First name', { autoComplete: 'given-name', required: true })}
              {field('lname', 'Last name', { autoComplete: 'family-name', required: true })}
              {field('empId', 'Employee ID', { required: true, placeholder: 'e.g. T-1042' })}
              {field('email', 'Work email', { type: 'email', autoComplete: 'email', required: true })}
              {field('contact', 'Phone number', { type: 'tel', autoComplete: 'tel', required: true })}
            </div>
          </div>
        )}
        {step === 1 && (
          <div className="teacher-form-section">
            <div className="teacher-section-heading">
              <h2>Teaching details</h2>
              <p>Record the teacher’s role and academic background.</p>
            </div>
            <div className="teacher-form-grid">
              {field('department', 'Department', { optional: true, placeholder: 'e.g. Sciences' })}
              {field('qualification', 'Highest qualification', { required: true, placeholder: 'e.g. BSc Mathematics' })}
              {field('experienceYrs', 'Years of experience', { type: 'number', optional: true, min: '0', step: '0.5' })}
              <label className="teacher-field">
                <span>Subjects taught<small>Optional</small></span>
                <input
                  id="teacher-subjects"
                  value={values.subjects}
                  onChange={(event) => change('subjects', event.target.value)}
                  placeholder="Mathematics, Physics"
                  aria-describedby="teacher-subjects-hint"
                />
                <small className="teacher-field-hint" id="teacher-subjects-hint">Separate subjects with commas.</small>
              </label>
              <label className="teacher-field">
                <span>Staff status</span>
                <select id="teacher-status" value={values.status} onChange={(event) => change('status', event.target.value)}>
                  {STATUSES.map((status) => <option key={status}>{status}</option>)}
                </select>
              </label>
            </div>
          </div>
        )}
        {step === 2 && (
          <div className="teacher-form-section">
            <div className="teacher-section-heading">
              <h2>Review record</h2>
              <p>Check the details before saving. You can go back to make changes.</p>
            </div>
            <div className="teacher-review">
              <div className="teacher-review-person">
                <span className="teacher-avatar teacher-avatar-large" aria-hidden="true">{initials(values)}</span>
                <div><strong>{teacherName(values)}</strong><span>{values.empId || 'Employee ID not set'}</span></div>
                <span className={`teacher-status status-${statusClass(values.status)}`}>{values.status}</span>
              </div>
              <dl>
                <div><dt>Email</dt><dd>{showValue(values.email)}</dd></div>
                <div><dt>Phone</dt><dd>{showValue(values.contact)}</dd></div>
                <div><dt>Department</dt><dd>{showValue(values.department)}</dd></div>
                <div><dt>Qualification</dt><dd>{showValue(values.qualification)}</dd></div>
                <div><dt>Experience</dt><dd>{values.experienceYrs === '' ? 'Not provided' : `${values.experienceYrs} years`}</dd></div>
                <div><dt>Subjects</dt><dd>{listSubjects(values.subjects).join(', ') || 'Not provided'}</dd></div>
              </dl>
            </div>
          </div>
        )}
        {formError && <p className="teacher-form-error" role="alert">{formError}</p>}
        <div className="teacher-form-actions">
          <button className="teacher-secondary-button" type="button" onClick={step === 0 ? onCancel : () => moveTo(step - 1)} disabled={saving}>
            {step === 0 ? 'Cancel' : 'Back'}
          </button>
          {step < FORM_STEPS.length - 1 ? (
            <button className="teacher-primary-button" type="submit">Continue <i className="ti ti-arrow-right" aria-hidden="true" /></button>
          ) : (
            <button className="teacher-primary-button" type="submit" disabled={saving}>
              {saving ? <><i className="ti ti-loader-2 teacher-spin" aria-hidden="true" /> Saving…</> : <><i className="ti ti-check" aria-hidden="true" /> {editing ? 'Save changes' : 'Add teacher'}</>}
            </button>
          )}
        </div>
      </form>
    </section>
  )
}

function TeacherProfile({ teacher, loading, error, onBack, onRetry, onEdit }) {
  if (loading) return <div className="teacher-state" role="status"><i className="ti ti-loader-2 teacher-spin" aria-hidden="true" /> Loading teacher profile…</div>
  if (error) {
    return (
      <div className="teacher-state teacher-error" role="alert">
        <i className="ti ti-alert-circle" aria-hidden="true" />
        <div><strong>Teacher profile could not be loaded</strong><p>{error}</p></div>
        <button type="button" className="teacher-secondary-button" onClick={onRetry}>Try again</button>
        <button type="button" className="teacher-secondary-button" onClick={onBack}>Back to directory</button>
      </div>
    )
  }
  if (!teacher) return null
  const subjects = listSubjects(teacher.subjects)
  return (
    <div className="teacher-profile">
      <button className="teacher-back-link" type="button" onClick={onBack}><i className="ti ti-arrow-left" aria-hidden="true" /> Back to directory</button>
      <header className="teacher-profile-header">
        <div className="teacher-profile-identity">
          <span className="teacher-avatar teacher-avatar-large" aria-hidden="true">{initials(teacher)}</span>
          <div>
            <div className="teacher-eyebrow">TEACHER PROFILE</div>
            <h1>{teacherName(teacher)}</h1>
            <p>{teacher.empId || 'Employee ID not assigned'}{teacher.department ? ` · ${teacher.department}` : ''}</p>
          </div>
        </div>
        <div className="teacher-profile-actions">
          <span className={`teacher-status status-${statusClass(teacher.status)}`}>{teacher.status || 'Unknown'}</span>
          <button className="teacher-primary-button" type="button" onClick={onEdit}><i className="ti ti-pencil" aria-hidden="true" /> Edit teacher</button>
        </div>
      </header>
      <div className="teacher-profile-grid">
        <section className="teacher-profile-panel">
          <div className="teacher-profile-panel-heading"><span className="teacher-panel-icon"><i className="ti ti-address-book" aria-hidden="true" /></span><div><h2>Contact information</h2><p>Ways to reach this teacher.</p></div></div>
          <dl>
            <div><dt>Work email</dt><dd>{teacher.email ? <a href={`mailto:${teacher.email}`}>{teacher.email}</a> : 'Not provided'}</dd></div>
            <div><dt>Phone</dt><dd>{teacher.contact ? <a href={`tel:${teacher.contact}`}>{teacher.contact}</a> : 'Not provided'}</dd></div>
          </dl>
        </section>
        <section className="teacher-profile-panel">
          <div className="teacher-profile-panel-heading"><span className="teacher-panel-icon"><i className="ti ti-school" aria-hidden="true" /></span><div><h2>Teaching record</h2><p>Academic role and background.</p></div></div>
          <dl>
            <div><dt>Department</dt><dd>{showValue(teacher.department)}</dd></div>
            <div><dt>Qualification</dt><dd>{showValue(teacher.qualification)}</dd></div>
            <div><dt>Experience</dt><dd>{teacher.experienceYrs == null ? 'Not provided' : `${teacher.experienceYrs} years`}</dd></div>
          </dl>
        </section>
        <section className="teacher-profile-panel teacher-subject-panel">
          <div className="teacher-profile-panel-heading"><span className="teacher-panel-icon"><i className="ti ti-books" aria-hidden="true" /></span><div><h2>Subjects</h2><p>Subjects recorded for this teacher.</p></div></div>
          {subjects.length ? <ul className="teacher-subject-chips">{subjects.map((subject) => <li key={subject}>{subject}</li>)}</ul> : <p className="teacher-profile-muted">No subjects recorded.</p>}
        </section>
      </div>
    </div>
  )
}

export default function TeachersPage() {
  const { teacherId } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [teachers, setTeachers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [profile, setProfile] = useState(null)
  const [profileError, setProfileError] = useState('')
  const [profileLoading, setProfileLoading] = useState(false)
  const [formMode, setFormMode] = useState('')
  const [formTeacher, setFormTeacher] = useState(null)
  const [notice, setNotice] = useState('')
  const query = searchParams.get('q') || ''
  const department = searchParams.get('department') || ''
  const status = searchParams.get('status') || ''

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    fetchTeachers({ signal: controller.signal })
      .then(setTeachers)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [reload])

  useEffect(() => {
    if (!teacherId) {
      setProfile(null)
      setProfileError('')
      setProfileLoading(false)
      return undefined
    }
    const controller = new AbortController()
    setProfile(null)
    setProfileError('')
    setProfileLoading(true)
    fetchTeacherById(teacherId, { signal: controller.signal })
      .then(setProfile)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setProfileError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setProfileLoading(false)
      })
    return () => controller.abort()
  }, [teacherId, reload])

  const departments = useMemo(() => [...new Set(teachers.map((teacher) => teacher.department?.trim()).filter(Boolean))]
    .sort((left, right) => left.localeCompare(right)), [teachers])

  const filteredTeachers = useMemo(() => {
    const term = query.trim().toLocaleLowerCase()
    return teachers.filter((teacher) => {
      const matchesTerm = !term || [
        teacherName(teacher), teacher.empId, teacher.email, teacher.contact,
      ].some((value) => String(value || '').toLocaleLowerCase().includes(term))
      return matchesTerm
        && (!department || String(teacher.department || '').trim() === department)
        && (!status || teacher.status === status)
    })
  }, [teachers, query, department, status])

  const activeCount = teachers.filter((teacher) => teacher.status === 'Active').length
  const departmentCounts = useMemo(() => departments.map((name) => ({
    name,
    count: teachers.filter((teacher) => String(teacher.department || '').trim() === name).length,
  })), [departments, teachers])
  const largestDepartment = Math.max(1, ...departmentCounts.map(({ count }) => count))
  const filtered = Boolean(query || department || status)
  const backToDirectory = () => navigate(`/teachers${safeReturnQuery(searchParams) ? `?${safeReturnQuery(searchParams)}` : ''}`)

  function updateFilter(key, value) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    setSearchParams(next, { replace: true })
  }

  function openProfile(teacher) {
    const suffix = safeReturnQuery(searchParams)
    navigate(`/teachers/${encodeURIComponent(teacher._id)}${suffix ? `?${suffix}` : ''}`)
  }

  function saveTeacher(saved) {
    setFormMode('')
    setFormTeacher(null)
    setReload((current) => current + 1)
    setNotice(formTeacher ? 'Teacher details updated.' : 'Teacher added to the directory.')
    navigate(`/teachers/${encodeURIComponent(saved._id)}${safeReturnQuery(searchParams) ? `?${safeReturnQuery(searchParams)}` : ''}`)
  }

  if (formMode) {
    return <section className="page on react-page teachers-page"><TeacherForm teacher={formTeacher} onCancel={() => { setFormMode(''); setFormTeacher(null) }} onSaved={saveTeacher} /></section>
  }
  if (teacherId) {
    return (
      <section className="page on react-page teachers-page">
        {notice && <div className="teacher-toast" role="status">{notice}<button type="button" aria-label="Dismiss message" onClick={() => setNotice('')}>×</button></div>}
        <TeacherProfile teacher={profile} loading={profileLoading} error={profileError} onBack={backToDirectory} onRetry={() => setReload((value) => value + 1)} onEdit={() => { setFormTeacher(profile); setFormMode('edit') }} />
      </section>
    )
  }

  return (
    <section className="page on react-page teachers-page">
      {notice && <div className="teacher-toast" role="status">{notice}<button type="button" aria-label="Dismiss message" onClick={() => setNotice('')}>×</button></div>}
      <header className="teachers-heading">
        <div>
          <div className="teacher-eyebrow">PEOPLE · ACADEMIC STAFF</div>
          <h1>Teachers</h1>
          <p>A clear view of the people behind the learning.</p>
        </div>
        <div className="teachers-heading-actions">
          <button type="button" className="teacher-secondary-button" onClick={() => setReload((value) => value + 1)} disabled={loading}>
            <i className={`ti ${loading ? 'ti-loader-2 teacher-spin' : 'ti-refresh'}`} aria-hidden="true" /> Refresh
          </button>
          <button type="button" className="teacher-primary-button" onClick={() => { setFormTeacher(null); setFormMode('create') }}>
            <i className="ti ti-plus" aria-hidden="true" /> Add teacher
          </button>
        </div>
      </header>

      <div className="teacher-summary" aria-label="Directory summary">
        <div className="teacher-summary-total"><span>STAFF REGISTER</span><strong>{loading ? '—' : teachers.length.toLocaleString()}</strong><small>Teachers in your directory</small></div>
        <div className="teacher-summary-stat"><span className="summary-dot summary-dot-active" /><strong>{loading ? '—' : activeCount.toLocaleString()}</strong><small>Active</small></div>
        <div className="teacher-summary-stat"><span className="summary-dot summary-dot-other" /><strong>{loading ? '—' : (teachers.length - activeCount).toLocaleString()}</strong><small>Other statuses</small></div>
        <div className="teacher-summary-caption"><i className="ti ti-info-circle" aria-hidden="true" /><span>Staff details only. Payroll and banking information are kept outside this directory.</span></div>
      </div>

      {!loading && departmentCounts.length > 0 && (
        <section className="teacher-department-ledger" aria-labelledby="teacher-department-ledger-title">
          <div className="teacher-ledger-heading">
            <span className="teacher-ledger-index" aria-hidden="true">01</span>
            <div><h2 id="teacher-department-ledger-title">Department index</h2><p>Browse staff by teaching department</p></div>
          </div>
          <div className="teacher-ledger-items">
            {departmentCounts.map(({ name, count }, index) => (
              <button
                className={`teacher-ledger-item${department === name ? ' is-selected' : ''}`}
                key={name}
                type="button"
                onClick={() => updateFilter('department', department === name ? '' : name)}
                aria-pressed={department === name}
              >
                <span className="teacher-ledger-item-label"><span className="teacher-ledger-item-number">{String(index + 1).padStart(2, '0')}</span>{name}</span>
                <span className="teacher-ledger-track" aria-hidden="true"><span style={{ width: `${Math.max(8, (count / largestDepartment) * 100)}%` }} /></span>
                <strong>{count}</strong>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="teachers-toolbar" role="search" aria-label="Filter teacher directory">
        <label className="teacher-search">
          <i className="ti ti-search" aria-hidden="true" />
          <input value={query} onChange={(event) => updateFilter('q', event.target.value)} aria-label="Search teachers" placeholder="Name, employee ID, email, or phone" />
          {query && <button type="button" onClick={() => updateFilter('q', '')} aria-label="Clear search">×</button>}
        </label>
        <label className="teacher-filter">
          <span>Department</span>
          <select value={department} aria-label="Filter by department" onChange={(event) => updateFilter('department', event.target.value)}>
            <option value="">All departments</option>
            {departments.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="teacher-filter">
          <span>Status</span>
          <select value={status} aria-label="Filter by status" onChange={(event) => updateFilter('status', event.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        {filtered && <button className="teacher-reset" type="button" onClick={() => setSearchParams({}, { replace: true })}>Reset filters</button>}
      </div>

      <div className="teacher-directory-meta">
        <span>{loading ? 'Updating directory…' : `${filteredTeachers.length} ${filteredTeachers.length === 1 ? 'teacher' : 'teachers'}${filtered ? ' match your filters' : ' shown'}`}</span>
        <span className="teacher-directory-meta-note"><i className="ti ti-list-details" aria-hidden="true" /> Select a record to view details</span>
      </div>
      {error ? (
        <div className="teacher-state teacher-error" role="alert">
          <i className="ti ti-alert-circle" aria-hidden="true" />
          <div><strong>Teacher directory could not be loaded</strong><p>{error}</p></div>
          <button type="button" className="teacher-secondary-button" onClick={() => setReload((value) => value + 1)}>Try again</button>
        </div>
      ) : loading ? (
        <div className="teacher-state" role="status"><i className="ti ti-loader-2 teacher-spin" aria-hidden="true" /> Loading the staff register…</div>
      ) : filteredTeachers.length === 0 ? (
        <div className="teacher-state teacher-empty">
          <span className="teacher-empty-mark"><i className="ti ti-users" aria-hidden="true" /></span>
          <strong>{filtered ? 'No teachers match these filters' : 'No teachers have been added yet'}</strong>
          <p>{filtered ? 'Try a different search or clear your filters.' : 'Add your first staff record to start the register.'}</p>
          {filtered ? <button type="button" className="teacher-secondary-button" onClick={() => setSearchParams({}, { replace: true })}>Clear filters</button> : <button type="button" className="teacher-primary-button" onClick={() => { setFormTeacher(null); setFormMode('create') }}><i className="ti ti-plus" aria-hidden="true" /> Add teacher</button>}
        </div>
      ) : (
        <>
          <div className="teacher-table-wrap">
            <table className="teacher-table">
              <thead><tr><th scope="col">Teacher</th><th scope="col">Department</th><th scope="col">Subjects</th><th scope="col">Contact</th><th scope="col">Status</th><th scope="col"><span className="teacher-visually-hidden">Actions</span></th></tr></thead>
              <tbody>{filteredTeachers.map((teacher, index) => {
                const subjects = listSubjects(teacher.subjects)
                return (
                  <tr key={teacher._id || teacher.empId} style={{ '--row-index': index }}>
                    <td>
                      <div className="teacher-identity">
                        <span className={`teacher-avatar teacher-avatar-tone-${index % 4}`} aria-hidden="true">{initials(teacher)}</span>
                        <div className="teacher-name-copy">
                          <button type="button" className="teacher-name-link" onClick={() => openProfile(teacher)}>{teacherName(teacher)}</button>
                          <span>{teacher.empId || 'ID not assigned'}</span>
                        </div>
                      </div>
                    </td>
                    <td>{teacher.department || <span className="teacher-muted">Not assigned</span>}</td>
                    <td><div className="teacher-subject-inline">{subjects.length ? <>{subjects.slice(0, 2).map((subject) => <span key={subject}>{subject}</span>)}{subjects.length > 2 && <small>+{subjects.length - 2}</small>}</> : <span className="teacher-muted">Not provided</span>}</div></td>
                    <td><div className="teacher-contact-cell"><a href={`mailto:${teacher.email}`}>{teacher.email || 'No email'}</a><span>{teacher.contact || 'No phone'}</span></div></td>
                    <td><span className={`teacher-status status-${statusClass(teacher.status)}`}>{teacher.status || 'Unknown'}</span></td>
                    <td><div className="teacher-row-actions"><button type="button" onClick={() => openProfile(teacher)}>View profile</button><button type="button" aria-label={`Edit ${teacherName(teacher)}`} onClick={() => { setFormTeacher(teacher); setFormMode('edit') }}><i className="ti ti-pencil" aria-hidden="true" /><span className="teacher-visually-hidden">Edit</span></button></div></td>
                  </tr>
                )
              })}</tbody>
            </table>
          </div>
          <div className="teacher-mobile-list">
            {filteredTeachers.map((teacher) => (
              <article className="teacher-mobile-card" key={teacher._id || teacher.empId}>
                <div className="teacher-mobile-card-top">
                  <span className="teacher-avatar" aria-hidden="true">{initials(teacher)}</span>
                  <div className="teacher-name-copy"><button className="teacher-name-link" type="button" onClick={() => openProfile(teacher)}>{teacherName(teacher)}</button><span>{teacher.empId || 'ID not assigned'}</span></div>
                  <span className={`teacher-status status-${statusClass(teacher.status)}`}>{teacher.status || 'Unknown'}</span>
                </div>
                <div className="teacher-mobile-card-details"><span>{teacher.department || 'Department not assigned'}</span><span>{teacher.email || teacher.contact || 'No contact details'}</span></div>
                <div className="teacher-mobile-card-bottom"><div className="teacher-subject-inline">{listSubjects(teacher.subjects).slice(0, 2).map((subject) => <span key={subject}>{subject}</span>)}</div><button type="button" onClick={() => openProfile(teacher)}>View profile <i className="ti ti-arrow-right" aria-hidden="true" /></button><button type="button" aria-label={`Edit ${teacherName(teacher)}`} onClick={() => { setFormTeacher(teacher); setFormMode('edit') }}><i className="ti ti-pencil" aria-hidden="true" /></button></div>
              </article>
            ))}
          </div>
          <footer className="teacher-directory-footer"><span>Showing {filteredTeachers.length} of {teachers.length} staff records</span><span>Directory data is limited to academic staff details</span></footer>
        </>
      )}
    </section>
  )
}

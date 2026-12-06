import { useEffect, useRef, useState } from 'react'
import { createStudent, fetchClasses, fetchStudentById, fetchStudents, promoteStudents, updateStudent } from './studentApi.js'

const PAGE_SIZE = 25

function formatName(student) {
  return [student.fname, student.lname].filter(Boolean).join(' ') || 'Unnamed student'
}

function getClassName(classValue) {
  if (!classValue || typeof classValue !== 'object') return 'Not assigned'
  return [classValue.name, classValue.section].filter(Boolean).join(' - ') || 'Not assigned'
}

function getClassId(classValue) {
  return typeof classValue === 'object' ? classValue?._id || '' : classValue || ''
}

function getStatusClass(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'unknown'
}

function getInitials(student) {
  return [student.fname, student.lname]
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || '?'
}

function formatDate(value) {
  if (!value) return 'Not provided'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Not provided' : new Intl.DateTimeFormat().format(date)
}

function StudentDetails({ student, loading, error, onBack, onRetry, onEdit }) {
  if (loading) {
    return (
      <div className="students-state" role="status">
        <i className="ti ti-loader-2 students-spinner" aria-hidden="true" />
        <span>Loading student profile...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="students-state students-error" role="alert">
        <i className="ti ti-alert-circle" aria-hidden="true" />
        <div>
          <strong>Student profile could not be loaded</strong>
          <p>{error}</p>
        </div>
        <button type="button" onClick={onRetry}>Try again</button>
        <button type="button" onClick={onBack}>Back to students</button>
      </div>
    )
  }

  if (!student) return null

  const emergencyContacts = Array.isArray(student.emergencyContacts) ? student.emergencyContacts : []
  const documents = Array.isArray(student.documents) ? student.documents : []

  return (
    <>
      <div className="students-profile-heading">
        <button className="students-back" type="button" onClick={onBack}>
          <i className="ti ti-arrow-left" aria-hidden="true" />
          Back to students
        </button>
        <div className="students-profile-identity">
          {student.photoUrl ? (
            <img className="student-avatar student-profile-photo" src={student.photoUrl} alt="" />
          ) : (
            <span className="student-avatar student-profile-avatar" aria-hidden="true">{getInitials(student)}</span>
          )}
          <div>
            <div className="students-eyebrow">STUDENT PROFILE</div>
            <h1>{formatName(student)}</h1>
            <p>{student.studentId || 'Student ID not assigned'} · Roll {student.roll || '—'}</p>
          </div>
          <button className="students-primary-button" type="button" onClick={onEdit}>
            <i className="ti ti-pencil" aria-hidden="true" />
            Edit student
          </button>
        </div>
        <div className="students-profile-status">
          <span className={`student-status status-${String(student.status || 'inactive').toLowerCase()}`}>{student.status || 'Unknown'}</span>
          <span className="student-status">{student.enrollmentStatus || 'Enrollment unknown'}</span>
        </div>
      </div>

      <div className="students-profile-grid">
        <section className="students-profile-card">
          <h2>Student information</h2>
          <dl>
            <div><dt>Class</dt><dd>{getClassName(student.classId)}</dd></div>
            <div><dt>Date of birth</dt><dd>{formatDate(student.dob)}</dd></div>
            <div><dt>Gender</dt><dd>{student.gender || 'Not provided'}</dd></div>
            <div><dt>Blood group</dt><dd>{student.blood || 'Not provided'}</dd></div>
            <div><dt>Admission date</dt><dd>{formatDate(student.admissionDate)}</dd></div>
          </dl>
        </section>

        <section className="students-profile-card">
          <h2>Contact information</h2>
          <dl>
            <div><dt>Parent / guardian</dt><dd>{student.parent || 'Not provided'}</dd></div>
            <div><dt>Phone</dt><dd>{student.contact || 'Not provided'}</dd></div>
            <div><dt>Email</dt><dd>{student.email || 'Not provided'}</dd></div>
            <div><dt>Address</dt><dd>{student.addr || 'Not provided'}</dd></div>
          </dl>
        </section>

        <section className="students-profile-card">
          <h2>Emergency contacts</h2>
          {emergencyContacts.length ? (
            <ul className="students-profile-list">
              {emergencyContacts.map((contact, index) => (
                <li key={`${contact.name || 'contact'}-${index}`}>
                  <strong>{contact.name || 'Unnamed contact'}</strong>
                  <span>{[contact.relationship, contact.phone, contact.email].filter(Boolean).join(' · ') || 'No additional details'}</span>
                </li>
              ))}
            </ul>
          ) : <p className="students-profile-muted">No emergency contacts added.</p>}
        </section>

        <section className="students-profile-card">
          <h2>Medical notes</h2>
          <dl>
            <div><dt>Allergies</dt><dd>{student.medical?.allergies || 'None recorded'}</dd></div>
            <div><dt>Conditions</dt><dd>{student.medical?.conditions || 'None recorded'}</dd></div>
            <div><dt>Notes</dt><dd>{student.medical?.notes || 'None recorded'}</dd></div>
          </dl>
        </section>

        <section className="students-profile-card">
          <h2>Documents</h2>
          {documents.length ? (
            <ul className="students-profile-list">
              {documents.map((document, index) => (
                <li key={`${document.title || 'document'}-${index}`}>
                  <strong>{document.title || 'Untitled document'}</strong>
                  <span>{document.type || 'Document'} · Added {formatDate(document.uploadedAt)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="students-profile-muted">No documents added.</p>}
        </section>
      </div>
    </>
  )
}

function toDateInput(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10)
}

function getInitialFormValues(student) {
  const values = {
    fname: student?.fname || '',
    lname: student?.lname || '',
    roll: student?.roll || '',
    studentId: student?.studentId || '',
    classId: typeof student?.classId === 'object' ? student.classId?._id || '' : student?.classId || '',
    status: student?.status || 'Active',
    enrollmentStatus: student?.enrollmentStatus || 'Pending',
    dob: toDateInput(student?.dob),
    admissionDate: toDateInput(student?.admissionDate),
    gender: student?.gender || '',
    parent: student?.parent || '',
    contact: student?.contact || '',
    email: student?.email || '',
    blood: student?.blood || '',
    addr: student?.addr || '',
    fee: student?.fee ?? '',
    allergies: student?.medical?.allergies || '',
    conditions: student?.medical?.conditions || '',
    medicalNotes: student?.medical?.notes || '',
  }
  return values
}

function StudentForm({ student, onCancel, onSaved }) {
  const isEditing = Boolean(student)
  const [values, setValues] = useState(() => getInitialFormValues(student))
  const [classes, setClasses] = useState([])
  const [classesLoading, setClassesLoading] = useState(true)
  const [classesError, setClassesError] = useState('')
  const [classReload, setClassReload] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    setClassesLoading(true)
    setClassesError('')

    fetchClasses({ signal: controller.signal })
      .then(setClasses)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setClassesError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setClassesLoading(false)
      })

    return () => controller.abort()
  }, [classReload])

  function updateValue(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')

    const payload = {
      fname: values.fname.trim(),
      lname: values.lname.trim(),
      roll: values.roll.trim(),
      classId: values.classId || null,
      status: values.status,
      enrollmentStatus: values.enrollmentStatus,
      medical: {
        allergies: values.allergies.trim(),
        conditions: values.conditions.trim(),
        notes: values.medicalNotes.trim(),
      },
    }

    const optionalFields = ['studentId', 'parent', 'contact', 'email', 'blood', 'addr', 'dob', 'admissionDate']
    for (const field of optionalFields) {
      const value = values[field].trim()
      if (value) payload[field] = value
    }
    if (values.gender) payload.gender = values.gender
    if (values.fee !== '') payload.fee = Number(values.fee)

    try {
      const savedStudent = isEditing
        ? await updateStudent(student._id, payload)
        : await createStudent(payload)
      onSaved(savedStudent)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  const currentClassId = values.classId
  const hasCurrentClass = classes.some((item) => item._id === currentClassId)

  return (
    <div className="students-form-page">
      <button className="students-back" type="button" onClick={onCancel}>
        <i className="ti ti-arrow-left" aria-hidden="true" />
        Cancel and go back
      </button>
      <div className="students-form-heading">
        <div className="students-eyebrow">{isEditing ? 'STUDENT RECORD' : 'NEW RECORD'}</div>
        <h1>{isEditing ? 'Edit student' : 'Add student'}</h1>
        <p>{isEditing ? `Update details for ${formatName(student)}.` : 'Enter the student details to add them to your school.'}</p>
      </div>

      <form className="students-form" onSubmit={handleSubmit}>
        <section className="students-form-section">
          <h2>Basic information</h2>
          <div className="students-form-grid">
            <label className="students-field">
              <span>First name <b>*</b></span>
              <input autoComplete="given-name" name="fname" value={values.fname} onChange={updateValue} required maxLength={100} />
            </label>
            <label className="students-field">
              <span>Last name <b>*</b></span>
              <input autoComplete="family-name" name="lname" value={values.lname} onChange={updateValue} required maxLength={100} />
            </label>
            <label className="students-field">
              <span>Roll number <b>*</b></span>
              <input name="roll" value={values.roll} onChange={updateValue} required maxLength={50} />
            </label>
            <label className="students-field">
              <span>Student ID</span>
              <input name="studentId" value={values.studentId} onChange={updateValue} maxLength={50} placeholder="Generated if left blank" />
            </label>
            <label className="students-field">
              <span>Class</span>
              <select name="classId" value={values.classId} onChange={updateValue}>
                <option value="">Not assigned</option>
                {currentClassId && !hasCurrentClass && (
                  <option value={currentClassId}>{getClassName(student?.classId)}</option>
                )}
                {classes.map((item) => (
                  <option key={item._id} value={item._id}>{getClassName(item)}</option>
                ))}
              </select>
              {classesLoading && <small>Loading classes...</small>}
              {classesError && (
                <span className="students-field-error" role="alert">
                  {classesError} <button type="button" onClick={() => setClassReload((value) => value + 1)}>Retry</button>
                </span>
              )}
            </label>
            <label className="students-field">
              <span>Date of birth</span>
              <input type="date" name="dob" value={values.dob} onChange={updateValue} />
            </label>
            <label className="students-field">
              <span>Gender</span>
              <select name="gender" value={values.gender} onChange={updateValue}>
                <option value="">Not specified</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </label>
            <label className="students-field">
              <span>Blood group</span>
              <input name="blood" value={values.blood} onChange={updateValue} maxLength={10} />
            </label>
          </div>
        </section>

        <section className="students-form-section">
          <h2>Enrollment</h2>
          <div className="students-form-grid">
            <label className="students-field">
              <span>Student status</span>
              <select name="status" value={values.status} onChange={updateValue}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Graduated">Graduated</option>
              </select>
            </label>
            <label className="students-field">
              <span>Enrollment status</span>
              <select name="enrollmentStatus" value={values.enrollmentStatus} onChange={updateValue}>
                <option value="Pending">Pending</option>
                <option value="Admitted">Admitted</option>
                <option value="Active">Active</option>
                <option value="Graduated">Graduated</option>
                <option value="Left">Left</option>
              </select>
            </label>
            <label className="students-field">
              <span>Admission date</span>
              <input type="date" name="admissionDate" value={values.admissionDate} onChange={updateValue} />
            </label>
            <label className="students-field">
              <span>Annual fee</span>
              <input type="number" name="fee" min="0" step="1" value={values.fee} onChange={updateValue} />
            </label>
          </div>
        </section>

        <section className="students-form-section">
          <h2>Parent / guardian</h2>
          <div className="students-form-grid">
            <label className="students-field">
              <span>Name</span>
              <input autoComplete="name" name="parent" value={values.parent} onChange={updateValue} maxLength={120} />
            </label>
            <label className="students-field">
              <span>Phone</span>
              <input type="tel" autoComplete="tel" name="contact" value={values.contact} onChange={updateValue} />
            </label>
            <label className="students-field">
              <span>Email</span>
              <input type="email" autoComplete="email" name="email" value={values.email} onChange={updateValue} />
            </label>
            <label className="students-field">
              <span>Address</span>
              <input autoComplete="street-address" name="addr" value={values.addr} onChange={updateValue} maxLength={500} />
            </label>
          </div>
        </section>

        <section className="students-form-section">
          <h2>Medical notes <span className="students-optional">(optional)</span></h2>
          <div className="students-form-grid">
            <label className="students-field">
              <span>Allergies</span>
              <input name="allergies" value={values.allergies} onChange={updateValue} maxLength={500} />
            </label>
            <label className="students-field">
              <span>Conditions</span>
              <input name="conditions" value={values.conditions} onChange={updateValue} maxLength={500} />
            </label>
            <label className="students-field students-field-wide">
              <span>Additional notes</span>
              <textarea name="medicalNotes" value={values.medicalNotes} onChange={updateValue} rows={3} maxLength={2000} />
            </label>
          </div>
        </section>

        {error && <div className="students-form-error" role="alert">{error}</div>}
        <div className="students-form-actions">
          <button className="students-secondary-button" type="button" onClick={onCancel} disabled={saving}>Cancel</button>
          <button className="students-primary-button" type="submit" disabled={saving}>
            {saving && <i className="ti ti-loader-2 students-spinner" aria-hidden="true" />}
            {saving ? 'Saving...' : isEditing ? 'Save changes' : 'Create student'}
          </button>
        </div>
      </form>
    </div>
  )
}

function PromotionDialog({ classes, initialSourceId, initialStudent, onClose, onSuccess }) {
  const individual = Boolean(initialStudent)
  const [fromClassId, setFromClassId] = useState(initialSourceId || '')
  const [toClassId, setToClassId] = useState('')
  const [students, setStudents] = useState([])
  const [selectedIds, setSelectedIds] = useState([])
  const [studentsLoading, setStudentsLoading] = useState(false)
  const [studentsError, setStudentsError] = useState('')
  const [rosterQuery, setRosterQuery] = useState('')
  const [reload, setReload] = useState(0)
  const [step, setStep] = useState('select')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [promotedCount, setPromotedCount] = useState(0)
  const dialogRef = useRef(null)
  const submittingRef = useRef(false)
  submittingRef.current = submitting

  useEffect(() => {
    dialogRef.current?.focus()
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !submittingRef.current) onClose()
      if (event.key === 'Tab') {
        const focusable = dialogRef.current?.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled)')
        if (!focusable?.length) {
          event.preventDefault()
          dialogRef.current?.focus()
          return
        }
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
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    if (!fromClassId) {
      setStudents([])
      setSelectedIds([])
      setStudentsLoading(false)
      setStudentsError('')
      return undefined
    }

    const controller = new AbortController()
    setStudentsLoading(true)
    setStudentsError('')
    setStudents([])
    setSelectedIds([])

    async function loadClassStudents() {
      try {
        const firstPage = await fetchStudents({ page: 1, limit: 200, classId: fromClassId, signal: controller.signal })
        const roster = [...firstPage.students]
        for (let pageNumber = 2; pageNumber <= firstPage.totalPages; pageNumber += 1) {
          const pageResult = await fetchStudents({ page: pageNumber, limit: 200, classId: fromClassId, signal: controller.signal })
          roster.push(...pageResult.students)
        }
        if (controller.signal.aborted) return
        setStudents(roster)
        if (individual) {
          const studentClassId = getClassId(initialStudent.classId)
          if (studentClassId === fromClassId && initialStudent.status !== 'Graduated') {
            setSelectedIds([initialStudent._id])
          }
        } else {
          setSelectedIds(roster.filter((student) => student.status === 'Active').map((student) => student._id))
        }
      } catch (requestError) {
        if (requestError.name !== 'AbortError' && !controller.signal.aborted) setStudentsError(requestError.message)
      } finally {
        if (!controller.signal.aborted) setStudentsLoading(false)
      }
    }

    loadClassStudents()
    return () => controller.abort()
  }, [fromClassId, reload])

  const sourceClass = classes.find((item) => (item._id || item.id) === fromClassId)
  const destinationClass = classes.find((item) => (item._id || item.id) === toClassId)
  const selectedStudents = students.filter((student) => selectedIds.includes(student._id))
  const eligibleCount = students.filter((student) => student.status !== 'Graduated').length
  const visibleStudents = students.filter((student) => (
    `${formatName(student)} ${student.roll || ''} ${student.status || ''}`.toLowerCase().includes(rosterQuery.trim().toLowerCase())
  ))

  function toggleStudent(student) {
    if (student.status === 'Graduated') return
    setSelectedIds((current) => current.includes(student._id)
      ? current.filter((id) => id !== student._id)
      : [...current, student._id])
  }

  async function confirmPromotion() {
    setSubmitting(true)
    setError('')
    try {
      const result = await promoteStudents({ fromClassId, toClassId, studentIds: selectedIds })
      const count = Number(result?.promotedCount ?? selectedIds.length)
      setPromotedCount(count)
      setStep('success')
      onSuccess(count)
    } catch (requestError) {
      setError(requestError.message)
      setStep('select')
      setReload((value) => value + 1)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="promotion-backdrop">
      <section
        className="promotion-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="promotion-title"
        tabIndex={-1}
        ref={dialogRef}
      >
        <header className="promotion-dialog-heading">
          <div>
            <div className="students-eyebrow">CLASS PLACEMENT</div>
            <h2 id="promotion-title">{step === 'success' ? 'Promotion complete' : individual ? 'Promote one student' : 'Promote students'}</h2>
            <p>{step === 'success' ? 'The selected student records now reflect their new class.' : 'Choose the source and destination, then review the exact records before applying.'}</p>
          </div>
          {step !== 'success' && <button className="promotion-close" type="button" onClick={onClose} aria-label="Close promotion" disabled={submitting}>×</button>}
        </header>

        {step === 'success' ? (
          <div className="promotion-success" role="status">
            <span className="promotion-success-mark" aria-hidden="true"><i className="ti ti-check" /></span>
            <strong>{promotedCount} {promotedCount === 1 ? 'student was' : 'students were'} promoted</strong>
            <p>{getClassName(sourceClass)} <span aria-hidden="true">→</span> {getClassName(destinationClass)}</p>
            <button className="students-primary-button" type="button" onClick={onClose}>Return to students</button>
          </div>
        ) : (
          <>
            <div className="promotion-route">
              <label className="students-field">
                <span>From class</span>
                <select aria-label="Promotion source class" value={fromClassId} disabled={step === 'review' || submitting} onChange={(event) => {
                  setFromClassId(event.target.value)
                  setError('')
                }}>
                  <option value="">Choose a source class</option>
                  {classes.map((item) => (
                    <option key={item._id || item.id} value={item._id || item.id}>{getClassName(item)}</option>
                  ))}
                </select>
              </label>
              <span className="promotion-route-arrow" aria-hidden="true"><i className="ti ti-arrow-right" /></span>
              <label className="students-field">
                <span>To class and section</span>
                <select aria-label="Promotion destination class" value={toClassId} disabled={step === 'review' || submitting} onChange={(event) => {
                  setToClassId(event.target.value)
                  setError('')
                }}>
                  <option value="">Choose a destination</option>
                  {classes.filter((item) => (item._id || item.id) !== fromClassId).map((item) => (
                    <option key={item._id || item.id} value={item._id || item.id}>{getClassName(item)}</option>
                  ))}
                </select>
              </label>
            </div>

            {individual && initialStudent.status === 'Graduated' && (
              <div className="promotion-notice promotion-warning" role="status">
                Graduated students are excluded from promotion because their school record is already marked complete.
              </div>
            )}
            {!individual && (
              <div className="promotion-selection-heading">
                <div>
                  <h3>Students to include</h3>
                  <p>Active students are selected by default. Inactive students require an explicit selection.</p>
                </div>
                {fromClassId && <span className="promotion-count">{selectedIds.length} selected</span>}
              </div>
            )}

            {studentsLoading ? (
              <div className="promotion-roster-state" role="status"><i className="ti ti-loader-2 students-spinner" aria-hidden="true" /> Loading the full source-class roster…</div>
            ) : studentsError ? (
              <div className="promotion-roster-state promotion-error" role="alert">
                <span>Could not load the source-class roster. {studentsError}</span>
                <button type="button" onClick={() => setReload((value) => value + 1)}>Retry</button>
              </div>
            ) : !fromClassId ? (
              <div className="promotion-roster-state">Choose a source class to load its students.</div>
            ) : students.length === 0 ? (
              <div className="promotion-roster-state">There are no students in this source class.</div>
            ) : eligibleCount === 0 ? (
              <div className="promotion-roster-state promotion-warning" role="status">
                This class has no eligible students. Graduated students cannot be promoted.
              </div>
            ) : individual ? (
              <div className="promotion-individual">
                <span className="student-avatar" aria-hidden="true">{getInitials(initialStudent)}</span>
                <div><strong>{formatName(initialStudent)}</strong><span>Roll {initialStudent.roll || '—'} · {initialStudent.status || 'Unknown'}</span></div>
                {selectedIds.includes(initialStudent._id) && <i className="ti ti-check" aria-label="Selected" />}
              </div>
            ) : (
              <div className="promotion-roster">
                <label className="promotion-search">
                  <i className="ti ti-search" aria-hidden="true" />
                  <input
                    aria-label="Search source-class students"
                    value={rosterQuery}
                    onChange={(event) => setRosterQuery(event.target.value)}
                    placeholder="Find a student by name or roll"
                    disabled={step === 'review' || submitting}
                  />
                </label>
                <div className="promotion-roster-list" aria-label="Source-class students">
                  {visibleStudents.map((student) => {
                    const graduated = student.status === 'Graduated'
                    return (
                      <label className={`promotion-student${graduated ? ' is-ineligible' : ''}`} key={student._id}>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(student._id)}
                          disabled={graduated || step === 'review' || submitting}
                          onChange={() => toggleStudent(student)}
                        />
                        <span className="promotion-student-copy">
                          <strong>{formatName(student)}</strong>
                          <span>Roll {student.roll || '—'} · <span className={`student-status status-${getStatusClass(student.status)}`}>{student.status || 'Unknown'}</span></span>
                        </span>
                        {graduated && <span className="promotion-ineligible-note">Graduated — excluded</span>}
                      </label>
                    )
                  })}
                  {visibleStudents.length === 0 && <p className="promotion-roster-empty">No students match this search.</p>}
                </div>
              </div>
            )}

            {error && <div className="promotion-error-message" role="alert">{error}</div>}
            {step === 'review' && (
              <section className="promotion-review" aria-labelledby="promotion-review-title">
                <div className="promotion-review-route">
                  <div><span>FROM</span><strong>{getClassName(sourceClass)}</strong></div>
                  <i className="ti ti-arrow-right" aria-hidden="true" />
                  <div><span>TO</span><strong>{getClassName(destinationClass)}</strong></div>
                </div>
                <h3 id="promotion-review-title">Review · {selectedStudents.length} {selectedStudents.length === 1 ? 'student' : 'students'}</h3>
                <ul className="promotion-review-list">
                  {selectedStudents.map((student) => (
                    <li key={student._id}><span>{formatName(student)}</span><span>Roll {student.roll || '—'} · {student.status}</span></li>
                  ))}
                </ul>
                <p>Only each student’s class assignment will change. Attendance and academic-year records are not changed or created.</p>
              </section>
            )}

            <footer className="promotion-actions">
              <button className="students-secondary-button" type="button" onClick={() => step === 'review' ? setStep('select') : onClose()} disabled={submitting}>
                {step === 'review' ? 'Back to selection' : 'Cancel'}
              </button>
              {step === 'review' ? (
                <button className="students-primary-button" type="button" onClick={confirmPromotion} disabled={submitting}>
                  {submitting ? <><i className="ti ti-loader-2 students-spinner" aria-hidden="true" /> Applying…</> : `Confirm and promote ${selectedStudents.length}`}
                </button>
              ) : (
                <button
                  className="students-primary-button"
                  type="button"
                  onClick={() => { setError(''); setStep('review') }}
                  disabled={!toClassId || toClassId === fromClassId || studentsLoading || Boolean(studentsError) || selectedIds.length === 0 || (individual && initialStudent.status === 'Graduated')}
                >
                  Review {selectedIds.length} {selectedIds.length === 1 ? 'student' : 'students'} <i className="ti ti-arrow-right" aria-hidden="true" />
                </button>
              )}
            </footer>
          </>
        )}
      </section>
    </div>
  )
}

function StudentsPage() {
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [status, setStatus] = useState('')
  const [classId, setClassId] = useState('')
  const [classes, setClasses] = useState([])
  const [classesLoading, setClassesLoading] = useState(true)
  const [classesError, setClassesError] = useState('')
  const [classReload, setClassReload] = useState(0)
  const [page, setPage] = useState(1)
  const [reload, setReload] = useState(0)
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [formMode, setFormMode] = useState('')
  const [studentDetails, setStudentDetails] = useState(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [detailsError, setDetailsError] = useState('')
  const [detailsReload, setDetailsReload] = useState(0)
  const [result, setResult] = useState({ students: [], total: 0, totalPages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [promotionRequest, setPromotionRequest] = useState(null)
  const [promotionMessage, setPromotionMessage] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 300)
    return () => window.clearTimeout(timer)
  }, [query])

  useEffect(() => {
    const controller = new AbortController()
    setClassesLoading(true)
    setClassesError('')

    fetchClasses({ signal: controller.signal })
      .then(setClasses)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setClassesError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setClassesLoading(false)
      })

    return () => controller.abort()
  }, [classReload])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')

    fetchStudents({ page, limit: PAGE_SIZE, query: debouncedQuery, status, classId, signal: controller.signal })
      .then((loadedResult) => {
        setResult(loadedResult)
        setPage((currentPage) => Math.min(currentPage, loadedResult.totalPages))
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [page, debouncedQuery, status, classId, reload])

  useEffect(() => {
    if (!selectedStudentId) return undefined

    const controller = new AbortController()
    setDetailsLoading(true)
    setDetailsError('')
    setStudentDetails(null)

    fetchStudentById(selectedStudentId, { signal: controller.signal })
      .then(setStudentDetails)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setDetailsError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailsLoading(false)
      })

    return () => controller.abort()
  }, [selectedStudentId, detailsReload])

  function updateQuery(value) {
    setQuery(value)
    setPage(1)
  }

  function updateStatus(value) {
    setStatus(value)
    setPage(1)
  }

  function updateClass(value) {
    setClassId(value)
    setPage(1)
  }

  function resetFilters() {
    setQuery('')
    setDebouncedQuery('')
    setStatus('')
    setClassId('')
    setPage(1)
  }

  function handleStudentSaved(savedStudent) {
    setFormMode('')
    setReload((value) => value + 1)
    if (selectedStudentId) {
      setStudentDetails(savedStudent)
      setDetailsReload((value) => value + 1)
    } else {
      setSelectedStudentId(savedStudent._id)
    }
  }

  const firstRecord = result.total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const lastRecord = Math.min(page * PAGE_SIZE, result.total)

  return (
    <section className="page on react-page students-page">
      {formMode === 'create' ? (
        <StudentForm
          onCancel={() => setFormMode('')}
          onSaved={handleStudentSaved}
        />
      ) : selectedStudentId ? (
        formMode === 'edit' && studentDetails ? (
          <StudentForm
            key={studentDetails._id}
            student={studentDetails}
            onCancel={() => setFormMode('')}
            onSaved={handleStudentSaved}
          />
        ) : (
        <StudentDetails
          student={studentDetails}
          loading={detailsLoading}
          error={detailsError}
          onBack={() => setSelectedStudentId('')}
          onRetry={() => setDetailsReload((value) => value + 1)}
          onEdit={() => setFormMode('edit')}
        />
        )
      ) : (
      <>
      <div className="students-heading">
        <div>
          <div className="students-eyebrow">ACADEMIC RECORDS</div>
          <h1>Students</h1>
          <p>{error ? 'Student directory' : `${result.total.toLocaleString()} students in your school`}</p>
        </div>
        <div className="students-heading-actions">
          <button
            className="students-secondary-button"
            type="button"
            onClick={() => { setPromotionMessage(''); setPromotionRequest({ sourceId: classId }) }}
            disabled={classesLoading || Boolean(classesError)}
          >
            <i className="ti ti-arrow-up-right" aria-hidden="true" />
            Promote students
          </button>
          <button className="students-secondary-button" type="button" onClick={() => setReload((value) => value + 1)} disabled={loading}>
            <i className={`ti ${loading ? 'ti-loader-2 students-spinner' : 'ti-refresh'}`} aria-hidden="true" />
            Refresh
          </button>
          <button className="students-primary-button" type="button" onClick={() => setFormMode('create')}>
            <i className="ti ti-plus" aria-hidden="true" />
            Add student
          </button>
        </div>
      </div>
      {promotionMessage && (
        <div className="promotion-page-success" role="status">
          <i className="ti ti-circle-check" aria-hidden="true" />
          {promotionMessage}
          <button type="button" aria-label="Dismiss promotion message" onClick={() => setPromotionMessage('')}>×</button>
        </div>
      )}

      <div className="students-toolbar" role="search" aria-label="Filter student directory">
        <label className="students-search">
          <i className="ti ti-search" aria-hidden="true" />
          <input
            aria-label="Search students"
            value={query}
            onChange={(event) => updateQuery(event.target.value)}
            placeholder="Name, roll, parent, or email"
          />
          {query && <button type="button" onClick={() => updateQuery('')} aria-label="Clear search">×</button>}
        </label>
        <label className="students-filter">
          <span>Class</span>
          <select aria-label="Filter by class" value={classId} onChange={(event) => updateClass(event.target.value)}>
            <option value="">All classes</option>
            {classes.map((item) => (
              <option key={item._id || item.id} value={item._id || item.id}>{getClassName(item)}</option>
            ))}
          </select>
        </label>
        <label className="students-filter">
          <span>Student status</span>
          <select aria-label="Filter by student status" value={status} onChange={(event) => updateStatus(event.target.value)}>
            <option value="">All statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Graduated">Graduated</option>
          </select>
        </label>
        {(query || status || classId) && (
          <button className="students-reset-button" type="button" onClick={resetFilters}>Reset filters</button>
        )}
      </div>
      {classesLoading ? (
        <p className="students-class-feedback" role="status">Loading classes…</p>
      ) : classesError ? (
        <div className="students-class-feedback students-class-error" role="alert">
          <span>Class filters are unavailable. {classesError}</span>
          <button type="button" onClick={() => setClassReload((value) => value + 1)}>Retry</button>
        </div>
      ) : null}

      {error ? (
        <div className="students-state students-error" role="alert">
          <i className="ti ti-alert-circle" aria-hidden="true" />
          <div>
            <strong>Students could not be loaded</strong>
            <p>{error}</p>
          </div>
          <button type="button" onClick={() => setReload((value) => value + 1)}>Try again</button>
        </div>
      ) : loading ? (
        <div className="students-state" role="status">
          <i className="ti ti-loader-2 students-spinner" aria-hidden="true" />
          <span>Loading students...</span>
        </div>
      ) : result.students.length === 0 ? (
        <div className="students-state students-empty">
          <i className="ti ti-users" aria-hidden="true" />
          <strong>{query || status || classId ? 'No matching students' : 'No students yet'}</strong>
          <p>{query || status || classId ? 'Try changing the search or filters.' : 'Students added to this school will appear here.'}</p>
        </div>
      ) : (
        <>
          <div className="students-table-wrap">
            <table className="students-table">
              <thead>
                <tr>
                  <th scope="col">Student</th>
                  <th scope="col">Roll</th>
                  <th scope="col">Class</th>
                  <th scope="col">Parent / guardian</th>
                  <th scope="col">Contact</th>
                  <th scope="col">Student status</th>
                  <th scope="col">Enrollment</th>
                  <th scope="col"><span className="students-visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {result.students.map((student) => (
                  <tr key={student._id || student.studentId}>
                    <td data-label="Student">
                      <div className="student-identity">
                        <span className="student-avatar" aria-hidden="true">{getInitials(student)}</span>
                        <span className="student-name-copy">
                          <button className="student-profile-link" type="button" onClick={() => setSelectedStudentId(student._id)}>
                            {formatName(student)}
                          </button>
                          <small>{student.studentId || student.email || 'Student record'}</small>
                        </span>
                      </div>
                    </td>
                    <td className="student-roll" data-label="Roll">{student.roll || '—'}</td>
                    <td data-label="Class">{getClassName(student.classId)}</td>
                    <td data-label="Parent / guardian">{student.parent || '—'}</td>
                    <td data-label="Contact">{student.contact || student.email || '—'}</td>
                    <td data-label="Student status"><span className={`student-status status-${getStatusClass(student.status)}`}>{student.status || 'Unknown'}</span></td>
                    <td data-label="Enrollment"><span className={`student-status enrollment-${getStatusClass(student.enrollmentStatus)}`}>{student.enrollmentStatus || 'Unknown'}</span></td>
                    <td className="students-row-action" data-label="">
                      <button
                        className="students-profile-action promotion-row-action"
                        type="button"
                        onClick={() => { setPromotionMessage(''); setPromotionRequest({ sourceId: getClassId(student.classId), student }) }}
                        disabled={student.status === 'Graduated' || !getClassId(student.classId)}
                        aria-label={student.status === 'Graduated' ? `${formatName(student)} is graduated and cannot be promoted` : `Promote ${formatName(student)}`}
                        title={student.status === 'Graduated' ? 'Graduated students cannot be promoted' : undefined}
                      >
                        Promote
                      </button>
                      <button className="students-profile-action" type="button" onClick={() => setSelectedStudentId(student._id)} aria-label={`View profile for ${formatName(student)}`}>
                        View profile <i className="ti ti-arrow-up-right" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="students-pagination">
            <span>Showing {firstRecord}–{lastRecord} of {result.total.toLocaleString()}</span>
            <div>
              <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1}>Previous</button>
              <span>Page {page} of {result.totalPages}</span>
              <button type="button" onClick={() => setPage((value) => Math.min(result.totalPages, value + 1))} disabled={page >= result.totalPages}>Next</button>
            </div>
          </div>
        </>
      )}
      </>
      )}
      {promotionRequest && (
        <PromotionDialog
          classes={classes}
          initialSourceId={promotionRequest.sourceId}
          initialStudent={promotionRequest.student}
          onClose={() => setPromotionRequest(null)}
          onSuccess={(count) => {
            setPromotionMessage(`${count} ${count === 1 ? 'student was' : 'students were'} promoted. The current search and filters are unchanged.`)
            setReload((value) => value + 1)
          }}
        />
      )}
    </section>
  )
}

export default StudentsPage
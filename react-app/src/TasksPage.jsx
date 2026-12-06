import { useEffect, useMemo, useState } from 'react'
import { fetchClasses } from './studentApi.js'
import { fetchTeachers } from './teacherApi.js'
import { fetchSubjectsForGrades } from './gradesApi.js'
import { createTask, fetchTasks, updateTaskStatus } from './tasksApi.js'

const MAX_FILES = 5
const MAX_FILE_SIZE = 10 * 1024 * 1024
const ACCEPTED_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'image/jpeg',
  'image/png',
])

function idOf(record) {
  return record?._id || record?.id || ''
}

function classLabel(classItem) {
  return [classItem?.name, classItem?.section ? `Section ${classItem.section}` : '']
    .filter(Boolean)
    .join(' · ')
}

function fileKey(file) {
  return `${file.name}-${file.size}-${file.lastModified}`
}

function formatFileSize(size) {
  return size < 1024 * 1024 ? `${Math.max(1, Math.round(size / 1024))} KB` : `${(size / (1024 * 1024)).toFixed(1)} MB`
}

function localDateToday() {
  const date = new Date()
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 10)
}

function dueDateLabel(value) {
  if (!value) return 'No due date'
  const datePart = String(value).slice(0, 10)
  const date = new Date(`${datePart}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? 'No due date'
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function availableStatusActions(status) {
  if (status === 'Draft') return [{ status: 'Scheduled', label: 'Schedule' }, { status: 'Published', label: 'Publish now' }]
  if (status === 'Scheduled') return [{ status: 'Draft', label: 'Return to draft' }, { status: 'Published', label: 'Publish now' }]
  if (status === 'Published') return [{ status: 'Closed', label: 'Close assignment' }]
  return []
}

export default function TasksPage({ user }) {
  const canManage = ['admin', 'teacher'].includes(String(user?.role || '').toLowerCase())
  const [classes, setClasses] = useState([])
  const [subjects, setSubjects] = useState([])
  const [teachers, setTeachers] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [retry, setRetry] = useState(0)
  const [values, setValues] = useState({
    title: '',
    instructions: '',
    classId: '',
    subjectId: '',
    teacherId: '',
    dueDate: '',
    points: '10',
  })
  const [files, setFiles] = useState([])
  const [fileError, setFileError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)
  const [savingStatus, setSavingStatus] = useState('')
  const [tasks, setTasks] = useState([])
  const [tasksLoading, setTasksLoading] = useState(true)
  const [tasksError, setTasksError] = useState('')
  const [tasksRetry, setTasksRetry] = useState(0)
  const [statusActionId, setStatusActionId] = useState('')
  const [statusActionError, setStatusActionError] = useState('')
  const [statusActionSuccess, setStatusActionSuccess] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError('')
    Promise.all([
      fetchClasses({ signal: controller.signal }),
      fetchSubjectsForGrades({ signal: controller.signal }),
      fetchTeachers({ signal: controller.signal }),
    ])
      .then(([classList, subjectList, teacherList]) => {
        if (controller.signal.aborted) return
        setClasses(classList)
        setSubjects(subjectList)
        setTeachers(teacherList)
      })
      .catch((error) => {
        if (!controller.signal.aborted && error.name !== 'AbortError') setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [retry])

  useEffect(() => {
    if (!canManage) {
      setTasksLoading(false)
      return undefined
    }
    const controller = new AbortController()
    setTasksLoading(true)
    setTasksError('')
    fetchTasks({ type: 'Assignment', signal: controller.signal })
      .then((taskList) => {
        if (!controller.signal.aborted) setTasks(taskList)
      })
      .catch((error) => {
        if (!controller.signal.aborted && error.name !== 'AbortError') setTasksError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setTasksLoading(false)
      })
    return () => controller.abort()
  }, [canManage, tasksRetry])

  const availableSubjects = useMemo(() => {
    if (!values.classId) return subjects
    return subjects.filter((subject) => {
      const relatedClasses = Array.isArray(subject.classIds) ? subject.classIds : []
      return relatedClasses.length === 0 || relatedClasses.some((classItem) => (
        String(typeof classItem === 'object' ? idOf(classItem) : classItem) === values.classId
      ))
    })
  }, [subjects, values.classId])

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
    setSubmitError('')
    setSuccess('')
  }

  function addFiles(fileList) {
    const selected = Array.from(fileList || [])
    const nextFiles = [...files]
    let issue = ''
    for (const file of selected) {
      if (!ACCEPTED_TYPES.has(file.type)) {
        issue = `${file.name} isn’t a supported file type. Use PDF, Word, text, JPG, or PNG.`
        continue
      }
      if (file.size > MAX_FILE_SIZE) {
        issue = `${file.name} is larger than the 10 MB limit.`
        continue
      }
      if (!nextFiles.some((existing) => fileKey(existing) === fileKey(file))) nextFiles.push(file)
    }
    if (nextFiles.length > MAX_FILES) {
      issue = `Choose no more than ${MAX_FILES} files.`
      setFiles(nextFiles.slice(0, MAX_FILES))
    } else {
      setFiles(nextFiles)
    }
    setFileError(issue)
  }

  function removeFile(key) {
    setFiles((current) => current.filter((file) => fileKey(file) !== key))
    setFileError('')
  }

  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const targetStatus = event.nativeEvent.submitter?.value || 'Published'
    setSubmitError('')
    setSuccess('')
    if (!values.title.trim() || !values.instructions.trim() || !values.classId || !values.subjectId || !values.teacherId || !values.dueDate || values.points === '') {
      setSubmitError('Complete every required field before creating the assignment.')
      return
    }
    if (values.dueDate < localDateToday()) {
      setSubmitError('Choose a due date that is today or later.')
      return
    }
    const points = Number(values.points)
    if (!Number.isFinite(points) || points < 0 || points > 10000) {
      setSubmitError('Points must be a number between 0 and 10,000.')
      return
    }
    if (fileError) {
      setSubmitError(fileError)
      return
    }

    const payload = new FormData()
    payload.append('title', values.title.trim())
    payload.append('instructions', values.instructions.trim())
    payload.append('classId', values.classId)
    payload.append('subjectId', values.subjectId)
    payload.append('teacherId', values.teacherId)
    payload.append('dueDate', values.dueDate)
    payload.append('points', String(points))
    payload.append('type', 'Assignment')
    payload.append('status', targetStatus)
    files.forEach((file) => payload.append('attachments', file))

    setSaving(true)
    setSavingStatus(targetStatus)
    try {
      const task = await createTask(payload)
      const stateLabel = targetStatus === 'Draft' ? 'saved as a draft' : targetStatus === 'Scheduled' ? 'scheduled' : 'published'
      setSuccess(`“${task.title || values.title.trim()}” was ${stateLabel}.`)
      setValues({ title: '', instructions: '', classId: '', subjectId: '', teacherId: '', dueDate: '', points: '10' })
      setFiles([])
      setFileError('')
      form.reset()
      setTasksRetry((count) => count + 1)
    } catch (error) {
      setSubmitError(error.message)
    } finally {
      setSaving(false)
      setSavingStatus('')
    }
  }

  async function changeStatus(task, status) {
    setStatusActionId(task._id)
    setStatusActionError('')
    setStatusActionSuccess('')
    try {
      const updatedTask = await updateTaskStatus(task._id, status)
      setTasks((current) => current.map((item) => item._id === updatedTask._id ? updatedTask : item))
      setStatusActionSuccess(`“${updatedTask.title || task.title}” is now ${status.toLowerCase()}.`)
    } catch (error) {
      setStatusActionError(error.message)
    } finally {
      setStatusActionId('')
      setTasksRetry((count) => count + 1)
    }
  }

  return (
    <section className="page on react-page tasks-page">
      <div className="tasks-heading">
        <div>
          <div className="tasks-eyebrow"><i className="ti ti-clipboard-check" aria-hidden="true" /> TEACHING WORKFLOW</div>
          <h1>Create assignment</h1>
          <p>Set the classwork, choose who it’s for, and share everything students need.</p>
        </div>
        <div className="tasks-heading-note">
          <span className="tasks-note-icon"><i className="ti ti-school" aria-hidden="true" /></span>
          <span><strong>One clear brief</strong><small>All the details in one place</small></span>
        </div>
      </div>

      {loading ? (
        <div className="tasks-state" role="status">
          <span className="tasks-spinner" aria-hidden="true" />
          <div><strong>Getting your school lists ready</strong><span>Loading classes, subjects, and teachers…</span></div>
        </div>
      ) : loadError ? (
        <div className="tasks-state tasks-state-error" role="alert">
          <i className="ti ti-alert-circle" aria-hidden="true" />
          <div><strong>Couldn’t load the assignment options</strong><span>{loadError}</span>
            <button type="button" className="tasks-retry" onClick={() => setRetry((count) => count + 1)}>Try again</button>
          </div>
        </div>
      ) : (
        <form className="assignment-form" onSubmit={submit} noValidate>
          <div className="assignment-form-main">
            <div className="assignment-section-heading">
              <span className="assignment-section-index">01</span>
              <div><h2>Assignment details</h2><p>Give students a clear title and instructions.</p></div>
              <span className="required-note"><span aria-hidden="true">*</span> Required</span>
            </div>

            <label className="assignment-field assignment-field-full">
              <span>Assignment title <b aria-hidden="true">*</b></span>
              <input
                autoComplete="off"
                maxLength={160}
                name="title"
                onChange={(event) => update('title', event.target.value)}
                placeholder="e.g. Fractions practice — Chapter 4"
                required
                value={values.title}
              />
              <small>Keep it short and easy to recognize.</small>
            </label>

            <label className="assignment-field assignment-field-full">
              <span>Instructions <b aria-hidden="true">*</b></span>
              <textarea
                maxLength={5000}
                name="instructions"
                onChange={(event) => update('instructions', event.target.value)}
                placeholder="Explain what students should do, how to submit their work, and anything they should remember."
                required
                rows={5}
                value={values.instructions}
              />
              <small>{values.instructions.length}/5,000 characters</small>
            </label>

            <div className="assignment-section-heading assignment-section-divider">
              <span className="assignment-section-index">02</span>
              <div><h2>Class &amp; teacher</h2><p>Choose the class, subject, and responsible teacher.</p></div>
            </div>

            <div className="assignment-field-grid">
              <label className="assignment-field">
                <span>Class / section <b aria-hidden="true">*</b></span>
                <select
                  name="classId"
                  onChange={(event) => {
                    setValues((current) => ({ ...current, classId: event.target.value, subjectId: '' }))
                    setSubmitError('')
                  }}
                  required
                  value={values.classId}
                >
                  <option value="">Select a class</option>
                  {classes.map((classItem) => <option key={idOf(classItem)} value={idOf(classItem)}>{classLabel(classItem)}</option>)}
                </select>
                {classes.length === 0 && <small>No classes are available for this school yet.</small>}
              </label>
              <label className="assignment-field">
                <span>Subject <b aria-hidden="true">*</b></span>
                <select
                  name="subjectId"
                  onChange={(event) => update('subjectId', event.target.value)}
                  required
                  value={values.subjectId}
                >
                  <option value="">Select a subject</option>
                  {availableSubjects.map((subject) => <option key={idOf(subject)} value={idOf(subject)}>{subject.name}{subject.code ? ` · ${subject.code}` : ''}</option>)}
                </select>
                {values.classId && availableSubjects.length === 0 && <small>No subjects are linked to this class.</small>}
              </label>
              <label className="assignment-field assignment-field-full">
                <span>Assigned teacher <b aria-hidden="true">*</b></span>
                <select
                  name="teacherId"
                  onChange={(event) => update('teacherId', event.target.value)}
                  required
                  value={values.teacherId}
                >
                  <option value="">Choose a teacher</option>
                  {teachers.map((teacher) => (
                    <option key={idOf(teacher)} value={idOf(teacher)}>
                      {[teacher.fname, teacher.lname].filter(Boolean).join(' ') || teacher.name || teacher.email}
                    </option>
                  ))}
                </select>
                {teachers.length === 0 && <small>No teachers are available for this school yet.</small>}
              </label>
            </div>

            <div className="assignment-section-heading assignment-section-divider">
              <span className="assignment-section-index">03</span>
              <div><h2>Deadline &amp; materials</h2><p>Set a due date and attach supporting resources.</p></div>
            </div>
            <div className="assignment-field-grid assignment-meta-grid">
              <label className="assignment-field">
                <span>Due date <b aria-hidden="true">*</b></span>
                <input
                  min={localDateToday()}
                  name="dueDate"
                  onChange={(event) => update('dueDate', event.target.value)}
                  required
                  type="date"
                  value={values.dueDate}
                />
              </label>
              <label className="assignment-field">
                <span>Points <b aria-hidden="true">*</b></span>
                <div className="points-input">
                  <input
                    max="10000"
                    min="0"
                    name="points"
                    onChange={(event) => update('points', event.target.value)}
                    required
                    step="1"
                    type="number"
                    value={values.points}
                  />
                  <span>pts</span>
                </div>
                <small>Use 0 for an ungraded practice task.</small>
              </label>
            </div>

            <div className="assignment-field assignment-field-full attachment-field">
              <span>Attachments <small className="optional-label">Optional</small></span>
              <label className="attachment-dropzone" htmlFor="task-attachments">
                <span className="attachment-icon"><i className="ti ti-paperclip" aria-hidden="true" /></span>
                <span className="attachment-copy"><strong>Choose files to attach</strong><small>PDF, Word, text, JPG, or PNG · Up to 5 files, 10 MB each</small></span>
                <span className="attachment-browse">Browse files</span>
                <input
                  accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png"
                  id="task-attachments"
                  multiple
                  onChange={(event) => {
                    addFiles(event.target.files)
                    event.target.value = ''
                  }}
                  type="file"
                />
              </label>
              {fileError && <p className="assignment-inline-error" role="alert">{fileError}</p>}
              {files.length > 0 && (
                <ul className="attachment-list" aria-label="Selected attachments">
                  {files.map((file) => (
                    <li key={fileKey(file)}>
                      <i className="ti ti-file-description" aria-hidden="true" />
                      <span className="attachment-file-name">{file.name}<small>{formatFileSize(file.size)}</small></span>
                      <button type="button" onClick={() => removeFile(fileKey(file))} aria-label={`Remove ${file.name}`}>
                        <i className="ti ti-x" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {submitError && <div className="assignment-feedback assignment-feedback-error" role="alert"><i className="ti ti-alert-circle" aria-hidden="true" />{submitError}</div>}
            {success && <div className="assignment-feedback assignment-feedback-success" role="status"><i className="ti ti-circle-check" aria-hidden="true" />{success}</div>}

            <div className="assignment-form-actions">
              <p><i className="ti ti-lock" aria-hidden="true" /> Only your school can access this assignment and its files.</p>
              <div className="assignment-submit-group">
                {[
                  { status: 'Draft', label: 'Save as draft' },
                  { status: 'Scheduled', label: 'Schedule' },
                  { status: 'Published', label: 'Publish now' },
                ].map(({ status, label }) => (
                  <button
                    key={status}
                    type="submit"
                    value={status}
                    className={`assignment-submit${status === 'Draft' ? ' assignment-submit-secondary' : ''}`}
                    disabled={saving || classes.length === 0 || subjects.length === 0 || teachers.length === 0}
                  >
                    {saving && savingStatus === status
                      ? <><span className="tasks-button-spinner" aria-hidden="true" /> Saving…</>
                      : label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <aside className="assignment-form-aside">
            <span className="assignment-aside-mark"><i className="ti ti-notebook" aria-hidden="true" /></span>
            <p className="assignment-aside-kicker">A thoughtful brief</p>
            <h2>Clear work starts with a clear plan.</h2>
            <p>Choose the right class and subject, then give students instructions they can return to as they work.</p>
            <div className="assignment-aside-rule" />
            <div className="assignment-aside-tip"><i className="ti ti-bulb" aria-hidden="true" /><span><strong>Helpful tip</strong>Attach a worksheet or reading guide so everything is ready in one place.</span></div>
          </aside>
        </form>
      )}

      {canManage && (
        <section className="task-management" aria-labelledby="task-management-title">
          <div className="task-management-heading">
            <div>
              <div className="tasks-eyebrow"><i className="ti ti-list-check" aria-hidden="true" /> ASSIGNMENT WORKFLOW</div>
              <h2 id="task-management-title">Manage assignments</h2>
              <p>Move each assignment through its valid publishing states.</p>
            </div>
            <button type="button" className="task-refresh" onClick={() => setTasksRetry((count) => count + 1)} disabled={tasksLoading}>
              <i className={`ti ${tasksLoading ? 'ti-loader-2' : 'ti-refresh'}`} aria-hidden="true" />
              Refresh
            </button>
          </div>

          {statusActionError && <div className="assignment-feedback assignment-feedback-error" role="alert">{statusActionError}</div>}
          {statusActionSuccess && <div className="assignment-feedback assignment-feedback-success" role="status">{statusActionSuccess}</div>}
          {tasksLoading ? (
            <div className="tasks-state" role="status">
              <span className="tasks-spinner" aria-hidden="true" />
              <div><strong>Loading assignments</strong><span>Checking the latest assignment states…</span></div>
            </div>
          ) : tasksError ? (
            <div className="tasks-state tasks-state-error" role="alert">
              <i className="ti ti-alert-circle" aria-hidden="true" />
              <div><strong>Couldn’t load assignments</strong><span>{tasksError}</span>
                <button type="button" className="tasks-retry" onClick={() => setTasksRetry((count) => count + 1)}>Try again</button>
              </div>
            </div>
          ) : tasks.length === 0 ? (
            <div className="task-list-empty">
              <i className="ti ti-clipboard-off" aria-hidden="true" />
              <strong>No assignments yet</strong>
              <span>Create an assignment above to start your class workflow.</span>
            </div>
          ) : (
            <div className="task-list-wrap">
              <table className="task-list">
                <thead><tr><th>Assignment</th><th>Class</th><th>Subject</th><th>Due date</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {tasks.map((task) => {
                    const className = classLabel(task.classId) || '—'
                    const subjectName = task.subjectId && typeof task.subjectId === 'object'
                      ? task.subjectId.name || task.subject || '—'
                      : task.subject || '—'
                    const actions = availableStatusActions(task.status)
                    return (
                      <tr key={task._id}>
                        <td data-label="Assignment"><strong>{task.title}</strong></td>
                        <td data-label="Class">{className}</td>
                        <td data-label="Subject">{subjectName}</td>
                        <td data-label="Due date">{dueDateLabel(task.dueDate)}</td>
                        <td data-label="Status"><span className={`task-status task-status-${String(task.status || 'unknown').toLowerCase()}`}>{task.status || 'Unknown'}</span></td>
                        <td data-label="Actions">
                          {actions.length ? (
                            <div className="task-row-actions">
                              {actions.map(({ status, label }) => (
                                <button
                                  key={status}
                                  type="button"
                                  disabled={Boolean(statusActionId)}
                                  onClick={() => changeStatus(task, status)}
                                >
                                  {statusActionId === task._id ? 'Updating…' : label}
                                </button>
                              ))}
                            </div>
                          ) : <span className="task-no-actions">No actions</span>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </section>
  )
}

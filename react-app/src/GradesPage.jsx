import { useEffect, useMemo, useRef, useState } from 'react'
import { fetchClasses, fetchStudents } from './studentApi.js'
import {
  fetchGradeAssessments,
  fetchHistoricGrades,
  fetchPublishedAssessments,
  fetchSubjectsForGrades,
  saveGradeAssessment,
  setGradeAssessmentPublished,
} from './gradesApi.js'

function idOf(record) {
  return String(record?._id || record?.id || '')
}

function studentName(student) {
  return [student?.fname, student?.lname].filter(Boolean).join(' ') || 'Unnamed student'
}

function className(classroom) {
  return [classroom?.name, classroom?.section ? `Section ${classroom.section}` : '']
    .filter(Boolean)
    .join(' · ')
}

function makeAssessmentKey() {
  return globalThis.crypto?.randomUUID?.()
    || `grade-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
}

function defaultAcademicYear() {
  const year = new Date().getFullYear()
  return `${year}–${year + 1}`
}

function percentage(marks, maxMarks) {
  const earned = Number(marks)
  const maximum = Number(maxMarks)
  return Number.isFinite(earned) && Number.isFinite(maximum) && maximum > 0
    ? `${((earned / maximum) * 100).toFixed(1)}%`
    : '—'
}

function csvCell(value) {
  const text = String(value ?? '')
  const safeText = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return `"${safeText.replaceAll('"', '""')}"`
}

function downloadCsv(rows, classLabel) {
  if (!rows.length) return
  const headers = ['Class', 'Subject', 'Assessment', 'Academic year', 'Term', 'Student', 'Roll', 'Marks earned', 'Maximum marks', 'Percentage']
  const content = [
    headers,
    ...rows.map((row) => [
      classLabel,
      row.subject,
      row.assessment,
      row.year,
      row.term,
      row.student,
      row.roll,
      row.marks,
      row.total,
      row.percentage,
    ]),
  ].map((row) => row.map(csvCell).join(',')).join('\r\n')
  const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'grades-results.csv'
  link.click()
  URL.revokeObjectURL(url)
}

function PublishedResultsPage() {
  const [assessments, setAssessments] = useState([])
  const [studentId, setStudentId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    fetchPublishedAssessments({ signal: controller.signal }).then((records) => {
      if (!controller.signal.aborted) setAssessments(records)
    }).catch((loadError) => {
      if (!controller.signal.aborted && loadError.name !== 'AbortError') setError(loadError.message)
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [retry])

  const students = useMemo(() => {
    const studentMap = new Map()
    assessments.forEach((assessment) => assessment.scores.forEach((score) => {
      const id = String(score.studentId?._id || score.studentId)
      if (id) studentMap.set(id, score.studentName || 'Student')
    }))
    return [...studentMap].map(([id, name]) => ({ id, name }))
  }, [assessments])

  useEffect(() => {
    setStudentId((current) => students.some((student) => student.id === current)
      ? current
      : students[0]?.id || '')
  }, [students])

  const rows = useMemo(() => assessments.flatMap((assessment) => assessment.scores
    .filter((score) => String(score.studentId?._id || score.studentId) === studentId)
    .map((score) => ({
      id: `${assessment.assessmentKey}-${studentId}`,
      title: assessment.title,
      type: assessment.type,
      subject: assessment.subject,
      year: assessment.year,
      term: assessment.term,
      marks: score.marks,
      total: assessment.maxMarks,
      percentage: percentage(score.marks, assessment.maxMarks),
      createdAt: assessment.createdAt,
    }))), [assessments, studentId])
  const student = students.find((item) => item.id === studentId)
  const totalMarks = rows.reduce((sum, row) => sum + Number(row.marks || 0), 0)
  const totalPossible = rows.reduce((sum, row) => sum + Number(row.total || 0), 0)

  return (
    <section className="page on react-page grades-page grades-family-page">
      <div className="grades-page-heading">
        <div>
          <span className="students-eyebrow">ACADEMIC RECORDS / FAMILY PORTAL</span>
          <h1>Grades &amp; Results</h1>
          <p>Only results published by your school are shown here.</p>
        </div>
      </div>
      {error && (
        <div className="grades-alert" role="alert">
          <i className="ti ti-alert-circle" aria-hidden="true" />
          <span>{error}</span>
          <button type="button" onClick={() => setRetry((value) => value + 1)}>Try again</button>
        </div>
      )}
      {loading ? (
        <div className="grades-state"><span className="grades-spinner" /> Loading published results…</div>
      ) : !students.length ? (
        <div className="grades-state grades-results-empty">
          <i className="ti ti-chart-bar" aria-hidden="true" />
          <strong>No published results yet</strong>
          <span>Published assessment results will appear here when they are shared by the school.</span>
        </div>
      ) : (
        <>
          {students.length > 1 && (
            <label className="grades-field grades-family-student">
              <span>Student</span>
              <select value={studentId} onChange={(event) => setStudentId(event.target.value)}>
                {students.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
          )}
          <section className="grades-results-panel grades-report-card" aria-labelledby="family-report-heading">
            <div className="grades-results-heading">
              <div>
                <span className="grades-report-kicker">STUDENT REPORT CARD</span>
                <h2 id="family-report-heading">{student?.name || 'Student results'}</h2>
                <p>Published assessment record · marks-weighted overall percentage</p>
              </div>
              <button type="button" className="grades-secondary-button grades-report-print" onClick={() => window.print()} disabled={!rows.length}>
                <i className="ti ti-printer" aria-hidden="true" /> Print report card
              </button>
            </div>
            <div className="grades-report-summary">
              <div><span>ASSESSMENTS</span><strong>{rows.length}</strong></div>
              <div><span>TOTAL MARKS</span><strong>{totalMarks} / {totalPossible}</strong></div>
              <div><span>OVERALL PERCENTAGE</span><strong>{totalPossible ? percentage(totalMarks, totalPossible) : '—'}</strong></div>
            </div>
            {!rows.length ? (
              <div className="grades-state">No published scores are available for this student yet.</div>
            ) : (
              <div className="grades-results-table-wrap">
                <table className="grades-results-table">
                  <thead><tr><th scope="col">Assessment</th><th scope="col">Subject</th><th scope="col">Year / term</th><th scope="col">Marks</th><th scope="col">Percentage</th></tr></thead>
                  <tbody>{rows.map((row) => (
                    <tr key={row.id}>
                      <td><strong>{row.title}</strong><span className="grades-report-subline">{row.type}</span></td>
                      <td>{row.subject}</td>
                      <td>{row.year} · {row.term}</td>
                      <td><strong>{row.marks}</strong><span className="grades-total"> / {row.total}</span></td>
                      <td><span className="grades-percent">{row.percentage}</span></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </section>
  )
}

export default function GradesPage({ user }) {
  const staff = ['admin', 'teacher'].includes(String(user?.role || '').toLowerCase())
  const [classes, setClasses] = useState([])
  const [allSubjects, setAllSubjects] = useState([])
  const [classId, setClassId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [year, setYear] = useState(defaultAcademicYear)
  const [term, setTerm] = useState('Term 1')
  const [title, setTitle] = useState('')
  const [type, setType] = useState('Quiz')
  const [maxMarks, setMaxMarks] = useState('100')
  const [assessmentKey, setAssessmentKey] = useState(makeAssessmentKey)
  const [students, setStudents] = useState([])
  const [assessments, setAssessments] = useState([])
  const [historicGrades, setHistoricGrades] = useState([])
  const [selectedKey, setSelectedKey] = useState('')
  const [reportStudentId, setReportStudentId] = useState('')
  const [scores, setScores] = useState({})
  const [search, setSearch] = useState('')
  const [loadingSetup, setLoadingSetup] = useState(true)
  const [loadingRoster, setLoadingRoster] = useState(false)
  const [loadingResults, setLoadingResults] = useState(false)
  const [saving, setSaving] = useState(false)
  const [setupError, setSetupError] = useState('')
  const [rosterError, setRosterError] = useState('')
  const [resultsError, setResultsError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [publicationError, setPublicationError] = useState('')
  const [notice, setNotice] = useState('')
  const [publishingKey, setPublishingKey] = useState('')
  const [retry, setRetry] = useState(0)
  const [rosterRetry, setRosterRetry] = useState(0)
  const [resultsRetry, setResultsRetry] = useState(0)
  const loadedAssessmentKey = useRef('')

  const subjects = useMemo(() => allSubjects.filter((subject) => {
    const linkedClasses = Array.isArray(subject.classIds) ? subject.classIds : []
    return !linkedClasses.length || linkedClasses.some((linked) => idOf(linked) === classId)
  }), [allSubjects, classId])
  const classroom = classes.find((item) => idOf(item) === classId)
  const subject = subjects.find((item) => idOf(item) === subjectId)
  const activeAssessment = assessments.find((item) => item.assessmentKey === selectedKey)

  useEffect(() => {
    if (!staff) return undefined
    const controller = new AbortController()
    setLoadingSetup(true)
    setSetupError('')
    Promise.all([
      fetchClasses({ signal: controller.signal }),
      fetchSubjectsForGrades({ signal: controller.signal }),
    ]).then(([classRecords, subjectRecords]) => {
      if (controller.signal.aborted) return
      setClasses(classRecords)
      setAllSubjects(subjectRecords)
      const currentClassId = classId || idOf(classRecords[0])
      const compatibleSubjects = subjectRecords.filter((item) => {
        const linked = Array.isArray(item.classIds) ? item.classIds : []
        return !linked.length || linked.some((linkedClass) => idOf(linkedClass) === currentClassId)
      })
      setClassId(currentClassId)
      setSubjectId((current) => compatibleSubjects.some((item) => idOf(item) === current)
        ? current
        : idOf(compatibleSubjects[0]))
    }).catch((error) => {
      if (!controller.signal.aborted && error.name !== 'AbortError') setSetupError(error.message)
    }).finally(() => {
      if (!controller.signal.aborted) setLoadingSetup(false)
    })
    return () => controller.abort()
  }, [staff, retry])

  useEffect(() => {
    if (!staff || !classId) {
      setStudents([])
      setRosterError('')
      setLoadingRoster(false)
      return undefined
    }
    const controller = new AbortController()
    setLoadingRoster(true)
    setRosterError('')
    async function loadRoster() {
      try {
        const firstPage = await fetchStudents({ page: 1, limit: 200, classId, signal: controller.signal })
        const records = [...firstPage.students]
        for (let page = 2; page <= firstPage.totalPages; page += 1) {
          const result = await fetchStudents({ page, limit: 200, classId, signal: controller.signal })
          records.push(...result.students)
        }
        if (!controller.signal.aborted) setStudents(records.sort((a, b) => String(a.roll || '').localeCompare(String(b.roll || ''), undefined, { numeric: true })))
      } catch (error) {
        if (!controller.signal.aborted && error.name !== 'AbortError') setRosterError(error.message)
      } finally {
        if (!controller.signal.aborted) setLoadingRoster(false)
      }
    }
    loadRoster()
    return () => controller.abort()
  }, [staff, classId, rosterRetry])

  useEffect(() => {
    if (!staff || !classId) {
      setAssessments([])
      setHistoricGrades([])
      setResultsError('')
      setLoadingResults(false)
      return undefined
    }
    const controller = new AbortController()
    setLoadingResults(true)
    setResultsError('')
    Promise.all([
      fetchGradeAssessments({ classId, subjectId, signal: controller.signal }),
      fetchHistoricGrades({ classId, signal: controller.signal }),
    ]).then(([assessmentRows, historicRows]) => {
      if (controller.signal.aborted) return
      setAssessments(assessmentRows)
      setHistoricGrades(historicRows)
      setSelectedKey((current) => assessmentRows.some((item) => item.assessmentKey === current) ? current : '')
    }).catch((error) => {
      if (!controller.signal.aborted && error.name !== 'AbortError') setResultsError(error.message)
    }).finally(() => {
      if (!controller.signal.aborted) setLoadingResults(false)
    })
    return () => controller.abort()
  }, [staff, classId, subjectId, resultsRetry])

  useEffect(() => {
    if (!activeAssessment) {
      loadedAssessmentKey.current = ''
      return
    }
    if (loadedAssessmentKey.current === activeAssessment.assessmentKey) return
    loadedAssessmentKey.current = activeAssessment.assessmentKey
    setTitle(activeAssessment.title)
    setType(activeAssessment.type)
    setYear(activeAssessment.year)
    setTerm(activeAssessment.term)
    setMaxMarks(String(activeAssessment.maxMarks))
    setScores(Object.fromEntries(activeAssessment.scores.map((score) => [String(score.studentId), String(score.marks)])))
    setAssessmentKey(activeAssessment.assessmentKey)
    setSaveError('')
    setNotice(`Loaded “${activeAssessment.title}” for editing. Saving will update this assessment.`)
  }, [activeAssessment])

  const visibleStudents = useMemo(() => {
    const needle = search.trim().toLowerCase()
    if (!needle) return students
    return students.filter((student) => `${studentName(student)} ${student.roll || ''}`.toLowerCase().includes(needle))
  }, [students, search])

  useEffect(() => {
    setReportStudentId((current) => students.some((student) => idOf(student) === current)
      ? current
      : idOf(students[0]))
  }, [students])

  const parsedMax = Number(maxMarks)
  const scoredCount = students.filter((student) => String(scores[idOf(student)] ?? '').trim() !== '').length
  const enteredScores = students
    .map((student) => Number(scores[idOf(student)]))
    .filter((marks, index) => String(scores[idOf(students[index])] ?? '').trim() !== ''
      && Number.isFinite(marks) && marks >= 0 && marks <= parsedMax)
  const classAverage = enteredScores.length && parsedMax > 0
    ? `${(enteredScores.reduce((sum, marks) => sum + (marks / parsedMax) * 100, 0) / enteredScores.length).toFixed(1)}%`
    : '—'

  const studentMap = useMemo(() => new Map(students.map((student) => [idOf(student), student])), [students])
  const reportRows = useMemo(() => {
    const rows = []
    assessments.forEach((assessment) => {
      if (subjectId && idOf(assessment.subjectId) !== subjectId) return
      if (year && assessment.year !== year) return
      if (term && assessment.term !== term) return
      assessment.scores.forEach((score) => {
        const studentId = idOf(score.studentId) || String(score.studentId)
        const student = studentMap.get(studentId)
        const name = student ? studentName(student) : score.studentName
        if (!name) return
        rows.push({
          id: `${assessment.assessmentKey}-${score.studentId}`,
          student: name,
          roll: student?.roll || score.roll || '—',
          subject: assessment.subject,
          assessment: assessment.title,
          year: assessment.year,
          term: assessment.term,
          published: Boolean(assessment.isPublished),
          marks: score.marks,
          total: assessment.maxMarks,
          percentage: percentage(score.marks, assessment.maxMarks),
          createdAt: assessment.createdAt,
        })
      })
    })
    historicGrades.forEach((grade) => {
      const student = studentMap.get(String(grade.studentId?._id || grade.studentId))
      if (!student) return
      if (subject && String(grade.subject || '').toLowerCase() !== String(subject.name || '').toLowerCase()) return
      const created = grade.createdAt ? new Date(grade.createdAt) : null
      const gradeYear = created && !Number.isNaN(created.getTime()) ? String(created.getFullYear()) : '—'
      if (year && gradeYear !== year && !gradeYear.startsWith(year.slice(0, 4))) return
      rows.push({
        id: `historic-${grade._id}`,
        student: studentName(student),
        roll: student.roll || '—',
        subject: grade.subject || '—',
        assessment: grade.type || 'Historical grade',
        year: gradeYear,
        term: '—',
        published: false,
        marks: grade.marks,
        total: grade.total,
        percentage: percentage(grade.marks, grade.total),
        createdAt: grade.createdAt,
      })
    })
    return rows.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
  }, [assessments, historicGrades, studentMap, subjectId, subject, year, term])

  const filteredReportRows = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return needle
      ? reportRows.filter((row) => `${row.student} ${row.roll} ${row.assessment}`.toLowerCase().includes(needle))
      : reportRows
  }, [reportRows, search])

  const reportCardRows = useMemo(() => {
    if (!reportStudentId) return []
    return assessments.flatMap((assessment) => {
      if (!assessment.isPublished
        || (subjectId && idOf(assessment.subjectId) !== subjectId)
        || (year && assessment.year !== year)
        || (term && assessment.term !== term)) return []
      const score = assessment.scores.find((item) => String(item.studentId?._id || item.studentId) === reportStudentId)
      if (!score) return []
      return [{
        id: `${assessment.assessmentKey}-${reportStudentId}`,
        assessment: assessment.title,
        type: assessment.type,
        subject: assessment.subject,
        year: assessment.year,
        term: assessment.term,
        marks: score.marks,
        total: assessment.maxMarks,
        percentage: percentage(score.marks, assessment.maxMarks),
      }]
    })
  }, [assessments, reportStudentId, subjectId, year, term])
  const reportTotalMarks = reportCardRows.reduce((sum, row) => sum + Number(row.marks || 0), 0)
  const reportTotalPossible = reportCardRows.reduce((sum, row) => sum + Number(row.total || 0), 0)

  function selectClass(value) {
    setClassId(value)
    const firstSubject = allSubjects.find((item) => {
      const linked = Array.isArray(item.classIds) ? item.classIds : []
      return !linked.length || linked.some((classItem) => idOf(classItem) === value)
    })
    setSubjectId(idOf(firstSubject))
    setSelectedKey('')
    setScores({})
    setAssessmentKey(makeAssessmentKey())
    setNotice('')
  }

  function selectSubject(value) {
    setSubjectId(value)
    setSelectedKey('')
    setScores({})
    setAssessmentKey(makeAssessmentKey())
    setNotice('')
  }

  function startNewAssessment() {
    setSelectedKey('')
    setScores({})
    setTitle('')
    setType('Quiz')
    setMaxMarks('100')
    setAssessmentKey(makeAssessmentKey())
    setSaveError('')
    setNotice('New assessment draft. Blank scores will remain unrecorded.')
  }

  function changeScore(studentId, value) {
    setScores((current) => ({ ...current, [studentId]: value }))
    setSaveError('')
    setNotice('')
  }

  function scoreError(value) {
    if (String(value).trim() === '') return ''
    const score = Number(value)
    if (!Number.isFinite(score)) return 'Enter a number.'
    if (score < 0) return 'Score cannot be below 0.'
    if (score > parsedMax) return `Score must be ${parsedMax} or less.`
    return ''
  }

  async function handleSave(event) {
    event.preventDefault()
    setSaveError('')
    setNotice('')
    if (!classId || !subjectId) {
      setSaveError('Choose a class and subject before saving.')
      return
    }
    if (!title.trim()) {
      setSaveError('Enter an assessment title.')
      return
    }
    if (!type.trim() || !year.trim() || !term.trim()) {
      setSaveError('Complete the assessment type, academic year, and term.')
      return
    }
    if (!Number.isFinite(parsedMax) || parsedMax <= 0) {
      setSaveError('Maximum marks must be greater than zero.')
      return
    }
    const invalidStudent = students.find((student) => scoreError(scores[idOf(student)]) !== '')
    if (invalidStudent) {
      setSaveError(`${studentName(invalidStudent)}: ${scoreError(scores[idOf(invalidStudent)])}`)
      return
    }
    const payload = {
      assessmentKey,
      classId,
      subjectId,
      title: title.trim(),
      type: type.trim(),
      year: year.trim(),
      term: term.trim(),
      maxMarks: parsedMax,
      scores: students
        .filter((student) => String(scores[idOf(student)] ?? '').trim() !== '')
        .map((student) => ({ studentId: idOf(student), marks: Number(scores[idOf(student)]) })),
    }
    setSaving(true)
    try {
      const saved = await saveGradeAssessment(payload)
      setSelectedKey(saved.assessmentKey)
      setAssessments((current) => [saved, ...current.filter((item) => item.assessmentKey !== saved.assessmentKey)])
      setNotice(`Saved “${saved.title}” — ${payload.scores.length} of ${students.length} scores recorded.`)
    } catch (error) {
      setSaveError(error.message || 'Assessment could not be saved. Your entered scores are still here; retry when ready.')
    } finally {
      setSaving(false)
    }
  }

  async function togglePublication(assessment) {
    setPublicationError('')
    setPublishingKey(assessment.assessmentKey)
    try {
      const updated = await setGradeAssessmentPublished(assessment.assessmentKey, !assessment.isPublished)
      setAssessments((current) => current.map((item) => item.assessmentKey === updated.assessmentKey ? updated : item))
      setNotice(updated.isPublished ? 'Results published to linked parent and student accounts.' : 'Results are no longer visible to families.')
    } catch (error) {
      setPublicationError(error.message || 'The publication status could not be updated.')
    } finally {
      setPublishingKey('')
    }
  }

  function printReportCard() {
    const page = document.querySelector('.grades-page')
    page?.classList.add('is-printing-report-card')
    window.addEventListener('afterprint', () => page?.classList.remove('is-printing-report-card'), { once: true })
    window.print()
  }

  if (!staff) return <PublishedResultsPage />

  const setupDisabled = loadingSetup || !classId || !subjectId || !students.length || loadingRoster
  const hasInvalidScore = students.some((student) => scoreError(scores[idOf(student)]) !== '')

  return (
    <section className="page on react-page grades-page">
      <div className="grades-page-heading">
        <div>
          <span className="students-eyebrow">ACADEMIC RECORDS / STAFF WORKSPACE</span>
          <h1>Grades &amp; Results</h1>
          <p>Record assessment scores with a clear audit of what is entered and what remains.</p>
        </div>
        <button className="students-primary-button grades-new-button" type="button" onClick={startNewAssessment}>
          <i className="ti ti-plus" aria-hidden="true" />
          New assessment
        </button>
      </div>

      {setupError && (
        <div className="grades-alert" role="alert">
          <i className="ti ti-alert-circle" aria-hidden="true" />
          <span>{setupError}</span>
          <button type="button" onClick={() => setRetry((value) => value + 1)}>Try again</button>
        </div>
      )}
      {rosterError && (
        <div className="grades-alert" role="alert">
          <i className="ti ti-alert-circle" aria-hidden="true" />
          <span>{rosterError}</span>
          <button type="button" onClick={() => setRosterRetry((value) => value + 1)}>Retry roster</button>
        </div>
      )}

      <section className="grades-context-panel" aria-labelledby="grades-context-heading">
        <div className="grades-section-heading">
          <div>
            <span className="grades-step">01</span>
            <div>
              <h2 id="grades-context-heading">Assessment context</h2>
              <p>Select the class and subject before entering marks.</p>
            </div>
          </div>
          <label className="grades-load-select">
            <span>Continue a saved assessment</span>
            <select value={selectedKey} onChange={(event) => {
              setSelectedKey(event.target.value)
              if (!event.target.value) startNewAssessment()
            }} disabled={loadingResults || !assessments.length} aria-label="Continue a saved assessment">
              <option value="">New assessment draft</option>
              {assessments.map((item) => (
                <option key={item.assessmentKey} value={item.assessmentKey}>
                  {item.title} · {item.type} · {item.scores.length} recorded
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grades-context-grid">
          <label className="grades-field">
            <span>Class</span>
            <select value={classId} onChange={(event) => selectClass(event.target.value)} disabled={loadingSetup}>
              <option value="">{loadingSetup ? 'Loading classes…' : 'Select class'}</option>
              {classes.map((item) => <option key={idOf(item)} value={idOf(item)}>{className(item)}</option>)}
            </select>
          </label>
          <label className="grades-field">
            <span>Subject</span>
            <select value={subjectId} onChange={(event) => selectSubject(event.target.value)} disabled={loadingSetup || !subjects.length}>
              <option value="">{subjects.length ? 'Select subject' : 'No subjects for this class'}</option>
              {subjects.map((item) => <option key={idOf(item)} value={idOf(item)}>{item.name}</option>)}
            </select>
          </label>
          <label className="grades-field">
            <span>Academic year</span>
            <input value={year} onChange={(event) => { setYear(event.target.value); setSelectedKey('') }} maxLength={30} placeholder="e.g. 2026–2027" />
          </label>
          <label className="grades-field">
            <span>Term</span>
            <input value={term} onChange={(event) => { setTerm(event.target.value); setSelectedKey('') }} maxLength={40} placeholder="e.g. Term 1" />
          </label>
        </div>

        {!loadingSetup && !setupError && !classes.length && (
          <p className="grades-inline-empty">No classes are available in this school yet. Create a class to start a gradebook.</p>
        )}
        {!loadingSetup && classId && !subjects.length && (
          <p className="grades-inline-empty">No subject is assigned to this class. Add or assign a subject before recording results.</p>
        )}
      </section>

      <div className="grades-workspace-grid">
        <form className="grades-entry-panel" onSubmit={handleSave}>
          <div className="grades-section-heading grades-entry-heading">
            <div>
              <span className="grades-step">02</span>
              <div>
                <h2>{selectedKey ? 'Edit assessment' : 'Enter scores'}</h2>
                <p>{classroom ? className(classroom) : 'Choose a class'}{subject ? ` · ${subject.name}` : ''}</p>
              </div>
            </div>
            <div className="grades-assessment-actions">
              <span className={`grades-edit-state${selectedKey ? ' is-editing' : ''}`}>
                {activeAssessment?.isPublished ? 'Published' : selectedKey ? 'Draft saved' : 'Draft'}
              </span>
              {activeAssessment && (
                <button
                  type="button"
                  className="grades-secondary-button grades-publish-button"
                  onClick={() => togglePublication(activeAssessment)}
                  disabled={saving || Boolean(publishingKey)}
                >
                  {publishingKey === activeAssessment.assessmentKey
                    ? 'Updating…'
                    : activeAssessment.isPublished ? 'Unpublish' : 'Publish results'}
                </button>
              )}
            </div>
          </div>

          <div className="grades-assessment-fields">
            <label className="grades-field grades-title-field">
              <span>Assessment title</span>
              <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} placeholder="e.g. Chapter 4 quiz" required />
            </label>
            <label className="grades-field">
              <span>Type</span>
              <select value={type} onChange={(event) => setType(event.target.value)}>
                <option>Quiz</option>
                <option>Assignment</option>
                <option>Classwork</option>
                <option>Exam</option>
                <option>Project</option>
                <option>Other</option>
              </select>
            </label>
            <label className="grades-field">
              <span>Maximum marks</span>
              <input value={maxMarks} onChange={(event) => { setMaxMarks(event.target.value); setSaveError('') }} type="number" min="0.01" step="any" inputMode="decimal" required />
            </label>
          </div>

          <div className="grades-completion" aria-live="polite">
            <div className="grades-completion-copy">
              <div>
                <span>SCORES ENTERED</span>
                <strong>{scoredCount}<small> / {students.length} entered</small></strong>
              </div>
              <div className="grades-average">
                <span>CLASS AVERAGE</span>
                <strong>{classAverage}</strong>
              </div>
            </div>
            <div
              className="grades-progress-track"
              role="progressbar"
              aria-label="Assessment scores entered"
              aria-valuemin="0"
              aria-valuemax={students.length}
              aria-valuenow={scoredCount}
            >
              <span style={{ width: `${students.length ? Math.min((scoredCount / students.length) * 100, 100) : 0}%` }} />
            </div>
            <p>{students.length - scoredCount} students have no score entered. Blank scores remain unrecorded, not zero.</p>
          </div>

          <div className="grades-roster-toolbar">
            <div>
              <h3>Class roster</h3>
              <span>{loadingRoster ? 'Loading roster…' : `${students.length} students`}</span>
            </div>
            <label className="grades-search">
              <i className="ti ti-search" aria-hidden="true" />
              <input aria-label="Search roster by student or roll number" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find student" />
            </label>
          </div>

          <div className="grades-roster">
            {loadingRoster ? (
              <div className="grades-state"><span className="grades-spinner" /> Loading class roster…</div>
            ) : rosterError ? (
              <div className="grades-state grades-state-error" role="alert">{rosterError}</div>
            ) : !students.length ? (
              <div className="grades-state">
                <i className="ti ti-users" aria-hidden="true" />
                <strong>{classId ? 'No students in this class yet' : 'Choose a class to load its roster'}</strong>
                <span>Scores can be entered when students are assigned to this class.</span>
              </div>
            ) : !visibleStudents.length ? (
              <div className="grades-state">No students match “{search}”.</div>
            ) : (
              <table className="grades-roster-table">
                <thead>
                  <tr><th scope="col">Student</th><th scope="col">Score / {Number.isFinite(parsedMax) ? parsedMax : '—'}</th><th scope="col">Percent</th></tr>
                </thead>
                <tbody>
                  {visibleStudents.map((student, index) => {
                    const studentId = idOf(student)
                    const value = scores[studentId] ?? ''
                    const error = scoreError(value)
                    return (
                      <tr key={studentId}>
                        <td>
                          <span className="grades-student-roll">{student.roll || '—'}</span>
                          <strong>{studentName(student)}</strong>
                        </td>
                        <td>
                          <label className="grades-score-control">
                            <span className="sr-only">Score for {studentName(student)} ({student.roll || 'no roll'})</span>
                            <input
                              autoComplete="off"
                              aria-invalid={Boolean(error)}
                              aria-describedby={error ? `score-error-${studentId}` : undefined}
                              inputMode="decimal"
                              name={`score-${studentId}`}
                              onChange={(event) => changeScore(studentId, event.target.value)}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                  event.preventDefault()
                                  event.currentTarget.closest('tr')?.nextElementSibling?.querySelector('input')?.focus()
                                }
                              }}
                              placeholder="—"
                              step="any"
                              type="number"
                              min="0"
                              max={Number.isFinite(parsedMax) ? parsedMax : undefined}
                              value={value}
                            />
                            {value !== '' && <span className="grades-score-total">/ {Number.isFinite(parsedMax) ? parsedMax : '—'}</span>}
                            {error && <span id={`score-error-${studentId}`} className="grades-score-error">{error}</span>}
                          </label>
                        </td>
                        <td><span className="grades-percent">{value !== '' && !error ? percentage(value, parsedMax) : '—'}</span></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>

          <div className="grades-entry-footer">
            <p role="status" aria-live="polite">{notice || 'Use Tab to move between scores. Blank entries stay unrecorded.'}</p>
            <button className="students-primary-button" type="submit" disabled={saving || setupDisabled || hasInvalidScore || !title.trim()}>
              {saving ? <><span className="grades-button-spinner" /> Saving…</> : <><i className="ti ti-device-floppy" aria-hidden="true" /> Save assessment</>}
            </button>
          </div>
          {saveError && <div className="grades-alert grades-save-alert" role="alert">{saveError}</div>}
        </form>

        <aside className="grades-summary-panel" aria-label="Assessment notes">
          <div className="grades-summary-top">
            <span className="grades-summary-icon"><i className="ti ti-notebook" aria-hidden="true" /></span>
            <span className="grades-summary-kicker">THE LEDGER</span>
            <h2>Numbers that tell the whole story.</h2>
            <p>Scores stay attached to their class, subject, year, and term. Only marks that you enter are recorded.</p>
          </div>
          <div className="grades-summary-rule" />
          <div className="grades-summary-facts">
            <div><span>ASSESSMENT TYPE</span><strong>{type || '—'}</strong></div>
            <div><span>ACADEMIC YEAR</span><strong>{year || '—'}</strong></div>
            <div><span>TERM</span><strong>{term || '—'}</strong></div>
          </div>
          <p className="grades-summary-footnote"><i className="ti ti-shield-check" aria-hidden="true" /> {activeAssessment?.isPublished ? 'Published to linked parent and student accounts' : 'Draft results stay private to staff'}</p>
        </aside>
      </div>

      <section className="grades-results-panel" aria-labelledby="grades-results-heading">
        <div className="grades-results-heading">
          <div className="grades-section-heading">
            <div>
              <span className="grades-step">03</span>
              <div>
                <h2 id="grades-results-heading">Results ledger</h2>
                <p>Recorded scores for this class and selected context. Historic rows without a saved term show “—”.</p>
              </div>
            </div>
          </div>
          <div className="grades-export-actions">
            <button type="button" className="grades-secondary-button" onClick={() => downloadCsv(filteredReportRows, className(classroom))} disabled={!filteredReportRows.length}>
              <i className="ti ti-download" aria-hidden="true" /> Export CSV
            </button>
            <button type="button" className="grades-secondary-button" onClick={() => window.print()} disabled={!filteredReportRows.length}>
              <i className="ti ti-printer" aria-hidden="true" /> Print report
            </button>
          </div>
        </div>
        {resultsError && (
          <div className="grades-alert" role="alert">
            <i className="ti ti-alert-circle" aria-hidden="true" />
            <span>{resultsError}</span>
            <button type="button" onClick={() => setResultsRetry((value) => value + 1)}>Retry results</button>
          </div>
        )}
        {publicationError && <div className="grades-alert" role="alert">{publicationError}</div>}
        <div className="grades-results-meta">
          <span>{loadingResults ? 'Loading results…' : `${filteredReportRows.length} scored student${filteredReportRows.length === 1 ? '' : 's'}`}</span>
          <span>{className(classroom) || 'No class selected'}{subject ? ` · ${subject.name}` : ''} · {year || 'No year'} · {term || 'No term'}</span>
        </div>
        {loadingResults ? (
          <div className="grades-state"><span className="grades-spinner" /> Loading saved results…</div>
        ) : !filteredReportRows.length ? (
          <div className="grades-state grades-results-empty">
            <i className="ti ti-chart-bar" aria-hidden="true" />
            <strong>No scores in this context yet</strong>
            <span>Saved results will appear here. Historic scores are included where context is available.</span>
          </div>
        ) : (
          <div className="grades-results-table-wrap">
            <table className="grades-results-table">
              <thead>
                <tr>
                  <th scope="col">Student</th><th scope="col">Assessment</th><th scope="col">Subject</th>
                  <th scope="col">Year / term</th><th scope="col">Marks</th><th scope="col">Percentage</th><th scope="col">Visibility</th>
                </tr>
              </thead>
              <tbody>
                {filteredReportRows.map((row) => (
                  <tr key={row.id}>
                    <td><span className="grades-student-roll">{row.roll}</span><strong>{row.student}</strong></td>
                    <td>{row.assessment}</td>
                    <td>{row.subject}</td>
                    <td>{row.year}{row.term !== '—' ? ` · ${row.term}` : ''}</td>
                    <td><strong>{row.marks}</strong><span className="grades-total"> / {row.total}</span></td>
                    <td><span className="grades-percent">{row.percentage}</span></td>
                    <td><span className={`grades-publication-badge${row.published ? ' is-published' : ''}`}>{row.published ? 'Published' : 'Staff only'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="grades-results-panel grades-report-card" aria-labelledby="grades-report-heading">
        <div className="grades-results-heading">
          <div>
            <span className="grades-report-kicker">INDIVIDUAL REPORT</span>
            <h2 id="grades-report-heading">{reportStudentId
              ? studentName(students.find((item) => idOf(item) === reportStudentId) || {})
              : 'Select a student'}</h2>
            <p>Published scores for the selected class, subject, year, and term.</p>
          </div>
          <div className="grades-report-controls">
            <label className="grades-field">
              <span>Student</span>
              <select value={reportStudentId} onChange={(event) => setReportStudentId(event.target.value)} disabled={!students.length}>
                {!students.length && <option value="">No students available</option>}
                {students.map((item) => <option key={idOf(item)} value={idOf(item)}>{studentName(item)}</option>)}
              </select>
            </label>
            <button type="button" className="grades-secondary-button grades-report-print" onClick={printReportCard} disabled={!reportCardRows.length}>
              <i className="ti ti-printer" aria-hidden="true" /> Print report card
            </button>
          </div>
        </div>
        <div className="grades-report-summary">
          <div><span>ASSESSMENTS</span><strong>{reportCardRows.length}</strong></div>
          <div><span>TOTAL MARKS</span><strong>{reportTotalMarks} / {reportTotalPossible}</strong></div>
          <div><span>OVERALL PERCENTAGE</span><strong>{reportTotalPossible ? percentage(reportTotalMarks, reportTotalPossible) : '—'}</strong></div>
        </div>
        {!reportCardRows.length ? (
          <div className="grades-state">No published scores for this student in the selected context.</div>
        ) : (
          <div className="grades-results-table-wrap">
            <table className="grades-results-table">
              <thead><tr><th scope="col">Assessment</th><th scope="col">Subject</th><th scope="col">Year / term</th><th scope="col">Marks</th><th scope="col">Percentage</th></tr></thead>
              <tbody>{reportCardRows.map((row) => (
                <tr key={row.id}>
                  <td><strong>{row.assessment}</strong><span className="grades-report-subline">{row.type}</span></td>
                  <td>{row.subject}</td>
                  <td>{row.year} · {row.term}</td>
                  <td><strong>{row.marks}</strong><span className="grades-total"> / {row.total}</span></td>
                  <td><span className="grades-percent">{row.percentage}</span></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  )
}

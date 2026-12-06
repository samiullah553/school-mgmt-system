import { API_BASE } from './api.js'

function getToken() {
  return window.AUTH?.token || localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token')
}

async function request(path, { method = 'GET', body, signal } = {}) {
  const token = getToken()
  if (!token) throw new Error('No school session is available for this app.')

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal,
  })
  if (response.status === 401) window.dispatchEvent(new Event('app:unauthorized'))
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const details = Array.isArray(result?.details)
      ? result.details.map((detail) => detail.msg).filter(Boolean).join(', ')
      : ''
    throw new Error([result?.error || result?.message || `Grade request failed (${response.status})`, details]
      .filter(Boolean)
      .join(': '))
  }
  return result?.data ?? result
}

function toQuery(params) {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value))
  })
  return query.toString()
}

export async function fetchSubjectsForGrades({ signal } = {}) {
  const subjects = await request('/subjects', { signal })
  if (!Array.isArray(subjects)) throw new Error('The server returned an invalid subject list.')
  return subjects
}

export async function fetchGradeAssessments({ classId, subjectId, year, term, signal }) {
  const query = toQuery({ classId, subjectId, year, term })
  const assessments = await request(`/grades/assessments?${query}`, { signal })
  if (!Array.isArray(assessments)) throw new Error('The server returned an invalid assessment list.')
  return assessments
}

export async function saveGradeAssessment(assessment) {
  return request('/grades/assessments', { method: 'POST', body: assessment })
}

export async function setGradeAssessmentPublished(assessmentKey, isPublished) {
  return request(`/grades/assessments/${encodeURIComponent(assessmentKey)}/publication`, {
    method: 'PATCH',
    body: { isPublished },
  })
}

export async function fetchPublishedAssessments({ signal } = {}) {
  const assessments = await request('/grades/published', { signal })
  if (!Array.isArray(assessments)) throw new Error('The server returned an invalid published assessment list.')
  return assessments
}

export async function fetchHistoricGrades({ classId, signal }) {
  const query = toQuery({ classId })
  const grades = await request(`/grades?${query}`, { signal })
  if (!Array.isArray(grades)) throw new Error('The server returned an invalid grade list.')
  return grades
}

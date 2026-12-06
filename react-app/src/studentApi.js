import { API_BASE } from './api.js'

function getToken() {
  return window.AUTH?.token || localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token')
}

export async function fetchStudents({ page = 1, limit = 25, query = '', status = '', classId = '', signal }) {
  const token = getToken()
  if (!token) {
    throw new Error('No school session is available for this app. Open it from the same origin as your signed-in school app, or provide a valid auth_token for this origin.')
  }

  const params = new URLSearchParams({ page: String(page), limit: String(limit) })
  if (query.trim()) params.set('q', query.trim())
  if (status) params.set('status', status)
  if (classId) params.set('classId', classId)

  const response = await fetch(`${API_BASE}/students?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  })
  if (response.status === 401) {
    window.dispatchEvent(new Event('app:unauthorized'))
  }
  const result = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(result?.error || result?.message || `Unable to load students (${response.status})`)
  }

  const payload = result?.data ?? result
  const students = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : []

  return {
    students,
    total: Number(payload?.total ?? students.length),
    page: Number(payload?.page ?? page),
    limit: Number(payload?.limit ?? limit),
    totalPages: Number(payload?.totalPages ?? 1),
  }
}

export async function fetchStudentById(id, { signal } = {}) {
  const token = getToken()
  if (!token) {
    throw new Error('No school session is available for this app. Open it from the same origin as your signed-in school app, or provide a valid auth_token for this origin.')
  }

  const response = await fetch(`${API_BASE}/students/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  })
  if (response.status === 401) {
    window.dispatchEvent(new Event('app:unauthorized'))
  }
  const result = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(result?.error || result?.message || `Unable to load student (${response.status})`)
  }

  const payload = result?.data ?? result
  const student = payload?.data ?? payload
  if (!student || typeof student !== 'object' || Array.isArray(student)) {
    throw new Error('The server returned an invalid student record.')
  }

  return student
}

async function sendStudentRequest(path, method, body) {
  const token = getToken()
  if (!token) {
    throw new Error('No school session is available for this app. Open it from the same origin as your signed-in school app, or provide a valid auth_token for this origin.')
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  if (response.status === 401) {
    window.dispatchEvent(new Event('app:unauthorized'))
  }

  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const details = Array.isArray(result?.details)
      ? result.details.map((detail) => detail.msg).filter(Boolean).join(', ')
      : ''
    throw new Error([result?.error || result?.message || `Unable to ${method === 'POST' ? 'create' : 'update'} student (${response.status})`, details]
      .filter(Boolean)
      .join(': '))
  }

  const payload = result?.data ?? result
  const student = payload?.data ?? payload
  if (!student || typeof student !== 'object' || Array.isArray(student)) {
    throw new Error('The server returned an invalid student record.')
  }
  return student
}

export async function createStudent(student) {
  return sendStudentRequest('/students', 'POST', student)
}

export async function updateStudent(id, student) {
  return sendStudentRequest(`/students/${encodeURIComponent(id)}`, 'PUT', student)
}

export async function fetchClasses({ signal } = {}) {
  const token = getToken()
  if (!token) {
    throw new Error('No school session is available for this app. Open it from the same origin as your signed-in school app, or provide a valid auth_token for this origin.')
  }

  const response = await fetch(`${API_BASE}/classes`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  })
  if (response.status === 401) {
    window.dispatchEvent(new Event('app:unauthorized'))
  }
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(result?.error || result?.message || `Unable to load classes (${response.status})`)
  }

  const classes = result?.data ?? result
  if (!Array.isArray(classes)) throw new Error('The server returned an invalid class list.')
  return classes
}

export async function promoteStudents({ fromClassId, toClassId, studentIds }) {
  const token = getToken()
  if (!token) {
    throw new Error('No school session is available for this app. Open it from the same origin as your signed-in school app, or provide a valid auth_token for this origin.')
  }

  const response = await fetch(`${API_BASE}/students/promote`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fromClassId, toClassId, studentIds }),
  })
  if (response.status === 401) {
    window.dispatchEvent(new Event('app:unauthorized'))
  }

  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const details = result?.details
    const conflictMessages = [
      ...(details?.destinationConflicts || []).map((item) => `Roll ${item.roll} is already assigned to ${item.student || 'another student'} in the destination.`),
      ...(details?.duplicateSelectedRolls || []).map((item) => `Roll ${item.roll} is repeated in the selection.`),
      ...(details?.ineligible || []).map((item) => `${item.name || 'A selected student'} cannot be promoted because they are Graduated.`),
      ...(details?.outsideSource || []).map((item) => `${item.name || 'A selected student'} is no longer in the source class.`),
      ...(details?.missingIds?.length ? ['One or more selected student records could not be found.'] : []),
    ]
    throw new Error([result?.error || result?.message || `Unable to promote students (${response.status})`, ...conflictMessages]
      .filter(Boolean)
      .join(' '))
  }

  return result?.data ?? result
}
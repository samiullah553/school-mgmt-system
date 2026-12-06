import { API_BASE } from './api.js'

function getToken() {
  return window.AUTH?.token || localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token')
}

async function request(path, { method = 'GET', body, signal } = {}) {
  const token = getToken()
  if (!token) {
    throw new Error('No school session is available for this app. Open it from the same origin as your signed-in school app, or provide a valid auth_token for this origin.')
  }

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
    throw new Error([result?.error || result?.message || `Attendance request failed (${response.status})`, details].filter(Boolean).join(': '))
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

export async function fetchAttendanceForSession({ date, classId, signal }) {
  const query = toQuery({ date, classId })
  const result = await request(`/attendance?${query}`, { signal })
  if (!Array.isArray(result)) throw new Error('The server returned an invalid attendance list.')
  return result
}

export async function saveAttendance({ date, classId, absences }) {
  return request('/attendance/bulk', {
    method: 'POST',
    body: { date, classId, absences },
  })
}

export async function fetchAttendanceReport({ classId, startDate, endDate, signal }) {
  const query = toQuery({ classId, startDate, endDate })
  const result = await request(`/attendance/classes/report?${query}`, { signal })
  if (!result || typeof result !== 'object' || Array.isArray(result)) throw new Error('The server returned an invalid attendance report.')
  return result
}

export async function fetchAttendanceHistory({ studentId, startDate, endDate, signal }) {
  const query = toQuery({ startDate, endDate })
  const result = await request(`/attendance/students/${encodeURIComponent(studentId)}/history?${query}`, { signal })
  if (!Array.isArray(result)) throw new Error('The server returned an invalid attendance history.')
  return result
}

export async function fetchMyChildren({ signal }) {
  return request('/parents/me/children', { signal })
}

import { API_BASE } from './api.js'

function getToken() {
  return window.AUTH?.token || localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token')
}

function getAuthError() {
  return new Error('No school session is available for this app. Open it from the same origin as your signed-in school app, or provide a valid auth_token for this origin.')
}

async function request(path, { method = 'GET', body, signal } = {}) {
  const token = getToken()
  if (!token) throw getAuthError()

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
    throw new Error([result?.error || result?.message || `Unable to ${method === 'GET' ? 'load' : method === 'POST' ? 'create' : 'update'} teacher (${response.status})`, details]
      .filter(Boolean)
      .join(': '))
  }
  return result?.data ?? result
}

function unwrapTeacher(value) {
  const teacher = value?.data ?? value
  if (!teacher || typeof teacher !== 'object' || Array.isArray(teacher)) {
    throw new Error('The server returned an invalid teacher record.')
  }
  return teacher
}

export async function fetchTeachers({ signal } = {}) {
  const payload = await request('/teachers', { signal })
  const teachers = payload?.data ?? payload
  if (!Array.isArray(teachers)) throw new Error('The server returned an invalid teacher list.')
  return teachers
}

export async function fetchTeacherById(id, { signal } = {}) {
  return unwrapTeacher(await request(`/teachers/${encodeURIComponent(id)}`, { signal }))
}

export async function createTeacher(teacher) {
  return unwrapTeacher(await request('/teachers', { method: 'POST', body: teacher }))
}

export async function updateTeacher(id, teacher) {
  return unwrapTeacher(await request(`/teachers/${encodeURIComponent(id)}`, { method: 'PUT', body: teacher }))
}

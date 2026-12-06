import { API_BASE } from './api.js'

function getToken() {
  return window.AUTH?.token || localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token')
}

export async function saveClass(id, classData) {
  const token = getToken()
  if (!token) {
    throw new Error('No school session is available for this app. Open it from the same origin as your signed-in school app, or provide a valid auth_token for this origin.')
  }

  const method = id ? 'PUT' : 'POST'
  const path = id ? `/classes/${encodeURIComponent(id)}` : '/classes'
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(classData),
  })
  if (response.status === 401) window.dispatchEvent(new Event('app:unauthorized'))

  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const details = Array.isArray(result?.details)
      ? result.details.map((detail) => detail.msg).filter(Boolean).join(', ')
      : ''
    throw new Error([
      result?.error || result?.message || `Unable to ${id ? 'update' : 'create'} class (${response.status})`,
      details,
    ].filter(Boolean).join(': '))
  }

  const savedClass = result?.data ?? result
  const record = savedClass?.data ?? savedClass
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    throw new Error('The server returned an invalid class record.')
  }
  return record
}

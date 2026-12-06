import { API_BASE } from './api.js'

function getToken() {
  return window.AUTH?.token || localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token')
}

async function requestTasks(path, options = {}) {
  const token = getToken()
  if (!token) throw new Error('No school session is available for this app.')

  const response = await fetch(`${API_BASE}/tasks${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...options.headers,
    },
  })
  if (response.status === 401) window.dispatchEvent(new Event('app:unauthorized'))

  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const details = Array.isArray(result?.details)
      ? result.details.map((detail) => detail.msg || detail).filter(Boolean).join(', ')
      : ''
    throw new Error([result?.error || result?.message || `Unable to access assignments (${response.status})`, details]
      .filter(Boolean)
      .join(': '))
  }
  return result?.data ?? result
}

export async function createTask(formData) {
  const task = await requestTasks('', { method: 'POST', body: formData })
  if (!task || typeof task !== 'object' || Array.isArray(task)) {
    throw new Error('The server returned an invalid assignment.')
  }
  return task
}

export async function fetchTasks({ type, signal } = {}) {
  const params = new URLSearchParams()
  if (type) params.set('type', type)
  const queryString = params.toString()
  const query = queryString ? `?${queryString}` : ''
  const tasks = await requestTasks(query, { method: 'GET', signal })
  if (!Array.isArray(tasks)) throw new Error('The server returned an invalid assignment list.')
  return tasks
}

export async function updateTaskStatus(taskId, status) {
  const task = await requestTasks(`/${encodeURIComponent(taskId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
  if (!task || typeof task !== 'object' || Array.isArray(task)) {
    throw new Error('The server returned an invalid assignment.')
  }
  return task
}

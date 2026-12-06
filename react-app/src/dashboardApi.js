import { API_BASE } from './api.js'

function getToken() {
  return window.AUTH?.token || localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token')
}

function getAuthError() {
  return new Error('No school session is available for this app. Open it from the same origin as your signed-in school app, or provide a valid auth_token for this origin.')
}

async function apiGet(path, { signal } = {}) {
  const token = getToken()
  if (!token) throw getAuthError()

  const response = await fetch(`${API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  })
  if (response.status === 401) window.dispatchEvent(new Event('app:unauthorized'))
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(result?.error || result?.message || `Unable to load data (${response.status})`)
  }
  return result
}

// GET /students with a small page size for counting
export async function fetchDashboardStudents({ signal } = {}) {
  const result = await apiGet('/students?page=1&limit=1', { signal })
  const payload = result?.data ?? result
  const students = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : []
  return {
    total: Number(payload?.total ?? students.length),
  }
}

// Recent students for the dashboard activity feed
export async function fetchRecentStudents({ signal } = {}) {
  const result = await apiGet('/students?page=1&limit=5&sort=-createdAt', { signal })
  const payload = result?.data ?? result
  const students = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : []
  return students
}

export async function fetchTeachers({ signal } = {}) {
  const result = await apiGet('/teachers', { signal })
  const teachers = result?.data ?? result
  if (!Array.isArray(teachers)) throw new Error('The server returned an invalid teacher list.')
  return teachers
}

export async function fetchClasses({ signal } = {}) {
  const result = await apiGet('/classes', { signal })
  const classes = result?.data ?? result
  if (!Array.isArray(classes)) throw new Error('The server returned an invalid class list.')
  return classes
}

export async function fetchGrades({ signal } = {}) {
  const result = await apiGet('/grades', { signal })
  const grades = result?.data ?? result
  if (!Array.isArray(grades)) throw new Error('The server returned an invalid grade list.')
  return grades
}

export async function fetchAttendance({ signal } = {}) {
  const result = await apiGet('/attendance', { signal })
  const records = result?.data ?? result
  if (!Array.isArray(records)) throw new Error('The server returned an invalid attendance list.')
  return records
}

export async function fetchInvoices({ signal } = {}) {
  const result = await apiGet('/fees/invoices', { signal })
  const invoices = result?.data ?? result
  if (!Array.isArray(invoices)) throw new Error('The server returned an invalid invoice list.')
  return invoices
}

export async function fetchDailyCollection({ signal } = {}) {
  return apiGet('/fees/daily-collection', { signal })
}

export async function fetchMonthlyCollection({ signal } = {}) {
  return apiGet('/fees/monthly-collection', { signal })
}

export async function fetchPayrollDue({ signal } = {}) {
  return apiGet('/fees/payroll-due', { signal })
}

export async function fetchProfit({ signal } = {}) {
  return apiGet('/fees/profit', { signal })
}

export async function fetchTimetables({ signal } = {}) {
  const result = await apiGet('/timetables', { signal })
  const timetables = result?.data ?? result
  if (!Array.isArray(timetables)) throw new Error('The server returned an invalid timetable list.')
  return timetables
}
import { API_BASE } from './api.js'

function getToken() {
  return window.AUTH?.token || localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token')
}

export async function financeRequest(path, method = 'GET', body, { signal } = {}) {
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
    const details = Array.isArray(result?.details) ? result.details.map((item) => item.msg).filter(Boolean).join(', ') : ''
    throw new Error([result?.error || result?.message || `Finance request failed (${response.status})`, details].filter(Boolean).join(': '))
  }
  return result?.data ?? result
}

export async function fetchFinanceRecords({ signal } = {}) {
  const endpoints = [
    '/fees/invoices',
    '/fees/payments',
    '/fees/schedules',
    '/fees/expenses',
    '/fees/payrolls',
    '/fees/refunds',
    '/fees/scholarships',
    '/fees/daily-collection',
    '/fees/monthly-collection',
    '/fees/payroll-due',
    '/fees/profit',
  ]
  const results = await Promise.all(endpoints.map((path) => financeRequest(path, 'GET', undefined, { signal })))
  return {
    invoices: results[0],
    payments: results[1],
    schedules: results[2],
    expenses: results[3],
    payrolls: results[4],
    refunds: results[5],
    scholarships: results[6],
    daily: results[7],
    monthly: results[8],
    payrollDue: results[9],
    profit: results[10],
  }
}
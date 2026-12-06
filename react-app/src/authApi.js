import { API_BASE } from './api.js'

export async function login({ schoolIdentifier, email, password }) {
  const identifier = schoolIdentifier.trim()
  const payload = {
    email: email.trim(),
    password,
    ...(/^[a-f\d]{24}$/i.test(identifier) ? { schoolId: identifier } : { schoolCode: identifier }),
  }

  let response
  try {
    response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch {
    throw new Error(`Unable to connect to the school server at ${API_BASE}.`)
  }

  const result = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(result?.error || result?.message || `Sign-in failed (${response.status})`)
  }
  if (!result?.token || !result?.user) {
    throw new Error('The server returned an incomplete sign-in response.')
  }

  return result
}
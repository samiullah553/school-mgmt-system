const AUTH_KEYS = ['auth_token', 'auth_user']

function readUser(storage) {
  try {
    return JSON.parse(storage.getItem('auth_user') || 'null')
  } catch {
    return null
  }
}

export function readAuthSession() {
  const localToken = localStorage.getItem('auth_token')
  const sessionToken = sessionStorage.getItem('auth_token')
  const storage = localToken ? localStorage : sessionStorage
  const token = localToken || sessionToken

  if (!token) return { token: null, user: null }
  return { token, user: readUser(storage) }
}

export function saveAuthSession({ token, user }, remember) {
  for (const storage of [localStorage, sessionStorage]) {
    AUTH_KEYS.forEach((key) => storage.removeItem(key))
  }

  const storage = remember ? localStorage : sessionStorage
  storage.setItem('auth_token', token)
  storage.setItem('auth_user', JSON.stringify(user))
  return { token, user }
}

export function clearAuthSession() {
  for (const storage of [localStorage, sessionStorage]) {
    AUTH_KEYS.forEach((key) => storage.removeItem(key))
  }
}
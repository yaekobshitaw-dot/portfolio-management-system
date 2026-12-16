const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'
).replace(/\/$/, '')

const TOKEN_KEY = 'portfolio-admin-token'

export function readAdminToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function saveAdminToken(token) {
  try {
    window.localStorage.setItem(TOKEN_KEY, token)
  } catch {
    throw new Error('This browser cannot save your session. Enable local storage and try again.')
  }
}

export function clearAdminToken() {
  try {
    window.localStorage.removeItem(TOKEN_KEY)
  } catch {
    // The in-memory session is still cleared by the authentication context.
  }
}

export async function adminRequest(path, options = {}) {
  const { token = readAdminToken(), ...requestOptions } = options
  const headers = new Headers(requestOptions.headers)

  if (requestOptions.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...requestOptions,
      headers,
    })
  } catch {
    throw new Error('Unable to connect to the server. Please try again.')
  }

  let body = null
  try {
    body = await response.json()
  } catch {
    if (response.ok) {
      throw new Error('The server returned an unexpected response. Please try again.')
    }
  }

  if (!response.ok) {
    throw new Error(
      body?.message ||
        body?.error?.message ||
        'The request could not be completed. Please try again.',
    )
  }

  return body
}

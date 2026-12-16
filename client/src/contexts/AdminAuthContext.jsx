import { useEffect, useState } from 'react'
import {
  adminRequest,
  clearAdminToken,
  readAdminToken,
  saveAdminToken,
} from '../lib/adminApi.js'
import { AdminAuthContext } from './adminAuth.js'

export function AdminAuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    const token = readAdminToken()
    return {
      token,
      admin: null,
      status: token ? 'checking' : 'unauthenticated',
    }
  })

  useEffect(() => {
    if (!auth.token) {
      return
    }

    let active = true
    adminRequest('/api/auth/me', { token: auth.token })
      .then((response) => {
        const admin = response?.data?.admin
        if (!admin) {
          throw new Error('The session is invalid.')
        }
        if (active) {
          setAuth((current) =>
            current.token === auth.token
              ? { ...current, admin, status: 'authenticated' }
              : current,
          )
        }
      })
      .catch(() => {
        if (active) {
          clearAdminToken()
          setAuth((current) =>
            current.token === auth.token
              ? { token: null, admin: null, status: 'unauthenticated' }
              : current,
          )
        }
      })

    return () => {
      active = false
    }
  }, [auth.token])

  const login = async (email, password) => {
    const response = await adminRequest('/api/auth/login', {
      method: 'POST',
      token: null,
      body: JSON.stringify({ email, password }),
    })
    const token = response?.data?.token
    const admin = response?.data?.admin

    if (typeof token !== 'string' || !token || !admin) {
      throw new Error('The server returned an invalid login response. Please try again.')
    }

    saveAdminToken(token)
    setAuth({ token, admin, status: 'authenticated' })
  }

  const logout = () => {
    clearAdminToken()
    setAuth({ token: null, admin: null, status: 'unauthenticated' })
  }

  const value = { ...auth, login, logout }

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
}

import { useEffect, useState } from 'react'
import { adminRequest } from '../lib/adminApi.js'
import { ProfileContext } from './profileContext.js'

export function ProfileProvider({ children }) {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    adminRequest('/api/profile', { token: null })
      .then((response) => {
        if (active) {
          setProfile(response?.data ?? null)
          setError('')
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message || 'Unable to load the portfolio profile.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadKey])

  const refreshProfile = () => {
    setLoading(true)
    setError('')
    setReloadKey((current) => current + 1)
  }

  return (
    <ProfileContext.Provider value={{ profile, loading, error, refreshProfile }}>
      {children}
    </ProfileContext.Provider>
  )
}

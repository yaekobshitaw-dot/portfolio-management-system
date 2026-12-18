import { useEffect, useState } from 'react'
import { adminRequest } from '../lib/adminApi.js'
import { ProfileContext } from './profileContext.js'

export function ProfileProvider({ children }) {
  const [profile, setProfile] = useState(null)
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [settingsError, setSettingsError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    Promise.allSettled([
      adminRequest('/api/profile', { token: null }),
      adminRequest('/api/settings', { token: null }),
    ])
      .then(([profileResult, settingsResult]) => {
        if (active) {
          if (profileResult.status === 'fulfilled') {
            setProfile(profileResult.value?.data ?? null)
            setError('')
          } else {
            setError(profileResult.reason?.message || 'Unable to load the portfolio profile.')
          }
          if (settingsResult.status === 'fulfilled') {
            setSettings(settingsResult.value?.data ?? null)
            setSettingsError('')
          } else {
            setSettings(null)
            setSettingsError(settingsResult.reason?.message || 'Unable to load website settings.')
          }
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
    <ProfileContext.Provider value={{ profile, settings, loading, error, settingsError, refreshProfile }}>
      {children}
    </ProfileContext.Provider>
  )
}

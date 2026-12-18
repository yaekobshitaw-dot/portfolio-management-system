import { useCallback, useEffect, useState } from 'react'
import { adminRequest } from '../lib/adminApi.js'
import { AdminNotificationsContext } from './adminNotifications.js'

export function AdminNotificationsProvider({ children }) {
  const [unreadCount, setUnreadCount] = useState(0)
  const [error, setError] = useState('')

  const refreshUnreadCount = useCallback(async () => {
    try {
      const response = await adminRequest('/api/admin/notifications/unread-count')
      const count = Number(response?.data?.unreadCount)
      if (!Number.isSafeInteger(count) || count < 0) {
        throw new Error('The server returned an invalid notification count.')
      }
      setUnreadCount(count)
      setError('')
    } catch (requestError) {
      setError(requestError.message || 'Unable to load notification count.')
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(refreshUnreadCount)
    const interval = window.setInterval(() => void refreshUnreadCount(), 60000)
    return () => window.clearInterval(interval)
  }, [refreshUnreadCount])

  return (
    <AdminNotificationsContext.Provider value={{ unreadCount, error, refreshUnreadCount }}>
      {children}
    </AdminNotificationsContext.Provider>
  )
}

import { createContext, useContext } from 'react'

export const AdminNotificationsContext = createContext(undefined)

export function useAdminNotifications() {
  const context = useContext(AdminNotificationsContext)
  if (!context) {
    throw new Error('useAdminNotifications must be used within AdminNotificationsProvider.')
  }
  return context
}

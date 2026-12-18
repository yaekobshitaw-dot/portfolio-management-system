import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import AdminHeader from '../components/admin/AdminHeader.jsx'
import AdminSidebar from '../components/admin/AdminSidebar.jsx'
import { useAdminAuth } from '../contexts/adminAuth.js'
import { AdminNotificationsProvider } from '../contexts/AdminNotificationsProvider.jsx'

function AdminLayout() {
  const { admin } = useAdminAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <AdminNotificationsProvider>
      <div className="admin-theme admin-shell min-h-screen">
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Dismiss admin menu"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
          />
        )}
        <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="admin-workspace min-h-screen lg:pl-72">
          <AdminHeader
            admin={admin}
            onMenuClick={() => setSidebarOpen(true)}
            sidebarOpen={sidebarOpen}
          />
          <main id="admin-content" className="mx-auto w-full max-w-7xl px-5 py-7 sm:px-8 sm:py-9">
            <Outlet />
          </main>
        </div>
      </div>
    </AdminNotificationsProvider>
  )
}

export default AdminLayout

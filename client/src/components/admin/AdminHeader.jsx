import { ExternalLink, LogOut, Menu } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import ProfileAvatar from '../ProfileAvatar.jsx'
import { useAdminAuth } from '../../contexts/adminAuth.js'
import { useProfile } from '../../contexts/profileContext.js'
import { logoutAndRedirect } from '../../lib/adminLogout.js'

const pageTitles = {
  '/admin': 'Dashboard',
  '/admin/dashboard': 'Dashboard',
  '/admin/profile': 'Profile',
  '/admin/education': 'Education',
  '/admin/skills': 'Skills',
  '/admin/projects': 'Projects',
  '/admin/experiences': 'Experience',
  '/admin/experience': 'Experience',
  '/admin/services': 'Services',
  '/admin/messages': 'Messages',
  '/admin/blog': 'Blog management',
  '/admin/notifications': 'Notifications',
  '/admin/account/change-password': 'Change password',
}

function AdminHeader({ admin, onMenuClick, sidebarOpen }) {
  const { logout } = useAdminAuth()
  const { profile } = useProfile()
  const location = useLocation()
  const navigate = useNavigate()
  const pageTitle = pageTitles[location.pathname] || 'Admin workspace'
  return (
    <header className="admin-header sticky top-0 z-20 flex min-h-[76px] items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-5 py-3 backdrop-blur-xl sm:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label={sidebarOpen ? 'Admin menu is open' : 'Open admin menu'}
          aria-expanded={sidebarOpen}
          aria-controls="admin-sidebar"
          className="grid size-10 place-items-center rounded-xl border border-white/10 text-slate-300 transition hover:bg-white/5 lg:hidden"
        >
          <Menu size={19} aria-hidden="true" />
        </button>
        <div>
          <p className="text-xs text-slate-500">Admin workspace</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">{pageTitle}</p>
        </div>
      </div>

      <div className="admin-header-actions flex items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="max-w-48 truncate text-sm font-semibold text-slate-900">
            {admin?.full_name || 'Administrator'}
          </p>
          <p className="max-w-48 truncate text-xs text-slate-500">
            {admin?.email || 'Admin workspace'}
          </p>
        </div>
        <ProfileAvatar
          avatarUrl={profile?.avatar_url}
          name={profile?.full_name || admin?.full_name || 'Administrator'}
          className="size-10 border-blue-100 bg-blue-50 text-xs text-blue-700"
        />
        <Link
          to="/"
          className="admin-header-site-link"
          aria-label="View public portfolio"
          title="View public portfolio"
        >
          <ExternalLink size={16} aria-hidden="true" />
          <span>View site</span>
        </Link>
        <button
          type="button"
          onClick={() => void logoutAndRedirect(logout, navigate)}
          className="ui-button ui-button-secondary min-h-10 px-3"
          aria-label="Log out"
        >
          <LogOut size={16} aria-hidden="true" />
          <span className="hidden sm:inline">Log out</span>
        </button>
      </div>
    </header>
  )
}

export default AdminHeader

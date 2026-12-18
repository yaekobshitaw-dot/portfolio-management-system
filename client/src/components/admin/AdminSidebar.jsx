import {
  BriefcaseBusiness,
  Code2,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  KeyRound,
  MessageSquare,
  ArrowUpRight,
  Settings,
  Bell,
  BookOpen,
  UserRound,
  Wrench,
  X,
} from 'lucide-react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import ProfileAvatar from '../ProfileAvatar.jsx'
import { useAdminAuth } from '../../contexts/adminAuth.js'
import { useProfile } from '../../contexts/profileContext.js'
import { useAdminNotifications } from '../../contexts/adminNotifications.js'
import { logoutAndRedirect } from '../../lib/adminLogout.js'

const navigation = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/admin/dashboard' },
  { label: 'Profile', icon: UserRound, to: '/admin/profile' },
  { label: 'Education', icon: GraduationCap, to: '/admin/education' },
  { label: 'Skills', icon: Code2, to: '/admin/skills' },
  { label: 'Projects', icon: FolderKanban, to: '/admin/projects' },
  { label: 'Experience', icon: BriefcaseBusiness, to: '/admin/experiences' },
  { label: 'Services', icon: Wrench, to: '/admin/services' },
  { label: 'Messages', icon: MessageSquare, to: '/admin/messages' },
  { label: 'Blog Management', icon: BookOpen, to: '/admin/blog' },
  { label: 'Notifications', icon: Bell, to: '/admin/notifications' },
  { label: 'Settings', icon: Settings, to: '/admin/settings' },
  { label: 'Change Password', icon: KeyRound, to: '/admin/account/change-password' },
]

function AdminSidebar({ isOpen, onClose }) {
  const { admin, logout } = useAdminAuth()
  const { profile } = useProfile()
  const { unreadCount, error: notificationError } = useAdminNotifications()
  const navigate = useNavigate()
  const displayName = admin?.full_name || profile?.full_name || 'Administrator'

  const handleLogout = () => {
    void logoutAndRedirect(logout, navigate)
  }

  return (
    <aside
      id="admin-sidebar"
      className={`admin-sidebar fixed inset-y-0 left-0 z-40 flex w-72 flex-col overflow-y-auto border-r border-white/8 bg-slate-950 px-4 py-5 transition-transform duration-200 ${
        isOpen
          ? 'visible translate-x-0'
          : 'invisible -translate-x-full lg:visible lg:translate-x-0'
      }`}
      aria-label="Admin sidebar"
    >
      <div className="flex items-center justify-between px-2">
        <Link to="/admin/dashboard" onClick={onClose} className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-blue-500 text-sm font-bold text-white shadow-lg shadow-blue-950/40">
            FS
          </span>
          <span>
            <span className="block text-sm font-semibold text-white">Portfolio</span>
            <span className="block text-xs text-slate-500">Admin workspace</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close admin menu"
          className="grid size-9 place-items-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-white lg:hidden"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="admin-sidebar-profile">
        <ProfileAvatar
          avatarUrl={profile?.avatar_url}
          name={displayName}
          className="size-11 border-blue-400/20 bg-blue-500/10 text-sm text-blue-200"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{displayName}</p>
          <p className="truncate text-xs text-slate-400">{admin?.email || 'Portfolio administrator'}</p>
        </div>
      </div>

      <div className="mt-9 px-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-600">
        Workspace
      </div>
      <nav aria-label="Admin navigation" className="mt-3 flex-1 space-y-1">
        {navigation.map(({ label, icon: Icon, to }) =>
          to ? (
            <NavLink
              key={label}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                  isActive
                    ? 'bg-blue-500/12 font-medium text-blue-200'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={18}
                    className={isActive ? 'text-blue-300' : 'text-slate-500'}
                    aria-hidden="true"
                  />
                  {label}
                  {label === 'Notifications' && unreadCount > 0 && (
                    <span
                      className="ml-auto min-w-5 rounded-full bg-blue-500 px-1.5 py-0.5 text-center text-[10px] font-semibold text-white"
                      aria-label={`${unreadCount} unread notifications`}
                    >
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                  {label === 'Notifications' && notificationError && unreadCount === 0 && (
                    <span className="ml-auto text-[10px] text-rose-300" title={notificationError}>!</span>
                  )}
                </>
              )}
            </NavLink>
          ) : (
            <button
              key={label}
              type="button"
              disabled
              aria-disabled="true"
              title={`${label} management is not connected yet`}
              className="flex w-full cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-slate-600"
            >
              <Icon size={18} className="text-slate-700" aria-hidden="true" />
              <span className="flex-1">{label}</span>
              <span className="text-[10px] font-medium uppercase tracking-wide text-slate-700">
                Soon
              </span>
            </button>
          ),
        )}
      </nav>

      <Link
        to="/"
        onClick={onClose}
        className="mb-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white"
      >
        <ArrowUpRight size={18} aria-hidden="true" />
        View public portfolio
      </Link>
      <button
        type="button"
        onClick={handleLogout}
        className="flex w-full items-center gap-3 rounded-xl border-t border-white/8 px-3 py-4 text-left text-sm text-slate-400 transition hover:text-rose-300"
      >
        <LogOut size={18} aria-hidden="true" />
        Log out
      </button>
    </aside>
  )
}

export default AdminSidebar

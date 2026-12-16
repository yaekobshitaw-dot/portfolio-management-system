import { Menu } from 'lucide-react'

function AdminHeader({ admin, onMenuClick, sidebarOpen }) {
  const initials =
    admin?.full_name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || 'AD'

  return (
    <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-white/8 bg-slate-950/90 px-5 backdrop-blur-xl sm:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open admin menu"
          aria-expanded={sidebarOpen}
          aria-controls="admin-sidebar"
          className="grid size-10 place-items-center rounded-xl border border-white/10 text-slate-300 transition hover:bg-white/5 lg:hidden"
        >
          <Menu size={19} aria-hidden="true" />
        </button>
        <div>
          <p className="text-xs text-slate-500">Admin workspace</p>
          <p className="mt-0.5 text-sm font-semibold text-white">Dashboard</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="max-w-48 truncate text-sm font-medium text-slate-200">
            {admin?.full_name || 'Administrator'}
          </p>
          <p className="text-xs text-slate-500">Administrator</p>
        </div>
        <div
          className="grid size-10 place-items-center rounded-full border border-blue-300/20 bg-blue-500/10 text-xs font-semibold text-blue-200"
          aria-hidden="true"
        >
          {initials}
        </div>
      </div>
    </header>
  )
}

export default AdminHeader

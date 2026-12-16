import { useState } from 'react'
import { ArrowUpRight, LogIn, Menu, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const navigation = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Education', to: '/education' },
  { label: 'Skills', to: '/skills' },
  { label: 'Projects', to: '/projects' },
  { label: 'Experience', to: '/experience' },
  { label: 'Services', to: '/services' },
  { label: 'Contact', to: '/contact' },
]

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)

  const linkClass = ({ isActive }) =>
    `rounded-full px-3 py-2 text-sm transition-colors ${
      isActive
        ? 'bg-blue-500/10 text-blue-300'
        : 'text-slate-300 hover:bg-white/5 hover:text-white'
    }`

  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-slate-950/85 backdrop-blur-xl">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8"
      >
        <NavLink
          to="/"
          onClick={() => setMenuOpen(false)}
          className="flex items-center gap-3 text-white"
        >
          <span className="grid size-10 place-items-center rounded-xl bg-blue-500 font-bold text-white shadow-lg shadow-blue-950/40">
            FS
          </span>
          <span className="text-sm font-semibold tracking-wide sm:text-base">
            Fantaw Shitaw<span className="text-blue-400">.</span>
          </span>
        </NavLink>

        <div className="hidden items-center gap-1 xl:flex">
          {navigation.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </div>

        <NavLink
          to="/contact"
          className="hidden items-center gap-2 rounded-full bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-400 xl:inline-flex"
        >
          Let&apos;s talk <ArrowUpRight size={16} aria-hidden="true" />
        </NavLink>

        <NavLink
          to="/admin/login"
          className="hidden items-center gap-2 rounded-full border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:border-blue-400/40 hover:text-white xl:inline-flex"
        >
          <LogIn size={15} aria-hidden="true" />
          Admin Login
        </NavLink>

        <button
          type="button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
          className="grid size-11 place-items-center rounded-xl border border-white/10 text-white transition hover:bg-white/5 xl:hidden"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      {menuOpen && (
        <div id="mobile-navigation" className="border-t border-white/5 px-5 py-4 xl:hidden">
          <div className="mx-auto grid max-w-7xl gap-1 sm:grid-cols-2">
            {navigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMenuOpen(false)}
                className={linkClass}
              >
                {item.label}
              </NavLink>
            ))}
            <NavLink
              to="/admin/login"
              onClick={() => setMenuOpen(false)}
              className={linkClass}
            >
              <span className="inline-flex items-center gap-2">
                <LogIn size={15} aria-hidden="true" />
                Admin Login
              </span>
            </NavLink>
          </div>
        </div>
      )}
    </header>
  )
}

export default Navbar
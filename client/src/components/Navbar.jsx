import { useState } from 'react'
import { ArrowUpRight, LogIn, Menu, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useProfile } from '../contexts/profileContext.js'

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
  const { profile } = useProfile()
  const name = profile?.full_name?.trim() || 'Portfolio'
  const mark = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase()

  const linkClass = ({ isActive }) =>
    `rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-blue-500/10 text-blue-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
    }`

  const closeMenu = () => setMenuOpen(false)

  return (
    <header className="site-nav sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur-xl">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 py-3.5 sm:px-8"
      >
        <NavLink
          to="/"
          onClick={closeMenu}
          className="flex shrink-0 items-center gap-3 text-slate-950"
        >
          <span className="grid size-10 place-items-center rounded-xl bg-blue-600 text-sm font-bold text-white shadow-sm">
            {mark || 'P'}
          </span>
          <span className="max-w-40 truncate text-sm font-semibold tracking-tight sm:max-w-56 sm:text-base">
            {name}
          </span>
        </NavLink>

        <div className="hidden items-center gap-0.5 xl:flex">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={linkClass}
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        <div className="hidden shrink-0 items-center gap-2 xl:flex">
          <NavLink
            to="/contact"
            className="ui-button ui-button-primary rounded-xl px-4 py-2.5"
          >
            Let&apos;s talk <ArrowUpRight size={16} aria-hidden="true" />
          </NavLink>
          <NavLink
            to="/admin/login"
            aria-label="Admin sign in"
            className="grid size-11 place-items-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
          >
            <LogIn size={17} aria-hidden="true" />
          </NavLink>
        </div>

        <button
          type="button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
          className="grid size-11 place-items-center rounded-xl border border-slate-200 text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 xl:hidden"
        >
          {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
      </nav>

      {menuOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-slate-200 bg-white px-5 py-4 shadow-lg shadow-slate-900/5 xl:hidden"
        >
          <div className="mx-auto grid max-w-7xl gap-1 sm:grid-cols-2">
            {navigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={closeMenu}
                className={linkClass}
              >
                {item.label}
              </NavLink>
            ))}
            <NavLink
              to="/admin/login"
              onClick={closeMenu}
              className={`${linkClass({ isActive: false })} inline-flex items-center gap-2`}
            >
              <LogIn size={15} aria-hidden="true" />
              Admin login
            </NavLink>
          </div>
        </div>
      )}
    </header>
  )
}

export default Navbar

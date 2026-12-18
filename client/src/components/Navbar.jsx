import { useEffect, useState } from 'react'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { useProfile } from '../contexts/profileContext.js'
import { formatDisplayName } from '../lib/formatDisplayName.js'

const navigation = [
  { label: 'About', to: '/about' },
  { label: 'Education', to: '/education' },
  { label: 'Expertise', to: '/skills' },
  { label: 'Projects', to: '/projects' },
  { label: 'Services', to: '/services' },
  { label: 'Blog', to: '/blog' },
  { label: 'Contact', to: '/contact' },
  { label: 'Admin Login', to: '/admin/login' },
]

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const { profile, settings } = useProfile()
  const name = formatDisplayName(profile?.full_name)
  const brandName = settings?.website_name || name

  const closeMenu = () => setMenuOpen(false)

  useEffect(() => {
    const updateScrollState = () => {
      setIsScrolled((current) => {
        const next = window.scrollY > 8
        return current === next ? current : next
      })
    }

    updateScrollState()
    window.addEventListener('scroll', updateScrollState, { passive: true })
    return () => window.removeEventListener('scroll', updateScrollState)
  }, [])

  return (
    <header className={`site-nav${isScrolled ? ' is-scrolled' : ''}`} id="top">
      <nav className="site-nav-inner" aria-label="Main navigation">
        <Link to="/" onClick={closeMenu} className="site-brand" aria-label={`${brandName}, home`}>
          {settings?.logo_url ? (
            <img className="site-brand-mark site-brand-logo" src={settings.logo_url} alt="" />
          ) : (
            <span className="site-brand-mark" aria-hidden="true">{name.slice(0, 1) || 'P'}.</span>
          )}
          <span>{brandName}</span>
        </Link>

        <div className="site-nav-links">
          {navigation.map(({ label, to }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `site-nav-link${isActive ? ' is-active' : ''}`}
            >
              {label}
            </NavLink>
          ))}
        </div>

        <Link to="/contact" className="site-nav-cta">
          Work inquiries <ArrowUpRight size={15} aria-hidden="true" />
        </Link>

        <button
          type="button"
          className="site-nav-toggle"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
      </nav>
      {menuOpen && (
        <div id="mobile-navigation" className="site-mobile-nav">
          {navigation.map(({ label, to }) => (
            <NavLink
              key={to}
              to={to}
              onClick={closeMenu}
              className={({ isActive }) => `site-mobile-link${isActive ? ' is-active' : ''}`}
            >
              {label}<ArrowUpRight size={15} aria-hidden="true" />
            </NavLink>
          ))}
          <Link to="/experience" onClick={closeMenu} className="site-mobile-link">
            Experience<ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      )}
    </header>
  )
}

export default Navbar

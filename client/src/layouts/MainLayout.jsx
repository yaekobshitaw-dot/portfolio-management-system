import { useLayoutEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Footer from '../components/Footer.jsx'
import Navbar from '../components/Navbar.jsx'
import { useProfile } from '../contexts/profileContext.js'

function MainLayout() {
  const { settings } = useProfile()
  const { pathname } = useLocation()
  const publicThemeRef = useRef(null)
  const isMaintenance = settings?.maintenance_mode === true

  useLayoutEffect(() => {
    const root = publicThemeRef.current
    if (
      isMaintenance ||
      !root ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined
    }

    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed')
          revealObserver.unobserve(entry.target)
        }
      })
    }, { threshold: 0.12, rootMargin: '0px 0px -24px 0px' })

    const observeRevealTargets = () => {
      root.querySelectorAll('[data-reveal]:not([data-reveal-observed])').forEach((element) => {
        element.setAttribute('data-reveal-observed', '')
        revealObserver.observe(element)
      })
    }

    root.classList.add('has-scroll-reveals')
    observeRevealTargets()
    const contentObserver = new MutationObserver(observeRevealTargets)
    contentObserver.observe(root, { childList: true, subtree: true })

    return () => {
      contentObserver.disconnect()
      revealObserver.disconnect()
      root.classList.remove('has-scroll-reveals')
      root.querySelectorAll('[data-reveal-observed]').forEach((element) => {
        element.removeAttribute('data-reveal-observed')
      })
    }
  }, [isMaintenance, pathname])

  return (
    <div
      ref={publicThemeRef}
      className={`public-theme flex min-h-screen flex-col${settings?.theme === 'light' ? ' theme-light' : ''}`}
      style={{ '--portfolio-accent': settings?.primary_color || '#78ff61' }}
    >
      {isMaintenance ? (
        <main className="maintenance-screen">
          {settings?.logo_url && <img src={settings.logo_url} alt="" className="mb-8 max-h-16 max-w-48 object-contain" />}
          <p className="ui-page-kicker">Under maintenance</p>
          <h1 className="mt-4 text-4xl font-semibold">We’ll be back soon.</h1>
          <p className="mt-4 max-w-xl leading-7 text-slate-400">
            {settings.maintenance_message || 'We are making a few improvements. Please check back soon.'}
          </p>
        </main>
      ) : (
        <>
          <a
            href="#main-content"
            className="sr-only z-[100] rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
          >
            Skip to content
          </a>
          <Navbar />
          <main id="main-content" className="flex-1">
            <Outlet />
          </main>
          <Footer />
        </>
      )}
    </div>
  )
}

export default MainLayout
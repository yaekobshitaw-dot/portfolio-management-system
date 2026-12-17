import { CodeXml, Globe, Mail } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useProfile } from '../contexts/profileContext.js'

const currentYear = new Date().getFullYear()

function Footer() {
  const { profile } = useProfile()
  const name = profile?.full_name?.trim() || 'Portfolio'
  const socialLinks = [
    profile?.github_url && { label: 'GitHub', href: profile.github_url, Icon: CodeXml },
    profile?.linkedin_url && { label: 'LinkedIn', href: profile.linkedin_url, Icon: Globe },
    profile?.website_url && { label: 'Website', href: profile.website_url, Icon: Globe },
  ].filter(Boolean)

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:px-8 md:grid-cols-[1.2fr_1fr_1fr] md:items-start">
        <div>
          <Link to="/" className="text-base font-semibold tracking-tight text-slate-950">
            {name}
          </Link>
          {profile?.headline && (
            <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
              {profile.headline}
            </p>
          )}
          {profile?.email && (
            <a
              href={`mailto:${profile.email}`}
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-800"
            >
              <Mail size={16} aria-hidden="true" />
              Contact by email
            </a>
          )}
        </div>

        <nav aria-label="Footer navigation">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
            Explore
          </h2>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {[
              ['About', '/about'],
              ['Projects', '/projects'],
              ['Experience', '/experience'],
              ['Contact', '/contact'],
            ].map(([label, to]) => (
              <Link key={to} to={to} className="text-slate-600 hover:text-blue-700">
                {label}
              </Link>
            ))}
          </div>
        </nav>

        {socialLinks.length > 0 && (
          <nav aria-label="Social links">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
              Find me online
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {socialLinks.map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  target="_blank"
                  rel="noreferrer"
                  className="grid size-10 place-items-center rounded-xl border border-slate-200 text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                >
                  <Icon size={17} aria-hidden="true" />
                </a>
              ))}
            </div>
          </nav>
        )}

        <p className="text-sm text-slate-500 md:col-span-3 md:border-t md:border-slate-200 md:pt-5">
          © {currentYear} {name}. All rights reserved.
        </p>
      </div>
    </footer>
  )
}

export default Footer

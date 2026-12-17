import { ArrowUpRight, CodeXml, Globe, Mail } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useProfile } from '../contexts/profileContext.js'
import { formatDisplayName } from '../lib/formatDisplayName.js'

const currentYear = new Date().getFullYear()

function Footer() {
  const { profile } = useProfile()
  const name = formatDisplayName(profile?.full_name)
  const socialLinks = [
    profile?.github_url && { label: 'GitHub', href: profile.github_url, Icon: CodeXml },
    profile?.linkedin_url && { label: 'LinkedIn', href: profile.linkedin_url, Icon: Globe },
    profile?.website_url && { label: 'Website', href: profile.website_url, Icon: Globe },
  ].filter(Boolean)

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-top">
          <div className="site-footer-brand">
            <Link to="/">{name}<span aria-hidden="true">.</span></Link>
            {profile?.headline && <p>{profile.headline}</p>}
            {profile?.email && (
              <a className="site-footer-email" href={`mailto:${profile.email}`}>
                <Mail size={15} aria-hidden="true" />{profile.email}
              </a>
            )}
          </div>
          <nav className="site-footer-nav" aria-label="Footer navigation">
            {[
              ['About', '/about'],
              ['Education', '/education'],
              ['Skills', '/skills'],
              ['Projects', '/projects'],
              ['Experience', '/experience'],
              ['Services', '/services'],
              ['Contact', '/contact'],
            ].map(([label, to]) => (
              <Link key={to} to={to}>{label}</Link>
            ))}
            <Link to="/admin/login">Admin Login</Link>
          </nav>
          {socialLinks.length > 0 && (
            <nav className="site-footer-socials" aria-label="Social links">
              <p>Elsewhere</p>
              {socialLinks.map(({ label, href, Icon }) => (
                <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label}>
                  <Icon size={17} aria-hidden="true" />
                </a>
              ))}
            </nav>
          )}
        </div>
        <div className="site-footer-bottom">
          <p>© {currentYear} {name}. All rights reserved.</p>
          <a
            href="#top"
            className="site-back-top"
            onClick={(event) => {
              event.preventDefault()
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          >
            Back to top <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  )
}

export default Footer

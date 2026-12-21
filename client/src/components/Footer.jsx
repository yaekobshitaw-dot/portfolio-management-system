import { ArrowUpRight, CodeXml, Globe, Mail } from 'lucide-react'
import { FaFacebook, FaLinkedin, FaYoutube } from 'react-icons/fa6'
import { Link } from 'react-router-dom'
import { useProfile } from '../contexts/profileContext.js'
import { formatDisplayName } from '../lib/formatDisplayName.js'

const currentYear = new Date().getFullYear()

function Footer() {
  const { profile, settings } = useProfile()
  const name = formatDisplayName(profile?.full_name)
  const footerBrand = settings?.website_name || name
  const copyright = (settings?.copyright_text || `© {year} {name}. All rights reserved.`)
    .replaceAll('{year}', String(currentYear))
    .replaceAll('{name}', footerBrand)
  const socialLinks = [
    profile?.github_url && { label: 'GitHub', href: profile.github_url, Icon: CodeXml },
    profile?.linkedin_url && {
      label: 'LinkedIn',
      href: profile.linkedin_url,
      Icon: FaLinkedin,
      iconColor: '#0A66C2',
    },
    profile?.website_url && { label: 'Website', href: profile.website_url, Icon: Globe },
    settings?.social_twitter_url && { label: 'X / Twitter', href: settings.social_twitter_url, Icon: Globe },
    settings?.social_instagram_url && { label: 'Instagram', href: settings.social_instagram_url, Icon: Globe },
    settings?.social_facebook_url && {
      label: 'Facebook',
      href: settings.social_facebook_url,
      Icon: FaFacebook,
      iconColor: '#1877F2',
    },
    settings?.social_youtube_url && {
      label: 'YouTube',
      href: settings.social_youtube_url,
      Icon: FaYoutube,
      iconColor: '#FF0000',
    },
  ].filter(Boolean)

  return (
    <footer className="site-footer" data-reveal>
      <div className="site-footer-inner">
        <div className="site-footer-top">
          <div className="site-footer-brand">
            <Link to="/">{footerBrand}<span aria-hidden="true">.</span></Link>
            {(settings?.footer_text || profile?.headline) && <p>{settings?.footer_text || profile.headline}</p>}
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
              ['Blog', '/blog'],
              ['Contact', '/contact'],
            ].map(([label, to]) => (
              <Link key={to} to={to}>{label}</Link>
            ))}
            {settings?.footer_show_admin_link !== false && <Link to="/admin/login">Admin Login</Link>}
          </nav>
          {socialLinks.length > 0 && (
            <nav className="site-footer-socials" aria-label="Social links">
              <p>Elsewhere</p>
              {socialLinks.map(({ label, href, Icon, iconColor }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Visit ${label} (opens in a new tab)`}
                >
                  <Icon size={17} color={iconColor} aria-hidden="true" />
                </a>
              ))}
            </nav>
          )}
        </div>
        <div className="site-footer-bottom">
          <p>{copyright}</p>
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

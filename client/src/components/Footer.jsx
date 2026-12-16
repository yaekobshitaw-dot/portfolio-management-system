import { BriefcaseBusiness, CodeXml, Mail } from 'lucide-react'
import { Link } from 'react-router-dom'

const socialLinks = [
  { label: 'GitHub', href: 'https://github.com', Icon: CodeXml },
  { label: 'LinkedIn', href: 'https://www.linkedin.com', Icon: BriefcaseBusiness },
  { label: 'Email', href: 'mailto:hello@example.com', Icon: Mail },
]

const currentYear = new Date().getFullYear()

function Footer() {
  return (
    <footer className="border-t border-white/5 bg-slate-950">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between">
        <Link to="/" className="text-sm font-semibold text-white">
          Fantaw Shitaw<span className="text-blue-400">.</span>
          <span className="mt-1 block font-normal text-slate-500">
            Thoughtful digital experiences, built with care.
          </span>
        </Link>
        <div className="flex items-center gap-3" aria-label="Social media links">
          {socialLinks.map(({ label, href, Icon }) => (
            <a
              key={label}
              href={href}
              aria-label={label}
              target={href.startsWith('http') ? '_blank' : undefined}
              rel={href.startsWith('http') ? 'noreferrer' : undefined}
              className="grid size-10 place-items-center rounded-full border border-white/10 text-slate-400 transition hover:border-blue-400/40 hover:text-blue-300"
            >
              <Icon size={17} aria-hidden="true" />
            </a>
          ))}
        </div>
        <p className="text-sm text-slate-500">
          © {currentYear} Fantaw Shitaw. All rights reserved.
        </p>
      </div>
    </footer>
  )
}

export default Footer
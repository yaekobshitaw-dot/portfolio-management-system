import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  CodeXml,
  Mail,
  MapPin,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import ProfileAvatar from '../components/ProfileAvatar.jsx'
import { useProfile } from '../contexts/profileContext.js'

function Home() {
  const { profile, error: profileError } = useProfile()
  const name = profile?.full_name?.trim() || 'Portfolio'
  const headline = profile?.headline?.trim() || 'Full Stack Developer'
  const cvContent = [
    name,
    headline,
    profile?.email,
    profile?.phone,
    profile?.location,
    profile?.bio,
    profile?.website_url,
    profile?.linkedin_url,
    profile?.github_url,
  ]
    .filter(Boolean)
    .join('\n')
  const cvUrl =
    profile?.resume_url ||
    (cvContent
      ? `data:text/plain;charset=utf-8,${encodeURIComponent(cvContent)}`
      : null)

  return (
    <div>
      <section className="home-hero relative isolate overflow-hidden">
        <div className="pointer-events-none absolute -left-48 top-10 -z-10 size-[34rem] rounded-full bg-blue-100/70 blur-[120px]" />
        <div className="pointer-events-none absolute -right-52 bottom-0 -z-10 size-[34rem] rounded-full bg-indigo-100/70 blur-[120px]" />

        <div className="mx-auto grid min-h-[min(760px,calc(100vh-5rem))] max-w-7xl items-center gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20 lg:py-20">
          <div className="order-2 max-w-2xl lg:order-1">
            <div className="ui-badge mb-6">
              <Sparkles size={14} aria-hidden="true" />
              Professional portfolio
            </div>
            <p className="ui-page-kicker">{headline}</p>
            <h1 className="mt-4 text-5xl font-bold leading-[1.04] tracking-tight text-slate-950 sm:text-6xl lg:text-7xl">
              Hello, I&apos;m
              <span className="mt-2 block text-blue-700">{name}.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              {profile?.bio ||
                'I create polished digital experiences by bringing thoughtful design and dependable engineering together. Explore my work, skills, and approach to building for the web.'}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              {cvUrl ? (
                <a
                  href={cvUrl}
                  download={profile?.resume_url ? undefined : `${name.replace(/\s+/g, '-')}-CV.txt`}
                  target={profile?.resume_url ? '_blank' : undefined}
                  rel={profile?.resume_url ? 'noreferrer' : undefined}
                  className="ui-button ui-button-primary px-5 py-3"
                >
                  <ArrowDown size={17} aria-hidden="true" />
                  Download CV
                </a>
              ) : (
                <span className="ui-button ui-button-secondary cursor-not-allowed opacity-60">
                  <ArrowDown size={17} aria-hidden="true" />
                  CV not available
                </span>
              )}
              <Link to="/projects" className="ui-button ui-button-secondary px-5 py-3">
                View projects <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link to="/contact" className="ui-button ui-button-outline px-5 py-3">
                Get in touch <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-600">
              {profile?.location && (
                <span className="inline-flex items-center gap-2">
                  <MapPin size={16} className="text-blue-600" aria-hidden="true" />
                  {profile.location}
                </span>
              )}
              {profile?.github_url && (
                <a
                  href={profile.github_url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub profile"
                  className="inline-flex items-center gap-2 hover:text-blue-700"
                >
                  <CodeXml size={18} aria-hidden="true" />
                  GitHub
                </a>
              )}
              {profile?.linkedin_url && (
                <a
                  href={profile.linkedin_url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LinkedIn profile"
                  className="inline-flex items-center gap-2 hover:text-blue-700"
                >
                  <BriefcaseBusiness size={17} aria-hidden="true" />
                  LinkedIn
                </a>
              )}
              {profile?.email && (
                <a
                  href={`mailto:${profile.email}`}
                  aria-label="Send an email"
                  className="inline-flex items-center gap-2 hover:text-blue-700"
                >
                  <Mail size={17} aria-hidden="true" />
                  Email
                </a>
              )}
            </div>
          </div>

          <div className="order-1 mx-auto w-full max-w-[28rem] lg:order-2">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border border-blue-100 bg-gradient-to-br from-white via-blue-50 to-indigo-50 p-3 shadow-2xl shadow-slate-900/10">
              <ProfileAvatar
                avatarUrl={profile?.avatar_url}
                name={name}
                shape="rounded"
                fit="contain"
                className="size-full text-8xl"
              />
              {profileError && (
                <p className="absolute bottom-5 left-5 right-5 rounded-xl bg-white/90 px-3 py-2 text-center text-xs text-slate-600" role="status">
                  Showing initials because profile details could not be loaded.
                </p>
              )}
              <div className="absolute bottom-7 right-7 grid size-12 place-items-center rounded-2xl border border-white bg-white/90 text-blue-700 shadow-lg">
                <ArrowUpRight size={21} aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-8 sm:grid-cols-3 sm:px-8">
          {[
            ['01', 'Discover', 'Understand the people and purpose behind each idea.'],
            ['02', 'Design', 'Shape clear, accessible experiences for every screen.'],
            ['03', 'Deliver', 'Build reliable products ready to grow and evolve.'],
          ].map(([number, title, description]) => (
            <div key={number} className="flex gap-4">
              <span className="pt-1 text-sm font-semibold text-blue-700">{number}</span>
              <div>
                <h2 className="font-semibold text-slate-900">{title}</h2>
                <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export default Home

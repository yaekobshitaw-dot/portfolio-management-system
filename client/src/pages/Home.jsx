import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Mail,
  MapPin,
  CodeXml,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import ProfileAvatar from '../components/ProfileAvatar.jsx'
import { useProfile } from '../contexts/profileContext.js'

const profileText = encodeURIComponent(
  'Fantaw Shitaw\nFull Stack Developer\n\nI build thoughtful, responsive web experiences with a focus on clear design and reliable code.\n\nPortfolio: Explore the Projects, Skills, and Experience pages for more information.',
)

function Home() {
  const { profile, error: profileError } = useProfile()

  return (
    <div>
      <section className="relative isolate overflow-hidden">
        <div className="pointer-events-none absolute -left-48 top-10 -z-10 size-[34rem] rounded-full bg-blue-600/10 blur-[120px]" />
        <div className="pointer-events-none absolute -right-52 bottom-0 -z-10 size-[34rem] rounded-full bg-indigo-500/10 blur-[120px]" />

        <div className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-7xl items-center gap-14 px-5 py-16 sm:px-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-20 lg:py-24">
          <div className="order-2 max-w-2xl lg:order-1">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/5 px-4 py-2 text-sm text-blue-200">
              <Sparkles size={15} aria-hidden="true" />
              Available for meaningful projects
            </div>
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.24em] text-blue-400">
              Full Stack Developer
            </p>
            <h1 className="text-5xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-7xl">
              Hello, I&apos;m
              <span className="mt-2 block bg-gradient-to-r from-blue-300 to-cyan-300 bg-clip-text text-transparent">
                Fantaw Shitaw.
              </span>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-slate-400">
              I create polished digital experiences by bringing thoughtful design and dependable
              engineering together. Explore my work, skills, and approach to building for the web.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              <a
                href={`data:text/plain;charset=utf-8,${profileText}`}
                download="Fantaw-Shitaw-CV.txt"
                className="inline-flex items-center gap-2 rounded-full bg-blue-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:-translate-y-0.5 hover:bg-blue-400"
              >
                <ArrowDown size={17} aria-hidden="true" />
                Download CV
              </a>
              <Link
                to="/projects"
                className="inline-flex items-center gap-2 rounded-full border border-white/10 px-6 py-3.5 text-sm font-semibold text-white transition hover:border-blue-400/50 hover:bg-white/5"
              >
                View projects <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-400">
              <span className="inline-flex items-center gap-2">
                <MapPin size={16} className="text-blue-400" aria-hidden="true" />
                Open to remote opportunities
              </span>
              <span className="hidden h-4 w-px bg-white/10 sm:block" />
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                aria-label="GitHub profile"
                className="transition hover:text-blue-300"
              >
                <CodeXml size={19} aria-hidden="true" />
              </a>
              <a
                href="https://www.linkedin.com"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn profile"
                className="transition hover:text-blue-300"
              >
                <BriefcaseBusiness size={19} aria-hidden="true" />
              </a>
              <a
                href="mailto:hello@example.com"
                aria-label="Send an email"
                className="transition hover:text-blue-300"
              >
                <Mail size={19} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="order-1 mx-auto w-full max-w-[30rem] lg:order-2">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-blue-500/20 via-slate-900 to-indigo-500/20 p-3 shadow-2xl shadow-blue-950/30">
              <ProfileAvatar
                avatarUrl={profile?.avatar_url}
                name={profile?.full_name || 'Fantaw Shitaw'}
                shape="rounded"
                fit="contain"
                className="size-full text-8xl shadow-[0_0_80px_rgba(59,130,246,0.2)]"
              />
              {profileError && (
                <p className="absolute bottom-5 left-5 right-5 text-center text-xs text-slate-400" role="status">
                  Showing initials because profile details could not be loaded.
                </p>
              )}
              <div className="absolute bottom-7 right-7 grid size-12 place-items-center rounded-2xl border border-white/10 bg-slate-900/80 text-blue-300 shadow-xl backdrop-blur">
                <ArrowUpRight size={21} aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-white/5 bg-slate-900/40">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-8 sm:grid-cols-3 sm:px-8">
          {[
            ['01', 'Discover', 'Understand the people and purpose behind each idea.'],
            ['02', 'Design', 'Shape clear, accessible experiences for every screen.'],
            ['03', 'Deliver', 'Build reliable products ready to grow and evolve.'],
          ].map(([number, title, description]) => (
            <div key={number} className="flex gap-4">
              <span className="pt-1 text-sm font-semibold text-blue-400">{number}</span>
              <div>
                <h2 className="font-semibold text-white">{title}</h2>
                <p className="mt-1 text-sm leading-6 text-slate-400">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export default Home
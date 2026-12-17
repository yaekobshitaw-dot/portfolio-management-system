import { ArrowUpRight, Compass, Heart, Lightbulb, Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import ProfileAvatar from '../components/ProfileAvatar.jsx'
import { useProfile } from '../contexts/profileContext.js'

const values = [
  {
    Icon: Lightbulb,
    title: 'Curious by nature',
    description: 'I enjoy learning new tools and finding thoughtful solutions to tricky problems.',
  },
  {
    Icon: Heart,
    title: 'People first',
    description: 'Useful products start with empathy, accessibility, and a clear understanding of people.',
  },
  {
    Icon: Target,
    title: 'Quality in the details',
    description: 'Readable code and considered interactions make a lasting difference.',
  },
]

function About() {
  const { profile, error: profileError } = useProfile()
  const name = profile?.full_name?.trim() || 'Portfolio'

  return (
    <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-20">
      <div className="grid items-center gap-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-16">
        <aside className="mx-auto w-full max-w-[30rem]">
          <ProfileAvatar
            avatarUrl={profile?.avatar_url}
            name={name}
            shape="rounded"
            fit="contain"
            className="aspect-[4/5] w-full text-8xl shadow-2xl shadow-blue-950/30"
          />
          <p className="mt-3 text-center text-sm font-medium text-slate-300">
            Profile photo
          </p>
          {profileError && (
            <p className="mt-2 text-center text-xs text-slate-500" role="status">
              Showing initials because profile details could not be loaded.
            </p>
          )}
        </aside>

        <div className="max-w-3xl">
          <p className="ui-page-kicker">About me</p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl">
            {profile?.headline || 'Thoughtful work, built around people.'}
          </h1>
          <p className="mt-6 text-lg leading-8 text-slate-400">
            {profile?.bio ||
              `I’m ${name}, a full stack developer who enjoys turning ideas into clear, dependable web experiences. I care about how a product feels to use just as much as how well it works behind the scenes.`}
          </p>
          <p className="mt-4 leading-7 text-slate-400">
            My approach is collaborative and practical: understand the goal, break down the problem,
            and build a solution that is easy to use today and straightforward to maintain tomorrow.
            This portfolio is a snapshot of the skills and values I bring to a project.
          </p>
        </div>
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_0.8fr]">
        <div className="grid gap-4 sm:grid-cols-3">
          {values.map(({ Icon, title, description }) => (
            <article
              key={title}
              className="rounded-2xl border border-white/10 bg-slate-900/60 p-5"
            >
              <span className="grid size-11 place-items-center rounded-xl bg-blue-500/10 text-blue-300">
                <Icon size={20} aria-hidden="true" />
              </span>
              <h2 className="mt-5 font-semibold text-white">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
            </article>
          ))}
        </div>

        <aside className="rounded-2xl border border-blue-400/15 bg-gradient-to-br from-blue-500/10 to-slate-900/60 p-6 sm:p-8">
          <div className="flex items-center gap-3 text-blue-300">
            <Compass size={20} aria-hidden="true" />
            <h2 className="font-semibold">A little more about me</h2>
          </div>
          <dl className="mt-6 divide-y divide-white/10">
            {[
            ['Role', profile?.headline || 'Full Stack Developer'],
              ['Focus', 'Web applications & digital products'],
              ['Working style', 'Collaborative, curious, detail-oriented'],
            ...(profile?.location ? [['Location', profile.location]] : []),
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col gap-1 py-4 sm:flex-row sm:justify-between">
                <dt className="text-sm text-slate-500">{label}</dt>
                <dd className="text-sm font-medium text-slate-200 sm:text-right">{value}</dd>
              </div>
            ))}
          </dl>
          <Link
            to="/contact"
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-300 transition hover:text-blue-200"
          >
            Get in touch <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </aside>
      </div>
    </section>
  )
}

export default About
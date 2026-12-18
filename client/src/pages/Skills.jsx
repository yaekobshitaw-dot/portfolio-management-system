import { useEffect, useState } from 'react'
import { Braces, Code2, Database, LoaderCircle, Server } from 'lucide-react'
import { adminRequest } from '../lib/adminApi.js'

const getCategoryIcon = (category) => {
  const normalized = category.toLowerCase()
  if (normalized.includes('database')) return Database
  if (normalized.includes('backend') || normalized.includes('server')) return Server
  if (normalized.includes('frontend') || normalized.includes('programming')) return Code2
  return Braces
}

function Skills() {
  const [skills, setSkills] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    adminRequest('/api/skills')
      .then((response) => {
        if (!Array.isArray(response?.data)) {
          throw new Error('The server returned invalid skills data.')
        }
        if (active) {
          setSkills(response.data)
          setError('')
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message || 'Skills are unavailable right now.')
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [reloadKey])

  const skillGroups = skills.reduce((groups, skill) => {
    const title = skill.category?.trim() || 'Other'
    let group = groups.find((item) => item.title === title)
    if (!group) {
      group = { title, skills: [] }
      groups.push(group)
    }
    group.skills.push(skill)
    return groups
  }, [])

  return (
    <section className="public-route skills-route" data-reveal>
      <div className="max-w-2xl">
        <p className="ui-page-kicker">Skills</p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Tools for turning ideas into products.
        </h1>
        <p className="mt-5 leading-7 text-slate-400">
          Technical skills and proficiency levels listed in my portfolio.
        </p>
      </div>

      <div className="mt-12">
        {loading ? (
          <div
            className="flex min-h-48 items-center justify-center gap-3 rounded-2xl border border-white/10 bg-slate-900/50 text-sm text-slate-400"
            role="status"
          >
            <LoaderCircle className="animate-spin text-blue-400" size={20} aria-hidden="true" />
            Loading skills…
          </div>
        ) : error ? (
          <div
            className="rounded-2xl border border-rose-400/20 bg-rose-400/5 p-6 text-sm text-rose-200"
            role="alert"
          >
            <p>{error}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true)
                setError('')
                setReloadKey((key) => key + 1)
              }}
              className="mt-4 rounded-lg border border-rose-300/20 px-3 py-2 font-medium transition hover:bg-rose-400/10"
            >
              Try again
            </button>
          </div>
        ) : skillGroups.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-slate-900/50 px-6 py-12 text-center">
            <span className="mx-auto grid size-11 place-items-center rounded-xl border border-blue-400/20 bg-slate-950 text-blue-300">
              <Code2 size={20} aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-white">Skills coming soon</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">
              There are no skills to display yet. Please check back later.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {skillGroups.map(({ title, skills: groupSkills }, index) => {
              const Icon = getCategoryIcon(title)

              return (
                <article
                  key={title}
                  className="skills-group rounded-2xl border border-white/10 bg-slate-900/50 p-6 sm:p-8"
                  data-reveal
                  style={{ '--reveal-delay': `${Math.min(index, 6) * 70}ms` }}
                >
                  <div className="flex items-center gap-4">
                    <span className="grid size-12 place-items-center rounded-xl bg-blue-500/10 text-blue-300">
                      <Icon size={22} aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="text-lg font-semibold text-white">{title}</h2>
                      <p className="mt-1 text-sm text-slate-500">Skills and proficiency</p>
                    </div>
                  </div>
                  <div className="skill-bars mt-7 space-y-5">
                    {groupSkills.map((skill) => (
                      <div key={skill.name}>
                        <div className="mb-2 flex items-center justify-between gap-4 text-sm">
                          <span className="font-medium text-slate-200">{skill.name}</span>
                          <span className="text-slate-500">
                            {skill.proficiency == null ? 'Not rated' : `${skill.proficiency}%`}
                          </span>
                        </div>
                        {skill.proficiency != null && (
                          <div
                            className="h-2 overflow-hidden rounded-full bg-slate-800"
                            role="progressbar"
                            aria-label={`${skill.name} proficiency`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={skill.proficiency}
                          >
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-300"
                              style={{ width: `${skill.proficiency}%` }}
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}

export default Skills

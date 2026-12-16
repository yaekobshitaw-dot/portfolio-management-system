import { useEffect, useState } from 'react'
import {
  ArrowUpRight,
  BriefcaseBusiness,
  CodeXml,
  ExternalLink,
  LoaderCircle,
  Star,
} from 'lucide-react'
import { adminRequest } from '../lib/adminApi.js'

const statusLabels = {
  planned: 'Planned',
  in_progress: 'In progress',
  completed: 'Completed',
}

function Projects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    adminRequest('/api/projects')
      .then((response) => {
        if (active) {
          setProjects(Array.isArray(response?.data) ? response.data : [])
          setError('')
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message || 'Projects are unavailable right now.')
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

  return (
    <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-blue-400">Projects</p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl">
          A few things I&apos;ve been building.
        </h1>
        <p className="mt-5 leading-7 text-slate-400">
          A selection of projects, experiments, and work in progress.
        </p>
      </div>

      <div className="mt-12">
        {loading ? (
          <div
            className="flex min-h-48 items-center justify-center gap-3 rounded-2xl border border-white/10 bg-slate-900/50 text-sm text-slate-400"
            role="status"
          >
            <LoaderCircle className="animate-spin text-blue-400" size={20} aria-hidden="true" />
            Loading projects…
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
        ) : projects.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-slate-900/50 px-6 py-12 text-center">
            <span className="mx-auto grid size-11 place-items-center rounded-xl border border-blue-400/20 bg-slate-950 text-blue-300">
              <BriefcaseBusiness size={20} aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-white">Projects coming soon</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">
              There are no projects to display yet. Please check back later.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <article
                key={project.slug || project.title}
                className="group overflow-hidden rounded-2xl border border-white/10 bg-slate-900/50 transition duration-300 hover:-translate-y-1 hover:border-blue-400/30"
              >
                <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden bg-gradient-to-br from-blue-500/25 via-indigo-500/10 to-slate-900">
                  {project.image_url ? (
                    <img
                      src={project.image_url}
                      alt={`${project.title} project`}
                      loading="lazy"
                      className="absolute inset-0 size-full object-cover transition duration-300 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <BriefcaseBusiness size={40} className="text-blue-200/50" aria-hidden="true" />
                  )}
                  {project.is_featured && (
                    <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-amber-200/20 bg-slate-950/75 px-3 py-1.5 text-xs font-medium text-amber-200 backdrop-blur-sm">
                      <Star size={13} aria-hidden="true" />
                      Featured
                    </span>
                  )}
                  <span className="absolute bottom-4 right-4 grid size-10 place-items-center rounded-full border border-white/10 bg-slate-950/60 text-blue-200 backdrop-blur-sm">
                    <ArrowUpRight size={18} aria-hidden="true" />
                  </span>
                </div>

                <div className="p-6">
                  <span className="text-xs font-semibold tracking-[0.16em] text-blue-400">
                    {statusLabels[project.status] || 'Project'}
                  </span>
                  <h2 className="mt-3 text-xl font-semibold text-white">{project.title}</h2>
                  {project.summary && (
                    <p className="mt-3 min-h-12 text-sm leading-6 text-slate-400">
                      {project.summary}
                    </p>
                  )}
                  {project.description && (
                    <p className={`${project.summary ? 'mt-2' : 'mt-3'} text-sm leading-6 text-slate-400`}>
                      {project.description}
                    </p>
                  )}
                  {project.technologies?.length > 0 && (
                    <div className="mt-5 flex flex-wrap gap-2">
                      {project.technologies.map((technology) => (
                        <span
                          key={technology}
                          className="rounded-md border border-white/10 px-2.5 py-1 text-xs text-slate-400"
                        >
                          {technology}
                        </span>
                      ))}
                    </div>
                  )}
                  {(project.project_url || project.source_url) && (
                    <div className="mt-6 flex flex-wrap gap-4 border-t border-white/5 pt-5">
                      {project.project_url && (
                        <a
                          href={project.project_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 transition hover:text-blue-300"
                        >
                          <ExternalLink size={15} aria-hidden="true" />
                          Live project
                        </a>
                      )}
                      {project.source_url && (
                        <a
                          href={project.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 transition hover:text-blue-300"
                        >
                          <CodeXml size={15} aria-hidden="true" />
                          Source
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default Projects

import { useEffect, useState } from 'react'
import { ArrowUpRight, BriefcaseBusiness, LoaderCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { adminRequest } from '../lib/adminApi.js'

const formatDate = (date) =>
  date
    ? new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
      })
    : ''

function Experience() {
  const [experiences, setExperiences] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    adminRequest('/api/experiences')
      .then((response) => {
        if (!Array.isArray(response?.data)) {
          throw new Error('The server returned invalid experience data.')
        }
        if (active) {
          setExperiences(response.data)
          setError('')
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message || 'Experience information is unavailable right now.')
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
    <section className="public-route experience-route" data-reveal>
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="ui-page-kicker">Experience</p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl">
            A path shaped by building.
          </h1>
          <p className="mt-5 leading-7 text-slate-400">
            Experience records and professional history from my portfolio.
          </p>
        </div>
        <Link
          to="/contact"
          className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-blue-300 transition hover:text-blue-200"
        >
          Let&apos;s work together <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <div className="relative mt-12 max-w-4xl space-y-5 before:absolute before:bottom-8 before:left-5 before:top-8 before:w-px before:bg-blue-400/20 sm:before:left-7">
        {loading ? (
          <div
            className="flex min-h-48 items-center justify-center gap-3 rounded-2xl border border-white/10 bg-slate-900/50 text-sm text-slate-400"
            role="status"
          >
            <LoaderCircle className="animate-spin text-blue-400" size={20} aria-hidden="true" />
            Loading experience…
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
        ) : experiences.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-slate-900/50 px-6 py-12 text-center">
            <span className="mx-auto grid size-11 place-items-center rounded-xl border border-blue-400/20 bg-slate-950 text-blue-300">
              <BriefcaseBusiness size={20} aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-white">Experience coming soon</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">
              There are no experience records to display yet. Please check back later.
            </p>
          </div>
        ) : (
          experiences.map((record, index) => {
            const periodStart = formatDate(record.start_date)
            const periodEnd = record.is_current ? 'Present' : formatDate(record.end_date)
            const period = [periodStart, periodEnd].filter(Boolean).join(' – ')

            return (
              <article
                key={`${record.company}-${record.job_title}-${record.start_date || index}`}
                className="relative experience-record rounded-2xl border border-white/10 bg-slate-900/50 p-5 pl-16 sm:p-7 sm:pl-20"
                data-reveal
                style={{ '--reveal-delay': `${Math.min(index, 6) * 70}ms` }}
              >
                <span className="absolute left-0 top-6 grid size-10 place-items-center rounded-xl border border-blue-400/20 bg-slate-950 text-blue-300 sm:left-2">
                  <BriefcaseBusiness size={18} aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="text-xl font-semibold text-white">{record.job_title}</h2>
                    <p className="mt-1 text-sm text-blue-300">{record.company}</p>
                    {(record.employment_type || record.location) && (
                      <p className="mt-2 text-sm text-slate-400">
                        {[record.employment_type, record.location].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                  {period && (
                    <span className="w-fit rounded-full border border-white/10 px-3 py-1 text-xs text-slate-400">
                      {period}
                    </span>
                  )}
                </div>
                {record.description && (
                  <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-400">
                    {record.description}
                  </p>
                )}
              </article>
            )
          })
        )}
      </div>
    </section>
  )
}

export default Experience

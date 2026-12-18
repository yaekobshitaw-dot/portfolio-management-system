import { useEffect, useState } from 'react'
import { ArrowUpRight, GraduationCap, LoaderCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { adminRequest } from '../lib/adminApi.js'

const formatDate = (date) =>
  date
    ? new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
      })
    : ''

function Education() {
  const [education, setEducation] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    adminRequest('/api/education', { token: null })
      .then((response) => {
        if (!Array.isArray(response?.data)) {
          throw new Error('The server returned invalid education data.')
        }
        if (active) {
          setEducation(response.data)
          setError('')
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message || 'Education information is unavailable right now.')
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
    <section className="public-route education-route" data-reveal>
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="ui-page-kicker">Education</p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Learning that keeps moving.
          </h1>
          <p className="mt-5 leading-7 text-slate-400">
            Education records and study details from my portfolio.
          </p>
        </div>
        <Link
          to="/contact"
          className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-blue-300 hover:text-blue-200"
        >
          Connect with me <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <div className="relative mt-12 space-y-5 before:absolute before:bottom-8 before:left-[1.375rem] before:top-8 before:w-px before:bg-blue-400/20 sm:before:left-[1.625rem]">
        {loading ? (
          <div
            className="flex min-h-48 items-center justify-center gap-3 rounded-2xl border border-white/10 bg-slate-900/50 text-sm text-slate-400"
            role="status"
          >
            <LoaderCircle className="animate-spin text-blue-400" size={20} aria-hidden="true" />
            Loading education…
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-400/20 bg-rose-400/5 p-6 text-sm text-rose-200" role="alert">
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
        ) : education.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-slate-900/50 px-6 py-12 text-center">
            <span className="mx-auto grid size-11 place-items-center rounded-xl border border-blue-400/20 bg-slate-950 text-blue-300">
              <GraduationCap size={20} aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-white">Education details coming soon</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">
              There are no education records to display yet. Please check back later.
            </p>
          </div>
        ) : (
          education.map((record, index) => {
            const periodStart = formatDate(record.start_date)
            const periodEnd = record.is_current ? 'Present' : formatDate(record.end_date)
            const period = [periodStart, periodEnd].filter(Boolean).join(' – ') || 'Dates not provided'
            const title = record.degree || record.field_of_study || 'Education'
            const tag = record.field_of_study || 'Education'

            return (
              <article
                key={`${record.institution}-${record.start_date || index}`}
                className="relative education-record ml-0 rounded-2xl border border-white/10 bg-slate-900/50 p-5 pl-16 sm:p-7 sm:pl-20"
                data-reveal
                style={{ '--reveal-delay': `${Math.min(index, 6) * 70}ms` }}
              >
                <span className="absolute left-2 top-7 grid size-11 place-items-center rounded-xl border border-blue-400/20 bg-slate-950 text-blue-300 sm:left-2.5">
                  <GraduationCap size={20} aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-400">
                      Formal education
                    </p>
                    <h2 className="mt-2 text-xl font-semibold text-white">{title}</h2>
                    <p className="mt-1 text-sm text-slate-400">{record.institution}</p>
                  </div>
                  <span className="w-fit rounded-full border border-white/10 px-3 py-1 text-xs text-slate-400">
                    {period}
                  </span>
                </div>
                {record.description && (
                  <p className="mt-4 max-w-3xl text-sm leading-6 text-slate-400">{record.description}</p>
                )}
                <span className="mt-4 inline-flex rounded-md bg-blue-400/10 px-2.5 py-1 text-xs font-medium text-blue-200">
                  {tag}
                </span>
              </article>
            )
          })
        )}
      </div>
    </section>
  )
}

export default Education

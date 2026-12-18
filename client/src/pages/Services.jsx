import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Braces,
  BriefcaseBusiness,
  Code2,
  Database,
  Globe,
  LayoutDashboard,
  Lightbulb,
  LoaderCircle,
  MonitorSmartphone,
  Palette,
  Server,
  Smartphone,
  Wrench,
  Zap,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { adminRequest } from '../lib/adminApi.js'

const serviceIcons = {
  Braces,
  BriefcaseBusiness,
  Code2,
  Database,
  Globe,
  LayoutDashboard,
  Lightbulb,
  MonitorSmartphone,
  Palette,
  Server,
  Smartphone,
  Wrench,
  Zap,
}

function Services() {
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    adminRequest('/api/services')
      .then((response) => {
        if (!Array.isArray(response?.data)) {
          throw new Error('The server returned invalid services data.')
        }
        if (active) {
          setServices(response.data)
          setError('')
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message || 'Services are unavailable right now.')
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
    <section className="public-route services-route" data-reveal>
      <div className="max-w-2xl">
        <p className="ui-page-kicker">Services</p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl">
          From first idea to finished experience.
        </h1>
        <p className="mt-5 leading-7 text-slate-400">
          Active services listed in the portfolio.
        </p>
      </div>

      <div className="mt-12">
        {loading ? (
          <div
            className="flex min-h-48 items-center justify-center gap-3 rounded-2xl border border-white/10 bg-slate-900/50 text-sm text-slate-400"
            role="status"
          >
            <LoaderCircle className="animate-spin text-blue-400" size={20} aria-hidden="true" />
            Loading services…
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
        ) : services.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-slate-900/50 px-6 py-12 text-center">
            <span className="mx-auto grid size-11 place-items-center rounded-xl border border-blue-400/20 bg-slate-950 text-blue-300">
              <Wrench size={20} aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-white">Services coming soon</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">
              There are no services to display yet. Please check back later.
            </p>
          </div>
        ) : (
          <div className="service-page-index">
            {services.map((service, index) => {
              const Icon = serviceIcons[service.icon] || Wrench
              const number = String(index + 1).padStart(2, '0')

              return (
                <article
                  key={service.id || `${service.title}-${index}`}
                  className="service-page-row group"
                  data-reveal
                  style={{ '--reveal-delay': `${Math.min(index, 6) * 70}ms` }}
                >
                  <span className="service-page-number">{number}</span>
                  <div>
                    <h2>{service.title}</h2>
                    {service.description && <p>{service.description}</p>}
                  </div>
                  <Icon size={20} aria-hidden="true" />
                </article>
              )
            })}
          </div>
        )}
      </div>

      <div className="mt-12 flex flex-col gap-5 rounded-2xl border border-blue-400/15 bg-gradient-to-r from-blue-500/10 to-indigo-500/5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <h2 className="text-xl font-semibold text-white">Have a project in mind?</h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            Let&apos;s talk about what you&apos;re building and how I can help.
          </p>
        </div>
        <Link
          to="/contact"
          className="inline-flex w-fit items-center gap-2 rounded-full bg-blue-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-400"
        >
          Start a conversation <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}

export default Services

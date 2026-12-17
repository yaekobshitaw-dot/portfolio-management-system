import { useEffect, useState } from 'react'
import {
  AlertCircle,
  BriefcaseBusiness,
  Code2,
  GraduationCap,
  LoaderCircle,
  FolderKanban,
  MessageSquare,
  RefreshCw,
  Sparkles,
  Wrench,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import ProfileAvatar from '../../components/ProfileAvatar.jsx'
import { useAdminAuth } from '../../contexts/adminAuth.js'
import { useProfile } from '../../contexts/profileContext.js'
import { adminRequest } from '../../lib/adminApi.js'

const statistics = [
  { key: 'projects', label: 'Non-archived projects', icon: FolderKanban },
  { key: 'skills', label: 'Skills', icon: Code2 },
  { key: 'education', label: 'Education records', icon: GraduationCap },
  { key: 'experiences', label: 'Experiences', icon: BriefcaseBusiness },
  { key: 'services', label: 'Active services', icon: Wrench },
  { key: 'newMessages', label: 'New messages', icon: MessageSquare },
]

function AdminDashboard() {
  const { admin, token } = useAdminAuth()
  const { profile, error: profileError } = useProfile()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const profileName = admin?.full_name || profile?.full_name || 'Portfolio admin'

  useEffect(() => {
    let active = true

    adminRequest('/api/admin/dashboard/stats', { token })
      .then((response) => {
        if (active) {
          setStats(response?.data ?? null)
          setError('')
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message || 'Unable to load dashboard statistics.')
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
  }, [reloadKey, token])

  const hasStatistics = stats && statistics.every(({ key }) => Number.isFinite(stats[key]))
  const isEmpty = hasStatistics && statistics.every(({ key }) => stats[key] === 0)

  return (
    <div>
      <section className="relative overflow-hidden rounded-3xl border border-blue-300/10 bg-gradient-to-br from-blue-500/12 via-slate-900 to-indigo-500/10 p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-20 size-64 rounded-full bg-blue-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-300/15 bg-blue-400/5 px-3 py-1.5 text-xs font-medium text-blue-200">
              <Sparkles size={14} aria-hidden="true" />
              Admin overview
            </div>
            <h1 className="mt-5 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Welcome back{admin?.full_name ? `, ${admin.full_name}` : ''}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400 sm:text-base">
              Manage your professional portfolio from one place. See a live overview of your
              portfolio content and incoming messages.
            </p>
            <Link
              to="/"
              className="mt-6 inline-flex items-center rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-blue-300/30 hover:bg-white/10 hover:text-white"
            >
              View public portfolio
            </Link>
          </div>
          <div className="flex items-center gap-3 self-start rounded-2xl border border-white/10 bg-slate-950/40 p-3 sm:self-center">
            <ProfileAvatar
              avatarUrl={profile?.avatar_url}
              name={profileName}
              className="size-12 text-base"
            />
            <div>
              <p className="text-sm font-medium text-white">{profileName}</p>
              <p className="mt-0.5 text-xs text-slate-500">Portfolio profile</p>
              {profileError && (
                <p className="mt-1 text-xs text-amber-200" role="status">
                  Showing initials; profile unavailable.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mt-9" aria-labelledby="overview-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="overview-heading" className="text-lg font-semibold text-white">
              Portfolio overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Current counts for your portfolio content and new messages.
            </p>
          </div>
          <span className="rounded-full border border-emerald-300/10 bg-emerald-400/5 px-3 py-1.5 text-xs text-emerald-200">
            Live statistics
          </span>
        </div>

        {error && (
          <div
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"
            role="alert"
          >
            <span className="flex items-start gap-2">
              <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
              {error}
            </span>
            <button
              type="button"
              onClick={() => {
                setLoading(true)
                setError('')
                setReloadKey((key) => key + 1)
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-rose-300/20 px-3 py-1.5 text-xs font-medium transition hover:bg-rose-300/10"
            >
              <RefreshCw size={14} aria-hidden="true" />
              Try again
            </button>
          </div>
        )}

        {isEmpty && !loading && (
          <p
            className="mb-4 rounded-xl border border-blue-300/10 bg-blue-400/5 px-4 py-3 text-sm text-blue-100"
            role="status"
          >
            No portfolio data yet. Add portfolio details to see them reflected here.
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {statistics.map(({ key, label, icon: Icon }) => (
            <article
              key={key}
              className="rounded-2xl border border-white/8 bg-gradient-to-br from-slate-900/90 to-slate-900/50 p-5 transition hover:border-blue-300/15"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-400">{label}</p>
                <span className="grid size-9 place-items-center rounded-xl border border-blue-300/10 bg-blue-400/5 text-blue-300">
                  <Icon size={17} aria-hidden="true" />
                </span>
              </div>
              <p className="mt-5 text-3xl font-semibold tracking-tight text-white" aria-label={`${label}: ${loading ? 'loading' : hasStatistics ? stats[key] : 'unavailable'}`}>
                {loading ? (
                  <LoaderCircle className="animate-spin text-blue-400" size={27} aria-label="Loading" />
                ) : hasStatistics ? (
                  stats[key].toLocaleString()
                ) : (
                  '—'
                )}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                {loading ? 'Loading statistics…' : hasStatistics ? 'Live count' : 'Unavailable'}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-8 rounded-2xl border border-white/8 bg-slate-900/65 p-6 sm:p-7">
        <div className="flex items-start gap-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/8 bg-white/[0.03] text-slate-400">
            <MessageSquare size={18} aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-semibold text-white">Recent activity</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Activity will be shown here when an admin activity endpoint is connected.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}

export default AdminDashboard

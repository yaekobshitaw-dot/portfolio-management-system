import {
  BriefcaseBusiness,
  Eye,
  FolderKanban,
  MessageSquare,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import ProfileAvatar from '../../components/ProfileAvatar.jsx'
import { useAdminAuth } from '../../contexts/adminAuth.js'
import { useProfile } from '../../contexts/profileContext.js'

const statistics = [
  { label: 'Profile views', icon: Eye },
  { label: 'Projects', icon: FolderKanban },
  { label: 'Messages', icon: MessageSquare },
  { label: 'Services', icon: BriefcaseBusiness },
]

function AdminDashboard() {
  const { admin } = useAdminAuth()
  const { profile, error: profileError } = useProfile()
  const profileName = admin?.full_name || profile?.full_name || 'Portfolio admin'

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
              Manage your professional portfolio from one place. Overview metrics will appear here
              when the corresponding admin endpoints are available.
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
              Statistics are placeholders until portfolio endpoints are connected.
            </p>
          </div>
          <span className="rounded-full border border-white/8 bg-white/[0.03] px-3 py-1.5 text-xs text-slate-500">
            Awaiting live data
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statistics.map(({ label, icon: Icon }) => (
            <article
              key={label}
              className="rounded-2xl border border-white/8 bg-slate-900/65 p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-400">{label}</p>
                <span className="grid size-9 place-items-center rounded-xl border border-blue-300/10 bg-blue-400/5 text-blue-300">
                  <Icon size={17} aria-hidden="true" />
                </span>
              </div>
              <p className="mt-5 text-3xl font-semibold tracking-tight text-white" aria-label={`${label} unavailable`}>
                —
              </p>
              <p className="mt-2 text-xs text-slate-600">Not connected</p>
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

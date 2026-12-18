import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowUpRight,
  BriefcaseBusiness,
  Code2,
  FolderKanban,
  GraduationCap,
  LoaderCircle,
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

const statisticCards = [
  { key: 'projects', label: 'Projects', icon: FolderKanban, tone: 'blue' },
  { key: 'skills', label: 'Skills', icon: Code2, tone: 'cyan' },
  { key: 'education', label: 'Education', icon: GraduationCap, tone: 'purple' },
  { key: 'experiences', label: 'Experience', icon: BriefcaseBusiness, tone: 'indigo' },
  { key: 'services', label: 'Active services', icon: Wrench, tone: 'emerald' },
  { key: 'newMessages', label: 'New messages', icon: MessageSquare, tone: 'pink' },
]

const chartColors = {
  blue: '#3b82f6',
  cyan: '#22d3ee',
  purple: '#a855f7',
  indigo: '#818cf8',
  emerald: '#34d399',
  pink: '#f472b6',
  amber: '#fbbf24',
  slate: '#64748b',
}

const analyticsEndpoints = [
  { key: 'projects', path: '/api/admin/projects', label: 'Project analytics' },
  { key: 'skills', path: '/api/admin/skills', label: 'Skill analytics' },
  { key: 'services', path: '/api/admin/services', label: 'Service analytics' },
  { key: 'readMessages', path: '/api/admin/messages?status=read&page=1', label: 'Read message count' },
  { key: 'repliedMessages', path: '/api/admin/messages?status=replied&page=1', label: 'Replied message count' },
  { key: 'archivedMessages', path: '/api/admin/messages?status=archived&page=1', label: 'Archived message count' },
]

function getArrayData(response, label) {
  if (!Array.isArray(response?.data)) {
    throw new Error(`The server returned invalid ${label.toLowerCase()} data.`)
  }
  return response.data
}

function getMessageTotal(response) {
  const total = Number(response?.meta?.total)
  if (!Number.isFinite(total) || total < 0) {
    throw new Error('The server returned an invalid message count.')
  }
  return total
}

function getProjectSlices(projects) {
  const projectsByStatus = new Map()
  projects
    .filter((project) => project.status !== 'archived')
    .forEach((project) => {
      const label =
        project.status === 'completed'
          ? 'Completed'
          : project.status === 'in_progress'
            ? 'In progress'
            : project.status === 'planned'
              ? 'Planned'
              : 'Other'
      projectsByStatus.set(label, (projectsByStatus.get(label) || 0) + 1)
    })

  const colors = {
    Completed: chartColors.cyan,
    'In progress': chartColors.blue,
    Planned: chartColors.purple,
    Other: chartColors.slate,
  }

  return [...projectsByStatus.entries()].map(([label, value]) => ({
    label,
    value,
    color: colors[label] || chartColors.slate,
  }))
}

function getSkillSlices(skills) {
  const categories = new Map()
  skills.forEach((skill) => {
    const category = skill.category?.trim() || 'Uncategorized'
    categories.set(category, (categories.get(category) || 0) + 1)
  })

  const ranked = [...categories.entries()].sort(
    ([leftLabel, leftCount], [rightLabel, rightCount]) =>
      rightCount - leftCount || leftLabel.localeCompare(rightLabel),
  )
  const visible = ranked.slice(0, 4)
  const remainingCount = ranked.slice(4).reduce((sum, [, count]) => sum + count, 0)
  const colors = [
    chartColors.purple,
    chartColors.cyan,
    chartColors.blue,
    chartColors.pink,
  ]

  return [
    ...visible.map(([label, value], index) => ({
      label,
      value,
      color: colors[index],
    })),
    ...(remainingCount > 0
      ? [{ label: 'Other categories', value: remainingCount, color: chartColors.slate }]
      : []),
  ]
}

function DonutChart({ items, total, label, centerLabel = label }) {
  const radius = 39
  const circumference = 2 * Math.PI * radius
  const positiveItems = items.filter((item) => item.value > 0)
  const segments = positiveItems.map((item, index) => {
    const segmentLength = (item.value / Math.max(total, 1)) * circumference
    const offset = positiveItems
      .slice(0, index)
      .reduce(
        (sum, previous) => sum + (previous.value / Math.max(total, 1)) * circumference,
        0,
      )
    return { ...item, segmentLength, offset }
  })

  return (
    <svg
      className="dashboard-donut"
      viewBox="0 0 120 120"
      role="img"
      aria-label={`${label}: ${items.map(({ label: itemLabel, value }) => `${itemLabel} ${value}`).join(', ') || 'No records'}`}
    >
      <circle className="dashboard-donut-track" cx="60" cy="60" r={radius} />
      <g transform="rotate(-90 60 60)">
        {segments.map((item) => {
          return (
            <circle
              key={item.label}
              className="dashboard-donut-segment"
              cx="60"
              cy="60"
              r={radius}
              stroke={item.color}
              strokeDasharray={`${item.segmentLength} ${circumference - item.segmentLength}`}
              strokeDashoffset={-item.offset}
            />
          )
        })}
      </g>
      <text className="dashboard-donut-value" x="60" y="58" textAnchor="middle">
        {total.toLocaleString()}
      </text>
      <text className="dashboard-donut-label" x="60" y="75" textAnchor="middle">
        {centerLabel}
      </text>
    </svg>
  )
}

function ChartLegend({ items }) {
  return (
    <ul className="dashboard-chart-legend">
      {items.map(({ label, value, color }) => (
        <li key={label}>
          <span className="dashboard-legend-name">
            <span className="dashboard-legend-dot" style={{ backgroundColor: color }} aria-hidden="true" />
            <span>{label}</span>
          </span>
          <span className="dashboard-legend-value">{value.toLocaleString()}</span>
        </li>
      ))}
    </ul>
  )
}

function AnalyticsCard({ title, icon: Icon, children, href, error }) {
  return (
    <article className="dashboard-analytics-card">
      <div className="dashboard-card-heading">
        <span className="dashboard-card-icon"><Icon size={17} aria-hidden="true" /></span>
        <h2>{title}</h2>
        <Link to={href} className="dashboard-card-link" aria-label={`Manage ${title.toLowerCase()}`}>
          <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>
      {error && <p className="dashboard-analytics-error" role="status">{error}</p>}
      {children}
    </article>
  )
}

function RelativeCountBar({ value, maximum, tone }) {
  const width =
    value === null || maximum <= 0
      ? 0
      : Math.min(Math.max((value / maximum) * 100, 0), 100)
  return (
    <div
      className={`dashboard-relative-track dashboard-accent-${tone}`}
      role="img"
      aria-label={value === null ? 'Count unavailable' : `${value} records, scaled against the largest count in this row`}
    >
      <span style={{ width: `${width}%` }} />
    </div>
  )
}

function MessageStatusSummary({ counts, loading, error }) {
  const statuses = [
    { key: 'new', label: 'New', color: chartColors.blue },
    { key: 'readMessages', label: 'Read', color: chartColors.cyan },
    { key: 'repliedMessages', label: 'Replied', color: chartColors.emerald },
    { key: 'archivedMessages', label: 'Archived', color: chartColors.purple },
  ]
  const total = statuses.reduce((sum, status) => sum + (counts[status.key] || 0), 0)

  if (loading) {
    return <p className="dashboard-supporting-text">Loading message status…</p>
  }
  if (error) {
    return <p className="dashboard-supporting-text" role="status">{error}</p>
  }

  return (
    <div>
      <div className="dashboard-status-track" role="img" aria-label={`Message status distribution across ${total} messages`}>
        {statuses.map(({ key, label, color }) => {
          const value = counts[key] || 0
          return value > 0 ? (
            <span
              key={key}
              title={`${label}: ${value}`}
              style={{ width: `${(value / Math.max(total, 1)) * 100}%`, backgroundColor: color }}
            />
          ) : null
        })}
      </div>
      <ul className="dashboard-status-list">
        {statuses.map(({ key, label, color }) => (
          <li key={key}>
            <span><i style={{ backgroundColor: color }} />{label}</span>
            <strong>{(counts[key] || 0).toLocaleString()}</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}

function AdminDashboard() {
  const { admin, token } = useAdminAuth()
  const { profile, error: profileError } = useProfile()
  const [stats, setStats] = useState(null)
  const [analytics, setAnalytics] = useState({})
  const [analyticsErrors, setAnalyticsErrors] = useState({})
  const [loading, setLoading] = useState(true)
  const [analyticsLoading, setAnalyticsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const adminName = admin?.full_name || profile?.full_name || 'Portfolio admin'
  const displayName = admin?.full_name || profile?.full_name || 'Administrator'
  const projectSlices = useMemo(
    () => (analytics.projects ? getProjectSlices(analytics.projects) : []),
    [analytics.projects],
  )
  const skillSlices = useMemo(
    () => (analytics.skills ? getSkillSlices(analytics.skills) : []),
    [analytics.skills],
  )
  const serviceCounts = useMemo(() => {
    if (!analytics.services) return null
    const active = analytics.services.filter((service) => service.is_active).length
    return [
      { label: 'Active', value: active, color: chartColors.emerald },
      { label: 'Inactive', value: analytics.services.length - active, color: chartColors.slate },
    ]
  }, [analytics.services])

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
        if (active) setError(loadError.message || 'Unable to load dashboard statistics.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadKey, token])

  useEffect(() => {
    let active = true

    Promise.allSettled(
      analyticsEndpoints.map(({ path }) => adminRequest(path, { token })),
    )
      .then((results) => {
        if (!active) return

        const nextAnalytics = {}
        const nextErrors = {}
        results.forEach((result, index) => {
          const { key, label } = analyticsEndpoints[index]
          if (result.status === 'rejected') {
            nextErrors[key] =
              result.reason?.message || `${label} could not be loaded.`
          } else {
            try {
              nextAnalytics[key] = key.endsWith('Messages')
                ? getMessageTotal(result.value)
                : getArrayData(result.value, label)
            } catch (loadError) {
              nextErrors[key] =
                loadError.message || `${label} could not be loaded.`
            }
          }
        })
        setAnalytics(nextAnalytics)
        setAnalyticsErrors(nextErrors)
      })
      .finally(() => {
        if (active) setAnalyticsLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadKey, token])

  const hasStatistics = stats && statisticCards.every(({ key }) => Number.isFinite(stats[key]))
  const summaryCounts = hasStatistics
    ? [stats.education, stats.experiences, stats.newMessages]
    : []
  const summaryMaximum = Math.max(...summaryCounts, 1)
  const messageCounts = {
    new: hasStatistics ? stats.newMessages : 0,
    readMessages: analytics.readMessages || 0,
    repliedMessages: analytics.repliedMessages || 0,
    archivedMessages: analytics.archivedMessages || 0,
  }
  const messageError =
    analyticsErrors.readMessages ||
    analyticsErrors.repliedMessages ||
    analyticsErrors.archivedMessages
  const isDashboardLoading = loading || analyticsLoading
  const hasPartialAnalytics = Boolean(error || Object.keys(analyticsErrors).length)
  const reloadDashboard = () => {
    setLoading(true)
    setAnalyticsLoading(true)
    setError('')
    setAnalyticsErrors({})
    setReloadKey((key) => key + 1)
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-page-header">
        <div>
          <p className="dashboard-eyebrow">Portfolio management</p>
          <h1>Dashboard</h1>
        </div>
        <button
          type="button"
          className="dashboard-refresh-button"
          onClick={reloadDashboard}
          disabled={loading || analyticsLoading}
        >
          <RefreshCw size={16} className={loading || analyticsLoading ? 'animate-spin' : ''} aria-hidden="true" />
          <span>{loading || analyticsLoading ? 'Refreshing' : 'Refresh data'}</span>
        </button>
      </header>

      <section className="dashboard-welcome-panel">
        <div className="dashboard-welcome-copy">
          <span className="dashboard-welcome-kicker">
            <Sparkles size={14} aria-hidden="true" />
            Portfolio overview
          </span>
          <h2>Welcome back, {admin?.full_name || 'Administrator'}.</h2>
          <p>
            Your portfolio content and incoming messages, brought together in one view.
          </p>
          <Link to="/" className="dashboard-public-link">
            View public portfolio <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <div className="dashboard-profile-summary">
          <ProfileAvatar
            avatarUrl={profile?.avatar_url}
            name={displayName}
            zoomable
            className="size-14 border-white/10 bg-slate-950 text-base"
          />
          <div className="min-w-0">
            <p className="dashboard-profile-name">{adminName}</p>
            <p className="dashboard-profile-detail">
              {profile?.headline || admin?.email || 'Portfolio profile'}
            </p>
            {profileError && (
              <p className="dashboard-profile-warning" role="status">
                Profile details unavailable.
              </p>
            )}
          </div>
        </div>
        <div className="dashboard-welcome-glow" aria-hidden="true" />
      </section>

      {error && (
        <div className="dashboard-load-error" role="alert">
          <span><AlertCircle size={17} aria-hidden="true" />{error}</span>
          <button type="button" onClick={reloadDashboard}>Try again</button>
        </div>
      )}

      <section className="dashboard-section" aria-labelledby="analytics-heading">
        <div className="dashboard-section-heading">
          <div>
            <h2 id="analytics-heading">Analytics</h2>
            <p>Live distributions from your portfolio records.</p>
          </div>
          <span
            className={`dashboard-live-status${isDashboardLoading ? ' is-loading' : ''}${hasPartialAnalytics ? ' is-partial' : ''}`}
          >
            <i />
            {isDashboardLoading ? 'Updating' : hasPartialAnalytics ? 'Partial data' : 'Live data'}
          </span>
        </div>

        <div className="dashboard-cards-grid dashboard-analytics-grid">
          <AnalyticsCard
            title="Projects analytics"
            icon={FolderKanban}
            href="/admin/projects"
            error={analyticsErrors.projects}
          >
            <div className="dashboard-donut-content">
              {loading ? (
                <div className="dashboard-chart-loading" role="status"><LoaderCircle size={21} className="animate-spin" />Loading counts</div>
              ) : hasStatistics ? (
                <DonutChart
                  items={projectSlices}
                  total={stats.projects}
                  label="Non-archived projects"
                  centerLabel="Non-archived"
                />
              ) : (
                <div className="dashboard-chart-value">{'\u2014'}<span>Projects</span></div>
              )}
              {analyticsLoading && !analytics.projects ? (
                <p className="dashboard-supporting-text">Loading status breakdown…</p>
              ) : analytics.projects ? (
                <ChartLegend items={projectSlices} />
              ) : (
                <p className="dashboard-supporting-text">Status breakdown unavailable.</p>
              )}
            </div>
          </AnalyticsCard>

          <AnalyticsCard
            title="Skills analytics"
            icon={Code2}
            href="/admin/skills"
            error={analyticsErrors.skills}
          >
            <div className="dashboard-donut-content">
              {loading ? (
                <div className="dashboard-chart-loading" role="status"><LoaderCircle size={21} className="animate-spin" />Loading counts</div>
              ) : hasStatistics ? (
                <DonutChart items={skillSlices} total={stats.skills} label="Skills" />
              ) : (
                <div className="dashboard-chart-value">{'\u2014'}<span>Skills</span></div>
              )}
              {analyticsLoading && !analytics.skills ? (
                <p className="dashboard-supporting-text">Loading category breakdown…</p>
              ) : analytics.skills ? (
                <ChartLegend items={skillSlices} />
              ) : (
                <p className="dashboard-supporting-text">Category breakdown unavailable.</p>
              )}
            </div>
          </AnalyticsCard>

          <AnalyticsCard
            title="Services analytics"
            icon={Wrench}
            href="/admin/services"
            error={analyticsErrors.services}
          >
            <div className="dashboard-service-chart">
              {loading ? (
                <div className="dashboard-chart-loading" role="status"><LoaderCircle size={21} className="animate-spin" />Loading counts</div>
              ) : hasStatistics ? (
                <svg
                  viewBox="0 0 180 112"
                  role="img"
                  aria-label={`Active services: ${stats.services}; total services: ${analytics.services?.length ?? 'unavailable'}`}
                >
                  <path className="dashboard-arc-track" d="M 22 96 A 68 68 0 0 1 158 96" />
                  {serviceCounts && analytics.services.length > 0 && (
                    <>
                      <path
                        className="dashboard-arc-active"
                        d="M 22 96 A 68 68 0 0 1 158 96"
                        pathLength="100"
                        strokeDasharray={`${(serviceCounts[0].value / analytics.services.length) * 100} 100`}
                      />
                      <path
                        className="dashboard-arc-secondary"
                        d="M 22 96 A 68 68 0 0 1 158 96"
                        pathLength="100"
                        strokeDasharray={`${(serviceCounts[1].value / analytics.services.length) * 100} 100`}
                        strokeDashoffset={-((serviceCounts[0].value / analytics.services.length) * 100)}
                      />
                    </>
                  )}
                  <text className="dashboard-arc-value" x="90" y="73" textAnchor="middle">
                    {stats.services.toLocaleString()}
                  </text>
                  <text className="dashboard-arc-label" x="90" y="91" textAnchor="middle">ACTIVE</text>
                </svg>
              ) : (
                <div className="dashboard-chart-value">{'\u2014'}<span>Active services</span></div>
              )}
              {serviceCounts ? (
                <ChartLegend items={serviceCounts} />
              ) : (
                <p className="dashboard-supporting-text">
                  {analyticsLoading ? 'Loading service status…' : 'Service status breakdown unavailable.'}
                </p>
              )}
            </div>
          </AnalyticsCard>
        </div>
      </section>

      <section className="dashboard-section dashboard-summary-section" aria-labelledby="summary-heading">
        <div className="dashboard-section-heading">
          <div>
            <h2 id="summary-heading">Portfolio records</h2>
            <p>Education, experience, and message status at a glance.</p>
          </div>
        </div>

        <div className="dashboard-cards-grid dashboard-summary-grid">
          <article className="dashboard-summary-card">
            <div className="dashboard-summary-title">
              <span className="dashboard-summary-icon dashboard-accent-purple"><GraduationCap size={17} aria-hidden="true" /></span>
              <h3>Education</h3>
              <Link to="/admin/education" aria-label="Manage education"><ArrowUpRight size={16} /></Link>
            </div>
            <div className="dashboard-summary-value">
              <strong>{loading ? '\u2014' : hasStatistics ? stats.education.toLocaleString() : '\u2014'}</strong>
              <span>records</span>
            </div>
            <RelativeCountBar value={hasStatistics ? stats.education : null} maximum={summaryMaximum} tone="purple" />
            <p className="dashboard-summary-footnote">
              {loading ? 'Loading count…' : hasStatistics ? 'Relative to the largest count in this row' : 'Count unavailable'}
            </p>
          </article>

          <article className="dashboard-summary-card">
            <div className="dashboard-summary-title">
              <span className="dashboard-summary-icon dashboard-accent-indigo"><BriefcaseBusiness size={17} aria-hidden="true" /></span>
              <h3>Experience</h3>
              <Link to="/admin/experiences" aria-label="Manage experience"><ArrowUpRight size={16} /></Link>
            </div>
            <div className="dashboard-summary-value">
              <strong>{loading ? '\u2014' : hasStatistics ? stats.experiences.toLocaleString() : '\u2014'}</strong>
              <span>records</span>
            </div>
            <RelativeCountBar value={hasStatistics ? stats.experiences : null} maximum={summaryMaximum} tone="cyan" />
            <p className="dashboard-summary-footnote">
              {loading ? 'Loading count…' : hasStatistics ? 'Relative to the largest count in this row' : 'Count unavailable'}
            </p>
          </article>

          <article className="dashboard-summary-card dashboard-messages-card">
            <div className="dashboard-summary-title">
              <span className="dashboard-summary-icon dashboard-accent-pink"><MessageSquare size={17} aria-hidden="true" /></span>
              <h3>Messages</h3>
              <Link to="/admin/messages" aria-label="View messages"><ArrowUpRight size={16} /></Link>
            </div>
            <div className="dashboard-summary-value">
              <strong>{loading ? '\u2014' : hasStatistics ? stats.newMessages.toLocaleString() : '\u2014'}</strong>
              <span>new</span>
            </div>
            <MessageStatusSummary
              counts={messageCounts}
              loading={analyticsLoading || loading}
              error={messageError || (hasStatistics ? '' : error || 'Message counts unavailable.')}
            />
          </article>
        </div>
      </section>

    </div>
  )
}

export default AdminDashboard

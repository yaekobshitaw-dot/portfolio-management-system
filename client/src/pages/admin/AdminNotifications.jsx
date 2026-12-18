import { useEffect, useState } from 'react'
import {
  AlertCircle,
  Bell,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  RefreshCw,
  Trash2,
} from 'lucide-react'
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx'
import { useAdminNotifications } from '../../contexts/adminNotifications.js'
import { adminRequest } from '../../lib/adminApi.js'

const filters = ['all', 'unread', 'read']

const formatDate = (value) => {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date)
}

function AdminNotifications() {
  const [notifications, setNotifications] = useState([])
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [workingId, setWorkingId] = useState('')
  const [workingAll, setWorkingAll] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const { unreadCount, error: countError, refreshUnreadCount } = useAdminNotifications()

  useEffect(() => {
    let active = true
    adminRequest(`/api/admin/notifications?status=${filter}&page=${page}`)
      .then((response) => {
        if (active) {
          if (!Array.isArray(response?.data)) {
            throw new Error('The server returned invalid notifications.')
          }
          setNotifications(response.data)
          setTotalPages(Math.max(1, Number(response?.meta?.totalPages) || 1))
        }
      })
      .catch((error) => {
        if (active) setLoadError(error.message || 'Unable to load notifications.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [filter, page, reloadKey])

  const reload = () => {
    setLoadError('')
    setLoading(true)
    setReloadKey((current) => current + 1)
  }

  const updateReadStatus = async (notification) => {
    setWorkingId(notification.id)
    setActionError('')
    setNotice('')
    try {
      const response = await adminRequest(`/api/admin/notifications/${notification.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_read: !notification.is_read }),
      })
      const updated = response?.data
      if (!updated) throw new Error('The server did not return the updated notification.')
      setNotifications((current) =>
        filter !== 'all' && updated.is_read !== (filter === 'read')
          ? current.filter((item) => item.id !== updated.id)
          : current.map((item) => (item.id === updated.id ? updated : item)),
      )
      if (
        filter !== 'all' &&
        updated.is_read !== (filter === 'read') &&
        notifications.length === 1 &&
        page > 1
      ) {
        setPage((current) => current - 1)
      }
      setNotice(updated.is_read ? 'Notification marked as read.' : 'Notification marked as unread.')
      await refreshUnreadCount()
    } catch (error) {
      setActionError(error.message || 'Unable to update notification.')
    } finally {
      setWorkingId('')
    }
  }

  const markAllAsRead = async () => {
    setWorkingAll(true)
    setActionError('')
    setNotice('')
    try {
      await adminRequest('/api/admin/notifications/read-all', { method: 'PATCH' })
      setNotifications((current) =>
        current.map((item) => ({ ...item, is_read: true })),
      )
      setNotice('All notifications marked as read.')
      await refreshUnreadCount()
      if (filter === 'unread') {
        setPage(1)
        reload()
      }
    } catch (error) {
      setActionError(error.message || 'Unable to mark all notifications as read.')
    } finally {
      setWorkingAll(false)
    }
  }

  const deleteNotification = async () => {
    if (!deleteTarget) return
    setWorkingId(deleteTarget.id)
    setActionError('')
    setNotice('')
    try {
      await adminRequest(`/api/admin/notifications/${deleteTarget.id}`, {
        method: 'DELETE',
      })
      setNotifications((current) => current.filter((item) => item.id !== deleteTarget.id))
      if (notifications.length === 1 && page > 1) setPage((current) => current - 1)
      setNotice('Notification deleted.')
      await refreshUnreadCount()
    } catch (error) {
      setActionError(error.message || 'Unable to delete notification.')
    } finally {
      setWorkingId('')
      setDeleteTarget(null)
    }
  }

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-300">
            Admin center
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Notifications
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Updates about new messages and activity on your portfolio.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-full border border-blue-300/15 bg-blue-400/5 px-3 py-1.5 text-xs font-medium text-blue-200">
            {unreadCount} unread
          </span>
          <button
            type="button"
            onClick={markAllAsRead}
            disabled={workingAll || unreadCount === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 transition hover:border-blue-300/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {workingAll ? (
              <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
            ) : (
              <CheckCheck size={15} aria-hidden="true" />
            )}
            Mark all read
          </button>
          <button
            type="button"
            onClick={reload}
            disabled={loading}
            aria-label="Refresh notifications"
            className="grid size-10 place-items-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:border-blue-300/20 hover:text-white disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
          </button>
        </div>
      </header>

      {(countError || actionError || notice) && (
        <div className="mt-5 space-y-3">
          {(countError || actionError) && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-300/15 bg-rose-400/5 px-4 py-3 text-sm text-rose-200"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              {actionError || countError}
            </p>
          )}
          {notice && (
            <p
              role="status"
              className="rounded-xl border border-emerald-300/15 bg-emerald-400/5 px-4 py-3 text-sm text-emerald-200"
            >
              {notice}
            </p>
          )}
        </div>
      )}

      <section className="mt-7 overflow-hidden rounded-2xl border border-white/8 bg-slate-900/65">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 px-4 py-4 sm:px-5">
          <div className="flex items-center gap-2">
            <Bell size={17} className="text-blue-300" aria-hidden="true" />
            <h2 className="font-semibold text-white">Recent activity</h2>
          </div>
          <label>
            <span className="sr-only">Filter notifications</span>
            <select
              value={filter}
              onChange={(event) => {
                setFilter(event.target.value)
                setPage(1)
                setLoading(true)
                setLoadError('')
              }}
              className="rounded-xl border border-white/10 bg-slate-950/50 px-3 py-2 text-sm text-slate-200 focus:border-blue-300/40 focus:outline-none"
            >
              {filters.map((value) => (
                <option key={value} value={value}>
                  {value === 'all' ? 'All notifications' : `${value[0].toUpperCase()}${value.slice(1)}`}
                </option>
              ))}
            </select>
          </label>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 px-5 py-14 text-sm text-slate-400" role="status">
            <LoaderCircle size={18} className="animate-spin text-blue-300" aria-hidden="true" />
            Loading notifications…
          </div>
        ) : loadError ? (
          <div className="px-5 py-10 text-center" role="alert">
            <p className="text-sm text-rose-200">{loadError}</p>
            <button type="button" onClick={reload} className="mt-4 text-sm font-medium text-blue-300 hover:text-blue-200">
              Try again
            </button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <Bell size={23} className="mx-auto text-slate-600" aria-hidden="true" />
            <p className="mt-3 font-medium text-slate-300">
              {filter === 'all' ? 'No notifications yet' : `No ${filter} notifications`}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              New contact form messages will appear here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-white/6">
            {notifications.map((notification) => (
              <li
                key={notification.id}
                className={`flex flex-col gap-4 px-4 py-5 sm:flex-row sm:items-start sm:px-5 ${
                  notification.is_read ? '' : 'bg-blue-400/[0.035]'
                }`}
              >
                <span
                  className={`mt-1 grid size-9 shrink-0 place-items-center rounded-xl ${
                    notification.is_read
                      ? 'bg-white/5 text-slate-400'
                      : 'bg-blue-400/10 text-blue-300'
                  }`}
                >
                  {notification.is_read ? <Check size={16} aria-hidden="true" /> : <Bell size={16} aria-hidden="true" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-white">{notification.title}</h3>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
                        notification.is_read
                          ? 'border-white/10 bg-white/5 text-slate-400'
                          : 'border-blue-300/20 bg-blue-400/10 text-blue-200'
                      }`}
                    >
                      {notification.is_read ? 'Read' : 'Unread'}
                    </span>
                  </div>
                  <p className="mt-1 break-words text-sm leading-6 text-slate-300">
                    {notification.message}
                  </p>
                  <time
                    className="mt-2 block text-xs text-slate-500"
                    dateTime={notification.created_at}
                  >
                    {formatDate(notification.created_at)}
                  </time>
                </div>
                <div className="flex shrink-0 items-center gap-2 sm:ml-auto">
                  <button
                    type="button"
                    onClick={() => updateReadStatus(notification)}
                    disabled={workingId === notification.id}
                    className="rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-blue-300/20 hover:text-blue-200 disabled:opacity-50"
                  >
                    Mark {notification.is_read ? 'unread' : 'read'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(notification)}
                    disabled={workingId === notification.id}
                    aria-label={`Delete notification: ${notification.title}`}
                    className="grid size-9 place-items-center rounded-lg border border-rose-300/15 text-rose-200 transition hover:bg-rose-400/10 disabled:opacity-50"
                  >
                    {workingId === notification.id ? (
                      <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash2 size={15} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {!loading && !loadError && totalPages > 1 && (
          <nav aria-label="Notification pages" className="flex items-center justify-center gap-3 border-t border-white/8 px-4 py-3">
            <button
              type="button"
              onClick={() => {
                setPage((current) => Math.max(1, current - 1))
                setLoading(true)
              }}
              disabled={page <= 1}
              aria-label="Previous notification page"
              className="grid size-9 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={17} aria-hidden="true" />
            </button>
            <span className="text-xs text-slate-400">Page {page} of {totalPages}</span>
            <button
              type="button"
              onClick={() => {
                setPage((current) => Math.min(totalPages, current + 1))
                setLoading(true)
              }}
              disabled={page >= totalPages}
              aria-label="Next notification page"
              className="grid size-9 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={17} aria-hidden="true" />
            </button>
          </nav>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete notification?"
        description="This notification will be permanently deleted."
        confirmLabel="Delete notification"
        busy={Boolean(workingId)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={deleteNotification}
      />
    </div>
  )
}

export default AdminNotifications

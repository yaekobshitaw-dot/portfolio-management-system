import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Mail,
  MessageSquare,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react'
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx'
import { adminRequest } from '../../lib/adminApi.js'

const PAGE_SIZE = 10
const statuses = ['all', 'new', 'read', 'replied', 'archived']
const statusStyles = {
  new: 'border-blue-300/20 bg-blue-400/10 text-blue-200',
  read: 'border-white/10 bg-white/5 text-slate-300',
  replied: 'border-emerald-300/20 bg-emerald-400/10 text-emerald-200',
  archived: 'border-amber-300/20 bg-amber-400/10 text-amber-200',
}

const formatDate = (value) => {
  if (!value) return 'Not recorded'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date)
}

const statusLabel = (status) =>
  status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Unknown'

function AdminMessages() {
  const [messages, setMessages] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: PAGE_SIZE,
    total: 0,
    totalPages: 0,
    unreadCount: 0,
  })
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedId, setSelectedId] = useState(null)
  const [selectedMessage, setSelectedMessage] = useState(null)
  const [statusDraft, setStatusDraft] = useState('')
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [working, setWorking] = useState(false)
  const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false)
  const detailRequestRef = useRef(0)

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 300)

    return () => window.clearTimeout(timeout)
  }, [searchInput])

  useEffect(() => {
    let active = true
    let keepLoading = false
    const query = new URLSearchParams({
      page: String(page),
      status: statusFilter,
    })
    if (search) query.set('search', search)

    adminRequest(`/api/admin/messages?${query.toString()}`)
      .then((response) => {
        if (!active) return

        const meta = response?.meta || {}
        const total = Number(meta.total) || 0
        const totalPages = Number(meta.totalPages) || 0
        setMessages(Array.isArray(response?.data) ? response.data : [])
        setPagination({
          page,
          pageSize: PAGE_SIZE,
          total,
          totalPages,
          unreadCount: Number(meta.unreadCount) || 0,
        })
        if (page > Math.max(totalPages, 1)) {
          keepLoading = true
          setPage(Math.max(totalPages, 1))
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(error.message || 'Unable to load messages.')
        }
      })
      .finally(() => {
        if (active && !keepLoading) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [page, reloadKey, search, statusFilter])

  const openMessage = async (message) => {
    const requestId = detailRequestRef.current + 1
    detailRequestRef.current = requestId
    setSelectedId(message.id)
    setSelectedMessage(null)
    setStatusDraft(message.status)
    setDetailError('')
    setActionError('')
    setNotice('')
    setDetailLoading(true)

    try {
      const response = await adminRequest(`/api/admin/messages/${message.id}`)
      if (detailRequestRef.current === requestId) {
        const result = response?.data ?? null
        setSelectedMessage(result)
        setStatusDraft(result?.status || message.status)
      }
    } catch (error) {
      if (detailRequestRef.current === requestId) {
        setDetailError(error.message || 'Unable to load this message.')
      }
    } finally {
      if (detailRequestRef.current === requestId) {
        setDetailLoading(false)
      }
    }
  }

  const updateStatus = async () => {
    if (!selectedMessage || working || statusDraft === selectedMessage.status) return

    setWorking(true)
    setActionError('')
    setNotice('')
    try {
      const response = await adminRequest(
        `/api/admin/messages/${selectedMessage.id}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: statusDraft }),
        },
      )
      const updatedMessage = response?.data
      if (!updatedMessage) throw new Error('The server did not return the updated message.')

      setMessages((current) =>
        current.map((message) =>
          message.id === updatedMessage.id ? updatedMessage : message,
        ),
      )
      setSelectedMessage(updatedMessage)
      setStatusDraft(updatedMessage.status)
      setNotice('Message status updated.')
      setLoading(true)
      setReloadKey((current) => current + 1)
    } catch (error) {
      setActionError(error.message || 'Unable to update message status.')
    } finally {
      setWorking(false)
    }
  }

  const deleteMessage = async () => {
    if (!selectedMessage || working) return

    setWorking(true)
    setActionError('')
    setNotice('')
    try {
      await adminRequest(`/api/admin/messages/${selectedMessage.id}`, {
        method: 'DELETE',
      })
      setMessages((current) =>
        current.filter((message) => message.id !== selectedMessage.id),
      )
      setSelectedId(null)
      setSelectedMessage(null)
      setDeleteConfirmationOpen(false)
      setNotice('Message deleted.')
      setLoading(true)
      setReloadKey((current) => current + 1)
    } catch (error) {
      setActionError(error.message || 'Unable to delete message.')
    } finally {
      setWorking(false)
      setDeleteConfirmationOpen(false)
    }
  }

  const reloadMessages = () => {
    setLoading(true)
    setLoadError('')
    setReloadKey((current) => current + 1)
  }

  const startItem = pagination.total
    ? (page - 1) * PAGE_SIZE + 1
    : 0
  const endItem = Math.min((page - 1) * PAGE_SIZE + messages.length, pagination.total)

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-300">
            Inbox
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Messages
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Review and manage messages sent through your portfolio contact form.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-full border border-blue-300/15 bg-blue-400/5 px-3 py-1.5 text-xs font-medium text-blue-200">
            {pagination.unreadCount} new
          </span>
          <button
            type="button"
            onClick={reloadMessages}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 transition hover:border-blue-300/20 hover:text-white disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </header>

      {notice && (
        <p
          role="status"
          className="mt-5 rounded-xl border border-emerald-300/15 bg-emerald-400/5 px-4 py-3 text-sm text-emerald-200"
        >
          {notice}
        </p>
      )}
      {actionError && (
        <p
          role="alert"
          className="mt-5 flex items-center gap-2 rounded-xl border border-rose-300/15 bg-rose-400/5 px-4 py-3 text-sm text-rose-200"
        >
          <AlertCircle size={16} aria-hidden="true" />
          {actionError}
        </p>
      )}

      <div className="mt-7 grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
        <section
          aria-label="Message inbox"
          className="min-w-0 overflow-hidden rounded-2xl border border-white/8 bg-slate-900/65"
        >
          <div className="space-y-4 border-b border-white/8 px-4 py-4 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold text-white">Message inbox</h2>
              <span className="text-xs text-slate-500">
                {pagination.total} {pagination.total === 1 ? 'message' : 'messages'}
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
              <label className="relative block">
                <span className="sr-only">Search sender name, email, or subject</span>
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => {
                    setSearchInput(event.target.value)
                    setLoading(true)
                    setLoadError('')
                  }}
                  placeholder="Search name, email, or subject"
                  className="w-full rounded-xl border border-white/10 bg-slate-950/50 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-300/40 focus:outline-none"
                />
              </label>
              <label>
                <span className="sr-only">Filter by status</span>
                <select
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value)
                    setPage(1)
                    setLoading(true)
                    setLoadError('')
                  }}
                  className="w-full rounded-xl border border-white/10 bg-slate-950/50 px-3 py-2.5 text-sm text-slate-200 focus:border-blue-300/40 focus:outline-none"
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status === 'all' ? 'All' : statusLabel(status)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 px-5 py-14 text-sm text-slate-400" role="status">
              <LoaderCircle size={18} className="animate-spin text-blue-300" aria-hidden="true" />
              Loading messages…
            </div>
          ) : loadError ? (
            <div className="px-5 py-10 text-center">
              <AlertCircle size={22} className="mx-auto text-rose-300" aria-hidden="true" />
              <p className="mt-3 text-sm text-rose-200">{loadError}</p>
              <button
                type="button"
                onClick={reloadMessages}
                className="mt-4 text-sm font-medium text-blue-300 hover:text-blue-200"
              >
                Try again
              </button>
            </div>
          ) : messages.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <MessageSquare size={24} className="mx-auto text-slate-600" aria-hidden="true" />
              <p className="mt-3 font-medium text-slate-300">
                {search || statusFilter !== 'all' ? 'No matching messages' : 'No messages yet'}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {search || statusFilter !== 'all'
                  ? 'Try another search or status filter.'
                  : 'Messages from your contact form will appear here.'}
              </p>
            </div>
          ) : (
            <div className="max-h-[640px] divide-y divide-white/6 overflow-y-auto">
              {messages.map((message) => (
                <button
                  type="button"
                  key={message.id}
                  onClick={() => openMessage(message)}
                  aria-current={selectedId === message.id ? 'true' : undefined}
                  className={`w-full px-5 py-4 text-left transition hover:bg-white/[0.03] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-400 ${
                    selectedId === message.id ? 'bg-blue-400/[0.06]' : ''
                  }`}
                >
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span className="truncate font-medium text-white">
                      {message.sender_name}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                        statusStyles[message.status] || statusStyles.read
                      }`}
                    >
                      {statusLabel(message.status)}
                    </span>
                  </span>
                  <span className="mt-1 block truncate text-sm text-slate-400">
                    {message.sender_email}
                  </span>
                  <span className="mt-3 block truncate text-sm font-medium text-slate-200">
                    {message.subject || 'No subject'}
                  </span>
                  <span className="mt-1 block overflow-hidden text-ellipsis text-sm leading-5 text-slate-500 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2]">
                    {message.body}
                  </span>
                  <span className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                    <CalendarDays size={13} aria-hidden="true" />
                    {formatDate(message.created_at)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {!loading && !loadError && pagination.total > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 px-4 py-3 sm:px-5">
              <p className="text-xs text-slate-500">
                Showing {startItem}–{endItem} of {pagination.total}
              </p>
              {pagination.totalPages > 1 && (
                <nav aria-label="Message pages" className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPage((current) => Math.max(1, current - 1))
                      setLoading(true)
                      setLoadError('')
                    }}
                    disabled={page <= 1}
                    aria-label="Previous page"
                    className="grid size-9 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={17} aria-hidden="true" />
                  </button>
                  <span className="min-w-16 text-center text-xs text-slate-400">
                    Page {page} of {pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPage((current) =>
                        Math.min(pagination.totalPages, current + 1),
                      )
                      setLoading(true)
                      setLoadError('')
                    }}
                    disabled={page >= pagination.totalPages}
                    aria-label="Next page"
                    className="grid size-9 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight size={17} aria-hidden="true" />
                  </button>
                </nav>
              )}
            </div>
          )}
        </section>

        <section
          aria-label="Message details"
          className="min-h-72 min-w-0 rounded-2xl border border-white/8 bg-slate-900/65 p-5 sm:p-6"
        >
          {!selectedId ? (
            <div className="grid min-h-60 place-items-center text-center">
              <div>
                <Mail size={25} className="mx-auto text-slate-600" aria-hidden="true" />
                <p className="mt-3 font-medium text-slate-300">Message details</p>
                <p className="mt-1 text-sm text-slate-500">
                  Select a message to read and manage it.
                </p>
              </div>
            </div>
          ) : detailLoading ? (
            <div className="flex min-h-60 items-center justify-center gap-3 text-sm text-slate-400" role="status">
              <LoaderCircle size={18} className="animate-spin text-blue-300" aria-hidden="true" />
              Loading message…
            </div>
          ) : detailError ? (
            <div className="grid min-h-60 place-items-center text-center">
              <div>
                <AlertCircle size={22} className="mx-auto text-rose-300" aria-hidden="true" />
                <p className="mt-3 text-sm text-rose-200">{detailError}</p>
              </div>
            </div>
          ) : selectedMessage ? (
            <article>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                      statusStyles[selectedMessage.status] || statusStyles.read
                    }`}
                  >
                    {statusLabel(selectedMessage.status)}
                  </span>
                  <h2 className="mt-4 break-words text-xl font-semibold text-white">
                    {selectedMessage.subject || 'No subject'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteConfirmationOpen(true)}
                  disabled={working}
                  aria-label="Delete message"
                  className="grid size-9 place-items-center rounded-xl border border-rose-300/15 bg-rose-400/5 text-rose-200 transition hover:bg-rose-400/10 disabled:opacity-50"
                >
                  {working ? (
                    <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Trash2 size={16} aria-hidden="true" />
                  )}
                </button>
              </div>

              <div className="mt-5 flex flex-wrap items-end gap-3">
                <label className="min-w-40 flex-1">
                  <span className="mb-1.5 block text-xs font-medium text-slate-400">
                    Update status
                  </span>
                  <select
                    value={statusDraft}
                    onChange={(event) => setStatusDraft(event.target.value)}
                    disabled={working}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/50 px-3 py-2.5 text-sm text-slate-200 focus:border-blue-300/40 focus:outline-none disabled:opacity-50"
                  >
                    {statuses.filter((status) => status !== 'all').map((status) => (
                      <option key={status} value={status}>
                        {statusLabel(status)}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={updateStatus}
                  disabled={working || statusDraft === selectedMessage.status}
                  className="rounded-xl border border-blue-300/20 bg-blue-400/10 px-4 py-2.5 text-sm font-medium text-blue-200 transition hover:bg-blue-400/15 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {working ? 'Saving…' : 'Save status'}
                </button>
              </div>

              <div className="mt-5 rounded-xl border border-white/8 bg-slate-950/40 p-4">
                <p className="font-medium text-slate-200">{selectedMessage.sender_name}</p>
                <a
                  href={`mailto:${selectedMessage.sender_email}`}
                  className="mt-1 inline-flex items-center gap-2 break-all text-sm text-blue-300 hover:text-blue-200"
                >
                  <Mail size={14} className="shrink-0" aria-hidden="true" />
                  {selectedMessage.sender_email}
                </a>
              </div>

              <div className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                  Message
                </p>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-300">
                  {selectedMessage.body}
                </p>
              </div>

              <dl className="mt-6 grid gap-3 border-t border-white/8 pt-5 sm:grid-cols-2">
                {[
                  ['Received', selectedMessage.created_at],
                  ['Last updated', selectedMessage.updated_at],
                  ['Read', selectedMessage.read_at],
                  ['Replied', selectedMessage.replied_at],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs font-medium text-slate-500">{label}</dt>
                    <dd className="mt-1 text-sm text-slate-300">{formatDate(value)}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ) : (
            <div className="grid min-h-60 place-items-center text-sm text-slate-500" role="status">
              <AlertCircle size={18} className="text-slate-500" aria-hidden="true" />
              Message details are unavailable.
            </div>
          )}
        </section>
      </div>
      <ConfirmDialog
        open={deleteConfirmationOpen}
        title="Delete message?"
        description={
          selectedMessage
            ? `This will permanently delete the message from ${selectedMessage.sender_name}.`
            : 'This message will be permanently deleted.'
        }
        confirmLabel="Delete message"
        busy={working}
        onCancel={() => setDeleteConfirmationOpen(false)}
        onConfirm={deleteMessage}
      />
    </div>
  )
}

export default AdminMessages

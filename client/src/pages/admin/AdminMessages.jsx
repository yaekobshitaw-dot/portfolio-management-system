import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  CalendarDays,
  Check,
  Eye,
  EyeOff,
  LoaderCircle,
  Mail,
  MessageSquare,
  RefreshCw,
  Trash2,
} from 'lucide-react'
import { adminRequest } from '../../lib/adminApi.js'

const statusStyles = {
  new: 'border-blue-300/20 bg-blue-400/10 text-blue-200',
  read: 'border-white/10 bg-white/5 text-slate-300',
  replied: 'border-emerald-300/20 bg-emerald-400/10 text-emerald-200',
  archived: 'border-amber-300/20 bg-amber-400/10 text-amber-200',
}

const formatDate = (value) => {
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
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedId, setSelectedId] = useState(null)
  const [selectedMessage, setSelectedMessage] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [working, setWorking] = useState(false)
  const detailRequestRef = useRef(0)

  useEffect(() => {
    let active = true

    adminRequest('/api/admin/messages')
      .then((response) => {
        if (active) {
          setMessages(Array.isArray(response?.data) ? response.data : [])
          setLoadError('')
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(error.message || 'Unable to load messages.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadKey])

  const openMessage = async (message) => {
    const requestId = detailRequestRef.current + 1
    detailRequestRef.current = requestId
    setSelectedId(message.id)
    setSelectedMessage(null)
    setDetailError('')
    setActionError('')
    setNotice('')
    setDetailLoading(true)

    try {
      const response = await adminRequest(`/api/admin/messages/${message.id}`)
      if (detailRequestRef.current === requestId) {
        setSelectedMessage(response?.data ?? null)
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
    if (!selectedMessage || working) return

    const status = selectedMessage.status === 'new' ? 'read' : 'new'
    setWorking(true)
    setActionError('')
    setNotice('')
    try {
      const response = await adminRequest(
        `/api/admin/messages/${selectedMessage.id}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        },
      )
      const updatedMessage = response?.data
      setMessages((current) =>
        current.map((message) =>
          message.id === updatedMessage.id ? updatedMessage : message,
        ),
      )
      setSelectedMessage(updatedMessage)
      setNotice(status === 'new' ? 'Message marked as unread.' : 'Message marked as read.')
    } catch (error) {
      setActionError(error.message || 'Unable to update message status.')
    } finally {
      setWorking(false)
    }
  }

  const deleteMessage = async () => {
    if (
      !selectedMessage ||
      working ||
      !window.confirm(`Delete the message from ${selectedMessage.sender_name}? This cannot be undone.`)
    ) {
      return
    }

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
      setNotice('Message deleted.')
    } catch (error) {
      setActionError(error.message || 'Unable to delete this message.')
    } finally {
      setWorking(false)
    }
  }

  const unreadCount = messages.filter((message) => message.status === 'new').length
  const reloadMessages = () => {
    setLoading(true)
    setLoadError('')
    setReloadKey((current) => current + 1)
  }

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
            {unreadCount} unread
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
          <div className="flex items-center justify-between border-b border-white/8 px-5 py-4">
            <h2 className="font-semibold text-white">All messages</h2>
            <span className="text-xs text-slate-500">{messages.length} total</span>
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
              <p className="mt-3 font-medium text-slate-300">No messages yet</p>
              <p className="mt-1 text-sm text-slate-500">
                Messages from your contact form will appear here.
              </p>
            </div>
          ) : (
            <div className="max-h-[720px] divide-y divide-white/6 overflow-y-auto">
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
                  <h2 className="mt-4 text-xl font-semibold text-white">
                    {selectedMessage.subject || 'No subject'}
                  </h2>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={updateStatus}
                    disabled={working}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-blue-300/20 hover:text-white disabled:opacity-50"
                  >
                    {selectedMessage.status === 'new' ? (
                      <Eye size={15} aria-hidden="true" />
                    ) : (
                      <EyeOff size={15} aria-hidden="true" />
                    )}
                    Mark {selectedMessage.status === 'new' ? 'read' : 'unread'}
                  </button>
                  <button
                    type="button"
                    onClick={deleteMessage}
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
                <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                  <CalendarDays size={14} aria-hidden="true" />
                  {formatDate(selectedMessage.created_at)}
                </p>
              </div>

              <div className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                  Message
                </p>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-300">
                  {selectedMessage.body}
                </p>
              </div>
            </article>
          ) : (
            <div className="grid min-h-60 place-items-center text-sm text-slate-500" role="status">
              <Check size={18} className="text-emerald-300" aria-hidden="true" />
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default AdminMessages

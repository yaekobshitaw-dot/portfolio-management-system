import { useRef, useState } from 'react'
import {
  AlertCircle,
  BriefcaseBusiness,
  CheckCircle2,
  CodeXml,
  LoaderCircle,
  Mail,
  MapPin,
  Send,
  Globe,
} from 'lucide-react'
import { useProfile } from '../contexts/profileContext.js'

const inputClass = 'ui-field mt-2'

function Contact() {
  const { profile } = useProfile()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const submittingRef = useRef(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (submittingRef.current || !event.currentTarget.reportValidity()) return

    const form = event.currentTarget
    const formData = new FormData(form)
    const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(
      /\/$/,
      '',
    )

    submittingRef.current = true
    setIsSubmitting(true)
    setFeedback({ type: 'loading', message: 'Sending your message…' })

    try {
      const response = await fetch(`${apiBaseUrl}/api/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender_name: formData.get('name'),
          sender_email: formData.get('email'),
          subject: formData.get('subject'),
          body: formData.get('message'),
        }),
      })

      let result = null
      try {
        result = await response.json()
      } catch {
        if (response.ok) {
          throw new Error('The server returned an unexpected response. Please try again.')
        }
      }

      if (!response.ok || !result?.success) {
        throw new Error(
          result?.message || result?.error?.message || 'Unable to send your message. Please try again.',
        )
      }

      form.reset()
      setFeedback({ type: 'success', message: 'Your message has been sent. Thank you for reaching out.' })
    } catch (error) {
      setFeedback({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to send your message. Please try again.',
      })
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }
  }

  const publicLinks = [
    profile?.github_url && { label: 'GitHub', href: profile.github_url, Icon: CodeXml },
    profile?.linkedin_url && {
      label: 'LinkedIn',
      href: profile.linkedin_url,
      Icon: BriefcaseBusiness,
    },
    profile?.website_url && { label: 'Website', href: profile.website_url, Icon: Globe },
  ].filter(Boolean)

  return (
    <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
      <div className="max-w-2xl">
        <p className="ui-page-kicker">Contact</p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Let&apos;s make something meaningful.
        </h1>
        <p className="mt-5 leading-7 text-slate-400">
          Have an idea, a project, or just want to connect? Share a few details below and I&apos;ll
          be glad to hear from you.
        </p>
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-[0.75fr_1.25fr]">
        <aside className="rounded-2xl border border-white/10 bg-slate-900/50 p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-white">Contact details</h2>
          <p className="mt-3 text-sm leading-6 text-slate-400">
            Send a message using the form, or use the contact details available below.
          </p>
          <div className="mt-7 space-y-5">
            {profile?.email && (
              <a
                href={`mailto:${profile.email}`}
                className="flex items-center gap-4 text-sm text-slate-700 transition hover:text-blue-700"
              >
                <span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-700">
                  <Mail size={19} aria-hidden="true" />
                </span>
                {profile.email}
              </a>
            )}
            {profile?.location && (
              <div className="flex items-center gap-4 text-sm text-slate-700">
                <span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-700">
                  <MapPin size={19} aria-hidden="true" />
                </span>
                {profile.location}
              </div>
            )}
          </div>
          {publicLinks.length > 0 && (
            <div className="mt-8 border-t border-slate-200 pt-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Find me online
              </p>
              <div className="mt-4 flex gap-3">
                {publicLinks.map(({ label, href, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    className="grid size-10 place-items-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                  >
                    <Icon size={18} aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </aside>

        <form
          onSubmit={handleSubmit}
          onChange={() => {
            if (!isSubmitting) setFeedback(null)
          }}
          className="rounded-2xl border border-white/10 bg-slate-900/50 p-6 sm:p-8"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-300">
              Your name
              <input
                className={inputClass}
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Jane Smith"
                required
                minLength={2}
                maxLength={120}
              />
            </label>
            <label className="text-sm font-medium text-slate-300">
              Email address
              <input
                className={inputClass}
                name="email"
                type="email"
                autoComplete="email"
                placeholder="jane@example.com"
                required
                maxLength={254}
              />
            </label>
          </div>
          <label className="mt-5 block text-sm font-medium text-slate-300">
            Subject
            <input
              className={inputClass}
              name="subject"
              type="text"
              placeholder="What would you like to discuss?"
              required
              minLength={3}
              maxLength={200}
            />
          </label>
          <label className="mt-5 block text-sm font-medium text-slate-300">
            Message
            <textarea
              className={`${inputClass} min-h-36 resize-y`}
              name="message"
              placeholder="Tell me a little about your project or question..."
              required
              minLength={10}
              maxLength={5000}
            />
          </label>
          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-fit items-center justify-center gap-2 rounded-full bg-blue-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
              ) : (
                <Send size={16} aria-hidden="true" />
              )}
              {isSubmitting ? 'Sending…' : 'Send message'}
            </button>
            <p className="text-xs leading-5 text-slate-500">
              Your message will be sent securely and reviewed as soon as possible.
            </p>
          </div>
          {feedback && (
            <p
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={`mt-5 flex items-start gap-2 rounded-xl border p-4 text-sm leading-6 ${
                feedback.type === 'error'
                  ? 'border-rose-400/20 bg-rose-400/5 text-rose-200'
                  : feedback.type === 'success'
                    ? 'border-emerald-400/20 bg-emerald-400/5 text-emerald-200'
                    : 'border-blue-400/20 bg-blue-400/5 text-blue-200'
              }`}
            >
              {feedback.type === 'error' ? (
                <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              ) : feedback.type === 'success' ? (
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              ) : (
                <LoaderCircle size={18} className="mt-0.5 shrink-0 animate-spin" aria-hidden="true" />
              )}
              {feedback.message}
            </p>
          )}
        </form>
      </div>
    </section>
  )
}

export default Contact
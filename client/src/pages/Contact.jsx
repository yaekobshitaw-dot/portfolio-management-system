import { useRef, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  CodeXml,
  LoaderCircle,
  Mail,
  MapPin,
  Phone,
  Send,
  Globe,
} from 'lucide-react'
import { FaFacebook, FaLinkedin, FaYoutube } from 'react-icons/fa6'
import { useProfile } from '../contexts/profileContext.js'
import EditorialHeading from '../components/EditorialHeading.jsx'
import ProfileAvatar from '../components/ProfileAvatar.jsx'
import { formatDisplayName } from '../lib/formatDisplayName.js'

const inputClass = 'ui-field mt-2'

function Contact() {
  const { profile, settings } = useProfile()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const submittingRef = useRef(false)
  const submissionKeyRef = useRef('')
  const submissionStorageKey = 'portfolio-contact-submission-key'

  const getSubmissionKey = () => {
    if (!submissionKeyRef.current) {
      try {
        submissionKeyRef.current = window.sessionStorage.getItem(submissionStorageKey) || ''
      } catch {
        submissionKeyRef.current = ''
      }
      if (!submissionKeyRef.current) {
        submissionKeyRef.current = window.crypto.randomUUID()
        try {
          window.sessionStorage.setItem(submissionStorageKey, submissionKeyRef.current)
        } catch {
          // Keep the key in memory when session storage is unavailable.
        }
      }
    }
    return submissionKeyRef.current
  }

  const resetSubmissionKey = () => {
    submissionKeyRef.current = ''
    try {
      window.sessionStorage.removeItem(submissionStorageKey)
    } catch {
      // The next submission will still receive a new in-memory key.
    }
  }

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
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': getSubmissionKey(),
        },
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
      resetSubmissionKey()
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
      Icon: FaLinkedin,
      iconColor: '#0A66C2',
    },
    profile?.website_url && { label: 'Website', href: profile.website_url, Icon: Globe },
    settings?.social_twitter_url && { label: 'X / Twitter', href: settings.social_twitter_url, Icon: Globe },
    settings?.social_instagram_url && { label: 'Instagram', href: settings.social_instagram_url, Icon: Globe },
    settings?.social_facebook_url && {
      label: 'Facebook',
      href: settings.social_facebook_url,
      Icon: FaFacebook,
      iconColor: '#1877F2',
    },
    settings?.social_youtube_url && {
      label: 'YouTube',
      href: settings.social_youtube_url,
      Icon: FaYoutube,
      iconColor: '#FF0000',
    },
  ].filter(Boolean)

  return (
    <section className="public-route contact-route" data-reveal>
      <div className="editorial-container">
        <EditorialHeading
          headingLevel="h1"
          index="01"
          eyebrow="Contact"
          title="Let’s talk."
          description="Use the form to get in touch, or connect through the details below."
        />
      </div>

      <div className="editorial-container contact-layout">
        <aside className="contact-details-panel" data-reveal>
          {profile?.avatar_url && (
            <ProfileAvatar
              avatarUrl={profile.avatar_url}
              name={formatDisplayName(profile.full_name)}
              shape="rounded"
              fit="contain"
              zoomable
              className="contact-portrait"
            />
          )}
          <h2 className="text-xl font-semibold text-white">Contact details</h2>
          <p className="mt-3 text-sm leading-6 text-slate-400">
            Send a message using the form, or use the contact details available below.
          </p>
          <div className="contact-detail-list">
            {profile?.email && (
              <a
                href={`mailto:${profile.email}`}
                className="contact-detail-link flex items-center gap-4 text-sm transition"
              >
                <span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-700">
                  <Mail size={19} aria-hidden="true" />
                </span>
                {profile.email}
              </a>
            )}
            {profile?.phone && (
              <a
                href={`tel:${profile.phone}`}
                className="contact-detail-link flex items-center gap-4 text-sm transition"
              >
                <span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-700">
                  <Phone size={19} aria-hidden="true" />
                </span>
                {profile.phone}
              </a>
            )}
            {profile?.location && (
              <div className="contact-detail-link flex items-center gap-4 text-sm">
                <span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-700">
                  <MapPin size={19} aria-hidden="true" />
                </span>
                {profile.location}
              </div>
            )}
          </div>
          {publicLinks.length > 0 && (
            <div className="contact-socials">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Find me online
              </p>
              <div className="mt-4 flex gap-3">
                {publicLinks.map(({ label, href, Icon, iconColor }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Visit ${label} (opens in a new tab)`}
                    className="contact-social-link grid size-10 place-items-center rounded-xl border transition"
                  >
                    <Icon size={18} color={iconColor} aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </aside>

        <form
          onSubmit={handleSubmit}
          onChange={() => {
            if (!isSubmitting) {
              setFeedback(null)
              resetSubmissionKey()
            }
          }}
          className="contact-form-panel"
          data-reveal
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="contact-field-label text-sm font-medium text-slate-300">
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
            <label className="contact-field-label text-sm font-medium text-slate-300">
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
          <label className="contact-field-label mt-5 block text-sm font-medium text-slate-300">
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
          <label className="contact-field-label mt-5 block text-sm font-medium text-slate-300">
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
              className="contact-submit inline-flex w-fit items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60"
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
              className={`contact-feedback mt-5 flex items-start gap-2 rounded-xl border p-4 text-sm leading-6 ${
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
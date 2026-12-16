import { useEffect, useState } from 'react'
import { LoaderCircle, Save, UserRound } from 'lucide-react'
import { useProfile } from '../../contexts/profileContext.js'
import { adminRequest } from '../../lib/adminApi.js'

const fields = [
  { name: 'full_name', label: 'Full name', required: true, maxLength: 200 },
  { name: 'headline', label: 'Headline', maxLength: 200 },
  { name: 'bio', label: 'Biography', type: 'textarea', maxLength: 10000 },
  { name: 'email', label: 'Email', type: 'email', maxLength: 254 },
  { name: 'phone', label: 'Phone', type: 'tel', maxLength: 50 },
  { name: 'location', label: 'Location', maxLength: 200 },
  { name: 'avatar_url', label: 'Avatar URL', type: 'url', maxLength: 2048 },
  { name: 'resume_url', label: 'Resume URL', type: 'url', maxLength: 2048 },
  { name: 'website_url', label: 'Website URL', type: 'url', maxLength: 2048 },
  { name: 'linkedin_url', label: 'LinkedIn URL', type: 'url', maxLength: 2048 },
  { name: 'github_url', label: 'GitHub URL', type: 'url', maxLength: 2048 },
]

const emptyProfile = Object.fromEntries(fields.map(({ name }) => [name, '']))

const normalizeProfile = (profile) =>
  Object.fromEntries(
    fields.map(({ name }) => [name, typeof profile?.[name] === 'string' ? profile[name] : '']),
  )

const controlClassName =
  'w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400/60 focus:ring-4 focus:ring-blue-500/10'

function AdminProfile() {
  const { refreshProfile } = useProfile()
  const [profile, setProfile] = useState(emptyProfile)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    adminRequest('/api/admin/profile')
      .then((response) => {
        if (active) {
          setProfile(normalizeProfile(response?.data))
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message || 'Unable to load the profile.')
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

  const handleChange = (event) => {
    const { name, value } = event.target
    setProfile((current) => ({ ...current, [name]: value }))
    setNotice('')
    setError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')

    try {
      const response = await adminRequest('/api/admin/profile', {
        method: 'PUT',
        body: JSON.stringify(profile),
      })
      setProfile(normalizeProfile(response?.data))
      refreshProfile()
      setNotice('Your profile has been saved.')
    } catch (saveError) {
      setError(saveError.message || 'Unable to save the profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-300/15 bg-blue-400/5 px-3 py-1.5 text-xs font-medium text-blue-200">
            <UserRound size={14} aria-hidden="true" />
            Portfolio details
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Profile management
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
            Update the personal details and links shown across your professional portfolio.
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-white/8 bg-slate-900/65 p-5 sm:p-7">
        {loading ? (
          <div className="flex min-h-40 items-center justify-center gap-3 text-sm text-slate-400" role="status">
            <LoaderCircle className="animate-spin text-blue-400" size={20} aria-hidden="true" />
            Loading profile…
          </div>
        ) : error && !profile.full_name ? (
          <div className="py-5">
            <p className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200" role="alert">
              {error}
            </p>
            <button
              type="button"
              onClick={() => {
                setLoading(true)
                setError('')
                setNotice('')
                setReloadKey((key) => key + 1)
              }}
              className="mt-4 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/5"
            >
              Try again
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {error && (
              <p className="mb-5 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200" role="alert">
                {error}
              </p>
            )}
            {notice && (
              <p className="mb-5 rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200" role="status">
                {notice}
              </p>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              {fields.map(({ name, label, type, required, maxLength }) => (
                <div key={name} className={name === 'bio' ? 'sm:col-span-2' : ''}>
                  <label htmlFor={`profile-${name}`} className="mb-2 block text-sm font-medium text-slate-200">
                    {label}
                    {required && <span className="ml-1 text-blue-300" aria-hidden="true">*</span>}
                  </label>
                  {type === 'textarea' ? (
                    <textarea
                      id={`profile-${name}`}
                      name={name}
                      required={required}
                      maxLength={maxLength}
                      rows={5}
                      value={profile[name]}
                      onChange={handleChange}
                      placeholder="Share a little about your professional background"
                      className={`${controlClassName} min-h-32 resize-y`}
                    />
                  ) : (
                    <input
                      id={`profile-${name}`}
                      name={name}
                      type={type || 'text'}
                      required={required}
                      maxLength={maxLength}
                      value={profile[name]}
                      onChange={handleChange}
                      placeholder={type === 'url' ? 'https://' : ''}
                      className={controlClassName}
                    />
                  )}
                </div>
              ))}
            </div>
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-5">
              <p className="text-xs text-slate-500">Fields marked with * are required.</p>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <LoaderCircle className="animate-spin" size={17} aria-hidden="true" />
                ) : (
                  <Save size={17} aria-hidden="true" />
                )}
                {saving ? 'Saving…' : 'Save profile'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}

export default AdminProfile

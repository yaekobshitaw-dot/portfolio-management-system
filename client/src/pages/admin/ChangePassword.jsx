import { useState } from 'react'
import { Eye, EyeOff, KeyRound, LoaderCircle, Save } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAdminAuth } from '../../contexts/adminAuth.js'
import { adminRequest } from '../../lib/adminApi.js'

const passwordFields = [
  { name: 'currentPassword', label: 'Current password', autoComplete: 'current-password' },
  { name: 'newPassword', label: 'New password', autoComplete: 'new-password' },
  { name: 'confirmPassword', label: 'Confirm new password', autoComplete: 'new-password' },
]

const controlClassName = 'ui-field pr-12'

const requirements = [
  { label: 'At least 12 characters', test: (value) => Array.from(value).length >= 12 },
  { label: 'An uppercase letter', test: (value) => /\p{Lu}/u.test(value) },
  { label: 'A lowercase letter', test: (value) => /\p{Ll}/u.test(value) },
  { label: 'A number', test: (value) => /\p{N}/u.test(value) },
  { label: 'A special character', test: (value) => /[\p{P}\p{S}]/u.test(value) },
]

function ChangePassword() {
  const { token, logout } = useAdminAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [visible, setVisible] = useState({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (event) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setError('')
  }

  const validate = () => {
    if (!values.currentPassword) {
      return 'Enter your current password.'
    }
    if (!values.newPassword) {
      return 'Enter a new password.'
    }
    const unmetRequirement = requirements.find(({ test }) => !test(values.newPassword))
    if (unmetRequirement) {
      return `New password must include: ${unmetRequirement.label.toLowerCase()}.`
    }
    if (new TextEncoder().encode(values.newPassword).length > 72) {
      return 'New password must be 72 UTF-8 bytes or fewer.'
    }
    if (values.newPassword === values.currentPassword) {
      return 'New password must be different from your current password.'
    }
    if (!values.confirmPassword) {
      return 'Confirm your new password.'
    }
    if (values.newPassword !== values.confirmPassword) {
      return 'New password and confirmation do not match.'
    }
    return ''
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    const validationError = validate()
    if (validationError) {
      setError(validationError)
      return
    }

    setSaving(true)
    try {
      const response = await adminRequest('/api/admin/account/change-password', {
        method: 'PUT',
        token,
        body: JSON.stringify(values),
      })
      setValues({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setVisible({})
      logout({ revoke: false })
      navigate('/admin/login', {
        replace: true,
        state: { message: response?.message || 'Your password has been changed. Sign in again.' },
      })
    } catch (requestError) {
      setError(requestError.message || 'Unable to change your password.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="mb-7">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-300/15 bg-blue-400/5 px-3 py-1.5 text-xs font-medium text-blue-200">
          <KeyRound size={14} aria-hidden="true" />
          Account security
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          Change password
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
          Update your administrator password. Your current password is required to confirm this
          change.
        </p>
      </div>

      <section className="max-w-2xl rounded-2xl border border-white/8 bg-slate-900/65 p-5 sm:p-7">
        <form onSubmit={handleSubmit} noValidate>
          {error && (
            <p className="mb-5 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200" role="alert">
              {error}
            </p>
          )}
          <div className="space-y-5">
            {passwordFields.map(({ name, label, autoComplete }) => (
              <div key={name}>
                <label htmlFor={`password-${name}`} className="mb-2 block text-sm font-medium text-slate-200">
                  {label}
                </label>
                <div className="relative">
                  <input
                    id={`password-${name}`}
                    name={name}
                    type={visible[name] ? 'text' : 'password'}
                    autoComplete={autoComplete}
                    value={values[name]}
                    onChange={handleChange}
                    maxLength={1024}
                    className={controlClassName}
                    aria-invalid={Boolean(error)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setVisible((current) => ({ ...current, [name]: !current[name] }))}
                    aria-label={`${visible[name] ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
                    className="absolute inset-y-0 right-0 grid w-12 place-items-center text-slate-400 transition hover:text-white focus-visible:outline-2 focus-visible:outline-blue-300"
                  >
                    {visible[name] ? (
                      <EyeOff size={17} aria-hidden="true" />
                    ) : (
                      <Eye size={17} aria-hidden="true" />
                    )}
                  </button>
                </div>
                {name === 'newPassword' && (
                  <ul className="mt-3 grid gap-1.5 text-xs sm:grid-cols-2" aria-label="Password requirements">
                    {requirements.map(({ label: requirement, test }) => (
                      <li
                        key={requirement}
                        className={test(values.newPassword) ? 'text-emerald-300' : 'text-slate-500'}
                      >
                        <span className="mr-2 inline-block w-14">
                          {test(values.newPassword) ? 'Met' : 'Required'}
                        </span>
                        <span className="ml-2">{requirement}</span>
                      </li>
                    ))}
                    <li
                      className={
                        new TextEncoder().encode(values.newPassword).length <= 72
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                      }
                    >
                      <span className="mr-2 inline-block w-14">
                        {new TextEncoder().encode(values.newPassword).length <= 72 ? 'Met' : 'Required'}
                      </span>
                      <span>72 UTF-8 bytes or fewer</span>
                    </li>
                  </ul>
                )}
              </div>
            ))}
          </div>

          <div className="mt-7 flex justify-end border-t border-white/8 pt-5">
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
              {saving ? 'Changing password...' : 'Change password'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default ChangePassword

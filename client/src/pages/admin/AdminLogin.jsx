import { useState } from 'react'
import { ArrowLeft, Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAdminAuth } from '../../contexts/adminAuth.js'

function AdminLogin() {
  const { login } = useAdminAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      await login(email.trim(), password)
      const requestedPath = location.state?.from?.pathname
      const destination =
        requestedPath?.startsWith('/admin/') && requestedPath !== '/admin/login'
          ? requestedPath
          : '/admin/dashboard'
      navigate(destination, { replace: true })
    } catch (loginError) {
      setError(loginError.message || 'Unable to sign in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="admin-theme relative grid min-h-screen place-items-center overflow-hidden px-5 py-12 sm:px-8">
      <div className="pointer-events-none absolute -left-40 top-0 size-96 rounded-full bg-blue-600/10 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-48 -right-24 size-[30rem] rounded-full bg-indigo-500/10 blur-[130px]" />

      <section className="relative grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10 md:grid-cols-[0.85fr_1.15fr]">
        <aside className="admin-login-aside hidden flex-col justify-between border-r border-slate-200 p-10 md:flex">
          <Link to="/" className="flex items-center gap-3 text-slate-900">
            <span className="grid size-11 place-items-center rounded-xl bg-blue-600 text-sm font-bold text-white">
              PF
            </span>
            <span className="text-sm font-semibold">Portfolio workspace</span>
          </Link>
          <div className="py-12">
            <p className="ui-page-kicker">Administrator access</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-slate-950">
              Your portfolio, thoughtfully managed.
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-600">
              Sign in to manage profile details, projects, and messages.
            </p>
          </div>
          <p className="text-xs text-slate-500">Authorized administrators only.</p>
        </aside>

        <div className="relative p-7 sm:p-10">
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-blue-700 md:hidden"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to portfolio
        </Link>

        <div className="mb-6 grid size-12 place-items-center rounded-2xl border border-blue-100 bg-blue-50 text-blue-700">
          <LockKeyhole size={21} aria-hidden="true" />
        </div>
        <p className="ui-page-kicker">
          Portfolio management
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
          Admin sign in
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Sign in to manage your portfolio content.
        </p>

        {location.state?.message && (
          <p
            className="ui-alert ui-alert-success mt-5"
            role="status"
          >
            {location.state.message}
          </p>
        )}

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="admin-email" className="mb-2 block text-sm font-medium text-slate-700">
              Email address
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="username"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className="ui-field"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="admin-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                maxLength={1024}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                className="ui-field pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-xl text-slate-500 transition hover:text-blue-700"
              >
                {showPassword ? (
                  <EyeOff size={18} aria-hidden="true" />
                ) : (
                  <Eye size={18} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p
              className="ui-alert ui-alert-error"
              role="alert"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="ui-button ui-button-primary w-full py-3.5"
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs leading-5 text-slate-500">
          Authorized administrators only. Access is protected by your account credentials.
        </p>
        </div>
      </section>
    </main>
  )
}

export default AdminLogin

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  Globe2,
  ImagePlus,
  KeyRound,
  LoaderCircle,
  Palette,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAdminAuth } from '../../contexts/adminAuth.js'
import { useProfile } from '../../contexts/profileContext.js'
import { adminRequest } from '../../lib/adminApi.js'

const defaultSettings = {
  website_name: '',
  website_title: '',
  website_description: '',
  logo_url: '',
  favicon_url: '',
  theme: 'dark',
  primary_color: '#78ff61',
  seo_title: '',
  seo_description: '',
  meta_keywords: '',
  og_image_url: '',
  footer_text: '',
  copyright_text: '',
  footer_show_admin_link: true,
  maintenance_mode: false,
  maintenance_message: 'We are making a few improvements. Please check back soon.',
  default_language: 'en',
  timezone: 'UTC',
  social_twitter_url: '',
  social_instagram_url: '',
  social_facebook_url: '',
  social_youtube_url: '',
}

const profileFields = [
  'full_name',
  'headline',
  'bio',
  'email',
  'phone',
  'location',
  'avatar_url',
  'resume_url',
  'website_url',
  'linkedin_url',
  'github_url',
]

const emptyProfile = Object.fromEntries(profileFields.map((field) => [field, '']))

const sections = [
  { id: 'profile', label: 'Profile', icon: UserRound, description: 'Identity and professional details' },
  { id: 'website', label: 'Website', icon: Globe2, description: 'Brand and website information' },
  { id: 'appearance', label: 'Appearance', icon: Palette, description: 'Theme and brand color' },
  { id: 'seo', label: 'SEO', icon: Settings, description: 'Search and sharing metadata' },
  { id: 'contact', label: 'Contact', icon: Globe2, description: 'Public contact and social links' },
  { id: 'security', label: 'Security', icon: ShieldCheck, description: 'Password and current session' },
  { id: 'system', label: 'System', icon: Settings, description: 'Maintenance and footer preferences' },
]

const profileSectionFields = [
  { name: 'full_name', label: 'Name', required: true, maxLength: 200 },
  { name: 'headline', label: 'Professional title', maxLength: 200 },
  { name: 'bio', label: 'Bio', kind: 'textarea', maxLength: 10000, rows: 5 },
  { name: 'avatar_url', label: 'Profile photo URL', kind: 'url', maxLength: 2048 },
]

const contactFields = [
  { name: 'email', label: 'Public contact email', kind: 'email', maxLength: 254 },
  { name: 'phone', label: 'Phone number', kind: 'tel', maxLength: 50 },
  { name: 'location', label: 'Location', maxLength: 200 },
  { name: 'website_url', label: 'Website URL', kind: 'url', maxLength: 2048 },
  { name: 'linkedin_url', label: 'LinkedIn URL', kind: 'url', maxLength: 2048 },
  { name: 'github_url', label: 'GitHub URL', kind: 'url', maxLength: 2048 },
  { name: 'social_twitter_url', label: 'X / Twitter URL', kind: 'url', maxLength: 2048, source: 'settings' },
  { name: 'social_instagram_url', label: 'Instagram URL', kind: 'url', maxLength: 2048, source: 'settings' },
  { name: 'social_facebook_url', label: 'Facebook URL', kind: 'url', maxLength: 2048, source: 'settings' },
  { name: 'social_youtube_url', label: 'YouTube URL', kind: 'url', maxLength: 2048, source: 'settings' },
]

const websiteFields = [
  { name: 'website_name', label: 'Website name', maxLength: 120 },
  { name: 'website_title', label: 'Website title', maxLength: 200 },
  { name: 'website_description', label: 'Website description', kind: 'textarea', maxLength: 500, rows: 3 },
]

const seoFields = [
  { name: 'seo_title', label: 'SEO title', maxLength: 200 },
  { name: 'seo_description', label: 'SEO description', kind: 'textarea', maxLength: 500, rows: 3 },
  { name: 'meta_keywords', label: 'Meta keywords', kind: 'textarea', maxLength: 500, rows: 2 },
  { name: 'og_image_url', label: 'Open Graph image URL', kind: 'url', maxLength: 2048 },
]

const systemFields = [
  { name: 'maintenance_message', label: 'Maintenance message', kind: 'textarea', maxLength: 500, rows: 3 },
  { name: 'default_language', label: 'Default language', maxLength: 35 },
  { name: 'timezone', label: 'Timezone', maxLength: 100 },
  { name: 'footer_text', label: 'Footer text', kind: 'textarea', maxLength: 500, rows: 3 },
  { name: 'copyright_text', label: 'Copyright text', maxLength: 300 },
]

const normalizeSettings = (settings) =>
  Object.fromEntries(
    Object.keys(defaultSettings).map((field) => [
      field,
      typeof settings?.[field] === 'boolean'
        ? settings[field]
        : typeof settings?.[field] === 'string'
          ? settings[field]
          : defaultSettings[field],
    ]),
  )

const normalizeProfile = (profile) =>
  Object.fromEntries(profileFields.map((field) => [
    field,
    typeof profile?.[field] === 'string' ? profile[field] : '',
  ]))

function TextField({ field, value, onChange, idPrefix }) {
  const { name, label, kind, maxLength, rows, required } = field
  const id = `${idPrefix}-${name}`
  const className = `ui-field${kind === 'textarea' ? ' min-h-24 resize-y' : ''}`

  return (
    <div className={field.wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="ml-1 text-blue-600" aria-hidden="true">*</span>}
      </label>
      {kind === 'textarea' ? (
        <textarea
          id={id}
          name={name}
          rows={rows || 3}
          maxLength={maxLength}
          required={required}
          value={value}
          onChange={onChange}
          className={className}
        />
      ) : (
        <input
          id={id}
          name={name}
          type={kind || 'text'}
          maxLength={maxLength}
          required={required}
          value={value}
          onChange={onChange}
          placeholder={kind === 'url' ? 'https://' : ''}
          className={className}
        />
      )}
    </div>
  )
}

function AssetField({ label, value, onChange, onUpload, uploading, id }) {
  const inputRef = useRef(null)

  return (
    <div>
      <label htmlFor={`${id}-url`} className="mb-2 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id={`${id}-url`}
          type="url"
          value={value}
          onChange={onChange}
          placeholder="https://"
          maxLength={2048}
          className="ui-field min-w-0 flex-1"
        />
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) onUpload(file)
            event.target.value = ''
          }}
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {uploading ? (
            <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
          ) : (
            <ImagePlus size={16} aria-hidden="true" />
          )}
          {uploading ? 'Uploading…' : 'Upload image'}
        </button>
      </div>
      {value && (
        <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
          <img src={value} alt="" className="size-10 rounded-lg border border-slate-200 object-cover" />
          <span className="break-all">{value}</span>
        </div>
      )}
      <p className="mt-2 text-xs text-slate-500">JPG, PNG, or WebP. Maximum file size 5 MB.</p>
    </div>
  )
}

function ToggleField({ name, label, description, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4">
      <input
        type="checkbox"
        name={name}
        checked={checked}
        onChange={onChange}
        className="mt-1 size-4 accent-blue-600"
      />
      <span>
        <span className="block text-sm font-semibold text-slate-800">{label}</span>
        {description && <span className="mt-1 block text-xs leading-5 text-slate-500">{description}</span>}
      </span>
    </label>
  )
}

function AdminSettings() {
  const { token, logout } = useAdminAuth()
  const { refreshProfile } = useProfile()
  const navigate = useNavigate()
  const [activeSection, setActiveSection] = useState('profile')
  const [settings, setSettings] = useState(defaultSettings)
  const [savedSettings, setSavedSettings] = useState(defaultSettings)
  const [profile, setProfile] = useState(emptyProfile)
  const [savedProfile, setSavedProfile] = useState(emptyProfile)
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingField, setUploadingField] = useState('')
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    Promise.all([
      adminRequest('/api/admin/settings'),
      adminRequest('/api/admin/profile'),
    ])
      .then(([settingsResponse, profileResponse]) => {
        if (!active) return
        const nextSettings = normalizeSettings(settingsResponse?.data)
        const nextProfile = normalizeProfile(profileResponse?.data)
        setSettings(nextSettings)
        setSavedSettings(nextSettings)
        setProfile(nextProfile)
        setSavedProfile(nextProfile)
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message || 'Unable to load global settings.')
          setLoadFailed(true)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [reloadKey])

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(settings) !== JSON.stringify(savedSettings)
      || JSON.stringify(profile) !== JSON.stringify(savedProfile),
    [profile, savedProfile, savedSettings, settings],
  )
  const sectionHasUnsavedChanges = useMemo(() => {
    const profileChanged = JSON.stringify(profile) !== JSON.stringify(savedProfile)
    const settingsChanged = JSON.stringify(settings) !== JSON.stringify(savedSettings)
    if (activeSection === 'profile') return profileChanged
    if (activeSection === 'contact') return profileChanged || settingsChanged
    if (activeSection === 'security') return false
    return settingsChanged
  }, [activeSection, profile, savedProfile, savedSettings, settings])

  useEffect(() => {
    if (!hasUnsavedChanges) return undefined

    const warnBeforeUnload = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    const warnBeforeNavigation = (event) => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return
      const destination = new URL(link.href, window.location.href)
      if (destination.href === window.location.href) return
      if (!window.confirm('You have unsaved changes. Leave this page and discard them?')) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    let restoringHistory = false
    const warnBeforeHistoryNavigation = () => {
      if (restoringHistory) {
        restoringHistory = false
        return
      }
      if (!window.confirm('You have unsaved changes. Leave this page and discard them?')) {
        restoringHistory = true
        window.history.go(1)
      }
    }
    window.addEventListener('beforeunload', warnBeforeUnload)
    window.addEventListener('click', warnBeforeNavigation, true)
    window.addEventListener('popstate', warnBeforeHistoryNavigation)
    return () => {
      window.removeEventListener('beforeunload', warnBeforeUnload)
      window.removeEventListener('click', warnBeforeNavigation, true)
      window.removeEventListener('popstate', warnBeforeHistoryNavigation)
    }
  }, [hasUnsavedChanges])

  const handleProfileChange = (event) => {
    const { name, value } = event.target
    setProfile((current) => ({ ...current, [name]: value }))
    setError('')
    setNotice('')
  }

  const handleSettingsChange = (event) => {
    const { name, value, type, checked } = event.target
    setSettings((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
    setError('')
    setNotice('')
  }

  const uploadAsset = async (fieldName, file, assetType, updateField) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a JPG, PNG, or WebP image.')
      return
    }
    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
      setError('Image size must be greater than 0 and no more than 5 MB.')
      return
    }
    setUploadingField(fieldName)
    setError('')
    setNotice('')
    try {
      const response = await adminRequest(`/api/admin/settings/assets/${assetType}`, {
        method: 'POST',
        headers: { 'Content-Type': file.type },
        body: file,
      })
      const imageUrl = response?.data?.image_url
      if (typeof imageUrl !== 'string' || !imageUrl) {
        throw new Error('The server did not return the uploaded image URL.')
      }
      updateField(imageUrl)
      setNotice('Image uploaded. Save Changes to publish it.')
    } catch (uploadError) {
      setError(uploadError.message || 'Unable to upload the image.')
    } finally {
      setUploadingField('')
    }
  }

  const handleSave = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      if (activeSection === 'profile' || activeSection === 'contact') {
        const response = await adminRequest('/api/admin/profile', {
          method: 'PUT',
          body: JSON.stringify(profile),
        })
        const nextProfile = normalizeProfile(response?.data)
        setProfile(nextProfile)
        setSavedProfile(nextProfile)
      }
      if (activeSection !== 'profile') {
        const response = await adminRequest('/api/admin/settings', {
          method: 'PUT',
          body: JSON.stringify(settings),
        })
        const nextSettings = normalizeSettings(response?.data)
        setSettings(nextSettings)
        setSavedSettings(nextSettings)
      }
      refreshProfile()
      const otherChangesRemain = activeSection === 'profile'
        ? JSON.stringify(settings) !== JSON.stringify(savedSettings)
        : activeSection !== 'contact' && JSON.stringify(profile) !== JSON.stringify(savedProfile)
      setNotice(otherChangesRemain
        ? 'This section is saved. You still have unsaved changes in another section.'
        : 'Settings saved successfully.')
    } catch (saveError) {
      setError(saveError.message || 'Unable to save settings.')
    } finally {
      setSaving(false)
    }
  }

  const resetSection = () => {
    if (activeSection === 'profile' || activeSection === 'contact') {
      setProfile(savedProfile)
    }
    if (activeSection !== 'profile') {
      setSettings(savedSettings)
    }
    setError('')
    setNotice('')
  }

  const handlePasswordChange = (event) => {
    const { name, value } = event.target
    setPasswords((current) => ({ ...current, [name]: value }))
    setError('')
    setNotice('')
  }

  const handlePasswordSubmit = async (event) => {
    event.preventDefault()
    setPasswordSaving(true)
    setError('')
    setNotice('')
    try {
      const response = await adminRequest('/api/admin/account/change-password', {
        method: 'PUT',
        token,
        body: JSON.stringify(passwords),
      })
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' })
      await logout({ revoke: false })
      navigate('/admin/login', {
        replace: true,
        state: { message: response?.message || 'Your password has been changed. Sign in again.' },
      })
    } catch (passwordError) {
      setError(passwordError.message || 'Unable to change the password.')
    } finally {
      setPasswordSaving(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/admin/login', { replace: true })
  }

  const active = sections.find((section) => section.id === activeSection)

  return (
    <div className="pb-8">
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700">
            <Settings size={14} aria-hidden="true" />
            Centralized website configuration
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Global settings
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Manage the public portfolio, brand, search metadata, and system preferences in one place.
          </p>
        </div>
        {hasUnsavedChanges && (
          <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
            <AlertTriangle size={14} aria-hidden="true" />
            Unsaved changes
          </span>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[230px_minmax(0,1fr)]">
        <nav
          aria-label="Settings sections"
          className="flex gap-2 overflow-x-auto pb-2 lg:block lg:space-y-1 lg:overflow-visible lg:pb-0"
        >
          {sections.map(({ id, label, description, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveSection(id)
                setError('')
                setNotice('')
              }}
              aria-current={activeSection === id ? 'page' : undefined}
              className={`flex min-w-max items-center gap-3 rounded-xl px-3 py-3 text-left transition lg:w-full ${
                activeSection === id
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon size={18} aria-hidden="true" />
              <span>
                <span className="block text-sm font-semibold">{label}</span>
                <span className="hidden text-[11px] text-slate-500 lg:block">{description}</span>
              </span>
            </button>
          ))}
        </nav>

        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-5 sm:px-7">
            <h2 className="text-lg font-semibold text-slate-900">{active?.label}</h2>
            <p className="mt-1 text-sm text-slate-500">{active?.description}</p>
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-slate-500" role="status">
              <LoaderCircle className="animate-spin text-blue-600" size={20} aria-hidden="true" />
              Loading settings…
            </div>
          ) : loadFailed ? (
            <div className="p-5 sm:p-7">
              <p className="ui-alert ui-alert-error" role="alert">{error}</p>
              <button
                type="button"
                onClick={() => {
                  setError('')
                  setLoadFailed(false)
                  setLoading(true)
                  setReloadKey((key) => key + 1)
                }}
                className="mt-4 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Try again
              </button>
            </div>
          ) : activeSection === 'security' ? (
            <div className="space-y-8 p-5 sm:p-7">
              {error && <p className="ui-alert ui-alert-error" role="alert">{error}</p>}
              {notice && <p className="ui-alert ui-alert-success" role="status">{notice}</p>}
              <form onSubmit={handlePasswordSubmit} className="max-w-2xl space-y-5">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Change administrator password</h3>
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    Your current password is verified by the server. Passwords and authentication secrets are never included in site settings.
                  </p>
                </div>
                {[
                  ['currentPassword', 'Current password', 'current-password'],
                  ['newPassword', 'New password', 'new-password'],
                  ['confirmPassword', 'Confirm new password', 'new-password'],
                ].map(([name, label, autoComplete]) => (
                  <div key={name}>
                    <label htmlFor={`settings-${name}`} className="mb-2 block text-sm font-medium text-slate-700">
                      {label}
                    </label>
                    <input
                      id={`settings-${name}`}
                      name={name}
                      type="password"
                      autoComplete={autoComplete}
                      maxLength={1024}
                      required
                      value={passwords[name]}
                      onChange={handlePasswordChange}
                      className="ui-field"
                    />
                  </div>
                ))}
                <button
                  type="submit"
                  disabled={passwordSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {passwordSaving ? <LoaderCircle size={17} className="animate-spin" aria-hidden="true" /> : <KeyRound size={17} aria-hidden="true" />}
                  {passwordSaving ? 'Changing password…' : 'Change password'}
                </button>
              </form>

              <div className="max-w-2xl border-t border-slate-200 pt-6">
                <h3 className="text-sm font-semibold text-slate-900">Current session</h3>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Administrator sessions expire after one hour. Signing out revokes this session using the existing authentication system.
                </p>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-4 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Sign out this session
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave}>
              <div className="space-y-6 p-5 sm:p-7">
                {activeSection === 'profile' && (
                  <div className="space-y-6">
                    <AssetField
                      id="profile-avatar"
                      label="Profile photo"
                      value={profile.avatar_url}
                      onChange={(event) => handleProfileChange({ target: { name: 'avatar_url', value: event.target.value } })}
                      uploading={uploadingField === 'avatar_url'}
                      onUpload={(file) => uploadAsset(
                        'avatar_url',
                        file,
                        'profile',
                        (value) => setProfile((current) => ({ ...current, avatar_url: value })),
                      )}
                    />
                    <div className="grid gap-5 sm:grid-cols-2">
                      {profileSectionFields.filter((field) => field.name !== 'avatar_url').map((field) => (
                        <TextField
                          key={field.name}
                          field={field}
                          value={profile[field.name]}
                          onChange={handleProfileChange}
                          idPrefix="profile"
                        />
                      ))}
                    </div>
                    <p className="text-xs leading-5 text-slate-500">
                      Contact details and social profiles are managed in the Contact section. Your existing avatar_url field is updated when this profile is saved.
                    </p>
                  </div>
                )}

                {activeSection === 'website' && (
                  <div className="space-y-6">
                    <div className="grid gap-5 sm:grid-cols-2">
                      {websiteFields.map((field) => (
                        <TextField
                          key={field.name}
                          field={{ ...field, wide: field.name === 'website_description' }}
                          value={settings[field.name]}
                          onChange={handleSettingsChange}
                          idPrefix="site"
                        />
                      ))}
                    </div>
                    <AssetField
                      id="site-logo"
                      label="Website logo"
                      value={settings.logo_url}
                      onChange={(event) => handleSettingsChange({ target: { name: 'logo_url', value: event.target.value } })}
                      uploading={uploadingField === 'logo_url'}
                      onUpload={(file) => uploadAsset(
                        'logo_url',
                        file,
                        'site',
                        (value) => setSettings((current) => ({ ...current, logo_url: value })),
                      )}
                    />
                    <AssetField
                      id="site-favicon"
                      label="Website favicon"
                      value={settings.favicon_url}
                      onChange={(event) => handleSettingsChange({ target: { name: 'favicon_url', value: event.target.value } })}
                      uploading={uploadingField === 'favicon_url'}
                      onUpload={(file) => uploadAsset(
                        'favicon_url',
                        file,
                        'site',
                        (value) => setSettings((current) => ({ ...current, favicon_url: value })),
                      )}
                    />
                  </div>
                )}

                {activeSection === 'appearance' && (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="settings-theme" className="mb-2 block text-sm font-medium text-slate-700">Public theme</label>
                      <select id="settings-theme" name="theme" value={settings.theme} onChange={handleSettingsChange} className="ui-field">
                        <option value="dark">Dark</option>
                        <option value="light">Light</option>
                      </select>
                      <p className="mt-2 text-xs text-slate-500">Applies consistently across public portfolio pages.</p>
                    </div>
                    <div>
                      <label htmlFor="settings-primary-color" className="mb-2 block text-sm font-medium text-slate-700">Primary brand color</label>
                      <div className="flex gap-3">
                        <input
                          id="settings-primary-color"
                          name="primary_color"
                          type="color"
                          value={settings.primary_color}
                          onChange={handleSettingsChange}
                          className="h-11 w-14 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
                        />
                        <input
                          aria-label="Primary brand color hex value"
                          name="primary_color"
                          value={settings.primary_color}
                          pattern="#[0-9a-fA-F]{6}"
                          onChange={handleSettingsChange}
                          className="ui-field"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeSection === 'seo' && (
                  <div className="grid gap-5 sm:grid-cols-2">
                    {seoFields.map((field) => (
                      <TextField
                        key={field.name}
                        field={{ ...field, wide: field.name !== 'seo_title' }}
                        value={settings[field.name]}
                        onChange={handleSettingsChange}
                        idPrefix="seo"
                      />
                    ))}
                    <p className="text-xs leading-5 text-slate-500 sm:col-span-2">
                      Global SEO title and description are applied to the public pages; page-specific titles remain descriptive.
                    </p>
                  </div>
                )}

                {activeSection === 'contact' && (
                  <div className="grid gap-5 sm:grid-cols-2">
                    {contactFields.map((field) => (
                      <TextField
                        key={field.name}
                        field={field}
                        value={field.source === 'settings' ? settings[field.name] : profile[field.name]}
                        onChange={field.source === 'settings' ? handleSettingsChange : handleProfileChange}
                        idPrefix="contact"
                      />
                    ))}
                    <p className="text-xs leading-5 text-slate-500 sm:col-span-2">
                      Contact details and the existing LinkedIn/GitHub/website links are saved to your portfolio profile. Additional social URLs are saved as public site settings.
                    </p>
                  </div>
                )}

                {activeSection === 'system' && (
                  <div className="space-y-6">
                    <div className="grid gap-5 sm:grid-cols-2">
                      <ToggleField
                        name="maintenance_mode"
                        label="Enable maintenance mode"
                        description="Public visitors will see a maintenance notice. Administrator routes remain available."
                        checked={settings.maintenance_mode}
                        onChange={handleSettingsChange}
                      />
                      <ToggleField
                        name="footer_show_admin_link"
                        label="Show administrator link in footer"
                        checked={settings.footer_show_admin_link}
                        onChange={handleSettingsChange}
                      />
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                      {systemFields.map((field) => (
                        <TextField
                          key={field.name}
                          field={{ ...field, wide: field.name === 'maintenance_message' || field.name === 'footer_text' }}
                          value={settings[field.name]}
                          onChange={handleSettingsChange}
                          idPrefix="system"
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-5 py-4 sm:px-7">
                <button
                  type="button"
                  onClick={resetSection}
                  disabled={saving || !sectionHasUnsavedChanges}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  Reset
                </button>
                <button
                  type="submit"
                  disabled={saving || Boolean(uploadingField)}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? <LoaderCircle size={17} className="animate-spin" aria-hidden="true" /> : <Save size={17} aria-hidden="true" />}
                  {saving ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  )
}

export default AdminSettings

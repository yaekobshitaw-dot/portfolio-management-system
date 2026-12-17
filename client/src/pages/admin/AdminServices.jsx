import { useEffect, useState } from 'react'
import {
  AlertCircle,
  Braces,
  BriefcaseBusiness,
  Code2,
  Database,
  Globe,
  LayoutDashboard,
  Lightbulb,
  LoaderCircle,
  MonitorSmartphone,
  Palette,
  Pencil,
  Plus,
  Server,
  Smartphone,
  Trash2,
  Wrench,
  X,
  Zap,
} from 'lucide-react'
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx'
import { adminRequest } from '../../lib/adminApi.js'

const serviceIcons = {
  Braces,
  BriefcaseBusiness,
  Code2,
  Database,
  Globe,
  LayoutDashboard,
  Lightbulb,
  MonitorSmartphone,
  Palette,
  Server,
  Smartphone,
  Wrench,
  Zap,
}

const emptyService = {
  title: '',
  description: '',
  icon: '',
  is_active: true,
  sort_order: 0,
}

const controlClassName = 'ui-field'

const normalizeService = (service) => ({
  ...emptyService,
  ...service,
  description: service?.description ?? '',
  icon: Object.prototype.hasOwnProperty.call(serviceIcons, service?.icon)
    ? service.icon
    : '',
  is_active: service?.is_active ?? true,
  sort_order: service?.sort_order ?? 0,
})

const sortServices = (services) =>
  [...services].sort(
    (left, right) =>
      left.sort_order - right.sort_order ||
      left.title.localeCompare(right.title),
  )

function AdminServices() {
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyService)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    let active = true

    adminRequest('/api/admin/services')
      .then((response) => {
        if (active) {
          setServices(Array.isArray(response?.data) ? response.data : [])
          setError('')
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message || 'Unable to load services.')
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

  const openAddForm = () => {
    setEditingId(null)
    setForm(emptyService)
    setFormError('')
    setError('')
    setNotice('')
    setIsFormOpen(true)
  }

  const openEditForm = (service) => {
    setEditingId(service.id)
    setForm(normalizeService(service))
    setFormError('')
    setError('')
    setNotice('')
    setIsFormOpen(true)
  }

  const closeForm = () => {
    if (saving) return
    setIsFormOpen(false)
    setEditingId(null)
    setForm(emptyService)
    setFormError('')
  }

  const handleChange = (event) => {
    const { name, value, checked, type } = event.target
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }))
    setFormError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError('')
    setError('')
    setNotice('')

    const title = form.title.trim()
    if (!title) {
      setFormError('Service title is required.')
      return
    }
    if (title.length > 200) {
      setFormError('Service title must be 200 characters or fewer.')
      return
    }
    if (form.description.length > 10000) {
      setFormError('Description must be 10000 characters or fewer.')
      return
    }

    const sortOrder = Number(form.sort_order)
    if (
      !Number.isInteger(sortOrder) ||
      sortOrder < 0 ||
      sortOrder > 2147483647
    ) {
      setFormError('Sort order must be a non-negative whole number.')
      return
    }

    const payload = {
      title,
      description: form.description.trim() || null,
      icon: form.icon || null,
      is_active: form.is_active,
      sort_order: sortOrder,
    }

    setSaving(true)
    try {
      const response = await adminRequest(
        editingId ? `/api/admin/services/${editingId}` : '/api/admin/services',
        {
          method: editingId ? 'PUT' : 'POST',
          body: JSON.stringify(payload),
        },
      )
      const savedService = response?.data
      setServices((current) =>
        sortServices(
          editingId
            ? current.map((service) =>
                service.id === editingId ? savedService : service,
              )
            : [...current, savedService],
        ),
      )
      setIsFormOpen(false)
      setEditingId(null)
      setForm(emptyService)
      setNotice(response?.message || 'Service saved.')
    } catch (saveError) {
      setFormError(saveError.message || 'Unable to save the service.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = (service) => setDeleteTarget(service)

  const confirmDelete = async () => {
    const service = deleteTarget
    if (!service) return
    setDeletingId(service.id)
    setError('')
    setNotice('')
    try {
      const response = await adminRequest(`/api/admin/services/${service.id}`, {
        method: 'DELETE',
      })
      setServices((current) => current.filter((item) => item.id !== service.id))
      setNotice(response?.message || 'Service deleted.')
    } catch (deleteError) {
      setError(deleteError.message || 'Unable to delete the service.')
    } finally {
      setDeletingId(null)
      setDeleteTarget(null)
    }
  }

  return (
    <div>
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-300/15 bg-blue-400/5 px-3 py-1.5 text-xs font-medium text-blue-200">
            <Wrench size={14} aria-hidden="true" />
            Portfolio details
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Services management
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
            Manage the services shown on your public portfolio.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddForm}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
        >
          <Plus size={17} aria-hidden="true" />
          Add service
        </button>
      </div>

      {error && (
        <p
          className="mb-5 flex items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"
          role="alert"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
      {notice && (
        <p
          className="mb-5 rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200"
          role="status"
        >
          {notice}
        </p>
      )}

      {loading ? (
        <div
          className="flex min-h-48 items-center justify-center gap-3 rounded-2xl border border-white/8 bg-slate-900/65 text-sm text-slate-400"
          role="status"
        >
          <LoaderCircle className="animate-spin text-blue-400" size={20} aria-hidden="true" />
          Loading services…
        </div>
      ) : error && services.length === 0 ? (
        <div className="rounded-2xl border border-white/8 bg-slate-900/65 p-6 text-center">
          <button
            type="button"
            onClick={() => {
              setLoading(true)
              setError('')
              setReloadKey((key) => key + 1)
            }}
            className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/5"
          >
            Try again
          </button>
        </div>
      ) : services.length === 0 ? (
        <div className="rounded-2xl border border-white/8 bg-slate-900/65 px-6 py-14 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-blue-300/10 bg-blue-400/5 text-blue-300">
            <Wrench size={21} aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-semibold text-white">No services added yet</h2>
          <p className="mt-2 text-sm text-slate-400">
            Add your first service to show it on your public portfolio.
          </p>
          <button
            type="button"
            onClick={openAddForm}
            className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/5"
          >
            <Plus size={16} aria-hidden="true" />
            Add service
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {services.map((service) => {
            const Icon = serviceIcons[service.icon] || Wrench
            return (
              <article
                key={service.id}
                className="flex min-h-56 flex-col rounded-2xl border border-white/8 bg-slate-900/65 p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-blue-500/10 text-blue-300">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                      service.is_active
                        ? 'border-emerald-300/15 bg-emerald-300/5 text-emerald-200'
                        : 'border-slate-300/10 bg-slate-300/5 text-slate-400'
                    }`}
                  >
                    {service.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-semibold text-white">{service.title}</h2>
                <p className="mt-2 flex-1 whitespace-pre-line text-sm leading-6 text-slate-400">
                  {service.description || 'No description provided.'}
                </p>
                <div className="mt-5 flex items-center justify-between border-t border-white/6 pt-4">
                  <span className="text-xs text-slate-500">Order {service.sort_order}</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditForm(service)}
                      aria-label={`Edit ${service.title}`}
                      className="grid size-9 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:border-blue-300/30 hover:bg-blue-400/10 hover:text-blue-200"
                    >
                      <Pencil size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(service)}
                      disabled={deletingId === service.id}
                      aria-label={`Delete ${service.title}`}
                      className="grid size-9 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:border-rose-300/30 hover:bg-rose-400/10 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deletingId === service.id ? (
                        <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
                      ) : (
                        <Trash2 size={16} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm()
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="service-form-title"
            className="my-auto w-full max-w-xl rounded-2xl border border-white/10 bg-slate-900 p-5 shadow-2xl sm:p-7"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h2 id="service-form-title" className="text-xl font-semibold text-white">
                  {editingId ? 'Edit service' : 'Add service'}
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Update the details displayed on your portfolio.
                </p>
              </div>
              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                aria-label="Cancel"
                className="grid size-9 place-items-center rounded-lg text-slate-400 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
              >
                <X size={19} aria-hidden="true" />
              </button>
            </div>

            {formError && (
              <p
                className="mb-5 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"
                role="alert"
              >
                {formError}
              </p>
            )}

            <form onSubmit={handleSubmit}>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="service-title" className="mb-2 block text-sm font-medium text-slate-200">
                    Service title <span className="text-blue-300" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="service-title"
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    required
                    maxLength={200}
                    className={controlClassName}
                    placeholder="Web development"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="service-description" className="mb-2 block text-sm font-medium text-slate-200">
                    Description
                  </label>
                  <textarea
                    id="service-description"
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    maxLength={10000}
                    rows={4}
                    className={controlClassName}
                    placeholder="Describe this service"
                  />
                </div>
                <div>
                  <label htmlFor="service-icon" className="mb-2 block text-sm font-medium text-slate-200">
                    Icon
                  </label>
                  <select
                    id="service-icon"
                    name="icon"
                    value={form.icon}
                    onChange={handleChange}
                    className={controlClassName}
                  >
                    <option value="">No icon</option>
                    {Object.keys(serviceIcons).map((iconName) => (
                      <option key={iconName} value={iconName}>{iconName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="service-sort-order" className="mb-2 block text-sm font-medium text-slate-200">
                    Sort order
                  </label>
                  <input
                    id="service-sort-order"
                    name="sort_order"
                    type="number"
                    min="0"
                    max="2147483647"
                    step="1"
                    value={form.sort_order}
                    onChange={handleChange}
                    required
                    className={controlClassName}
                  />
                </div>
                <label className="flex items-center gap-3 text-sm font-medium text-slate-200 sm:col-span-2">
                  <input
                    type="checkbox"
                    name="is_active"
                    checked={form.is_active}
                    onChange={handleChange}
                    className="size-4 rounded border-white/20 bg-slate-950 text-blue-500 focus:ring-blue-500"
                  />
                  Active on public portfolio
                </label>
              </div>

              <div className="mt-7 flex flex-wrap justify-end gap-3 border-t border-white/8 pt-5">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving && <LoaderCircle className="animate-spin" size={16} aria-hidden="true" />}
                  {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add service'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete service?"
        description={
          deleteTarget
            ? `This will permanently remove ${deleteTarget.title} from your portfolio.`
            : ''
        }
        confirmLabel="Delete service"
        busy={deletingId !== null}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  )
}

export default AdminServices

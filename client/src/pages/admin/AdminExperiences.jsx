import { useEffect, useState } from 'react'
import {
  AlertCircle,
  BriefcaseBusiness,
  CalendarDays,
  LoaderCircle,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx'
import { adminRequest } from '../../lib/adminApi.js'

const employmentTypes = [
  'Internship',
  'Full-time',
  'Part-time',
  'Contract',
  'Volunteer',
  'Other',
]

const emptyExperience = {
  company: '',
  job_title: '',
  employment_type: '',
  location: '',
  description: '',
  start_date: '',
  end_date: '',
  is_current: false,
  sort_order: 0,
}

const controlClassName = 'ui-field'

const normalizeExperience = (record) => ({
  ...emptyExperience,
  ...record,
  start_date: record?.start_date?.slice(0, 10) || '',
  end_date: record?.end_date?.slice(0, 10) || '',
})

const formatDate = (date) =>
  date
    ? new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
      })
    : ''

function AdminExperiences() {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyExperience)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    let active = true

    adminRequest('/api/admin/experiences')
      .then((response) => {
        if (active) {
          setRecords(Array.isArray(response?.data) ? response.data : [])
          setError('')
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message || 'Unable to load experience records.')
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
    setForm(emptyExperience)
    setFormError('')
    setError('')
    setNotice('')
    setIsFormOpen(true)
  }

  const openEditForm = (record) => {
    setEditingId(record.id)
    setForm(normalizeExperience(record))
    setFormError('')
    setError('')
    setNotice('')
    setIsFormOpen(true)
  }

  const closeForm = () => {
    if (saving) return
    setIsFormOpen(false)
    setEditingId(null)
    setForm(emptyExperience)
    setFormError('')
  }

  const handleChange = (event) => {
    const { name, value, checked, type } = event.target
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
      ...(name === 'is_current' && checked ? { end_date: '' } : {}),
    }))
    setFormError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError('')
    setError('')
    setNotice('')

    if (!form.company.trim()) {
      setFormError('Company name is required.')
      return
    }
    if (!form.job_title.trim()) {
      setFormError('Job title is required.')
      return
    }
    if (!form.start_date) {
      setFormError('Start date is required.')
      return
    }
    if (form.end_date && form.end_date < form.start_date) {
      setFormError('End date cannot be earlier than start date.')
      return
    }

    const sortOrder = Number(form.sort_order)
    if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 2147483647) {
      setFormError('Sort order must be a non-negative whole number.')
      return
    }

    const payload = {
      company: form.company.trim(),
      job_title: form.job_title.trim(),
      employment_type: form.employment_type || null,
      location: form.location.trim() || null,
      description: form.description.trim() || null,
      start_date: form.start_date,
      end_date: form.is_current ? null : form.end_date || null,
      is_current: form.is_current,
      sort_order: sortOrder,
    }

    setSaving(true)
    try {
      const response = await adminRequest(
        editingId ? `/api/admin/experiences/${editingId}` : '/api/admin/experiences',
        {
          method: editingId ? 'PUT' : 'POST',
          body: JSON.stringify(payload),
        },
      )
      const savedRecord = response?.data
      setRecords((current) => {
        const next = editingId
          ? current.map((record) => (record.id === editingId ? savedRecord : record))
          : [...current, savedRecord]
        return next.sort(
          (left, right) =>
            left.sort_order - right.sort_order ||
            (right.start_date || '').localeCompare(left.start_date || ''),
        )
      })
      setIsFormOpen(false)
      setEditingId(null)
      setForm(emptyExperience)
      setNotice(response?.message || 'Experience record saved.')
    } catch (saveError) {
      setFormError(saveError.message || 'Unable to save the experience record.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = (record) => setDeleteTarget(record)

  const confirmDelete = async () => {
    const record = deleteTarget
    if (!record) return
    setDeletingId(record.id)
    setError('')
    setNotice('')
    try {
      const response = await adminRequest(`/api/admin/experiences/${record.id}`, {
        method: 'DELETE',
      })
      setRecords((current) => current.filter((item) => item.id !== record.id))
      setNotice(response?.message || 'Experience record deleted.')
    } catch (deleteError) {
      setError(deleteError.message || 'Unable to delete the experience record.')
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
            <BriefcaseBusiness size={14} aria-hidden="true" />
            Portfolio details
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Experience management
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
            Manage the roles and employment history shown on your public portfolio.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddForm}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
        >
          <Plus size={17} aria-hidden="true" />
          Add experience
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

      <section
        className="overflow-hidden rounded-2xl border border-white/8 bg-slate-900/65"
        aria-label="Experience records"
      >
        {loading ? (
          <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-slate-400" role="status">
            <LoaderCircle className="animate-spin text-blue-400" size={20} aria-hidden="true" />
            Loading experience records…
          </div>
        ) : error && records.length === 0 ? (
          <div className="p-6 text-center">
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
        ) : records.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-blue-300/10 bg-blue-400/5 text-blue-300">
              <CalendarDays size={21} aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-semibold text-white">No experience records yet</h2>
            <p className="mt-2 text-sm text-slate-400">
              Add your first role to display it on your public portfolio.
            </p>
            <button
              type="button"
              onClick={openAddForm}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/5"
            >
              <Plus size={16} aria-hidden="true" />
              Add experience
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-white/8 bg-white/[0.02] text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-4 font-medium">Role</th>
                  <th scope="col" className="px-5 py-4 font-medium">Company</th>
                  <th scope="col" className="px-5 py-4 font-medium">Period</th>
                  <th scope="col" className="px-5 py-4 font-medium">Order</th>
                  <th scope="col" className="px-5 py-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {records.map((record) => (
                  <tr key={record.id} className="text-slate-300">
                    <td className="px-5 py-4">
                      <p className="font-medium text-white">{record.job_title}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {record.employment_type || 'Employment type not specified'}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      {record.company}
                      {record.location && (
                        <p className="mt-1 text-xs text-slate-500">{record.location}</p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-slate-400">
                      {formatDate(record.start_date)}
                      {' – '}
                      {record.is_current ? 'Present' : formatDate(record.end_date) || '—'}
                    </td>
                    <td className="px-5 py-4 text-slate-400">{record.sort_order}</td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditForm(record)}
                          aria-label={`Edit ${record.job_title} at ${record.company}`}
                          className="grid size-9 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:border-blue-300/30 hover:bg-blue-400/10 hover:text-blue-200"
                        >
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(record)}
                          disabled={deletingId === record.id}
                          aria-label={`Delete ${record.job_title} at ${record.company}`}
                          className="grid size-9 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:border-rose-300/30 hover:bg-rose-400/10 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {deletingId === record.id ? (
                            <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
                          ) : (
                            <Trash2 size={16} aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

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
            aria-labelledby="experience-form-title"
            className="my-auto w-full max-w-2xl rounded-2xl border border-white/10 bg-slate-900 p-5 shadow-2xl sm:p-7"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h2 id="experience-form-title" className="text-xl font-semibold text-white">
                  {editingId ? 'Edit experience' : 'Add experience'}
                </h2>
                <p className="mt-1 text-sm text-slate-400">Fields marked with * are required.</p>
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
                <div>
                  <label htmlFor="experience-company" className="mb-2 block text-sm font-medium text-slate-200">
                    Company <span className="text-blue-300" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="experience-company"
                    name="company"
                    value={form.company}
                    onChange={handleChange}
                    required
                    maxLength={300}
                    className={controlClassName}
                    placeholder="Company or organization"
                  />
                </div>
                <div>
                  <label htmlFor="experience-job-title" className="mb-2 block text-sm font-medium text-slate-200">
                    Job title <span className="text-blue-300" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="experience-job-title"
                    name="job_title"
                    value={form.job_title}
                    onChange={handleChange}
                    required
                    maxLength={300}
                    className={controlClassName}
                    placeholder="Software Developer"
                  />
                </div>
                <div>
                  <label htmlFor="experience-employment-type" className="mb-2 block text-sm font-medium text-slate-200">
                    Employment type
                  </label>
                  <select
                    id="experience-employment-type"
                    name="employment_type"
                    value={form.employment_type}
                    onChange={handleChange}
                    className={controlClassName}
                  >
                    <option value="">Select type</option>
                    {employmentTypes.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="experience-location" className="mb-2 block text-sm font-medium text-slate-200">
                    Location
                  </label>
                  <input
                    id="experience-location"
                    name="location"
                    value={form.location}
                    onChange={handleChange}
                    maxLength={300}
                    className={controlClassName}
                    placeholder="City, country or remote"
                  />
                </div>
                <div>
                  <label htmlFor="experience-start" className="mb-2 block text-sm font-medium text-slate-200">
                    Start date <span className="text-blue-300" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="experience-start"
                    name="start_date"
                    type="date"
                    value={form.start_date}
                    onChange={handleChange}
                    required
                    className={controlClassName}
                  />
                </div>
                <div>
                  <label htmlFor="experience-end" className="mb-2 block text-sm font-medium text-slate-200">
                    End date
                  </label>
                  <input
                    id="experience-end"
                    name="end_date"
                    type="date"
                    value={form.end_date}
                    onChange={handleChange}
                    disabled={form.is_current}
                    min={form.start_date || undefined}
                    className={`${controlClassName} disabled:cursor-not-allowed disabled:opacity-50`}
                  />
                </div>
                <label className="flex items-center gap-3 text-sm text-slate-300 sm:col-span-2">
                  <input
                    type="checkbox"
                    name="is_current"
                    checked={form.is_current}
                    onChange={handleChange}
                    className="size-4 rounded border-white/20 bg-slate-950 text-blue-500 accent-blue-500 focus:ring-blue-400"
                  />
                  Currently working here
                </label>
                <div className="sm:col-span-2">
                  <label htmlFor="experience-description" className="mb-2 block text-sm font-medium text-slate-200">
                    Description
                  </label>
                  <textarea
                    id="experience-description"
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    maxLength={10000}
                    rows={4}
                    className={`${controlClassName} resize-y`}
                    placeholder="Describe your responsibilities, impact, or achievements"
                  />
                </div>
                <div>
                  <label htmlFor="experience-sort-order" className="mb-2 block text-sm font-medium text-slate-200">
                    Sort order
                  </label>
                  <input
                    id="experience-sort-order"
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
                  {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add experience'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete experience record?"
        description={
          deleteTarget
            ? `This will permanently remove the experience record at ${deleteTarget.company}.`
            : ''
        }
        confirmLabel="Delete record"
        busy={deletingId !== null}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  )
}

export default AdminExperiences

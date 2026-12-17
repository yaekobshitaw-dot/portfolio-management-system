import { useEffect, useState } from 'react'
import {
  AlertCircle,
  Code2,
  LoaderCircle,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx'
import { adminRequest } from '../../lib/adminApi.js'

const categories = ['Programming', 'Frontend', 'Backend', 'Database', 'DevOps & Tools', 'Design']
const otherCategory = '__other__'

const emptySkill = {
  name: '',
  category: '',
  proficiency: '',
  sort_order: 0,
}

const controlClassName = 'ui-field'

const normalizeSkill = (skill) => ({
  ...emptySkill,
  ...skill,
  proficiency: skill?.proficiency ?? '',
  sort_order: skill?.sort_order ?? 0,
})

function AdminSkills() {
  const [skills, setSkills] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptySkill)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    let active = true

    adminRequest('/api/admin/skills')
      .then((response) => {
        if (active) {
          setSkills(Array.isArray(response?.data) ? response.data : [])
          setError('')
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message || 'Unable to load skills.')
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
    setForm(emptySkill)
    setFormError('')
    setError('')
    setNotice('')
    setIsFormOpen(true)
  }

  const openEditForm = (skill) => {
    setEditingId(skill.id)
    setForm(normalizeSkill(skill))
    setFormError('')
    setError('')
    setNotice('')
    setIsFormOpen(true)
  }

  const closeForm = () => {
    if (saving) return
    setIsFormOpen(false)
    setEditingId(null)
    setForm(emptySkill)
    setFormError('')
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => {
      if (name === 'category_choice') {
        return {
          ...current,
          category:
            value === otherCategory
              ? categories.includes(current.category)
                ? ''
                : current.category
              : value,
        }
      }
      return { ...current, [name]: value }
    })
    setFormError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError('')
    setError('')
    setNotice('')

    if (!form.name.trim()) {
      setFormError('Skill name is required.')
      return
    }
    if (form.category.trim().length > 100) {
      setFormError('Category must be 100 characters or fewer.')
      return
    }

    const proficiency =
      form.proficiency === '' ? null : Number(form.proficiency)
    if (
      proficiency !== null &&
      (!Number.isInteger(proficiency) || proficiency < 0 || proficiency > 100)
    ) {
      setFormError('Proficiency must be a whole number between 0 and 100.')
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
      name: form.name.trim(),
      category: form.category.trim() || null,
      proficiency,
      sort_order: sortOrder,
    }

    setSaving(true)
    try {
      const response = await adminRequest(
        editingId ? `/api/admin/skills/${editingId}` : '/api/admin/skills',
        {
          method: editingId ? 'PUT' : 'POST',
          body: JSON.stringify(payload),
        },
      )
      const savedSkill = response?.data
      setSkills((current) => {
        const next = editingId
          ? current.map((skill) => (skill.id === editingId ? savedSkill : skill))
          : [...current, savedSkill]
        return next.sort(
          (left, right) =>
            left.sort_order - right.sort_order ||
            left.name.localeCompare(right.name),
        )
      })
      setIsFormOpen(false)
      setEditingId(null)
      setForm(emptySkill)
      setNotice(response?.message || 'Skill saved.')
    } catch (saveError) {
      setFormError(saveError.message || 'Unable to save the skill.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = (skill) => setDeleteTarget(skill)

  const confirmDelete = async () => {
    const skill = deleteTarget
    if (!skill) return
    setDeletingId(skill.id)
    setError('')
    setNotice('')
    try {
      const response = await adminRequest(`/api/admin/skills/${skill.id}`, {
        method: 'DELETE',
      })
      setSkills((current) => current.filter((item) => item.id !== skill.id))
      setNotice(response?.message || 'Skill deleted.')
    } catch (deleteError) {
      setError(deleteError.message || 'Unable to delete the skill.')
    } finally {
      setDeletingId(null)
      setDeleteTarget(null)
    }
  }

  const categorySelection = !form.category
    ? ''
    : categories.includes(form.category)
      ? form.category
      : otherCategory

  return (
    <div>
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-300/15 bg-blue-400/5 px-3 py-1.5 text-xs font-medium text-blue-200">
            <Code2 size={14} aria-hidden="true" />
            Portfolio details
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Skills management
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
            Organize your skills and proficiency levels for your public portfolio.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddForm}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
        >
          <Plus size={17} aria-hidden="true" />
          Add skill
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
        aria-label="Skills"
      >
        {loading ? (
          <div
            className="flex min-h-48 items-center justify-center gap-3 text-sm text-slate-400"
            role="status"
          >
            <LoaderCircle className="animate-spin text-blue-400" size={20} aria-hidden="true" />
            Loading skills…
          </div>
        ) : error && skills.length === 0 ? (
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
        ) : skills.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-blue-300/10 bg-blue-400/5 text-blue-300">
              <Code2 size={21} aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-semibold text-white">No skills added yet</h2>
            <p className="mt-2 text-sm text-slate-400">
              Add your first skill to show it on your public portfolio.
            </p>
            <button
              type="button"
              onClick={openAddForm}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/5"
            >
              <Plus size={16} aria-hidden="true" />
              Add skill
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-white/8 bg-white/[0.02] text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-4 font-medium">Skill</th>
                  <th scope="col" className="px-5 py-4 font-medium">Category</th>
                  <th scope="col" className="px-5 py-4 font-medium">Proficiency</th>
                  <th scope="col" className="px-5 py-4 font-medium">Order</th>
                  <th scope="col" className="px-5 py-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {skills.map((skill) => (
                  <tr key={skill.id} className="text-slate-300">
                    <td className="px-5 py-4 font-medium text-white">{skill.name}</td>
                    <td className="px-5 py-4 text-slate-400">
                      {skill.category || 'Uncategorized'}
                    </td>
                    <td className="px-5 py-4">
                      {skill.proficiency == null ? (
                        <span className="text-slate-500">Not rated</span>
                      ) : (
                        <div className="flex items-center gap-3">
                          <div
                            className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-800"
                            aria-hidden="true"
                          >
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-300"
                              style={{ width: `${skill.proficiency}%` }}
                            />
                          </div>
                          <span>{skill.proficiency}%</span>
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4 text-slate-400">{skill.sort_order}</td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditForm(skill)}
                          aria-label={`Edit ${skill.name}`}
                          className="grid size-9 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:border-blue-300/30 hover:bg-blue-400/10 hover:text-blue-200"
                        >
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(skill)}
                          disabled={deletingId === skill.id}
                          aria-label={`Delete ${skill.name}`}
                          className="grid size-9 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:border-rose-300/30 hover:bg-rose-400/10 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {deletingId === skill.id ? (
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
            aria-labelledby="skill-form-title"
            className="my-auto w-full max-w-xl rounded-2xl border border-white/10 bg-slate-900 p-5 shadow-2xl sm:p-7"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h2 id="skill-form-title" className="text-xl font-semibold text-white">
                  {editingId ? 'Edit skill' : 'Add skill'}
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Enter a skill and optionally group it by category.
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
                  <label htmlFor="skill-name" className="mb-2 block text-sm font-medium text-slate-200">
                    Skill name <span className="text-blue-300" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="skill-name"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                    maxLength={200}
                    className={controlClassName}
                    placeholder="JavaScript"
                  />
                </div>
                <div>
                  <label htmlFor="skill-category" className="mb-2 block text-sm font-medium text-slate-200">
                    Category
                  </label>
                  <select
                    id="skill-category"
                    name="category_choice"
                    value={categorySelection}
                    onChange={handleChange}
                    className={controlClassName}
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                    <option value={otherCategory}>Other / custom</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="skill-proficiency" className="mb-2 block text-sm font-medium text-slate-200">
                    Proficiency (0–100)
                  </label>
                  <input
                    id="skill-proficiency"
                    name="proficiency"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={form.proficiency}
                    onChange={handleChange}
                    className={controlClassName}
                    placeholder="Optional"
                  />
                </div>
                {categorySelection === otherCategory && (
                  <div className="sm:col-span-2">
                    <label htmlFor="skill-custom-category" className="mb-2 block text-sm font-medium text-slate-200">
                      Custom category
                    </label>
                    <input
                      id="skill-custom-category"
                      name="category"
                      value={form.category}
                      onChange={handleChange}
                      maxLength={100}
                      className={controlClassName}
                      placeholder="Enter a category"
                    />
                  </div>
                )}
                <div>
                  <label htmlFor="skill-sort-order" className="mb-2 block text-sm font-medium text-slate-200">
                    Sort order
                  </label>
                  <input
                    id="skill-sort-order"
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
                  {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add skill'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete skill?"
        description={
          deleteTarget
            ? `This will permanently remove ${deleteTarget.name} from your portfolio.`
            : ''
        }
        confirmLabel="Delete skill"
        busy={deletingId !== null}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  )
}

export default AdminSkills

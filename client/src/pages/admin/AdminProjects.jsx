import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  BriefcaseBusiness,
  CodeXml,
  ExternalLink,
  LoaderCircle,
  Pencil,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react'
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx'
import { adminRequest } from '../../lib/adminApi.js'

const emptyProject = {
  title: '',
  slug: '',
  summary: '',
  description: '',
  image_url: '',
  project_url: '',
  source_url: '',
  technologies: '',
  status: 'completed',
  started_on: '',
  completed_on: '',
  is_featured: false,
  sort_order: 0,
}

const controlClassName = 'ui-field'

const MAX_IMAGE_SIZE = 5 * 1024 * 1024
const imageTypesByExtension = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}

const getImageContentType = (file) => {
  const extension = file.name.split('.').pop()?.toLowerCase()
  const contentType = imageTypesByExtension[extension]
  if (!contentType) return null

  const declaredType = file.type.toLowerCase()
  if (
    declaredType &&
    declaredType !== contentType &&
    !(contentType === 'image/jpeg' && declaredType === 'image/jpg')
  ) {
    return null
  }
  return contentType
}

const isValidHttpUrl = (value) => {
  if (!value) return true
  if (value.length > 2048) return false

  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

const normalizeProject = (project) => ({
  ...emptyProject,
  ...project,
  summary: typeof project?.summary === 'string' ? project.summary : '',
  description: typeof project?.description === 'string' ? project.description : '',
  image_url: typeof project?.image_url === 'string' ? project.image_url : '',
  project_url: typeof project?.project_url === 'string' ? project.project_url : '',
  source_url: typeof project?.source_url === 'string' ? project.source_url : '',
  technologies: Array.isArray(project?.technologies)
    ? project.technologies.join(', ')
    : '',
  started_on: project?.started_on?.slice(0, 10) || '',
  completed_on: project?.completed_on?.slice(0, 10) || '',
})

const sortProjects = (projects) =>
  projects.sort(
    (left, right) =>
      Number(right.is_featured) - Number(left.is_featured) ||
      left.sort_order - right.sort_order ||
      (right.created_at || '').localeCompare(left.created_at || ''),
  )

const statusLabels = {
  planned: 'Planned',
  in_progress: 'In progress',
  completed: 'Completed',
  archived: 'Archived',
}

function AdminProjects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyProject)
  const [formError, setFormError] = useState('')
  const [formNotice, setFormNotice] = useState('')
  const [imageError, setImageError] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [uploadingImage, setUploadingImage] = useState(false)
  const imageInputRef = useRef(null)
  const previewUrlRef = useRef(null)

  useEffect(() => {
    let active = true

    adminRequest('/api/admin/projects')
      .then((response) => {
        if (active) {
          setProjects(Array.isArray(response?.data) ? response.data : [])
          setError('')
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message || 'Unable to load projects.')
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

  useEffect(
    () => () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
      }
    },
    [],
  )

  const clearImageSelection = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }
    if (imageInputRef.current) imageInputRef.current.value = ''
    setImageFile(null)
    setImagePreview('')
    setImageError('')
  }

  const openAddForm = () => {
    clearImageSelection()
    setEditingId(null)
    setForm(emptyProject)
    setFormError('')
    setFormNotice('')
    setError('')
    setNotice('')
    setIsFormOpen(true)
  }

  const openEditForm = (project) => {
    clearImageSelection()
    setEditingId(project.id)
    setForm(normalizeProject(project))
    setFormError('')
    setFormNotice('')
    setError('')
    setNotice('')
    setIsFormOpen(true)
  }

  const closeForm = () => {
    if (saving) return
    clearImageSelection()
    setIsFormOpen(false)
    setEditingId(null)
    setForm(emptyProject)
    setFormError('')
    setFormNotice('')
  }

  const handleImageSelect = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    clearImageSelection()
    setFormError('')
    setFormNotice('')
    const contentType = getImageContentType(file)
    if (!contentType) {
      setImageError('Choose a JPG, JPEG, PNG, or WebP image.')
      return
    }
    if (file.size === 0 || file.size > MAX_IMAGE_SIZE) {
      setImageError('Image size must be greater than 0 and no more than 5 MB.')
      return
    }

    const previewUrl = URL.createObjectURL(file)
    previewUrlRef.current = previewUrl
    setImageFile(file)
    setImagePreview(previewUrl)
    setFormError('')
    setImageError('')
    setFormNotice('')
  }

  const handleChange = (event) => {
    const { name, value, checked, type } = event.target
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }))
    setFormError('')
    setFormNotice('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError('')
    setFormNotice('')
    setError('')
    setNotice('')
    if (imageError) return

    let payload
    try {
      const title = form.title.trim()
      const slug = form.slug.trim()
      if (!title) {
        setFormError('Project title is required.')
        return
      }
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
        setFormError('Slug must use lowercase letters, numbers, and single hyphens only.')
        return
      }
      for (const [field, label] of [
        ['image_url', 'Image URL'],
        ['project_url', 'Project URL'],
        ['source_url', 'Source code URL'],
      ]) {
        if (!isValidHttpUrl(form[field].trim())) {
          setFormError(`${label} must be a valid HTTP or HTTPS URL no longer than 2048 characters.`)
          return
        }
      }
      if (form.started_on && form.completed_on && form.completed_on < form.started_on) {
        setFormError('Completion date cannot be earlier than start date.')
        return
      }

      const sortOrder = Number(form.sort_order)
      if (
        form.sort_order === '' ||
        !Number.isInteger(sortOrder) ||
        sortOrder < 0 ||
        sortOrder > 2147483647
      ) {
        setFormError('Sort order must be a non-negative whole number.')
        return
      }

      const technologies = form.technologies
        .split(',')
        .map((technology) => technology.trim())
        .filter(Boolean)
      if (technologies.length > 50) {
        setFormError('Enter no more than 50 technologies.')
        return
      }

      payload = {
        title,
        slug,
        summary: form.summary.trim(),
        description: form.description.trim(),
        image_url: form.image_url.trim(),
        project_url: form.project_url.trim(),
        source_url: form.source_url.trim(),
        technologies,
        status: form.status,
        started_on: form.started_on || null,
        completed_on: form.completed_on || null,
        is_featured: form.is_featured,
        sort_order: sortOrder,
      }
    } catch (validationError) {
      setFormError(validationError.message || 'Unable to validate the project.')
      return
    }

    setSaving(true)
    let imageUploaded = false
    try {
      if (imageFile) {
        const contentType = getImageContentType(imageFile)
        if (!contentType || imageFile.size === 0 || imageFile.size > MAX_IMAGE_SIZE) {
          throw new Error('Choose a valid JPG, JPEG, PNG, or WebP image no larger than 5 MB.')
        }

        setUploadingImage(true)
        const uploadResponse = await adminRequest('/api/admin/projects/images', {
          method: 'POST',
          headers: { 'Content-Type': contentType },
          body: imageFile,
        })
        const uploadedImageUrl = uploadResponse?.data?.image_url
        if (typeof uploadedImageUrl !== 'string' || !uploadedImageUrl) {
          throw new Error('The server did not return the uploaded image URL.')
        }

        imageUploaded = true
        payload.image_url = uploadedImageUrl
        setForm((current) => ({ ...current, image_url: uploadedImageUrl }))
        clearImageSelection()
        setFormNotice('Image uploaded. Saving project…')
        setUploadingImage(false)
      }

      const response = await adminRequest(
        editingId ? `/api/admin/projects/${editingId}` : '/api/admin/projects',
        {
          method: editingId ? 'PUT' : 'POST',
          body: JSON.stringify(payload),
        },
      )
      const savedProject = response?.data
      setProjects((current) =>
        sortProjects(
          editingId
            ? current.map((project) => (project.id === editingId ? savedProject : project))
            : [...current, savedProject],
        ),
      )
      setIsFormOpen(false)
      setEditingId(null)
      clearImageSelection()
      setForm(emptyProject)
      setNotice(response?.message || 'Project saved.')
    } catch (saveError) {
      setFormError(saveError.message || 'Unable to save the project.')
      if (imageUploaded) {
        setFormNotice('Image uploaded. Submit again to save it with this project.')
      }
    } finally {
      setUploadingImage(false)
      setSaving(false)
    }
  }

  const handleDelete = (project) => setDeleteTarget(project)

  const confirmDelete = async () => {
    const project = deleteTarget
    if (!project) return
    setDeletingId(project.id)
    setError('')
    setNotice('')
    try {
      const response = await adminRequest(`/api/admin/projects/${project.id}`, {
        method: 'DELETE',
      })
      setProjects((current) => current.filter((item) => item.id !== project.id))
      setNotice(response?.message || 'Project deleted.')
    } catch (deleteError) {
      setError(deleteError.message || 'Unable to delete the project.')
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
            Projects management
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
            Create and organize the work shown on your public portfolio.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddForm}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
        >
          <Plus size={17} aria-hidden="true" />
          Add project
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
          Loading projects…
        </div>
      ) : error && projects.length === 0 ? (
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
      ) : projects.length === 0 ? (
        <section className="rounded-2xl border border-white/8 bg-slate-900/65 px-6 py-14 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-blue-300/10 bg-blue-400/5 text-blue-300">
            <BriefcaseBusiness size={21} aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-semibold text-white">No projects yet</h2>
          <p className="mt-2 text-sm text-slate-400">
            Add your first project to display it on your public portfolio.
          </p>
          <button
            type="button"
            onClick={openAddForm}
            className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/5"
          >
            <Plus size={16} aria-hidden="true" />
            Add project
          </button>
        </section>
      ) : (
        <section
          className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3"
          aria-label="Projects"
        >
          {projects.map((project) => (
            <article
              key={project.id}
              className="overflow-hidden rounded-2xl border border-white/8 bg-slate-900/65"
            >
              {project.image_url ? (
                <img
                  src={project.image_url}
                  alt=""
                  loading="lazy"
                  className="aspect-[16/8] w-full object-cover"
                />
              ) : (
                <div className="grid aspect-[16/8] place-items-center bg-gradient-to-br from-blue-500/20 via-indigo-500/10 to-slate-900 text-blue-200">
                  <BriefcaseBusiness size={30} aria-hidden="true" />
                </div>
              )}
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold text-white">{project.title}</h2>
                    <p className="mt-1 text-xs text-slate-500">/{project.slug}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {project.is_featured && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/20 bg-amber-300/10 px-2 py-1 text-[11px] font-medium text-amber-200">
                        <Star size={12} aria-hidden="true" />
                        Featured
                      </span>
                    )}
                    <span className="rounded-full border border-white/10 px-2 py-1 text-[11px] text-slate-400">
                      {statusLabels[project.status] || project.status}
                    </span>
                  </div>
                </div>
                <p className="mt-3 line-clamp-2 min-h-10 text-sm leading-5 text-slate-400">
                  {project.summary || project.description || 'No project summary.'}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {(project.technologies || []).slice(0, 5).map((technology) => (
                    <span
                      key={technology}
                      className="rounded-md border border-white/10 px-2 py-1 text-xs text-slate-400"
                    >
                      {technology}
                    </span>
                  ))}
                  {project.technologies?.length > 5 && (
                    <span className="px-1 py-1 text-xs text-slate-500">
                      +{project.technologies.length - 5}
                    </span>
                  )}
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-white/5 pt-4">
                  <div className="flex gap-3">
                    {project.project_url && (
                      <a
                        href={project.project_url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${project.title} live project`}
                        className="text-slate-500 transition hover:text-blue-300"
                      >
                        <ExternalLink size={16} aria-hidden="true" />
                      </a>
                    )}
                    {project.source_url && (
                      <a
                        href={project.source_url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${project.title} source code`}
                        className="text-slate-500 transition hover:text-blue-300"
                      >
                        <CodeXml size={16} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditForm(project)}
                      aria-label={`Edit ${project.title}`}
                      className="grid size-9 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:border-blue-300/30 hover:bg-blue-400/10 hover:text-blue-200"
                    >
                      <Pencil size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(project)}
                      disabled={deletingId === project.id}
                      aria-label={`Delete ${project.title}`}
                      className="grid size-9 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:border-rose-300/30 hover:bg-rose-400/10 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deletingId === project.id ? (
                        <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
                      ) : (
                        <Trash2 size={16} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </section>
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
            aria-labelledby="project-form-title"
            className="my-auto w-full max-w-3xl rounded-2xl border border-white/10 bg-slate-900 p-5 shadow-2xl sm:p-7"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h2 id="project-form-title" className="text-xl font-semibold text-white">
                  {editingId ? 'Edit project' : 'Add project'}
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Fields marked with * are required.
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

            {(formError || imageError) && (
              <p
                className="mb-5 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"
                role="alert"
              >
                {formError || imageError}
              </p>
            )}
            {formNotice && (
              <p
                className="mb-5 rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200"
                role="status"
              >
                {formNotice}
              </p>
            )}

            <form noValidate onSubmit={handleSubmit}>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="project-title" className="mb-2 block text-sm font-medium text-slate-200">
                    Title <span className="text-blue-300" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="project-title"
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    required
                    maxLength={200}
                    className={controlClassName}
                    placeholder="Portfolio website"
                  />
                </div>
                <div>
                  <label htmlFor="project-slug" className="mb-2 block text-sm font-medium text-slate-200">
                    Slug <span className="text-blue-300" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="project-slug"
                    name="slug"
                    value={form.slug}
                    onChange={handleChange}
                    required
                    maxLength={200}
                    pattern="[a-z0-9]+(-[a-z0-9]+)*"
                    className={controlClassName}
                    placeholder="portfolio-website"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="project-summary" className="mb-2 block text-sm font-medium text-slate-200">
                    Summary
                  </label>
                  <input
                    id="project-summary"
                    name="summary"
                    value={form.summary}
                    onChange={handleChange}
                    maxLength={1000}
                    className={controlClassName}
                    placeholder="A short overview for the project card"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="project-description" className="mb-2 block text-sm font-medium text-slate-200">
                    Description
                  </label>
                  <textarea
                    id="project-description"
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    maxLength={10000}
                    rows={4}
                    className={`${controlClassName} resize-y`}
                    placeholder="Describe the project, your role, and its impact"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="project-image-file" className="mb-2 block text-sm font-medium text-slate-200">
                    Upload project image
                  </label>
                  <input
                    ref={imageInputRef}
                    id="project-image-file"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={handleImageSelect}
                    disabled={saving}
                    className={`${controlClassName} file:mr-3 file:rounded-lg file:border-0 file:bg-blue-400/10 file:px-3 file:py-2 file:text-sm file:font-medium file:text-blue-200`}
                  />
                  <p className="mt-1.5 text-xs text-slate-500">
                    JPG, JPEG, PNG, or WebP. Maximum file size: 5 MB. Upload starts when you save the project.
                  </p>
                  {(imagePreview || form.image_url) && (
                    <div className="mt-4 max-w-md overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
                      <img
                        src={imagePreview || form.image_url}
                        alt="Project image preview"
                        className="aspect-[16/9] w-full object-cover"
                      />
                      {imageFile && (
                        <p className="border-t border-white/10 px-3 py-2 text-xs text-slate-400">
                          {imageFile.name} · {(imageFile.size / (1024 * 1024)).toFixed(2)} MB
                        </p>
                      )}
                    </div>
                  )}

                  <ConfirmDialog
                    open={Boolean(deleteTarget)}
                    title="Delete project?"
                    description={
                      deleteTarget
                        ? `This will permanently remove ${deleteTarget.title} and its portfolio details.`
                        : ''
                    }
                    confirmLabel="Delete project"
                    busy={deletingId !== null}
                    onCancel={() => setDeleteTarget(null)}
                    onConfirm={confirmDelete}
                  />
                </div>
                <div>
                  <label htmlFor="project-image-url" className="mb-2 block text-sm font-medium text-slate-200">
                    Image URL (optional)
                  </label>
                  <input
                    id="project-image-url"
                    name="image_url"
                    type="url"
                    value={form.image_url}
                    onChange={handleChange}
                    maxLength={2048}
                    className={controlClassName}
                    placeholder="https://example.com/image.jpg"
                  />
                </div>
                <div>
                  <label htmlFor="project-project-url" className="mb-2 block text-sm font-medium text-slate-200">
                    Project URL
                  </label>
                  <input
                    id="project-project-url"
                    name="project_url"
                    type="url"
                    value={form.project_url}
                    onChange={handleChange}
                    maxLength={2048}
                    className={controlClassName}
                    placeholder="https://example.com"
                  />
                </div>
                <div>
                  <label htmlFor="project-source-url" className="mb-2 block text-sm font-medium text-slate-200">
                    Source code URL
                  </label>
                  <input
                    id="project-source-url"
                    name="source_url"
                    type="url"
                    value={form.source_url}
                    onChange={handleChange}
                    maxLength={2048}
                    className={controlClassName}
                    placeholder="https://github.com/username/repository"
                  />
                </div>
                <div>
                  <label htmlFor="project-technologies" className="mb-2 block text-sm font-medium text-slate-200">
                    Technologies
                  </label>
                  <input
                    id="project-technologies"
                    name="technologies"
                    value={form.technologies}
                    onChange={handleChange}
                    className={controlClassName}
                    placeholder="React, Node.js, PostgreSQL"
                  />
                  <p className="mt-1.5 text-xs text-slate-500">Separate technologies with commas.</p>
                </div>
                <div>
                  <label htmlFor="project-status" className="mb-2 block text-sm font-medium text-slate-200">
                    Status
                  </label>
                  <select
                    id="project-status"
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className={controlClassName}
                  >
                    {Object.entries(statusLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="project-started-on" className="mb-2 block text-sm font-medium text-slate-200">
                    Start date
                  </label>
                  <input
                    id="project-started-on"
                    name="started_on"
                    type="date"
                    value={form.started_on}
                    onChange={handleChange}
                    className={controlClassName}
                  />
                </div>
                <div>
                  <label htmlFor="project-completed-on" className="mb-2 block text-sm font-medium text-slate-200">
                    Completion date
                  </label>
                  <input
                    id="project-completed-on"
                    name="completed_on"
                    type="date"
                    value={form.completed_on}
                    onChange={handleChange}
                    min={form.started_on || undefined}
                    className={controlClassName}
                  />
                </div>
                <div>
                  <label htmlFor="project-sort-order" className="mb-2 block text-sm font-medium text-slate-200">
                    Sort order
                  </label>
                  <input
                    id="project-sort-order"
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
                <label className="flex items-center gap-3 text-sm text-slate-300 sm:col-span-2">
                  <input
                    type="checkbox"
                    name="is_featured"
                    checked={form.is_featured}
                    onChange={handleChange}
                    className="size-4 rounded border-white/20 bg-slate-950 text-blue-500 accent-blue-500 focus:ring-blue-400"
                  />
                  Feature this project on the public portfolio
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
                  {uploadingImage
                    ? 'Uploading image…'
                    : saving
                      ? 'Saving project…'
                      : editingId
                        ? 'Save changes'
                        : 'Add project'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

export default AdminProjects

import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  Eye,
  ImagePlus,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx'
import { adminRequest } from '../../lib/adminApi.js'

const emptyPost = {
  title: '',
  slug: '',
  description: '',
  content: '',
  category: '',
  tags: '',
  image_url: '',
  status: 'draft',
  published_at: '',
}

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

const makeSlug = (value) =>
  value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

const toDateTimeInput = (value) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return localDate.toISOString().slice(0, 16)
}

const formatDate = (value) => {
  if (!value) return 'Not published'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

const normalizePost = (post) => ({
  ...emptyPost,
  ...post,
  tags: Array.isArray(post?.tags) ? post.tags.join(', ') : '',
  image_url: post?.image_url || '',
  published_at: toDateTimeInput(post?.published_at),
})

const postStatusClass = {
  draft: 'border-amber-300/20 bg-amber-400/10 text-amber-200',
  published: 'border-emerald-300/20 bg-emerald-400/10 text-emerald-200',
}

function AdminBlog() {
  const [posts, setPosts] = useState([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyPost)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [busyPostId, setBusyPostId] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [previewPost, setPreviewPost] = useState(null)
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [imageError, setImageError] = useState('')
  const [uploadingImage, setUploadingImage] = useState(false)
  const [slugEdited, setSlugEdited] = useState(false)
  const imageInputRef = useRef(null)
  const previewUrlRef = useRef(null)

  useEffect(() => {
    const timeout = window.setTimeout(() => setSearch(searchInput.trim()), 250)
    return () => window.clearTimeout(timeout)
  }, [searchInput])

  useEffect(() => {
    let active = true
    const query = new URLSearchParams({ status: statusFilter })
    if (search) query.set('search', search)
    adminRequest(`/api/admin/blog?${query.toString()}`)
      .then((response) => {
        if (!Array.isArray(response?.data)) throw new Error('The server returned invalid blog posts.')
        if (active) setPosts(response.data)
      })
      .catch((error) => {
        if (active) setLoadError(error.message || 'Unable to load blog posts.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [reloadKey, search, statusFilter])

  useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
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

  const openNewPost = () => {
    clearImageSelection()
    setEditingId(null)
    setForm(emptyPost)
    setSlugEdited(false)
    setFormError('')
    setActionError('')
    setNotice('')
    setIsFormOpen(true)
  }

  const openEditPost = (post) => {
    clearImageSelection()
    setEditingId(post.id)
    setForm(normalizePost(post))
    setSlugEdited(true)
    setFormError('')
    setActionError('')
    setNotice('')
    setIsFormOpen(true)
  }

  const closeForm = () => {
    if (saving) return
    clearImageSelection()
    setIsFormOpen(false)
    setEditingId(null)
    setForm(emptyPost)
    setFormError('')
  }

  const handleImageSelect = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    clearImageSelection()
    const contentType = getImageContentType(file)
    if (!contentType) {
      setImageError('Choose a JPG, JPEG, PNG, or WebP image.')
      return
    }
    if (file.size === 0 || file.size > MAX_IMAGE_SIZE) {
      setImageError('Image size must be greater than 0 and no more than 5 MB.')
      return
    }
    previewUrlRef.current = URL.createObjectURL(file)
    setImageFile(file)
    setImagePreview(previewUrlRef.current)
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === 'title' && !slugEdited ? { slug: makeSlug(value) } : {}),
    }))
    if (name === 'slug') setSlugEdited(true)
    setFormError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError('')
    setActionError('')
    setNotice('')
    if (imageError) {
      setFormError(imageError)
      return
    }

    const title = form.title.trim()
    const slug = form.slug.trim()
    const description = form.description.trim()
    const content = form.content.trim()
    const category = form.category.trim()
    if (!title || !slug || !description || !content || !category) {
      setFormError('Title, slug, short description, full content, and category are required.')
      return
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      setFormError('Slug must use lowercase letters, numbers, and single hyphens only.')
      return
    }
    const tags = form.tags.split(',').map((tag) => tag.trim()).filter(Boolean)
    if (tags.length > 20 || tags.some((tag) => tag.length > 50)) {
      setFormError('Enter no more than 20 tags, each 50 characters or fewer.')
      return
    }

    const payload = {
      title,
      slug,
      description,
      content,
      category,
      tags,
      image_url: form.image_url.trim(),
      status: form.status,
      published_at: form.status === 'published' && form.published_at
        ? new Date(form.published_at).toISOString()
        : null,
    }

    setSaving(true)
    try {
      if (imageFile) {
        const contentType = getImageContentType(imageFile)
        if (!contentType || imageFile.size === 0 || imageFile.size > MAX_IMAGE_SIZE) {
          throw new Error('Choose a valid JPG, PNG, or WebP image no larger than 5 MB.')
        }
        setUploadingImage(true)
        const uploadResponse = await adminRequest('/api/admin/blog/images', {
          method: 'POST',
          headers: { 'Content-Type': contentType },
          body: imageFile,
        })
        const uploadedImageUrl = uploadResponse?.data?.image_url
        if (typeof uploadedImageUrl !== 'string' || !uploadedImageUrl) {
          throw new Error('The server did not return the uploaded image URL.')
        }
        payload.image_url = uploadedImageUrl
        setForm((current) => ({ ...current, image_url: uploadedImageUrl }))
        clearImageSelection()
      }

      const response = await adminRequest(
        editingId ? `/api/admin/blog/${editingId}` : '/api/admin/blog',
        {
          method: editingId ? 'PUT' : 'POST',
          body: JSON.stringify(payload),
        },
      )
      const savedPost = response?.data
      if (!savedPost) throw new Error('The server did not return the saved post.')
      setPosts((current) => (
        editingId
          ? current.map((post) => (post.id === editingId ? savedPost : post))
          : [savedPost, ...current]
      ))
      closeForm()
      setNotice(response?.message || 'Blog post saved.')
      setReloadKey((current) => current + 1)
    } catch (error) {
      setFormError(error.message || 'Unable to save the blog post.')
    } finally {
      setUploadingImage(false)
      setSaving(false)
    }
  }

  const updatePostStatus = async (post) => {
    const status = post.status === 'published' ? 'draft' : 'published'
    setBusyPostId(post.id)
    setActionError('')
    setNotice('')
    try {
      const response = await adminRequest(`/api/admin/blog/${post.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      if (!response?.data) throw new Error('The server did not return the updated post.')
      setPosts((current) => current.map((item) => item.id === post.id ? response.data : item))
      setNotice(response?.message || `Post ${status === 'published' ? 'published' : 'unpublished'}.`)
    } catch (error) {
      setActionError(error.message || 'Unable to update post status.')
    } finally {
      setBusyPostId('')
    }
  }

  const deletePost = async () => {
    if (!deleteTarget) return
    setBusyPostId(deleteTarget.id)
    setActionError('')
    setNotice('')
    try {
      await adminRequest(`/api/admin/blog/${deleteTarget.id}`, { method: 'DELETE' })
      setPosts((current) => current.filter((post) => post.id !== deleteTarget.id))
      setNotice('Blog post deleted.')
    } catch (error) {
      setActionError(error.message || 'Unable to delete blog post.')
    } finally {
      setBusyPostId('')
      setDeleteTarget(null)
    }
  }

  const retry = () => {
    setLoading(true)
    setLoadError('')
    setReloadKey((current) => current + 1)
  }

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-300">
            Publishing
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Blog management
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Write, organize, and publish articles on your portfolio.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewPost}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-400"
        >
          <Plus size={17} aria-hidden="true" /> New post
        </button>
      </header>

      {(actionError || notice) && (
        <div className="mt-5 space-y-3">
          {actionError && (
            <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-300/15 bg-rose-400/5 px-4 py-3 text-sm text-rose-200">
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              {actionError}
            </p>
          )}
          {notice && (
            <p role="status" className="rounded-xl border border-emerald-300/15 bg-emerald-400/5 px-4 py-3 text-sm text-emerald-200">
              {notice}
            </p>
          )}
        </div>
      )}

      {isFormOpen && (
        <section className="mt-7 rounded-2xl border border-white/10 bg-slate-900/65 p-4 sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-300">
                {editingId ? 'Edit article' : 'New article'}
              </p>
              <h2 className="mt-1 text-xl font-semibold text-white">
                {editingId ? 'Update your post' : 'Create a blog post'}
              </h2>
            </div>
            <button type="button" onClick={closeForm} disabled={saving} aria-label="Close editor" className="grid size-9 place-items-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/5">
              <X size={17} aria-hidden="true" />
            </button>
          </div>

          {formError && (
            <p role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-rose-300/15 bg-rose-400/5 px-4 py-3 text-sm text-rose-200">
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" /> {formError}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 md:grid-cols-2">
              <label className="block text-sm font-medium text-slate-300">
                Title
                <input name="title" value={form.title} onChange={handleChange} maxLength={200} required className="ui-field mt-2" />
              </label>
              <label className="block text-sm font-medium text-slate-300">
                Slug
                <input name="slug" value={form.slug} onChange={handleChange} maxLength={200} required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" className="ui-field mt-2" />
              </label>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <label className="block text-sm font-medium text-slate-300">
                Short description
                <textarea name="description" value={form.description} onChange={handleChange} maxLength={500} required rows={3} className="ui-field mt-2 resize-y" />
              </label>
              <div className="grid gap-5">
                <label className="block text-sm font-medium text-slate-300">
                  Category
                  <input name="category" value={form.category} onChange={handleChange} maxLength={100} required className="ui-field mt-2" />
                </label>
                <label className="block text-sm font-medium text-slate-300">
                  Tags <span className="font-normal text-slate-500">(comma-separated)</span>
                  <input name="tags" value={form.tags} onChange={handleChange} placeholder="design, engineering" className="ui-field mt-2" />
                </label>
              </div>
            </div>
            <label className="block text-sm font-medium text-slate-300">
              Full content
              <textarea
                name="content"
                value={form.content}
                onChange={handleChange}
                maxLength={100000}
                required
                rows={14}
                placeholder="Write the article here. Use a blank line to start a new paragraph."
                className="ui-field mt-2 min-h-72 resize-y font-mono text-sm leading-6"
              />
              <span className="mt-1 block text-xs font-normal text-slate-500">
                Plain text is displayed as readable paragraphs. Maximum 100,000 characters.
              </span>
            </label>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <span className="block text-sm font-medium text-slate-300">Featured image</span>
                <div className="mt-2 flex flex-wrap items-center gap-4">
                  {(imagePreview || form.image_url) && (
                    <img src={imagePreview || form.image_url} alt="Featured image preview" className="size-20 rounded-xl border border-white/10 object-cover" />
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-sm text-slate-300 transition hover:border-blue-300/20 hover:text-white">
                    <ImagePlus size={16} aria-hidden="true" /> Choose image
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                      className="sr-only"
                      onChange={handleImageSelect}
                    />
                  </label>
                  <span className="text-xs text-slate-500">JPG, PNG, or WebP; up to 5 MB</span>
                </div>
                {imageError && <p role="alert" className="mt-2 text-sm text-rose-300">{imageError}</p>}
                {uploadingImage && <p role="status" className="mt-2 text-sm text-blue-300">Uploading image…</p>}
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block text-sm font-medium text-slate-300">
                  Status
                  <select name="status" value={form.status} onChange={handleChange} className="ui-field mt-2">
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </label>
                <label className="block text-sm font-medium text-slate-300">
                  Publication date
                  <input
                    name="published_at"
                    type="datetime-local"
                    value={form.published_at}
                    onChange={handleChange}
                    disabled={form.status !== 'published'}
                    className="ui-field mt-2 disabled:opacity-50"
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-3 border-t border-white/8 pt-5">
              <button type="button" onClick={closeForm} disabled={saving} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 hover:bg-white/5 disabled:opacity-50">
                Cancel
              </button>
              <button type="submit" disabled={saving || uploadingImage} className="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-50">
                {saving && <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />}
                {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create post'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="mt-7 overflow-hidden rounded-2xl border border-white/8 bg-slate-900/65">
        <div className="grid gap-3 border-b border-white/8 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_180px] sm:px-5">
          <label className="relative block">
            <span className="sr-only">Search blog posts</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => {
                setSearchInput(event.target.value)
                setLoading(true)
                setLoadError('')
              }}
              placeholder="Search title, description, or category"
              className="w-full rounded-xl border border-white/10 bg-slate-950/50 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-300/40 focus:outline-none"
            />
          </label>
          <label>
            <span className="sr-only">Filter by publication status</span>
            <select value={statusFilter} onChange={(event) => {
              setStatusFilter(event.target.value)
              setLoading(true)
              setLoadError('')
            }} className="w-full rounded-xl border border-white/10 bg-slate-950/50 px-3 py-2.5 text-sm text-slate-200 focus:border-blue-300/40 focus:outline-none">
              <option value="all">All statuses</option>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </label>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 px-5 py-14 text-sm text-slate-400" role="status">
            <LoaderCircle size={18} className="animate-spin text-blue-300" aria-hidden="true" /> Loading posts…
          </div>
        ) : loadError ? (
          <div className="px-5 py-10 text-center" role="alert">
            <p className="text-sm text-rose-200">{loadError}</p>
            <button type="button" onClick={retry} className="mt-4 text-sm font-medium text-blue-300 hover:text-blue-200">Try again</button>
          </div>
        ) : posts.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <BookOpen size={24} className="mx-auto text-slate-600" aria-hidden="true" />
            <p className="mt-3 font-medium text-slate-300">{search || statusFilter !== 'all' ? 'No matching posts' : 'No posts yet'}</p>
            <p className="mt-1 text-sm text-slate-500">Create a draft and publish it when it is ready.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="bg-white/[0.025] text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">Post</th>
                  <th scope="col" className="px-4 py-3 font-medium">Category</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Publication date</th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {posts.map((post) => (
                  <tr key={post.id} className="align-top hover:bg-white/[0.02]">
                    <td className="max-w-sm px-5 py-4">
                      <p className="truncate font-medium text-white">{post.title}</p>
                      <p className="mt-1 truncate text-xs text-slate-500">/{post.slug}</p>
                    </td>
                    <td className="px-4 py-4 text-slate-300">{post.category}</td>
                    <td className="px-4 py-4">
                      <span className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${postStatusClass[post.status]}`}>
                        {post.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays size={13} aria-hidden="true" /> {formatDate(post.published_at)}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1.5">
                        <button type="button" onClick={() => setPreviewPost(post)} aria-label={`Preview ${post.title}`} className="grid size-8 place-items-center rounded-lg border border-white/10 text-slate-300 hover:border-blue-300/20 hover:text-blue-200">
                          <Eye size={14} aria-hidden="true" />
                        </button>
                        <button type="button" onClick={() => openEditPost(post)} aria-label={`Edit ${post.title}`} className="grid size-8 place-items-center rounded-lg border border-white/10 text-slate-300 hover:border-blue-300/20 hover:text-blue-200">
                          <Pencil size={14} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updatePostStatus(post)}
                          disabled={busyPostId === post.id}
                          className="rounded-lg border border-white/10 px-2.5 text-xs text-slate-300 hover:border-blue-300/20 hover:text-blue-200 disabled:opacity-50"
                        >
                          {busyPostId === post.id ? 'Saving…' : post.status === 'published' ? 'Unpublish' : 'Publish'}
                        </button>
                        <button type="button" onClick={() => setDeleteTarget(post)} aria-label={`Delete ${post.title}`} className="grid size-8 place-items-center rounded-lg border border-rose-300/15 text-rose-200 hover:bg-rose-400/10">
                          <Trash2 size={14} aria-hidden="true" />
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

      {previewPost && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/70 p-4 backdrop-blur-sm" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setPreviewPost(null)
        }}>
          <section role="dialog" aria-modal="true" aria-labelledby="blog-preview-title" className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/10 bg-white p-5 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${postStatusClass[previewPost.status]}`}>
                  {previewPost.status}
                </span>
                <h2 id="blog-preview-title" className="mt-4 text-2xl font-semibold text-slate-950">{previewPost.title}</h2>
                <p className="mt-2 text-sm text-slate-500">{previewPost.category} · {formatDate(previewPost.published_at)}</p>
              </div>
              <button type="button" onClick={() => setPreviewPost(null)} aria-label="Close preview" className="grid size-9 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50">
                <X size={17} aria-hidden="true" />
              </button>
            </div>
            {previewPost.image_url && <img src={previewPost.image_url} alt="" className="mt-5 max-h-80 w-full rounded-xl object-cover" />}
            <p className="mt-5 text-base font-medium text-slate-700">{previewPost.description}</p>
            <div className="mt-5 space-y-4 text-sm leading-7 text-slate-700">
              {previewPost.content.split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => (
                <p key={`${index}-${paragraph.slice(0, 20)}`} className="whitespace-pre-wrap">{paragraph}</p>
              ))}
            </div>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete blog post?"
        description={deleteTarget ? `“${deleteTarget.title}” will be permanently deleted.` : 'This post will be permanently deleted.'}
        confirmLabel="Delete post"
        busy={Boolean(busyPostId)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={deletePost}
      />
    </div>
  )
}

export default AdminBlog

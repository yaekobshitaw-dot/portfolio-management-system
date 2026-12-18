import { useEffect, useState } from 'react'
import { ArrowRight, BookOpen, LoaderCircle, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import EditorialHeading from '../components/EditorialHeading.jsx'
import { adminRequest } from '../lib/adminApi.js'

const formatDate = (value) => {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}

function Blog() {
  const [posts, setPosts] = useState([])
  const [categories, setCategories] = useState([])
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 250)
    return () => window.clearTimeout(timeout)
  }, [searchInput])

  useEffect(() => {
    let active = true
    adminRequest('/api/blog/categories')
      .then((response) => {
        if (!Array.isArray(response?.data)) throw new Error('The server returned invalid categories.')
        if (active) setCategories(response.data)
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Unable to load blog categories.')
      })
    return () => {
      active = false
    }
  }, [reloadKey])

  useEffect(() => {
    let active = true
    const query = new URLSearchParams({ page: String(page) })
    if (search) query.set('search', search)
    if (category) query.set('category', category)

    adminRequest(`/api/blog?${query.toString()}`)
      .then((response) => {
        if (!Array.isArray(response?.data)) throw new Error('The server returned invalid blog posts.')
        if (active) {
          setPosts(response.data)
          setTotalPages(Math.max(1, Number(response?.meta?.totalPages) || 1))
        }
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Blog posts are unavailable right now.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [category, page, reloadKey, search])

  const retry = () => {
    setLoading(true)
    setError('')
    setReloadKey((current) => current + 1)
  }

  return (
    <section className="public-route blog-route" data-reveal>
      <div className="editorial-container">
        <EditorialHeading
          headingLevel="h1"
          index="01"
          eyebrow="Notes & ideas"
          title="The blog."
          description="Thoughts on building thoughtful, reliable digital experiences."
        />

        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search blog posts</span>
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => {
                setSearchInput(event.target.value)
                setLoading(true)
                setError('')
              }}
              placeholder="Search articles"
              className="w-full rounded-xl border border-white/10 bg-white/[0.035] py-3 pl-11 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-white/25 focus:outline-none"
            />
          </label>
          <label>
            <span className="sr-only">Filter by category</span>
            <select
              value={category}
              onChange={(event) => {
                setCategory(event.target.value)
                setPage(1)
                setLoading(true)
                setError('')
              }}
              className="w-full min-w-48 rounded-xl border border-white/10 bg-[#111] px-4 py-3 text-sm text-slate-200 focus:border-white/25 focus:outline-none"
            >
              <option value="">All categories</option>
              {categories.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
        </div>

        <div className="public-route-content mt-8">
          {loading ? (
            <p className="editorial-state" role="status">
              <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
              Loading articles…
            </p>
          ) : error ? (
            <div className="editorial-error" role="alert">
              <p>{error}</p>
              <button type="button" className="editorial-retry" onClick={retry}>Try again</button>
            </div>
          ) : posts.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.025] px-6 py-14 text-center">
              <BookOpen size={24} className="mx-auto text-slate-500" aria-hidden="true" />
              <p className="mt-3 font-medium text-white">
                {search || category ? 'No articles match your filters.' : 'No articles published yet.'}
              </p>
              {(search || category) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('')
                    setCategory('')
                    setPage(1)
                    setLoading(true)
                    setError('')
                  }}
                  className="mt-3 text-sm text-slate-300 underline underline-offset-4 hover:text-white"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {posts.map((post) => (
                <article
                  key={post.id}
                  className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025] transition hover:-translate-y-1 hover:border-white/20"
                >
                  <Link to={`/blog/${post.slug}`} aria-label={`Read ${post.title}`} className="block">
                    {post.image_url ? (
                      <img
                        src={post.image_url}
                        alt=""
                        loading="lazy"
                        className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="grid aspect-[16/10] place-items-center bg-gradient-to-br from-slate-900 to-slate-800">
                        <BookOpen size={30} className="text-slate-600" aria-hidden="true" />
                      </div>
                    )}
                  </Link>
                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="rounded-full border border-white/10 px-2.5 py-1 text-slate-300">
                        {post.category}
                      </span>
                      <time dateTime={post.published_at}>{formatDate(post.published_at)}</time>
                    </div>
                    <h2 className="mt-4 text-xl font-semibold leading-snug text-white">
                      <Link to={`/blog/${post.slug}`} className="hover:text-slate-200">
                        {post.title}
                      </Link>
                    </h2>
                    <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-400">
                      {post.description}
                    </p>
                    <Link
                      to={`/blog/${post.slug}`}
                      className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-medium text-white transition group-hover:gap-3"
                    >
                      Read article <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {!loading && !error && totalPages > 1 && (
          <nav aria-label="Blog pages" className="mt-8 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => {
                setPage((current) => Math.max(1, current - 1))
                setLoading(true)
                setError('')
              }}
              disabled={page === 1}
              className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-sm text-slate-400">Page {page} of {totalPages}</span>
            <button
              type="button"
              onClick={() => {
                setPage((current) => Math.min(totalPages, current + 1))
                setLoading(true)
                setError('')
              }}
              disabled={page >= totalPages}
              className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </nav>
        )}
      </div>
    </section>
  )
}

export default Blog

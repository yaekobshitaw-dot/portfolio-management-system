import { useEffect, useState } from 'react'
import { ArrowLeft, CalendarDays, LoaderCircle } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useProfile } from '../contexts/profileContext.js'
import { adminRequest } from '../lib/adminApi.js'

const siteUrl = import.meta.env.VITE_SITE_URL?.replace(/\/+$/, '')

const formatDate = (value) => {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'long' }).format(date)
}

function setMeta(attribute, key, content) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`)
  if (!content) {
    element?.remove()
    return
  }
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.append(element)
  }
  element.setAttribute('content', content)
}

function BlogPost() {
  const { slug } = useParams()
  const { settings } = useProfile()
  const [post, setPost] = useState(null)
  const [loadedSlug, setLoadedSlug] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    adminRequest(`/api/blog/${encodeURIComponent(slug || '')}`)
      .then((response) => {
        if (!response?.data || typeof response.data.content !== 'string') {
          throw new Error('This article is unavailable.')
        }
        if (active) {
          setPost(response.data)
          setError('')
          setLoadedSlug(slug)
        }
      })
      .catch((loadError) => {
        if (active) {
          setPost(null)
          setError(loadError.message || 'This article is unavailable.')
          setLoadedSlug(slug)
        }
      })
    return () => {
      active = false
    }
  }, [slug])

  useEffect(() => {
    if (!post || post.slug !== slug) {
      document.title = `Blog | ${settings?.website_name || 'Portfolio'}`
      setMeta('name', 'description', 'Read an article from the portfolio blog.')
      setMeta('name', 'robots', 'noindex,nofollow')
      setMeta('property', 'og:title', null)
      setMeta('property', 'og:description', null)
      setMeta('property', 'og:type', null)
      setMeta('property', 'og:url', null)
      setMeta('property', 'og:image', null)
      setMeta('property', 'article:published_time', null)
      setMeta('property', 'article:section', null)
      setMeta('name', 'twitter:card', null)
      setMeta('name', 'twitter:title', null)
      setMeta('name', 'twitter:description', null)
      setMeta('name', 'twitter:image', null)
      const currentCanonical = document.head.querySelector('link[rel="canonical"]')
      currentCanonical?.remove()
      return
    }
    const title = `${post.title} | ${settings?.website_name || 'Portfolio Blog'}`
    const description = post.description
    const articleUrl = `${siteUrl || window.location.origin}/blog/${encodeURIComponent(post.slug)}`
    document.title = title
    setMeta('name', 'description', description)
    setMeta('name', 'robots', 'index,follow')
    setMeta('property', 'og:type', 'article')
    setMeta('property', 'og:title', title)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:site_name', settings?.website_name || 'Portfolio')
    setMeta('property', 'og:url', articleUrl)
    setMeta('property', 'og:image', post.image_url || settings?.og_image_url)
    setMeta('property', 'article:published_time', post.published_at)
    setMeta('property', 'article:section', post.category)
    setMeta('name', 'twitter:card', post.image_url ? 'summary_large_image' : 'summary')
    setMeta('name', 'twitter:title', title)
    setMeta('name', 'twitter:description', description)
    setMeta('name', 'twitter:image', post.image_url || settings?.og_image_url)

    let canonical = document.head.querySelector('link[rel="canonical"]')
    if (articleUrl) {
      if (!canonical) {
        canonical = document.createElement('link')
        canonical.rel = 'canonical'
        document.head.append(canonical)
      }
      canonical.href = articleUrl
    } else {
      canonical?.remove()
    }
  }, [post, settings, slug])

  if (loadedSlug !== slug) {
    return (
      <section className="public-route" role="status">
        <div className="editorial-container editorial-state">
          <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
          Loading article…
        </div>
      </section>
    )
  }

  if (error || !post) {
    return (
      <section className="public-route">
        <div className="editorial-container">
          <p className="editorial-kicker">Article unavailable</p>
          <h1 className="mt-4 text-3xl font-semibold text-white">This article could not be found.</h1>
          <p className="mt-3 text-slate-400">{error || 'The article may have been unpublished or removed.'}</p>
          <Link to="/blog" className="editorial-link mt-8 inline-flex items-center gap-2">
            <ArrowLeft size={15} aria-hidden="true" /> Back to the blog
          </Link>
        </div>
      </section>
    )
  }

  const paragraphs = post.content.trim().split(/\n\s*\n/).filter(Boolean)

  return (
    <article className="public-route blog-article-route" data-reveal>
      <div className="editorial-container max-w-4xl">
        <Link to="/blog" className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white">
          <ArrowLeft size={15} aria-hidden="true" /> All articles
        </Link>
        <header className="mt-10">
          <p className="text-sm font-medium text-slate-300">{post.category}</p>
          <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
            {post.title}
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-400">{post.description}</p>
          <p className="mt-6 flex items-center gap-2 text-sm text-slate-500">
            <CalendarDays size={15} aria-hidden="true" />
            <time dateTime={post.published_at}>{formatDate(post.published_at)}</time>
          </p>
          {post.tags?.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2" aria-label="Article tags">
              {post.tags.map((tag) => (
                <li key={tag} className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-400">
                  {tag}
                </li>
              ))}
            </ul>
          )}
        </header>
        {post.image_url && (
          <img
            src={post.image_url}
            alt=""
            className="mt-9 max-h-[34rem] w-full rounded-2xl border border-white/10 object-cover"
          />
        )}
        <div className="prose-article mt-10 space-y-6 text-base leading-8 text-slate-300 sm:text-lg">
          {paragraphs.map((paragraph, index) => (
            <p key={`${index}-${paragraph.slice(0, 20)}`} className="whitespace-pre-wrap">
              {paragraph}
            </p>
          ))}
        </div>
        <footer className="mt-12 border-t border-white/10 pt-7">
          <Link to="/blog" className="inline-flex items-center gap-2 text-sm text-slate-300 transition hover:text-white">
            <ArrowLeft size={15} aria-hidden="true" /> More from the blog
          </Link>
        </footer>
      </div>
    </article>
  )
}

export default BlogPost

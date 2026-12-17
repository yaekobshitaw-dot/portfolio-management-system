import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const publicPages = {
  '/': {
    title: 'Fantaw Shitaw | Full Stack Developer',
    description:
      'Explore Fantaw Shitaw’s portfolio of thoughtful web experiences, full stack development projects, and digital product work.',
  },
  '/about': {
    title: 'About | Fantaw Shitaw',
    description:
      'Get to know Fantaw Shitaw, a full stack developer focused on thoughtful design, accessible experiences, and dependable web applications.',
  },
  '/education': {
    title: 'Education | Fantaw Shitaw',
    description:
      'Explore the education, learning, and continued professional development behind Fantaw Shitaw’s work as a full stack developer.',
  },
  '/skills': {
    title: 'Skills | Fantaw Shitaw',
    description:
      'Discover Fantaw Shitaw’s web development skills, technical toolkit, and practical approach to building digital products.',
  },
  '/projects': {
    title: 'Projects | Fantaw Shitaw',
    description:
      'Browse selected web development projects, experiments, and digital products built by full stack developer Fantaw Shitaw.',
  },
  '/experience': {
    title: 'Experience | Fantaw Shitaw',
    description:
      'Review the professional experience, roles, and collaborations that have shaped full stack developer Fantaw Shitaw’s career.',
  },
  '/services': {
    title: 'Services | Fantaw Shitaw',
    description:
      'Explore web development services from Fantaw Shitaw, from responsive interfaces and robust functionality to complete digital products.',
  },
  '/contact': {
    title: 'Contact | Fantaw Shitaw',
    description:
      'Contact full stack developer Fantaw Shitaw to discuss a project, collaboration, or opportunity.',
  },
}

const openGraphProperties = [
  'og:title',
  'og:description',
  'og:type',
  'og:url',
  'og:site_name',
  'og:locale',
  'og:image',
]
const twitterMetaNames = ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']
const siteUrl = import.meta.env.VITE_SITE_URL?.replace(/\/+$/, '')
const socialImageUrl = import.meta.env.VITE_OG_IMAGE_URL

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

function setCanonical(url) {
  let element = document.head.querySelector('link[rel="canonical"]')

  if (!url) {
    element?.remove()
    return
  }

  if (!element) {
    element = document.createElement('link')
    element.rel = 'canonical'
    document.head.append(element)
  }

  element.href = url
}

function SeoManager() {
  const { pathname } = useLocation()
  const normalizedPath = pathname === '/' ? pathname : pathname.replace(/\/+$/, '')

  useEffect(() => {
    const isAdmin = normalizedPath === '/admin' || normalizedPath.startsWith('/admin/')
    const page = Object.prototype.hasOwnProperty.call(publicPages, normalizedPath)
      ? publicPages[normalizedPath]
      : null

    if (isAdmin) {
      document.title = 'Admin | Fantaw Shitaw'
      setMeta('name', 'description', 'Private portfolio administration area.')
      setMeta('name', 'robots', 'noindex,nofollow,noarchive')
      setCanonical(null)
      openGraphProperties.forEach((name) => setMeta('property', name, null))
      twitterMetaNames.forEach((name) => setMeta('name', name, null))
      return
    }

    if (!page) {
      document.title = 'Page Not Found | Fantaw Shitaw'
      setMeta('name', 'description', 'The requested page could not be found.')
      setMeta('name', 'robots', 'noindex,follow')
      setCanonical(null)
      openGraphProperties.forEach((name) => setMeta('property', name, null))
      twitterMetaNames.forEach((name) => setMeta('name', name, null))
      return
    }

    const canonicalUrl = siteUrl
      ? `${siteUrl}${normalizedPath === '/' ? '/' : normalizedPath}`
      : null
    document.title = page.title
    setMeta('name', 'description', page.description)
    setMeta('name', 'robots', 'index,follow')
    setMeta('property', 'og:type', 'website')
    setMeta('property', 'og:title', page.title)
    setMeta('property', 'og:description', page.description)
    setMeta('property', 'og:site_name', 'Fantaw Shitaw Portfolio')
    setMeta('property', 'og:locale', 'en_US')
    setMeta('property', 'og:url', canonicalUrl)
    setMeta('property', 'og:image', socialImageUrl)
    setMeta('name', 'twitter:card', socialImageUrl ? 'summary_large_image' : 'summary')
    setMeta('name', 'twitter:title', page.title)
    setMeta('name', 'twitter:description', page.description)
    setMeta('name', 'twitter:image', socialImageUrl)
    setCanonical(canonicalUrl)
  }, [normalizedPath])

  return null
}

export default SeoManager

import { useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Atom,
  BriefcaseBusiness,
  CodeXml,
  Database,
  GraduationCap,
  LoaderCircle,
  Mail,
  MapPin,
  Server,
  Wind,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import EditorialHeading from '../components/EditorialHeading.jsx'
import ProfileAvatar from '../components/ProfileAvatar.jsx'
import ProjectList from '../components/ProjectList.jsx'
import { useProfile } from '../contexts/profileContext.js'
import { adminRequest } from '../lib/adminApi.js'
import { formatDisplayName } from '../lib/formatDisplayName.js'

const collectionEndpoints = [
  { key: 'projects', path: '/api/projects' },
  { key: 'skills', path: '/api/skills' },
  { key: 'education', path: '/api/education' },
  { key: 'experiences', path: '/api/experiences' },
  { key: 'services', path: '/api/services' },
]

const emptyCollections = {
  projects: [],
  skills: [],
  education: [],
  experiences: [],
  services: [],
}
const technologies = [
  { label: 'React JS', Icon: Atom },
  { label: 'Node.js', Icon: Server },
  { label: 'PostgreSQL', Icon: Database },
  { label: 'Tailwind CSS', Icon: Wind },
  { label: 'GitHub', Icon: CodeXml },
]

const formatDate = (date) =>
  date
    ? new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
      })
    : ''

function CollectionState({ loading, error, empty, label }) {
  if (loading) {
    return (
      <p className="editorial-state" role="status">
        <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
        Loading {label}…
      </p>
    )
  }
  if (error) return <p className="editorial-state editorial-state-error" role="alert">{error}</p>
  if (empty) return <p className="editorial-state">No {label} to display yet.</p>
  return null
}

function Home() {
  const { profile, settings, loading: profileLoading, error: profileError } = useProfile()
  const [collections, setCollections] = useState(emptyCollections)
  const [collectionErrors, setCollectionErrors] = useState({})
  const [collectionsLoading, setCollectionsLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)
  const name = formatDisplayName(profile?.full_name, '')
  const skillsByCategory = collections.skills.reduce((groups, skill) => {
    const category = skill.category?.trim() || 'Other'
    if (!groups[category]) groups[category] = []
    groups[category].push(skill)
    return groups
  }, {})
  const cvContent = [
    profile?.full_name,
    profile?.headline,
    profile?.email,
    profile?.phone,
    profile?.location,
    profile?.bio,
    profile?.website_url,
    profile?.linkedin_url,
    profile?.github_url,
  ]
    .filter(Boolean)
    .join('\n')
  const cvUrl =
    profile?.resume_url ||
    (cvContent
      ? `data:text/plain;charset=utf-8,${encodeURIComponent(cvContent)}`
      : null)
  const websiteAddress = profile?.website_url || import.meta.env.VITE_SITE_URL || ''
  const socialLinks = [
    profile?.github_url && { label: 'GitHub', href: profile.github_url },
    profile?.linkedin_url && { label: 'LinkedIn', href: profile.linkedin_url },
    profile?.website_url && { label: 'Website', href: profile.website_url },
    settings?.social_twitter_url && { label: 'X / Twitter', href: settings.social_twitter_url },
    settings?.social_instagram_url && { label: 'Instagram', href: settings.social_instagram_url },
    settings?.social_facebook_url && { label: 'Facebook', href: settings.social_facebook_url },
    settings?.social_youtube_url && { label: 'YouTube', href: settings.social_youtube_url },
  ].filter(Boolean)

  useEffect(() => {
    let active = true

    Promise.allSettled(
      collectionEndpoints.map(({ path }) => adminRequest(path)),
    ).then((results) => {
      if (!active) return

      const nextCollections = { ...emptyCollections }
      const nextErrors = {}
      results.forEach((result, index) => {
        const { key } = collectionEndpoints[index]
        if (result.status === 'rejected') {
          nextErrors[key] = result.reason?.message || `Unable to load ${key}.`
          return
        }

        if (!Array.isArray(result.value?.data)) {
          nextErrors[key] = `The server returned invalid ${key} data.`
          return
        }
        nextCollections[key] = result.value.data
      })

      setCollections(nextCollections)
      setCollectionErrors(nextErrors)
    }).finally(() => {
      if (active) setCollectionsLoading(false)
    })

    return () => {
      active = false
    }
  }, [reloadKey])

  const retryContent = () => {
    setCollectionsLoading(true)
    setCollectionErrors({})
    setReloadKey((key) => key + 1)
  }

  return (
    <div className="portfolio-home">
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-hero-grid">
          <div className="hero-visual">
            <ProfileAvatar
              avatarUrl={profile?.avatar_url}
              name={name}
              shape="rounded"
              fit="contain"
              zoomable
              unframed
              className="hero-photo"
            />
          </div>

          <div className="hero-content">
            <p className="hero-kicker"><span /> Welcome to my Portfolio</p>
            <p className="hero-overline">Professional Portfolio</p>
            <h1 id="home-title" className="hero-heading">
              {name || (profileLoading ? 'Loading profile…' : 'Portfolio')}<span>.</span>
            </h1>
            {profile?.headline && <p className="hero-role">{profile.headline}</p>}
            <div className="hero-introduction">
              {profile?.bio && <p>{profile.bio}</p>}
              {profileLoading && <p className="hero-loading">Loading profile details…</p>}
              {profileError && (
                <p className="hero-loading" role="status">Profile details are unavailable right now.</p>
              )}
            </div>

            <div className="hero-technologies" aria-label="Technology toolkit">
              <p>Technologies</p>
              <ul>
                {technologies.map(({ label, Icon }) => (
                  <li key={label}>
                    <Icon size={17} aria-hidden="true" />
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="hero-actions">
              <a className="portfolio-button portfolio-button-primary" href="#projects">
                View My Work <ArrowRight size={17} aria-hidden="true" />
              </a>
              {cvUrl && (
                <a
                  className="portfolio-button portfolio-button-quiet"
                  href={cvUrl}
                  download={profile?.resume_url ? undefined : `${(name || 'Portfolio').replace(/\s+/g, '-')}-CV.txt`}
                  target={profile?.resume_url ? '_blank' : undefined}
                  rel={profile?.resume_url ? 'noreferrer' : undefined}
                >
                  Download CV <ArrowDown size={16} aria-hidden="true" />
                </a>
              )}
            </div>

            {profile?.location && (
              <p className="hero-location"><MapPin size={14} aria-hidden="true" />{profile.location}</p>
            )}
          </div>

          <div className="hero-footer">
            <span>Scroll to explore <span aria-hidden="true">↓</span></span>
            {websiteAddress && <p>Find me online <b>{websiteAddress}</b></p>}
            <div className="hero-social-links">
              {profile?.email && <a href={`mailto:${profile.email}`}>Email</a>}
              {socialLinks.map(({ label, href }) => (
                <a key={label} href={href} target="_blank" rel="noreferrer">{label}</a>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="editorial-section introduction-section" id="about" data-reveal>
        <div className="editorial-container intro-grid">
          <EditorialHeading
            index="01"
            eyebrow="Introduction"
            title="Thoughtful work. Built with purpose."
            className="intro-heading"
          />
          <div className="intro-copy">
            {profile?.headline && <p className="intro-focus">{profile.headline}</p>}
            {profile?.bio ? (
              <p className="intro-biography">{profile.bio}</p>
            ) : (
              <p className="intro-biography">
                {profileLoading ? 'Loading profile biography…' : 'A profile biography has not been added yet.'}
              </p>
            )}
            {profileError && <p className="editorial-state editorial-state-error" role="status">{profileError}</p>}
            <Link to="/about" className="editorial-link">
              More about me <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="editorial-section projects-section" id="projects" data-reveal>
        <div className="editorial-container">
          <div className="section-heading-row">
            <EditorialHeading
              index="02"
              eyebrow="Selected work"
              title="Selected work."
              description="A selection of work from the portfolio."
            />
            <Link to="/projects" className="editorial-link">
              All projects <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <CollectionState
            loading={collectionsLoading}
            error={collectionErrors.projects}
            empty={collections.projects.length === 0}
            label="projects"
          />
          {!collectionsLoading && !collectionErrors.projects && collections.projects.length > 0 && (
            <ProjectList projects={collections.projects.slice(0, 4)} />
          )}
        </div>
      </section>

      <section className="editorial-section skills-section" id="skills" data-reveal>
        <div className="editorial-container skills-layout">
          <EditorialHeading
            index="03"
            eyebrow="Technical skills"
            title="Tools I work with."
            description="Skills and proficiencies from my portfolio."
          />
          <div className="skills-content">
            <CollectionState
              loading={collectionsLoading}
              error={collectionErrors.skills}
              empty={collections.skills.length === 0}
              label="skills"
            />
            {Object.entries(skillsByCategory).map(([category, skills], index) => (
              <div
                className="skill-category-row"
                key={category}
                data-reveal
                style={{ '--reveal-delay': `${Math.min(index, 6) * 70}ms` }}
              >
                <h3>{category}</h3>
                <ul>
                  {skills.map((skill) => (
                    <li key={skill.id || `${category}-${skill.name}`}>
                      <span>{skill.name}</span>
                      {skill.proficiency != null && <small>{skill.proficiency}%</small>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <Link to="/skills" className="editorial-link">
              Explore all skills <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="editorial-section records-section" id="education" data-reveal>
        <div className="editorial-container records-layout">
          <EditorialHeading
            index="04"
            eyebrow="Education"
            title="Learning, ongoing."
            description="Education records from my portfolio."
          />
          <div className="record-list">
            <CollectionState
              loading={collectionsLoading}
              error={collectionErrors.education}
              empty={collections.education.length === 0}
              label="education records"
            />
            {collections.education.map((record, index) => (
              <article
                className="record-row"
                key={`${record.institution}-${record.start_date || index}`}
                data-reveal
                style={{ '--reveal-delay': `${Math.min(index, 6) * 70}ms` }}
              >
                <GraduationCap size={19} aria-hidden="true" />
                <div>
                  <h3>{record.degree || record.field_of_study || 'Education'}</h3>
                  <p>{record.institution}</p>
                  {record.field_of_study && <p>{record.field_of_study}</p>}
                  {record.description && <p className="record-description">{record.description}</p>}
                </div>
                <span className="record-period">
                  {[formatDate(record.start_date), record.is_current ? 'Present' : formatDate(record.end_date)]
                    .filter(Boolean)
                    .join(' — ')}
                </span>
              </article>
            ))}
            <Link to="/education" className="editorial-link">
              Education details <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="editorial-section experience-section" id="experience" data-reveal>
        <div className="editorial-container records-layout">
          <EditorialHeading
            index="05"
            eyebrow="Experience"
            title="Experience through practice."
            description="Roles and experience recorded in my portfolio."
          />
          <div className="record-list">
            <CollectionState
              loading={collectionsLoading}
              error={collectionErrors.experiences}
              empty={collections.experiences.length === 0}
              label="experience records"
            />
            {collections.experiences.map((record, index) => (
              <article
                className="record-row"
                key={`${record.company}-${record.job_title}-${index}`}
                data-reveal
                style={{ '--reveal-delay': `${Math.min(index, 6) * 70}ms` }}
              >
                <BriefcaseBusiness size={19} aria-hidden="true" />
                <div>
                  <h3>{record.job_title}</h3>
                  <p>{record.company}</p>
                  {(record.employment_type || record.location) && (
                    <p>{[record.employment_type, record.location].filter(Boolean).join(' · ')}</p>
                  )}
                  {record.description && <p className="record-description">{record.description}</p>}
                </div>
                <span className="record-period">
                  {[formatDate(record.start_date), record.is_current ? 'Present' : formatDate(record.end_date)]
                    .filter(Boolean)
                    .join(' — ')}
                </span>
              </article>
            ))}
            <Link to="/experience" className="editorial-link">
              Experience details <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="editorial-section services-section" id="services" data-reveal>
        <div className="editorial-container">
          <div className="section-heading-row">
            <EditorialHeading
              index="06"
              eyebrow="Services"
              title="Ways I can help."
              description="Services currently listed in the portfolio."
            />
            <Link to="/services" className="editorial-link">
              Services page <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <CollectionState
            loading={collectionsLoading}
            error={collectionErrors.services}
            empty={collections.services.length === 0}
            label="services"
          />
          <div className="service-index">
            {collections.services.map((service, index) => (
              <article
                className="service-index-row"
                key={service.id || `${service.title}-${index}`}
                data-reveal
                style={{ '--reveal-delay': `${Math.min(index, 6) * 70}ms` }}
              >
                <span>{String(index + 1).padStart(2, '0')}</span>
                <h3>{service.title}</h3>
                {service.description && <p>{service.description}</p>}
                <ArrowUpRight size={19} aria-hidden="true" />
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="contact-invitation home-contact-invitation" id="contact" data-reveal>
        <svg className="home-contact-wave" viewBox="0 0 1440 180" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 104C244 16 418 184 689 97s475-98 751-12" fill="none" stroke="#1687d9" strokeOpacity=".55" strokeWidth="2" />
          <path d="M0 108C244 20 418 188 689 101s475-98 751-12" fill="none" stroke="#38bdf8" strokeOpacity=".15" strokeWidth="15" />
        </svg>
        <div className="editorial-container contact-invitation-inner">
          <p className="editorial-kicker"><span className="editorial-index">07</span>Contact</p>
          <h2>Let&apos;s Build Something <span>Great Together</span></h2>
          <div className="contact-invitation-bottom">
            <p>Start a conversation about a project, collaboration, or opportunity.</p>
            <Link to="/contact" aria-label="Get in touch">
              Let&apos;s talk <ArrowUpRight size={27} aria-hidden="true" />
            </Link>
          </div>
          {profile?.email && (
            <a className="contact-email" href={`mailto:${profile.email}`}>
              <Mail size={15} aria-hidden="true" />{profile.email}
            </a>
          )}
        </div>
      </section>
      <div className="home-data-retry" aria-live="polite">
        {Object.keys(collectionErrors).length > 0 && (
          <button type="button" className="editorial-retry" onClick={retryContent}>
            Refresh portfolio data
          </button>
        )}
      </div>
    </div>
  )
}

export default Home

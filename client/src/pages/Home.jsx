import { useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  GraduationCap,
  LoaderCircle,
  Mail,
  MapPin,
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
const currentYear = new Date().getFullYear()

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
  const { profile, loading: profileLoading, error: profileError } = useProfile()
  const [collections, setCollections] = useState(emptyCollections)
  const [collectionErrors, setCollectionErrors] = useState({})
  const [collectionsLoading, setCollectionsLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)
  const name = formatDisplayName(profile?.full_name)
  const [firstName, ...remainingName] = name.split(/\s+/)
  const lastName = remainingName.join(' ')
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
  const socialLinks = [
    profile?.github_url && { label: 'GitHub', href: profile.github_url },
    profile?.linkedin_url && { label: 'LinkedIn', href: profile.linkedin_url },
    profile?.website_url && { label: 'Website', href: profile.website_url },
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
          <div className="hero-utility-row">
            <p>Portfolio <span>/</span> {currentYear}</p>
            <div className="hero-social-links">
              {profile?.email && <a href={`mailto:${profile.email}`}>Email</a>}
              {socialLinks.map(({ label, href }) => (
                <a key={label} href={href} target="_blank" rel="noreferrer">{label}</a>
              ))}
            </div>
          </div>

          <div className="hero-composition">
            <p className="hero-overline">Information Technology student <i /> Full-Stack Developer</p>
            <h1 id="home-title" className="hero-title" aria-label={name}>
              <span className="hero-name-line hero-name-first">
                <span>{firstName}</span>
                <i aria-hidden="true" />
              </span>
              <span className="hero-name-line hero-name-last">
                <ProfileAvatar
                  avatarUrl={profile?.avatar_url}
                  name={name}
                  shape="circle"
                  className="hero-portrait"
                />
                {lastName && <span>{lastName}</span>}
                <i aria-hidden="true" />
              </span>
            </h1>
            <div className="hero-copy-row">
              <p className="hero-role">Full-Stack Developer</p>
              <div className="hero-introduction">
                {profile?.bio && <p>{profile.bio}</p>}
                {profileLoading && <p className="hero-loading">Loading profile…</p>}
                {profileError && (
                  <p className="hero-loading" role="status">Profile details are unavailable right now.</p>
                )}
                <div className="hero-actions">
                  <a className="portfolio-button portfolio-button-primary" href="#projects">
                    Explore projects <ArrowRight size={17} aria-hidden="true" />
                  </a>
                  {cvUrl ? (
                    <a
                      className="portfolio-button portfolio-button-quiet"
                      href={cvUrl}
                      download={profile?.resume_url ? undefined : `${name.replace(/\s+/g, '-')}-CV.txt`}
                      target={profile?.resume_url ? '_blank' : undefined}
                      rel={profile?.resume_url ? 'noreferrer' : undefined}
                    >
                      Download CV <ArrowDown size={16} aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="portfolio-button portfolio-button-quiet" aria-disabled="true">
                      CV not available
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {profile?.location && (
            <p className="hero-location"><MapPin size={14} aria-hidden="true" />{profile.location}</p>
          )}
          <a className="hero-scroll-link" href="#about" aria-label="Scroll to introduction">
            Scroll to explore <span aria-hidden="true">↓</span>
          </a>
        </div>
      </section>

      <section className="editorial-section introduction-section" id="about">
        <div className="editorial-container intro-grid">
          <EditorialHeading
            index="01"
            eyebrow="Introduction"
            title="Thoughtful work. Built with purpose."
            className="intro-heading"
          />
          <div className="intro-copy">
            <p className="intro-focus">Information Technology student <i /> Full-Stack Developer</p>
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

      <section className="editorial-section projects-section" id="projects">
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

      <section className="editorial-section skills-section" id="skills">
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
            {Object.entries(skillsByCategory).map(([category, skills]) => (
              <div className="skill-category-row" key={category}>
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

      <section className="editorial-section records-section" id="education">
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
              <article className="record-row" key={`${record.institution}-${record.start_date || index}`}>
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

      <section className="editorial-section experience-section" id="experience">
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
              <article className="record-row" key={`${record.company}-${record.job_title}-${index}`}>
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

      <section className="editorial-section services-section" id="services">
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
              <article className="service-index-row" key={service.id || `${service.title}-${index}`}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <h3>{service.title}</h3>
                {service.description && <p>{service.description}</p>}
                <ArrowUpRight size={19} aria-hidden="true" />
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="contact-invitation" id="contact">
        <div className="editorial-container contact-invitation-inner">
          <p className="editorial-kicker"><span className="editorial-index">07</span>Contact</p>
          <h2>Have something in mind<span>?</span></h2>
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

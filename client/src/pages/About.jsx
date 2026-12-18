import { useEffect, useState } from 'react'
import { ArrowUpRight, BriefcaseBusiness, GraduationCap } from 'lucide-react'
import { Link } from 'react-router-dom'
import EditorialHeading from '../components/EditorialHeading.jsx'
import ProfileAvatar from '../components/ProfileAvatar.jsx'
import { useProfile } from '../contexts/profileContext.js'
import { adminRequest } from '../lib/adminApi.js'
import { formatDisplayName } from '../lib/formatDisplayName.js'

const detailEndpoints = [
  { key: 'education', path: '/api/education' },
  { key: 'skills', path: '/api/skills' },
  { key: 'experiences', path: '/api/experiences' },
]

function About() {
  const { profile, loading: profileLoading, error: profileError } = useProfile()
  const [details, setDetails] = useState({ education: [], skills: [], experiences: [] })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(true)
  const name = formatDisplayName(profile?.full_name)

  useEffect(() => {
    let active = true

    Promise.allSettled(detailEndpoints.map(({ path }) => adminRequest(path))).then((results) => {
      if (!active) return

      const nextDetails = { education: [], skills: [], experiences: [] }
      const nextErrors = {}
      results.forEach((result, index) => {
        const { key } = detailEndpoints[index]
        if (result.status === 'rejected') {
          nextErrors[key] = result.reason?.message || `Unable to load ${key}.`
        } else if (Array.isArray(result.value?.data)) {
          nextDetails[key] = result.value.data
        } else {
          nextErrors[key] = `The server returned invalid ${key} data.`
        }
      })
      setDetails(nextDetails)
      setErrors(nextErrors)
    }).finally(() => {
      if (active) setLoading(false)
    })

    return () => {
      active = false
    }
  }, [])

  return (
    <section className="public-route about-route" data-reveal>
      <div className="editorial-container">
        <div className="about-hero">
          <div className="about-photo-wrap" data-reveal>
            <ProfileAvatar
              avatarUrl={profile?.avatar_url}
              name={name}
              shape="circle"
              fit="contain"
              zoomable
              className="about-photo"
            />
            <span className="about-photo-caption">Profile / {name}</span>
          </div>
          <div className="about-copy">
            <EditorialHeading
              headingLevel="h1"
              index="01"
              eyebrow="About"
              title={`${name}.`}
              description="Information Technology student · Full-Stack Developer"
            />
            {profile?.bio ? (
              <p className="about-biography">{profile.bio}</p>
            ) : (
              <p className="about-biography">
                {profileLoading ? 'Loading profile biography…' : 'A profile biography has not been added yet.'}
              </p>
            )}
            {profileError && <p className="editorial-state editorial-state-error" role="status">{profileError}</p>}
            {profile?.location && <p className="about-location">{profile.location}</p>}
            <Link to="/contact" className="editorial-link">
              Get in touch <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="about-data-grid">
          <section className="about-data-block" data-reveal>
            <EditorialHeading index="02" eyebrow="Education" title="Study" />
            {loading ? (
              <p className="editorial-state">Loading education…</p>
            ) : errors.education ? (
              <p className="editorial-state editorial-state-error" role="alert">{errors.education}</p>
            ) : details.education.length ? (
              details.education.map((record, index) => (
                <article className="about-data-row" key={`${record.institution}-${index}`}>
                  <GraduationCap size={17} aria-hidden="true" />
                  <div>
                    <h3>{record.degree || record.field_of_study || 'Education'}</h3>
                    <p>{record.institution}</p>
                  </div>
                </article>
              ))
            ) : (
              <p className="editorial-state">No education records are available.</p>
            )}
            <Link to="/education" className="editorial-link">View education <ArrowUpRight size={15} /></Link>
          </section>

          <section className="about-data-block" data-reveal>
            <EditorialHeading index="03" eyebrow="Experience" title="Practice" />
            {loading ? (
              <p className="editorial-state">Loading experience…</p>
            ) : errors.experiences ? (
              <p className="editorial-state editorial-state-error" role="alert">{errors.experiences}</p>
            ) : details.experiences.length ? (
              details.experiences.slice(0, 3).map((record, index) => (
                <article className="about-data-row" key={`${record.company}-${record.job_title}-${index}`}>
                  <BriefcaseBusiness size={17} aria-hidden="true" />
                  <div>
                    <h3>{record.job_title}</h3>
                    <p>{record.company}</p>
                  </div>
                </article>
              ))
            ) : (
              <p className="editorial-state">No experience records are available.</p>
            )}
            <Link to="/experience" className="editorial-link">View experience <ArrowUpRight size={15} /></Link>
          </section>

          <section className="about-data-block about-skills-block" data-reveal>
            <EditorialHeading index="04" eyebrow="Technical skills" title="Toolkit" />
            {loading ? (
              <p className="editorial-state">Loading skills…</p>
            ) : errors.skills ? (
              <p className="editorial-state editorial-state-error" role="alert">{errors.skills}</p>
            ) : details.skills.length ? (
              <ul className="about-skill-list">
                {details.skills.map((skill) => (
                  <li key={skill.id || `${skill.category}-${skill.name}`}>{skill.name}</li>
                ))}
              </ul>
            ) : (
              <p className="editorial-state">No skills are available.</p>
            )}
            <Link to="/skills" className="editorial-link">View all skills <ArrowUpRight size={15} /></Link>
          </section>
        </div>
      </div>
    </section>
  )
}

export default About

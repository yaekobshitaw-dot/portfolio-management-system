import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import EditorialHeading from '../components/EditorialHeading.jsx'
import ProjectList from '../components/ProjectList.jsx'
import { adminRequest } from '../lib/adminApi.js'

function Projects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    adminRequest('/api/projects')
      .then((response) => {
        if (!Array.isArray(response?.data)) {
          throw new Error('The server returned invalid project data.')
        }
        if (active) {
          setProjects(response.data)
          setError('')
        }
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Projects are unavailable right now.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadKey])

  const retry = () => {
    setLoading(true)
    setError('')
    setReloadKey((key) => key + 1)
  }

  return (
    <section className="public-route projects-route" data-reveal>
      <div className="editorial-container">
        <EditorialHeading
          headingLevel="h1"
          index="01"
          eyebrow="Project index"
          title="Selected work."
          description="Projects and digital work recorded in my portfolio."
        />
        <div className="public-route-content">
          {loading ? (
            <p className="editorial-state" role="status">Loading projects…</p>
          ) : error ? (
            <div className="editorial-error" role="alert">
              <p>{error}</p>
              <button type="button" className="editorial-retry" onClick={retry}>Try again</button>
            </div>
          ) : projects.length === 0 ? (
            <p className="editorial-state">No projects are available yet.</p>
          ) : (
            <ProjectList projects={projects} />
          )}
        </div>
        <Link to="/contact" className="editorial-link route-next-link">
          Start a conversation <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </section>
  )
}

export default Projects

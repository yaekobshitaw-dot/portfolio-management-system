import { ArrowUpRight, CodeXml, ExternalLink } from 'lucide-react'

function ProjectList({ projects, startIndex = 0 }) {
  return (
    <div className="project-index">
      {projects.map((project, index) => {
        const projectNumber = String(startIndex + index + 1).padStart(2, '0')
        const previewLink = project.project_url || project.source_url
        const preview = (
          <>
            {project.image_url ? (
              <img
                src={project.image_url}
                alt={`${project.title} project preview`}
                loading="lazy"
              />
            ) : (
              <span className="project-preview-empty">Preview unavailable</span>
            )}
            {previewLink && (
              <span className="project-preview-arrow" aria-hidden="true">
                <ArrowUpRight size={20} />
              </span>
            )}
          </>
        )

        return (
          <article
            className="project-index-row"
            key={project.slug || project.title}
            data-reveal
            style={{ '--reveal-delay': `${Math.min(index, 6) * 70}ms` }}
          >
            <span className="project-index-number" aria-hidden="true">{projectNumber}</span>
            <div className="project-index-copy">
              <p className="project-index-status">{project.status?.replaceAll('_', ' ') || 'Project'}</p>
              <h3>{project.title}</h3>
              {(project.summary || project.description) && (
                <p className="project-index-description">
                  {project.summary || project.description}
                </p>
              )}
              {project.technologies?.length > 0 && (
                <ul className="project-technologies" aria-label="Technologies">
                  {project.technologies.map((technology) => (
                    <li key={technology}>{technology}</li>
                  ))}
                </ul>
              )}
              <div className="project-index-links">
                {project.project_url && (
                  <a href={project.project_url} target="_blank" rel="noreferrer">
                    Live project <ExternalLink size={15} aria-hidden="true" />
                  </a>
                )}
                {project.source_url && (
                  <a href={project.source_url} target="_blank" rel="noreferrer">
                    Source <CodeXml size={15} aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
            {previewLink ? (
              <a
                className="project-index-preview"
                href={previewLink}
                target="_blank"
                rel="noreferrer"
                aria-label={`${project.title}, open project`}
              >
                {preview}
              </a>
            ) : (
              <div className="project-index-preview" role="img" aria-label={`${project.title} preview`}>
                {preview}
              </div>
            )}
          </article>
        )
      })}
    </div>
  )
}

export default ProjectList

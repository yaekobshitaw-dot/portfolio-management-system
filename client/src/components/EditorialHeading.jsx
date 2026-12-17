import { useEffect, useRef, useState } from 'react'

function EditorialHeading({
  index,
  eyebrow,
  title,
  description,
  className = '',
  headingLevel: Heading = 'h2',
}) {
  const headingRef = useRef(null)
  const [revealed, setRevealed] = useState(
    () => typeof IntersectionObserver === 'undefined',
  )

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setRevealed(true)
        observer.disconnect()
      }
    }, { threshold: 0.15 })

    if (headingRef.current) observer.observe(headingRef.current)
    return () => observer.disconnect()
  }, [])

  return (
    <header
      ref={headingRef}
      className={`editorial-heading${revealed ? ' is-revealed' : ''} ${className}`}
    >
      <p className="editorial-kicker">
        {index && <span className="editorial-index">{index}</span>}
        {eyebrow}
      </p>
      <Heading>{title}</Heading>
      {description && <p className="editorial-description">{description}</p>}
    </header>
  )
}

export default EditorialHeading

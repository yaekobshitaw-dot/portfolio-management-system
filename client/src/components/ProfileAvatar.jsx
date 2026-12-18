import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

function ProfileAvatar({
  avatarUrl,
  name,
  className = '',
  shape = 'circle',
  fit = 'cover',
  zoomable = false,
  unframed = false,
}) {
  const [failedUrl, setFailedUrl] = useState('')
  const [previewOpen, setPreviewOpen] = useState(false)
  const triggerRef = useRef(null)
  const dialogRef = useRef(null)
  const closeButtonRef = useRef(null)
  const imageUrl = typeof avatarUrl === 'string' ? avatarUrl.trim() : ''
  const displayName = typeof name === 'string' ? name.trim() : ''
  const imageAvailable = imageUrl && failedUrl !== imageUrl
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase() || '?'
  const shapeClass = shape === 'rounded' ? 'rounded-3xl' : 'rounded-full'
  const imageFitClass = fit === 'contain' ? 'object-contain' : 'object-cover'
  const frameClassName = unframed
    ? ''
    : `overflow-hidden border border-white/10 bg-gradient-to-br from-blue-400/20 via-slate-900 to-indigo-400/20 ${shapeClass}`
  const avatarClassName = `grid shrink-0 place-items-center ${frameClassName} font-bold tracking-tight text-blue-100 ${className}`

  useEffect(() => {
    if (!previewOpen) return undefined

    const previousOverflow = document.body.style.overflow
    const triggerElement = triggerRef.current
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setPreviewOpen(false)
        return
      }

      if (event.key !== 'Tab') return

      const focusableElements = dialogRef.current?.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      const firstElement = focusableElements?.[0]
      const lastElement = focusableElements?.[focusableElements.length - 1]

      if (!firstElement || !lastElement) {
        event.preventDefault()
      } else if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault()
        lastElement.focus()
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault()
        firstElement.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
      if (triggerElement?.isConnected) triggerElement.focus()
    }
  }, [previewOpen])

  const avatar = imageAvailable ? (
    <img
      src={imageUrl}
      alt=""
      className={`size-full ${imageFitClass}`}
      onError={() => setFailedUrl(imageUrl)}
    />
  ) : (
    <span aria-hidden="true">{initials}</span>
  )

  return (
    <>
      {zoomable && imageAvailable ? (
        <button
          ref={triggerRef}
          type="button"
          aria-label={`View ${displayName || 'profile'} photo`}
          aria-haspopup="dialog"
          className={`profile-avatar-trigger ${avatarClassName}`}
          onClick={() => setPreviewOpen(true)}
        >
          {avatar}
        </button>
      ) : (
        <div
          role="img"
          aria-label={displayName ? `${displayName} profile photo` : 'Profile photo'}
          className={avatarClassName}
        >
          {avatar}
        </div>
      )}
      {previewOpen &&
        createPortal(
          <div
            className="profile-photo-lightbox"
            onClick={(event) => {
              if (event.target === event.currentTarget) setPreviewOpen(false)
            }}
          >
            <div
              ref={dialogRef}
              className="profile-photo-lightbox-dialog"
              role="dialog"
              aria-modal="true"
              aria-label={`${displayName || 'Profile'} photo preview`}
            >
              <button
                ref={closeButtonRef}
                type="button"
                className="profile-photo-lightbox-close"
                aria-label="Close photo preview"
                onClick={() => setPreviewOpen(false)}
              >
                <X size={22} aria-hidden="true" />
              </button>
              <img
                src={imageUrl}
                alt={`${displayName || 'Profile'} profile photo`}
                className="profile-photo-lightbox-image"
              />
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}

export default ProfileAvatar

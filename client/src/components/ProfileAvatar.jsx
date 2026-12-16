import { useState } from 'react'

function ProfileAvatar({ avatarUrl, name, className = '', shape = 'circle', fit = 'cover' }) {
  const [failedUrl, setFailedUrl] = useState('')
  const imageUrl = typeof avatarUrl === 'string' ? avatarUrl.trim() : ''
  const displayName = typeof name === 'string' ? name.trim() : ''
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

  return (
    <div
      role="img"
      aria-label={displayName ? `${displayName} profile photo` : 'Profile photo'}
      className={`grid shrink-0 place-items-center overflow-hidden border border-white/10 bg-gradient-to-br from-blue-400/20 via-slate-900 to-indigo-400/20 font-bold tracking-tight text-blue-100 ${shapeClass} ${className}`}
    >
      {imageUrl && failedUrl !== imageUrl ? (
        <img
          src={imageUrl}
          alt=""
          className={`size-full ${imageFitClass}`}
          onError={() => setFailedUrl(imageUrl)}
        />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </div>
  )
}

export default ProfileAvatar

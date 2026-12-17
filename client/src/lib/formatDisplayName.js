export function formatDisplayName(value, fallback = 'Fantaw Shitaw') {
  const name = typeof value === 'string' ? value.trim() : ''
  if (!name) return fallback

  return name.replace(/(^|[\s'-])([a-z])/g, (_, separator, letter) =>
    `${separator}${letter.toUpperCase()}`,
  )
}

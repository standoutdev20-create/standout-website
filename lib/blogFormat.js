// Date formatting for blog posts. Fixed to India time so server and browser render identically.
export function formatPostDate(value, style = 'long') {
  if (!value) return ''
  return new Date(value).toLocaleDateString('en-IN', {
    dateStyle: style === 'short' ? 'medium' : 'long',
    timeZone: 'Asia/Kolkata',
  })
}

// Client-side helper: upload one image through the admin upload API.
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

// Checks what the server will check, so people get the message before the upload starts.
export function validateImageFile(file) {
  if (!file) return 'Choose an image to upload.'
  if (!IMAGE_MIME_TYPES.includes(file.type)) return 'Use a PNG, JPG, WebP or GIF image.'
  if (file.size > MAX_IMAGE_BYTES) return 'Image must be 5MB or smaller.'
  return null
}

export async function uploadBlogImage(file) {
  const problem = validateImageFile(file)
  if (problem) throw new Error(problem)

  const formData = new FormData()
  formData.append('upload', file)
  const res = await fetch('/api/admin/upload', { method: 'POST', body: formData })
  const data = await res.json().catch(() => ({}))
  if (res.status === 401) throw new Error('Your session expired — sign in again.')
  if (!res.ok) throw new Error(data.error?.message || data.error || 'Upload failed.')
  if (!data.url) throw new Error('Upload finished but no image address was returned. Try again.')
  return data.url
}

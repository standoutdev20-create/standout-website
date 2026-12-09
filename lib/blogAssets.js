// Finds and removes the images a blog post uses: its cover and any images in its body.
// Only images this app stored (our Cloudinary folder, or our local upload folder) are
// ever touched, and an image still used by another post is left alone.
import { unlink } from 'fs/promises'
import path from 'path'
import { BLOG_UPLOAD_DIR } from '@/lib/uploads'
import { CLOUDINARY_FOLDER_BLOG, deleteImages } from '@/lib/cloudinary'

const CLOUDINARY_URL = /https:\/\/res\.cloudinary\.com\/[^\s"'<>),]+/g
const LOCAL_URL = /\/uploads\/blog\/([\w-]+\.(?:png|jpe?g|webp|gif))/gi

// Returns the public id for a Cloudinary URL in our blog folder, otherwise null.
export function blogPublicIdFromUrl(url) {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME
  const match = url.match(/^https:\/\/res\.cloudinary\.com\/([^/]+)\/image\/upload\/(.+)$/)
  if (!match || !cloud || match[1] !== cloud) return null
  const segments = match[2].split('/').filter((segment, index, all) => !(index === 0 && /^v\d+$/.test(segment)))
  const publicId = segments.join('/').replace(/\.[a-z0-9]+$/i, '')
  return publicId.startsWith(`${CLOUDINARY_FOLDER_BLOG}/`) ? publicId : null
}

// Every image URL a post's cover and body point at.
export function imageUrlsIn(post) {
  const text = `${post.coverImage || ''}\n${post.content || ''}`
  const cloudinary = text.match(CLOUDINARY_URL) || []
  const local = [...text.matchAll(LOCAL_URL)].map((m) => `/uploads/blog/${m[1]}`)
  return [...new Set([...cloudinary, ...local])]
}

// Deletes a removed post's images, skipping any still referenced by another post.
// Returns counts so the caller can report what happened.
export async function removePostImages(db, post) {
  const urls = imageUrlsIn(post)
  if (!urls.length) return { removed: 0, kept: 0, failed: 0 }

  const others = await db
    .collection('blogs')
    .find({ id: { $ne: post.id } }, { projection: { coverImage: 1, content: 1 } })
    .toArray()
  const usedElsewhere = new Set(others.flatMap((other) => imageUrlsIn(other)))

  const unused = urls.filter((url) => !usedElsewhere.has(url))
  const kept = urls.length - unused.length

  const publicIds = unused.map(blogPublicIdFromUrl).filter(Boolean)
  const localFiles = unused.filter((url) => url.startsWith('/uploads/blog/'))

  let removed = 0
  let failed = 0
  if (publicIds.length) {
    try {
      const result = await deleteImages(publicIds)
      removed += result.deleted + result.notFound
      failed += publicIds.length - result.deleted - result.notFound
    } catch (error) {
      console.error('Cloudinary image delete failed:', error)
      failed += publicIds.length
    }
  }
  for (const url of localFiles) {
    const file = path.basename(url)
    try {
      await unlink(path.join(BLOG_UPLOAD_DIR, file))
      removed += 1
    } catch (error) {
      if (error.code === 'ENOENT') removed += 1
      else {
        console.error('Local image delete failed:', error)
        failed += 1
      }
    }
  }
  return { removed, kept, failed }
}

// Server-only Cloudinary helper. Credentials come from .env:
//   CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
// When they are not set, uploads fall back to the local disk so development still works.
import { v2 as cloudinary } from 'cloudinary'

export const CLOUDINARY_FOLDER_BLOG = 'standout/blog'
export const CLOUDINARY_FOLDER_SITE = 'standout/site'

export function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET,
  )
}

function client() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  })
  return cloudinary
}

// Uploads image bytes and resolves with the HTTPS URL and the Cloudinary public id.
export function uploadImage(bytes, { folder = CLOUDINARY_FOLDER_BLOG, publicId, overwrite = false, maxDimension } = {}) {
  const cloud = client()
  return new Promise((resolve, reject) => {
    const stream = cloud.uploader.upload_stream(
      {
        folder,
        ...(publicId ? { public_id: publicId } : {}),
        resource_type: 'image',
        overwrite,
        unique_filename: !publicId,
        // Shrink oversized photos on the way in; 'limit' never enlarges small images.
        ...(maxDimension
          ? { transformation: [{ width: maxDimension, height: maxDimension, crop: 'limit', quality: 'auto' }] }
          : {}),
      },
      (error, result) => {
        if (error) return reject(error)
        resolve({ url: result.secure_url, publicId: result.public_id })
      },
    )
    stream.end(bytes)
  })
}

// Permanently deletes uploaded images by public id. Returns { deleted, notFound } counts.
export async function deleteImages(publicIds) {
  if (!publicIds.length) return { deleted: 0, notFound: 0 }
  const result = await client().api.delete_resources(publicIds, {
    resource_type: 'image',
    type: 'upload',
    invalidate: true,
  })
  const values = Object.values(result.deleted || {})
  return {
    deleted: values.filter((v) => v === 'deleted').length,
    notFound: values.filter((v) => v === 'not_found').length,
  }
}

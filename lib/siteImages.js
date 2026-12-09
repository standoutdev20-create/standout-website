// Returns the Cloudinary URL for a site image when the migration has run,
// otherwise the original local path. See scripts/migrate-images-to-cloudinary.mjs.
import manifest from './cloudinary-manifest.json'

export function siteImage(localPath) {
  return manifest[localPath] || localPath
}

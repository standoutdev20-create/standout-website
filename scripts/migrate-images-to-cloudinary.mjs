// Uploads the site's existing images to Cloudinary and writes lib/cloudinary-manifest.json,
// which maps each local path (e.g. /images/projects/meteoroid-1.webp) to its Cloudinary URL.
//
// Run once, with credentials in .env:
//   node --env-file=.env scripts/migrate-images-to-cloudinary.mjs
// Re-running is safe: existing assets are not overwritten.
import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { v2 as cloudinary } from 'cloudinary'

const ROOT = process.cwd()
const PUBLIC = path.join(ROOT, 'public')
const MANIFEST = path.join(ROOT, 'lib', 'cloudinary-manifest.json')
const FOLDER = 'standout/site'
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'])

const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env
if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
  console.error('Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in .env first.')
  process.exit(1)
}
cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET,
  secure: true,
})

// Every image under public/, skipping generated uploads (those are already served from disk).
async function walk(dir) {
  const out = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'uploads') continue
      out.push(...(await walk(full)))
    } else if (IMAGE_EXT.has(path.extname(entry.name).toLowerCase())) {
      out.push(full)
    }
  }
  return out
}

let manifest = {}
try {
  manifest = JSON.parse(await readFile(MANIFEST, 'utf8'))
} catch {
  manifest = {}
}

const files = await walk(PUBLIC)
let uploaded = 0
for (const file of files) {
  const rel = path.relative(PUBLIC, file).split(path.sep).join('/')
  const localPath = `/${rel}`
  if (manifest[localPath]) continue

  const relNoExt = rel.replace(/\.[^.]+$/, '')
  const dir = path.posix.dirname(relNoExt)
  const base = path.posix.basename(relNoExt)
  const folder = dir === '.' ? FOLDER : `${FOLDER}/${dir}`

  try {
    const result = await cloudinary.uploader.upload(file, {
      folder,
      public_id: base,
      resource_type: 'image',
      overwrite: false,
      use_filename: true,
    })
    manifest[localPath] = result.secure_url
    uploaded += 1
    console.log(`uploaded ${localPath}`)
  } catch (err) {
    console.error(`FAILED ${localPath}: ${err.message}`)
  }
}

await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n')
console.log(`Done. ${uploaded} uploaded, ${Object.keys(manifest).length} total in ${path.relative(ROOT, MANIFEST)}`)

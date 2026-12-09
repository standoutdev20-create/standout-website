import { getDb } from '@/lib/mongodb'
import { projects } from '@/components/work/projectsData'
import { SITE_URL } from '@/lib/seo'

export const dynamic = 'force-dynamic'

const staticRoutes = [
  { path: '/', changeFrequency: 'weekly', priority: 1.0 },
  { path: '/services', changeFrequency: 'monthly', priority: 0.9 },
  { path: '/work', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/about', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/contact', changeFrequency: 'monthly', priority: 0.6 },
  { path: '/privacy', changeFrequency: 'yearly', priority: 0.2 },
  { path: '/terms', changeFrequency: 'yearly', priority: 0.2 },
]

// Only report dates that come from real content. A fabricated "now" on every
// URL tells search engines nothing and can be ignored, so it is omitted.
export default async function sitemap() {
  const entries = staticRoutes.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }))

  for (const project of projects) {
    entries.push({
      url: `${SITE_URL}/work/${project.id}`,
      changeFrequency: 'monthly',
      priority: 0.7,
    })
  }

  try {
    const db = await getDb()
    const posts = await db
      .collection('blogs')
      .find({ status: 'published' }, { projection: { slug: 1, publishedAt: 1, updatedAt: 1 } })
      .toArray()

    // Keep the empty Blog index out of the sitemap until it has real posts.
    if (posts.length > 0) {
      entries.push({
        url: `${SITE_URL}/blog`,
        changeFrequency: 'daily',
        priority: 0.7,
      })
    }

    for (const post of posts) {
      if (!post.slug) continue
      const lastModified = post.updatedAt || post.publishedAt
      entries.push({
        url: `${SITE_URL}/blog/${post.slug}`,
        ...(lastModified ? { lastModified } : {}),
        changeFrequency: 'monthly',
        priority: 0.5,
      })
    }
  } catch (err) {
    // Don't let a DB hiccup take down the sitemap — fall back to static routes only.
    console.warn('sitemap: failed to load blog posts', err)
  }

  return entries
}

import Link from 'next/link'
import { sanitizeBlogHtml } from '@/lib/sanitizeBlogHtml'
import { formatPostDate } from '@/lib/blogFormat'

// One post as readers see it. Used by the public post page and the admin preview.
// The content was sanitised on save; it is sanitised again here as defence in depth.
export default function BlogArticle({ post, backHref = '/blog', backLabel = '← All articles', tagLinks = true }) {
  const date = formatPostDate(post.publishedAt || post.createdAt)
  const html = sanitizeBlogHtml(post.content || '')
  const meta = [date, post.readingMinutes && `${post.readingMinutes} min read`].filter(Boolean).join(' · ')

  return (
    <div>
      <Link href={backHref} className="text-sm text-slate-500 hover:text-slate-900">
        {backLabel}
      </Link>

      {post.tags?.length > 0 && (
        <ul className="mt-8 flex flex-wrap gap-2">
          {post.tags.map((tag) => (
            <li key={tag}>
              {tagLinks ? (
                <Link
                  href={`/blog?tag=${encodeURIComponent(tag)}`}
                  className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
                >
                  {tag}
                </Link>
              ) : (
                <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                  {tag}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">{post.title}</h1>
      {meta && <p className="mt-4 text-sm text-slate-400">{meta}</p>}

      {post.coverImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={post.coverImage}
          alt=""
          className="mt-10 h-auto w-full rounded-2xl border border-slate-200"
        />
      )}

      {post.customExcerpt && post.excerpt && (
        <p className="mt-10 text-lg leading-relaxed text-slate-600">{post.excerpt}</p>
      )}

      <div className="blog-content mt-10" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  )
}

import Image from 'next/image'
import Link from 'next/link'
import { ShieldCheck, ArrowLeft } from 'lucide-react'
import { siteImage } from '@/lib/siteImages'
import LoginForm from '@/components/admin/LoginForm'

export const metadata = {
  title: 'Admin sign in — StandoutDev',
  description: 'Restricted access for StandoutDev staff.',
  robots: { index: false, follow: false, nocache: true },
}

export default function AdminLoginPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-12 sm:px-6">
      {/* Soft brand backdrop, decorative only */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[640px] -translate-x-1/2 rounded-full bg-blue-600/10 blur-[120px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 right-0 h-80 w-80 rounded-full bg-indigo-500/10 blur-[100px]" />

      <div className="relative w-full max-w-md">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900 focus:outline-none focus-visible:rounded focus-visible:ring-4 focus-visible:ring-blue-600/20"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to website
        </Link>

        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-900/5 sm:p-10">
          <div className="flex items-center gap-3">
            <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl ring-1 ring-slate-200">
              <Image src={siteImage('/logo.png')} alt="" fill sizes="44px" priority className="object-cover" />
            </span>
            <div>
              <p className="text-sm font-semibold leading-tight text-slate-900">StandoutDev</p>
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-blue-600">Admin panel</p>
            </div>
          </div>

          <h1 className="mt-8 text-2xl font-extrabold tracking-tight text-slate-900">Sign in to continue</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            Manage blog posts and review enquiries from the website.
          </p>

          <LoginForm />
        </div>

        <p className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Restricted to authorised StandoutDev staff.
        </p>
      </div>
    </main>
  )
}

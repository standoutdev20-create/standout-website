'use client'

import { useId, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react'
import { ADMIN_DASHBOARD } from '@/lib/constants/admin'

const inputClass =
  'mt-2 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 transition focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-600/10 disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-red-400 aria-[invalid=true]:ring-red-500/10'

export default function LoginForm() {
  const router = useRouter()
  const ids = { username: useId(), password: useId(), error: useId() }
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (loading) return
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || 'Sign-in failed. Check your details and try again.')
        setPassword('')
        setLoading(false)
        return
      }
      router.push(ADMIN_DASHBOARD)
      router.refresh()
    } catch {
      setError('We could not reach the server. Check your connection and try again.')
      setLoading(false)
    }
  }

  const invalid = Boolean(error)

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5" aria-describedby={error ? ids.error : undefined}>
      <div>
        <label htmlFor={ids.username} className="text-sm font-medium text-slate-700">
          Email or username
        </label>
        <input
          id={ids.username}
          name="username"
          type="text"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
          required
          disabled={loading}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          aria-invalid={invalid}
          placeholder="admin@standoutdev.com"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor={ids.password} className="text-sm font-medium text-slate-700">
          Password
        </label>
        <div className="relative">
          <input
            id={ids.password}
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
            disabled={loading}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={invalid}
            className={`${inputClass} pr-12`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            disabled={loading}
            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-600/20 disabled:opacity-50"
          >
            {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {error && (
        <p id={ids.error} role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="group relative flex w-full items-center justify-center gap-3 rounded-full bg-[#0B0F19] py-3 pl-6 pr-2 text-base font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:bg-slate-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-600/30 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {loading ? (
          <span className="flex items-center gap-2 py-1 pr-4">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Signing in…
          </span>
        ) : (
          <>
            Sign in
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 transition-transform duration-300 group-hover:translate-x-0.5">
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </>
        )}
      </button>
    </form>
  )
}

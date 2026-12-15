'use client'

import useSWR from 'swr'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { PRIORITIES, STATUSES, labelOf, INTERACTIONS, OUTCOMES } from '@/lib/crm/constants'

const control =
  'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/10 disabled:opacity-60'
export const inputClass = `w-full ${control}`
export const filterClass = `w-auto max-w-full ${control}`
export const primaryButton =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'
export const secondaryButton =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50'
export const card = 'rounded-xl border border-slate-200 bg-white'

export async function api(url, { method = 'GET', body } = {}) {
  let res
  try {
    res = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Could not reach the server.')
  }
  const data = await res.json().catch(() => ({}))
  if (res.status === 401) throw new Error('Your session expired — sign in again.')
  if (!res.ok) throw new Error(data.error || 'Request failed.')
  return data
}

/** Refreshes on focus and every 30s so the admin sees what the field team is doing. */
export const useApi = (url) => useSWR(url, api, { refreshInterval: 30000, keepPreviousData: true })

export const formatWhen = (value) =>
  value ? new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—'

export const isOverdue = (value) => Boolean(value) && new Date(value) < new Date()

export const money = (n) => (n || n === 0 ? `₹${Number(n).toLocaleString('en-IN')}` : '—')

function Badge({ list, value }) {
  const item = list.find((i) => i.value === value)
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${item?.className || ''}`}>
      {item?.label || value}
    </span>
  )
}
export const StatusBadge = ({ value }) => <Badge list={STATUSES} value={value} />
export const PriorityBadge = ({ value }) => <Badge list={PRIORITIES} value={value} />

export function describeActivity(a) {
  if (!INTERACTIONS.some((i) => i.value === a.type)) return a.text
  const head = [labelOf(INTERACTIONS, a.type), a.outcome && labelOf(OUTCOMES, a.outcome)].filter(Boolean).join(' · ')
  return a.text ? `${head} — ${a.text}` : head
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  )
}

export function Modal({ open, onClose, title, description, children, wide }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className={`max-h-[90vh] overflow-y-auto rounded-2xl border-slate-200 bg-white ${wide ? 'max-w-2xl' : 'max-w-md'}`}>
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-slate-900">{title}</DialogTitle>
          <DialogDescription className={description ? 'text-sm text-slate-500' : 'sr-only'}>
            {description || title}
          </DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}

export function Field({ label, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      {children}
    </label>
  )
}

export function Empty({ children }) {
  return <div className="rounded-xl border border-dashed border-slate-200 py-14 text-center text-sm text-slate-500">{children}</div>
}

export function LoadError({ error }) {
  if (!error) return null
  return (
    <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      {error.message}
    </p>
  )
}

/** Tick one or many accounts; several means "split evenly". */
export function UserPicker({ users, selected, onChange }) {
  const active = users.filter((u) => u.active)
  if (!active.length) {
    return <p className="text-sm text-slate-500">No active accounts yet. Create one under Team &amp; Customers.</p>
  }
  const toggle = (id) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
  return (
    <div className="max-h-64 space-y-3 overflow-y-auto rounded-lg border border-slate-200 p-3">
      {['employee', 'customer'].map((role) => {
        const group = active.filter((u) => u.role === role)
        if (!group.length) return null
        return (
          <div key={role}>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{role}s</p>
            {group.map((u) => (
              <label key={u.id} className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-slate-50">
                <input type="checkbox" checked={selected.includes(u.id)} onChange={() => toggle(u.id)} className="h-4 w-4 accent-blue-600" />
                <span className="font-medium text-slate-700">{u.name}</span>
                <span className="truncate text-xs text-slate-400">{u.company || u.email}</span>
                <span className="ml-auto text-xs text-slate-400">{u.leadCount ?? u.total ?? 0} leads</span>
              </label>
            ))}
          </div>
        )
      })}
    </div>
  )
}

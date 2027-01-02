'use client'

import Link from 'next/link'
import { useState } from 'react'
import { toast } from 'sonner'
import { UserPlus } from 'lucide-react'
import { USER_ROLES } from '@/lib/crm/constants'
import { ADMIN_CRM } from '@/lib/constants/admin'
import { useConfirm } from '../ConfirmProvider'
import {
  Empty, Field, LoadError, Modal, PageHeader, api, card, formatWhen, inputClass, money, primaryButton, secondaryButton, useApi,
} from './shared'

function AccountForm({ user, defaultRole, onSaved }) {
  const isNew = !user
  const [form, setForm] = useState({
    role: user?.role || defaultRole,
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    company: user?.company || '',
    password: '',
  })
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    try {
      const { role, email, ...rest } = form
      await api(isNew ? '/api/admin/crm/users' : `/api/admin/crm/users/${user.id}`, {
        method: isNew ? 'POST' : 'PATCH',
        body: isNew ? form : rest,
      })
      toast.success(isNew ? 'Account created. Share the email and password with them.' : 'Account updated.')
      onSaved()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      {isNew && (
        <Field label="Account type">
          <select className={inputClass} value={form.role} onChange={set('role')}>
            {USER_ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </Field>
      )}
      <Field label="Name"><input className={inputClass} required value={form.name} onChange={set('name')} /></Field>
      <Field label="Login email">
        <input className={inputClass} type="email" required disabled={!isNew} autoComplete="off" value={form.email} onChange={set('email')} />
      </Field>
      <Field label="Phone"><input className={inputClass} value={form.phone} onChange={set('phone')} /></Field>
      {form.role === 'customer' && (
        <Field label="Business name"><input className={inputClass} value={form.company} onChange={set('company')} /></Field>
      )}
      <Field label={isNew ? 'Password (8+ characters)' : 'New password (leave blank to keep)'}>
        <input
          className={inputClass}
          type="text"
          autoComplete="off"
          minLength={8}
          required={isNew}
          value={form.password}
          onChange={set('password')}
        />
      </Field>
      <button type="submit" className={`${primaryButton} w-full`} disabled={busy}>
        {busy ? 'Saving…' : isNew ? 'Create account' : 'Save changes'}
      </button>
    </form>
  )
}

/** The team a customer built in the app. Read-only here: the customer manages it. */
function CustomerTeam({ team, members, owner }) {
  const rows = [...members, { id: 'owner', name: 'Kept by the customer', active: true, ...owner }]
  return (
    <details className="border-t border-slate-100">
      <summary className="cursor-pointer px-5 py-3 text-sm text-slate-600 hover:bg-slate-50">
        Team <span className="font-medium text-slate-800">{team.name}</span> · code{' '}
        <span className="font-mono font-medium text-slate-800">{team.code}</span> · {members.length} employee{members.length === 1 ? '' : 's'}
      </summary>
      <div className="overflow-x-auto px-5 pb-4">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="text-left text-xs uppercase tracking-wider text-slate-400">
            <tr>
              {['Employee', 'Leads', 'Open', 'Overdue', 'Converted', 'Conversion rate', 'Converted value', 'Activity (7 days)', 'Last sign-in'].map((h) => (
                <th key={h} className="py-2 pr-4 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((m) => (
              <tr key={m.id}>
                <td className="py-2 pr-4">
                  <p className="font-medium text-slate-800">{m.name}{!m.active && <span className="ml-2 text-xs font-normal text-slate-400">Disabled</span>}</p>
                  {m.email && <p className="text-xs text-slate-400">{[m.email, m.phone].filter(Boolean).join(' · ')}</p>}
                </td>
                <td className="py-2 pr-4 tabular-nums">{m.total}</td>
                <td className="py-2 pr-4 tabular-nums">{m.open}</td>
                <td className={`py-2 pr-4 tabular-nums ${m.overdue ? 'font-semibold text-red-600' : ''}`}>{m.overdue}</td>
                <td className="py-2 pr-4 tabular-nums text-emerald-700">{m.won}</td>
                <td className="py-2 pr-4 tabular-nums">{m.won + m.lost ? `${Math.round((m.won / (m.won + m.lost)) * 100)}%` : '—'}</td>
                <td className="py-2 pr-4 tabular-nums">{money(m.wonValue)}</td>
                <td className="py-2 pr-4 tabular-nums">{m.activities7d}</td>
                <td className="py-2 text-slate-500">{m.id === 'owner' ? '—' : formatWhen(m.lastLoginAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

export default function TeamView() {
  const confirm = useConfirm()
  const [role, setRole] = useState('employee')
  const [editing, setEditing] = useState(null) // 'new' or a user
  const { data, error, mutate } = useApi('/api/admin/crm/users')
  const users = (data?.users || []).filter((u) => u.role === role)

  async function toggle(user) {
    try {
      await api(`/api/admin/crm/users/${user.id}`, { method: 'PATCH', body: { active: !user.active } })
      toast.success(user.active ? `${user.name} can no longer sign in.` : `${user.name} can sign in again.`)
      mutate()
    } catch (err) {
      toast.error(err.message)
    }
  }

  async function remove(user) {
    const ok = await confirm({
      title: `Delete ${user.name}?`,
      description: `Their login is removed and their ${user.leadCount} leads become unassigned. Lead history is kept.${user.team ? ` Their team “${user.team.team.name}” and its ${user.team.members.length} employee login${user.team.members.length === 1 ? '' : 's'} are deleted too.` : ''}`,
      confirmLabel: 'Delete account',
      destructive: true,
    })
    if (!ok) return
    try {
      await api(`/api/admin/crm/users/${user.id}`, { method: 'DELETE' })
      toast.success('Account deleted.')
      mutate()
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div>
      <PageHeader title="Team & Customers" subtitle="Logins for the StandoutDev mobile app.">
        <button type="button" className={primaryButton} onClick={() => setEditing('new')}><UserPlus size={16} /> Add account</button>
      </PageHeader>

      <div className="mt-6 inline-flex rounded-lg bg-slate-100 p-1">
        {USER_ROLES.map((r) => (
          <button
            key={r.value}
            type="button"
            onClick={() => setRole(r.value)}
            className={`rounded-md px-4 py-1.5 text-sm font-medium ${role === r.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}
          >
            {r.label}s ({(data?.users || []).filter((u) => u.role === r.value).length})
          </button>
        ))}
      </div>
      <LoadError error={error} />

      <div className="mt-4 space-y-3">
        {data && !users.length && <Empty>No {role}s yet.</Empty>}
        {users.map((u) => (
          <div key={u.id} className={card}>
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div>
              <p className="text-sm font-medium text-slate-800">
                {u.name}
                {u.company && <span className="text-slate-400"> · {u.company}</span>}
                {!u.active && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">Disabled</span>}
              </p>
              <p className="text-xs text-slate-500">{[u.email, u.phone].filter(Boolean).join(' · ')}</p>
              <p className="text-xs text-slate-400">{u.leadCount} leads · last sign-in {formatWhen(u.lastLoginAt)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={`${ADMIN_CRM}/leads?assigned=${u.id}`} className={secondaryButton}>Leads</Link>
              <button type="button" className={secondaryButton} onClick={() => setEditing(u)}>Edit</button>
              <button type="button" className={secondaryButton} onClick={() => toggle(u)}>{u.active ? 'Disable' : 'Enable'}</button>
              <button type="button" className={`${secondaryButton} text-red-600`} onClick={() => remove(u)}>Delete</button>
            </div>
          </div>
          {u.team && <CustomerTeam {...u.team} />}
          </div>
        ))}
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing === 'new' ? 'New account' : 'Edit account'}>
        {editing && (
          <AccountForm user={editing === 'new' ? null : editing} defaultRole={role} onSaved={() => { setEditing(null); mutate() }} />
        )}
      </Modal>
    </div>
  )
}

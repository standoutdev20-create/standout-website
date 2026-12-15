'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { PRIORITIES } from '@/lib/crm/constants'
import { Field, api, inputClass, primaryButton, useApi } from './shared'

const FIELDS = [
  ['name', 'Name'],
  ['phone', 'Phone'],
  ['email', 'Email'],
  ['company', 'Company'],
  ['city', 'City'],
  ['source', 'Source'],
]

/** Adds a lead (no `lead` prop) or edits an existing one. */
export default function LeadForm({ lead, onSaved }) {
  const isNew = !lead
  const { data } = useApi(isNew ? '/api/admin/crm/users' : null)
  const [form, setForm] = useState(() => ({
    ...Object.fromEntries(FIELDS.map(([k]) => [k, lead?.[k] || ''])),
    priority: lead?.priority || 'warm',
    value: lead?.value ?? '',
    assignedTo: '',
  }))
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    const { assignedTo, ...fields } = form
    try {
      const result = await api(isNew ? '/api/admin/crm/leads' : `/api/admin/crm/leads/${lead.id}`, {
        method: isNew ? 'POST' : 'PATCH',
        body: isNew ? { ...fields, assignedTo } : fields,
      })
      toast.success(isNew ? 'Lead added.' : 'Lead updated.')
      onSaved(result)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map(([key, label]) => (
          <Field key={key} label={label}>
            <input className={inputClass} type={key === 'email' ? 'email' : 'text'} value={form[key]} onChange={set(key)} />
          </Field>
        ))}
        <Field label="Priority">
          <select className={inputClass} value={form.priority} onChange={set('priority')}>
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Deal value (₹)">
          <input className={inputClass} type="number" min="0" value={form.value} onChange={set('value')} />
        </Field>
        {isNew && (
          <Field label="Assign to" className="sm:col-span-2">
            <select className={inputClass} value={form.assignedTo} onChange={set('assignedTo')}>
              <option value="">Leave unassigned</option>
              {(data?.users || []).filter((u) => u.active).map((u) => (
                <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
              ))}
            </select>
          </Field>
        )}
      </div>
      <button type="submit" className={`${primaryButton} w-full`} disabled={busy}>
        {busy ? 'Saving…' : isNew ? 'Add lead' : 'Save changes'}
      </button>
    </form>
  )
}

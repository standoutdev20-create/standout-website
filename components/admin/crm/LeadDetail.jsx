'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { ArrowLeft } from 'lucide-react'
import { PRIORITIES, STATUSES } from '@/lib/crm/constants'
import { ADMIN_CRM } from '@/lib/constants/admin'
import { useConfirm } from '../ConfirmProvider'
import LeadForm from './LeadForm'
import {
  Field, LoadError, Modal, PageHeader, api, card, describeActivity, formatWhen, inputClass, isOverdue, money,
  primaryButton, secondaryButton, useApi,
} from './shared'

const toLocalInput = (value) => {
  if (!value) return ''
  const d = new Date(value)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export default function LeadDetail({ id }) {
  const router = useRouter()
  const confirm = useConfirm()
  const { data, error, mutate } = useApi(`/api/admin/crm/leads/${id}`)
  const { data: people } = useApi('/api/admin/crm/users')
  const [note, setNote] = useState('')
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)

  async function patch(body, message = 'Saved.') {
    setBusy(true)
    try {
      const fresh = await api(`/api/admin/crm/leads/${id}`, { method: 'PATCH', body })
      mutate(fresh, { revalidate: false })
      toast.success(message)
      return true
    } catch (err) {
      toast.error(err.message)
      return false
    } finally {
      setBusy(false)
    }
  }

  async function addNote(e) {
    e.preventDefault()
    if (await patch({ interaction: { type: 'note', note } }, 'Note added.')) setNote('')
  }

  async function remove() {
    const ok = await confirm({
      title: 'Delete this lead?',
      description: 'The lead and its activity history are removed for everyone. This cannot be undone.',
      confirmLabel: 'Delete',
      destructive: true,
    })
    if (!ok) return
    try {
      await api(`/api/admin/crm/leads/${id}`, { method: 'DELETE' })
      toast.success('Lead deleted.')
      router.push(`${ADMIN_CRM}/leads`)
    } catch (err) {
      toast.error(err.message)
    }
  }

  const back = (
    <Link href={`${ADMIN_CRM}/leads`} className="mb-4 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900">
      <ArrowLeft size={15} /> All leads
    </Link>
  )
  const lead = data?.lead
  if (!lead) return <div>{back}<LoadError error={error} />{!error && <p className="text-sm text-slate-500">Loading…</p>}</div>

  const details = [
    ['Phone', lead.phone && <a className="text-blue-600" href={`tel:${lead.phone}`}>{lead.phone}</a>],
    ['Email', lead.email && <a className="text-blue-600" href={`mailto:${lead.email}`}>{lead.email}</a>],
    ['Company', lead.company],
    ['City', lead.city],
    ['Source', lead.source],
    ['Deal value', money(lead.value)],
    ['Team member', lead.member?.name],
    ['Data set', lead.datasetName || 'Added manually'],
    ['Added', formatWhen(lead.createdAt)],
    ['Last contact', formatWhen(lead.lastContactedAt)],
    ...lead.extra.map((e) => [e.label, e.value]),
  ].filter(([, v]) => v)

  return (
    <div>
      {back}
      <PageHeader title={lead.name || lead.phone || lead.email} subtitle={[lead.company, lead.city].filter(Boolean).join(' · ')}>
        <button type="button" className={secondaryButton} onClick={() => setEditing(true)}>Edit</button>
        <button type="button" className={`${secondaryButton} text-red-600`} onClick={remove}>Delete</button>
      </PageHeader>
      <LoadError error={error} />

      <div className={`${card} mt-6 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4`}>
        <Field label="Assigned to">
          <select className={inputClass} disabled={busy} value={lead.assignedTo || ''} onChange={(e) => patch({ assignedTo: e.target.value || null })}>
            <option value="">Unassigned</option>
            {(people?.users || []).filter((u) => u.active || u.id === lead.assignedTo).map((u) => (
              <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
            ))}
          </select>
        </Field>
        <Field label="Status">
          <select className={inputClass} disabled={busy} value={lead.status} onChange={(e) => patch({ status: e.target.value })}>
            {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </Field>
        <Field label="Priority">
          <select className={inputClass} disabled={busy} value={lead.priority} onChange={(e) => patch({ priority: e.target.value })}>
            {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
        </Field>
        <Field label={isOverdue(lead.nextFollowUpAt) ? 'Next follow-up · overdue' : 'Next follow-up'}>
          <input
            key={lead.nextFollowUpAt || 'none'}
            type="datetime-local"
            className={`${inputClass} ${isOverdue(lead.nextFollowUpAt) ? 'border-red-300 text-red-600' : ''}`}
            disabled={busy || ['won', 'lost'].includes(lead.status)}
            defaultValue={toLocalInput(lead.nextFollowUpAt)}
            onBlur={(e) => {
              if (e.target.value !== toLocalInput(lead.nextFollowUpAt)) {
                patch({ nextFollowUpAt: e.target.value ? new Date(e.target.value).toISOString() : null })
              }
            }}
          />
        </Field>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <section className={`${card} h-fit p-5`}>
          <h2 className="text-sm font-semibold text-slate-800">Details</h2>
          <dl className="mt-3 divide-y divide-slate-100 text-sm">
            {details.map(([label, value], i) => (
              <div key={`${label}-${i}`} className="flex gap-4 py-2">
                <dt className="w-28 shrink-0 text-slate-400">{label}</dt>
                <dd className="min-w-0 break-words text-slate-700">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={`${card} p-5`}>
          <h2 className="text-sm font-semibold text-slate-800">Activity</h2>
          <form onSubmit={addNote} className="mt-3 flex gap-2">
            <input className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note — the assigned person can see it" />
            <button type="submit" className={primaryButton} disabled={busy || !note.trim()}>Add</button>
          </form>
          <ol className="mt-5 space-y-4 border-l border-slate-200 pl-5">
            {data.activities.map((a) => (
              <li key={a.id} className="relative">
                <span className="absolute -left-[23px] top-1.5 h-2 w-2 rounded-full bg-cyan-500" />
                <p className="whitespace-pre-wrap text-sm text-slate-700">{describeActivity(a)}</p>
                <p className="text-xs text-slate-400">
                  {a.userName}{a.userRole !== 'admin' ? ` (${a.userRole === 'member' ? 'team member' : a.userRole})` : ''} · {formatWhen(a.at)}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <Modal open={editing} onClose={() => setEditing(false)} title="Edit lead" wide>
        <LeadForm lead={lead} onSaved={(fresh) => { setEditing(false); mutate(fresh, { revalidate: false }) }} />
      </Modal>
    </div>
  )
}

'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { ArrowLeft, ClipboardList, Mail, Megaphone, MessageCircle, Phone, User, Database, Hash } from 'lucide-react'
import { presentLead } from '@/lib/crm/attribution'
import { regionLabel } from '@/lib/crm/region'
import { OUTCOMES, PRIORITIES, STATUSES } from '@/lib/crm/constants'
import { ADMIN_CRM } from '@/lib/constants/admin'
import { useConfirm } from '../ConfirmProvider'
import LeadForm from './LeadForm'
import {
  Field, LoadError, Modal, PriorityBadge, StatusBadge, api, card, describeActivity, formatWhen, inputClass, isOverdue, money,
  primaryButton, secondaryButton, useApi,
} from './shared'

const toLocalInput = (value) => {
  if (!value) return ''
  const d = new Date(value)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

function Section({ title, icon: Icon, items }) {
  const shown = items.filter(([, value]) => value)
  if (!shown.length) return null
  return (
    <section className={`${card} p-5`}>
      <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
        <span className="rounded-lg bg-blue-50 p-1.5 text-blue-600"><Icon size={15} /></span>
        {title}
        <span className="ml-auto text-xs font-normal text-slate-400">{shown.length}</span>
      </h2>
      <dl className="mt-3 grid gap-2 sm:grid-cols-2">
        {shown.map(([label, value], i) => (
          <div key={`${label}-${i}`} className={`min-w-0 rounded-lg bg-slate-50 px-3 py-2 ${String(value).length > 40 ? 'sm:col-span-2' : ''}`}>
            <dt className="text-xs text-slate-400">{label}</dt>
            <dd className="whitespace-pre-wrap break-words text-sm font-medium text-slate-800">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** Asks what happened after the admin calls or messages a lead; waits until answered. */
function Remarks({ type, name, onSave, onSkip, onLater }) {
  const [note, setNote] = useState('')
  const [outcome, setOutcome] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    await onSave({ type, outcome, note })
    setBusy(false)
  }
  return (
    <Modal open={Boolean(type)} onClose={onLater} title={`Add remarks for ${name}`} description={`You started a ${type === 'whatsapp' ? 'WhatsApp chat' : 'call'}. What happened?`}>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Outcome">
          <select className={inputClass} value={outcome} onChange={(e) => setOutcome(e.target.value)}>
            <option value="">Choose…</option>
            {OUTCOMES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </Field>
        <Field label="Remarks">
          <textarea className={inputClass} rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <button type="submit" className={`${primaryButton} w-full`} disabled={busy || (!outcome && !note.trim())}>Save remarks</button>
        <button type="button" className="w-full text-sm text-slate-500 hover:text-slate-800" onClick={onSkip}>Nothing to record</button>
      </form>
    </Modal>
  )
}

export default function LeadDetail({ id }) {
  const router = useRouter()
  const confirm = useConfirm()
  const { data, error, mutate } = useApi(`/api/admin/crm/leads/${id}`)
  const { data: people } = useApi('/api/admin/crm/users')
  const [note, setNote] = useState('')
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  // The call or chat still waiting for remarks, kept across reloads.
  const [pending, setPending] = useState('')
  const [asking, setAsking] = useState(false)
  const pendingKey = `crm.remarks.${id}`

  useEffect(() => {
    const saved = localStorage.getItem(pendingKey) || ''
    setPending(saved)
    setAsking(Boolean(saved))
  }, [pendingKey])

  function reached(type) {
    localStorage.setItem(pendingKey, type)
    setPending(type)
    // After the dialler or WhatsApp has had its click.
    setTimeout(() => setAsking(true), 600)
  }
  function settle() {
    localStorage.removeItem(pendingKey)
    setPending('')
    setAsking(false)
  }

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

  const shown = presentLead(lead)
  const name = shown.name || lead.phone || lead.email
  const digits = (lead.phone || '').replace(/\D/g, '')
  const action = 'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium'

  return (
    <div>
      {back}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-blue-950 to-blue-800 p-6 text-white">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 text-xl font-semibold">{String(name).slice(0, 2).toUpperCase()}</span>
          <div className="min-w-0 flex-1">
            <h1 className="break-words text-2xl font-semibold">{name}</h1>
            <p className="text-sm text-blue-100">{[lead.company, lead.city, regionLabel(shown)].filter(Boolean).join(' · ')}</p>
            <div className="mt-2 flex gap-2"><StatusBadge value={lead.status} /><PriorityBadge value={lead.priority} /></div>
          </div>
          <button type="button" className={secondaryButton} onClick={() => setEditing(true)}>Edit</button>
          <button type="button" className={`${secondaryButton} text-red-600`} onClick={remove}>Delete</button>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {digits && (
            <>
              <a className={`${action} bg-white text-blue-800`} href={`tel:${lead.phone}`} onClick={() => reached('call')}><Phone size={16} /> Call {lead.phone}</a>
              <a className={`${action} bg-emerald-500 text-white`} href={`https://wa.me/${digits.length === 10 ? '91' : ''}${digits}`} target="_blank" rel="noreferrer" onClick={() => reached('whatsapp')}><MessageCircle size={16} /> WhatsApp</a>
            </>
          )}
          {lead.email && <a className={`${action} bg-white/15`} href={`mailto:${lead.email}`}><Mail size={16} /> {lead.email}</a>}
        </div>
      </div>
      {pending && !asking && (
        <button type="button" className="mt-4 w-full rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-left text-sm font-medium text-amber-800" onClick={() => setAsking(true)}>
          Remarks pending for your last {pending === 'whatsapp' ? 'WhatsApp chat' : 'call'} — add them now
        </button>
      )}
      <LoadError error={error} />

      <div className={`${card} mt-4 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4`}>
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

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Section title="Form answers" icon={ClipboardList} items={shown.details.map((e) => [e.label, e.value])} />
          <Section title="Campaign and source" icon={Megaphone} items={[
            ['Campaign', shown.campaign], ['Ad set', shown.adSet], ['Ad', shown.adName], ['Form', shown.form],
            ['Platform', shown.platform], ['Source', shown.source], ['Reach', shown.organic ? 'Organic' : ''],
            ['Lead date', formatWhen(shown.leadDate)],
          ]} />
          <Section title="Contact" icon={User} items={[
            ['Name', shown.name], ['Phone', lead.phone], ['Email', lead.email], ['Company', lead.company],
            ['City', lead.city], ['Region', regionLabel(shown)],
          ]} />
          <Section title="Record" icon={Database} items={[
            ['Deal value', lead.value === null || lead.value === undefined ? '' : money(lead.value)],
            ['Team member', lead.member?.name], ['Data set', lead.datasetName || 'Added manually'],
            ['Added', formatWhen(lead.createdAt)], ['Last contact', lead.lastContactedAt && formatWhen(lead.lastContactedAt)],
          ]} />
          <Section title="Reference IDs" icon={Hash} items={shown.ids.map((e) => [e.label, e.value])} />
        </div>

        <section className={`${card} p-5`}>
          <h2 className="text-sm font-semibold text-slate-800">Activity and remarks</h2>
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

      <Remarks
        key={asking ? pending : 'closed'}
        type={asking ? pending : ''}
        name={name}
        onLater={() => setAsking(false)}
        onSkip={settle}
        onSave={async (interaction) => {
          if (await patch({ interaction }, 'Remarks saved.')) settle()
        }}
      />
      <Modal open={editing} onClose={() => setEditing(false)} title="Edit lead" wide>
        <LeadForm lead={lead} onSaved={(fresh) => { setEditing(false); mutate(fresh, { revalidate: false }) }} />
      </Modal>
    </div>
  )
}

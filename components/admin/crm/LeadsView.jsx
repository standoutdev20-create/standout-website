'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Download, Upload } from 'lucide-react'
import { PRIORITIES, STATUSES } from '@/lib/crm/constants'
import { ADMIN_CRM } from '@/lib/constants/admin'
import { useConfirm } from '../ConfirmProvider'
import AssignDialog from './AssignDialog'
import LeadForm from './LeadForm'
import {
  Empty, LoadError, Modal, PageHeader, PriorityBadge, StatusBadge, api, card, filterClass, formatWhen, isOverdue,
  primaryButton, secondaryButton, useApi,
} from './shared'

const FILTER_KEYS = ['q', 'status', 'priority', 'assigned', 'dataset', 'followUp']

export default function LeadsView({ initial }) {
  const confirm = useConfirm()
  const [filters, setFilters] = useState(() => Object.fromEntries(FILTER_KEYS.map((k) => [k, initial[k] || ''])))
  const [search, setSearch] = useState(filters.q)
  const [sort, setSort] = useState('recent')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState([])
  const [allMatching, setAllMatching] = useState(false)
  const [assigning, setAssigning] = useState(false)
  const [adding, setAdding] = useState(false)

  const clearSelection = () => {
    setSelected([])
    setAllMatching(false)
  }
  const update = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }))
    setPage(1)
    clearSelection()
  }

  useEffect(() => {
    if (search === filters.q) return
    const timer = setTimeout(() => update('q', search), 300)
    return () => clearTimeout(timer)
  }, [search]) // eslint-disable-line react-hooks/exhaustive-deps

  const dayEnd = useMemo(() => new Date(new Date().setHours(23, 59, 59, 999)).toISOString(), [])
  const active = { ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)), dayEnd }
  const queryString = new URLSearchParams(active).toString()

  const { data, error, mutate } = useApi(`/api/admin/crm/leads?${queryString}&sort=${sort}&page=${page}&limit=50`)
  const { data: people } = useApi('/api/admin/crm/users')
  const { data: sets } = useApi('/api/admin/crm/datasets')

  const items = data?.items || []
  const count = allMatching ? data?.total || 0 : selected.length
  const target = allMatching ? { filter: active } : { leadIds: selected }
  const pageSelected = items.length > 0 && items.every((l) => selected.includes(l.id))

  // Deleting can leave the current page past the end.
  useEffect(() => {
    if (data && page > data.pages) setPage(data.pages)
  }, [data, page])

  async function remove() {
    const ok = await confirm({
      title: `Delete ${count} lead${count === 1 ? '' : 's'}?`,
      description: 'The leads and their whole activity history are removed for everyone. This cannot be undone.',
      confirmLabel: 'Delete',
      destructive: true,
    })
    if (!ok) return
    try {
      const { deleted } = await api('/api/admin/crm/leads/bulk-delete', { method: 'POST', body: target })
      toast.success(`${deleted} lead${deleted === 1 ? '' : 's'} deleted.`)
      clearSelection()
      mutate()
    } catch (err) {
      toast.error(err.message)
    }
  }

  const select = (key, label, options) => (
    <select aria-label={label} className={filterClass} value={filters[key]} onChange={(e) => update(key, e.target.value)}>
      <option value="">{label}</option>
      {options.map(([value, text]) => (
        <option key={value} value={value}>{text}</option>
      ))}
    </select>
  )

  return (
    <div>
      <PageHeader title="Leads" subtitle={data ? `${data.total} matching` : 'Loading…'}>
        <a href={`/api/admin/crm/leads/export?${queryString}`} className={secondaryButton}><Download size={16} /> Export</a>
        <Link href={`${ADMIN_CRM}/import`} className={secondaryButton}><Upload size={16} /> Import</Link>
        <button type="button" className={primaryButton} onClick={() => setAdding(true)}><Plus size={16} /> Add lead</button>
      </PageHeader>

      <div className="mt-6 flex flex-wrap gap-2">
        <input className={`${filterClass} w-64`} placeholder="Search name, phone, email, company…" value={search} onChange={(e) => setSearch(e.target.value)} />
        {select('status', 'All statuses', STATUSES.map((s) => [s.value, s.label]))}
        {select('priority', 'All priorities', PRIORITIES.map((p) => [p.value, p.label]))}
        {select('assigned', 'Everyone', [['none', 'Unassigned'], ...(people?.users || []).map((u) => [u.id, `${u.name} (${u.role})`])])}
        {select('dataset', 'All data sets', [['manual', 'Added manually'], ...(sets?.datasets || []).map((d) => [d.id, d.name])])}
        {select('followUp', 'Any follow-up', [['overdue', 'Overdue'], ['today', 'Due later today'], ['upcoming', 'Upcoming'], ['any', 'Has a follow-up']])}
        <select aria-label="Sort" className={filterClass} value={sort} onChange={(e) => { setSort(e.target.value); setPage(1) }}>
          <option value="recent">Newest first</option>
          <option value="updated">Recently updated</option>
          <option value="name">Name A–Z</option>
          <option value="followUp">Follow-up date</option>
        </select>
      </div>
      <LoadError error={error} />

      {count > 0 && (
        <div className="sticky top-14 z-10 mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm md:top-3">
          <span className="font-medium text-blue-900">{count} selected</span>
          {!allMatching && pageSelected && data.total > selected.length && (
            <button type="button" className="font-medium text-blue-700 underline" onClick={() => setAllMatching(true)}>
              Select all {data.total} matching
            </button>
          )}
          <span className="ml-auto flex gap-2">
            <button type="button" className={primaryButton} onClick={() => setAssigning(true)}>Assign</button>
            <button type="button" className={`${secondaryButton} text-red-600`} onClick={remove}>Delete</button>
            <button type="button" className={secondaryButton} onClick={clearSelection}>Clear</button>
          </span>
        </div>
      )}

      <div className="mt-4">
        {data && !items.length ? (
          <Empty>No leads here. Import a sheet or add one manually.</Empty>
        ) : (
          <div className={`${card} overflow-x-auto`}>
            <table className="w-full min-w-[820px] text-sm">
              <thead className="border-b border-slate-100 text-left text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select page"
                      className="h-4 w-4 accent-blue-600"
                      checked={pageSelected}
                      onChange={() => {
                        setAllMatching(false)
                        setSelected(pageSelected ? [] : items.map((l) => l.id))
                      }}
                    />
                  </th>
                  {['Lead', 'Status', 'Priority', 'Assigned to', 'Next follow-up', 'Last contact'].map((h) => (
                    <th key={h} className="px-4 py-3 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${l.name || l.phone}`}
                        className="h-4 w-4 accent-blue-600"
                        checked={allMatching || selected.includes(l.id)}
                        onChange={() => {
                          setAllMatching(false)
                          setSelected((s) => (s.includes(l.id) ? s.filter((x) => x !== l.id) : [...s, l.id]))
                        }}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`${ADMIN_CRM}/leads/${l.id}`} className="font-medium text-slate-800 hover:text-blue-600">
                        {l.name || l.phone || l.email}
                      </Link>
                      <p className="text-xs text-slate-400">{[l.phone, l.company, l.city].filter(Boolean).join(' · ')}</p>
                    </td>
                    <td className="px-4 py-3"><StatusBadge value={l.status} /></td>
                    <td className="px-4 py-3"><PriorityBadge value={l.priority} /></td>
                    <td className="px-4 py-3">
                      {l.assignee ? (
                        <>
                          <p className="text-slate-700">{l.assignee.name}</p>
                          <p className="text-xs capitalize text-slate-400">{l.assignee.role}</p>
                          {l.member && <p className="text-xs text-blue-600">Handled by {l.member.name}</p>}
                        </>
                      ) : (
                        <span className="text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className={`px-4 py-3 ${isOverdue(l.nextFollowUpAt) ? 'font-semibold text-red-600' : 'text-slate-500'}`}>{formatWhen(l.nextFollowUpAt)}</td>
                    <td className="px-4 py-3 text-slate-500">{formatWhen(l.lastContactedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {data?.pages > 1 && (
        <div className="mt-4 flex items-center justify-end gap-3 text-sm text-slate-500">
          <button type="button" className={secondaryButton} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {data.pages}</span>
          <button type="button" className={secondaryButton} disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}

      <AssignDialog open={assigning} target={target} count={count} onClose={() => setAssigning(false)} onDone={() => { clearSelection(); mutate() }} />
      <Modal open={adding} onClose={() => setAdding(false)} title="Add a lead" wide>
        <LeadForm onSaved={() => { setAdding(false); mutate() }} />
      </Modal>
    </div>
  )
}

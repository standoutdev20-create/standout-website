'use client'

import Link from 'next/link'
import { useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { FileSpreadsheet, UploadCloud } from 'lucide-react'
import { LEAD_FIELDS, buildLeads, findHeaderRow, guessMapping, cellText } from '@/lib/crm/sheet'
import { jsonToSheet } from '@/lib/crm/json'
import { presentLead } from '@/lib/crm/attribution'
import { MAX_IMPORT_ROWS } from '@/lib/crm/constants'
import { ADMIN_CRM } from '@/lib/constants/admin'
import { useConfirm } from '../ConfirmProvider'
import AssignDialog from './AssignDialog'
import {
  Empty, Field, LoadError, PageHeader, UserPicker, api, card, filterClass, formatWhen, inputClass, primaryButton, secondaryButton, useApi,
} from './shared'

async function readWorkbook(file) {
  if (/\.(json|jsonl|ndjson)$/i.test(file.name)) {
    const { headers, rows } = jsonToSheet(await file.text())
    return headers.length ? [{ name: 'JSON', headerIndex: 0, rows: [headers, ...rows] }] : []
  }
  const XLSX = await import('xlsx')
  // CSVs are read as text so UTF-8 names survive and phone numbers stay as typed.
  const book = /\.(csv|tsv|txt)$/i.test(file.name)
    ? XLSX.read(await file.text(), { type: 'string', raw: true })
    : XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true })
  return book.SheetNames.map((name) => ({
    name,
    rows: XLSX.utils.sheet_to_json(book.Sheets[name], { header: 1, defval: '', raw: true, blankrows: false }),
  })).filter((s) => s.rows.length > 1)
}

function parseSheet(sheet) {
  const headerIndex = sheet.headerIndex ?? findHeaderRow(sheet.rows)
  const headers = sheet.rows[headerIndex].map(cellText)
  return { headers, rows: sheet.rows.slice(headerIndex + 1), mapping: guessMapping(headers) }
}

export default function ImportView() {
  const confirm = useConfirm()
  const fileRef = useRef(null)
  const [workbook, setWorkbook] = useState(null) // { fileName, sheets, index, headers, rows, mapping }
  const [name, setName] = useState('')
  const [userIds, setUserIds] = useState([])
  const [skipDuplicates, setSkipDuplicates] = useState(true)
  const [updateExisting, setUpdateExisting] = useState(true)
  const [busy, setBusy] = useState(false)
  const [assigning, setAssigning] = useState(null)
  const { data: people } = useApi('/api/admin/crm/users')
  const { data: sets, error, mutate } = useApi('/api/admin/crm/datasets')

  const leads = useMemo(
    () => (workbook ? buildLeads(workbook.headers, workbook.rows, workbook.mapping) : []),
    [workbook],
  )
  const hasIdentity = workbook && ['name', 'phone', 'email'].some((k) => workbook.mapping[k] !== undefined)

  async function pick(file) {
    if (!file) return
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error('That file is over 10 MB. Split it into smaller sheets.')
      const sheets = await readWorkbook(file)
      if (!sheets.length) throw new Error('No rows found in that file.')
      setWorkbook({ fileName: file.name, sheets, index: 0, ...parseSheet(sheets[0]) })
      setName(file.name.replace(/\.[^.]+$/, ''))
    } catch (err) {
      toast.error(err.message || 'Could not read that file.')
    } finally {
      fileRef.current.value = ''
    }
  }

  function setColumn(key, value) {
    setWorkbook((w) => {
      const mapping = { ...w.mapping }
      if (value === '') delete mapping[key]
      else mapping[key] = Number(value)
      return { ...w, mapping }
    })
  }

  async function runImport() {
    setBusy(true)
    try {
      const result = await api('/api/admin/crm/import', {
        method: 'POST',
        body: { name, fileName: workbook.fileName, rows: leads, userIds, skipDuplicates, updateExisting },
      })
      const skipped = [result.duplicates && `${result.duplicates} duplicates`, result.invalid && `${result.invalid} without name/phone/email`]
        .filter(Boolean)
        .join(', ')
      const updated = result.updated ? ` · added new details to ${result.updated} existing leads` : ''
      const summary = `${result.imported} leads imported${skipped ? ` · skipped ${skipped}` : ''}${updated}.`
      if (result.imported || result.updated) {
        toast.success(summary)
        setWorkbook(null)
        setUserIds([])
      } else {
        toast.warning(summary)
      }
      mutate()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function removeSet(set) {
    const ok = await confirm({
      title: `Delete “${set.name}”?`,
      description: `Its ${set.total} leads and their activity history are removed for everyone. This cannot be undone.`,
      confirmLabel: 'Delete data set',
      destructive: true,
    })
    if (!ok) return
    try {
      await api(`/api/admin/crm/datasets/${set.id}`, { method: 'DELETE' })
      toast.success('Data set deleted.')
      mutate()
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div>
      <PageHeader title="Import leads" subtitle="Upload a JSON, Excel or CSV file, check the fields, then assign it." />

      <input ref={fileRef} type="file" accept=".json,.jsonl,.ndjson,.xlsx,.xls,.csv,.tsv,.ods" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />

      {!workbook ? (
        <button
          type="button"
          onClick={() => fileRef.current.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files?.[0]) }}
          className="mt-8 flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 py-14 text-slate-500 transition hover:border-blue-400 hover:bg-blue-50/40"
        >
          <UploadCloud size={32} className="text-blue-600" />
          <span className="text-sm font-medium text-slate-800">Drop a lead file here, or click to choose</span>
          <span className="text-xs">.json, .xlsx, .xls, .csv · up to {MAX_IMPORT_ROWS.toLocaleString('en-IN')} rows</span>
        </button>
      ) : (
        <div className={`${card} mt-8 space-y-6 p-6`}>
          <div className="flex flex-wrap items-center gap-3">
            <FileSpreadsheet size={20} className="text-emerald-600" />
            <p className="text-sm font-medium text-slate-800">{workbook.fileName}</p>
            <span className="text-sm text-slate-500">{leads.length} rows</span>
            {workbook.sheets.length > 1 && (
              <select
                aria-label="Sheet"
                className={filterClass}
                value={workbook.index}
                onChange={(e) => setWorkbook((w) => ({ ...w, index: Number(e.target.value), ...parseSheet(w.sheets[Number(e.target.value)]) }))}
              >
                {workbook.sheets.map((s, i) => <option key={s.name} value={i}>{s.name}</option>)}
              </select>
            )}
            <button type="button" className={`${secondaryButton} ml-auto`} onClick={() => setWorkbook(null)}>Cancel</button>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-800">1. Match your fields</h2>
            <p className="text-xs text-slate-500">Every other field in the file is kept on the lead and shown with its details.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {LEAD_FIELDS.map((f) => (
                <Field key={f.key} label={f.label}>
                  <select className={inputClass} value={workbook.mapping[f.key] ?? ''} onChange={(e) => setColumn(f.key, e.target.value)}>
                    <option value="">Not in sheet</option>
                    {workbook.headers.map((h, i) => <option key={i} value={i}>{h || `Column ${i + 1}`}</option>)}
                  </select>
                </Field>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-800">Preview · first {Math.min(leads.length, 6)} of {leads.length}</h2>
            {leads.slice(0, 6).map((lead, i) => {
              const shown = presentLead(lead)
              const values = [
                ...LEAD_FIELDS.map((f) => {
                  const value = f.key === 'platform' ? shown.platform : f.key === 'leadDate' ? lead.leadDate && formatWhen(lead.leadDate) : lead[f.key]
                  return { label: f.label, value }
                }),
                ...shown.details,
              ].filter((d) => d.value)
              return (
                <dl key={i} className="grid gap-x-6 gap-y-3 rounded-lg border border-slate-200 p-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                  {values.map((d, j) => (
                    <div key={j} className="min-w-0">
                      <dt className="text-xs text-slate-400">{d.label}</dt>
                      <dd className="break-words text-slate-700">{d.value}</dd>
                    </div>
                  ))}
                </dl>
              )
            })}
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-800">2. Name this data set</h2>
              <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} aria-label="Data set name" />
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={skipDuplicates} onChange={(e) => setSkipDuplicates(e.target.checked)} />
                Don’t create a lead that already exists (same phone or email)
              </label>
              {skipDuplicates && (
                <label className="flex items-center gap-2 pl-6 text-sm text-slate-600">
                  <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={updateExisting} onChange={(e) => setUpdateExisting(e.target.checked)} />
                  Add this sheet’s new details to those leads (nothing is overwritten)
                </label>
              )}
            </div>
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-800">3. Assign to (optional)</h2>
              <UserPicker users={people?.users || []} selected={userIds} onChange={setUserIds} />
              {userIds.length > 1 && <p className="text-xs text-slate-500">Leads are split evenly between {userIds.length} accounts.</p>}
            </div>
          </div>

          {!hasIdentity && <p className="text-sm text-red-600">Match at least one of Name, Phone or Email to continue.</p>}
          {leads.length > MAX_IMPORT_ROWS && <p className="text-sm text-red-600">Too many rows. The limit is {MAX_IMPORT_ROWS} per import.</p>}
          <button
            type="button"
            className={primaryButton}
            disabled={busy || !hasIdentity || !name.trim() || !leads.length || leads.length > MAX_IMPORT_ROWS}
            onClick={runImport}
          >
            {busy ? 'Importing…' : `Import ${leads.length} leads`}
          </button>
        </div>
      )}

      <h2 className="mb-3 mt-10 text-sm font-semibold text-slate-800">Data sets</h2>
      <LoadError error={error} />
      {sets && !sets.datasets.length ? (
        <Empty>No sheets imported yet.</Empty>
      ) : (
        <div className="space-y-3">
          {(sets?.datasets || []).map((set) => (
            <div key={set.id} className={`${card} flex flex-wrap items-center justify-between gap-3 px-5 py-4`}>
              <div>
                <p className="text-sm font-medium text-slate-800">{set.name}</p>
                <p className="text-xs text-slate-500">
                  {set.total} leads · {set.unassigned} unassigned · {set.untouched} untouched · {set.won} converted · {formatWhen(set.createdAt)}
                </p>
                {set.assignees.length > 0 && (
                  <p className="mt-1 text-xs text-slate-400">{set.assignees.map((a) => `${a.name}: ${a.count}`).join('  ·  ')}</p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`${ADMIN_CRM}/leads?dataset=${set.id}`} className={secondaryButton}>View</Link>
                <button type="button" className={primaryButton} disabled={!set.total} onClick={() => setAssigning(set)}>Assign</button>
                <button type="button" className={`${secondaryButton} text-red-600`} onClick={() => removeSet(set)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <AssignDialog
        open={Boolean(assigning)}
        target={{ filter: { dataset: assigning?.id } }}
        count={assigning?.total || 0}
        onClose={() => setAssigning(null)}
        onDone={mutate}
      />
    </div>
  )
}

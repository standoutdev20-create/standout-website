import { randomUUID } from 'crypto'
import { crm } from '@/lib/crm/db'
import { handle, json, readBody } from '@/lib/crm/http'
import { CrmError, activity, assignLeads, hasContact, newLead } from '@/lib/crm/leads'
import { ADMIN_ACTOR } from '@/lib/crm/admin'
import { mergeDetails } from '@/lib/crm/merge'
import { assignableUsers } from '@/lib/crm/users'
import { MAX_IMPORT_ROWS } from '@/lib/crm/constants'

export const POST = handle(async (request) => {
  const collections = await crm()
  const body = await readBody(request)
  const rows = Array.isArray(body.rows) ? body.rows : []
  if (!rows.length) throw new CrmError('The sheet has no rows to import.')
  if (rows.length > MAX_IMPORT_ROWS) throw new CrmError(`Import at most ${MAX_IMPORT_ROWS} rows at a time.`)
  const name = String(body.name || '').trim().slice(0, 120)
  if (!name) throw new CrmError('Give this data set a name.')
  const users = await assignableUsers(collections, body.userIds)

  const datasetId = randomUUID()
  const candidates = rows.map((row) => newLead({ ...row, priority: undefined, value: undefined }, { datasetId }))
  const skipDuplicates = body.skipDuplicates !== false

  // Same phone = same person; fall back to email only when there is no phone.
  const keyOf = (l) => (l.phoneKey ? `p:${l.phoneKey}` : l.email ? `e:${l.email}` : null)
  const updateExisting = body.updateExisting !== false
  // The lead each key belongs to: one already stored, or an earlier row of this sheet.
  const seen = new Map()
  if (skipDuplicates) {
    const existing = await collections.leads
      .find(
        {
          $or: [
            { phoneKey: { $in: candidates.map((l) => l.phoneKey).filter(Boolean) } },
            { email: { $in: candidates.filter((l) => !l.phoneKey && l.email).map((l) => l.email) } },
          ],
        },
        { projection: { _id: 0 } },
      )
      .toArray()
    // Only leads the admin brought in take sheet details; a number a customer
    // typed in themselves must not receive our campaign data.
    const ours = new Set(
      (
        await collections.activities
          .find({ leadId: { $in: existing.map((l) => l.id) }, type: 'created', userRole: 'admin' }, { projection: { leadId: 1 } })
          .toArray()
      ).map((a) => a.leadId),
    )
    for (const l of existing) {
      const entry = { lead: l, mergeable: ours.has(l.id) }
      for (const key of [l.phoneKey && `p:${l.phoneKey}`, l.email && `e:${l.email}`]) {
        if (key && !seen.get(key)?.mergeable) seen.set(key, entry)
      }
    }
  }

  const leads = []
  const changes = new Map()
  let duplicates = 0
  let invalid = 0
  for (const [index, lead] of candidates.entries()) {
    if (!hasContact(lead)) {
      invalid++
      continue
    }
    const key = keyOf(lead)
    if (skipDuplicates && key) {
      const match = seen.get(key)
      if (match) {
        duplicates++
        const set = updateExisting && match.mergeable && mergeDetails(match.lead, rows[index], name)
        if (set) {
          Object.assign(match.lead, set)
          // Rows of this sheet are inserted whole below; stored leads need an update.
          if (match.lead.datasetId !== datasetId) changes.set(match.lead.id, { ...changes.get(match.lead.id), ...set })
        }
        continue
      }
      seen.set(key, { lead, mergeable: true })
    }
    leads.push(lead)
  }

  if (changes.size) {
    const now = new Date()
    await collections.leads.bulkWrite(
      [...changes].map(([id, set]) => ({ updateOne: { filter: { id }, update: { $set: { ...set, updatedAt: now } } } })),
    )
    await collections.activities.insertMany(
      [...changes.keys()].map((id) => activity(id, ADMIN_ACTOR, 'edit', { text: `New details added from “${name}”` })),
    )
  }

  if (leads.length) {
    await collections.datasets.insertOne({
      id: datasetId,
      name,
      fileName: String(body.fileName || '').slice(0, 200),
      imported: leads.length,
      duplicates,
      invalid,
      createdAt: new Date(),
    })
    await collections.leads.insertMany(leads.map((l) => ({ ...l })))
    await collections.activities.insertMany(
      leads.map((l) => activity(l.id, ADMIN_ACTOR, 'created', { text: `Imported from “${name}”` })),
    )
    await assignLeads(collections, leads.map((l) => l.id), users, ADMIN_ACTOR)
  }

  return json({ datasetId: leads.length ? datasetId : null, imported: leads.length, duplicates, invalid, updated: changes.size })
})

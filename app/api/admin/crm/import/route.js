import { randomUUID } from 'crypto'
import { crm } from '@/lib/crm/db'
import { handle, json, readBody } from '@/lib/crm/http'
import { CrmError, activity, assignLeads, hasContact, newLead } from '@/lib/crm/leads'
import { ADMIN_ACTOR } from '@/lib/crm/admin'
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
  const seen = new Set()
  if (skipDuplicates) {
    const existing = await collections.leads
      .find(
        {
          $or: [
            { phoneKey: { $in: candidates.map((l) => l.phoneKey).filter(Boolean) } },
            { email: { $in: candidates.filter((l) => !l.phoneKey && l.email).map((l) => l.email) } },
          ],
        },
        { projection: { phoneKey: 1, email: 1 } },
      )
      .toArray()
    for (const l of existing) {
      if (l.phoneKey) seen.add(`p:${l.phoneKey}`)
      if (l.email) seen.add(`e:${l.email}`)
    }
  }

  const leads = []
  let duplicates = 0
  let invalid = 0
  for (const lead of candidates) {
    if (!hasContact(lead)) {
      invalid++
      continue
    }
    const key = keyOf(lead)
    if (skipDuplicates && key) {
      if (seen.has(key)) {
        duplicates++
        continue
      }
      seen.add(key)
    }
    leads.push(lead)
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

  return json({ datasetId: leads.length ? datasetId : null, imported: leads.length, duplicates, invalid })
})

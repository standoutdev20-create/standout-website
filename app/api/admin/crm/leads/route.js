import { crm } from '@/lib/crm/db'
import { handle, json, query, readBody } from '@/lib/crm/http'
import { presentLead } from '@/lib/crm/attribution'
import { CrmError, activity, assignLeads, hasContact, leadFilter, listLeads, newLead } from '@/lib/crm/leads'
import { ADMIN_ACTOR, decorate } from '@/lib/crm/admin'
import { assignableUsers } from '@/lib/crm/users'

export const GET = handle(async (request) => {
  const collections = await crm()
  const params = query(request)
  const result = await listLeads(collections, leadFilter(params), params)
  return json({ ...result, items: await decorate(collections, result.items.map(presentLead)) })
})

export const POST = handle(async (request) => {
  const collections = await crm()
  const body = await readBody(request)
  const lead = newLead(body)
  if (!hasContact(lead)) throw new CrmError('A lead needs a name, phone or email.')
  if (lead.phoneKey && !body.allowDuplicate) {
    const existing = await collections.leads.findOne({ phoneKey: lead.phoneKey })
    if (existing) throw new CrmError(`A lead with this phone number already exists (${existing.name || existing.phone}).`, 409)
  }
  const users = await assignableUsers(collections, body.assignedTo ? [body.assignedTo] : [])
  await collections.leads.insertOne({ ...lead })
  await collections.activities.insertOne(activity(lead.id, ADMIN_ACTOR, 'created', { text: 'Lead added by admin' }))
  await assignLeads(collections, [lead.id], users, ADMIN_ACTOR)
  return json({ lead }, 201)
})

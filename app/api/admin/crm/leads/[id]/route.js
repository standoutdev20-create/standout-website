import { crm } from '@/lib/crm/db'
import { handle, json, readBody } from '@/lib/crm/http'
import { CrmError, assignLeads, updateLead } from '@/lib/crm/leads'
import { ADMIN_ACTOR, decorate } from '@/lib/crm/admin'
import { assignableUsers } from '@/lib/crm/users'

async function load(id) {
  const collections = await crm()
  const lead = await collections.leads.findOne({ id }, { projection: { _id: 0 } })
  if (!lead) throw new CrmError('Lead not found.', 404)
  return { collections, lead }
}

async function detail(collections, id) {
  const [lead, activities] = await Promise.all([
    collections.leads.findOne({ id }, { projection: { _id: 0 } }),
    collections.activities.find({ leadId: id }, { projection: { _id: 0 } }).sort({ at: -1 }).limit(300).toArray(),
  ])
  const [decorated] = await decorate(collections, [lead])
  return json({ lead: decorated, activities })
}

export const GET = handle(async (_request, { id }) => {
  const { collections } = await load(id)
  return detail(collections, id)
})

export const PATCH = handle(async (request, { id }) => {
  const { collections, lead } = await load(id)
  const body = await readBody(request)
  if (body.assignedTo !== undefined) {
    const users = await assignableUsers(collections, body.assignedTo ? [body.assignedTo] : [])
    await assignLeads(collections, [id], users, ADMIN_ACTOR)
    if (Object.keys(body).length === 1) return detail(collections, id)
  }
  const fresh = await collections.leads.findOne({ id }, { projection: { _id: 0 } })
  await updateLead(collections, fresh || lead, body, ADMIN_ACTOR)
  return detail(collections, id)
})

export const DELETE = handle(async (_request, { id }) => {
  const { collections } = await load(id)
  await collections.leads.deleteOne({ id })
  await collections.activities.deleteMany({ leadId: id })
  return json({ success: true })
})

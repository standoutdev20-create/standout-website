import { json, query, readBody } from '@/lib/crm/http'
import { CrmError, activity, hasContact, leadFilter, listLeads, newLead } from '@/lib/crm/leads'
import { withMobileUser } from '@/lib/crm/mobileAuth'

export const GET = withMobileUser(async (request, { user, collections }) => {
  const params = query(request)
  // assignedTo is applied last so no query param can widen the scope.
  const filter = { ...leadFilter(params), assignedTo: user.id }
  return json(await listLeads(collections, filter, params))
})

export const POST = withMobileUser(async (request, { user, collections }) => {
  const now = new Date()
  const lead = newLead(await readBody(request), { assignedTo: user.id, assignedAt: now })
  if (!hasContact(lead)) throw new CrmError('A lead needs a name, phone or email.')
  if (lead.phoneKey && (await collections.leads.findOne({ phoneKey: lead.phoneKey, assignedTo: user.id }))) {
    throw new CrmError('You already have a lead with this phone number.', 409)
  }
  await collections.leads.insertOne({ ...lead })
  await collections.activities.insertOne(activity(lead.id, user, 'created', { text: `Lead added by ${user.name}` }))
  return json({ lead }, 201)
})

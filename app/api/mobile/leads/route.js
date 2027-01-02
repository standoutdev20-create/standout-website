import { json, query, readBody } from '@/lib/crm/http'
import { presentLead } from '@/lib/crm/attribution'
import { CrmError, activity, hasContact, leadFilter, listLeads, newLead } from '@/lib/crm/leads'
import { leadScope, withMemberNames, withMobileUser } from '@/lib/crm/mobileAuth'

export const GET = withMobileUser(async (request, { user, collections }) => {
  const params = query(request)
  const filter = leadFilter(params)
  if (params.active === '1' && !params.status) filter.status = { $nin: ['won', 'lost'] }
  // A customer can narrow to one team member, or to the leads nobody has yet.
  if (user.role === 'customer' && params.member) filter.memberId = params.member === 'none' ? null : String(params.member)
  // The scope is applied last so no query param can widen it.
  const result = await listLeads(collections, { ...filter, ...leadScope(user) }, params)
  return json({ ...result, items: await withMemberNames(collections, user, result.items.map(presentLead)) })
})

export const POST = withMobileUser(async (request, { user, collections }) => {
  const now = new Date()
  const scope = leadScope(user)
  const lead = newLead(await readBody(request), { ...scope, assignedAt: now })
  if (!hasContact(lead)) throw new CrmError('A lead needs a name, phone or email.')
  if (lead.phoneKey && (await collections.leads.findOne({ phoneKey: lead.phoneKey, assignedTo: scope.assignedTo }))) {
    throw new CrmError(user.role === 'member' ? 'Your team already has a lead with this phone number.' : 'You already have a lead with this phone number.', 409)
  }
  await collections.leads.insertOne({ ...lead })
  await collections.activities.insertOne(activity(lead.id, user, 'created', { text: `Lead added by ${user.name}` }))
  return json({ lead: presentLead(lead) }, 201)
})

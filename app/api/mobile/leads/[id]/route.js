import { json, readBody } from '@/lib/crm/http'
import { presentLead } from '@/lib/crm/attribution'
import { updateLead } from '@/lib/crm/leads'
import { ownLead, visibleActivities, withMemberNames, withMobileUser } from '@/lib/crm/mobileAuth'

export const GET = withMobileUser(async (_request, { user, collections, params }) => {
  const lead = await ownLead(collections, user, params.id)
  const [named] = await withMemberNames(collections, user, [presentLead(lead)])
  return json({ lead: named, activities: await visibleActivities(collections, user, lead.id) })
})

export const PATCH = withMobileUser(async (request, { user, collections, params }) => {
  const lead = await ownLead(collections, user, params.id)
  const updated = await updateLead(collections, lead, await readBody(request), user)
  const [named] = await withMemberNames(collections, user, [presentLead(updated)])
  return json({ lead: named, activities: await visibleActivities(collections, user, lead.id) })
})

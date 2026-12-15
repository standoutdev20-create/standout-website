import { json, readBody } from '@/lib/crm/http'
import { updateLead } from '@/lib/crm/leads'
import { ownLead, visibleActivities, withMobileUser } from '@/lib/crm/mobileAuth'

export const GET = withMobileUser(async (_request, { user, collections, params }) => {
  const lead = await ownLead(collections, user, params.id)
  return json({ lead, activities: await visibleActivities(collections, user, lead.id) })
})

export const PATCH = withMobileUser(async (request, { user, collections, params }) => {
  const lead = await ownLead(collections, user, params.id)
  const updated = await updateLead(collections, lead, await readBody(request), user)
  return json({ lead: updated, activities: await visibleActivities(collections, user, lead.id) })
})

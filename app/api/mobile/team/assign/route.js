import { json, readBody } from '@/lib/crm/http'
import { withCustomer } from '@/lib/crm/mobileAuth'
import { delegateLeads } from '@/lib/crm/team'

export const POST = withCustomer(async (request, { user, collections }) => {
  const body = await readBody(request)
  return json({ updated: await delegateLeads(collections, user, body.leadIds, body.memberIds) })
})

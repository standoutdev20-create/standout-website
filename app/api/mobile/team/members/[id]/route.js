import { json, readBody } from '@/lib/crm/http'
import { withCustomer } from '@/lib/crm/mobileAuth'
import { removeMember, updateMember } from '@/lib/crm/team'

export const PATCH = withCustomer(async (request, { user, collections, params }) => {
  return json({ member: await updateMember(collections, user, params.id, await readBody(request)) })
})

export const DELETE = withCustomer(async (_request, { user, collections, params }) => {
  await removeMember(collections, user, params.id)
  return json({ success: true })
})

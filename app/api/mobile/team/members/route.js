import { json, readBody } from '@/lib/crm/http'
import { withCustomer } from '@/lib/crm/mobileAuth'
import { addMember } from '@/lib/crm/team'

export const POST = withCustomer(async (request, { user, collections }) => {
  return json({ member: await addMember(collections, user, await readBody(request)) }, 201)
})

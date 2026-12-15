import { crm } from '@/lib/crm/db'
import { handle, json, readBody } from '@/lib/crm/http'
import { assignLeads } from '@/lib/crm/leads'
import { ADMIN_ACTOR } from '@/lib/crm/admin'
import { selectedIds } from '@/lib/crm/selection'
import { assignableUsers } from '@/lib/crm/users'

// userIds: [] unassigns, one id assigns everything, several split the leads evenly.
export const POST = handle(async (request) => {
  const collections = await crm()
  const body = await readBody(request)
  const users = await assignableUsers(collections, body.userIds)
  const ids = await selectedIds(collections, body)
  return json({ updated: await assignLeads(collections, ids, users, ADMIN_ACTOR) })
})

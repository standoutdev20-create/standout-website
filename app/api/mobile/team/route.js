import { json, readBody } from '@/lib/crm/http'
import { withCustomer } from '@/lib/crm/mobileAuth'
import { createTeam, monthlyGrowth, renameTeam, teamOverview } from '@/lib/crm/team'

export const GET = withCustomer(async (_request, { user, collections }) => {
  const [overview, months] = await Promise.all([teamOverview(collections, user.id), monthlyGrowth(collections, user.id)])
  return json({ ...overview, months })
})

export const POST = withCustomer(async (request, { user, collections }) => {
  return json({ team: await createTeam(collections, user, await readBody(request)) }, 201)
})

export const PATCH = withCustomer(async (request, { user, collections }) => {
  await renameTeam(collections, user, await readBody(request))
  return json({ success: true })
})

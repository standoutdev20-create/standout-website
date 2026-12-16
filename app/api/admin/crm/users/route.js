import { crm } from '@/lib/crm/db'
import { handle, json, readBody } from '@/lib/crm/http'
import { teamOverview } from '@/lib/crm/team'
import { createUser, publicUser } from '@/lib/crm/users'

export const GET = handle(async () => {
  const collections = await crm()
  const { users, leads, teams } = collections
  // Team members are listed under their company, not as assignable accounts.
  const [people, counts, owners] = await Promise.all([
    users.find({ role: { $ne: 'member' } }).sort({ name: 1 }).toArray(),
    leads.aggregate([{ $group: { _id: '$assignedTo', count: { $sum: 1 } } }]).toArray(),
    teams.distinct('ownerId'),
  ])
  const overviews = new Map(await Promise.all(owners.map(async (id) => [id, await teamOverview(collections, id)])))
  const byUser = new Map(counts.map((c) => [c._id, c.count]))
  return json({ users: people.map((u) => ({ ...publicUser(u), leadCount: byUser.get(u.id) || 0, team: overviews.get(u.id) || null })) })
})

export const POST = handle(async (request) => {
  const collections = await crm()
  return json({ user: await createUser(collections, await readBody(request)) }, 201)
})

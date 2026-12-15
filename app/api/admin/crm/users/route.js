import { crm } from '@/lib/crm/db'
import { handle, json, readBody } from '@/lib/crm/http'
import { createUser, publicUser } from '@/lib/crm/users'

export const GET = handle(async () => {
  const { users, leads } = await crm()
  const [people, counts] = await Promise.all([
    users.find({}).sort({ name: 1 }).toArray(),
    leads.aggregate([{ $group: { _id: '$assignedTo', count: { $sum: 1 } } }]).toArray(),
  ])
  const byUser = new Map(counts.map((c) => [c._id, c.count]))
  return json({ users: people.map((u) => ({ ...publicUser(u), leadCount: byUser.get(u.id) || 0 })) })
})

export const POST = handle(async (request) => {
  const collections = await crm()
  return json({ user: await createUser(collections, await readBody(request)) }, 201)
})

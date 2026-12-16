import { crm } from '@/lib/crm/db'
import { handle, json, readBody } from '@/lib/crm/http'
import { CrmError, assignLeads } from '@/lib/crm/leads'
import { ADMIN_ACTOR } from '@/lib/crm/admin'
import { hashPassword, publicUser } from '@/lib/crm/users'

export const PATCH = handle(async (request, { id }) => {
  const { users } = await crm()
  const user = await users.findOne({ id })
  if (!user) throw new CrmError('Account not found.', 404)

  const body = await readBody(request)
  const set = {}
  if (body.name !== undefined) {
    set.name = String(body.name).trim().slice(0, 120)
    if (!set.name) throw new CrmError('Name is required.')
  }
  if (body.phone !== undefined) set.phone = String(body.phone).trim().slice(0, 40)
  if (body.company !== undefined) set.company = String(body.company).trim().slice(0, 160)
  if (body.active !== undefined) set.active = Boolean(body.active)
  const update = { $set: set }
  if (body.password) {
    set.passwordHash = await hashPassword(body.password)
    update.$inc = { tokenVersion: 1 } // signs their devices out
  }
  await users.updateOne({ id }, update)
  return json({ user: publicUser({ ...user, ...set }) })
})

export const DELETE = handle(async (_request, { id }) => {
  const collections = await crm()
  const user = await collections.users.findOne({ id })
  if (!user) throw new CrmError('Account not found.', 404)
  const owned = await collections.leads.find({ assignedTo: id }, { projection: { id: 1 } }).toArray()
  await assignLeads(collections, owned.map((l) => l.id), [], ADMIN_ACTOR)
  if (user.role === 'customer') {
    // Their team goes with them.
    await collections.users.deleteMany({ role: 'member', ownerId: id })
    await collections.teams.deleteOne({ ownerId: id })
  }
  if (user.role === 'member') await collections.leads.updateMany({ memberId: id }, { $set: { memberId: null } })
  await collections.users.deleteOne({ id })
  return json({ unassigned: owned.length })
})

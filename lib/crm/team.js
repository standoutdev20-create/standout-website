// Teams that a customer builds inside the mobile app: the team itself, its
// members' logins, handing leads to them, and the numbers shown about them.
import { randomInt } from 'crypto'
import { CLOSED_STATUSES } from './constants'
import { CrmError, activity } from './leads'
import { hashPassword, insertUser, publicUser } from './users'

// No 0/O or 1/I/L, so a code read out over the phone is typed correctly.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
const newCode = () => Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')

export const normalizeCode = (value) => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '')

const TIME_ZONE = 'Asia/Kolkata'
const INTERACTION_TYPES = ['call', 'whatsapp', 'sms', 'email', 'meeting', 'note']

const publicTeam = (team) => ({ id: team.id, name: team.name, code: team.code, createdAt: team.createdAt })

function teamName(value) {
  const name = String(value || '').trim().slice(0, 120)
  if (!name) throw new CrmError('Enter your organisation or brand name.')
  return name
}

export async function createTeam(collections, owner, input) {
  const name = teamName(input.name)
  for (let attempt = 0; attempt < 6; attempt++) {
    const team = { id: owner.id, ownerId: owner.id, name, code: newCode(), createdAt: new Date() }
    try {
      await collections.teams.insertOne({ ...team })
      return publicTeam(team)
    } catch (error) {
      if (error?.code !== 11000) throw error
      if (await collections.teams.findOne({ ownerId: owner.id })) throw new CrmError('You already have a team.', 409)
      // Otherwise the code was taken: draw another.
    }
  }
  throw new Error('Could not generate a unique team code')
}

export async function renameTeam(collections, owner, input) {
  const name = teamName(input.name)
  const result = await collections.teams.updateOne({ ownerId: owner.id }, { $set: { name } })
  if (!result.matchedCount) throw new CrmError('Create your team first.', 404)
}

const count = (condition) => ({ $sum: { $cond: [condition, 1, 0] } })

function statsGroup(id, now) {
  const won = { $eq: ['$status', 'won'] }
  const open = { $not: [{ $in: ['$status', CLOSED_STATUSES] }] }
  return {
    $group: {
      _id: id,
      total: { $sum: 1 },
      won: count(won),
      lost: count({ $eq: ['$status', 'lost'] }),
      untouched: count({ $eq: ['$status', 'new'] }),
      open: count(open),
      overdue: count({ $and: [{ $eq: [{ $type: '$nextFollowUpAt' }, 'date'] }, { $lt: ['$nextFollowUpAt', now] }] }),
      wonValue: { $sum: { $cond: [won, { $ifNull: ['$value', 0] }, 0] } },
      openValue: { $sum: { $cond: [open, { $ifNull: ['$value', 0] }, 0] } },
    },
  }
}

const EMPTY = { total: 0, won: 0, lost: 0, untouched: 0, open: 0, overdue: 0, wonValue: 0, openValue: 0 }

/** The customer's team with every member and what each is doing. Also feeds the admin panel. */
export async function teamOverview(collections, ownerId) {
  const team = await collections.teams.findOne({ ownerId })
  if (!team) return { team: null, members: [], owner: EMPTY, totals: EMPTY }
  const now = new Date()
  const people = await collections.users.find({ ownerId, role: 'member' }).sort({ name: 1 }).toArray()
  const ids = people.map((u) => u.id)
  const [byMember, [totals], activity7] = await Promise.all([
    collections.leads.aggregate([{ $match: { assignedTo: ownerId } }, statsGroup({ $ifNull: ['$memberId', null] }, now)]).toArray(),
    collections.leads.aggregate([{ $match: { assignedTo: ownerId } }, statsGroup(null, now)]).toArray(),
    collections.activities
      .aggregate([
        { $match: { userId: { $in: [...ids, ownerId] }, at: { $gte: new Date(now.getTime() - 7 * 86400000) }, type: { $in: INTERACTION_TYPES } } },
        { $group: { _id: '$userId', count: { $sum: 1 } } },
      ])
      .toArray(),
  ])
  const stats = new Map(byMember.map(({ _id, ...s }) => [_id, s]))
  const recent = new Map(activity7.map((a) => [a._id, a.count]))
  const clean = ({ _id, ...s }) => s
  return {
    team: publicTeam(team),
    members: people.map((u) => ({ ...publicUser(u), ...(stats.get(u.id) || EMPTY), activities7d: recent.get(u.id) || 0 })),
    owner: { ...(stats.get(null) || EMPTY), activities7d: recent.get(ownerId) || 0 },
    totals: totals ? clean(totals) : EMPTY,
  }
}

/** Leads received and won in each of the last six calendar months, oldest first. */
export async function monthlyGrowth(collections, ownerId) {
  const now = new Date()
  const key = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit' })
  const [year, month] = key.format(now).split('-').map(Number)
  const months = Array.from({ length: 6 }, (_, i) => {
    const date = new Date(Date.UTC(year, month - 6 + i, 15))
    return { month: key.format(date), label: date.toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' }), received: 0, won: 0 }
  })
  const byMonth = (date) => [{ $group: { _id: { $dateToString: { date, format: '%Y-%m', timezone: TIME_ZONE } }, count: { $sum: 1 } } }]
  const [result] = await collections.leads
    .aggregate([
      { $match: { assignedTo: ownerId } },
      {
        $facet: {
          received: byMonth({ $ifNull: ['$assignedAt', '$createdAt'] }),
          // Leads won before wonAt existed fall back to their last update.
          won: [{ $match: { status: 'won' } }, ...byMonth({ $ifNull: ['$wonAt', '$updatedAt'] })],
        },
      },
    ])
    .toArray()
  for (const field of ['received', 'won']) {
    for (const row of result[field]) {
      const bucket = months.find((m) => m.month === row._id)
      if (bucket) bucket[field] = row.count
    }
  }
  return months
}

async function requireTeam(collections, owner) {
  if (!(await collections.teams.findOne({ ownerId: owner.id }))) throw new CrmError('Create your team first.', 404)
}

export async function addMember(collections, owner, input) {
  await requireTeam(collections, owner)
  return insertUser(collections, input, 'member', { ownerId: owner.id })
}

async function ownMember(collections, owner, id) {
  const member = await collections.users.findOne({ id: String(id), role: 'member', ownerId: owner.id })
  if (!member) throw new CrmError('This person is no longer in your team.', 404)
  return member
}

export async function updateMember(collections, owner, id, input) {
  const member = await ownMember(collections, owner, id)
  const set = {}
  if (input.name !== undefined) {
    set.name = String(input.name).trim().slice(0, 120)
    if (!set.name) throw new CrmError('Name is required.')
  }
  if (input.phone !== undefined) set.phone = String(input.phone).trim().slice(0, 40)
  if (input.active !== undefined) set.active = Boolean(input.active)
  const update = { $set: set }
  if (input.password) {
    set.passwordHash = await hashPassword(input.password)
    update.$inc = { tokenVersion: 1 } // signs their devices out
  }
  if (Object.keys(set).length) await collections.users.updateOne({ id: member.id }, update)
  return publicUser({ ...member, ...set })
}

/** Removes the login; their leads go back to the customer with history intact. */
export async function removeMember(collections, owner, id) {
  const member = await ownMember(collections, owner, id)
  await collections.users.deleteOne({ id: member.id })
  await collections.leads.updateMany({ memberId: member.id }, { $set: { memberId: null, updatedAt: new Date() } })
}

/**
 * Hands the customer's leads to team members in turn. No members = take the
 * leads back. Ids that are not this customer's leads are ignored.
 */
export async function delegateLeads(collections, owner, leadIds, memberIds) {
  if (!Array.isArray(leadIds) || !leadIds.length) throw new CrmError('Select at least one lead.')
  if (!Array.isArray(memberIds)) throw new CrmError('Choose who gets these leads.')
  const unique = [...new Set(memberIds.map(String))]
  const found = await collections.users.find({ id: { $in: unique }, role: 'member', ownerId: owner.id, active: true }).toArray()
  if (found.length !== unique.length) throw new CrmError('That person is disabled or no longer in your team.')
  const members = unique.map((id) => found.find((u) => u.id === id))

  const leads = await collections.leads
    .find({ id: { $in: leadIds.map(String) }, assignedTo: owner.id }, { projection: { id: 1, memberId: 1 } })
    .toArray()
  const ops = []
  const log = []
  leads.forEach((lead, i) => {
    const member = members.length ? members[i % members.length] : null
    const to = member?.id ?? null
    if (to === (lead.memberId ?? null)) return
    ops.push({
      updateOne: {
        // Matching on assignedTo again: the admin may have moved the lead meanwhile.
        filter: { id: lead.id, assignedTo: owner.id },
        update: { $set: { memberId: to, updatedAt: new Date() } },
      },
    })
    log.push(activity(lead.id, owner, 'delegated', { text: member ? `Assigned to ${member.name}` : `Taken back by ${owner.name}` }))
  })
  if (ops.length) {
    await collections.leads.bulkWrite(ops, { ordered: false })
    await collections.activities.insertMany(log)
  }
  return ops.length
}

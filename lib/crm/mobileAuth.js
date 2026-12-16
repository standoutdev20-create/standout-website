import { createHash } from 'crypto'
import { SignJWT, jwtVerify } from 'jose'
import { crm } from './db'
import { CrmError } from './leads'
import { handle } from './http'
import { publicUser } from './users'

// Mobile tokens are signed with a key derived from SESSION_SECRET, never the
// secret itself, so an app token can't be replayed as an admin session cookie.
function mobileKey() {
  const secret = process.env.SESSION_SECRET
  if (!secret) throw new Error('SESSION_SECRET is not set — add it to .env')
  return createHash('sha256').update(`mobile:${secret}`).digest()
}

export function createMobileToken(user) {
  return new SignJWT({ sub: user.id, v: user.tokenVersion || 0 })
    .setProtectedHeader({ alg: 'HS256' })
    .setAudience('standout-mobile')
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(mobileKey())
}

async function mobileUser(request) {
  const header = request.headers.get('authorization') || ''
  if (!header.startsWith('Bearer ')) return null
  let payload
  try {
    ;({ payload } = await jwtVerify(header.slice(7), mobileKey(), { audience: 'standout-mobile' }))
  } catch {
    return null
  }
  const collections = await crm()
  const user = await collections.users.findOne({ id: payload.sub, active: true })
  // tokenVersion moves on password change, which signs out other devices.
  if (!user || (user.tokenVersion || 0) !== payload.v) return null
  let team = null
  if (user.role === 'member') {
    // A team member's access lasts only as long as their company's does.
    const owner = await collections.users.findOne({ id: user.ownerId, role: 'customer', active: true })
    team = owner && (await collections.teams.findOne({ ownerId: owner.id }))
    if (!team) return null
  }
  return { user, team, collections }
}

/** The leads this account may read and work on. */
export const leadScope = (user) =>
  user.role === 'member' ? { assignedTo: user.ownerId, memberId: user.id } : { assignedTo: user.id }

/** The account as the app sees it. */
export const sessionUser = (user, team) => ({ ...publicUser(user), ...(team ? { teamName: team.name } : {}) })

/** Customers see who in their team holds each lead. */
export async function withMemberNames(collections, user, leads) {
  if (user.role !== 'customer') return leads
  const ids = [...new Set(leads.map((l) => l.memberId).filter(Boolean))]
  if (!ids.length) return leads
  const members = await collections.users.find({ id: { $in: ids }, ownerId: user.id }).toArray()
  const names = new Map(members.map((u) => [u.id, u.name]))
  return leads.map((l) => (names.has(l.memberId) ? { ...l, memberName: names.get(l.memberId) } : l))
}

/** Like withMobileUser, for actions only a customer may take. */
export function withCustomer(fn) {
  return withMobileUser((request, session) => {
    if (session.user.role !== 'customer') throw new CrmError('Only the team owner can do this.', 403)
    return fn(request, session)
  })
}

/** Route wrapper: 401 unless a live employee/customer account made the request. */
export function withMobileUser(fn) {
  return handle(async (request, params) => {
    const session = await mobileUser(request)
    if (!session) throw new CrmError('Please sign in again.', 401)
    return fn(request, { ...session, params })
  })
}

/** A lead only if it is assigned to this user — otherwise indistinguishable from missing. */
export async function ownLead(collections, user, id) {
  const lead = await collections.leads.findOne({ id, ...leadScope(user) }, { projection: { _id: 0 } })
  if (!lead) throw new CrmError('This lead is no longer assigned to you.', 404)
  return lead
}

/**
 * Timeline as this user may see it. StandoutDev employees see StandoutDev's
 * history; a customer and their team see each other's entries and the admin's,
 * never another organisation's notes.
 */
export function visibleActivities(collections, user, leadId) {
  const who =
    user.role === 'employee'
      ? { userRole: { $in: ['admin', 'employee'] } }
      : user.role === 'member'
        ? { $or: [{ orgId: user.ownerId }, { userId: user.ownerId }, { userRole: 'admin' }] }
        : { $or: [{ userId: user.id }, { orgId: user.id }, { userRole: 'admin' }] }
  return collections.activities
    .find({ leadId, type: { $ne: 'assigned' }, ...who }, { projection: { _id: 0 } })
    .sort({ at: -1 })
    .limit(200)
    .toArray()
}

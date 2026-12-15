import { createHash } from 'crypto'
import { SignJWT, jwtVerify } from 'jose'
import { crm } from './db'
import { CrmError } from './leads'
import { handle } from './http'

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
  return { user, collections }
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
  const lead = await collections.leads.findOne({ id, assignedTo: user.id }, { projection: { _id: 0 } })
  if (!lead) throw new CrmError('This lead is no longer assigned to you.', 404)
  return lead
}

/**
 * Timeline as this user may see it. Employees see the team's history; customers
 * see only their own entries and the admin's, never another account's notes.
 */
export function visibleActivities(collections, user, leadId) {
  const who =
    user.role === 'employee'
      ? { userRole: { $in: ['admin', 'employee'] } }
      : { $or: [{ userId: user.id }, { userRole: 'admin' }] }
  return collections.activities
    .find({ leadId, type: { $ne: 'assigned' }, ...who }, { projection: { _id: 0 } })
    .sort({ at: -1 })
    .limit(200)
    .toArray()
}

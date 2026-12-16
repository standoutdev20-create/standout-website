import bcrypt from 'bcryptjs'
import { crm } from '@/lib/crm/db'
import { handle, json, readBody } from '@/lib/crm/http'
import { CrmError } from '@/lib/crm/leads'
import { createMobileToken, sessionUser } from '@/lib/crm/mobileAuth'
import { normalizeCode } from '@/lib/crm/team'
import { checkRateLimit, clientIp, recordHit, resetHits } from '@/lib/rateLimit'

const LIMIT = { limit: 8, windowMs: 15 * 60 * 1000 }

export const POST = handle(async (request) => {
  const body = await readBody(request)
  const email = String(body.email || '').trim().toLowerCase()
  const password = String(body.password || '')
  const role = body.role === 'customer' ? 'customer' : 'employee'
  const teamCode = role === 'employee' ? normalizeCode(body.teamCode) : ''
  if (!email || !password) throw new CrmError('Email and password are required.')

  const key = `mobile-login:${clientIp(request)}:${email}`
  if (!checkRateLimit(key, LIMIT).allowed) throw new CrmError('Too many attempts. Try again in a few minutes.', 429)

  const { users, teams } = await crm()
  // The employee tab serves both StandoutDev staff (no code) and customers' team members (code).
  const user = await users.findOne({ email, role: role === 'customer' ? 'customer' : { $in: ['employee', 'member'] } })
  const refuse = (message) => {
    recordHit(key, LIMIT)
    throw new CrmError(message, 401)
  }
  if (!user || !user.active || !(await bcrypt.compare(password, user.passwordHash))) {
    refuse(teamCode ? 'Invalid email, password or team code.' : `Invalid email or password for the ${role} login.`)
  }

  let team = null
  if (user.role === 'member') {
    if (!teamCode) refuse('Enter the team code your company gave you.')
    team = await teams.findOne({ ownerId: user.ownerId, code: teamCode })
    if (!team || !(await users.findOne({ id: user.ownerId, role: 'customer', active: true }))) {
      refuse('Invalid email, password or team code.')
    }
  } else if (teamCode) {
    refuse('This account does not use a team code. Clear it and sign in again.')
  }

  resetHits(key)
  await users.updateOne({ id: user.id }, { $set: { lastLoginAt: new Date() } })
  return json({ token: await createMobileToken(user), user: sessionUser(user, team) })
})

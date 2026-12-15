import bcrypt from 'bcryptjs'
import { crm } from '@/lib/crm/db'
import { handle, json, readBody } from '@/lib/crm/http'
import { CrmError } from '@/lib/crm/leads'
import { createMobileToken } from '@/lib/crm/mobileAuth'
import { publicUser } from '@/lib/crm/users'
import { checkRateLimit, clientIp, recordHit, resetHits } from '@/lib/rateLimit'

const LIMIT = { limit: 8, windowMs: 15 * 60 * 1000 }

export const POST = handle(async (request) => {
  const body = await readBody(request)
  const email = String(body.email || '').trim().toLowerCase()
  const password = String(body.password || '')
  const role = body.role === 'customer' ? 'customer' : 'employee'
  if (!email || !password) throw new CrmError('Email and password are required.')

  const key = `mobile-login:${clientIp(request)}:${email}`
  if (!checkRateLimit(key, LIMIT).allowed) throw new CrmError('Too many attempts. Try again in a few minutes.', 429)

  const { users } = await crm()
  const user = await users.findOne({ email, role })
  if (!user || !user.active || !(await bcrypt.compare(password, user.passwordHash))) {
    recordHit(key, LIMIT)
    throw new CrmError(`Invalid email or password for the ${role} login.`, 401)
  }
  resetHits(key)
  await users.updateOne({ id: user.id }, { $set: { lastLoginAt: new Date() } })
  return json({ token: await createMobileToken(user), user: publicUser(user) })
})

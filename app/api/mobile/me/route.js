import bcrypt from 'bcryptjs'
import { json, readBody } from '@/lib/crm/http'
import { CrmError } from '@/lib/crm/leads'
import { createMobileToken, sessionUser, withMobileUser } from '@/lib/crm/mobileAuth'
import { hashPassword } from '@/lib/crm/users'
import { checkRateLimit, recordHit } from '@/lib/rateLimit'

export const GET = withMobileUser(async (_request, { user, team }) => json({ user: sessionUser(user, team) }))

export const PATCH = withMobileUser(async (request, { user, collections }) => {
  const body = await readBody(request)
  const key = `mobile-password:${user.id}`
  const limit = { limit: 5, windowMs: 15 * 60 * 1000 }
  if (!checkRateLimit(key, limit).allowed) throw new CrmError('Too many attempts. Try again later.', 429)
  if (!(await bcrypt.compare(String(body.currentPassword || ''), user.passwordHash))) {
    recordHit(key, limit)
    throw new CrmError('Current password is wrong.')
  }
  const passwordHash = await hashPassword(body.newPassword)
  const tokenVersion = (user.tokenVersion || 0) + 1
  await collections.users.updateOne({ id: user.id }, { $set: { passwordHash, tokenVersion } })
  return json({ token: await createMobileToken({ ...user, tokenVersion }) })
})

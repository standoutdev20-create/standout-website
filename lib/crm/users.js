import { randomUUID } from 'crypto'
import bcrypt from 'bcryptjs'
import { USER_ROLES } from './constants'
import { CrmError } from './leads'

export const publicUser = (u) => ({
  id: u.id,
  role: u.role,
  name: u.name,
  email: u.email,
  phone: u.phone || '',
  company: u.company || '',
  active: u.active,
  createdAt: u.createdAt,
  lastLoginAt: u.lastLoginAt || null,
})

export async function hashPassword(password) {
  const value = String(password || '')
  if (value.length < 8) throw new CrmError('Password must be at least 8 characters.')
  if (value.length > 72) throw new CrmError('Password must be 72 characters or fewer.')
  return bcrypt.hash(value, 12)
}

export async function createUser(collections, input) {
  return insertUser(collections, input, USER_ROLES.find((r) => r.value === input.role)?.value)
}

/** Shared by admin-created accounts and the team members a customer adds. */
export async function insertUser(collections, input, role, extra = {}) {
  const name = String(input.name || '').trim().slice(0, 120)
  const email = String(input.email || '').trim().toLowerCase().slice(0, 160)
  if (!role) throw new CrmError('Choose employee or customer.')
  if (!name) throw new CrmError('Name is required.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new CrmError('Enter a valid email address.')

  const user = {
    id: randomUUID(),
    role,
    name,
    email,
    phone: String(input.phone || '').trim().slice(0, 40),
    company: String(input.company || '').trim().slice(0, 160),
    passwordHash: await hashPassword(input.password),
    active: true,
    tokenVersion: 0,
    createdAt: new Date(),
    ...extra,
  }
  try {
    await collections.users.insertOne(user)
  } catch (error) {
    if (error?.code === 11000) throw new CrmError('An account with this email already exists.', 409)
    throw error
  }
  return publicUser(user)
}

/** Loads the given ids, rejecting unknown or disabled accounts. */
export async function assignableUsers(collections, ids) {
  const unique = [...new Set((Array.isArray(ids) ? ids : []).map(String))]
  if (!unique.length) return []
  // Team members get their leads from their own company, never straight from the admin.
  const users = await collections.users.find({ id: { $in: unique }, active: true, role: { $ne: 'member' } }).toArray()
  if (users.length !== unique.length) throw new CrmError('That account is disabled or no longer exists.')
  return unique.map((id) => users.find((u) => u.id === id))
}

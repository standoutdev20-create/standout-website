import { randomUUID } from 'crypto'
import { campaignExpr, leadDateExpr, parseLeadDate, platformExpr, platformName, platformValues } from './attribution'
import { CLOSED_STATUSES, INTERACTIONS, OUTCOMES, PRIORITIES, STATUSES, labelOf } from './constants'
import { SCOPES, placeExpr } from './location'

export class CrmError extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}

const text = (value, max = 200) => String(value ?? '').trim().slice(0, max)

export function phoneKeyOf(phone) {
  const digits = String(phone || '').replace(/\D/g, '')
  if (digits.length < 6) return ''
  return digits.slice(-10) // so +91 98765 43210 and 9876543210 match
}

/** Validates the contact fields present in `input`; absent keys are left out. */
export function contactFields(input) {
  const out = {}
  if (input.name !== undefined) out.name = text(input.name, 120)
  if (input.phone !== undefined) {
    out.phone = text(input.phone, 40).replace(/[^\d+]/g, '')
    out.phoneKey = phoneKeyOf(out.phone)
  }
  if (input.email !== undefined) out.email = text(input.email, 160).toLowerCase()
  for (const key of ['company', 'city', 'source', 'campaign', 'adSet', 'adName', 'form', 'platform']) {
    if (input[key] !== undefined) out[key] = text(input[key], 160)
  }
  if (input.extra !== undefined) {
    out.extra = (Array.isArray(input.extra) ? input.extra : [])
      .slice(0, 200)
      .map((e) => ({ label: text(e?.label, 120), value: text(e?.value, 2000) }))
      .filter((e) => e.label && e.value)
  }
  return out
}

export function newLead(input, overrides = {}) {
  const now = new Date()
  return {
    id: randomUUID(),
    name: '',
    phone: '',
    phoneKey: '',
    email: '',
    company: '',
    city: '',
    source: '',
    extra: [],
    ...contactFields(input),
    leadDate: parseLeadDate(input.leadDate) || now,
    status: 'new',
    priority: PRIORITIES.some((p) => p.value === input.priority) ? input.priority : 'warm',
    value: parseValue(input.value),
    assignedTo: null,
    assignedAt: null,
    // Set when a customer hands the lead to someone in their team.
    memberId: null,
    nextFollowUpAt: null,
    lastContactedAt: null,
    wonAt: null,
    datasetId: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

export const hasContact = (lead) => Boolean(lead.name || lead.phone || lead.email)

function parseValue(value) {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  if (!Number.isFinite(n) || n < 0) throw new CrmError('Deal value must be a positive number.')
  return Math.min(n, 1e12)
}

function parseDate(value) {
  if (value === null || value === '') return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) throw new CrmError('Invalid follow-up date.')
  return date
}

export function activity(leadId, actor, type, fields = {}) {
  return {
    id: randomUUID(),
    leadId,
    userId: actor.id,
    userName: actor.name,
    userRole: actor.role,
    // The customer organisation the actor belongs to, if any. Scopes who may read the entry.
    orgId: actor.role === 'member' ? actor.ownerId : actor.role === 'customer' ? actor.id : null,
    type,
    outcome: null,
    text: '',
    at: new Date(),
    ...fields,
  }
}

const followUpText = (date) =>
  date.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })

/**
 * The one place a lead changes, for both the admin panel and the mobile app.
 * `input` may carry contact fields, status, priority, value, nextFollowUpAt and
 * an `interaction` ({ type, outcome, note }). Everything lands on the timeline.
 */
export async function updateLead(collections, lead, input, actor) {
  const set = contactFields(input)
  const log = []
  const add = (type, fields) => log.push(activity(lead.id, actor, type, fields))

  if (Object.keys(set).length) {
    if (!hasContact({ ...lead, ...set })) throw new CrmError('A lead needs a name, phone or email.')
    const changed = Object.keys(set).some(
      (k) => k !== 'phoneKey' && JSON.stringify(set[k]) !== JSON.stringify(lead[k]),
    )
    if (changed) add('edit', { text: 'Contact details updated' })
  }

  let status = lead.status
  const interaction = input.interaction
  if (interaction) {
    if (!INTERACTIONS.some((i) => i.value === interaction.type)) throw new CrmError('Unknown interaction type.')
    const outcome = OUTCOMES.some((o) => o.value === interaction.outcome) ? interaction.outcome : null
    const note = text(interaction.note, 2000)
    if (interaction.type === 'note' && !note) throw new CrmError('Write a note first.')
    add(interaction.type, { outcome, text: note })
    if (interaction.type !== 'note') {
      set.lastContactedAt = new Date()
      if (status === 'new' && input.status === undefined) status = 'contacted'
    }
  }

  if (input.status !== undefined) {
    if (!STATUSES.some((s) => s.value === input.status)) throw new CrmError('Unknown status.')
    status = input.status
  }
  if (status !== lead.status) {
    set.status = status
    set.wonAt = status === 'won' ? new Date() : null
    add('status', { text: `${labelOf(STATUSES, lead.status)} → ${labelOf(STATUSES, status)}` })
  }

  if (input.priority !== undefined && input.priority !== lead.priority) {
    if (!PRIORITIES.some((p) => p.value === input.priority)) throw new CrmError('Unknown priority.')
    set.priority = input.priority
    add('edit', { text: `Priority set to ${labelOf(PRIORITIES, input.priority)}` })
  }

  if (input.value !== undefined) {
    const value = parseValue(input.value)
    if (value !== lead.value) {
      set.value = value
      add('edit', { text: value === null ? 'Deal value cleared' : `Deal value set to ₹${value.toLocaleString('en-IN')}` })
    }
  }

  const current = lead.nextFollowUpAt || null
  let followUp = current
  if (input.nextFollowUpAt !== undefined) followUp = parseDate(input.nextFollowUpAt)
  // A closed deal has nothing left to chase.
  if (CLOSED_STATUSES.includes(status)) followUp = null
  if ((followUp?.getTime() ?? null) !== (current?.getTime() ?? null)) {
    set.nextFollowUpAt = followUp
    add('followup', { text: followUp ? `Follow-up set for ${followUpText(followUp)}` : 'Follow-up cleared' })
  }

  if (!Object.keys(set).length && !log.length) return lead

  set.updatedAt = new Date()
  await collections.leads.updateOne({ id: lead.id }, { $set: set })
  if (log.length) await collections.activities.insertMany(log)
  return { ...lead, ...set }
}

/** Assigns leads to users in turn (one user = assign all, several = split evenly). */
export async function assignLeads(collections, leadIds, users, actor) {
  if (!leadIds.length) return 0
  const now = new Date()
  const current = await collections.leads
    .find({ id: { $in: leadIds } }, { projection: { id: 1, assignedTo: 1 } })
    .toArray()
  const byId = new Map(current.map((l) => [l.id, l]))

  const ops = []
  const log = []
  let turn = 0
  for (const id of leadIds) {
    const lead = byId.get(id)
    if (!lead) continue
    const user = users.length ? users[turn++ % users.length] : null
    const to = user?.id ?? null
    if (to === lead.assignedTo) continue
    ops.push({
      updateOne: {
        filter: { id },
        // The new owner starts with a clean follow-up schedule.
        update: { $set: { assignedTo: to, memberId: null, assignedAt: user ? now : null, nextFollowUpAt: null, updatedAt: now } },
      },
    })
    log.push(activity(id, actor, 'assigned', { text: user ? `Assigned to ${user.name}` : 'Unassigned' }))
  }
  if (ops.length) {
    await collections.leads.bulkWrite(ops, { ordered: false })
    await collections.activities.insertMany(log)
  }
  return ops.length
}

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Builds a Mongo filter from query params shared by the list, export and bulk endpoints. */
export function leadFilter(params) {
  const filter = {}
  const { q, status, priority, assigned, dataset, followUp } = params
  if (status) filter.status = String(status)
  if (priority) filter.priority = String(priority)
  if (dataset) filter.datasetId = dataset === 'manual' ? null : String(dataset)
  if (assigned === 'none') filter.assignedTo = null
  else if (assigned) filter.assignedTo = String(assigned)

  if (followUp) {
    // "Today" is the caller's local day; clients send its end as dayEnd.
    const now = new Date()
    const requested = new Date(params.dayEnd || '')
    const dayEnd = Number.isNaN(requested.getTime()) ? new Date(now.getTime() + 24 * 3600 * 1000) : requested
    if (followUp === 'overdue') filter.nextFollowUpAt = { $ne: null, $lt: now }
    if (followUp === 'today') filter.nextFollowUpAt = { $gte: now, $lte: dayEnd }
    if (followUp === 'upcoming') filter.nextFollowUpAt = { $gt: dayEnd }
    if (followUp === 'any') filter.nextFollowUpAt = { $ne: null }
  }

  const search = text(q, 80)
  if (search) {
    const re = new RegExp(escapeRegex(search), 'i')
    filter.$or = ['name', 'phone', 'email', 'company', 'city', 'campaign'].map((key) => ({ [key]: re }))
    const digits = search.replace(/\D/g, '')
    if (digits.length >= 4) filter.$or.push({ phoneKey: new RegExp(digits.slice(-10)) })
  }

  if (params.contact === 'phone') filter.phone = { $nin: ['', null] }
  if (params.contact === 'email') filter.email = { $nin: ['', null] }

  const conditions = []
  if (Object.hasOwn(SCOPES, params.scope)) conditions.push(SCOPES[params.scope])
  const place = placeExpr(params.place)
  if (place) conditions.push(place)
  if (params.platform) conditions.push({ $in: [{ $toLower: platformExpr }, { $literal: platformValues(String(params.platform)) }] })
  if (params.campaign) conditions.push({ $eq: [campaignExpr, { $literal: String(params.campaign) }] })
  // The client sends the bounds of a day or month in its own time zone.
  const from = new Date(params.from || '')
  const to = new Date(params.to || '')
  if (!Number.isNaN(from.getTime())) conditions.push({ $gte: [leadDateExpr, from] })
  if (!Number.isNaN(to.getTime())) conditions.push({ $lt: [leadDateExpr, to] })
  if (conditions.length) filter.$expr = { $and: conditions }
  return filter
}

export const SORTS = {
  recent: { receivedAt: -1, id: 1 },
  updated: { updatedAt: -1, id: 1 },
  followUp: { nextFollowUpAt: 1, id: 1 },
  name: { name: 1, id: 1 },
}

export async function listLeads(collections, filter, params) {
  const page = Math.max(1, Math.floor(Number(params.page)) || 1)
  const limit = Math.min(200, Math.max(1, Math.floor(Number(params.limit)) || 50))
  const sort = Object.hasOwn(SORTS, params.sort) ? SORTS[params.sort] : SORTS.recent
  const [items, total] = await Promise.all([
    collections.leads
      .aggregate([
        { $match: filter },
        { $addFields: { receivedAt: leadDateExpr } },
        { $sort: sort },
        { $skip: (page - 1) * limit },
        { $limit: limit },
        { $project: { _id: 0, receivedAt: 0 } },
      ])
      .toArray(),
    collections.leads.countDocuments(filter),
  ])
  return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) }
}

/** The values that hold leads, with counts, for filter menus. */
export async function leadFacets(collections, match, timeZone) {
  let zone = 'Asia/Kolkata'
  try {
    if (timeZone) zone = new Intl.DateTimeFormat('en', { timeZone }).resolvedOptions().timeZone
  } catch {
    // Unknown zone name: keep the default.
  }
  const count = (key) => [{ $group: { _id: key, count: { $sum: 1 } } }]
  const byCount = { $sort: { count: -1, _id: 1 } }
  const [facets] = await collections.leads
    .aggregate([
      { $match: match },
      {
        $project: {
          campaign: campaignExpr,
          month: { $dateToString: { format: '%Y-%m', date: leadDateExpr, timezone: zone } },
          platform: platformExpr,
          city: { $trim: { input: { $ifNull: ['$city', ''] } } },
          national: SCOPES.national,
          international: SCOPES.international,
          unknown: SCOPES.unknown,
        },
      },
      {
        $facet: {
          campaigns: [...count('$campaign'), byCount],
          months: [...count('$month'), { $sort: { _id: -1 } }],
          platforms: count('$platform'),
          places: [
            { $match: { city: { $ne: '' } } },
            { $group: { _id: { $toLower: '$city' }, name: { $first: '$city' }, count: { $sum: 1 } } },
            byCount,
            { $limit: 30 },
          ],
          scopes: [{ $group: { _id: null, national: { $sum: { $cond: ['$national', 1, 0] } }, international: { $sum: { $cond: ['$international', 1, 0] } }, unknown: { $sum: { $cond: ['$unknown', 1, 0] } } } }],
        },
      },
    ])
    .toArray()
  const list = (rows) => rows.filter((r) => r._id).map((r) => ({ value: r._id, count: r.count }))
  // "ig" and "Instagram" are one platform.
  const platforms = new Map()
  for (const { _id, count: n } of facets.platforms) {
    if (_id) platforms.set(platformName(_id), (platforms.get(platformName(_id)) || 0) + n)
  }
  const { national = 0, international = 0, unknown = 0 } = facets.scopes[0] || {}
  return {
    campaigns: list(facets.campaigns),
    months: list(facets.months),
    platforms: [...platforms].map(([value, n]) => ({ value, count: n })).sort((a, b) => b.count - a.count),
    places: facets.places.map((p) => ({ value: p.name, count: p.count })),
    scopes: { national, international, unknown },
  }
}

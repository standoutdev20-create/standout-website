import { crm } from '@/lib/crm/db'
import { handle, json, query } from '@/lib/crm/http'
import { CLOSED_STATUSES } from '@/lib/crm/constants'
import { publicUser } from '@/lib/crm/users'

export const GET = handle(async (request) => {
  const { leads, users, activities } = await crm()
  const now = new Date()
  const since = new Date(query(request).dayStart || now.getTime() - 24 * 3600 * 1000)
  const dayStart = Number.isNaN(since.getTime()) ? new Date(now.getTime() - 24 * 3600 * 1000) : since

  const count = (condition) => ({ $sum: { $cond: [condition, 1, 0] } })
  const overdue = { $and: [{ $eq: [{ $type: '$nextFollowUpAt' }, 'date'] }, { $lt: ['$nextFollowUpAt', now] }] }

  const [byStatus, byUser, todayByUser, people, recent, total, unassigned, overdueTotal] = await Promise.all([
    leads.aggregate([{ $group: { _id: '$status', count: { $sum: 1 }, value: { $sum: '$value' } } }]).toArray(),
    leads.aggregate([
      { $match: { assignedTo: { $ne: null } } },
      {
        $group: {
          _id: '$assignedTo',
          total: { $sum: 1 },
          won: count({ $eq: ['$status', 'won'] }),
          lost: count({ $eq: ['$status', 'lost'] }),
          untouched: count({ $eq: ['$status', 'new'] }),
          open: count({ $not: [{ $in: ['$status', CLOSED_STATUSES] }] }),
          overdue: count(overdue),
          lastContactedAt: { $max: '$lastContactedAt' },
        },
      },
    ]).toArray(),
    activities.aggregate([
      { $match: { at: { $gte: dayStart }, userRole: { $ne: 'admin' }, type: { $in: ['call', 'whatsapp', 'sms', 'email', 'meeting', 'note'] } } },
      { $group: { _id: '$userId', count: { $sum: 1 } } },
    ]).toArray(),
    users.find({ role: { $ne: 'member' } }).sort({ name: 1 }).toArray(),
    activities.aggregate([
      { $sort: { at: -1 } },
      { $match: { userRole: { $ne: 'admin' } } },
      { $limit: 15 },
      { $lookup: { from: 'crm_leads', localField: 'leadId', foreignField: 'id', as: 'lead' } },
      { $project: { _id: 0, id: 1, leadId: 1, userName: 1, userRole: 1, type: 1, outcome: 1, text: 1, at: 1, leadName: { $first: '$lead.name' }, leadPhone: { $first: '$lead.phone' } } },
    ]).toArray(),
    leads.countDocuments({}),
    leads.countDocuments({ assignedTo: null }),
    leads.countDocuments({ nextFollowUpAt: { $ne: null, $lt: now } }),
  ])

  const stats = new Map(byUser.map(({ _id, ...s }) => [_id, s]))
  const today = new Map(todayByUser.map((t) => [t._id, t.count]))
  const empty = { total: 0, won: 0, lost: 0, untouched: 0, open: 0, overdue: 0, lastContactedAt: null }

  return json({
    total,
    unassigned,
    overdue: overdueTotal,
    statuses: Object.fromEntries(byStatus.map((s) => [s._id, { count: s.count, value: s.value }])),
    team: people.map((u) => ({ ...publicUser(u), ...(stats.get(u.id) || empty), activitiesToday: today.get(u.id) || 0 })),
    recent,
  })
})

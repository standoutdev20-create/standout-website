import { json, query } from '@/lib/crm/http'
import { leadFilter } from '@/lib/crm/leads'
import { leadScope, withMobileUser } from '@/lib/crm/mobileAuth'

export const GET = withMobileUser(async (request, { user, collections }) => {
  const { dayEnd, dayStart } = query(request)
  const own = leadScope(user)
  // A customer is not reminded about leads they have handed to someone else.
  const mine = user.role === 'customer' ? { ...own, memberId: null } : own
  const match = (params) => ({ ...leadFilter({ ...params, dayEnd }), ...own })
  const since = new Date(dayStart || Date.now() - 24 * 3600 * 1000)

  const [statuses, overdue, today, upcoming, hot, doneToday, followUps] = await Promise.all([
    collections.leads.aggregate([{ $match: own }, { $group: { _id: '$status', count: { $sum: 1 }, value: { $sum: '$value' } } }]).toArray(),
    collections.leads.countDocuments(match({ followUp: 'overdue' })),
    collections.leads.countDocuments(match({ followUp: 'today' })),
    collections.leads.countDocuments(match({ followUp: 'upcoming' })),
    collections.leads.countDocuments({ ...own, priority: 'hot', status: { $nin: ['won', 'lost'] } }),
    collections.activities.countDocuments({
      userId: user.id,
      at: { $gte: Number.isNaN(since.getTime()) ? new Date(Date.now() - 24 * 3600 * 1000) : since },
      type: { $in: ['call', 'whatsapp', 'sms', 'email', 'meeting', 'note'] },
    }),
    // Feeds the on-device reminders.
    collections.leads
      .find({ ...mine, nextFollowUpAt: { $gt: new Date() } }, { projection: { _id: 0, id: 1, name: 1, phone: 1, nextFollowUpAt: 1 } })
      .sort({ nextFollowUpAt: 1 })
      .limit(50)
      .toArray(),
  ])

  return json({
    total: statuses.reduce((n, s) => n + s.count, 0),
    statuses: Object.fromEntries(statuses.map((s) => [s._id, s.count])),
    wonValue: statuses.find((s) => s._id === 'won')?.value || 0,
    overdue,
    today,
    upcoming,
    hot,
    doneToday,
    followUps,
  })
})

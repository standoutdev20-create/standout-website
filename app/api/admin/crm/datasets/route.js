import { crm } from '@/lib/crm/db'
import { handle, json } from '@/lib/crm/http'

export const GET = handle(async () => {
  const { datasets, leads, users } = await crm()
  const [sets, counts, people] = await Promise.all([
    datasets.find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray(),
    leads.aggregate([
      { $match: { datasetId: { $ne: null } } },
      { $group: { _id: { dataset: '$datasetId', user: '$assignedTo' }, count: { $sum: 1 }, won: { $sum: { $cond: [{ $eq: ['$status', 'won'] }, 1, 0] } }, untouched: { $sum: { $cond: [{ $eq: ['$status', 'new'] }, 1, 0] } } } },
    ]).toArray(),
    users.find({}).toArray(),
  ])
  const nameById = new Map(people.map((u) => [u.id, u.name]))
  return json({
    datasets: sets.map((set) => {
      const groups = counts.filter((c) => c._id.dataset === set.id)
      const sum = (key, list = groups) => list.reduce((n, g) => n + g[key], 0)
      return {
        ...set,
        total: sum('count'),
        unassigned: sum('count', groups.filter((g) => !g._id.user)),
        won: sum('won'),
        untouched: sum('untouched'),
        assignees: groups.filter((g) => g._id.user).map((g) => ({ name: nameById.get(g._id.user) || 'Unknown', count: g.count })),
      }
    }),
  })
})

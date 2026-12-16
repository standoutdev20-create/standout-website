// The panel has a single admin login, so every admin action is recorded as "Admin".
export const ADMIN_ACTOR = { id: 'admin', name: 'Admin', role: 'admin' }

/** Adds assignee and data set names to leads for display. */
export async function decorate(collections, leads) {
  const userIds = [...new Set(leads.flatMap((l) => [l.assignedTo, l.memberId]).filter(Boolean))]
  const datasetIds = [...new Set(leads.map((l) => l.datasetId).filter(Boolean))]
  const [users, datasets] = await Promise.all([
    collections.users.find({ id: { $in: userIds } }).toArray(),
    collections.datasets.find({ id: { $in: datasetIds } }).toArray(),
  ])
  const userById = new Map(users.map((u) => [u.id, u]))
  const datasetById = new Map(datasets.map((d) => [d.id, d]))
  return leads.map((l) => ({
    ...l,
    assignee: userById.has(l.assignedTo)
      ? { id: l.assignedTo, name: userById.get(l.assignedTo).name, role: userById.get(l.assignedTo).role }
      : null,
    member: userById.has(l.memberId) ? { id: l.memberId, name: userById.get(l.memberId).name } : null,
    datasetName: datasetById.get(l.datasetId)?.name || null,
  }))
}

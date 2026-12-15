import { CrmError, leadFilter } from './leads'

/** Bulk actions target either ticked leads ({ leadIds }) or everything matching ({ filter }). */
export async function selectedIds(collections, body) {
  if (Array.isArray(body.leadIds) && body.leadIds.length) return body.leadIds.map(String)
  if (body.filter && typeof body.filter === 'object') {
    const leads = await collections.leads
      .find(leadFilter(body.filter), { projection: { id: 1 } })
      .sort({ createdAt: -1, id: 1 })
      .toArray()
    return leads.map((l) => l.id)
  }
  throw new CrmError('Select at least one lead.')
}

import { crm } from '@/lib/crm/db'
import { handle, json, readBody } from '@/lib/crm/http'
import { selectedIds } from '@/lib/crm/selection'

export const POST = handle(async (request) => {
  const collections = await crm()
  const ids = await selectedIds(collections, await readBody(request))
  const { deletedCount } = await collections.leads.deleteMany({ id: { $in: ids } })
  await collections.activities.deleteMany({ leadId: { $in: ids } })
  return json({ deleted: deletedCount })
})

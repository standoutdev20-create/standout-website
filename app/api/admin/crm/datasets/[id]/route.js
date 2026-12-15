import { crm } from '@/lib/crm/db'
import { handle, json } from '@/lib/crm/http'
import { CrmError } from '@/lib/crm/leads'

// Deletes the data set together with its leads and their history.
export const DELETE = handle(async (_request, { id }) => {
  const { datasets, leads, activities } = await crm()
  if (!(await datasets.findOne({ id }))) throw new CrmError('Data set not found.', 404)
  const ids = (await leads.find({ datasetId: id }, { projection: { id: 1 } }).toArray()).map((l) => l.id)
  await activities.deleteMany({ leadId: { $in: ids } })
  await leads.deleteMany({ datasetId: id })
  await datasets.deleteOne({ id })
  return json({ deleted: ids.length })
})

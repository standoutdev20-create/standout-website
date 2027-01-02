import { crm } from '@/lib/crm/db'
import { handle, json, query } from '@/lib/crm/http'
import { leadFacets } from '@/lib/crm/leads'

export const GET = handle(async (request) => json(await leadFacets(await crm(), {}, query(request).tz)))

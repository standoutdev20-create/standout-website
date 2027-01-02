import { json, query } from '@/lib/crm/http'
import { leadFacets } from '@/lib/crm/leads'
import { leadScope, withMobileUser } from '@/lib/crm/mobileAuth'

export const GET = withMobileUser(async (request, { user, collections }) =>
  json(await leadFacets(collections, leadScope(user), query(request).tz)),
)

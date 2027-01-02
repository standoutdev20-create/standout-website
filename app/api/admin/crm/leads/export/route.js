import * as XLSX from 'xlsx'
import { crm } from '@/lib/crm/db'
import { handle, query } from '@/lib/crm/http'
import { leadFilter } from '@/lib/crm/leads'
import { presentLead } from '@/lib/crm/attribution'
import { regionLabel } from '@/lib/crm/region'
import { decorate } from '@/lib/crm/admin'
import { PRIORITIES, STATUSES, labelOf } from '@/lib/crm/constants'

const when = (date) => (date ? date.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : '')

export const GET = handle(async (request) => {
  const collections = await crm()
  const leads = await collections.leads.find(leadFilter(query(request))).sort({ createdAt: -1 }).limit(50000).toArray()
  const rows = (await decorate(collections, leads.map(presentLead))).map((l) => ({
    Name: l.name,
    Phone: l.phone,
    Email: l.email,
    Company: l.company,
    City: l.city,
    Region: regionLabel({ region: l.region }),
    Country: l.country,
    Source: l.source,
    Campaign: l.campaign || '',
    'Ad set': l.adSet || '',
    Ad: l.adName || '',
    Form: l.form || '',
    Platform: l.platform,
    'Lead date': when(l.leadDate),
    Status: labelOf(STATUSES, l.status),
    Priority: labelOf(PRIORITIES, l.priority),
    'Deal value': l.value ?? '',
    'Assigned to': l.assignee?.name || '',
    'Account type': l.assignee?.role || '',
    'Team member': l.member?.name || '',
    'Data set': l.datasetName || 'Added manually',
    'Next follow-up': when(l.nextFollowUpAt),
    'Last contacted': when(l.lastContactedAt),
    Added: when(l.createdAt),
  }))
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(rows), 'Leads')
  return new Response(XLSX.write(book, { type: 'buffer', bookType: 'xlsx' }), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="leads-${new Date().toISOString().slice(0, 10)}.xlsx"`,
    },
  })
})

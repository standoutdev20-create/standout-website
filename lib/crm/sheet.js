// Turns raw spreadsheet rows (arrays of cells) into lead objects. Pure functions,
// used in the browser so the admin can check the column mapping before importing.
import { SOURCE_FIELDS, normalize, parseLeadDate, stripPrefix } from './attribution'

export const LEAD_FIELDS = [
  { key: 'name', label: 'Name', aliases: ['name', 'full name', 'customer name', 'lead name', 'client name', 'contact name', 'person name', 'contact person', 'customer', 'client', 'lead'] },
  { key: 'phone', label: 'Phone', aliases: ['phone', 'mobile', 'mobile number', 'mobile no', 'phone number', 'phone no', 'contact', 'contact number', 'contact no', 'whatsapp', 'whatsapp number', 'cell'] },
  { key: 'email', label: 'Email', aliases: ['email', 'email id', 'e mail', 'mail', 'mail id', 'email address'] },
  { key: 'company', label: 'Company', aliases: ['company', 'company name', 'organization', 'organisation', 'business', 'business name', 'firm'] },
  { key: 'city', label: 'City', aliases: ['city', 'location', 'town', 'area', 'address'] },
  { key: 'source', label: 'Source', aliases: ['source', 'lead source', 'channel'] },
  ...SOURCE_FIELDS,
]

export function cellText(value) {
  if (value === null || value === undefined) return ''
  if (value instanceof Date) {
    const pad = (n) => String(n).padStart(2, '0')
    const day = `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
    const time = value.getHours() || value.getMinutes() ? ` ${pad(value.getHours())}:${pad(value.getMinutes())}` : ''
    return day + time
  }
  return String(value).trim()
}

/** Sheets often carry a title above the real header, so pick the best-looking row. */
export function findHeaderRow(rows) {
  const known = new Set(LEAD_FIELDS.flatMap((f) => f.aliases))
  let best = 0
  let bestScore = -1
  rows.slice(0, 15).forEach((row, index) => {
    const cells = row.map(normalize).filter(Boolean)
    const score = cells.filter((c) => known.has(c)).length * 10 + Math.min(cells.length, 9)
    if (score > bestScore) {
      bestScore = score
      best = index
    }
  })
  return best
}

/** Returns { name: columnIndex, phone: columnIndex, … } for the columns we recognise. */
export function guessMapping(headers) {
  const mapping = {}
  const taken = new Set()
  for (const field of LEAD_FIELDS) {
    // Aliases are in priority order: "mobile" should win over "contact".
    for (const alias of field.aliases) {
      const index = headers.findIndex((h, i) => !taken.has(i) && normalize(h) === alias)
      if (index >= 0) {
        mapping[field.key] = index
        taken.add(index)
        break
      }
    }
  }
  // Forms often ask the name as a question: "what_is_your_full_name".
  if (mapping.name === undefined) {
    const index = headers.findIndex((h, i) => !taken.has(i) && normalize(h).includes('full name'))
    if (index >= 0) mapping.name = index
  }
  return mapping
}

export function buildLeads(headers, rows, mapping) {
  const mapped = new Set(Object.values(mapping))
  return rows
    .filter((row) => row.some((cell) => cellText(cell)))
    // Meta adds a placeholder row when the form is tested.
    .filter((row) => !row.some((cell) => cellText(cell).startsWith('<test lead:')))
    .map((row) => {
      const lead = { extra: [] }
      for (const { key } of LEAD_FIELDS) {
        const cell = mapping[key] === undefined ? '' : row[mapping[key]]
        // Keep the time of day on the lead date; cellText() would drop it.
        lead[key] = key === 'leadDate' ? parseLeadDate(cell)?.toISOString() || '' : stripPrefix(cellText(cell))
      }
      headers.forEach((header, i) => {
        const value = stripPrefix(cellText(row[i]))
        if ((!mapped.has(i) || (i === mapping.leadDate && !lead.leadDate)) && value) lead.extra.push({ label: header || `Column ${i + 1}`, value })
      })
      if (!lead.name) {
        const part = (name) => cellText(row[headers.findIndex((h) => normalize(h) === name)])
        lead.name = [part('first name'), part('last name')].filter(Boolean).join(' ')
      }
      // "98765 43210 / 91234 56789" -> keep the first, don't lose the second.
      const [first, ...others] = lead.phone.split(/[/,;|]| or /i).map((p) => p.trim()).filter(Boolean)
      lead.phone = first || ''
      if (others.length) lead.extra.push({ label: 'Other numbers', value: others.join(', ') })
      return lead
    })
}

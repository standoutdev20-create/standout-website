// A newer sheet can say more about a lead that already exists. Blank fields are
// filled and new columns added. Nothing already on the lead is overwritten: a
// different answer is kept beside it, labelled with the sheet it came from.
import { parseLeadDate, platformName, presentLead } from './attribution'
import { contactFields, phoneKeyOf } from './leads'
import { LEAD_FIELDS } from './sheet'

const same = (key, a, b) => {
  if (key === 'phone') return phoneKeyOf(a) === phoneKeyOf(b)
  if (key === 'leadDate') return new Date(a).getTime() === new Date(b).getTime()
  if (key === 'platform') return platformName(a).toLowerCase() === platformName(b).toLowerCase()
  return String(a).trim().toLowerCase() === String(b).trim().toLowerCase()
}

/** The changes `row` brings to `lead`, or null when it adds nothing. */
export function mergeDetails(lead, row, sheet) {
  const incoming = contactFields(row)
  const date = parseLeadDate(row.leadDate)
  if (date) incoming.leadDate = date
  const shown = presentLead(lead)
  const extra = [...(lead.extra || [])]
  const set = {}
  let changed = false

  // Skips an answer the lead already holds, under this label or an earlier sheet's copy of it.
  const add = (label, value) => {
    const name = label.toLowerCase()
    const known = extra.some((e) => {
      const other = e.label.toLowerCase()
      return (other === name || other.startsWith(`${name} (`)) && same('', e.value, value)
    })
    if (known) return
    const taken = extra.some((e) => e.label.toLowerCase() === name)
    extra.push({ label: taken ? `${label} (${sheet})` : label, value })
    changed = true
  }

  for (const { key, label } of LEAD_FIELDS) {
    const value = incoming[key]
    if (!value) continue
    const current = lead[key] || (key === 'leadDate' ? null : shown[key])
    if (!current) {
      set[key] = value
      if (key === 'phone') set.phoneKey = incoming.phoneKey
      changed = true
    } else if (!same(key, current, value)) {
      add(`${label} (${sheet})`, value instanceof Date ? value.toISOString() : value)
    }
  }
  for (const { label, value } of incoming.extra || []) add(label, value)

  if (!changed) return null
  return { ...set, extra: extra.slice(0, 200) }
}

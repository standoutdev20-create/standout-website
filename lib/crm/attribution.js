// Where a lead came from: campaign, ad set, ad, form, platform and the date the
// person filled the form. Pure functions, shared by the importer and the APIs.
// Older leads only hold these as raw sheet columns in `extra`, so every reader
// falls back to them and no data migration is needed.

import { regionOf } from './region'

export const SOURCE_FIELDS = [
  { key: 'campaign', label: 'Campaign', aliases: ['campaign name', 'campaign'] },
  { key: 'adSet', label: 'Ad set', aliases: ['adset name', 'ad set name', 'adset', 'ad set'] },
  { key: 'adName', label: 'Ad', aliases: ['ad name', 'ad', 'creative'] },
  { key: 'form', label: 'Form', aliases: ['form name', 'form'] },
  { key: 'platform', label: 'Platform', aliases: ['platform'] },
  { key: 'leadDate', label: 'Lead date', aliases: ['created time', 'lead date', 'submitted at', 'submission date', 'timestamp', 'date'] },
]

export const normalize = (s) => String(s ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

const PLATFORMS = { fb: 'Facebook', ig: 'Instagram', an: 'Audience Network', msg: 'Messenger', wa: 'WhatsApp' }
export const platformName = (value) => PLATFORMS[String(value || '').toLowerCase()] || value || ''

/** Meta exports prefix values with their type: "l:123", "ag:123", "p:+91…". */
export const stripPrefix = (value) => String(value ?? '').replace(/^(l|ag|as|c|f|p):(?=\+?\d)/, '')

export function parseLeadDate(value) {
  if (!value) return null
  // Only unambiguous year-first dates; "12/11/2026" could be either month.
  if (!(value instanceof Date) && !/^\d{4}-\d{2}-\d{2}/.test(value)) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/** "50_dozen_(600_pairs)" -> "50 dozen (600 pairs)". Leaves emails and links alone. */
export function readable(value) {
  const s = String(value ?? '')
  return /[@/]/.test(s) ? s : s.replace(/_+/g, ' ').trim()
}

const question = (label) => {
  const s = String(label).replace(/_+/g, ' ').trim()
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// Identifiers and export bookkeeping: shown apart, at the end.
const HIDDEN = new Set(['id', 'ad id', 'adset id', 'ad set id', 'campaign id', 'form id', 'lead status', 'is organic'])

/** A stored lead as people should read it: source fields filled in, columns tidied. */
export function presentLead(lead) {
  const out = { ...lead }
  const details = []
  const ids = []
  let organic = false
  for (const { label, value } of lead.extra || []) {
    const key = normalize(label)
    if (key === 'is organic') organic = String(value).toLowerCase() === 'true'
    if (!out.name && key.includes('full name')) {
      out.name = value
      continue
    }
    const field = SOURCE_FIELDS.find((f) => f.aliases.includes(key))
    if (field) {
      const read = field.key === 'leadDate' ? parseLeadDate(value) : value
      if (!out[field.key] && read) {
        out[field.key] = read
        continue
      }
      const repeats = field.key === 'leadDate' ? read && +new Date(out.leadDate) === +read : out[field.key] === value
      if (repeats) continue
    }
    if (!value) continue
    // Record numbers and export bookkeeping are listed apart from the answers.
    if (HIDDEN.has(key)) {
      ids.push({ label: question(label), value: String(value) })
      continue
    }
    details.push({ label: question(label), value: readable(value) })
  }
  out.platform = platformName(out.platform)
  // Sheets imported before this change put the platform code in "source".
  // `source` itself is left as stored, so saving the lead can't erase it.
  if (PLATFORMS[String(out.source || '').toLowerCase()]) out.platform ||= platformName(out.source)
  out.leadDate ||= lead.createdAt
  out.organic = organic
  out.details = details
  out.ids = ids
  Object.assign(out, regionOf(lead))
  return out
}

// --- Mongo expressions that read the same values presentLead() does ---

const fromExtra = (alias) => ({
  $let: {
    vars: {
      hit: {
        $arrayElemAt: [
          {
            $filter: {
              input: { $ifNull: ['$extra', []] },
              cond: { $regexMatch: { input: '$$this.label', regex: `^${alias.replace(/ /g, '[ _]')}$`, options: 'i' } },
            },
          },
          0,
        ],
      },
    },
    in: '$$hit.value',
  },
})

export const campaignExpr = { $ifNull: ['$campaign', fromExtra('campaign name'), fromExtra('campaign'), ''] }

/** Platform as stored: a code ("ig") or a name. Older imports kept the code in "source". */
export const platformExpr = {
  $let: {
    vars: { own: { $ifNull: ['$platform', fromExtra('platform'), ''] } },
    in: {
      $cond: [
        { $ne: ['$$own', ''] },
        '$$own',
        { $cond: [{ $in: [{ $toLower: { $ifNull: ['$source', ''] } }, Object.keys(PLATFORMS)] }, '$source', ''] },
      ],
    },
  },
}

/** Every stored spelling of a platform, lower-cased: "Instagram" -> ["instagram", "ig"]. */
export function platformValues(value) {
  const name = platformName(value).toLowerCase()
  return [name, ...Object.keys(PLATFORMS).filter((code) => PLATFORMS[code].toLowerCase() === name)]
}

export const leadDateExpr = {
  $ifNull: [
    '$leadDate',
    { $dateFromString: { dateString: fromExtra('created time'), onError: '$createdAt', onNull: '$createdAt' } },
  ],
}

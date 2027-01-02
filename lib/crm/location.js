// Where a lead is: Indian / International / Unknown and free-text place filters, as
// Mongo expressions. Pure, so the list, export, bulk actions and facets agree.
import { COUNTRY_LABEL, FOREIGN_PHONE, INDIA, NO_ANSWER } from './region'

const regex = (input, pattern) => ({ $regexMatch: { input, regex: pattern, options: 'i' } })
const text = (input) => ({ $convert: { input, to: 'string', onError: '', onNull: '' } })
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// A country answer on the sheet wins; otherwise the phone's country code.
const country = {
  $let: {
    vars: {
      hit: {
        $arrayElemAt: [
          { $filter: { input: { $ifNull: ['$extra', []] }, as: 'e', cond: regex(text('$$e.label'), COUNTRY_LABEL) } },
          0,
        ],
      },
    },
    in: { $trim: { input: text('$$hit.value') } },
  },
}
const hasCountry = { $not: [regex(country, NO_ANSWER)] }
const inIndia = regex(country, INDIA)
const hasPhone = { $ne: [text('$phoneKey'), ''] }
const foreignPhone = regex(text('$phone'), FOREIGN_PHONE)

const national = { $cond: [hasCountry, inIndia, { $and: [hasPhone, { $not: [foreignPhone] }] }] }
const international = { $cond: [hasCountry, { $not: [inIndia] }, { $and: [hasPhone, foreignPhone] }] }
export const SCOPES = { national, international, unknown: { $not: [{ $or: [national, international] }] } }

// Sheet columns that describe the person's location.
const PLACE_LABEL = '(^|[ _])(city|town|state|country|location|address|district|region|pin ?code|zip)($|[ _?:(])'

/** "Delhi, Pune" -> leads whose city or location answers start a word with either. */
export function placeExpr(value) {
  const terms = String(value || '').slice(0, 200).split(',').map((t) => t.trim()).filter(Boolean).slice(0, 10)
  if (!terms.length) return null
  const pattern = `(^|[^a-z0-9])(${terms.map((t) => escapeRegex(t).replace(/ +/g, '[ _]+')).join('|')})`
  return {
    $or: [
      regex(text('$city'), pattern),
      {
        $anyElementTrue: [
          {
            $map: {
              input: { $ifNull: ['$extra', []] },
              as: 'e',
              in: { $and: [regex(text('$$e.label'), PLACE_LABEL), regex(text('$$e.value'), pattern)] },
            },
          },
        ],
      },
    ],
  }
}

// Indian, International or Unknown. The patterns are shared with the Mongo
// filters in location.js, so a lead's label and the tab it sits under agree.

/** Sheet columns that state the person's own country. */
export const COUNTRY_LABEL = '^[ _]*(what[ _]+is[ _]+)?(your[ _]+)?country([ _]+(name|code|of[ _]+residence))?[ _?:]*$'
export const NO_ANSWER = '^(na|n/a|none|nil|-*)$'
export const INDIA = '^(\\+?91$|in$|ind$|india(?![a-z])|bharat|भारत|republic of india)'
/** "+1…", "0044…", or a long number with the + lost in a spreadsheet. */
export const FOREIGN_PHONE = '^(\\+(?!91|0)|00(?!91))|^(?![+0]|91)\\d{11,}$'

const CODES = {
  1: 'USA / Canada', 7: 'Russia / Kazakhstan', 20: 'Egypt', 27: 'South Africa', 31: 'Netherlands', 32: 'Belgium',
  33: 'France', 34: 'Spain', 39: 'Italy', 41: 'Switzerland', 44: 'United Kingdom', 46: 'Sweden', 47: 'Norway',
  48: 'Poland', 49: 'Germany', 52: 'Mexico', 55: 'Brazil', 60: 'Malaysia', 61: 'Australia', 62: 'Indonesia',
  63: 'Philippines', 64: 'New Zealand', 65: 'Singapore', 66: 'Thailand', 81: 'Japan', 82: 'South Korea',
  84: 'Vietnam', 86: 'China', 90: 'Turkey', 92: 'Pakistan', 93: 'Afghanistan', 94: 'Sri Lanka', 95: 'Myanmar',
  98: 'Iran', 233: 'Ghana', 234: 'Nigeria', 251: 'Ethiopia', 254: 'Kenya', 255: 'Tanzania', 256: 'Uganda',
  351: 'Portugal', 353: 'Ireland', 852: 'Hong Kong', 880: 'Bangladesh', 960: 'Maldives', 961: 'Lebanon',
  962: 'Jordan', 964: 'Iraq', 965: 'Kuwait', 966: 'Saudi Arabia', 968: 'Oman', 971: 'UAE', 972: 'Israel',
  973: 'Bahrain', 974: 'Qatar', 975: 'Bhutan', 977: 'Nepal', 998: 'Uzbekistan',
}

const countryByCode = (phone) => {
  const digits = phone.replace(/^(\+|00)/, '')
  return CODES[digits.slice(0, 3)] || CODES[digits.slice(0, 2)] || CODES[digits.slice(0, 1)] || ''
}

export function regionOf(lead) {
  const column = (lead.extra || []).find((e) => new RegExp(COUNTRY_LABEL, 'i').test(e.label))
  const stated = String(column?.value ?? '').trim()
  const phone = String(lead.phone || '')
  if (!new RegExp(NO_ANSWER, 'i').test(stated)) {
    if (new RegExp(INDIA, 'i').test(stated)) return { region: 'india', country: 'India' }
    // A dialling code typed as the answer is named like a phone's.
    return { region: 'international', country: /^\+?\d+$/.test(stated) ? countryByCode(stated) : stated }
  }
  if (phone.replace(/\D/g, '').length < 6) return { region: 'unknown', country: '' }
  if (new RegExp(FOREIGN_PHONE).test(phone)) return { region: 'international', country: countryByCode(phone) }
  return { region: 'india', country: 'India' }
}

export const regionLabel = ({ region, country }) =>
  region === 'india' ? 'Indian' : region === 'international' ? ['International', country].filter(Boolean).join(' · ') : 'Location unknown'

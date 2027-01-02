// Turns a JSON export of any shape into the same header + rows form a
// spreadsheet has, so JSON and Excel share one import path. Every field in the
// file becomes a column; none are assumed in advance.

// Objects that only group fields: "contact.phone" should read as "phone".
const WRAPPERS = new Set(['data', 'fields', 'field data', 'lead', 'user', 'contact', 'customer', 'details', 'answers', 'responses', 'form data', 'custom fields', 'attributes', 'properties'])
// Keys that hold the list of leads in an export.
const LISTS = ['leads', 'data', 'results', 'records', 'items', 'rows', 'entries']

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const plain = (key) => String(key).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

const questionOf = (item) => item?.name ?? item?.key ?? item?.label ?? item?.question ?? item?.field
const answerOf = (item) => item?.values ?? item?.value ?? item?.answer
/** Meta and most form tools send answers as [{ name, values: [...] }]. */
const isAnswerList = (list) => list.every((i) => isObject(i) && typeof questionOf(i) === 'string' && answerOf(i) !== undefined)

function findRecords(data, depth = 0) {
  if (Array.isArray(data)) return data
  if (!isObject(data) || depth > 5) return []
  const entries = Object.entries(data)
  for (const name of LISTS) {
    const hit = entries.find(([key]) => plain(key) === name)
    if (!hit) continue
    const [, value] = hit
    if (Array.isArray(value) && value.every(isObject) && !(value.length && isAnswerList(value))) return value
    if (isObject(value)) {
      const nested = findRecords(value, depth + 1)
      if (nested.length) return nested
    }
  }
  // { "Sheet1": [ … ] }: a single list under a name we don't know.
  const lists = entries.filter(([, v]) => Array.isArray(v) && v.length && v.every(isObject) && !isAnswerList(v))
  if (lists.length === 1 && entries.every(([, v]) => v === lists[0][1] || !isObject(v))) return lists[0][1]
  // { "<id>": { … }, "<id>": { … } }, as Firebase exports.
  if (entries.length > 1 && entries.every(([, v]) => isObject(v)) && entries.every(([k]) => /\d/.test(k))) {
    return entries.map(([, v]) => v)
  }
  return [data]
}

// Exports often send dates as seconds or milliseconds since 1970.
function epoch(label, value) {
  if (!/time|date|created|submitted/i.test(label) || !/^\d{10}(\d{3})?$/.test(String(value))) return value
  return new Date(Number(value) * (String(value).length === 10 ? 1000 : 1)).toISOString()
}

function flatten(value, path, out) {
  const label = path.join(' ')
  const put = (key, v) => {
    if (v === null || v === undefined || v === '') return
    // The same label twice must not overwrite the first value.
    let name = key || 'Value'
    for (let n = 2; out.has(name); n++) name = `${key} ${n}`
    out.set(name, String(epoch(name, v)))
  }
  if (Array.isArray(value)) {
    if (!value.length) return
    if (isAnswerList(value)) {
      for (const item of value) flatten(answerOf(item), [...path.filter((p) => !WRAPPERS.has(plain(p))), questionOf(item)], out)
    } else if (value.every((v) => v === null || typeof v !== 'object')) {
      put(label, value.filter((v) => v !== null && v !== '').join(', '))
    } else {
      value.forEach((v, i) => flatten(v, value.length > 1 ? [...path, String(i + 1)] : path, out))
    }
  } else if (isObject(value)) {
    for (const [key, v] of Object.entries(value)) {
      flatten(v, [...path.filter((p) => !WRAPPERS.has(plain(p))), key], out)
    }
  } else {
    put(label, value)
  }
}

function parse(text) {
  const clean = text.replace(/^\uFEFF/, '').trim()
  try {
    return JSON.parse(clean)
  } catch {
    // JSON Lines: one lead per line.
    try {
      return clean.split(/\r?\n/).filter((line) => line.trim()).map((line) => JSON.parse(line))
    } catch {
      throw new Error('That file is not valid JSON.')
    }
  }
}

/** Returns { headers, rows } covering every field found in any record. */
export function jsonToSheet(text) {
  const records = findRecords(parse(text)).filter(isObject).map((record) => {
    const out = new Map()
    flatten(record, [], out)
    return out
  })
  const headers = [...new Set(records.flatMap((r) => [...r.keys()]))]
  return { headers, rows: records.map((r) => headers.map((h) => r.get(h) ?? '')) }
}

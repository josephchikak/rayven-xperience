import { createSign } from 'node:crypto'
import { currentCalendarDate, isDate, safeHttpsUrl } from './dates'

type Mode = 'dry-run' | 'one' | 'all'
export type ImportStage = 'google-credentials' | 'google-token' | 'sheets-read' | 'queue-headers' | 'payload-read' | 'payload-write'

export class ImportStageError extends Error {
  constructor (readonly stage: ImportStage, readonly status?: number) {
    super(`Import failed at ${stage}`)
  }
}

type Candidate = {
  slug: string
  name: string
  startDay: string
  endDay: string
  description: string
  details: string
  category: string
  source: string
  flyerUrl?: string
  seedKey: string
}

const aliases = {
  name: ['event name', 'event title', 'name', 'title'],
  city: ['city', 'location city'],
  startDay: ['start date', 'event date', 'date', 'start day', 'startday'],
  endDay: ['end date', 'end day', 'endday'],
  verified: ['verified', 'verification status', 'verification', 'status'],
  description: ['description', 'summary'],
  details: ['details', 'venue and time', 'venue', 'location'],
  category: ['category', 'event category', 'type'],
  source: ['source url', 'source link', 'source', 'event url', 'ticket url', 'link'],
  slug: ['slug', 'event slug'],
  flyerUrl: ['flyer url', 'flyer link', 'flyerurl']
} as const

const normalize = (value: string) => value.toLowerCase().trim().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ')
const slugify = (value: string) => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function readQueue (values: string[][], today = currentCalendarDate()) {
  const headers = (values[0] || []).map(normalize)
  const column = (field: keyof typeof aliases) => headers.findIndex(header => aliases[field].some(alias => normalize(alias) === header))
  const indexes = Object.fromEntries(Object.keys(aliases).map(key => [key, column(key as keyof typeof aliases)])) as Record<keyof typeof aliases, number>
  const required: Array<keyof typeof aliases> = ['name', 'city', 'startDay', 'verified', 'description', 'details', 'category', 'source']
  const missing = required.filter(key => indexes[key] < 0)
  if (missing.length) throw new ImportStageError('queue-headers')
  const candidates: Candidate[] = []
  let skipped = 0

  for (const row of values.slice(1)) {
    const get = (field: keyof typeof aliases) => indexes[field] < 0 ? '' : (row[indexes[field]] || '').trim()
    const name = get('name')
    if (!name) continue
    const status = normalize(get('verified'))
    const startDay = get('startDay')
    const endDay = get('endDay') || startDay
    const source = get('source')
    const flyerUrl = safeHttpsUrl(get('flyerUrl')) || undefined
    let hasSource = false
    try { hasSource = new URL(source).protocol === 'https:' } catch { /* invalid source */ }
    const slug = slugify(get('slug') || name)
    if (!['verified', 'approved', 'yes', 'true'].includes(status) || normalize(get('city')) !== 'abuja' || !isDate(startDay) || !isDate(endDay) || endDay < startDay || endDay < today || !hasSource || !slug || !get('description') || !get('details') || !get('category')) {
      skipped++
      continue
    }
    candidates.push({ slug, name, startDay, endDay, description: get('description'), details: get('details'), category: get('category'), source, flyerUrl, seedKey: `${slug}@${startDay}` })
  }
  return { candidates, skipped }
}

async function googleAccessToken (rawAccount: string) {
  let assertion: string
  try {
    const account = JSON.parse(rawAccount) as { client_email?: string, private_key?: string }
    if (!account.client_email || !account.private_key) throw new Error('Invalid service account')
    const now = Math.floor(Date.now() / 1000)
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
    const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({ iss: account.client_email, scope: 'https://www.googleapis.com/auth/spreadsheets.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`
    const signer = createSign('RSA-SHA256')
    signer.update(unsigned)
    assertion = `${unsigned}.${signer.sign(account.private_key.replace(/\\n/g, '\n')).toString('base64url')}`
  } catch {
    throw new ImportStageError('google-credentials')
  }
  try {
    const response = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }), cache: 'no-store' })
    if (!response.ok) throw new ImportStageError('google-token', response.status)
    const result = await response.json() as { access_token?: string }
    if (!result.access_token) throw new ImportStageError('google-token', response.status)
    return result.access_token
  } catch (error) {
    if (error instanceof ImportStageError) throw error
    throw new ImportStageError('google-token')
  }
}

async function getSheetValues (account: string, spreadsheetId: string) {
  const token = await googleAccessToken(account)
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/A1%3AAZ?valueRenderOption=FORMATTED_VALUE`
  try {
    const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' })
    if (!response.ok) throw new ImportStageError('sheets-read', response.status)
    const result = await response.json() as { values?: string[][] }
    if (!Array.isArray(result.values)) throw new ImportStageError('sheets-read', response.status)
    return result.values
  } catch (error) {
    if (error instanceof ImportStageError) throw error
    throw new ImportStageError('sheets-read')
  }
}

type PayloadDoc = { id: number | string, event?: { slug: string } | number | string, city?: string, startDay?: string, flyerUrl?: string | null }

async function payloadRequest (baseUrl: string, apiKey: string, path: string, body?: object, method: 'POST' | 'PATCH' = 'POST') {
  const stage = body ? 'payload-write' : 'payload-read'
  try {
    const response = await fetch(`${baseUrl}${path}`, { method: body ? method : 'GET', headers: { Authorization: `users API-Key ${apiKey}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' })
    if (!response.ok) throw new ImportStageError(stage, response.status)
    return await response.json() as { docs?: PayloadDoc[], doc?: PayloadDoc, events?: Array<{ slug: string, city: string, start_day: string }>, hasNextPage?: boolean }
  } catch (error) {
    if (error instanceof ImportStageError) throw error
    throw new ImportStageError(stage)
  }
}

export async function importAbujaQueue (mode: Mode, baseUrl: string, config: { account: string, spreadsheetId: string, apiKey: string }) {
  const values = await getSheetValues(config.account, config.spreadsheetId)
  const { candidates, skipped } = readQueue(values)
  const existing = await payloadRequest(baseUrl, config.apiKey, '/api/calendar/events')
  const publicKeys = new Set((existing.events || []).filter(row => row.city === 'abuja').map(row => `${row.slug}@${row.start_day}`))
  const existingOccurrences = new Map<string, PayloadDoc>()
  if (candidates.some(candidate => candidate.flyerUrl && publicKeys.has(candidate.seedKey))) {
    let page = 1
    let hasNextPage = true
    while (hasNextPage) {
      const result = await payloadRequest(baseUrl, config.apiKey, `/api/occurrences?limit=1000&depth=1&page=${page}`)
      for (const occurrence of result.docs || []) {
        if (typeof occurrence.event !== 'object' || !occurrence.event || occurrence.city !== 'abuja' || !occurrence.startDay) continue
        existingOccurrences.set(`${occurrence.event.slug}@${occurrence.startDay}`, occurrence)
      }
      hasNextPage = !!result.hasNextPage
      page++
    }
  }
  let created = 0
  let updated = 0
  let duplicate = 0
  let eligible = 0

  for (const candidate of candidates) {
    if (publicKeys.has(candidate.seedKey)) {
      const occurrence = existingOccurrences.get(candidate.seedKey)
      if (candidate.flyerUrl && occurrence && !occurrence.flyerUrl?.trim()) {
        eligible++
        if (mode !== 'dry-run') {
          await payloadRequest(baseUrl, config.apiKey, `/api/occurrences/${occurrence.id}`, { flyerUrl: candidate.flyerUrl }, 'PATCH')
          occurrence.flyerUrl = candidate.flyerUrl
          updated++
        }
        if (mode === 'one' && updated === 1) break
      } else duplicate++
      continue
    }
    const keyPath = `/api/occurrences?where[seedKey][equals]=${encodeURIComponent(candidate.seedKey)}&limit=1&depth=0`
    const byKey = await payloadRequest(baseUrl, config.apiKey, keyPath)
    if (byKey.docs?.length) { duplicate++; continue }
    eligible++
    if (mode === 'dry-run') continue

    const eventPath = `/api/events?where[slug][equals]=${encodeURIComponent(candidate.slug)}&limit=1&depth=0`
    let event = (await payloadRequest(baseUrl, config.apiKey, eventPath)).docs?.[0]
    if (!event) {
      try { event = (await payloadRequest(baseUrl, config.apiKey, '/api/events', { slug: candidate.slug, name: candidate.name })).doc } catch {
        event = (await payloadRequest(baseUrl, config.apiKey, eventPath)).docs?.[0]
        if (!event) throw new Error('Payload event creation failed')
      }
    }
    if (!event) throw new Error('Payload event missing after creation')
    try {
      await payloadRequest(baseUrl, config.apiKey, '/api/occurrences', { event: event.id, city: 'abuja', startDay: candidate.startDay, endDay: candidate.endDay, description: candidate.description, details: candidate.details, category: candidate.category, source: candidate.source, ...(candidate.flyerUrl ? { flyerUrl: candidate.flyerUrl } : {}), evidence: 'reported', seedKey: candidate.seedKey })
      created++
      publicKeys.add(candidate.seedKey)
    } catch {
      const retry = await payloadRequest(baseUrl, config.apiKey, keyPath)
      if (!retry.docs?.length) throw new Error('Payload occurrence creation failed')
      duplicate++
    }
    if (mode === 'one' && created === 1) break
  }
  return { mode, sheetRows: values.length - 1, skipped, eligible, created, updated, duplicate }
}

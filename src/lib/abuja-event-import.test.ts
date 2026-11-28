import assert from 'node:assert/strict'
import test from 'node:test'
import { generateKeyPairSync } from 'node:crypto'
import { ImportStageError, importAbujaQueue, readQueue } from './abuja-event-import'
import { GET } from '../app/(frontend)/api/cron/abuja-event-import/route'

const headers = ['Event Name', 'City', 'Date', 'Verification Status', 'Description', 'Details', 'Category', 'Source URL']
const valid = ['Sample Music Night', 'Abuja', '2027-01-10', 'Verified', 'Live music', 'Venue confirmed', 'Music', 'https://example.com/event']

test('queue uses headers and accepts only verified upcoming Abuja rows', () => {
  const result = readQueue([headers, valid, ['Lagos Night', 'Lagos', '2027-01-10', 'Verified', 'Music', 'Venue', 'Music', 'https://example.com/lagos'], ['Draft', 'Abuja', '2027-01-11', 'Pending', 'Music', 'Venue', 'Music', 'https://example.com/draft'], ['Past', 'Abuja', '2026-01-10', 'Verified', 'Music', 'Venue', 'Music', 'https://example.com/past']], '2026-11-26')
  assert.equal(result.candidates.length, 1)
  assert.equal(result.skipped, 3)
  assert.equal(result.candidates[0].seedKey, 'sample-music-night@2027-01-10')
})

test('queue fails closed when verification header is missing', () => {
  assert.throws(() => readQueue([['Event Name', 'City', 'Date']], '2026-11-26'), (error: unknown) => error instanceof ImportStageError && error.stage === 'queue-headers')
})

test('optional flyer URL accepts valid HTTPS and ignores blank or invalid values', () => {
  const flyerHeaders = [...headers, 'Unused', 'Another unused', 'Internal note', 'flyerUrl']
  const row = (name: string, flyerUrl: string) => [name, ...valid.slice(1), '', '', '', flyerUrl]
  const result = readQueue([flyerHeaders, row('With flyer', 'https://example.com/flyer.webp'), row('Blank flyer', ''), row('Invalid flyer', 'http://example.com/flyer.jpg'), row('Bad URL', 'javascript:alert(1)')], '2026-11-26')
  assert.equal(result.candidates.length, 4)
  assert.equal(result.candidates[0].flyerUrl, 'https://example.com/flyer.webp')
  assert.equal(result.candidates[0].source, valid[7])
  assert.equal(result.candidates[1].flyerUrl, undefined)
  assert.equal(result.candidates[2].flyerUrl, undefined)
  assert.equal(result.candidates[3].flyerUrl, undefined)
  assert.equal(readQueue([headers, valid], '2026-11-26').candidates[0].flyerUrl, undefined)
})

test('import writes the flyer on the occurrence while preserving the source', async () => {
  const originalFetch = globalThis.fetch
  const privateKey = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' }).toString()
  const account = JSON.stringify({ client_email: 'test@example.com', private_key: privateKey })
  let occurrence: Record<string, unknown> | undefined
  try {
    globalThis.fetch = async (url, options) => {
      const path = String(url)
      if (path.includes('oauth2.googleapis.com')) return Response.json({ access_token: 'token' })
      if (path.includes('sheets.googleapis.com')) return Response.json({ values: [[...headers, 'flyerUrl'], [...valid, 'https://example.com/flyer.jpg']] })
      if (path.endsWith('/api/calendar/events')) return Response.json({ events: [] })
      if (path.includes('/api/occurrences?')) return Response.json({ docs: [] })
      if (path.includes('/api/events?')) return Response.json({ docs: [{ id: 7 }] })
      if (path.endsWith('/api/occurrences')) {
        occurrence = JSON.parse(String(options?.body)) as Record<string, unknown>
        return Response.json({ doc: { id: 9 } })
      }
      throw new Error(`Unexpected request: ${path}`)
    }
    const result = await importAbujaQueue('one', 'https://example.com', { account, spreadsheetId: 'sheet', apiKey: 'secret' })
    assert.equal(result.created, 1)
    assert.equal(occurrence?.flyerUrl, 'https://example.com/flyer.jpg')
    assert.equal(occurrence?.source, valid[7])
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('verified queue backfills only empty flyers on existing occurrences', async () => {
  const originalFetch = globalThis.fetch
  const privateKey = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' }).toString()
  const account = JSON.stringify({ client_email: 'test@example.com', private_key: privateKey })
  const sheetRows = [
    [...headers, 'flyerUrl'],
    [...valid, 'https://example.com/new.jpg'],
    ['Second Night', 'Abuja', '2027-01-11', 'Verified', 'Second description', 'Second venue', 'Music', 'https://example.com/second', 'https://example.com/replacement.jpg']
  ]
  const patches: Array<{ path: string, body: Record<string, unknown> }> = []
  try {
    globalThis.fetch = async (url, options) => {
      const path = String(url)
      if (path.includes('oauth2.googleapis.com')) return Response.json({ access_token: 'token' })
      if (path.includes('sheets.googleapis.com')) return Response.json({ values: sheetRows })
      if (path.endsWith('/api/calendar/events')) return Response.json({ events: [
        { slug: 'sample-music-night', city: 'abuja', start_day: '2027-01-10' },
        { slug: 'second-night', city: 'abuja', start_day: '2027-01-11' }
      ] })
      if (path.includes('/api/occurrences?limit=1000&depth=1')) return Response.json({ docs: [
        { id: 17, event: { slug: 'sample-music-night' }, city: 'abuja', startDay: '2027-01-10', flyerUrl: null, description: 'Keep this description' },
        { id: 18, event: { slug: 'second-night' }, city: 'abuja', startDay: '2027-01-11', flyerUrl: 'https://example.com/original.jpg' }
      ] })
      if (options?.method === 'PATCH') {
        patches.push({ path, body: JSON.parse(String(options.body)) as Record<string, unknown> })
        return Response.json({ doc: { id: 17 } })
      }
      throw new Error(`Unexpected request: ${path}`)
    }
    const result = await importAbujaQueue('all', 'https://example.com', { account, spreadsheetId: 'sheet', apiKey: 'secret' })
    assert.equal(result.updated, 1)
    assert.equal(result.created, 0)
    assert.deepEqual(patches, [{ path: 'https://example.com/api/occurrences/17', body: { flyerUrl: 'https://example.com/new.jpg' } }])
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('credential parsing failure has a safe stage', async () => {
  await assert.rejects(importAbujaQueue('dry-run', 'https://example.com', { account: 'invalid', spreadsheetId: 'sheet', apiKey: 'secret' }), (error: unknown) => error instanceof ImportStageError && error.stage === 'google-credentials')
})

test('upstream failures retain only stage and HTTP status', async () => {
  const originalFetch = globalThis.fetch
  const privateKey = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' }).toString()
  const account = JSON.stringify({ client_email: 'test@example.com', private_key: privateKey })
  try {
    globalThis.fetch = async () => new Response('{}', { status: 400 })
    await assert.rejects(importAbujaQueue('dry-run', 'https://example.com', { account, spreadsheetId: 'sheet', apiKey: 'secret' }), (error: unknown) => error instanceof ImportStageError && error.stage === 'google-token' && error.status === 400)

    globalThis.fetch = async url => String(url).includes('oauth2.googleapis.com') ? Response.json({ access_token: 'token' }) : new Response('{}', { status: 403 })
    await assert.rejects(importAbujaQueue('dry-run', 'https://example.com', { account, spreadsheetId: 'sheet', apiKey: 'secret' }), (error: unknown) => error instanceof ImportStageError && error.stage === 'sheets-read' && error.status === 403)

    globalThis.fetch = async url => {
      if (String(url).includes('oauth2.googleapis.com')) return Response.json({ access_token: 'token' })
      if (String(url).includes('sheets.googleapis.com')) return Response.json({ values: [headers, valid] })
      return new Response('{}', { status: 401 })
    }
    await assert.rejects(importAbujaQueue('dry-run', 'https://example.com', { account, spreadsheetId: 'sheet', apiKey: 'secret' }), (error: unknown) => error instanceof ImportStageError && error.stage === 'payload-read' && error.status === 401)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('cron route rejects unauthorized requests before service access', async () => {
  const oldSecret = process.env.CRON_SECRET
  process.env.CRON_SECRET = 'test-secret'
  try {
    const response = await GET(new Request('https://example.com/api/cron/abuja-event-import?mode=dry-run'))
    assert.equal(response.status, 401)
  } finally {
    if (oldSecret === undefined) delete process.env.CRON_SECRET
    else process.env.CRON_SECRET = oldSecret
  }
})

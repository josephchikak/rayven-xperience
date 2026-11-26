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

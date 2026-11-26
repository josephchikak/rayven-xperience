import assert from 'node:assert/strict'
import test from 'node:test'
import { readQueue } from './abuja-event-import'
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
  assert.throws(() => readQueue([['Event Name', 'City', 'Date']], '2026-11-26'), /Missing sheet columns/)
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

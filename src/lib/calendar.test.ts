import test from 'node:test'
import assert from 'node:assert/strict'
import { publicContacts, publicEvents } from './calendar'

test('public event projection includes saved occurrences and city evidence', () => {
  const event = { id: 1, slug: 'series', name: 'Series' }
  const base = { event, endDay: '2026-12-12', description: 'Description', details: 'Details', category: 'Music', source: null }
  const rows = [
    { ...base, startDay: '2026-12-12', city: 'lagos' as const, evidence: 'unverified' as const, flyerUrl: 'https://example.com/flyer.png' },
    { ...base, startDay: '2026-12-13', city: 'abuja' as const },
    { ...base, startDay: '2026-12-11', city: 'abuja' as const }
  ]
  const result = publicEvents(rows)
  assert.equal(result.length, 3)
  assert.equal(result[0].start_day, '2026-12-11')
  assert.equal(result[1].city, 'lagos')
  assert.equal(result[1].evidence, 'unverified')
  assert.equal(result[1].flyer_url, 'https://example.com/flyer.png')
  assert.equal(result[0].flyer_url, undefined)
})

test('public contact projection excludes private and unapproved values', () => {
  const base = { organisation: { name: 'Venue' }, label: 'Reservations', value: 'business desk', business: true, approvedBy: 'Publisher', approvedAt: '2026-11-25' }
  const rows = [
    { ...base, id: 1, visibility: 'public' },
    { ...base, id: 2, visibility: 'private', value: 'personal phone' },
    { ...base, id: 3, visibility: 'public', business: false },
    { ...base, id: 4, visibility: 'public', approvedBy: '' }
  ]
  assert.deepEqual(publicContacts(rows), [{ id: 1, organisation: 'Venue', label: 'Reservations', value: 'business desk' }])
})

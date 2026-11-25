import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const listings = JSON.parse(readFileSync(new URL('./lagos-december-2026.json', import.meta.url), 'utf8'))

test('Lagos source list keeps all entries and their evidence classes', () => {
  const counts = Object.groupBy(listings, listing => listing.evidence)
  assert.equal(listings.length, 115)
  assert.deepEqual(Object.fromEntries(Object.entries(counts).map(([key, rows]) => [key, rows.length])), {
    organiser: 53,
    reported: 31,
    unverified: 28,
    corrected: 2,
    conflict: 1
  })
})

test('corrected Lagos dates use the dates stated in the source', () => {
  const fashionWeek = listings.find(listing => listing.name === 'Africa Fashion Week NG')
  const yoga = listings.find(listing => listing.name === 'Pretty Girls Love Yoga')
  assert.deepEqual([fashionWeek.date, fashionWeek.end], ['2026-12-12', '2026-12-13'])
  assert.equal(yoga.date, '2026-12-28')
})

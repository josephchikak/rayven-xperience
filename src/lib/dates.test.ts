import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultCalendarMonth, isDate, monthDays, shiftMonth } from './dates'
import { isDay } from '../collections/Occurrences'

test('calendar dates reject impossible days and retain month boundaries', () => {
  assert.equal(isDate('2026-02-30'), false)
  assert.equal(isDay('2026-02-30'), false)
  assert.equal(isDate('2028-02-29'), true)
  assert.equal(monthDays('2026-12').length, 31)
  assert.equal(shiftMonth('2026-12', 1), '2027-01')
})

test('calendar defaults to the next month with events when the current month is empty', () => {
  const events = [
    { start_day: '2026-12-01', end_day: '2026-12-01' },
    { start_day: '2027-01-03', end_day: '2027-01-03' }
  ]
  assert.equal(defaultCalendarMonth(events, '2026-11-25'), '2026-12')
})

test('calendar stays in the current month when an event overlaps it', () => {
  const events = [
    { start_day: '2026-10-30', end_day: '2026-11-02' },
    { start_day: '2026-12-01', end_day: '2026-12-01' }
  ]
  assert.equal(defaultCalendarMonth(events, '2026-11-01'), '2026-11')
})

test('calendar falls back to the current month when there are no upcoming events', () => {
  const events = [{ start_day: '2026-10-01', end_day: '2026-10-02' }]
  assert.equal(defaultCalendarMonth(events, '2026-11-25'), '2026-11')
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { Events } from './Events'
import { isStaff } from './access'

test('staff can update saved event names', () => {
  assert.equal(Events.access?.update, isStaff)
  assert.equal(isStaff({ req: { user: { role: 'editor' } } } as never), true)
  assert.equal(isStaff({ req: { user: null } } as never), false)
})

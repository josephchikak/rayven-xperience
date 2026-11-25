import test from 'node:test'
import assert from 'node:assert/strict'
import { isPublisherUser } from './access'

test('publisher role controls destructive access only', () => {
  assert.equal(isPublisherUser({ role: 'publisher' }), true)
  assert.equal(isPublisherUser({ role: 'editor' }), false)
})

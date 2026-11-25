import test from 'node:test'
import assert from 'node:assert/strict'
import { Users } from './Users'

test('first staff account is publisher while later accounts default to editor', async () => {
  const hook = Users.hooks?.beforeChange?.[0] as (args: unknown) => Promise<{ role?: string }>
  const first = await hook({ data: { role: 'editor' }, operation: 'create', req: { user: null, payload: { count: async () => ({ totalDocs: 0 }) } } })
  const later = await hook({ data: { role: 'editor' }, operation: 'create', req: { user: null, payload: { count: async () => ({ totalDocs: 1 }) } } })
  assert.equal(first.role, 'publisher')
  assert.equal(later.role, 'editor')
})

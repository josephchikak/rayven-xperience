import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import pg from 'pg'
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3'

const base = `http://127.0.0.1:${process.env.PORT || 3000}`
const db = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL })
const storage = new S3Client({
  region: process.env.AWS_REGION,
  endpoint: process.env.AWS_ENDPOINT_URL_S3,
  forcePathStyle: true
})

async function get (path) {
  const response = await fetch(base + path)
  assert.equal(response.status, 200, `${path} returned ${response.status}`)
  return response
}

try {
  await db.connect()
  const seeded = await db.query('SELECT count(*)::int AS total FROM occurrences WHERE seed_key IS NOT NULL')
  assert.ok(seeded.rows[0].total >= 184, 'Expected at least 184 seeded occurrence windows')

  const expectedEvents = await db.query(`SELECT e.slug, e.name, o.city, o.evidence, o.start_day, o.end_day, o.description, o.details, o.category, o.source
    FROM occurrences o JOIN events e ON e.id = o.event_id
    ORDER BY o.start_day`)
  expectedEvents.rows.sort((a, b) => a.start_day.localeCompare(b.start_day) || a.name.localeCompare(b.name))
  const calendar = await (await get('/api/calendar/events')).json()
  assert.equal(calendar.preview, false)
  assert.deepEqual(calendar.events, expectedEvents.rows)
  const abujaEvents = await (await get('/api/calendar/events?city=abuja')).json()
  assert.equal(abujaEvents.events.length, 69)
  assert.ok(abujaEvents.events.every(event => event.city === 'abuja'))
  const lagosEvents = await (await get('/api/calendar/events?city=lagos')).json()
  assert.equal(lagosEvents.events.length, 115)
  assert.ok(lagosEvents.events.every(event => event.city === 'lagos'))

  const expectedContacts = await db.query(`SELECT c.id, o.name AS organisation, c.label, c.value
    FROM channels c JOIN organisations o ON o.id = c.organisation_id
    WHERE c.visibility = 'public' AND c.business = true
      AND nullif(trim(c.approved_by), '') IS NOT NULL AND c.approved_at IS NOT NULL
    ORDER BY o.name, c.label`)
  assert.deepEqual(await (await get('/api/calendar/contacts')).json(), expectedContacts.rows)
  console.log(`PASS Postgres: ${seeded.rows[0].total} seeded occurrences; all-city, Abuja and Lagos APIs match database.`)

  const bytes = Buffer.from(await (await get('/calendar.json')).arrayBuffer())
  assert.deepEqual(JSON.parse(bytes), expectedEvents.rows)
  const hash = createHash('sha256').update(bytes).digest('hex')
  const object = await storage.send(new GetObjectCommand({ Bucket: 'uploads', Key: `rayven-xperience/exports/${hash}.json` }))
  assert.deepEqual(Buffer.from(await object.Body.transformToByteArray()), bytes)
  console.log('PASS Object storage: HTTP export matches private bucket object byte for byte.')
} finally {
  await db.end()
  storage.destroy()
}

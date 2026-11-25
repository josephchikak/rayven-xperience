import { readFileSync } from 'node:fs'
import pg from 'pg'
import { getPayload } from 'payload'
import config from '../payload.config'
import type { EventCity, EvidenceStatus } from '../src/lib/cities'

type LegacyEvent = { id?: number, slug: string, name: string }
type LegacyOccurrence = {
  id?: number
  event_id?: number
  slug?: string
  seed_key?: string | null
  start_day: string
  end_day: string
  description: string
  details: string
  category: string
  source: string | null
  city?: EventCity
  evidence?: EvidenceStatus
}
type LegacyOrganisation = { id: number, name: string }
type LegacyChannel = {
  id: number
  org_id: number
  label: string
  value: string
  business: number
  visibility: 'private' | 'public'
  approved_by: string | null
  approved_at: string | null
}
type LegacyLink = { event_id: number, channel_id: number }

type Source = {
  events: LegacyEvent[]
  occurrences: LegacyOccurrence[]
  organisations: LegacyOrganisation[]
  channels: LegacyChannel[]
  links: LegacyLink[]
  kind: 'legacy' | 'seed'
}

const evidenceDescriptions: Record<EvidenceStatus, string> = {
  organiser: 'Listed by an organiser or ticket source.',
  reported: 'Reported event listing; information may change.',
  unverified: 'Unverified event lead; confirm details before attending.',
  corrected: 'Date corrected using current organiser or ticket information.',
  conflict: 'Event status conflicts across sources; confirm before attending.'
}

function seedSource (): Source {
  const abujaRows = JSON.parse(readFileSync(new URL('../seed/december-2026.json', import.meta.url), 'utf8')) as Array<{
    slug: string
    name: string
    start: string
    end: string
    description: string
    details: string
    category: string
    source: string | null
  }>
  const lagosRows = JSON.parse(readFileSync(new URL('../seed/lagos-december-2026.json', import.meta.url), 'utf8')) as Array<{
    name: string
    date: string
    end?: string
    details: string
    evidence: EvidenceStatus
    source?: string
  }>
  const rows: Array<{
    slug: string
    name: string
    city: EventCity
    start: string
    end: string
    description: string
    details: string
    category: string
    source: string | null
    evidence?: EvidenceStatus
  }> = [
    ...abujaRows.map(row => ({ ...row, city: 'abuja' as const })),
    ...lagosRows.map(row => {
      const eventSlug = row.name
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
      return {
        slug: `lagos-${eventSlug}`,
        name: row.name,
        city: 'lagos' as const,
        start: row.date,
        end: row.end || row.date,
        description: evidenceDescriptions[row.evidence],
        details: row.details,
        category: 'Lagos event',
        source: row.source || null,
        evidence: row.evidence
      }
    })
  ]
  return {
    events: [...new Map(rows.map(row => [row.slug, { slug: row.slug, name: row.name }])).values()],
    occurrences: rows.map(row => ({
      slug: row.slug,
      seed_key: `${row.slug}@${row.start}`,
      start_day: row.start,
      end_day: row.end,
      description: row.description,
      details: row.details,
      category: row.category,
      source: row.source,
      city: row.city,
      evidence: row.evidence,
    })),
    organisations: [],
    channels: [],
    links: [],
    kind: 'seed'
  }
}

async function loadSource (): Promise<Source> {
  const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL
  if (!connectionString) throw new Error('Missing DATABASE_URL')
  const db = new pg.Client({ connectionString, connectionTimeoutMillis: 10000 })
  await db.connect()
  try {
    const relation = await db.query('SELECT to_regclass($1) AS relation', ['abuja_radar.occurrences'])
    if (!relation.rows[0].relation) return seedSource()
    const [events, occurrences, organisations, channels, links] = await Promise.all([
      db.query('SELECT id,slug,name FROM abuja_radar.events ORDER BY id'),
      db.query('SELECT * FROM abuja_radar.occurrences ORDER BY id'),
      db.query('SELECT id,name FROM abuja_radar.organisations ORDER BY id'),
      db.query('SELECT * FROM abuja_radar.channels ORDER BY id'),
      db.query('SELECT event_id,channel_id FROM abuja_radar.event_channels')
    ])
    return {
      events: events.rows,
      occurrences: occurrences.rows,
      organisations: organisations.rows,
      channels: channels.rows,
      links: links.rows,
      kind: 'legacy'
    }
  } finally {
    await db.end()
  }
}

async function main () {
  const syncSeed = process.argv.includes('--sync-seed')
  const source = syncSeed ? seedSource() : await loadSource()
  const payload = await getPayload({ config })
  const eventIds = new Map<number | string, number>()
  const organisationIds = new Map<number, number>()
  const channelIds = new Map<number, number>()
  const counts = { events: 0, eventUpdates: 0, occurrences: 0, occurrenceUpdates: 0, organisations: 0, channels: 0, links: 0 }

  if (syncSeed && source.kind === 'seed') {
    const existingEvents = await payload.find({
      collection: 'events',
      limit: 1000,
      depth: 0,
      pagination: false,
      overrideAccess: true
    })
    for (const event of existingEvents.docs) eventIds.set(event.slug, event.id)

    const missingEvents = source.events.filter(event => !eventIds.has(event.slug))
    for (let index = 0; index < missingEvents.length; index += 5) {
      await Promise.all(missingEvents.slice(index, index + 5).map(async event => {
        const record = await payload.create({
          collection: 'events',
          data: { slug: event.slug, name: event.name },
          overrideAccess: true,
          context: { legacyImport: true }
        })
        eventIds.set(event.slug, record.id)
        counts.events++
      }))
    }

    const existingOccurrences = await payload.find({
      collection: 'occurrences',
      limit: 1000,
      depth: 0,
      pagination: false,
      overrideAccess: true
    })
    const existingSeedKeys = new Set(existingOccurrences.docs.flatMap(row => row.seedKey ? [row.seedKey] : []))
    const missingOccurrences = source.occurrences.filter(row => !existingSeedKeys.has(row.seed_key || ''))
    for (let index = 0; index < missingOccurrences.length; index += 5) {
      await Promise.all(missingOccurrences.slice(index, index + 5).map(async row => {
        const eventId = eventIds.get(row.slug || '')
        if (!eventId) throw new Error(`Missing Payload event for seed slug: ${row.slug || '(empty)'}`)
        await payload.create({
          collection: 'occurrences',
          data: {
            event: eventId,
            seedKey: row.seed_key,
            startDay: row.start_day,
            endDay: row.end_day,
            description: row.description,
            details: row.details,
            category: row.category,
            source: row.source || undefined,
            city: row.city || 'abuja',
            evidence: row.evidence
          },
          overrideAccess: true,
          context: { legacyImport: true }
        })
        counts.occurrences++
      }))
    }

    console.log(`Added ${counts.events} missing Payload events and ${counts.occurrences} missing occurrence windows; existing seed records were left unchanged.`)
    await payload.destroy()
    process.exit(0)
  }

  for (const event of source.events) {
    const found = await payload.find({ collection: 'events', where: { slug: { equals: event.slug } }, limit: 1, overrideAccess: true })
    let record = found.docs[0]
    if (!record) {
      record = await payload.create({
        collection: 'events',
        data: { slug: event.slug, name: event.name, legacyId: event.id },
        overrideAccess: true,
        context: { legacyImport: true }
      })
      counts.events++
    } else if (syncSeed && source.kind === 'seed' && record.name !== event.name) {
      record = await payload.update({
        collection: 'events',
        id: record.id,
        data: { name: event.name },
        overrideAccess: true,
        context: { legacyImport: true }
      })
      counts.eventUpdates++
    }
    eventIds.set(event.id ?? event.slug, record.id)
  }

  for (const row of source.occurrences) {
    const seedKey = row.seed_key || (row.slug ? `${row.slug}@${row.start_day}` : undefined)
    const existing = await payload.find({
      collection: 'occurrences',
      where: seedKey ? { seedKey: { equals: seedKey } } : { legacyId: { equals: row.id } },
      limit: 1,
      overrideAccess: true
    })
    const eventId = eventIds.get(row.event_id ?? row.slug ?? '')
    if (!eventId) throw new Error('Legacy occurrence has no matching event')
    const data = {
      event: eventId,
      seedKey,
      legacyId: row.id,
      startDay: row.start_day,
      endDay: row.end_day,
      description: row.description,
      details: row.details,
      category: row.category,
      source: row.source || undefined,
      city: row.city || 'abuja',
      evidence: row.evidence
    }
    if (existing.docs.length) {
      if (syncSeed && source.kind === 'seed') {
        await payload.update({
          collection: 'occurrences',
          id: existing.docs[0].id,
          data,
          overrideAccess: true,
          context: { legacyImport: true }
        })
        counts.occurrenceUpdates++
      }
      continue
    }
    await payload.create({ collection: 'occurrences', data, overrideAccess: true, context: { legacyImport: true } })
    counts.occurrences++
  }

  for (const organisation of source.organisations) {
    const found = await payload.find({ collection: 'organisations', where: { legacyId: { equals: organisation.id } }, limit: 1, overrideAccess: true })
    const record = found.docs[0] || await payload.create({
      collection: 'organisations',
      data: { name: organisation.name, legacyId: organisation.id },
      overrideAccess: true,
      context: { legacyImport: true }
    })
    if (!found.docs.length) counts.organisations++
    organisationIds.set(organisation.id, record.id)
  }

  for (const channel of source.channels) {
    const found = await payload.find({ collection: 'channels', where: { legacyId: { equals: channel.id } }, limit: 1, overrideAccess: true })
    const organisationId = organisationIds.get(channel.org_id)
    if (!organisationId) throw new Error('Legacy channel has no matching organisation')
    const record = found.docs[0] || await payload.create({
      collection: 'channels',
      data: {
        organisation: organisationId,
        label: channel.label,
        value: channel.value,
        business: Boolean(channel.business),
        visibility: channel.visibility,
        approvedBy: channel.approved_by || undefined,
        approvedAt: channel.approved_at || undefined,
        legacyId: channel.id
      },
      overrideAccess: true,
      context: { legacyImport: true }
    })
    if (!found.docs.length) counts.channels++
    channelIds.set(channel.id, record.id)
  }

  for (const link of source.links) {
    const eventId = eventIds.get(link.event_id)
    const channelId = channelIds.get(link.channel_id)
    if (!eventId || !channelId) throw new Error('Legacy event channel link is incomplete')
    const found = await payload.find({
      collection: 'event-channels',
      where: { and: [{ event: { equals: eventId } }, { channel: { equals: channelId } }] },
      limit: 1,
      overrideAccess: true
    })
    if (found.docs.length) continue
    await payload.create({ collection: 'event-channels', data: { event: eventId, channel: channelId }, overrideAccess: true, context: { legacyImport: true } })
    counts.links++
  }

  console.log(`Imported from ${source.kind}: ${JSON.stringify(counts)}. Existing CMS records were preserved.`)
  await payload.destroy()
  process.exit(0)
}

main().catch(error => {
  console.error('Import failed:', error instanceof Error ? error.message : 'Unknown error')
  process.exit(1)
})

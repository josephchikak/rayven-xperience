import config from '@payload-config'
import { getPayload } from 'payload'
import type { EventCity, EvidenceStatus } from './cities'
import { safeHttpsUrl } from './dates'

export type CalendarEvent = {
  slug: string
  name: string
  city: EventCity
  evidence?: EvidenceStatus | null
  start_day: string
  end_day: string
  description: string
  details: string
  category: string
  source: string | null
  flyer_url?: string
}

export type PublicContact = {
  id: number | string
  organisation: string
  label: string
  value: string
}

type EventRecord = { id: number | string, slug: string, name: string }
type OccurrenceRecord = {
  event: EventRecord | number | string
  startDay: string
  endDay: string
  description: string
  details: string
  category: string
  source?: string | null
  flyerUrl?: string | null
  city?: EventCity
  evidence?: EvidenceStatus | null
}
type OrganisationRecord = { name: string }
type ChannelRecord = {
  id: number | string
  organisation: OrganisationRecord | number | string
  label: string
  value: string
  business: boolean
  visibility: string
  approvedBy?: string | null
  approvedAt?: string | null
}
type EventChannelRecord = { channel: number | string | { id: number | string } }

export const publicEvents = (rows: OccurrenceRecord[]): CalendarEvent[] => rows
  .filter(row => typeof row.event === 'object' && row.event !== null)
  .map(row => {
    const event = row.event as EventRecord
    const flyerUrl = safeHttpsUrl(row.flyerUrl)
    return {
      slug: event.slug,
      name: event.name,
      city: row.city || 'abuja',
      evidence: row.evidence || null,
      start_day: row.startDay,
      end_day: row.endDay,
      description: row.description,
      details: row.details,
      category: row.category,
      source: row.source || null,
      ...(flyerUrl ? { flyer_url: flyerUrl } : {})
    }
  })
  .sort((a, b) => a.start_day.localeCompare(b.start_day) || a.name.localeCompare(b.name))

export const publicContacts = (rows: ChannelRecord[]): PublicContact[] => rows
  .filter(row => row.visibility === 'public' && row.business && row.approvedBy?.trim() && row.approvedAt && typeof row.organisation === 'object' && row.organisation !== null)
  .map(row => ({
    id: row.id,
    organisation: (row.organisation as OrganisationRecord).name,
    label: row.label,
    value: row.value
  }))
  .sort((a, b) => a.organisation.localeCompare(b.organisation) || a.label.localeCompare(b.label))

export async function getCalendarEvents (city?: EventCity): Promise<CalendarEvent[]> {
  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'occurrences',
    where: city ? { city: { equals: city } } : {},
    depth: 1,
    limit: 1000,
    overrideAccess: true
  })
  return publicEvents(result.docs as unknown as OccurrenceRecord[])
}

export async function getPublicContacts (eventSlug?: string): Promise<PublicContact[]> {
  const payload = await getPayload({ config })
  let allowedChannelIds: Set<string> | null = null

  if (eventSlug) {
    const calendarEvents = await getCalendarEvents()
    if (!calendarEvents.some(event => event.slug === eventSlug)) return []

    const eventResult = await payload.find({
      collection: 'events',
      where: { slug: { equals: eventSlug } },
      depth: 0,
      limit: 1,
      overrideAccess: true
    })
    const event = eventResult.docs[0]
    if (!event) return []

    const links = await payload.find({
      collection: 'event-channels',
      where: { event: { equals: event.id } },
      depth: 0,
      limit: 1000,
      overrideAccess: true
    })
    allowedChannelIds = new Set((links.docs as unknown as EventChannelRecord[]).map(link => {
      const channel = link.channel
      return String(typeof channel === 'object' ? channel.id : channel)
    }))
  }

  const result = await payload.find({
    collection: 'channels',
    where: { and: [{ visibility: { equals: 'public' } }, { business: { equals: true } }] },
    depth: 1,
    limit: 1000,
    overrideAccess: true
  })
  const contacts = publicContacts(result.docs as unknown as ChannelRecord[])
  return allowedChannelIds ? contacts.filter(contact => allowedChannelIds.has(String(contact.id))) : contacts
}

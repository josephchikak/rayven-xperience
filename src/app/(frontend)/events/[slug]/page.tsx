import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { getCalendarEvents, getPublicContacts } from '@/lib/calendar'
import { cityLabels, evidenceLabels, isEventCity } from '@/lib/cities'
import { dateLabel, isDirectImageUrl, safeHttpUrl, safeHttpsUrl } from '@/lib/dates'

export const dynamic = 'force-dynamic'

type Args = { params: Promise<{ slug: string }>, searchParams: Promise<{ date?: string, city?: string }> }

export async function generateMetadata ({ params }: Args): Promise<Metadata> {
  const { slug } = await params
  const event = (await getCalendarEvents()).find(row => row.slug === slug)
  return { title: event?.name || 'Event unavailable', description: event?.description || 'Browse events in Abuja and Lagos.' }
}

export default async function EventPage ({ params, searchParams }: Args) {
  const { slug } = await params
  const { date, city: cityParam } = await searchParams
  const city = isEventCity(cityParam) ? cityParam : undefined
  const occurrences = (await getCalendarEvents(city)).filter(event => event.slug === slug)
  const event = occurrences.find(row => row.start_day === date) || occurrences[0]
  if (!event) notFound()

  const contacts = await getPublicContacts(slug)
  const source = safeHttpUrl(event.source)
  const flyerUrl = safeHttpsUrl(event.flyer_url)
  const isFlyerImage = flyerUrl ? isDirectImageUrl(flyerUrl) : false

  return <>
    <Link href={`/?city=${event.city}&month=${event.start_day.slice(0, 7)}&day=${event.start_day}`}>‹ {cityLabels[event.city]} calendar</Link>
    <h1>{event.name}</h1>
    <article className="card">
      <b>{cityLabels[event.city]} · {dateLabel(event.start_day)}{event.end_day !== event.start_day ? ` – ${dateLabel(event.end_day)}` : ''} · {event.start_day.slice(0, 4)}</b>
      {event.evidence ? <p className={`evidence evidence--${event.evidence}`}>{evidenceLabels[event.evidence]}</p> : null}
      <p>{event.description}</p>
      <p>{event.details}</p>
      {flyerUrl && isFlyerImage ? <Image className="event-flyer" src={flyerUrl} alt={`Flyer for ${event.name}`} width={900} height={1200} sizes="(max-width: 600px) 100vw, 600px" loading="lazy" unoptimized /> : null}
      {flyerUrl && !isFlyerImage ? <p><a href={flyerUrl} rel="noopener noreferrer" target="_blank">View event flyer ↗</a></p> : null}
      {source ? <a href={source} rel="noopener noreferrer">Source / evidence ↗</a> : null}
    </article>
    {contacts.map(contact => <article className="card" key={contact.id}>
      <h2>{contact.organisation}</h2>
      <p>{contact.label} · {contact.value}</p>
    </article>)}
  </>
}

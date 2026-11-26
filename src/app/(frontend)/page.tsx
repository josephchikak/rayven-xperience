import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getCalendarEvents, type CalendarEvent } from '@/lib/calendar'
import { cityLabels, evidenceLabels, isEventCity, type EventCity } from '@/lib/cities'
import { currentCalendarDate, currentCalendarMonth, dateLabel, defaultCalendarMonth, isDate, isMonth, monthDays, shiftMonth } from '@/lib/dates'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Events calendar', description: 'Browse upcoming events in Abuja and Lagos by date.' }

type Search = { month?: string, day?: string, q?: string, view?: string, event?: string, date?: string, city?: string }

function calendarUrl (month: string, city: EventCity, day?: string, q?: string) {
  const values = new URLSearchParams({ month })
  if (city !== 'abuja') values.set('city', city)
  if (day) values.set('day', day)
  if (q) values.set('q', q)
  return `/?${values.toString()}`
}

function EventCard ({ event }: { event: CalendarEvent }) {
  const href = `/events/${encodeURIComponent(event.slug)}?city=${event.city}&date=${event.start_day}`
  return <article className="card">
    <small>{dateLabel(event.start_day)}{event.end_day !== event.start_day ? ` – ${dateLabel(event.end_day)}` : ''}</small>
    {event.evidence ? <small className={`evidence evidence--${event.evidence}`}>{evidenceLabels[event.evidence]}</small> : null}
    <h2><Link href={href}>{event.name}</Link></h2>
    <p>{event.details}</p>
  </article>
}

export default async function CalendarPage ({ searchParams }: { searchParams: Promise<Search> }) {
  const search = await searchParams
  if (search.view === 'contacts') redirect('/contacts')
  if (search.event) {
    const eventParams = new URLSearchParams()
    if (isEventCity(search.city)) eventParams.set('city', search.city)
    if (search.date) eventParams.set('date', search.date)
    redirect(`/events/${encodeURIComponent(search.event)}${eventParams.size ? `?${eventParams}` : ''}`)
  }

  const city = isEventCity(search.city) ? search.city : 'abuja'
  const cityLabel = cityLabels[city]
  const allCityEvents = await getCalendarEvents(city)
  const today = currentCalendarDate()
  const currentMonth = currentCalendarMonth()
  const month = search.month && isMonth(search.month) ? search.month : defaultCalendarMonth(allCityEvents, today)
  const day = search.day && isDate(search.day) && search.day.startsWith(month) ? search.day : ''
  const query = (search.q || '').trim()
  const { first, length, offset } = monthDays(month)
  const lastDay = `${month}-${String(length).padStart(2, '0')}`
  const events = allCityEvents.filter(event =>
    event.end_day >= `${month}-01` && event.start_day <= lastDay &&
    `${event.name} ${event.description} ${event.details} ${event.category}`.toLowerCase().includes(query.toLowerCase())
  )
  const selected = day ? events.filter(event => event.start_day <= day && event.end_day >= day) : events

  return <>
    <div className="eyebrow">Rayven Xperience / {cityLabel}</div>
    <h1>{first.toLocaleString('en-NG', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</h1>
    <p className="intro">Find what is happening in {cityLabel}. Select a date to see events.</p>
    <nav className="city-switcher" aria-label="Choose a city">
      {(['abuja', 'lagos'] as const).map(item => <Link
        key={item}
        className={`button${city === item ? ' selected' : ''}`}
        aria-current={city === item ? 'page' : undefined}
        href={calendarUrl(month, item, undefined, query)}
      >{cityLabels[item]}</Link>)}
    </nav>
    <div className="controls">
      <Link className="button" aria-label="Previous month" href={calendarUrl(shiftMonth(month, -1), city, undefined, query)}>‹</Link>
      <Link className="button" aria-label="Next month" href={calendarUrl(shiftMonth(month, 1), city, undefined, query)}>›</Link>
      <Link className="button" href={calendarUrl(currentMonth, city)}>Today</Link>
      <form action="/" method="get">
        <input type="hidden" name="month" value={month} />
        <input type="hidden" name="city" value={city} />
        <input name="q" aria-label="Search events or venues" placeholder="Search events or venues" defaultValue={query} />
        <button type="submit">Search</button>
      </form>
    </div>
    <div className="grid" aria-label={`${month} events calendar`}>
      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(label => <b key={label}>{label}</b>)}
      {Array.from({ length: offset }, (_, index) => <span key={`empty-${index}`} />)}
      {Array.from({ length }, (_, index) => {
        const date = `${month}-${String(index + 1).padStart(2, '0')}`
        const count = events.filter(event => event.start_day <= date && event.end_day >= date).length
        return <Link key={date} className="day" href={`${calendarUrl(month, city, date, query)}#agenda`} aria-current={date === day ? 'date' : undefined}>
          {index + 1}<small>{count ? `${count} ${count === 1 ? 'event' : 'events'}` : ''}</small>
        </Link>
      })}
    </div>
    <details id="agenda" className="agenda" open={Boolean(day || query || selected.length)}>
      <summary className="agenda-summary">
        <span className="agenda-title" role="heading" aria-level={2}>{day ? dateLabel(day) : 'This month'}</span>
        <span className="agenda-count">{selected.length} {selected.length === 1 ? 'listing' : 'listings'}</span>
      </summary>
      <div className="agenda-content">
        {day ? <Link href={calendarUrl(month, city, undefined, query)}>All dates</Link> : null}
        {selected.length ? selected.map((event, index) => <EventCard key={`${event.slug}-${event.start_day}-${index}`} event={event} />) : <p>No matching events.</p>}
        {query && !selected.length ? <Link href={calendarUrl(month, city)}>Reset search</Link> : null}
      </div>
    </details>
    {/* <p><Link href={`/calendar.json?city=${city}`}>Download {cityLabel} calendar (JSON)</Link></p> */}
  </>
}

import { getCalendarEvents } from '@/lib/calendar'
import { isEventCity } from '@/lib/cities'

export const dynamic = 'force-dynamic'

export async function GET (request: Request) {
  const city = new URL(request.url).searchParams.get('city') || undefined
  if (city && !isEventCity(city)) return Response.json({ error: 'Invalid city' }, { status: 400 })
  const events = await getCalendarEvents(city && isEventCity(city) ? city : undefined)
  return Response.json({ preview: false, events }, { headers: { 'Cache-Control': 'no-store' } })
}

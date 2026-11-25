import { getCalendarEvents } from '@/lib/calendar'
import { isEventCity } from '@/lib/cities'
import { exportCalendar } from '@/lib/calendar-export'

export const dynamic = 'force-dynamic'

export async function GET (request: Request) {
  const city = new URL(request.url).searchParams.get('city') || undefined
  if (city && !isEventCity(city)) return Response.json({ error: 'Invalid city' }, { status: 400 })
  const selectedCity = city && isEventCity(city) ? city : undefined
  const bytes = await exportCalendar(await getCalendarEvents(selectedCity))
  const filename = city ? `rayven-xperience-${city}-calendar.json` : 'rayven-xperience-calendar.json'
  return new Response(bytes.toString('utf8'), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    }
  })
}

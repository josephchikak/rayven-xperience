import { getPublicContacts } from '@/lib/calendar'

export const dynamic = 'force-dynamic'

export async function GET (request: Request) {
  const slug = new URL(request.url).searchParams.get('event') || undefined
  const contacts = await getPublicContacts(slug)
  return Response.json(contacts, { headers: { 'Cache-Control': 'no-store' } })
}

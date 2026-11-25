import type { Metadata } from 'next'
import { getPublicContacts } from '@/lib/calendar'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Contact directory', description: 'Approved business channels for Abuja events and enquiries.' }

export default async function ContactsPage ({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  const query = (q || '').trim().toLowerCase()
  const contacts = (await getPublicContacts()).filter(contact => `${contact.organisation} ${contact.label}`.toLowerCase().includes(query))

  return <>
    <h1>Contact directory</h1>
    <form action="/contacts" method="get" className="controls">
      <input name="q" aria-label="Find an organisation or contact role" placeholder="Organisation or role" defaultValue={q || ''} />
      <button type="submit">Search</button>
    </form>
    {contacts.length ? contacts.map(contact => <article className="card" key={contact.id}>
      <h2>{contact.organisation}</h2><p>{contact.label} · {contact.value}</p>
    </article>) : <p>No matching approved business contacts.</p>}
  </>
}

import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Page unavailable', description: 'The requested Rayven Xperience calendar page could not be found.' }

export default function NotFound () {
  return <><h1>Page unavailable</h1><p>This page could not be found.</p><Link href="/">Browse calendar</Link></>
}

import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: { default: 'Abuja & Lagos Events · Rayven Xperience', template: '%s · Rayven Xperience' },
  description: 'Find upcoming events in Abuja and Lagos, with current dates and approved booking contacts.',
  icons: { icon: '/rx.png' },
  openGraph: { title: 'Abuja & Lagos Events', description: 'Explore Abuja and Lagos events with Rayven Xperience.', images: ['/rx.png'] }
}

export default function FrontendLayout ({ children }: { children: ReactNode }) {
  return <html lang="en">
    <body>
    <header>
      <Link href="/" className="brand">Abuja &amp; Lagos</Link>
      <nav aria-label="Main navigation">
        <Link href="/">Calendar</Link>
        <Link href="/contacts">Contacts</Link>
      </nav>
      <Image src="/rx.png" alt="Rayven Xperience" width={52} height={52} priority />
    </header>
    <main>{children}</main>
    <footer>
      <p>Events by Rayven Xperience</p>
      <nav aria-label="Legal links"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></nav>
    </footer>
    <Link className="mobile-cta" href="/">Explore events</Link>
    </body>
  </html>
}

import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Privacy', description: 'How the Rayven Xperience calendar handles information and contact details.' }

export default function PrivacyPage () {
  return <><h1>Privacy</h1><p>The public calendar shows only approved business contact channels. Private production contacts remain in the staff workspace.</p><p>For privacy requests, contact Rayven Xperience at <a href="mailto:raytheboffin@gmail.com">raytheboffin@gmail.com</a>.</p></>
}

import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { buildConfig } from 'payload'
import { Users } from './src/collections/Users'
import { Events } from './src/collections/Events'
import { Occurrences } from './src/collections/Occurrences'
import { Organisations } from './src/collections/Organisations'
import { Channels } from './src/collections/Channels'
import { EventChannels } from './src/collections/EventChannels'

const root = dirname(fileURLToPath(import.meta.url))

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: { baseDir: resolve(root) }
  },
  collections: [Users, Events, Occurrences, Organisations, Channels, EventChannels],
  secret: process.env.PAYLOAD_SECRET || '',
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || '' },
    push: false
  }),
  typescript: { outputFile: resolve(root, 'src/payload-types.ts') }
})

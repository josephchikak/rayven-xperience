import { createHash } from 'node:crypto'
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import type { CalendarEvent } from './calendar'

export async function exportCalendar (events: CalendarEvent[]): Promise<Buffer> {
  for (const key of ['AWS_REGION', 'AWS_ENDPOINT_URL_S3', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY']) {
    if (!process.env[key]) throw new Error(`Missing Neon configuration: ${key}`)
  }

  const bytes = Buffer.from(JSON.stringify(events))
  const digest = createHash('sha256').update(bytes).digest('hex')
  const target = { Bucket: 'uploads', Key: `rayven-xperience/exports/${digest}.json` }
  const storage = new S3Client({
    region: process.env.AWS_REGION,
    endpoint: process.env.AWS_ENDPOINT_URL_S3,
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!
    }
  })

  try {
    let object
    try {
      object = await storage.send(new GetObjectCommand(target))
    } catch (error) {
      if (!(error instanceof Error) || !['NoSuchKey', 'NotFound'].includes(error.name)) throw error
      await storage.send(new PutObjectCommand({ ...target, Body: bytes, ContentType: 'application/json' }))
      object = await storage.send(new GetObjectCommand(target))
    }
    const stored = Buffer.from(await object.Body!.transformToByteArray())
    if (!bytes.equals(stored)) throw new Error('Calendar export integrity check failed')
    return stored
  } finally {
    storage.destroy()
  }
}

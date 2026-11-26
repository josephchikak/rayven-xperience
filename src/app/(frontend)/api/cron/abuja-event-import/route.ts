import { timingSafeEqual } from 'node:crypto'
import { ImportStageError, importAbujaQueue } from '@/lib/abuja-event-import'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET (request: Request) {
  const secret = process.env.CRON_SECRET
  const authorization = request.headers.get('authorization') || ''
  const expected = `Bearer ${secret || ''}`
  if (!secret || authorization.length !== expected.length || !timingSafeEqual(Buffer.from(authorization), Buffer.from(expected))) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const modeParam = new URL(request.url).searchParams.get('mode')
  if (modeParam && !['dry-run', 'one'].includes(modeParam)) return Response.json({ error: 'Invalid mode' }, { status: 400 })
  const account = process.env.GOOGLE_SERVICE_ACCOUNT_JSON
  const spreadsheetId = process.env.ABUJA_QUEUE_SPREADSHEET_ID
  const apiKey = process.env.PAYLOAD_EDITOR_API_KEY
  if (!account || !spreadsheetId || !apiKey) return Response.json({ error: 'Importer is not configured' }, { status: 503 })

  try {
    const mode = modeParam === 'dry-run' || modeParam === 'one' ? modeParam : 'all'
    const baseUrl = process.env.NODE_ENV === 'production' ? 'https://rayven-xperience.vercel.app' : new URL(request.url).origin
    const result = await importAbujaQueue(mode, baseUrl, { account, spreadsheetId, apiKey })
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    const stage = error instanceof ImportStageError ? error.stage : 'unexpected'
    const status = error instanceof ImportStageError ? error.status : undefined
    console.error('Abuja event import failed', { stage, ...(status === undefined ? {} : { status }) })
    return Response.json({ error: 'Import failed; check server logs for service status' }, { status: 502, headers: { 'Cache-Control': 'no-store' } })
  }
}

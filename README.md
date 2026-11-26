# Abuja & Lagos Events

Rayven Xperience's Abuja events calendar. The public site runs on Next.js and the staff workspace runs on Payload CMS at `/admin`. Read the [product requirements](docs/PRD.md).

## Requirements

- Node.js 24.22.3 or newer in the supported 24 line
- A Neon project with Postgres and the private `uploads` Object Storage bucket
- Local environment variables from `neon env pull` in ignored `.env.local`
- A locally generated `PAYLOAD_SECRET` in `.env.local` (at least 32 random bytes; do not commit or share it)

Run `npm ci` with the supported Node version. The Neon CLI can link this checkout to a project with `neon init`, then apply the bucket policy in `neon.ts` with `neon deploy`.

## Database setup

Run `npm run db:setup` before starting the app. It applies the checked-in Payload migration and imports source records into Payload collections. The December 2026 source lists contain 68 Abuja listings (69 occurrence windows) and 115 Lagos listings. Saved occurrences appear on the public calendar immediately; Lagos entries retain an evidence label from the source PDF.

Rerunning setup skips records already present in Payload, so later manual edits are preserved. To add source-list entries that are not already in Payload, run `npm run db:sync-seed`. It creates missing event and occurrence records through Payload and leaves existing records unchanged.

Payload stores its tables in Postgres's `public` schema. The old `abuja_radar` schema is left untouched. `npm run db:legacy:setup` remains available only for the previous Node server's schema; the Next.js app does not need it.

## Editing

Run `npm run dev` and open `http://127.0.0.1:3000/admin`. Create the first staff account locally before exposing an admin deployment. Its role is publisher; later accounts default to editor. Staff can add and edit events and occurrences; saving an occurrence makes it public immediately. Publishers can delete records and approve business contact channels. Editors cannot approve contacts.

An event has a stable slug and can have several occurrences. Each occurrence keeps its own city, start day, end day, description, details, category, source, and optional evidence label. Organisations, channels, and event-channel links mirror the previous relational structure. Contact channels start private; a public channel requires a business flag, approver, and approval date.

Saved occurrences and approved business channels appear in the public calendar and the `/api/calendar/*` routes. Choose Abuja or Lagos on the calendar; API and JSON calendar routes accept an optional `city` query parameter. Payload's own `/api/events`, `/api/occurrences`, and other collection endpoints require staff authentication.

## Verify and run

Run `npm test`, `npm run typecheck`, and `npm run build`, then `npm start`. The calendar download at `/calendar.json` is stored under a content-addressed key in the private Neon `uploads` bucket and checked byte for byte before it is served. From another terminal, run `npm run check:neon` against the running app. Set `PORT` for another local port.

Configure `NEXT_PUBLIC_SITE_URL` to the final public origin before deployment so metadata and the sitemap use the live address. Password reset emails need a mail adapter before the admin is exposed publicly.

For the Payload editor API workflow, agent credential setup, and ChatGPT prompt, see [docs/agent-event-intake.md](docs/agent-event-intake.md).

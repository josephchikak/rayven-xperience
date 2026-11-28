# Abuja Radar Next.js and Payload conversion

## Missing event flyers follow-up

- [x] Inspect live branch, migration, records, and source imagery
- [x] Add regression coverage and backfill missing existing flyer URLs
- [x] Place responsive flyer above event description
- [x] Run tests, typecheck, and build
- [x] Deploy after migration check and verify live desktop and mobile event page
- [x] Record results, including remote branch and any blocker

### Review

The production database already had the checked-in flyer migration. Three existing Abuja occurrences received poster URLs from their matching source pages using a conditional, flyer-only update: Abuja Fashion Cocktail, Capitol Film Fest IV, and A Night with the King. The official Renewed Hope event site confirmed the listing but did not expose a verified flyer, so its description remains visible without an image. All 21 tests, typecheck, and the build passed on Node 24.22.3. Commit `b0de761` was pushed to both `abuja-flyers` and `main` after checking the remote tips; Vercel reported a successful production deployment. The live calendar API now returns three flyer URLs. Clicking Capitol Film Fest IV from the live calendar showed the image above the description on desktop, and a 400 px mobile emulation displayed the full poster without cropping. The remaining content gap is the unavailable verified Renewed Hope flyer.

## Abuja flyer update

- [x] Confirm branch base and inspect import, schema, public projection, and detail page
- [x] Add optional header-mapped flyer import and regression coverage
- [x] Add occurrence field, nullable migration, generated types, and public projection
- [x] Render direct images or flyer links on event details
- [x] Run tests and typecheck, and review diff
- [x] Push `abuja-flyers` and verify remote commit

### Flyer review

`npm test` passes all 20 tests, `npm run typecheck` passes, and `npm run build` succeeds. The generated migration adds one nullable column. The first pushed commit was verified against the remote ref. Production migration and deployment remain pending review.

- [x] Inspect the existing app, database schema, seed, and Neon handoff
- [x] Confirm supported Node, Next.js, and Payload versions from official docs
- [x] Install the compatible application dependencies and configure Next.js and Payload
- [x] Define authenticated collections for events, occurrences, organisations, and channels
- [x] Add a safe, repeatable import from the legacy Neon schema that preserves editorial state
- [x] Render the public calendar and contacts from Payload-managed data
- [x] Keep the published calendar export in the private Neon uploads bucket
- [x] Verify schema, import, access rules, tests, build, and local HTTP behavior
- [x] Retry live Neon setup and checks; record any external blocker

## Review

The original handoff matched the checkout byte for byte before conversion. The Neon CLI linked and deployed the production policy, preserving `neon.ts`. Production was empty before migration; Payload created its schema and imported 54 events with 56 draft occurrences. A local repeat import added zero records. A fresh local database accepted the migration. Authenticated local HTTP tests created and published an event and excluded drafts and private contacts from public routes. The final build succeeded, all seven tests passed, TypeScript passed, and `npm run check:neon` reported both live PASS lines. The built app is running on localhost port 3200.

At the time of the first review, the first production CMS account was still to be created through `/admin`. A second migration set the default role for later accounts to editor. Password reset email requires a mail adapter before exposing the admin publicly. The npm production audit had five moderate advisories with no upstream fix available; it had no high or critical advisories. GitHub was not changed.

## Empty calendar follow-up

- [x] Inspect current Git changes, calendar queries, and running server
- [x] Check live Payload data without exposing credentials
- [x] Make the existing agenda visible when it contains events
- [x] Build with Node 24 and start the current app
- [x] Verify the public calendar, Payload admin, and live Neon checks
- [x] Record results and any unresolved blocker

### Follow-up review

The live database now has one Payload user, 179 events, and 184 occurrences: 69 Abuja and 115 Lagos. All listed dates begin in December 2026. The previous local server was still running code that queried the removed `occurrences.state` column, so the site returned HTTP 500 against the current schema. Rebuilding with Node 24 and restarting port 3200 resolved that mismatch. The Abuja home page returns HTTP 200, defaults to December, and renders 68 cards in an open agenda; the all-city API returns 184 events and `/admin` returns HTTP 200. Twelve tests, TypeScript, and the build pass. `npm run check:neon` passes both live Postgres and byte-for-byte private object storage checks. The current checked-in migration removes publication status, and the current README states that saved occurrences appear publicly immediately. No database rows or GitHub state were changed during this follow-up.

## Daily agent event connection

Design: Let a dedicated editor account use Payload's existing Events and Occurrences APIs. Enable Payload's per-user API key in the Users collection. Keep the key in a connected agent tool, not client code or its prompt. Deduplicate by the public calendar and use the normal Payload staff workflow for new records. Do not touch Vercel or GitHub.

- [x] Inspect current Payload collections, access rules, public projection, and ChatGPT tool constraints
- [x] Drop the unnecessary custom endpoint, MCP server, and plugin attempt
- [x] Enable Payload API keys and review the generated additive migration
- [x] Document the agent prompt and exact editor API workflow
- [ ] Run tests, typecheck, build, and inspect the final diff
- [x] Record what remains for the owner to connect in ChatGPT and deploy

### Agent connection review

Payload API keys are enabled for the existing Users collection. The generated migration was trimmed to add only three nullable API-key columns; its snapshot reflects the current schema. The obsolete custom event endpoint and MCP plugin attempt were removed. The owner's existing calendar edits remain untouched. All 12 tests and standalone TypeScript check pass. The production migration could not be applied from this terminal because the Neon host did not resolve. A write-capable ChatGPT tool or authenticated Payload browser session still needs to be configured for the daily agent, and the local changes still need deployment by the owner. No production rows or GitHub state were changed.

## Abuja Event Queue importer

- [x] Read intake docs, collections, Next route guidance, and existing status
- [x] Implement authenticated Google Sheets to Payload importer with header mapping and strict eligibility
- [x] Add dry-run and one-event modes, plus concurrent retry handling through seedKey uniqueness
- [x] Test authorization and eligibility; verify modes and retry paths by code review
- [x] Run tests, typecheck, build, and document smoke tests; leave cron unscheduled

### Importer review

The route is present in the production build. All 15 tests, TypeScript, and the build pass. The route checks CRON_SECRET before making external requests. It reads the sheet's header row, skips unverified, past, non-Abuja, and incomplete rows, and writes through Payload's editor API. The unique occurrence seedKey prevents concurrent duplicate inserts. No Vercel schedule was added. Live smoke tests remain pending deployment and access to the production variables.

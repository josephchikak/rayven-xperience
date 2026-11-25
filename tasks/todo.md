# Abuja Radar Next.js and Payload conversion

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

The first production CMS account is still to be created through `/admin`. A second migration sets the default role for later accounts to editor; Neon production has that default and still holds 56 drafts. Password reset email requires a mail adapter before exposing the admin publicly. The npm production audit has five moderate advisories with no upstream fix available; it has no high or critical advisories. GitHub was not changed.

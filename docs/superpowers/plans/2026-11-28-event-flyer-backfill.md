# Event flyer backfill implementation plan

## Goal

Show a verified flyer above the description on an event detail page, while preserving responsive width and the source image's aspect ratio. Fill missing flyer URLs on existing Abuja occurrences without changing other fields or replacing an existing flyer.

## Current state

- Branch `abuja-flyers` contains the flyer field, migration, import, and rendering from commit `63f6f4d` (the local equivalent of the referenced feature commit).
- Production has the `flyer_url` column and recorded migration, but all 187 occurrences have an empty flyer URL.
- The importer skips duplicate public keys before loading their occurrence record.

## Tasks

- [x] Add a failing importer regression test: verified queue URL updates an existing occurrence with empty flyer, while a populated flyer and unrelated fields remain untouched.
- [x] Update duplicate handling to find the existing occurrence, patch only `flyerUrl` when empty, and preserve dry-run and one-event behavior.
- [x] Move the detail page's inline image before the description and confirm responsive styling remains aspect-ratio preserving.
- [x] Run the full tests, typecheck, and build on supported Node 24.
- [x] Check live source and database, apply a verified flyer to an existing event only if one can be authenticated, then deploy and verify the page on desktop and mobile.
- [x] Confirm the remote branch state before pushing and record the final result and any blocker.

## Review focus

- Existing records without `seedKey` still match by event slug, city, and start date.
- No row with a nonempty flyer is overwritten.
- No unverified or invalid queue URL is backfilled.
- The update body contains only `flyerUrl`.
- A missing flyer leaves the description visible.

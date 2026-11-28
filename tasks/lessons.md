# Lessons

- For a missing flyer report, verify the live event detail page and production flyer data together. A rendered image component does not help when existing occurrences have no flyer URL or production still serves an older projection.

- When imported events are stored as drafts, check what the public query and the built server actually render before telling the user that import alone makes the site populated
- After a user reports an empty page, verify the live HTTP response, active process, and current build together; source code and a previously running server may differ
- Preserve local calendar edits when correcting visibility, and keep the first event list visible without requiring the visitor to discover an expandable section
- A schema migration and an old `next start` process can coexist after a build; check the process logs and restart it before attributing an HTTP 500 to missing data
- When the user describes an agent as a normal team member, start with Payload's existing editor account and collection API. Do not add a second intake service or request Vercel access unless the existing path cannot meet the need
- For multi-stage server importers, include safe stage and upstream status diagnostics from the start so a generic 502 can be traced without exposing credentials or upstream response bodies

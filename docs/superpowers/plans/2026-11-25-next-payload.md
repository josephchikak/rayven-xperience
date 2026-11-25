# Abuja Radar Next.js and Payload Implementation Plan

> **For agentic workers:** Implement the tasks in order and verify each completed behavior before moving on.

**Goal:** Let Rayven staff add and edit Abuja events in Payload while the Next.js calendar reads published records from Neon Postgres.

**Architecture:** Keep the existing `abuja_radar` tables as the untouched legacy source. Payload owns new tables in Postgres and imports legacy records once, preserving state and source edits. Next.js server components and public calendar routes read a projection of Payload records. The published JSON export remains content addressed in Neon's private `uploads` bucket.

**Tech stack:** Node 24.22.3+, Next.js 16.4.5, React 19.2, Payload 3.93, Postgres, Neon Object Storage.

**Spec:** [Abuja Radar product requirements](../../PRD.md) and the user's request to convert this checkout to Next.js with Payload CMS.

## Global constraints

- Keep all 56 imported occurrences as drafts unless the legacy database already has an editorial state for them.
- Never overwrite a Payload record during a repeat import.
- Only authenticated staff can use the CMS collections; only publishers can publish occurrences or approve business contacts.
- Public routes and pages return published occurrences and approved business contacts only.
- Keep Neon credentials in ignored local environment files and leave GitHub unchanged.

## Tasks

1. Install compatible dependencies; add Next and Payload config, admin routes, environment checks, and scripts. Verify TypeScript config and admin compilation.
2. Add Events, Occurrences, Organisations, Channels, and Users collections. Verify required fields, relationship schema, draft defaults, and access decisions with tests.
3. Generate the Payload migration against local Postgres. Add a repeatable import that reads the old schema when present and otherwise reads the 56-record seed. Verify reruns and publication state preservation.
4. Replace the public Node server with server-rendered Next calendar, details, contacts, and public JSON routes. Verify date selection and private contact exclusion.
5. Move the content-addressed calendar export to the published Payload projection, retain private bucket verification, and update the Neon service check.
6. Run tests, typecheck, build, local HTTP checks, and live Neon checks if connectivity permits. Record exact blockers and review results in `tasks/todo.md`.

## Review focus

- A published occurrence must still have a reachable event detail after an individual date changes.
- A repeat import must not overwrite a manual CMS edit.
- A draft or withdrawn occurrence must never appear in public results or export.
- A private contact value must never be returned by public routes.
- A calendar download must match the private bucket object's bytes.

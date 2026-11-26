# Daily event agent through Payload

The agent adds events the same way an editor does: create an Event and its dated Occurrence in Payload. The public calendar reads saved occurrences from the same database, so a successful save makes an occurrence visible without a separate import.

## Connect an editor

1. Deploy the `Users` API-key setting and run the checked-in Payload migration before enabling the agent. This adds API-key fields to the existing users table
2. In `https://rayven-xperience.vercel.app/admin`, have a publisher create a dedicated user with the `editor` role for the agent. Do not use a publisher account
3. On that user's Payload page, generate an API key. Payload displays it once. Store it only in the ChatGPT tool or connected app's credential settings, never in a prompt, browser-side JavaScript, Git, or chat
4. Configure the agent's HTTP tool to send `Authorization: users API-Key <key>` for requests to Payload. Use HTTPS and `Content-Type: application/json` for POST requests. If the ChatGPT agent has an authenticated browser tool instead, it can sign into Payload Admin as that editor and add records there. An ordinary ChatGPT prompt cannot create either tool or grant the login
5. Test the connection with an authenticated read of `GET /api/events?limit=1`. A 200 response confirms the API key works. Then create one real, verified new event through the workflow below and confirm it appears at `GET /api/calendar/events`. Do not add a fictitious public test event

The editor role can create and edit events and occurrences, but cannot delete them or approve contact channels. An API key has the same permissions as its user. Revoke or regenerate it in Payload if the agent should lose access.

## Payload workflow

Read `GET https://rayven-xperience.vercel.app/api/calendar/events` first. It returns `{ "events": [...] }` with each occurrence's `slug`, `name`, `city`, `start_day`, and `end_day`. Compare by event identity, city, and date; a concert on a different date may be a new occurrence of an existing event.

For a verified candidate not on the calendar:

1. Find its event by stable slug: `GET /api/events?where[slug][equals]=the-slug&limit=1`. Payload returns `{ "docs": [...] }`
2. If it does not exist, `POST /api/events` with `{ "slug": "the-slug", "name": "Event name" }`. The response has a `doc.id`
3. `POST /api/occurrences` with the event ID. Required fields are `event`, `city` (`abuja` or `lagos`), `startDay`, `endDay` (`YYYY-MM-DD`), `description`, `details`, and `category`. Include the public `source` URL and `evidence` (`organiser`, `reported`, or `unverified`)
4. Read the public calendar again to verify the saved occurrence. If any write fails, report it; do not claim it appeared

Example occurrence body, using an event ID returned by Payload:

```json
{
  "event": 123,
  "city": "abuja",
  "startDay": "2027-02-14",
  "endDay": "2027-02-14",
  "description": "A short factual description from the source",
  "details": "Confirmed venue and time from the source",
  "category": "Live music",
  "source": "https://organiser.example/events/example",
  "evidence": "organiser"
}
```

If the source does not establish a required field, hold the candidate for human review. A slug is unique across events; adding another date to the same event uses its existing ID. Never update an existing occurrence to make a retry succeed. Payload's normal API will reject invalid fields or duplicate slugs, but the agent must check for duplicate occurrences before writing.

## Prompt for the ChatGPT agent

```text
Every day, using the Africa/Lagos date, look for newly announced upcoming public events in Abuja and Lagos for Rayven Xperience.

Use current organiser, venue, or ticket pages as evidence. Confirm the event name, city, date, and source URL on an actual page, not only a search snippet. Do not invent times, venues, prices, descriptions, or links. If dates or locations conflict, put the candidate in the review list and do not add it.

Read https://rayven-xperience.vercel.app/api/calendar/events and compare each candidate with existing names, cities, and start dates. Ignore duplicates. A different occurrence date for an existing event can be added under the existing event.

For each verified new occurrence, use the connected authenticated Payload tool or your signed-in Payload Admin browser at https://rayven-xperience.vercel.app/admin. Find or create the Event with a stable lowercase hyphenated slug and its true name. Then create the Occurrence with event, city, startDay, endDay, description, details, category, source, and evidence. Use YYYY-MM-DD dates. The city must be abuja or lagos. Set evidence to organiser for an organiser or official ticket source, reported for a third-party listing, or unverified only if the listing itself has pending details. Never change or delete an existing record. Verify each successful save by reading the public calendar again.

If you do not have an authenticated Payload browser session or a connected HTTP tool that can make Payload API requests, stop and report that the write connection is missing. Never ask me to paste credentials in chat. Never put a key in your prompt, output, or a URL. On a 401 or 403 response, stop and report an authentication problem. On a validation or duplicate error, leave existing records unchanged and list the candidate for human review.

At the end, report the number added and verified on the site, the number already listed, and the candidates needing review, with source links. Do not say an event was added unless the Payload write succeeded and the public calendar shows it.
```

ChatGPT scheduled tasks do not support custom GPTs. A daily task needs a write-capable connected app or tool available in that scheduled run, or a browser session that the run can use. Test one real event in a manual run before relying on the daily schedule. The prompt alone cannot activate unattended writes.

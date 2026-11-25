# Abuja & Lagos Events
## Product requirements · v0.2 · Contact policy approved
Rayven Xperience · 25 November 2026

### 1. Product decision

Build a mobile-first events website where a visitor can choose Abuja or Lagos, select a date, see the listings for that day, open an event and find the right person or channel for tickets, reservations or enquiries. Give Rayven’s editors one database to maintain the calendar, event pages and contact directory. December 2026 is the first edition. The product should work for any month.

The December 2026 source lists contain Abuja and Lagos events with different levels of evidence. The website gives each event a stable link that Rayven can share and makes source confidence clear to visitors.

**Release goal:** A visitor can go from “What’s on this Saturday?” to an actionable event detail in three actions from the calendar. A saved venue correction appears across the site within one minute.

### 2. Audience and primary journeys

| Person | Starting question | Successful outcome |
| --- | --- | --- |
| Abuja or Lagos resident or visitor | What can I do this weekend in Maitama, Wuse or Lekki? | Choose a city and date, filter by area or interest, compare events and open directions or booking. |
| Guest with a specific plan | Who handles tables for this event? | Open the event, see a contact labelled Reservations, and use the approved phone, WhatsApp or email channel. |
| Rayven producer | Who do we already know at this venue? | Sign in, search the team directory by organisation or role, see linked events and the last verification date. |
| Calendar editor | A promoter moved Friday’s show. What changes? | Update the occurrence and source; the saved correction appears immediately at the same event link. |

### 3. Release scope and requirements

| ID | Surface | Behaviour required for launch |
| --- | --- | --- |
| R1 | Calendar | Offer Abuja and Lagos city selection, previous/next month and Today. Show a short event name and additional count in each occupied date. Selecting a day lists every saved occurrence active that day. Use Africa/Lagos time throughout. |
| R2 | Explore events | Provide a chronological list and calendar views over the same results. Search titles, venues and organisers. Filter by date range, category and neighbourhood. Preserve selections in the URL so a shared link opens the same view. Show a clear reset action when filters return no matches. |
| R3 | Event detail | Show title, short description, date, local time, venue/area, organiser and last-checked date. Show price in naira, booking link, directions and contacts when known. Label pending time, price or venue explicitly. Only display “Free” when a source confirms it. Each event has a stable shareable URL. |
| R4 | Contact directory | Search by organisation, event, venue or role. Each entry explains what the channel handles, such as tickets, tables or general enquiries. A public event links directly to its relevant approved contact. If none exists, show the official event source where available. |
| R5 | Editorial workspace | Authenticated staff can create and edit events, reuse venues and contacts, add occurrences and record sources. Saving an occurrence makes it public immediately; there is no draft or publish step. Publishers can delete records and approve public contact channels. |
| R6 | Changes and history | Display a prominent status for postponed, rescheduled or cancelled events. Keep the detail URL live with the latest notice. Remove obsolete booking actions. Retain past editions by month and exclude past events from upcoming results by default. |
| R7 | Reliable updates | Store changes in a persistent database. Calendar, directory and detail views read the same saved records. Validate writes, protect against overwriting a newer edit and retain recoverable backups. Editors can update listings without a code deployment. |

**Approved contact policy · 25 November 2026.** Visitors can browse approved business channels without an account. Named personal contacts, direct numbers, sourcing notes and relationship history default to team-only. Visibility applies to each channel: an organiser may have a public booking inbox and a private production number. Public responses, search results and page metadata must all enforce the same rule.

### 4. Event and contact records

| Record | Minimum information and relationships |
| --- | --- |
| Event | Stable ID and slug, title, description, categories, organiser. Optional artwork, entry policy, source and booking URL. One event can have several dated occurrences. |
| Occurrence | Event ID, city, local start date, optional start/end time and end date, time zone, venue, evidence label and change note. Support date-only, multi-day, overnight and individually rescheduled occurrences. Every saved occurrence appears publicly. |
| Organisation and venue | Reusable organisation name and type. Venue stores name, neighbourhood, address and verified map link when available. Different organisers can use the same venue. |
| Contact and channel | Name or desk, role, related organisation, typed channel, value, public/team visibility, verification date and source. Event-contact links state the purpose for that event and may override the usual desk. |
| Source and review | Source URL or internal reference, source type, claims supported, checked date and checking editor. Show evidence labels so reported, unverified, date-corrected and conflicting entries are not mistaken for confirmed details. |
| Change history | Record ID, editor, timestamp, fields changed, previous values and reason. Keep source notes and internal history restricted. |

**Calendar rule.** Count distinct occurrences per local day. A three-day fair appears on each day and opens the same detail page. An overnight show carries its start date and a next-day finish label. A recurring series such as Euphoria Saturdays shares an event record while each announced Saturday has its own occurrence. A change on 12 December must leave 5 and 19 December intact. Give a postponed event with an unknown replacement date a status page and remove it from active date counts.

### 5. Editorial workflow and launch data

1. **Intake.** Import the December Abuja and Lagos lists. Preserve source links, dates and evidence labels. Match by title, organiser and date. Flag possible duplicates for a person to resolve.
2. **Evidence.** Keep organiser/ticket, reported, unverified, corrected-date and status-conflict labels visible. Listings with unverified details remain clearly marked so visitors can assess them; conflicting status must not be presented as confirmed.
3. **Save.** Events and occurrences become public as soon as staff save them. Contacts remain private until a publisher explicitly approves a channel for public use.
4. **Maintain.** Provide a queue for approaching events with missing details, stale contacts or conflicting sources. For launch, propose a weekly review and a final check within 48 hours of each event. The editor records the outcome. Automated ingestion and outbound reminders can follow after the team establishes its review cadence.
5. **Reconcile.** Account for all 68 Abuja and 115 Lagos source listings, preserve their evidence distinctions, and do not infer an official partnership from inclusion.

### 6. Interface and accessibility

Carry the official Rayven Xperience artwork and the orange, frosted-glass calendar into the site. The month grid is the overview. On small screens, place a readable agenda directly below the selected day and allow a one-tap switch to list view. Reserve space for a change notice above an event’s booking action. Clearly separate the public site from the staff workspace.

Design for keyboard navigation, visible focus, descriptive contact links, screen-reader labels for dates and counts, and text labels alongside status colours. Target at least 4.5:1 contrast for normal text. Supply an opaque card fallback for browsers that cannot render the glass treatment. Load event imagery after essential dates and text.

### 7. Launch acceptance

- Switching between Abuja and Lagos retains the selected city through month navigation, search and event detail links. Selecting a date returns that city's saved occurrences only.
- Moving one recurring occurrence updates the old and new dates, list results and detail page. An older share link still opens the corrected information.
- A mobile visitor can find an event and reach an approved booking or enquiry channel without signing in. Missing channels have no empty buttons.
- A signed-out visitor cannot retrieve team-only contact details through a page, URL, API response or search. An editor without approval permission cannot make a contact public.
- A ticket URL change survives an app restart and appears publicly within the proposed one-minute target. If two editors update the same record, the second sees a conflict and can review before saving.
- Evidence labels remain visible on the public event card and detail page. Test a backup restoration before opening the site to visitors.
- The team reconciles the December import, checks a phone-sized calendar and validates navigation, approved links, empty dates and undated postponements.

### 8. Measures and delivery

Measure calendar-to-detail visits, booking/contact clicks per detail visit, saved listings with a current source, stale contact count and time from a reported change to save. Capture event ID and action type for engagement metrics. Keep phone numbers, email addresses and message contents out of analytics. Establish baselines in the first month; a booking-link click measures intent, not a completed sale.

**Delivery sequence once the repository exists**

1. **Foundation:** agree contact visibility and publisher ownership. Define database migrations, access roles and seed import. Test multi-day, overnight and recurring examples.
2. **Read-only pilot:** build the month/day browser, event detail and approved public directory. Validate the experience with December records on mobile.
3. **Editorial release:** add staff editing, source checks and change history. Reconcile the import, test permissions and run the launch checks above. Saving an event immediately shows it in the public calendar.

**Later candidates:** organiser submissions with moderation, saved events, reminders, additional cities and sponsored placements. Ticket checkout, payments and organiser self-publishing are outside the proposed first release.

**Decisions for Rayven before implementation:** name the first editor and publisher. “Abuja & Lagos Events” is the working product name. Hosting, database provider and application stack can be selected when the repository is ready.

**Source:** [Abuja Detty December 2026, 15-page calendar](https://chatgpt.com/library?file_id=libfile_bdc97529465c8191a4582ab8305eb929&account_id=personal).

CREATE TABLE IF NOT EXISTS events (
 id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS occurrences (
 id INTEGER PRIMARY KEY, event_id INTEGER NOT NULL REFERENCES events,
 seed_key TEXT UNIQUE, start_day TEXT NOT NULL, end_day TEXT NOT NULL CHECK(end_day>=start_day),
 description TEXT NOT NULL, details TEXT NOT NULL, category TEXT NOT NULL,
 source TEXT, state TEXT NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','published','withdrawn')));
CREATE TABLE IF NOT EXISTS organisations (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS channels (
 id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL REFERENCES organisations,
 label TEXT NOT NULL, business INTEGER NOT NULL DEFAULT 0 CHECK(business IN(0,1)),
 value TEXT NOT NULL, visibility TEXT NOT NULL DEFAULT 'private' CHECK(visibility IN('private','public')),
 approved_by TEXT, approved_at TEXT,
 CHECK(visibility='private' OR (business=1 AND length(trim(coalesce(approved_by,'')))>0 AND approved_at IS NOT NULL)));
CREATE TABLE IF NOT EXISTS event_channels (
 event_id INTEGER NOT NULL REFERENCES events, channel_id INTEGER NOT NULL REFERENCES channels,
 PRIMARY KEY(event_id,channel_id));
CREATE VIEW IF NOT EXISTS public_channels AS SELECT c.id,o.name organisation,c.label,c.value
 FROM channels c JOIN organisations o ON o.id=c.org_id WHERE c.visibility='public' AND c.business=1;

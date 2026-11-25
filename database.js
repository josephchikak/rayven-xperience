import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
export function openDatabase(filename){
  const db=new DatabaseSync(filename);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
  db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
  return db;
}
export function seed(db){
  const rows=JSON.parse(readFileSync(new URL('./seed/december-2026.json',import.meta.url)));
  const event=db.prepare('INSERT INTO events(slug,name) VALUES(?,?) ON CONFLICT(slug) DO NOTHING');
  const occurrence=db.prepare('INSERT INTO occurrences(event_id,seed_key,start_day,end_day,description,details,category,source) SELECT id,?,?,?,?,?,?,? FROM events WHERE slug=? ON CONFLICT(seed_key) DO NOTHING');
  db.exec('BEGIN IMMEDIATE');
  try{
    for(const r of rows){
      event.run(r.slug,r.name);
      occurrence.run(r.slug+'@'+r.start,r.start,r.end,r.description,r.details,r.category,r.source,r.slug);
    }
    db.exec('COMMIT');
  } catch(error){db.exec('ROLLBACK');throw error;}
}
export function listings(db,preview){
  return db.prepare(`SELECT e.slug,e.name,o.start_day,o.end_day,o.description,o.details,o.category,o.source
    FROM occurrences o JOIN events e ON o.event_id=e.id WHERE o.state='published' OR (? AND o.state='draft')
    ORDER BY o.start_day,e.name`).all(Number(preview));
}

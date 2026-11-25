import test from 'node:test';
import assert from 'node:assert/strict';
import {openDatabase,seed,listings} from './database.js';
test('repeat import, recurring occurrences, draft isolation and approved contacts',()=>{
 const db=openDatabase(':memory:');seed(db);seed(db);
 assert.equal(listings(db,false).length,0);assert.equal(listings(db,true).length,69);
 assert.equal(listings(db,true).filter(r=>r.slug==='euphoria-saturdays').length,3);
 db.exec("INSERT INTO organisations VALUES(1,'Venue'); INSERT INTO channels(org_id,label,value) VALUES(1,'Producer','private');");
 assert.equal(db.prepare('SELECT * FROM public_channels').all().length,0);
 assert.throws(()=>db.exec("UPDATE channels SET visibility='public'"));
 db.exec("INSERT INTO channels(org_id,label,business,value,visibility,approved_by,approved_at) VALUES(1,'Reservations',1,'business desk','public','Publisher',CURRENT_TIMESTAMP)");
 assert.deepEqual(db.prepare('SELECT value FROM public_channels').all().map(r=>r.value),['business desk']);db.close();
});

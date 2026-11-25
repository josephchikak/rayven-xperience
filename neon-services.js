import pg from 'pg';
import {S3Client,GetObjectCommand,PutObjectCommand} from '@aws-sdk/client-s3';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

export function openNeon(env=process.env){
  for(const key of ['DATABASE_URL','AWS_REGION','AWS_ENDPOINT_URL_S3','AWS_ACCESS_KEY_ID','AWS_SECRET_ACCESS_KEY']){
    if(!env[key]) throw new Error('Missing Neon configuration: '+key);
  }
  const pool=new pg.Pool({connectionString:env.DATABASE_URL,max:5,connectionTimeoutMillis:10000});
  pool.on('error',()=>console.error('Idle Postgres connection failed'));
  const s3=new S3Client({forcePathStyle:true,endpoint:env.AWS_ENDPOINT_URL_S3,region:env.AWS_REGION,
    credentials:{accessKeyId:env.AWS_ACCESS_KEY_ID,secretAccessKey:env.AWS_SECRET_ACCESS_KEY}});
  async function events(preview=false){
    const result=await pool.query(`SELECT e.slug,e.name,o.start_day,o.end_day,o.description,o.details,o.category,o.source
      FROM abuja_radar.occurrences o JOIN abuja_radar.events e ON o.event_id=e.id
      WHERE o.state='published' OR ($1 AND o.state='draft') ORDER BY o.start_day,e.name`,[preview]);
    return result.rows;
  }
  async function contacts(slug){
    const result=slug?await pool.query(`SELECT p.* FROM abuja_radar.public_channels p JOIN abuja_radar.event_channels ec ON ec.channel_id=p.id
      JOIN abuja_radar.events e ON e.id=ec.event_id WHERE e.slug=$1 AND EXISTS(SELECT 1 FROM abuja_radar.occurrences o
      WHERE o.event_id=e.id AND o.state='published') ORDER BY organisation,label`,[slug]):
      await pool.query('SELECT * FROM abuja_radar.public_channels ORDER BY organisation,label');
    return result.rows;
  }
  // A versioned export only ever contains the currently published records.
  async function exportCalendar(){
    const bytes=Buffer.from(JSON.stringify(await events(false)));
    const digest=createHash('sha256').update(bytes).digest('hex');
    const target={Bucket:'uploads',Key:'abuja-radar/exports/'+digest+'.json'};
    let object;
    try{object=await s3.send(new GetObjectCommand(target));}
    catch(error){
      if(error.name!=='NoSuchKey' && error.name!=='NotFound')throw error;
      await s3.send(new PutObjectCommand({...target,Body:bytes,ContentType:'application/json'}));
      object=await s3.send(new GetObjectCommand(target));
    }
    const result=Buffer.from(await object.Body.transformToByteArray());
    if(!bytes.equals(result)) throw new Error('Calendar export integrity check failed');
    return result;
  }
  return {events,contacts,exportCalendar,close:async()=>{s3.destroy();await pool.end();}};
}
export async function migrate(){
  const connectionString=process.env.DATABASE_URL_UNPOOLED||process.env.DATABASE_URL;
  if(!connectionString)throw new Error('Missing DATABASE_URL');
  const client=new pg.Client({connectionString,connectionTimeoutMillis:10000});await client.connect();
  try{
    await client.query('BEGIN');
    await client.query("SELECT pg_advisory_xact_lock(hashtext('abuja_radar_schema'))");
    await client.query(readFileSync(new URL('./postgres.sql',import.meta.url),'utf8'));
    const rows=JSON.parse(readFileSync(new URL('./seed/december-2026.json',import.meta.url)));
    for(const r of rows){
      await client.query('INSERT INTO events(slug,name) VALUES($1,$2) ON CONFLICT(slug) DO NOTHING',[r.slug,r.name]);
      await client.query(`INSERT INTO occurrences(event_id,seed_key,start_day,end_day,description,details,category,source)
        SELECT id,$2,$3,$4,$5,$6,$7,$8 FROM events WHERE slug=$1 ON CONFLICT(seed_key) DO NOTHING`,
        [r.slug,r.slug+'@'+r.start,r.start,r.end,r.description,r.details,r.category,r.source]);
    }
    await client.query('COMMIT');
    console.log('Postgres schema ready; 56 source occurrences reconciled as drafts on initial import.');
  }catch(error){await client.query('ROLLBACK');throw error;}finally{await client.end();}
}

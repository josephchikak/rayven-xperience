import http from 'node:http';
import {readFileSync,mkdirSync} from 'node:fs';
import {openDatabase,seed,listings} from './database.js';
const preview=process.argv.includes('--preview');
const cloud = process.env.DATABASE_URL ? (await import('./neon-services.js')).openNeon() : null;
if(!cloud && process.env.AWS_ENDPOINT_URL_S3)throw new Error('Incomplete Neon configuration: missing DATABASE_URL');
let db;
if(!cloud){
  mkdirSync('data',{recursive:true});
  db=openDatabase(process.env.RADAR_DB || 'data/radar.sqlite');seed(db);
}
const assets=new Map(Object.entries({'/':['index.html','text/html'],'/app.js':['app.js','text/javascript'],'/style.css':['style.css','text/css'],'/rx.png':['rx.png','image/png'],'/amber.webp':['amber.webp','image/webp']}).map(([key,[name,type]])=>[key,[readFileSync(new URL('./public/'+name,import.meta.url)),type]]));
const server=http.createServer(async (req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');
  function send(code,type,value){res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(value);}
  if(req.method!=='GET')return send(405,'text/plain','GET required');
  const json=value=>send(200,'application/json',JSON.stringify(value));
  if(url.pathname==='/api/events')return json({preview,events:cloud?await cloud.events(preview):listings(db,preview)});
  if(url.pathname==='/api/contacts'){
    const slug=url.searchParams.get('event');
    if(cloud)return json(await cloud.contacts(slug));
    return json(slug?db.prepare(`SELECT p.* FROM public_channels p JOIN event_channels ec ON ec.channel_id=p.id JOIN events e ON e.id=ec.event_id WHERE e.slug=? AND EXISTS(SELECT 1 FROM occurrences o WHERE o.event_id=e.id AND o.state='published') ORDER BY organisation,label`).all(slug):db.prepare('SELECT * FROM public_channels ORDER BY organisation,label').all());
  }
  if(url.pathname==='/calendar.json'){
    res.setHeader('Content-Disposition','attachment; filename="abuja-radar.json"');
    return send(200,'application/json',cloud?await cloud.exportCalendar():JSON.stringify(listings(db,false)));
  }
  const asset=assets.get(url.pathname);return asset?send(200,asset[1],asset[0]):send(404,'text/plain','Page unavailable');
 }catch{res.writeHead(503,{'Content-Type':'text/plain'});res.end('Calendar service unavailable');}
});
server.listen(Number(process.env.PORT || 3000),'127.0.0.1',()=>console.log('Abuja Radar on http://127.0.0.1:'+server.address().port));

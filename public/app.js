const app=document.querySelector('#app'), params=new URLSearchParams(location.search);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url=values=>'?'+new URLSearchParams(Object.entries(values).filter(([,v])=>v));
const utc=s=>new Date(s+'T12:00:00Z');
const dateLabel=s=>utc(s).toLocaleDateString('en-GB',{day:'numeric',month:'long',timeZone:'UTC'});
async function get(path){const r=await fetch(path);if(!r.ok)throw Error();return r.json();}
const cards=rows=>rows.map(r=>`<article class="card"><small>${dateLabel(r.start_day)}${r.end_day!==r.start_day?' – '+dateLabel(r.end_day):''}</small><h2><a href="${esc(url({event:r.slug,date:r.start_day}))}">${esc(r.name)}</a></h2><p>${esc(r.details)}</p></article>`).join('');
const contactCards=rows=>rows.map(c=>`<article class="card"><h2>${esc(c.organisation)}</h2><p>${esc(c.label)} · ${esc(c.value)}</p></article>`).join('');
async function render(){
 const {events,preview}=await get('/api/events');
 const notice=preview?'<p class="hint">Local preview · December listings awaiting review</p>':'';
 const q=params.get('q')||'';
 if(params.get('view')==='contacts'){
   const rows=await get('/api/contacts');
   app.innerHTML='<h1>Contact directory</h1><form><input type="hidden" name="view" value="contacts"><input name="q" aria-label="Find an organisation or contact role" placeholder="Organisation or role" value="'+esc(q)+'"><button>Search</button></form>'+(contactCards(rows.filter(c=>(c.organisation+' '+c.label).toLowerCase().includes(q.toLowerCase())))||'<p>No matching approved business contacts.</p>');return;
 }
 if(params.has('event')){
   const rows=events.filter(e=>e.slug===params.get('event'));const r=rows.find(e=>e.start_day===params.get('date'))||rows[0];
   if(!r){app.innerHTML='<h1>Event unavailable</h1><a href="/">Browse calendar</a>';return;}
   const contacts=await get('/api/contacts?event='+encodeURIComponent(r.slug));
   app.innerHTML=notice+`<a href="${esc(url({month:r.start_day.slice(0,7),day:r.start_day}))}">‹ Calendar</a><h1>${esc(r.name)}</h1><article class="card"><b>${dateLabel(r.start_day)}${r.end_day!==r.start_day?' – '+dateLabel(r.end_day):''} · ${r.start_day.slice(0,4)}</b><p>${esc(r.description)}</p><p>${esc(r.details)}</p>${r.source && /^https?:\/\//i.test(r.source)?'<a href="'+esc(r.source)+'">Event source ↗</a>':''}</article>`+contactCards(contacts);return;
 }
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Lagos'}).format(new Date());
 const month=/^\d{4}-(0[1-9]|1[012])$/.test(params.get('month'))?params.get('month'):preview?'2026-12':today.slice(0,7);
 const day=params.get('day')||'';const first=utc(month+'-01'), last=new Date(first);last.setUTCMonth(last.getUTCMonth()+1,0);
 const shift=n=>{const d=new Date(first);d.setUTCMonth(d.getUTCMonth()+n);return d.toISOString().slice(0,7)};
 const matching=events.filter(e=>e.end_day>=month+'-01'&&e.start_day<=last.toISOString().slice(0,10)&&[e.name,e.description,e.details,e.category].join(' ').toLowerCase().includes(q.toLowerCase()));
 let grid=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(s=>'<b>'+s+'</b>').join('')+'<span></span>'.repeat((first.getUTCDay()+6)%7);
 for(let i=1;i<=last.getUTCDate();i++){const key=month+'-'+String(i).padStart(2,'0'),count=matching.filter(e=>e.start_day<=key&&e.end_day>=key).length;grid+=`<a class="day" href="${esc(url({month,day:key,q}))}#agenda" ${key===day?'aria-current="date"':''}>${i}<small>${count?count+(count===1?' event':' events'):''}</small></a>`;}
 const selected=day?matching.filter(e=>e.start_day<=day&&e.end_day>=day):matching;
 app.innerHTML=notice+'<h1>'+first.toLocaleString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})+'</h1><div class="controls"><a class="button" aria-label="Previous month" href="'+esc(url({month:shift(-1),q}))+'">‹</a><a class="button" aria-label="Next month" href="'+esc(url({month:shift(1),q}))+'">›</a><form><input type="hidden" name="month" value="'+month+'"><input name="q" aria-label="Search events or venues" placeholder="Search events or venues" value="'+esc(q)+'"><button>Search</button></form></div><div class="grid">'+grid+'</div><h2 id="agenda">'+(day&&/^\d{4}-\d{2}-\d{2}$/.test(day)?dateLabel(day):'This month')+'</h2>'+(day?'<a href="'+esc(url({month,q}))+'">All dates</a>':'')+(cards(selected)||'<p>No matching listings.</p>');
}
render().then(()=>{if(!params.has('event') && params.get('view')!=='contacts'){const link=document.createElement('a');link.href='/calendar.json';link.textContent='Download published calendar (JSON)';app.append(link);}}).catch(()=>{app.textContent='The calendar could not load. Please refresh to try again.'});

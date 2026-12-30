import {createServer,request,Agent} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {office} from './office.mjs'
export function gateway(port,internal,file,initial,inner){
 const db=new DatabaseSync(file),upstream='http://127.0.0.1:'+internal
 db.exec(`PRAGMA busy_timeout=4000;
 CREATE TABLE IF NOT EXISTS museum_events(token TEXT PRIMARY KEY,kind TEXT,created INTEGER,payload TEXT,status TEXT);
 CREATE TABLE IF NOT EXISTS private_bids(token TEXT PRIMARY KEY, bidder TEXT NOT NULL, design TEXT NOT NULL, amount INTEGER NOT NULL, created INTEGER NOT NULL, closed INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS museum_plans(id TEXT PRIMARY KEY,day TEXT);`)
 const editions=JSON.parse(readFileSync('public/earth-museum/editions.json','utf8'))
 const query=(sql,...args)=>db.prepare(sql).all(...args)
 const get=async path=>{const r=await fetch(upstream+path,{signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error();return r.json()}
 async function products(){
  const [hall,shop]=await Promise.all([get('/api/museum/layout'),get('/api/catalogue')])
  const active=new Set(hall.slots.filter(x=>x.active).map(x=>x.productId))
  return shop.products.filter(p=>p.id==='can'||active.has(p.id)&&Object.hasOwn(editions,p.id)).map(p=>({id:p.id,name:p.name,price:editions[p.id]?.price??p.price,img:editions[p.id]?.img??p.photos[0].src,sizes:p.sizes}))
 }
 // All traffic arrives over loopback. Bound each operation independently.
 const limits=new Map([['enquiry',20],['rating',40],['view',180]])
 const windows=new Map()
 function throttle(op){
  if(!limits.has(op))return 0
  const now=Date.now()
  const recent=(windows.get(op)||[]).filter(t=>now-t<60000)
  if(recent.length>=limits.get(op))return Math.max(1,Math.ceil((recent[0]+60000-now)/1000))
  recent.push(now);windows.set(op,recent);return 0
 }
 const officeRequest=office({db,file,upstream,initial,inner,editions})
 // Serialize checkout requests to this local SQLite worker. Other routes remain independent.
 const checkoutQueue=new Agent({maxSockets:1,maxTotalSockets:1,keepAlive:false})
 const api='/api/collector/'
 return createServer({requestTimeout:30000,headersTimeout:10000,keepAliveTimeout:5000},async(req,res)=>{
 const policy={
  'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin',
  'X-Frame-Options':'SAMEORIGIN','X-Robots-Tag':'noindex, nofollow',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=()'
 }
 for(const [key,value] of Object.entries(policy))res.setHeader(key,value)
 const send=(code,body)=>{res.writeHead(code,{'content-type':'application/json','cache-control':'private, no-store','x-content-type-options':'nosniff'});res.end(JSON.stringify(body))}
 if(!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host))return send(403,{})
 if(/^\/api\/admin\/products(?:[/?]|$)/.test(req.url))return send(404,{message:'Unavailable'})
 if(await officeRequest(req,res,send))return
 if(!req.url.startsWith(api)){
 if(req.url.startsWith('/office/')||req.url.startsWith('/earth-museum/')||req.url.startsWith('/studio/'))res.setHeader('Cache-Control','private, no-store')
  const headers={...req.headers}
  const account=/^\/account\/?(?:\?|$)/.test(req.url),piece=req.url.startsWith('/pieces/'),store=/^\/(?:\?|$)/.test(req.url),panel=/^\/admin\/orders\?/.test(req.url)
  if(store||panel||piece||account){headers['accept-encoding']='identity';delete headers['if-none-match'];delete headers['if-modified-since']}
 // Only the actual loopback Host may influence upstream authentication and origin checks.
 for(const name of Object.keys(headers))if(name==='forwarded'||name.startsWith('x-forwarded-'))delete headers[name]
 const checkout=req.method==='POST'&&/^\/api\/checkout\/?(?:\?|$)/.test(req.url)
 const r=request(upstream,{method:req.method,path:req.url,headers,agent:checkout?checkoutQueue:undefined},r=>{
  const response={...r.headers}
  if(checkout){
   try{
    const count=db.prepare("INSERT INTO office_views VALUES(date('now','+330 minutes'),?,1) ON CONFLICT(day,kind) DO UPDATE SET n=n+1")
    count.run('checkout')
    if(r.statusCode===201)count.run('order')
   }catch{console.warn('Checkout reporting unavailable')}
  }
  delete response['x-powered-by']
  for(const [key,value] of Object.entries(policy))response[key.toLowerCase()]=value
  if(/^\/(admin|account|studio|earth-museum|office|api)([/?]|$)/.test(req.url)||req.headers.cookie||response['set-cookie'])response['cache-control']='private, no-store'
  if(req.url.startsWith('/studio/'))response['content-security-policy']="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
  if((store||panel||piece||account)&&r.statusCode===200&&response['content-type']?.includes('text/html')&&!response['content-encoding']){
   delete response['content-length'];delete response.etag;delete response['transfer-encoding'];response['cache-control']='private, no-store'
   const chunks=[];r.on('data',d=>chunks.push(d));r.on('end',()=>{
    const html=Buffer.concat(chunks).toString()
    const tag='<link rel="stylesheet" href="/office/atelier.css">'+(account?'':piece?'<link rel="stylesheet" href="/office/piece.css"><script defer src="/office/piece.js"></script>':panel?'<link rel="stylesheet" href="/office/panel.css"><script defer src="/office/panel.js"></script>':'<link rel="stylesheet" href="/office/store.css"><script defer src="/office/store.js"></script>')
    res.writeHead(200,response);res.end(html.replace('</head>',tag+'</head>'))
   });return
  }
  res.writeHead(r.statusCode,response);r.pipe(res)
 })
  res.on('close',()=>{if(!res.writableEnded)r.destroy()});req.on('aborted',()=>r.destroy());r.on('error',()=>{if(!res.headersSent)send(503,{message:'Starting private preview'});else res.destroy()});req.pipe(r);return
 }
 try{
 const op=req.url.slice(api.length)
 if(!['products','dashboard','status','plan','bid','redact','view','rating','enquiry'].includes(op))return send(404,{error:'Unknown request.'})
 if(req.headers['sec-fetch-site']==='cross-site')return send(403,{error:'Invalid request origin.'})
 if(req.method==='POST'&&(Number(req.headers['content-length'])>8192))return send(413,{error:'Request too large.'})
 if(['dashboard','status','plan','bid','redact'].includes(op)){
 const auth=await fetch(upstream+'/api/admin/orders',{headers:{cookie:req.headers.cookie||''},redirect:'manual',signal:AbortSignal.timeout(8000)})
 if(auth.status!==200)return send(403,{error:'Sign in as owner first.'})
 await auth.body.cancel()
 }
 if(op==='products'&&req.method==='GET')return send(200,await products())
 if(op==='dashboard'&&req.method==='GET'){
 const productsNow=await products()
 const events=query('SELECT rowid AS ref,kind,created,payload,status FROM museum_events WHERE kind!=? ORDER BY rowid DESC','view').map(e=>({...e,payload:JSON.parse(e.payload)}))
 const views=query("SELECT json_extract(payload,'$.id') AS id,count(*) AS n FROM museum_events WHERE kind='view' GROUP BY 1")
 const orders={
   counts:query('SELECT status,COUNT(*) AS n FROM customer_orders GROUP BY status'),
   recent:query('SELECT id,customer_name,status,created_at,total,payment_status,tracking FROM customer_orders ORDER BY created_at DESC,rowid DESC LIMIT 20'),
   samples:query('SELECT id,status,created_at,product,size,quantity,tracking FROM test_orders ORDER BY created_at DESC,rowid DESC LIMIT 20')
 }
 return send(200,{bids:query("SELECT * FROM private_bids ORDER BY closed,amount DESC,created DESC"),products:productsNow,events,views,orders,plans:query('SELECT * FROM museum_plans')})
 }
 if(req.method!=='POST'||req.headers.origin!=='http://'+req.headers.host||req.headers['content-type']!=='application/json')return send(403,{})
 const retry=throttle(op)
 if(retry){res.setHeader('Retry-After',String(retry));return send(429,{error:'Please wait before retrying.'})}
 const chunks=[];let size=0
 for await(const part of req){size+=part.length;if(size>8192)return send(413,{error:'Request too large.'});chunks.push(part)}
 let b;try{b=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return send(400,{error:'Invalid request body.'})}
 const reject=()=>send(400,{error:'Check your selection and details, then retry.'})
 if(!b||typeof b!=='object')return reject()
 if(op==='redact'){
  if(!Number.isSafeInteger(b.ref)||b.ref<1||b.confirm!=='UB-'+b.ref||!Number.isSafeInteger(b.created))return reject()
  // Keep the reference and product counts, permanently remove contact fields.
  const result=db.prepare(`UPDATE museum_events SET payload=json_object(
   'lines',json_extract(payload,'$.lines'),'redactedAt',?)
   WHERE rowid=? AND created=? AND kind='enquiry' AND status='Closed'
   AND json_extract(payload,'$.redactedAt') IS NULL`).run(Date.now(),b.ref,b.created)
  return send(result.changes?200:409,{ok:!!result.changes})
 }
 if(op==='status'){
 if(!['New','Contacted','Confirmed','Closed'].includes(b.status)||!Number.isInteger(b.ref))return reject()
 const result=db.prepare("UPDATE museum_events SET status=? WHERE rowid=? AND kind='enquiry' AND status=? AND json_extract(payload,'$.redactedAt') IS NULL").run(b.status,b.ref,String(b.previous))
 return send(result.changes?200:409,{ok:!!result.changes})
 }
 const list=await products(),find=id=>list.find(p=>p.id===id)
 if(op==='bid'){
  if(typeof b.token!=='string'||!/^[-a-f0-9]{36}$/.test(b.token))return reject()
  if(typeof b.closed==='boolean'){
   const updated=db.prepare('UPDATE private_bids SET closed=? WHERE token=? AND closed=?').run(+b.closed,b.token,+!b.closed)
   return send(updated.changes?200:409,{ok:!!updated.changes})
  }
  if(typeof b.bidder!=='string'||!b.bidder.trim()||b.bidder.length>80||!Number.isSafeInteger(b.amount)||b.amount<1||b.amount>999999999||!find(b.id)||b.id==='can')return reject()
  const result=db.prepare('INSERT OR IGNORE INTO private_bids(token,bidder,design,amount,created) VALUES (?,?,?,?,?)').run(b.token,b.bidder.trim(),find(b.id).name,b.amount,Date.now())
  return send(result.changes?200:409,{ok:!!result.changes})
 }
 if(op==='plan'){
 if(!find(b.id)||typeof b.day!=='string'||b.day&&(!/^\d{4}-\d\d-\d\d$/.test(b.day)||!Number.isFinite(Date.parse(b.day))||new Date(b.day).toISOString().slice(0,10)!==b.day))return reject()
 db.prepare('INSERT OR REPLACE INTO museum_plans VALUES(?,?)').run(b.id,b.day);return send(200,{ok:true})
 }
 if(!['view','rating','enquiry'].includes(op)||typeof b.token!=='string'||!/^[a-f0-9-]{36}$/.test(b.token))return reject()
 let payload
 if(op==='view'||op==='rating'){
 if(!find(b.id))return reject()
 payload={id:b.id}
 if(op==='rating'){
 if(!Number.isInteger(b.score)||b.score<1||b.score>5||typeof b.note!=='string'||b.note.length>400)return reject()
 Object.assign(payload,{score:b.score,note:b.note.trim()})
 }
 }else{
 if(!Array.isArray(b.lines)||!b.lines.length||b.lines.length>16||b.lines.some(l=>!l||typeof l.id!=="string")||new Set(b.lines.map(l=>l.id)).size!==b.lines.length||b.consent!==true||typeof b.name!=='string'||!b.name.trim()||b.name.length>80||typeof b.phone!=='string'||!/^\+?[0-9]{8,15}$/.test(b.phone))return reject()
 const lines=[]
 for(const l of b.lines){const p=find(l.id);if(!p||p.id==="can"||!p.sizes.includes(l.size)||l.price!==p.price)return reject()
 lines.push({id:p.id,name:p.name,size:l.size,price:p.price})}
 payload={name:b.name.trim(),phone:b.phone,consent:true,lines}
 }
 const raw=JSON.stringify(payload)
 db.prepare('INSERT OR IGNORE INTO museum_events VALUES(?,?,?,?,?)').run(b.token,op,Date.now(),raw,op==='enquiry'?'New':'')
 const saved=db.prepare('SELECT rowid AS ref,payload,kind FROM museum_events WHERE token=?').get(b.token)
 if(saved.payload!==raw||saved.kind!==op)return send(409,{error:'Request changed. Refresh and try again.'})
 send(200,{ok:true,ref:saved.ref})
 }catch(e){send(e instanceof SyntaxError||e instanceof TypeError?400:503,{error:'Unable to process request. Please retry.'})}
 }).listen(Number(port),'127.0.0.1')
}

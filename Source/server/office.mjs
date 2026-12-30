import {randomBytes,randomUUID,createHmac,scryptSync,timingSafeEqual} from 'node:crypto'
import {backup,DatabaseSync} from 'node:sqlite'
import {join,dirname,resolve} from 'node:path'
import {readFileSync,existsSync,mkdirSync,readdirSync,statSync,unlinkSync} from 'node:fs'
const slots=['feature1','feature2','feature3']
const dropMode=process.env.UNBLAK_DROP==='1'
const invites=process.env.UNBLAK_INVITE==='1'
const first=process.env.UNBLAK_COLLECTION==='1'
const launch={feature1:'can',feature2:'tribe',feature3:'socks',cataloguePreview:false,showDrop:true,showVoid:true,showTimer:false,catalogueTitle:'The Catalogue',teaser:'Our first collection is coming soon.',gateNote:'Enter your code',museumTitle:'UNBLAK MUSEUM'}
const defaults={campaign:'',showCampaign:true,showTeaser:true,launchTitle:'The Drop',galleryImage:'',cataloguePreview:invites,feature1:dropMode?'signature-tee':'',feature2:dropMode&&!invites?'socks':'',feature3:'can',showTimer:true,afterTimer:'',title:'UNBLAK',aboutHeading:'Made on Earth',contactHeading:'In Conversation.',contactIntro:'Every conversation begins somewhere.',gateNote:'Verify yourself to enter',catalogueTitle:'The Catalogue',strap:'MADE ON EARTH',about:'We design each collectible with a lifetime in mind. Wear it often. Care for it. Repair it when needed. Pass it on.',deadline:'2027-01-27T00:00',teaser:'New catalogue dropping soon',contact:'',instagram:'',terms:'',privacy:'',returns:'',banner:'',starts:'',ends:'',seo:'UNBLAK · MADE ON EARTH',description:'Discover UNBLAK VOID and explore the UNBLAK Museum.',hero:'',video:'',museumTitle:'UNBLAK MUSEUM',tour:true,showMuseum:true,showVoid:true,showDrop:true,showAbout:true}
if(first)Object.assign(defaults,launch)
const fail=(msg,code=422)=>{throw Object.assign(Error(msg),{http:code})}
const check=(v,m='Check all required fields.',c)=>{if(!v)fail(m,c)}
const str=(v,n=120,optional=false)=>{check(typeof v==='string'&&v.trim().length<=n&&(optional||v.trim()));return v.trim()}
const num=(v,end=100000,min=0)=>{check(Number.isSafeInteger(v)&&v>=min&&v<=end,'Number outside the allowed range.');return v}
const same=(a,b)=>a.length===b.length&&timingSafeEqual(a,b)
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
function secret(){let s='';for(const n of randomBytes(32))s+=alphabet[n%32];return s}
export function otp(key,step){
 const bits=Array.from(key,c=>alphabet.indexOf(c).toString(2).padStart(5,'0')).join('')
 const data=Buffer.alloc(8);data.writeBigUInt64BE(BigInt(step))
 const digest=createHmac('sha1',Buffer.from(bits.match(/.{8}/g).map(s=>parseInt(s,2)))).update(data).digest()
 return String((digest.readUInt32BE(digest[19]&15)&0x7fffffff)%1000000).padStart(6,'0')
}
async function bytes(req,limit=300000){
 let n=0;const parts=[]
 for await(const part of req){n+=part.length;check(n<=limit,'File too large.',413);parts.push(part)}
 return Buffer.concat(parts)
}
export function office({db,file,upstream,initial,inner,editions}){
 const run=(s,...a)=>db.prepare(s).run(...a),one=(s,...a)=>db.prepare(s).get(...a),all=(s,...a)=>db.prepare(s).all(...a)
 db.exec(`CREATE TABLE IF NOT EXISTS office_site(id INTEGER PRIMARY KEY,rev INTEGER,draft TEXT,live TEXT);
 CREATE TABLE IF NOT EXISTS office_history(rev INTEGER PRIMARY KEY,stamp INTEGER,content TEXT);
 CREATE TABLE IF NOT EXISTS office_log(stamp INTEGER,event TEXT);
 CREATE TABLE IF NOT EXISTS office_assets(id TEXT PRIMARY KEY,name TEXT,mime TEXT,body BLOB);
 CREATE TABLE IF NOT EXISTS office_key(id INTEGER PRIMARY KEY,salt TEXT,digest TEXT,totp TEXT,used INTEGER);
 CREATE TABLE IF NOT EXISTS office_views(day TEXT,kind TEXT,n INTEGER,PRIMARY KEY(day,kind));
 CREATE TABLE IF NOT EXISTS office_drafts(id TEXT PRIMARY KEY,revision INTEGER,body TEXT);
 INSERT OR IGNORE INTO office_key VALUES(1,'','','',0);`)
 run('INSERT OR IGNORE INTO office_site VALUES(1,0,?,?)',JSON.stringify(defaults),JSON.stringify(defaults))
 if(first&&!one("SELECT name FROM unblak_migrations WHERE name='first-drop-01'")){
  db.exec('BEGIN IMMEDIATE')
  try{
   const demo=process.env.UNBLAK_PRIVATE_DEMO==='1'&&file.endsWith('atelier-demo.sqlite')
   for(const id of ['tribe','socks']){
    const p=JSON.parse(one('SELECT product_json FROM product_catalogue WHERE id=?',id).product_json)
    if(p.section==='museum'){
     Object.assign(p,{section:'catalogue',price:1,priceDetail:'Retail price pending · private test only',previewOnly:!demo,purchasable:demo})
     run('UPDATE product_catalogue SET product_json=?,revision=revision+1 WHERE id=?',JSON.stringify(p),id)
     if(demo)for(const size of p.sizes)run('INSERT OR IGNORE INTO inventory(product_id,size,stock) VALUES(?,?,3)',id,size)
    }
   }
   const photos=['Back','Front','Collar','Two-way zip','Wordmark','Raised pattern','Rear angle','Front angle','Back panel']
   const dna={id:'ub-dna',name:'UNBLAK DNA',category:'Jackets',section:'museum',price:1,priceDetail:'Exhibition only',previewOnly:true,purchasable:false,editionLimit:500,sizes:['S','M','L','XL','XXL'],details:[],description:'Pairs of raised lines twist across the black jacket. Short horizontal ribs bridge the space between them. Follow a strand from the hem up to the folded collar.',photos:[1,7,0,6,8,2,3,4,5].map(i=>({src:'/img/dna/'+i+'.webp',label:photos[i],alt:'UNBLAK DNA · '+photos[i],caption:photos[i]}))}
   run('INSERT INTO product_catalogue(id,product_json,active,sort_order,revision) VALUES(?,?,1,(SELECT max(sort_order)+1 FROM product_catalogue),1)',dna.id,JSON.stringify(dna))
   const pages=one('SELECT * FROM site_content WHERE id=1')
   const clean=s=>{const a=JSON.parse(s);a.museumSlots=a.museumSlots.map(t=>['can','tribe','socks'].includes(t.productId)?{productId:'',active:false,image:'',note:'',light:1}:t);const slot=a.museumSlots.find(t=>!t.productId);if(!slot)throw Error('No empty bay for UNBLAK DNA');Object.assign(slot,{productId:dna.id,active:true,light:1.18});return JSON.stringify(a)}
   run('UPDATE site_content SET draft=?,published=?,revision=revision+1 WHERE id=1',clean(pages.draft),clean(pages.published))
   const row=one('SELECT * FROM office_site WHERE id=1'),merge=s=>JSON.stringify({...JSON.parse(s),...launch})
   run('UPDATE office_site SET draft=?,live=?,rev=rev+1 WHERE id=1',merge(row.draft),merge(row.live))
   run("INSERT INTO unblak_migrations(name) VALUES('first-drop-01')")
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 const visible=v=>({...defaults,...JSON.parse(v),...(invites&&!first?{cataloguePreview:true}:{}),firstDrop:first})
 const site=()=>one('SELECT * FROM office_site WHERE id=1'),key=()=>one('SELECT * FROM office_key WHERE id=1')
 run('INSERT OR IGNORE INTO office_history VALUES(0,?,?)',Date.now(),site().live)
 const log=e=>{run('INSERT INTO office_log VALUES(?,?)',Date.now(),e);run('DELETE FROM office_log WHERE rowid <= (SELECT max(rowid)-2000 FROM office_log)')}
 const tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}}
 const folder=resolve(dirname(file),'office-snapshots'),snaps=()=>existsSync(folder)?readdirSync(folder).filter(n=>/^office-\d+-[a-f0-9-]+\.sqlite$/.test(n)).sort().reverse():[]
 function media(v,video=false){
  if(!v)return ''
  check(typeof v==='string'&&v.length<300,'Choose an uploaded file.')
  if(v.startsWith('/office-media/')){const a=one('SELECT mime FROM office_assets WHERE id=?',v.slice(14));check(a&&a.mime.startsWith(video?'video/':'image/'),'File not found.');return v}
  if(/^\/api\/images\/[a-f0-9-]+$/.test(v)&&!video&&one('SELECT id FROM product_images WHERE id=?',v.slice(12)))return v
  check(!video&&/^\/(img|earth-museum)\/[a-zA-Z0-9_./ -]+\.(png|jpg|jpeg|webp)$/i.test(v)&&!v.includes('..')&&existsSync('public'+v),'Image unavailable.');return v
 }
 const tickets=new Map()
 let attempts=[]
 db.exec('CREATE TABLE IF NOT EXISTS museum_invite(id INTEGER PRIMARY KEY,code TEXT NOT NULL)')
 if(invites)run('INSERT OR IGNORE INTO museum_invite VALUES(1,?)',randomBytes(5).toString('hex').toUpperCase())
 const hallCode=()=>one('SELECT code FROM museum_invite WHERE id=1')?.code
 const allProducts=()=>all('SELECT * FROM product_catalogue ORDER BY sort_order').map(r=>({...JSON.parse(r.product_json),revision:r.revision,active:!!r.active}))
 const getLayout=async()=>{const r=await fetch(upstream+'/api/museum/layout');check(r.ok,'Museum unavailable.',503);return r.json()}
 const liveEditions=()=>Object.fromEntries(allProducts().filter(p=>p.active&&p.section==='museum'&&p.id!=='ub-dna').map(p=>[p.id,{name:p.name,price:p.price,img:p.photos[0].src,sizes:p.sizes,details:p.details}]))
 function sync(){for(const i of Object.keys(editions))delete editions[i];Object.assign(editions,liveEditions())}
 sync()
 const checkPass=(p,k)=>typeof p==='string'&&p.length<=256&&(k.digest?same(scryptSync(p,k.salt,64),Buffer.from(k.digest,'hex')):same(Buffer.from(p),Buffer.from(initial)))
 let pending=null,tries=[],backupBusy=false
 function auth(p,code){
  const k=key(),now=Date.now(),step=Math.floor(now/30000)
  tries=tries.filter(t=>t>now-900000);check(tries.length<8,'Try again in 15 minutes.',429);tries.push(now)
  const slot=k.totp?[step,step-1,step+1].find(s=>s>k.used&&otp(k.totp,s)===code):step
  if(!checkPass(p,k)||!slot){log('Sign-in challenge failed');fail('Check your password and current authenticator code.',401)}
  if(k.totp)run('UPDATE office_key SET used=? WHERE id=1',slot)
  tries=[]
 }
 async function owner(req){
  const r=await fetch(upstream+'/api/admin/orders',{headers:{cookie:req.headers.cookie||''},redirect:'manual',signal:AbortSignal.timeout(6500)})
  await r.body?.cancel();return r.status===200
 }
 function settings(v){
  check(v&&typeof v==='object'&&!Array.isArray(v),'The website form is incomplete.')
  for(const k of ['title','strap','deadline','museumTitle','seo'])check(typeof v[k]==='string'&&v[k].trim(),'Enter the required website details.')
  const limits={title:36,strap:90,museumTitle:64,aboutHeading:80,contactHeading:70,contactIntro:200,gateNote:160,catalogueTitle:64,teaser:110,afterTimer:140,banner:200,seo:110}
  for(const [key,max] of Object.entries(limits)){
   if(!Object.hasOwn(v,key))continue
   check(typeof v[key]==='string'&&v[key].trim().length<=max&&!/[\u0000-\u001F]/.test(v[key]),'Check '+key+' (up to '+max+' characters on one line).')
  }
  const a={}
  for(const [k,d] of Object.entries(defaults)){
   const x=Object.hasOwn(v,k)?v[k]:d
   if(typeof d==='boolean'){check(typeof x==='boolean');a[k]=x;continue}
   a[k]=str(x,['terms','returns','privacy','about'].includes(k)?4000:300,!['title','strap','deadline','museumTitle','seo','aboutHeading','contactHeading','catalogueTitle'].includes(k))
  }
  for(const k of ['starts','ends','deadline'])if(a[k])check(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(a[k])&&Number.isFinite(Date.parse(a[k]+':00+05:30')),'Use a valid India date and time.')
  const ids=slots.map(k=>a[k]).filter(Boolean)
  check(ids.length===new Set(ids).size,'Choose each featured product only once.')
  const available=allProducts().filter(p=>p.active&&p.section!=='museum')
  check(ids.every(id=>available.some(p=>p.id===id)),'Select an active shop product for each feature.')
  for(const k of ['deadline','starts','ends'])if(a[k])check(new Date(a[k]+':00Z').toISOString().slice(0,16)===a[k],'Check the calendar date.')
  check(!a.starts||!a.ends||a.starts<a.ends,'End must follow start.')
  check(!a.instagram||/^https:\/\/(www\.)?instagram\.com\/[A-Za-z0-9_.]+\/?$/.test(a.instagram),'Use the full Instagram profile URL.')
  check(!a.showTimer||a.teaser,'Enter a countdown heading or switch off the timer.')
  if(invites&&!first)check(a.cataloguePreview,'This private edition keeps the catalogue in preview.')
  media(a.campaign,true);media(a.galleryImage);media(a.hero);media(a.video,true);return a
 }
 function product(b){
  check(Array.isArray(b.sizes)&&Array.isArray(b.photos)&&(!b.details||Array.isArray(b.details)&&b.details.length<=80),'Check sizes, views and specifications.')
  check(new Set(b.sizes.map(s=>str(s,25).toLowerCase())).size===b.sizes.length,'Each size must appear once.')
  check((!b.id||typeof b.id==='string')&&Number.isSafeInteger(b.revision)&&b.revision>=0,'Check the product revision.')
  const old=allProducts().find(p=>p.id===b.id)
  const id=b.id||'ub-'+randomUUID()
  check(old||/^ub-[a-f0-9-]{36}$/.test(id),'Unknown design.')
  check((old?.revision||0)===b.revision,'This item changed. Reload before saving.',409)
  const section=old?.section||b.section
  if(old&&old.section==='museum')check(b.section===old.section,'Keep existing exhibits in the Museum.')
  check(['museum','catalogue'].includes(section)||id==='can')
  const sizes=[...new Set(b.sizes.map(s=>str(s,25)))];check(sizes.length&&sizes.length<=20,'Choose 1–20 sizes.')
  const photos=b.photos.map((p,i)=>({src:media(p.src),label:str(p.label||'View '+(i+1),90),caption:'',alt:str(b.name)+' · '+(i+1)}))
  check(photos.length&&photos.length<=60&&photos.every(p=>p.src)&&new Set(photos.map(p=>p.src)).size===photos.length,'Choose distinct photos.')
  const variant={...old,id,name:str(b.name),category:str(b.category,64),description:str(b.description,2800),section,sizes,photos,price:num(b.price,99999999,1),priceDetail:section==='museum'?'Private enquiry':'Private test checkout',subtitle:'MADE ON EARTH',editionLimit:id==='can'?null:500,details:(b.details||[]).map(q=>({label:str(q.label,80),text:str(q.text,500)})),purchasable:section!=='museum'&&(old?.purchasable??true),previewOnly:section==='museum'||(old?.previewOnly??false)}
  delete variant.active;delete variant.revision
  if(old){
   variant.editionLimit=old.editionLimit
   variant.priceDetail=old.priceDetail
   variant.subtitle=old.subtitle
   for(const photo of variant.photos){
    const prev=old.photos.find(q=>q.src===photo.src)
    if(prev){photo.caption=prev.caption;photo.alt=prev.alt}
   }
  }
  check(!allProducts().some(p=>p.id!==id&&p.name.toLowerCase()===variant.name.toLowerCase()),'A design already uses that name.')
  if(b.action==='saveProduct'){
   const r=one('SELECT * FROM office_drafts WHERE id=?',id);check((r?.revision||0)===(b.draftVersion||0),'Draft changed. Reload.',409)
   run('INSERT OR REPLACE INTO office_drafts VALUES(?,?,?)',id,(r?.revision||0)+1,JSON.stringify({...variant,revision:b.revision}));log('Draft · '+variant.name);return {id}
  }
  check((one('SELECT revision FROM office_drafts WHERE id=?',id)?.revision||0)===(b.draftVersion||0),'Draft changed. Reload.',409)
  const blocked=all('SELECT size FROM inventory WHERE product_id=? AND stock>0',id).some(r=>!sizes.includes(r.size))
  check(!blocked,'Reduce remaining stock to zero before removing a size.')
  tx(()=>{
   run('INSERT INTO product_catalogue(id,product_json,active,sort_order,revision) VALUES(?,?,1,(SELECT coalesce(max(sort_order),0)+1 FROM product_catalogue),1) ON CONFLICT(id) DO UPDATE SET product_json=excluded.product_json,revision=revision+1,active=1,updated_at=CURRENT_TIMESTAMP',id,JSON.stringify(variant))
   run('DELETE FROM office_drafts WHERE id=?',id)
   log('Published · '+variant.name)
  });sync();return {id}
 }
 return async function handle(req,res,send){
  let url
  try{url=new URL(req.url,upstream)}catch{send(400,{error:'Invalid URL.'});return true}
  let path=url.pathname
  try{path=decodeURIComponent(path)}catch{return send(400,{error:'Invalid path'}),true}
  path=path.replace(/\/{2,}/g,'/')
  const admin=path==='/admin'||path==='/admin/'||path==='/admin/orders'&&!url.searchParams.has('view')&&!url.searchParams.has('panel')
  const privateApi=path.startsWith('/api/office/')
  const respond=(status,mime,data)=>{res.writeHead(status,{'content-type':mime,'cache-control':'private, no-store'});res.end(data);return true}
  const json=v=>{send(200,v);return true}
  const redirect=target=>{res.writeHead(303,{Location:target,'cache-control':'no-store'});res.end();return true}
  try{
   if(invites){
    if(/^\/museum\/archive\/?$/i.test(path))return redirect('/earth-museum/index.html'+url.search)
    const gate=/^\/earth-museum(?:\/(?:index\.html)?)?$/i.test(path)
    const layout=/^\/api\/museum\/layout\/?$/.test(path)
    if(gate||layout||path==='/earth-museum/visit.js'){
     check(['GET','HEAD'].includes(req.method)||(gate&&req.method==='POST'),'Unsupported method.',405)
     const stamp=Date.now()
     const ticket=(req.headers.cookie||'').split(/; */).find(s=>s.startsWith('ubHall='))?.slice(7)
     const form=(status,message='')=>{
      const v=visible(site().live)
      const escape=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
      res.setHeader('Content-Security-Policy',"default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'self'; base-uri 'none'")
      return respond(status,'text/html; charset=utf-8',readFileSync('server/invite.html','utf8').replace('ERROR_TEXT',message).replace('MUSEUM_TITLE',()=>escape(v.museumTitle)).replace('GATE_NOTE',()=>escape(first?'':v.gateNote)))
     }
     if(gate&&req.method==='POST'){
      check(req.headers.origin==='http://'+req.headers.host&&req.headers['content-type']?.startsWith('application/x-www-form-urlencoded'),'Use the entry form.',403)
      attempts=attempts.filter(t=>stamp-t<60000)
      if(attempts.length>=10)return form(429,'Please wait one minute and try again.')
      const code=new URLSearchParams((await bytes(req,1024)).toString()).get('code')?.trim().toUpperCase()
      if(!code||code!==hallCode()){attempts.push(stamp);return form(403,'Check your invitation code and try again.')}
      const token=randomBytes(24).toString('hex')
      for(const [k,end] of tickets)if(end<=stamp)tickets.delete(k)
      if(tickets.size>=1000)tickets.delete(tickets.keys().next().value)
      tickets.set(token,stamp+3600000)
      res.setHeader('Set-Cookie','ubHall='+token+'; Path=/; Max-Age=3600; HttpOnly; SameSite=Strict')
      return redirect('/earth-museum/index.html'+url.search)
     }
     if(!(tickets.get(ticket)>stamp)&&!((layout||path==='/earth-museum/visit.js'||(gate&&url.searchParams.get('preview')==='1'))&&req.headers.cookie&&await owner(req))){
      if(gate)return form(200)
      return respond(403,'text/plain','Invitation required')
     }
     if(layout&&first){
      const room=await getLayout()
      const allowed=new Set(allProducts().filter(p=>p.active&&p.section==='museum').map(p=>p.id))
      const dna=room.products.find(p=>p.id==='ub-dna')
      if(dna&&[0,1].every(i=>dna.photos.some(p=>p.src==='/img/dna/'+i+'.webp')))dna.display={front:'/img/dna/1.webp',back:'/img/dna/0.webp',height:1.94,kind:'Zip jacket'}
      room.products=room.products.filter(p=>allowed.has(p.id))
      room.slots=room.slots.map(t=>t.productId&&!allowed.has(t.productId)?{productId:'',active:false,image:'',note:'',light:1}:t)
      return json(room)
     }
     if(gate)return respond(200,'text/html; charset=utf-8',readFileSync('public/earth-museum/index.html','utf8').replace('<head>','<head><meta name="admitted" content="yes">'))
    }
   }
   if(path.startsWith('/office-media/')){
    const a=one('SELECT * FROM office_assets WHERE id=?',path.slice(14));check(a,'Missing media.',404)
    return respond(200,a.mime,a.body)
   }
   if(path==='/earth-museum/editions.json'){
    if(process.env.UNBLAK_DROP==='1')return json({})
    const current=liveEditions()
    const active=new Set((await getLayout()).slots.filter(s=>s.active).map(s=>s.productId))
    return json(Object.fromEntries(Object.entries(current).filter(([id])=>active.has(id))))
   }
   if(path==='/earth-museum/prices.html')return redirect('/admin#museum')
   if(path==='/api/experience'&&req.method==='GET'){
    const draft=url.searchParams.has('draft')&&await owner(req)
    return json(visible(draft?site().draft:site().live))
   }
   if(path==='/api/visit'&&req.method==='POST'){
    check(req.headers.origin==='http://'+req.headers.host,'Local access only.',403)
    const kind=url.searchParams.get('kind');check(['store','museum','engaged','tour','design','bag'].includes(kind))
    run("INSERT INTO office_views VALUES(date('now','+330 minutes'),?,1) ON CONFLICT(day,kind) DO UPDATE SET n=n+1",kind)
    return json({ok:true})
   }
   if(!admin&&!privateApi&&path!=='/api/admin/login')return false
   if(admin&&req.method==='GET'){
    const signed=await owner(req)
    res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; object-src 'none'; frame-ancestors 'self'; base-uri 'none'; form-action 'self'")
    return respond(200,'text/html; charset=utf-8',readFileSync('server/'+(signed?'office':'access')+'.html'))
   }
   if(req.method==='POST')check(req.headers.origin==='http://'+req.headers.host&&req.headers['sec-fetch-site']!=='cross-site','Invalid origin.',403)
   if(path==='/api/admin/login'){
    check(req.method==='POST'&&req.headers['content-type']?.startsWith('application/x-www-form-urlencoded'),'Use the sign-in form.',405)
    const b=new URLSearchParams((await bytes(req,4096)).toString())
    try{auth(b.get('password'),b.get('otp'))}catch(e){if(req.headers.accept?.includes('text/html'))return redirect('/admin?error='+e.http);throw e}
    const r=await fetch(upstream+'/api/admin/login',{method:'POST',headers:{Origin:upstream},body:new URLSearchParams({password:inner}),redirect:'manual'})
    check(r.status===303,'Sign-in unavailable. Please try later.',r.status===429?429:503)
    res.setHeader('set-cookie',r.headers.get('set-cookie'));log('Owner signed in');return redirect('/admin/orders')
   }
   check(await owner(req),'Sign in again.',403)
   if(path==='/api/office/members'&&req.method==='GET'){
    const q=(url.searchParams.get('q')||'').trim().toLowerCase().slice(0,60)
    return json({accounts:all(`SELECT a.username,a.created_at,
     (SELECT COUNT(*) FROM customer_wardrobe w WHERE w.account_id=a.id) AS saved,
     (SELECT COUNT(*) FROM customer_order_accounts r WHERE r.account_id=a.id) AS orders,
     (SELECT o.id FROM customer_orders o JOIN customer_order_accounts r ON r.order_id=o.id WHERE r.account_id=a.id ORDER BY o.created_at DESC LIMIT 1) AS latest
     FROM customer_accounts a WHERE instr(a.username,?)>0 ORDER BY a.created_at DESC LIMIT 100`,q)})
   }
   if(path==='/api/office/state' &&req.method==='GET'){
    const row=site(),k=key()
    return json({invitation:invites?hallCode():null,live:visible(row.live),draft:visible(row.draft),rev:row.rev,history:all('SELECT rev,stamp FROM office_history ORDER BY rev DESC LIMIT 30'),products:allProducts(),drafts:all('SELECT * FROM office_drafts').map(d=>({...JSON.parse(d.body),draftVersion:d.revision})),stock:all('SELECT * FROM inventory'),assets:all('SELECT id,name,mime FROM office_assets ORDER BY rowid DESC'),logs:all('SELECT * FROM office_log ORDER BY rowid DESC LIMIT 60'),traffic:all("SELECT * FROM office_views WHERE day>=date('now','+330 minutes','-29 days') ORDER BY day DESC"),customers:one("SELECT count(*) AS buyers,coalesce(sum(n>1),0) AS repeat_count FROM (SELECT count(*) AS n FROM customer_orders WHERE status<>'Cancelled' GROUP BY lower(trim(email)))"),sales:one("SELECT COUNT(*) AS orders,COALESCE(SUM(CASE WHEN status<>'Cancelled' THEN total ELSE 0 END),0) AS value FROM customer_orders"),mfa:!!k.totp,custom:!!k.digest,snapshots:snaps()})
   }
   check(req.method==='POST','Method not allowed.',405)
   if(path==='/api/office/upload'){
    const t=req.headers['content-type'],data=await bytes(req,t==='video/mp4'?24000000:8000000)
    const formats={'image/jpeg':data[0]===255&&data[1]===216&&data[2]===255,'image/png':data.subarray(0,8).toString('hex')==='89504e470d0a1a0a','image/webp':data.toString('ascii',0,4)==='RIFF'&&data.toString('ascii',8,12)==='WEBP','video/mp4':data.toString('ascii',4,8)==='ftyp'}
    check(Object.hasOwn(formats,t)&&formats[t],'Choose a valid PNG, JPG, WebP or MP4.')
    const existing=one('SELECT id,name,mime FROM office_assets WHERE mime=? AND length(body)=? AND body=? LIMIT 1',t,data.length,data)
    if(existing)return json(existing)
    const id=randomUUID(),name=str(url.searchParams.get('name'),160)
    run('INSERT INTO office_assets VALUES(?,?,?,?)',id,name,t,data);log('Uploaded · '+name);return json({id,name,mime:t})
   }
   check(path==='/api/office/change'&&req.headers['content-type']==='application/json','Invalid request.',400)
   const b=JSON.parse((await bytes(req)).toString()),a=b.action
   if(invites&&a==='invite'){
    const code=str(b.code,32).toUpperCase()
    check(/[A-Z0-9]/.test(code)&&code!==b.previous,'Choose a different code with letters or digits.')
    check(/^[A-Z0-9-]{6,32}$/.test(code),'Use 6–32 letters, digits or hyphens.')
    check(run('UPDATE museum_invite SET code=? WHERE id=1 AND code=?',code,b.previous).changes,'Code changed. Refresh first.',409)
    tickets.clear();attempts=[];log('Museum invitation changed');return json({ok:true})
   }
   if(['saveProduct','publishProduct'].includes(a))return json(product(b))
   if(a==='archive'){
    check(typeof b.active==='boolean'&&Number.isSafeInteger(b.revision),'Check product state.')
    if(!b.active)check(!slots.some(k=>JSON.parse(site().live)[k]===b.id),'Remove this design from The Drop in Marketing first.')
    if(process.env.UNBLAK_DROP==='1'&&b.active===false)check(!['signature-tee','tee','socks','can','tribe','tracksuit-01','orbit','jorts'].includes(b.id),'Original product URL protected. Edit the display instead.')
    check(b.id!=='can','Hide VOID in the website editor.')
    if(b.active===false)check(!(await getLayout()).slots.some(s=>s.productId===b.id&&s.active),'Remove this exhibit from the room first.')
    check(run('UPDATE product_catalogue SET active=?,revision=revision+1 WHERE id=? AND revision=?',b.active?1:0,b.id,b.revision).changes,'Product changed. Reload.',409)
    run('DELETE FROM office_drafts WHERE id=?',b.id);sync();log((b.active?'Restored ':'Archived ')+b.id)
   }else if(a==='discard'){check(run('DELETE FROM office_drafts WHERE id=? AND revision=?',b.id,b.draftVersion).changes,'Draft changed.',409);log('Discarded draft')
   }else if(a==='stock'){
    const p=allProducts().find(x=>x.active&&x.id===b.id&&x.section!=='museum');check(p,'Shop items only.')
    check(Array.isArray(b.lines)&&b.lines.length&&b.lines.length<=p.sizes.length&&b.lines.every(l=>l&&typeof l.size==='string')&&new Set(b.lines.map(l=>l.size)).size===b.lines.length,'Stock needs one line per size.')
    tx(()=>{for(const line of b.lines){
     check(p.sizes.includes(line.size),'Unknown size. Refresh inventory.');const r=one('SELECT * FROM inventory WHERE product_id=? AND size=?',b.id,line.size)
     check((r?.stock??0)===line.was&&(r?.low_stock_threshold??5)===line.oldLimit,'Stock changed. Reload before saving.',409)
     run('INSERT INTO inventory(product_id,size,stock,low_stock_threshold) VALUES(?,?,?,?) ON CONFLICT(product_id,size) DO UPDATE SET stock=excluded.stock,low_stock_threshold=excluded.low_stock_threshold,updated_at=CURRENT_TIMESTAMP',b.id,line.size,num(line.stock),num(line.limit))
    }log('Stock · '+p.name)})
   }else if(['draft','publish','undo'].includes(a)){
    const row=site();check(row.rev===b.rev,'Website changed. Reload before saving.',409)
    const content=a==='undo'?one('SELECT content FROM office_history WHERE rev=?',b.target)?.content:JSON.stringify(settings(b.content))
    check(content,'Missing revision.')
    check(a!=='undo'||Number.isSafeInteger(b.target),'Invalid revision number.')
    tx(()=>{run('UPDATE office_site SET draft=?,live=?,rev=rev+1',content,a==='publish'?content:row.live)
     if(a==='publish')run('INSERT INTO office_history VALUES(?,?,?)',row.rev+1,Date.now(),content)
     log('Storefront · '+a)})
   }else if(a==='security'){
    auth(b.current,b.otp)
    if(b.task==='enroll'){pending={secret:secret(),expires:Date.now()+300000};return json({secret:pending.secret})}
    if(b.task==='enable'){
     check(pending&&pending.expires>Date.now()&&otp(pending.secret,Math.floor(Date.now()/30000))===b.verify,'Use the current code within five minutes.')
     run('UPDATE office_key SET totp=?,used=?',pending.secret,Math.floor(Date.now()/30000));pending=null
    }else if(b.task==='disable'){run("UPDATE office_key SET totp='',used=0")}
    else if(b.task==='password'){
     check(typeof b.next==='string'&&b.next.length>=16&&b.next.length<=128&&b.next.trim()===b.next,'Use 16 to 128 characters.')
     const salt=randomBytes(24).toString('hex');run('UPDATE office_key SET salt=?,digest=?',salt,scryptSync(b.next,salt,64).toString('hex'))
    }else fail('Unknown security action.')
    run('DELETE FROM local_admin_sessions');log('Security · '+b.task)
   }else if(a==='backup'||a==='download'){
    auth(b.current,b.otp)
    check(!backupBusy,'A snapshot is already running.',409)
    let name=b.name
    if(a==='backup'){
     mkdirSync(folder,{recursive:true,mode:0o700});name='office-'+Date.now()+'-'+randomUUID()+'.sqlite';backupBusy=true
     const target=join(folder,name)
     try{
      await backup(db,target)
      const copy=new DatabaseSync(target)
      try{copy.exec('PRAGMA secure_delete=ON; DELETE FROM local_admin_sessions; DELETE FROM customer_sessions; DELETE FROM local_admin_login_limit; DELETE FROM office_key; DELETE FROM museum_invite; VACUUM;');check(copy.prepare('PRAGMA integrity_check').get().integrity_check==='ok','Integrity check failed.')}finally{copy.close()}
     }catch(e){if(existsSync(target))unlinkSync(target);throw e}finally{backupBusy=false}
     log('Verified private snapshot');return json({name})
    }
    check(snaps().includes(name),'Missing snapshot.');res.setHeader('Content-Disposition','attachment; filename="'+name+'"')
    log('Downloaded snapshot');return respond(200,'application/octet-stream',readFileSync(join(folder,name)))
   }else fail('Unknown change.')
   return json({ok:true})
  }catch(e){
   const conflict=String(e).includes('EDITION_LIMIT_EXCEEDED')
   send(e.http|| (conflict?409:400),{error:e.http?e.message:conflict?'This design would exceed 500 units.':'Check your entries or refresh and try again.'});return true
  }
 }
}

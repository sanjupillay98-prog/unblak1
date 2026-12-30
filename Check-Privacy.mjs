import {spawn,spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync,readFileSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
const temp=mkdtempSync(join(tmpdir(),'collector-')),base='http://127.0.0.1:32739',password=randomUUID()
let server,cookie,dbPath=join(temp,'sample.sqlite')
const api=async(op,b,owner=false,expected=200)=>{
 const r=await fetch(base+'/api/collector/'+op,{method:b?'POST':'GET',headers:{Origin:base,'Content-Type':'application/json',...(owner?{cookie}:{})},body:b?JSON.stringify(b):undefined})
 const v=await r.json();assert.equal(r.status,expected,op+' '+r.status+' '+JSON.stringify(v).slice(0,90));return v
}
async function start(){
 server=spawn(process.execPath,['launch.mjs'],{cwd:'Run',env:{...process.env,PORT:'32739',LOCAL_ADMIN_PASSWORD:password,UNBLAK_DB_PATH:dbPath},stdio:['ignore','ignore','inherit']})
 for(let i=0;i<90;i++){await wait(160);if(await fetch(base+'/api/catalogue').then(r=>r.ok).catch(()=>false))break}
 const login=await fetch(base+'/api/admin/login',{method:'POST',headers:{Origin:base},body:new URLSearchParams({password}),redirect:'manual'})
 assert.equal(login.status,303)
 cookie=login.headers.get('set-cookie').split(';')[0]
 const html=await fetch(base+'/admin/orders',{headers:{cookie}}).then(r=>r.text())
 assert(html.includes('Business overview')&&html.includes('signature-desk'),'missing integrated dashboard')
}
async function stop(){if(server&&server.exitCode===null){server.kill();await once(server,'exit')}}

import {DatabaseSync} from 'node:sqlite'
import {createHash} from 'node:crypto'
async function call(path,{body,owner=false,expected=200,headers:extra={}}={}){
 const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{Origin:base,'Content-Type':'application/json',...(owner?{cookie}:{}),...extra},body:body===undefined?undefined:JSON.stringify(body),redirect:'manual'})
 const payload=await r.text();assert.equal(r.status,expected,path+' '+payload.slice(0,150));return {payload,headers:r.headers}
}
const post=(path,body,expected=200)=>call('/api/admin/'+path,{body,expected,owner:true})
try{
 await start()
 for(const path of ['/studio/index.html?owner','/admin/orders','/api/collector/dashboard','/account']){
  const {headers}=await call(path,{owner:true})
  assert.match(headers.get('cache-control'),/no-store/)
  assert.equal(headers.get('referrer-policy'),'same-origin')
  assert.equal(headers.get('x-content-type-options'),'nosniff')
  if(path.startsWith('/studio/'))assert.match(headers.get('content-security-policy'),/frame-ancestors 'none'/)
 }
 const product=(await api('products')).find(p=>p.id==='socks')
 const b={token:randomUUID(),name:'Fictional Guest',phone:'+910000000000',consent:true,lines:[{id:product.id,size:product.sizes[0],price:product.price}]}
 const {ref}=await api('enquiry',b)
 const read=async()=> (await api('dashboard',null,true)).events.find(e=>e.ref===ref)
 const {created}=await read(),payload={ref,created,confirm:'UB-'+ref}
 await api('redact',payload,false,403)
 await api('redact',payload,true,409)
 await api('status',{ref,previous:'New',status:'Closed'},true)
 await api('redact',{...payload,confirm:'no'},true,400)
 await api('redact',{...payload,created:created+1},true,409)
 assert.equal((await read()).payload.phone,b.phone)
 await api('redact',payload,true)
 await api('status',{ref,previous:'Closed',status:'New'},true,409)
 await api('enquiry',b,false,409)
 for(let i=0;i<18;i++)await api('enquiry',{},false,400)
 const limited=await call('/api/collector/enquiry',{body:{},expected:429})
 assert(Number(limited.headers.get('retry-after'))>0)
 await api('view',{id:product.id,token:randomUUID()})
 await stop();await start()
 const record=await read()
 assert(record.payload.redactedAt)
 assert.equal(record.payload.lines[0].id,product.id)
 assert(!('phone' in record.payload||'name' in record.payload))
 const db=new DatabaseSync(dbPath,{readOnly:true})
 const raw=db.prepare('select payload from museum_events where rowid=?').get(ref).payload
 assert(!raw.includes(b.name)&&!raw.includes(b.phone));db.close()
 console.log('PASS private headers, contact removal controls, separate rate limits and restart persistence')
}finally{await stop();rmSync(temp,{recursive:true,force:true})}

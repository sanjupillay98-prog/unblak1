import {spawn,spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync,readFileSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
const temp=mkdtempSync(join(tmpdir(),'collector-')),base='http://127.0.0.1:32729',password=randomUUID()
let server,cookie,dbPath=join(temp,'sample.sqlite')
const api=async(op,b,owner=false,expected=200)=>{
 const r=await fetch(base+'/api/collector/'+op,{method:b?'POST':'GET',headers:{Origin:base,'Content-Type':'application/json',...(owner?{cookie}:{})},body:b?JSON.stringify(b):undefined})
 const v=await r.json();assert.equal(r.status,expected,op+' '+r.status+' '+JSON.stringify(v).slice(0,90));return v
}
async function start(){
 server=spawn(process.execPath,['launch.mjs'],{cwd:'Run',env:{...process.env,PORT:'32729',LOCAL_ADMIN_PASSWORD:password,UNBLAK_DB_PATH:dbPath},stdio:['ignore','ignore','inherit']})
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
 const {products}=JSON.parse((await call('/api/catalogue')).payload)
 const hall=JSON.parse((await call('/api/museum/layout')).payload)
 const editions=JSON.parse(readFileSync('Run/public/earth-museum/editions.json'))
 const collector=await api('products')
 assert.equal(products.length,14)
 assert.equal(hall.slots.length,20)
 assert.equal(Object.keys(editions).length,13)
 assert.equal(products.filter(p=>p.editionLimit===null).map(p=>p.id).join(','),'can')
 assert(products.filter(p=>p.id!=='can').every(p=>p.editionLimit===500))
 assert(products.every(p=>p.previewOnly===true&&p.purchasable===false))
 assert.equal(hall.slots[2].productId,"");assert(!collector.some(p=>p.id==="orbit"))
 const active=hall.slots.filter(s=>s.active&&s.productId).map(s=>s.productId)
 assert.equal(active.length,13);assert.equal(new Set(active).size,13)
 assert(!active.includes('first-light')&&!active.includes('last-light'))
 for(const id of active){
  const c=collector.find(p=>p.id===id),e=editions[id]
  assert(c&&e&&c.price===e.price&&c.name===e.name,id)
  assert(existsSync('Run/public'+e.img),e.img)
 }
 const media=hall.products.filter(p=>p.display).flatMap(p=>p.photos.map(a=>a.src))
 assert.equal(media.length,128)
 assert.equal(new Set(media.map(p=>createHash('sha256').update(readFileSync('Run/public'+p)).digest('hex'))).size,128)
 console.log('PASS catalogue, price mapping, 500-piece policy metadata, 128 distinct photo files by content')
 const inventory=(id,size,stock,expected_stock=0)=>({product_id:id,size,stock,expected_stock,expected_threshold:5,low_stock_threshold:5})
 await post('inventory',inventory('signature-tee','S',1),422)
 await post('inventory',inventory('socks','One size',1),422)
 await post('inventory',inventory('orbit','One size',1),422)
 await post('inventory',inventory('can','M',501))
 await post('inventory',inventory('can','M',502),409)
 const details={name:'Test Person',email:'test@example.invalid',phone:'9876543210',address:'123 Test Address',city:'Pune',state:'Maharashtra',pincode:'411001'}
 for(const id of ['can','socks']){
  const p=products.find(p=>p.id===id)
  const price=p.price
  await call('/api/checkout',{expected:403,body:{...details,requestId:randomUUID(),expectedTotal:price,items:[{id,size:p.sizes[0],quantity:1,expectedPrice:price}]}})
 }
 console.log('PASS stale updates, Museum stock locked, VOID bulk and checkout locked')
 const db=new DatabaseSync(dbPath);assert.equal(db.prepare('select count(*) n from customer_orders').get().n,0);db.close()
 await call('/api/collector/dashboard',{expected:403})
 await call('/api/admin/customer-orders',{expected:403})
 await call('/api/collector/products',{expected:403,headers:{'Sec-Fetch-Site':'cross-site'}})
 await call('/api/collector/nope',{expected:404})
 await call('/api/collector/enquiry',{expected:413,body:{name:'x'.repeat(9000)}})
 await call('/api/collector/enquiry',{expected:403,body:{},headers:{Origin:'http://example.invalid'}})
 const p=collector.find(p=>p.id==='socks'),b={token:randomUUID(),name:'Test Customer',phone:'+910000000000',consent:true,lines:[{id:p.id,size:p.sizes[0],price:p.price}]}
 const saved=await api('enquiry',b)
 await api('status',{ref:saved.ref,previous:'New',status:'Contacted'},true)
 const copy=join(temp,'restored.sqlite')
 const backup=spawnSync(process.execPath,['../Source/server/backup-db.mjs',copy],{cwd:'Run',env:{...process.env,UNBLAK_DB_PATH:dbPath},encoding:'utf8'})
 assert.equal(backup.status,0,backup.stderr)
 const restored=new DatabaseSync(copy,{readOnly:true})
 assert.equal(restored.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
 restored.close()
 await call('/api/admin/logout',{body:{},owner:true,expected:303})
 await call('/api/collector/dashboard',{owner:true,expected:403})
 console.log('PASS private owner data, cross-origin blocking, oversized body, logout invalidation')
 await stop();dbPath=copy;await start()
 const after=await api('dashboard',null,true)
 assert.equal(after.events.find(e=>e.ref===saved.ref).status,'Contacted')
 assert.equal(after.events.find(e=>e.ref===saved.ref).payload.name,b.name)
 const inv=JSON.parse((await call('/api/admin/inventory',{owner:true})).payload).inventory
 assert.equal(inv.find(r=>r.product_id==='can'&&r.size==='M').stock,501)
 assert(inv.every(r=>r.product_id==='can'))
 console.log('PASS online backup restored into separate server: enquiry, status, stock unchanged')
}finally{await stop();rmSync(temp,{recursive:true,force:true})}

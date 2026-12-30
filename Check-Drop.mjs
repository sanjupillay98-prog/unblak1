import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
const dir=mkdtempSync(join(tmpdir(),'atelier-')), pass=crypto.randomUUID(), base='http://127.0.0.1:32622'
let child,cookie
async function api(path,body,owner=false,expected=200){
 const r=await fetch(base+'/api/'+path,{headers:{origin:base,'content-type':'application/json',...(owner?{cookie}:{})},method:body?'POST':'GET',body:body?JSON.stringify(body):undefined})
 const a=await r.json()
 assert.equal(r.status,expected,path+' '+r.status+' '+(a.message||''))
 return a
}
async function start(){
 child=spawn(process.execPath,['launch.mjs'],{cwd:'Run',env:{...process.env,PORT:'32622',LOCAL_ADMIN_PASSWORD:pass,UNBLAK_DB_PATH:join(dir,'atelier-demo.sqlite'),UNBLAK_DROP:'1',UNBLAK_PRIVATE_DEMO:'1'},stdio:['ignore','ignore','inherit']})
 for(let i=0;i<90;i++){await wait(150);if(await fetch(base+'/api/catalogue').then(r=>r.ok).catch(()=>false))break}
 const r=await fetch(base+'/api/admin/login',{method:'POST',headers:{Origin:base},body:new URLSearchParams({password:pass}),redirect:'manual'})
 assert.equal(r.status,303);cookie=r.headers.get('set-cookie').split(';')[0]
 const html=await fetch(base+'/admin/orders',{headers:{cookie}}).then(r=>r.text())
 assert(html.includes('Business overview')&&!html.includes('Catalogue records'))
}
async function stop(){if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done}}
const stock=async()=> (await api('availability')).availability.find(l=>l.product_id==='can'&&l.size==='M').stock
try{
 await start()
 const {products}=await api('catalogue'),{slots}=await api('museum/layout')

 console.log(products.map(p=>p.id),slots.map(s=>s.productId))
 assert.equal(slots[0].productId,'tribe')
 assert.equal(slots.length,20)
 const ids=['signature-tee','socks','can','tee','orbit','jorts','tracksuit-01','tribe']
 assert.deepEqual(products.filter(p=>p.section!=='museum').map(p=>p.id).sort(),ids.slice(0,3).sort())
 for(const id of ids){
  const p=products.find(p=>p.id===id);assert(p,id)
  const resp=await fetch(base+'/pieces/'+id)
  assert.equal(resp.status,200,id)
  assert((await resp.text()).includes(p.name),id)
  for(const q of p.photos)assert(readFileSync('Run/public'+q.src).length)
 }
 assert.deepEqual(await fetch(base+'/earth-museum/editions.json').then(r=>r.json()),{})
 assert.equal((await api('office/state',null,true)).customers.buyers,0)
 const config=await api('experience')
 const update=(action,rev,changes,status=200)=>api('office/change',{action,rev,content:{...config,...changes}},true,status)
 await update('draft',0,{feature2:config.feature1},422)
 await update('draft',0,{feature3:'orbit'},422)
 await update('draft',0,{deadline:'2027-02-30T13:30'},422)
 const changed={feature1:'can',feature3:'signature-tee',afterTimer:'Collection open',showTimer:false}
 await update('draft',0,changed)
 assert.equal((await api('experience')).feature1,'signature-tee')
 assert.equal((await api('experience?draft=1',null,true)).feature1,'can')
 assert.equal((await api('experience?draft=1')).feature1,'signature-tee')
 await update('publish',0,changed,409)
 await update('publish',1,changed)
 assert.equal((await api('experience')).showTimer,false)
 assert.equal((await api('experience')).feature1,'can')
 console.log('PASS private draft, valid selections, deadline, revision and published order')
 const drop=products.filter(p=>p.section!=='museum')
 const quantities=async()=>{const rows=(await api('availability')).availability;return drop.map(p=>rows.find(r=>r.product_id===p.id&&r.size===p.sizes[0]).stock)}
 const original=await quantities()
 console.log('PASS eight URLs, three launch products and Museum layout')
 const before=await stock();assert.equal(before,10)
 const data={name:'Example Test',phone:'9000000000',email:'test@example.invalid',address:'Fictional test address',city:'Pune',state:'Maharashtra',pincode:'411001',expectedTotal:4500,requestId:crypto.randomUUID(),items:[{id:'can',size:'M',quantity:1,expectedPrice:4500}]}
 data.items=drop.map(p=>({id:p.id,size:p.sizes[0],quantity:1,expectedPrice:p.price}))
 data.expectedTotal=drop.reduce((n,p)=>n+p.price,0)
 const result=await api('checkout',data,false,201)
 assert(result.orderId);assert.equal((await api('checkout',data)).orderId,result.orderId);assert.deepEqual(await quantities(),original.map(n=>n-1))
 await stop();await start()
 const orders=(await api('admin/customer-orders',null,true)).orders
 assert.equal(orders.filter(o=>o.id===result.orderId).length,1)
 assert.deepEqual(await quantities(),original.map(n=>n-1))
 assert.equal((await api('experience')).afterTimer,'Collection open')
 const saved=await api('office/state',null,true)
 assert.equal(saved.traffic.find(r=>r.kind==='order').n,1)
 assert.equal(saved.traffic.find(r=>r.kind==='checkout').n,2)
 assert.equal(saved.customers.buyers,1)
 const cancel={id:result.orderId,status:'Cancelled'}
 await api('admin/customer-orders',cancel,true);assert.deepEqual(await quantities(),original)
 await api('admin/customer-orders',cancel,true,409);assert.deepEqual(await quantities(),original)
 console.log('PASS private checkout, duplicate retry, restart, admin order and one stock restoration')
 const tee=drop.find(p=>p.id==='signature-tee')
 const buy=qty=>fetch(base+'/api/checkout',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({...data,requestId:crypto.randomUUID(),expectedTotal:tee.price*qty,items:[{id:tee.id,size:tee.sizes[0],quantity:qty,expectedPrice:tee.price}]})})
 const first=await buy(2);assert.equal(first.status,201)
 const competing=await Promise.all([buy(1),buy(1)])
 assert.deepEqual(competing.map(r=>r.status).sort(),[201,409])
 for(const r of [first,...competing.filter(r=>r.ok)])await api('admin/customer-orders',{...cancel,id:(await r.json()).orderId},true)
 assert.deepEqual(await quantities(),original)
 console.log('PASS simultaneous requests for the last unit and stock recovery')
}finally{await stop();rmSync(dir,{recursive:true,force:true})}

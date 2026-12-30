import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
const dir=mkdtempSync(join(tmpdir(),'atelier-')), pass=crypto.randomUUID(), base='http://127.0.0.1:32761'
let child,cookie
async function api(path,body,owner=false,expected=200){
 const r=await fetch(base+'/api/'+path,{headers:{origin:base,'content-type':'application/json',...(owner?{cookie}:{})},method:body?'POST':'GET',body:body?JSON.stringify(body):undefined})
 const a=await r.json()
 assert.equal(r.status,expected,path+' '+r.status+' '+(a.message||''))
 return a
}
async function start(){
 child=spawn(process.execPath,['launch.mjs'],{cwd:'Run',env:{...process.env,PORT:'32761',LOCAL_ADMIN_PASSWORD:pass,UNBLAK_DB_PATH:join(dir,'atelier-demo.sqlite'),UNBLAK_PRIVATE_DEMO:'1'},stdio:['ignore','ignore','inherit']})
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
 const ed=JSON.parse(readFileSync('Run/public/earth-museum/editions.json'))
 assert.equal(products.length,14);assert.equal(slots.length,20)
 assert.deepEqual(slots.filter(x=>x.active&&x.productId).map(x=>x.productId).sort(),Object.keys(ed).sort())
 for(const p of products)if(p.id!=='can'){assert.equal(p.section,'museum');assert.equal(p.price,ed[p.id].price);assert.equal(p.name,ed[p.id].name)}
 console.log('PASS owner, collection, prices, slots')
 const before=await stock();assert.equal(before,10)
 const data={name:'Example Test',phone:'9000000000',email:'test@example.invalid',address:'Fictional test address',city:'Pune',state:'Maharashtra',pincode:'411001',expectedTotal:4500,requestId:crypto.randomUUID(),items:[{id:'can',size:'M',quantity:1,expectedPrice:4500}]}
 const result=await api('checkout',data,false,201)
 assert(result.orderId);assert.equal((await api('checkout',data)).orderId,result.orderId);assert.equal(await stock(),before-1)
 await stop();await start()
 const orders=(await api('admin/customer-orders',null,true)).orders
 assert.equal(orders.filter(o=>o.id===result.orderId).length,1)
 assert.equal(await stock(),before-1)
 const cancel={id:result.orderId,status:'Cancelled'}
 await api('admin/customer-orders',cancel,true);assert.equal(await stock(),before)
 await api('admin/customer-orders',cancel,true,409);assert.equal(await stock(),before)
 console.log('PASS private checkout, duplicate retry, restart, admin order and one stock restoration')
}finally{await stop();rmSync(dir,{recursive:true,force:true})}

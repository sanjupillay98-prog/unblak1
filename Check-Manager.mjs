import {spawn,spawnSync} from 'node:child_process'
import {copyFileSync,mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
const dir=mkdtempSync(join(tmpdir(),'atelier-')), pass=crypto.randomUUID(), base='http://127.0.0.1:32767'
let child,cookie
async function api(path,body,owner=false,expected=200){
 const r=await fetch(base+'/api/'+path,{headers:{origin:base,'content-type':'application/json',...(owner?{cookie}:{})},method:body?'POST':'GET',body:body?JSON.stringify(body):undefined})
 const a=await r.json()
 assert.equal(r.status,expected,path+' '+r.status+' '+(a.error||a.message||''))
 return a
}
async function start(){
 child=spawn(process.execPath,['launch.mjs'],{cwd:'Run',env:{...process.env,PORT:'32767',LOCAL_ADMIN_PASSWORD:pass,UNBLAK_DB_PATH:join(dir,'atelier-demo.sqlite'),UNBLAK_PRIVATE_DEMO:'1'},stdio:['ignore','ignore','inherit']})
 for(let i=0;i<90;i++){await wait(150);if(await fetch(base+'/api/catalogue').then(r=>r.ok).catch(()=>false))break}
 const r=await fetch(base+'/api/admin/login',{method:'POST',headers:{Origin:base},body:new URLSearchParams({password:pass}),redirect:'manual'})
 assert.equal(r.status,303);cookie=r.headers.get('set-cookie').split(';')[0]
 const html=await fetch(base+'/admin/orders',{headers:{cookie}}).then(r=>r.text())
 assert(html.includes('Business overview')&&!html.includes('Catalogue records'))
}
async function stop(){if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done}}
import {otp} from './Run/server/office.mjs'
const state=()=>api('office/state',null,true)
const doIt=(action,props={},status=200)=>api('office/change',{...props,action},true,status)
const read=async path=>{const r=await fetch(base+path,{headers:{cookie}});assert.equal(r.status,200,path);return r.text()}
try{
 await start()
 await api('office/state',null,false,403)
 let s=await state()
 assert((await read('/')).includes('/office/store.js'))
 assert((await read('/admin/orders?view=orders&panel=1')).includes('/office/panel.css'))
 assert((await read('/admin')).includes('/office/main.js'))
 for(const path of ['/office/main.js','/office/panel.css','/office/store.js','/office/main.css','/earth-museum/curator.css'])assert((await read(path)).length>100)
 const content={...s.live,title:'Manager demo',deadline:'2028-01-01T00:00',banner:'Private demo'}
 await doIt('draft',{rev:0,content})
 assert.notEqual((await api('experience')).title,content.title)
 assert.equal((await api('experience?draft=1',null,true)).title,content.title)
 assert.notEqual((await api('experience?draft=1')).title,content.title)
 await doIt('publish',{rev:0,content},409)
 await doIt('publish',{rev:1,content})
 assert.equal((await api('experience')).title,content.title)
 await doIt('undo',{rev:2,target:0})
 assert.equal((await state()).draft.title,s.live.title)
 console.log('PASS owner gating, website changes, draft isolation, stale edits and undo')
 const media=readFileSync('Run/public/img/phase6/can/new-wordmark-front.webp')
 const u=await fetch(base+'/api/office/upload?name=demo.webp',{method:'POST',headers:{cookie,Origin:base,'Content-Type':'image/webp'},body:media})
 assert.equal(u.status,200)
 const src='/office-media/'+(await u.json()).id
 assert(media.equals(Buffer.from(await (await fetch(base+src)).arrayBuffer())))
 const prod={name:'Test design',category:'Tees',description:'Sample for checkout',section:'catalogue',price:6300,sizes:['S','M'],photos:[{src,label:'Front'}],revision:0}
 const {id}=await doIt('saveProduct',prod)
 assert(!(await api('catalogue')).products.some(p=>p.id===id))
 await doIt('publishProduct',{...prod,id,draftVersion:1})
 assert((await api('catalogue')).products.some(p=>p.id===id))
 assert((await read('/pieces/'+id)).includes('Test design'))
 const line={size:'S',stock:5,limit:3,was:0,oldLimit:5}
 await doIt('stock',{id,lines:[{...line,stock:501}]},409)
 await doIt('stock',{id,lines:[line]})
 await doIt('stock',{id,lines:[line]},409)
 const data={name:'Example Test',phone:'9000000000',email:'test@example.invalid',address:'Fictional test address',city:'Pune',state:'Maharashtra',pincode:'411001',expectedTotal:10800,requestId:crypto.randomUUID(),items:[{id:'can',size:'M',quantity:1,expectedPrice:4500},{id,size:'S',quantity:1,expectedPrice:6300}]}
 const result=await api('checkout',data,false,201)
 await doIt('archive',{id,revision:1,active:false})
 assert(!(await api('catalogue')).products.some(p=>p.id===id))
 await doIt('archive',{id,revision:2,active:true})
 console.log('PASS owner media, product drafts, stock cap and stale updates, two-item checkout, archive and restore')
 const exhibit=await doIt('publishProduct',{...prod,name:'New exhibit',section:'museum'})
 const layout=await api('museum/layout'),cms=await api('admin/content',null,true)
 const slots=layout.slots
 slots[2]={...slots[2],productId:exhibit.id,active:true}
 await api('admin/content',{action:'publish',revision:cms.revision,content:{...cms.draft,museumSlots:slots}},true)
 assert((await api('collector/products')).some(p=>p.id===exhibit.id&&p.price===6300))
 await doIt('archive',{id:exhibit.id,revision:1,active:false},422)
 const snap=await doIt('backup',{current:pass})
 assert(snap.name.endsWith('.sqlite'))
 copyFileSync('Restore-Review.mjs',join(dir,'Restore-Review.mjs'))
 const restored=spawnSync(process.execPath,[join(dir,'Restore-Review.mjs'),join(dir,'office-snapshots',snap.name),'--check-only'],{encoding:'utf8'})
 assert.equal(restored.status,0,restored.stderr)
 console.log('PASS independent recovery copy integrity')
 await stop();await start()
 assert((await state()).snapshots.includes(snap.name))
 assert((await api('admin/customer-orders',null,true)).orders.some(o=>o.id===result.orderId))
 assert.equal((await api('experience')).title,content.title)
 assert.equal((await api('museum/layout')).slots[2].productId,exhibit.id)
 assert.equal((await api('availability')).availability.find(l=>l.product_id===id&&l.size==='S').stock,4)
 await api('admin/customer-orders',{id:result.orderId,status:'Cancelled'},true)
 assert.equal((await api('availability')).availability.find(l=>l.product_id===id&&l.size==='S').stock,5)
 console.log('PASS Museum publication, backend and visitor data, snapshot and restart persistence')
 const next=crypto.randomUUID()
 await doIt('security',{task:'password',current:pass,next})
 const login=(password,otp='')=>fetch(base+'/api/admin/login',{method:'POST',headers:{Origin:base},body:new URLSearchParams({password,otp}),redirect:'manual'})
 assert.equal((await login(pass)).status,401)
 const r=await login(next);assert.equal(r.status,303);cookie=r.headers.get('set-cookie').split(';')[0]
 const {secret}=await doIt('security',{task:'enroll',current:next})
 const step=Math.floor(Date.now()/30000)
 await doIt('security',{task:'enable',current:next,verify:otp(secret,step)})
 assert.equal((await login(next)).status,401)
 assert.equal((await login(next,otp(secret,step))).status,401)
 assert.equal((await login(next,otp(secret,step+1))).status,303)
 console.log('PASS owner password change, session invalidation, authenticator and replay check')
}finally{await stop();rmSync(dir,{recursive:true,force:true})}

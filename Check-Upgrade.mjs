import {spawn,spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync,copyFileSync,readFileSync,existsSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {join,resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import {randomUUID,createHash} from 'node:crypto'
import {once} from 'node:events'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
process.chdir(dirname(fileURLToPath(import.meta.url)))
const originalRun=process.argv[2]?resolve(process.argv[2]):resolve('Run')
const temp=mkdtempSync(join(tmpdir(),'museum-13-'))
const legacy=join(temp,'atelier-demo.sqlite'),fresh=join(temp,'Run/data/atelier-demo.sqlite')
const password=randomUUID(),port='32645',root='http://127.0.0.1:'+port
let proc,key=''
async function api(path,expected=200,body=null,auth=true){
 const response=await fetch(root+'/api/'+path,{method:body?'POST':'GET',headers:{origin:root,'content-type':'application/json',...(auth?{cookie:key}:{})},body:body?JSON.stringify(body):undefined})
 assert.equal(response.status,expected,path+' unexpected HTTP '+response.status)
 return response.json()
}
const state=()=>api('office/state')
const set=(action,body,expected=200)=>api('office/change',expected,{action,...body})
const orderList=()=>api('admin/customer-orders?q=VOID%20M')
const stock=async size=>(await api('availability')).availability.find(r=>r.product_id==='can'&&r.size===size).stock
const digest=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
function openDb(file,work){const db=new DatabaseSync(file,{readOnly:true});try{return work(db)}finally{db.close()}}
async function start(file,cwd=resolve('Run')){
 key=''
 proc=spawn(process.execPath,['launch.mjs'],{cwd,env:{...process.env,PORT:port,LOCAL_ADMIN_PASSWORD:password,UNBLAK_DB_PATH:file,UNBLAK_INVITE:'1',UNBLAK_DROP:'1',UNBLAK_PRIVATE_DEMO:'1'},stdio:['ignore','ignore','inherit']})
 for(let n=0;n<120;n++){await wait(130);assert.equal(proc.exitCode,null);if(await fetch(root+'/api/catalogue').then(r=>r.ok).catch(()=>false))break}
 await api('office/state',403);await api('admin/customer-orders',403);await api('collector/dashboard',403)
 assert.equal((await fetch(root+'/api/museum/layout')).status,403)
 const login=await fetch(root+'/api/admin/login',{method:'POST',headers:{origin:root},body:new URLSearchParams({password}),redirect:'manual'})
 assert.equal(login.status,303);key=login.headers.get('set-cookie').split(';')[0]
}
async function stop(){if(proc&&proc.exitCode===null){const done=once(proc,'exit');proc.kill();await done}}
try{
 await start(legacy,originalRun)
 const before=await state(),ids=before.products.map(p=>p.id)
 const can=before.products.find(p=>p.id==='can'),startStock=await stock('M')
 const good={requestId:randomUUID(),name:'Private Example',address:'Fictional apartment 82',city:'Pune',state:'Maharashtra',phone:'9000000000',pincode:'411001',email:'example@example.invalid',expectedTotal:can.price*2,items:['M','L'].map(size=>({id:can.id,size,quantity:1,expectedPrice:can.price}))}
 await api('checkout',422,{...good,items:[{...good.items[0],quantity:1.5}]},false)
 await api('checkout',409,{...good,expectedTotal:good.expectedTotal+1},false)
 const {orderId}=await api('checkout',201,good,false)
 assert.equal((await api('checkout',200,good,false)).orderId,orderId)
 assert.equal(await stock('M'),startStock-1)
 const content={...before.draft,about:'Private migration fixture'}
 await set('draft',{rev:before.rev,content})
 await stop()
 const oldHash=digest(legacy)
 for(const f of ['Restore-Review.mjs','Migrate-Private.mjs'])copyFileSync(f,join(temp,f))
 const migrate=()=>spawnSync(process.execPath,[join(temp,'Migrate-Private.mjs'),legacy],{encoding:'utf8'})
 const m=migrate();assert.equal(m.status,0,m.stderr)
 const hash=digest(fresh);assert.notEqual(migrate().status,0);assert.equal(digest(fresh),hash)
 await start(fresh)
 const migrated=await state()
 assert.deepEqual(migrated.products.map(p=>p.id),ids)
 assert.equal(before.invitation,migrated.invitation)
 assert.equal(migrated.draft.about,content.about)
 assert.equal(migrated.live.about,before.live.about)
 assert.equal(migrated.live.cataloguePreview,true)
 const layout=await api('museum/layout')
 assert.equal(layout.slots[2].productId,'socks')
 assert.equal(layout.slots.filter(s=>s.active&&s.productId).length,13)
 console.log('PASS copy-only migration, overwrite refusal, visitor code, preview, app records and preserved website draft')
 const row=(await orderList()).orders[0];assert.equal(row.id,orderId)
 assert.equal((await orderList()).items.length,2)
 await api('admin/customer-orders',200,{id:orderId,status:'Packed',revision:row.revision})
 await api('admin/customer-orders',409,{id:orderId,status:'Cancelled',revision:row.revision})
 await set('draft',{rev:migrated.rev,content:{...migrated.draft,deadline:'2027-02-30T01:10'}},422)
 await set('draft',{rev:migrated.rev,content:{...migrated.draft,title:''}},422)
 await set('draft',{rev:migrated.rev,content:{...migrated.draft,cataloguePreview:false}},422)
 await set('publish',{rev:migrated.rev,content:migrated.draft})
 await set('publish',{rev:migrated.rev,content:migrated.draft},409)
 await api('experience',200,{action:'contact',name:'Preview Tester',email:good.email,message:'Fictional contact form check.'},false)
 assert.equal(openDb(fresh,db=>db.prepare('SELECT COUNT(*) AS n FROM contact_messages WHERE email=?').get(good.email).n),1)
 const snap=await set('backup',{current:password})
 const path=join(dirname(fresh),'office-snapshots',snap.name)
 assert(existsSync(path))
 openDb(path,db=>{
  for(const table of ['office_key','museum_invite','local_admin_sessions','customer_sessions']){
   assert.equal(db.prepare('SELECT count(*) n FROM '+table).get().n,0)
  }
 })
 await stop();await start(fresh)
 const packed=(await orderList()).orders[0]
 assert.equal(packed.status,'Packed');assert.equal(packed.revision,row.revision+1)
 assert.equal((await api('experience')).about,content.about)
 await api('admin/customer-orders',200,{id:orderId,revision:packed.revision,status:'Cancelled'})
 await api('admin/customer-orders',409,{id:orderId,revision:packed.revision,status:'Cancelled'})
 assert.equal(await stock('M'),startStock);assert.equal(await stock('L'),10)
 console.log('PASS contact persistence, invalid submissions, order revision conflicts, restart, publication and single stock restoration for two sizes')
 await stop()
 const restore=spawnSync(process.execPath,[join(temp,'Restore-Review.mjs'),path,'--check-only'],{encoding:'utf8'})
 assert.equal(restore.status,0,restore.stderr)
 const verified=restore.stdout.split('Verified independent recovery copy ')[1].trim()
 assert.notEqual(verified,path)
 await start(verified)
 assert.equal((await orderList()).orders[0].status,'Packed');assert.equal(await stock('M'),startStock-1)
 assert.equal((await api('experience')).about,content.about)
 assert.notEqual((await state()).invitation,before.invitation)
 assert.equal(digest(legacy),oldHash)
 console.log('PASS snapshot stripped of credentials, separate recovery server, packed order and reserved stock recovered, original file hash unchanged')
}finally{await stop();rmSync(temp,{recursive:true,force:true})}

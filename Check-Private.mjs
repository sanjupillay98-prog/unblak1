import {spawn,spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
const temp=mkdtempSync(join(tmpdir(),'unblak-check-')),file=join(temp,'preview.sqlite')
const env={...process.env,UNBLAK_DB_PATH:file,LOCAL_ADMIN_ENABLED:'true',LOCAL_ADMIN_PASSWORD:randomUUID(),HOSTNAME:'127.0.0.1',PORT:'32718'}
const base='http://127.0.0.1:'+env.PORT
let server
try{
 for(let i=0;i<2;i++)assert.equal(spawnSync(process.execPath,['server/init-db.mjs'],{cwd:'Run',env}).status,0)
 const result=spawnSync(process.execPath,['../Source/server/backup-db.mjs',join(temp,'copy.sqlite')],{cwd:'Run',env})
 assert.equal(result.status,0)
 const db=new DatabaseSync(join(temp,'copy.sqlite'),{readOnly:true})
 assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
 assert.equal(db.prepare('select count(*) as n from product_catalogue').get().n,14)
 db.close()
 server=spawn(process.execPath,['server.js'],{env,cwd:'Run',stdio:'inherit'})
 for(let i=0;i<50;i++){
  if(server.exitCode!==null)throw Error('Check port 32718')
  await new Promise(r=>setTimeout(r,200))
  if(await fetch(base+'/api/catalogue').then(r=>r.ok).catch(()=>false))break
 }
 assert.equal(server.exitCode,null)
 const {products}=await (await fetch(base+'/api/catalogue')).json()
 assert.equal(products.length,14)
 assert.equal(products.filter(p=>p.section==='museum').length,13)
 assert.equal(products.flatMap(p=>p.photos).length,134)
 for(const p of products){
  assert.ok(p.previewOnly&&!p.purchasable)
  assert.ok((await fetch(base+'/pieces/'+p.id)).ok,p.id)
  for(const img of p.photos){
   assert.ok(existsSync('Run/public'+img.src),img.src)
   const file=await fetch(base+img.src)
   assert.ok(file.ok&&file.headers.get('content-type')?.startsWith('image/'),img.src)
   await file.arrayBuffer()
  }
 }
 for(const path of ['/','/gallery','/admin/orders','/account','/api/account','/api/availability','/earth-museum/index.html']){
  assert.ok((await fetch(base+path)).ok,path)
 }
 console.log('PASS   Database restore integrity, catalogue, photos, preview locks and local routes')
 const display=await (await fetch(base+'/api/museum/layout')).json()
 assert.equal(new Set(products.map(p=>p.id)).size,14)
 assert.equal(new Set(products.map(p=>p.name)).size,14)
 const assigned=display.slots.filter(s=>s.productId).map(s=>s.productId)
 assert.equal(assigned.length,13)
 assert.equal(new Set(assigned).size,13)
 const fresh=display.products.filter(p=>p.display)
 assert.equal(fresh.length,12)
 const images=fresh.flatMap(p=>p.photos.map(a=>a.src))
 assert.equal(images.length,128)
 assert.equal(new Set(images).size,128)
 for(const p of fresh){
  assert.ok(assigned.includes(p.id))
  assert.ok(p.photos.some(a=>a.src===p.display.front))
  assert.ok(p.photos.some(a=>a.src===p.display.back))
  assert.notEqual(p.display.front,p.display.back)
 }
 console.log('PASS   Unique products, occupied positions, 12 galleries, 128 photos, 24 cutouts')
 const api=base+'/api/admin/content'
 assert.equal((await fetch(api)).status,403)
 const login=await fetch(base+'/api/admin/login',{method:'POST',headers:{Origin:base},body:new URLSearchParams({password:env.LOCAL_ADMIN_PASSWORD}),redirect:'manual'})
 assert.equal(login.status,303)
 const cookie=login.headers.get('set-cookie').split(';')[0]
 const headers={cookie,Origin:base,'Content-Type':'application/json'}
 const {draft,revision,products:admin}=await (await fetch(api,{headers})).json()
 assert.equal(admin.filter(p=>p.section==='museum').length,13)
 const slots=Array.from({length:20},(_,i)=>({productId: i===0?'tribe':'',image:'',note:'',light:1,active:true}))
 const send=(action,r)=>fetch(api,{method:'POST',headers,body:JSON.stringify({content:{...draft,museumSlots:slots},action,revision:r})})
 const count=async ()=>{
  const layout=await (await fetch(base+'/api/museum/layout')).json()
  assert.equal(layout.slots.length,20)
  return layout.slots.filter(s=>s.active&&layout.products.some(p=>p.id===s.productId)).length
 }
 assert.equal(await count(),13)
 for(const route of ['/gallery','/museum','/living-museum','/earth-museum/index.html']){
  const result=await fetch(base+route)
  assert.ok((await result.text()).includes('/earth-museum/visit.js'),route)
 }
 const track=await fetch(base+'/earth-museum/after-hours.wav')
 assert.equal(track.status,200)
 const bytes=Buffer.from(await track.arrayBuffer())
 assert.equal(bytes.toString('ascii',0,4),'RIFF')
 assert.equal(bytes.toString('ascii',8,12),'WAVE')
 assert.equal(bytes.readUInt32LE(24),32000)
 assert(bytes.length>=2560000)
 const script=await (await fetch(base+'/earth-museum/visit.js')).text()
 new Function(script)
 assert.ok(script.includes('/api/museum/layout')&&script.includes('function partition'))
 const home=await (await fetch(base)).text()
 assert.ok(home.includes('/earth-museum/index.html'))
 slots[0].productId='jorts'
 slots[1].productId='jorts'
 assert.equal((await send('draft',revision)).status,422)
 slots[1].productId=''
 slots[0].productId='can'
 assert.equal((await send('publish',revision)).status,422)
 slots[0].productId='tribe'
 slots[0].image='/api/images/'+randomUUID()
 assert.equal((await send('draft',revision)).status,422)
 slots[0].image='/img/museum/warli-cypher-cutout.webp'
 assert.equal((await send('draft',revision)).status,200)
 assert.equal(await count(),13)
 assert.equal((await send('publish',revision)).status,409)
 assert.equal((await send('publish',revision+1)).status,200)
 assert.equal(await count(),1)
 for(const [id,n] of [['tracksuit-01',9]])for(let k=0;k<n;k++)assert.ok(existsSync('Run/public/img/museum-spin/'+id+'/'+k+'.webp'))
 console.log('PASS   Owner login, slot validation, draft isolation, revision conflict, publication and museum routes')
}finally{
 if(server&&server.exitCode===null){const closed=once(server,'exit');server.kill();await closed}
 rmSync(temp,{recursive:true,force:true})
}

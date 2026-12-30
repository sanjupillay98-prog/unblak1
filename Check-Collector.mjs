import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
const temp=mkdtempSync(join(tmpdir(),'collector-')),base='http://127.0.0.1:32729',password=randomUUID()
let server,cookie
const api=async(op,b,owner=false,expected=200)=>{
 const r=await fetch(base+'/api/collector/'+op,{method:b?'POST':'GET',headers:{Origin:base,'Content-Type':'application/json',...(owner?{cookie}:{})},body:b?JSON.stringify(b):undefined})
 const v=await r.json();assert.equal(r.status,expected,op+' '+r.status+' '+JSON.stringify(v).slice(0,90));return v
}
async function start(){
 server=spawn(process.execPath,['launch.mjs'],{cwd:'Run',env:{...process.env,PORT:'32729',LOCAL_ADMIN_PASSWORD:password,UNBLAK_DB_PATH:join(temp,'sample.sqlite')},stdio:['ignore','ignore','inherit']})
 for(let i=0;i<90;i++){await wait(160);if(await fetch(base+'/api/catalogue').then(r=>r.ok).catch(()=>false))break}
 const login=await fetch(base+'/api/admin/login',{method:'POST',headers:{Origin:base},body:new URLSearchParams({password}),redirect:'manual'})
 assert.equal(login.status,303)
 cookie=login.headers.get('set-cookie').split(';')[0]
 const html=await fetch(base+'/admin/orders',{headers:{cookie}}).then(r=>r.text())
 assert(html.includes('Business overview')&&html.includes('signature-desk'),'missing integrated dashboard')
}
async function stop(){if(server&&server.exitCode===null){server.kill();await once(server,'exit')}}
try{
 await start()
 await api('dashboard',null,false,403)
 const items=await api('products');assert.equal(items.length,14)
 for(const path of ['/','/earth-museum/index.html','/studio/index.html','/studio/app.js','/studio/ui.css','/api/availability','/api/museum/layout'])assert.equal((await fetch(base+path)).status,200,path)
 console.log('PASS  Owner sign-in, admin link, routes, restricted data')
 const lines=[]
 for(const p of items){
 await api('view',{id:p.id,token:randomUUID()})
 await api('rating',{id:p.id,score:4,note:'Fit test',token:randomUUID()})
 if(p.id!=='can')lines.push({id:p.id,price:p.price,size:p.sizes.at(-1)})
 }
 const b={token:randomUUID(),lines,name:'Test ग्राहक',phone:'+910000000000',consent:true}
 const can=items.find(p=>p.id==='can')
 for(const patch of [{lines:[null]},{lines:[lines[0],lines[0]]},{lines:[{id:'can',size:can.sizes[0],price:can.price}] },{consent:false},{lines:[]},{phone:''},{lines:[{...lines[0],size:'invalid'}]},{lines:[{...lines[0],price:1}]},{lines:[{...lines[0],id:'unknown'}]}])await api('enquiry',{...b,...patch},false,400)
 const saved=await Promise.all([api('enquiry',b),api('enquiry',b)])
 assert.equal(saved[0].ref,saved[1].ref)
 await api('enquiry',{...b,name:'Different'},false,409)
 const change={ref:saved[0].ref,previous:'New',status:'Contacted'}
 await api('status',change,false,403);await api('status',change,true);await api('status',change,true,409)
 await api('plan',{id:'socks',day:'2027-03-17'},true)
 console.log('PASS  14 product mappings, ratings, duplicate retries, invalid data, private status edits')
 await stop();await start()
 const d=await api('dashboard',null,true)
 assert.equal(d.events.length,15);assert.equal(d.views.length,14);assert.equal(d.plans[0].day,'2027-03-17')
 const record=d.events.find(e=>e.kind==='enquiry')
 assert.equal(record.status,'Contacted');assert.equal(record.payload.name,b.name);assert.equal(record.payload.phone,b.phone)
 assert.deepEqual(record.payload.lines.map(({id,size,price})=>({id,size,price})),lines)
 console.log('PASS  Restart preserved all sizes, customer, plan, views, ratings and enquiry')
}finally{await stop();rmSync(temp,{recursive:true,force:true})}

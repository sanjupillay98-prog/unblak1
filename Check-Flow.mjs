import {DatabaseSync} from 'node:sqlite'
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
import vm from 'node:vm'
import fs from 'node:fs'
class Node {
 constructor(tag){this.tag=tag;this.children=[];this.options=[];this.dataset={};this.value=''}
 append(...a){this.children.push(...a)}
 replaceChildren(...a){this.children=a}
 setAttribute(k,v){this[k]=v}
 add(o,i){if(i===0)this.options.unshift(o);else this.options.push(o)}
 scrollIntoView(){}
 get childElementCount(){return this.children.length}
}
function walk(n){return [n,...(n.children||[]).flatMap(walk)]}
const src=fs.readFileSync('Run/public/studio/app.js','utf8')
const data=[{id:'tribe'},{id:'socks'}]
async function run(search){
const els={},root=new Node('div');els.root=root
const ctx={console,crypto,URLSearchParams,location:{search},AbortSignal,Option:class{constructor(name,value){this.name=name;this.value=value}},document:{body:new Node('body'),createElement:t=>new Node(t),getElementById:id=>els[id]??=new Node(id)},localStorage:{getItem:()=>JSON.stringify(data.map(p=>p.id)),setItem(){}},window:{scrollTo(){},addEventListener(){}},fetch:(url,opts={})=>fetch(base+url,{...opts,headers:{...opts.headers,Origin:base,...(search==='?owner'?{cookie}:{})}})}
await vm.runInNewContext(src,ctx)
const find=tag=>walk(root).filter(n=>n.tag===tag)
if(search==='?owner'){
const click=label=>find('button').find(n=>n.textContent===label).onclick()
assert(find('h2').some(n=>n.textContent==='Follow-ups · 1'))
assert.equal(find('div').filter(n=>n.className==='bar').length,2)
click('Orders')
assert.equal(find('article').length,1)
assert(find('small').some(n=>n.textContent==='DEMO-01'))
const pick=find('select')[0];pick.value='New';pick.onchange()
assert.equal(find('article').length,0)
click('Test orders')
assert(find('div').some(n=>n.textContent==='Tracking · TEST-123'))
click('Overview')
assert(find('strong').some(n=>n.textContent==='Demo'))
find('button').find(n=>n.className==='entry'&&walk(n).some(v=>v.textContent?.startsWith('UB-'))).onclick()
assert(find('a').some(n=>n.href==='tel:+910000000000'))
const status=find('select').find(n=>n['aria-label']?.startsWith('Status UB-'))
status.value='Contacted';await status.onchange()
assert.equal((await api('dashboard',null,true)).events.find(e=>e.kind==='enquiry').status,'Contacted')
for(const text of ['Products','Feedback','Enquiries']){find('button').find(n=>n.textContent===text).onclick();assert(find('article').length)}
}else{
for(const n of find('input')){if(n.type==='tel')n.value='+910000000000';else if(n.type==='checkbox')n.checked=true;else n.value='Test'}
for(const n of find('select'))n.value=search?'5':n.options.at(-1).value
const form=find('form')[0];await Promise.all([1,2].map(()=>form.onsubmit({preventDefault(){}})))
assert(els.title.textContent.includes('received'),els.notice.textContent)
}
}
const id='TEST-'+randomUUID()
async function order(body,expected=200,owner=true){
 const r=await fetch(base+'/api/admin/orders',{method:body?'POST':'GET',headers:{Origin:base,'Content-Type':'application/json',...(owner?{cookie}:{})},body:body?JSON.stringify({id,...body}):undefined})
 const result=await r.json();assert.equal(r.status,expected,JSON.stringify(result).slice(0,120))
 return result.orders?.filter(o=>o.id===id)
}
try{
 await start()
 const line={action:'create',product:'can',size:'M',quantity:2}
 await order(line,403,false);await order(line);await order(line)
 const records=await order();assert.equal(records.length,1);assert.equal(records[0].status,'New')
 assert.equal(records[0].total,9000);assert.equal(records[0].product,'UNBLAK VOID')
 await order({...line,quantity:3},409)
 const shipped={action:'advance',status:'Shipped',tracking:'TEST-123'}
 await order(shipped,409);await order({action:'advance',status:'Packed'})
 assert.equal((await order())[0].status,'Packed')
 await order({...shipped,tracking:''},422);await order(shipped)
 await run('');await run('?rate=tribe')
 const sample=new DatabaseSync(join(temp,'sample.sqlite'))
 sample.exec("INSERT INTO customer_orders(id,customer_name,email,phone,address,city,state,pincode,total,status) VALUES('DEMO-01','Demo','demo@example.invalid','0000000000','Test Street','Pune','Maharashtra','411001',4500,'Packed')")
 sample.close()
 const snapshot=await api('dashboard',null,true)
 assert.deepEqual(snapshot.orders.counts,[{status:'Packed',n:1}])
 assert.equal(snapshot.orders.recent[0].id,'DEMO-01')
 assert.equal(snapshot.orders.samples.length,1)
 assert.equal(snapshot.orders.recent[0].customer_name,'Demo')
 const bid={token:randomUUID(),bidder:'Example',amount:14800,id:snapshot.products.find(x=>x.id!=='can').id}
 await api('bid',bid,false,403)
 await api('bid',{...bid,amount:-1},true,400)
 await api('bid',bid,true)
 await api('bid',bid,true,409)
 await api('bid',{token:bid.token,closed:true},true)
 await api('bid',{token:bid.token,closed:false},true)
 const hall=await fetch(base+'/api/museum/layout').then(r=>r.json())
 console.log('First slot',hall.products.find(p=>p.id===hall.slots.find(s=>s.active).productId)?.name)
 await run('?owner')
 await stop();await start()
 const saved=(await order())[0];assert.equal(saved.status,'Shipped');assert.equal(saved.tracking,'TEST-123')
 console.log('PASS private test order, duplicate protection, packing, tracking, shipping and restart')
 const d=await api('dashboard',null,true)
 assert.equal(d.bids.length,1)
 assert.equal(d.bids[0].closed,0)
 assert.equal(d.bids[0].bidder,bid.bidder)
 console.log('PASS owner-only bid validation, duplicate prevention, close, reopen and restart')
 assert.equal(d.events.length,2)
 const enquiry=d.events.find(e=>e.kind==='enquiry')
 assert.equal(enquiry.status,'Contacted');assert.equal(enquiry.payload.lines.length,2)
 assert.equal(d.events.find(e=>e.kind==='rating').payload.score,5)
 console.log('PASS overview, product ranking, customer and test order separation, simulated DOM, real private HTTP and SQLite, double submits, owner tabs, status and restart')
}finally{await stop();rmSync(temp,{recursive:true,force:true})}

import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
const dir=mkdtempSync(join(tmpdir(),'atelier-')), pass=crypto.randomUUID(), base='http://127.0.0.1:31573'
let child,cookie
async function api(path,body,owner=false,expected=200){
 const r=await fetch(base+'/api/'+path,{headers:{origin:base,'content-type':'application/json',...(owner?{cookie}:{})},method:body?'POST':'GET',body:body?JSON.stringify(body):undefined})
 const a=await r.json()
 assert.equal(r.status,expected,path+' '+r.status+' '+(a.message||''))
 return a
}
async function start(){
 child=spawn(process.execPath,['launch.mjs'],{cwd:'Run',env:{...process.env,PORT:'31573',LOCAL_ADMIN_PASSWORD:pass,UNBLAK_DB_PATH:join(dir,'atelier-demo.sqlite'),UNBLAK_COLLECTION:'1',UNBLAK_DROP:'1',UNBLAK_INVITE:'1',UNBLAK_PRIVATE_DEMO:'1'},stdio:['ignore','ignore','inherit']})
 for(let i=0;i<90;i++){await wait(150);if(await fetch(base+'/api/catalogue').then(r=>r.ok).catch(()=>false))break}
 const r=await fetch(base+'/api/admin/login',{method:'POST',headers:{Origin:base},body:new URLSearchParams({password:pass}),redirect:'manual'})
 assert.equal(r.status,303);cookie=r.headers.get('set-cookie').split(';')[0]
 const html=await fetch(base+'/admin/orders',{headers:{cookie}}).then(r=>r.text())
 assert(html.includes('Business overview')&&!html.includes('Catalogue records'))
}
async function stop(){if(child&&child.exitCode===null){const done=once(child,'exit');child.kill();await done}}
import vm from 'node:vm'
const empty=()=>{}
function surface(width,path){
 const ids={},errors=[],store={},page={hash:'',search:'',pathname:path}
 class Element{
  style={setProperty:empty};classList={toggle:empty,add:empty,remove:empty};dataset={};firstChild={};children=[];value='';innerHTML='';open=false
  setAttribute(k,v){this[k]=v}addEventListener(){}focus(){}scrollIntoView(){}
  getContext(){return new Proxy({canvas:this,createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:s=>({width:s.length*7}),createLinearGradient:()=>({addColorStop:empty}),createRadialGradient:()=>({addColorStop:empty})},{get:(t,k)=>t[k]??empty})}
  querySelector(k){return k==='.dangerBox'?null:new Element()}
  querySelectorAll(){return []}
  appendChild(n){this.children.push(n);return n}
  prepend(n){errors.push(n.textContent)}replaceChildren(){this.children=[]}after(){}pause(){}play(){return Promise.resolve()}
  showModal(){this.open=true}close(){this.open=false}animate(){}getBoundingClientRect(){return {x:0,y:0,width:150,height:220}}
 }
 const el=k=>ids[k]??=new Element()
 const env={Event,dispatchEvent:e=>{env.latest=e.type},Error,URL,URLSearchParams,structuredClone,crypto,console:{log:empty,error:x=>errors.push(String(x))},document:{readyState:'complete',head:el('head'),body:el('body'),getElementById:el,createElement:()=>new Element(),querySelector:el,querySelectorAll:()=>[],addEventListener:empty},matchMedia:()=>({matches:false,addEventListener:empty}),Image:Element,Path2D:class{},performance,innerWidth:width,innerHeight:width===390?844:900,devicePixelRatio:1,requestAnimationFrame:f=>{env.frame=f},setTimeout,clearTimeout,setInterval:empty,localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},location:page,addEventListener:empty,scrollTo:empty,fetch:(u,b)=>fetch(base+u,{...b,headers:{cookie,Origin:base,...b?.headers}})}
 env.window=env
 const ctx=vm.createContext(env)
 return {run:s=>vm.runInContext(s,ctx),read:f=>vm.runInContext(readFileSync('Run/public/'+f,'utf8').replace("resize();mediaState();requestAnimationFrame(animate);","window.scene={cam,dest,pieces,render,move,lens,lookBy,keyMove,plan,reset,startKey,endKey,gestures,getView:()=>({horizon,baseH,magnification,F,h,w})};resize();mediaState();requestAnimationFrame(animate);"),ctx),el,errors,env}
}
try{
 await start()
 const state=await api('office/state',null,true)
 const launch=['can','tribe','socks']
 assert.deepEqual([state.live.feature1,state.live.feature2,state.live.feature3],launch)
 assert.equal(state.live.cataloguePreview,false)
 const products=(await api('catalogue')).products
 const tin=products.find(p=>p.id==='can')
 assert(tin.description.includes('plain black T-shirt')&&!/mystery/i.test(tin.description))
 assert.deepEqual(tin.photos.map(p=>p.label),['Front','Inside','Back'])
 for(const photo of tin.photos)assert(readFileSync('Run/public'+photo.src).length>1000)
 assert.deepEqual(tin.sizes,['S','M','L','XL','XXL'])
 console.log('PASS VOID plain tee description, three gallery views and sizes')
 for(const photo of tin.photos){
  const media=await fetch(base+photo.src);assert.equal(media.status,200);assert((await media.arrayBuffer()).byteLength>1000)
 }
 const film=await fetch(base+'/films/void-orbit.mp4?apparel=2')
 assert.equal(film.status,200);assert((await film.arrayBuffer()).byteLength>100000)
 const detail=await fetch(base+'/pieces/can').then(r=>r.text())
 assert(detail.includes('plain black T-shirt'));assert(!detail.includes('design remains a mystery'))
 console.log('PASS served product copy, gallery files and campaign video')
 const drop=launch.map(id=>products.find(p=>p.id===id))
 for(const p of drop){
 assert.notEqual(p.section,'museum');assert(p.purchasable)
 const page=await fetch(base+'/pieces/'+p.id);assert.equal(page.status,200);assert((await page.text()).includes(p.name))
 }
 const route='/earth-museum/index.html'
 assert.equal((await fetch(base+'/api/museum/layout')).status,403)
 const accepted=await fetch(base+route,{method:'POST',headers:{origin:base},body:new URLSearchParams({code:state.invitation}),redirect:'manual'})
 assert.equal(accepted.status,303)
 const session={headers:{cookie:accepted.headers.get('set-cookie').split(';')[0]}}
 const room=await (await fetch(base+'/api/museum/layout',session)).json()
 assert.equal(room.slots.length,20);assert.equal(room.slots.filter(x=>x.active).length,12)
 assert(!room.products.some(p=>launch.includes(p.id)))
 assert(!room.slots.some(p=>launch.includes(p.productId)))
 console.log('PASS shop pages, visitor access, 12 exhibits, 8 free')
 const dna=room.products.find(p=>p.id==='ub-dna')
 assert.equal(dna.name,'UNBLAK DNA');assert.equal(room.slots[0].productId,dna.id)
 assert.equal(dna.photos.length,9)
 for(const photo of dna.photos)assert(readFileSync('Run/public'+photo.src).length>1000)
 assert.equal((await (await fetch(base+'/earth-museum/editions.json')).json())[dna.id],undefined)
 console.log('PASS UNBLAK DNA, nine photos, first pedestal, no price')
 const home=surface(390,'/')
 home.el('.release-note').parentNode=home.el('.ub81-row')
 home.el('#drop').after=x=>home.env.notice=x
 await home.read('office/store.js')
 for(let i=0;i<100&&!home.el("#hero-title").textContent;i++)await wait(50)
 assert.deepEqual(home.errors,[])
 assert.equal(home.el('#collection-title').textContent,'The Drop')
 assert.equal(home.el('#drop').children.length,1)
 assert.equal(home.el('#drop').children[0].children.length,3)
 assert.equal(home.env.notice.children[1].textContent,state.live.teaser)
 assert.equal(home.el('#museum').children[0].action,'/earth-museum/index.html')
 console.log('PASS three cards, catalogue notice, museum form')
 const ui=surface(1440,'/admin')
 await ui.read('office/main.js')
 for(const id of ui.run('links.map(i=>i[0])')){
  ui.env.location.hash='#'+id
  await ui.run('load()')
  assert.deepEqual(ui.errors,[],id)
  assert(ui.el('screen').innerHTML.length>50,id)
 }
 ui.run("edit('ub-dna')");assert(ui.el('fields').innerHTML.includes('UNBLAK DNA'))
 ui.run("edit('')");assert(ui.el('fields').innerHTML.includes('Publish product'))
 console.log('PASS simulated dashboard navigation, 18 management sections and product forms')
 for(const width of [320,390,1440]){
  const view=surface(width,'/earth-museum/index.html')
  await view.read('earth-museum/visit.js')
  assert.deepEqual(view.errors,[])
  view.el('enter').onclick({detail:1});view.env.frame(1000)
  const scene=view.env.scene
  for(const p of scene.pieces){
   if(p.display){p.front={width:350,height:500};p.back=p.front}else{p.plane={width:350,height:500};p.aspect=.7}
  }
  // Check the updated movement script with the same disposable simulation.
  scene.reset(true)
  let z=scene.dest.z
  scene.startKey('w');scene.endKey('w')
  assert(scene.dest.z>z,'forward');z=scene.dest.z
  scene.startKey('s');scene.endKey('s')
  assert(scene.dest.z<z,'back')
  scene.reset(true)
  scene.keyMove('d',.42);assert(scene.dest.x>0)
  scene.keyMove('a',.42);assert(Math.abs(scene.dest.x)<.01)
  assert(scene.plan.contains([scene.dest.x,scene.dest.z]))
  scene.reset(true)
  const initial=scene.getView()
  scene.lookBy(-width*1.55,0)
  assert(Math.abs(scene.dest.yaw-2*Math.PI)<.001,'full horizontal turn')
  scene.lookBy(0,initial.h*3);assert(scene.getView().horizon>initial.h*.9,'look up')
  scene.lookBy(0,-initial.h*6);assert(scene.getView().horizon<0,'look down')
  scene.reset(true)
  view.el('zoomIn').onclick();assert(scene.getView().magnification>1)
  view.el('zoomOut').onclick();assert.equal(scene.getView().magnification,1)
  // Test gestures on an independent controller with deterministic hit testing.
  let moves=0,inspections=0,drags=0,zooms=0,hit='floor'
  const g=scene.gestures({pick:()=>hit==='floor'?{kind:'floor',point:[0,1]}:{kind:'exhibit',id:1},inspect:()=>inspections++,move:()=>moves++,look:()=>drags++,zoom:r=>{if(r>1)zooms++}})
  g.down(1,[50,60],10);g.up(1,[50,60],50);assert.equal(moves,0)
  g.down(1,[50,60],120);g.up(1,[50,60],160);assert.equal(moves,1)
  g.down(1,[50,60],300);g.change(1,[100,100]);g.up(1,[100,100],340);assert.equal(drags,1)
  g.down(1,[30,60],400);g.down(2,[70,60],410);g.change(2,[90,60]);g.up(2,[90,60],430);g.up(1,[30,60],440);assert.equal(zooms,1);assert.equal(moves,1)
  hit='exhibit';g.down(1,[50,60],550);g.up(1,[50,60],570);assert.equal(inspections,1)
  g.down(1,[50,60],600);g.cancel();g.up(1,[50,60],630);assert.equal(inspections,1)
  scene.reset(true)
  console.log('PASS directional movement, 360-degree yaw, vertical view, zoom and gesture simulation',width)
  Object.assign(scene.cam,{x:0,z:67.48,yaw:Math.PI});Object.assign(scene.dest,scene.cam)
  view.env.frame(1350)
  assert(scene.pieces.some(p=>p.loc&&p.loc.x>=0&&p.loc.x<width),'Return view at '+width)
  for(const piece of scene.pieces){
   const pos={x:0,z:piece.z+2.4,yaw:Math.atan2(piece.x,-2.4)}
   Object.assign(scene.cam,pos);Object.assign(scene.dest,pos);scene.render()
   assert(piece.loc,piece.id+' missing from reverse view')
  }
  console.log('PASS end turn and all 12 rear projections',width)
  view.el('tourStart').onclick()
  for(let i=0;i<12;i++){
   view.env.frame(2000+i*500)
   assert(view.el('tourStop').textContent.startsWith(String(i+1).padStart(2,'0')))
   if(i===0){
    assert(view.el('tourStop').textContent.includes('UNBLAK DNA'))
    view.el('tourStop').onclick();assert.equal(view.el('piece').textContent,'UNBLAK DNA')
    assert(view.el('collect').hidden);view.el('tourNext').onclick();continue
   }
   if(i<11)view.el('tourNext').onclick()
  }
  view.el('tourStop').onclick();assert.equal(view.el('amount').hidden,true);assert.equal(view.el('collect').hidden,true);view.el('savePiece').onclick()
  assert(view.el('savePiece').textContent.includes('Saved'))
  view.el('goToPiece').onclick();view.el('directory').onclick()
  assert.equal(view.el('roomMap').children.length,20)
  assert.equal(view.el('savedList').children.length,1)
  assert.deepEqual(view.errors,[])
  console.log('PASS simulated store, Museum script, all 12 tour stops, map and saved piece at width',width)
 }
 let auth=''
 async function customer(path,body,expected=200){
 const r=await fetch(base+'/api/'+path,{headers:{origin:base,'content-type':'application/json',cookie:auth},method:body?'POST':'GET',body:body?JSON.stringify(body):undefined})
 const result=await r.json();assert.equal(r.status,expected,path+' '+r.status+' '+result.message)
 if(r.headers.get('set-cookie'))auth=r.headers.get('set-cookie').split(';')[0]
 return result
 }
 const user={username:'sample.member',password:crypto.randomUUID()}
 await customer('account',{...user,action:'register'})
 await customer('account',{...user,action:'register'},409)
 await customer('account',{action:'save',id:'tribe'})
 await customer('account',{action:'logout'})
 assert.equal((await customer('account')).username,null)
 await customer('account',{...user,password:crypto.randomUUID(),action:'login'},401)
 assert.deepEqual((await customer('account',{...user,action:'login'})).ids,['tribe'])
 console.log('PASS registration, duplicate, logout, invalid password, sign-in and wardrobe')
 const data={name:'Example Test',phone:'9000000000',email:'test@example.invalid',address:'Fictional test address',city:'Pune',state:'Maharashtra',pincode:'411001',expectedTotal:4500,requestId:crypto.randomUUID(),items:[{id:'can',size:'M',quantity:1,expectedPrice:4500}]}
 data.items=drop.map(p=>({id:p.id,size:p.sizes[0],quantity:1,expectedPrice:p.price}))
 data.expectedTotal=drop.reduce((n,p)=>n+p.price,0)
 const quantities=async()=>{const rows=(await api('availability')).availability;return drop.map(p=>rows.find(r=>r.product_id===p.id&&r.size===p.sizes[0]).stock)}
 const original=await quantities()
 const order=await customer('checkout',data,201)
 assert.equal((await customer('checkout',data)).orderId,order.orderId)
 assert(JSON.stringify(await customer('account/orders')).includes(order.orderId))
 await api('office/members',null,false,403)
 const members=await api('office/members',null,true)
 assert.equal(members.accounts[0].latest,order.orderId)
 console.log('PASS authenticated 3-item checkout, retry, order history and owner-only account list')
 const draft={...state.draft,launchTitle:'Private selection',showCampaign:false}
 await api('office/change',{action:'draft',rev:state.rev,content:draft},true)
 assert.equal((await api('experience')).launchTitle,'The Drop')
 await api('office/change',{action:'publish',rev:state.rev+1,content:draft},true)
 assert.equal((await api('experience')).launchTitle,'Private selection')
 await stop();await start()
 assert.equal((await customer('account')).username,user.username)
 assert.equal((await api('experience')).feature2,'tribe')
 const orders=(await api('admin/customer-orders',null,true)).orders
 assert.equal(orders.filter(o=>o.id===order.orderId).length,1)
 assert.deepEqual(await quantities(),original.map(n=>n-1))
 const cancel={id:order.orderId,status:'Cancelled'}
 await api('admin/customer-orders',cancel,true);assert.deepEqual(await quantities(),original)
 await api('admin/customer-orders',cancel,true,409);assert.deepEqual(await quantities(),original)
 console.log('PASS restart, admin order appears once and cancellation restores stock exactly once')
}finally{await stop();rmSync(dir,{recursive:true,force:true})}

import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
const dir=mkdtempSync(join(tmpdir(),'atelier-')), pass=crypto.randomUUID(), base='http://127.0.0.1:32644'
let child,cookie
async function api(path,body,owner=false,expected=200){
 const r=await fetch(base+'/api/'+path,{headers:{origin:base,'content-type':'application/json',...(owner?{cookie}:{})},method:body?'POST':'GET',body:body?JSON.stringify(body):undefined})
 const a=await r.json()
 assert.equal(r.status,expected,path+' '+r.status+' '+(a.message||''))
 return a
}
async function start(){
 child=spawn(process.execPath,['launch.mjs'],{cwd:'Run',env:{...process.env,PORT:'32644',LOCAL_ADMIN_PASSWORD:pass,UNBLAK_DB_PATH:join(dir,'atelier-demo.sqlite'),UNBLAK_DROP:'1',UNBLAK_PRIVATE_DEMO:'1'},stdio:['ignore','ignore','inherit']})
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
 return {run:s=>vm.runInContext(s,ctx),read:f=>vm.runInContext(readFileSync('Run/public/'+f,'utf8'),ctx),el,errors,env}
}
try{
 await start()
 const ui=surface(1440,'/admin')
 await ui.read('office/main.js')
 for(const id of ui.run('links.map(i=>i[0])')){
  ui.env.location.hash='#'+id
  await ui.run('load()')
  assert.deepEqual(ui.errors,[],id)
  assert(ui.el('screen').innerHTML.length>50,id)
 }
 ui.run("edit('socks')");assert(ui.el('fields').innerHTML.includes('Cushion Core Socks'))
 ui.run("edit('')");assert(ui.el('fields').innerHTML.includes('Publish product'))
 console.log('PASS simulated dashboard navigation, 17 management sections and product forms')
 for(const width of [320,390,1440]){
  const app=surface(width,'/')
  app.el('.release-note').parentNode=app.el('.ub81-row')
  app.read('office/store.js')
  for(let n=0;n<240&&!app.el('#hero-title').textContent;n++)await wait(50)
  assert(!app.el('#drop').children.some(el=>el.className==='storeIssue'))
  assert.equal(app.el('#drop').children.find(x=>x.className==='officeCards')?.children.length,3)
  assert.equal(app.el('#hero-title').textContent,'UNBLAK')
  for(const card of app.el('#drop').children.find(x=>x.className==='officeCards').children){
   const size=card.children[1].children[0],button=card.children[3]
   assert(button.disabled)
   size.onclick()
   assert(!button.disabled)
   await button.onclick()
   assert.equal(app.env.latest,'unblak-bag')
  }
  assert.equal(JSON.parse(app.env.localStorage.getItem('unblak-cart')).length,3)
  const view=surface(width,'/earth-museum/index.html')
  await view.read('earth-museum/visit.js')
  assert.deepEqual(view.errors,[])
  view.el('enter').onclick({detail:1});view.env.frame(1000)
  view.el('tourStart').onclick()
  for(let i=0;i<12;i++){
   view.env.frame(2000+i*500)
   assert(view.el('tourStop').textContent.startsWith(String(i+1).padStart(2,'0')))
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
}finally{await stop();rmSync(dir,{recursive:true,force:true})}

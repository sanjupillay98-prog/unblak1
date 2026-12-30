const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const s=fs.readFileSync('Run/public/earth-museum/visit.js','utf8')
function part(a,b){const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);return s.slice(i,j)}
const room={},win={},canvas={},nodes={room,visit:{classList:{add(){}}},lens:{},guideLine:{},dismissGuide:{}}
for(const el of [room,win,canvas])el.addEventListener=(k,f)=>el[k]=f
Object.assign(canvas,{closest:()=>null});room.setPointerCapture=()=>{}
const dest={x:0,z:0,yaw:0},cam={...dest,y:1.68}
const bays=Array.from({length:11},(_,i)=>4.08+6.34*i)
const pieces=[0,1,2,3,5,6,7,9,11,12,14,16,18].map(idx=>({idx,x:(idx%2?1:-1)*([3.12,3.13][Math.floor(idx/2)]??3.18),z:[7.25,13.5,20][Math.floor(idx/2)]??bays[Math.floor(idx/2)]+3.17}))
const ctx={dest,window:win,document:{addEventListener(){}},canvas,performance,matchMedia:()=>({matches:true}),$:id=>nodes[id],clamp:(n,a,b)=>Math.min(b,Math.max(n,a)),w:400,h:800,F:400,horizon:360,cam,bays,pieces,half:5.95,lowMotion:true,inside:true,modal:null}
vm.runInNewContext(part('let focusPiece','function resize')+';baseH=360;baseF=400;'+part('const turns=','function partition')+part('function visible','function render')+part('function move(l,r','function keyMove')+part('let hitButton','let last=0,lastRender')+';this.plan=plan;this.travel=travel',ctx)
let time=0
const ev=(x,y,id=1,type='touch')=>({button:0,target:canvas,pointerId:id,pointerType:type,clientX:x,clientY:y,timeStamp:time+=35})
function tap(x,y,type='touch'){room.pointerdown(ev(x,y,1,type));room.pointerup(ev(x,y,1,type))}
for(const type of ['touch','mouse']){
 Object.assign(cam,{x:0,z:0,yaw:0});Object.assign(dest,cam)
 tap(200,600,type);assert.equal(cam.z,0);tap(200,600,type);assert.equal(cam.z,2.8)
 tap(200,100,type);tap(200,100,type);assert.equal(cam.z,2.8)
 tap(200,700,type);room.pointercancel();tap(200,700,type);assert.equal(cam.z,2.8)
 room.pointerdown(ev(100,400));room.pointermove(ev(10,10));room.pointerup(ev(10,10))
 assert(ctx.horizon>=.15*ctx.h&&dest.yaw>0)
 room.pointerdown(ev(100,480));room.pointermove(ev(100,1100));room.pointerup(ev(100,1100))
 assert(ctx.horizon<=.79*ctx.h)
 ctx.horizon=360;vm.runInNewContext('baseH=360',ctx)
}
room.pointerdown(ev(110,490));room.pointerdown(ev(210,490,2));room.pointermove(ev(310,490,2));room.pointerup(ev(310,490,2));room.pointerup(ev(110,490));assert.equal(ctx.F,800);assert.equal(Number(dest.z.toFixed(2)),2.8)
const {plan}=ctx
assert(!plan.contains([-3.12,7.25])&&!plan.clear([0,8],[0,12])&&!plan.contains([5.5,7]))
for(const reversed of [false,true]){
 const a=[0,0],b=[0,67.47]
 const route=plan.route(...(reversed?[b,a]:[a,b]))
 assert(route.length>=5)
 for(let i=1;i<route.length;i++)assert(plan.clear(route[i-1],route[i]))
 for(const step of [.08,.8,1.23]){
  Object.assign(cam,{x:0,z:reversed?67.47:0,yaw:reversed?Math.PI:0});Object.assign(dest,cam)
  for(let i=0;i<Math.ceil(90/step);i++){
   const prev=[cam.x,cam.z];ctx.move(0,step,true);Object.assign(cam,dest)
   assert(plan.clear(prev,[cam.x,cam.z]))
  }
  assert(reversed?cam.z<0:cam.z>67,'Failed passage '+[reversed,step,cam.z,cam.x])
 }
}
console.log('PASS floor unprojection, mouse, double tap, cancelled tap, drag, pinch, wall/plinth clearance and wheel route in both directions')
const page=fs.readFileSync('Source/app/home.tsx','utf8')
let now=Date.parse('2027-01-26T18:29:59Z'),tick,output,listener,clean,timerCleared=false
const clock=page.slice(page.indexOf(' useEffect(()=>{',page.indexOf('function CatalogueCountdown')),page.indexOf(' const units='))
vm.runInNewContext(clock,{dropDate:new Date(fs.readFileSync('Source/app/drop.ts','utf8').match(/dropDate = new Date\("([^"]+)"/)[1]),Date:{parse:Date.parse,now:()=>now},Math,useEffect:f=>{clean=f()},setRemaining:x=>output=x,window:{setInterval:f=>{tick=f;return 1},clearInterval:()=>timerCleared=true},document:{addEventListener:(name,f)=>listener=f,removeEventListener:()=>listener=null}})
assert.equal(output,1);now+=2000;tick();assert.equal(output,0)
now=Date.parse('2027-01-25T18:29:00Z');listener();assert.equal(output,86460)
clean();assert(timerCleared&&!listener)
assert(page.includes('<CatalogueCountdown/>'))
const runtime=fs.readdirSync('Run/.next/static/chunks',{recursive:true}).filter(n=>n.endsWith('.js')).map(n=>fs.readFileSync('Run/.next/static/chunks/'+n,'utf8')).join('')
assert(runtime.includes('2027-01-27T00:00:00+05:30')&&runtime.includes('catalogue-countdown'),'The production bundle must include the live countdown.')
assert(!runtime.includes('children:releaseText'),'Unbound countdown variable in production')
console.log('PASS live countdown build, deadline, resume, timer cleanup, desktop double-click, mobile double-tap, wall rejection, yaw, vertical view, pinch and drag isolation')
for(const [w,h] of [[390,844],[1440,900]]){
 const loc={x:w*.2,y:h*.46,pw:110,ph:170,width:1.1,height:1.7,center:1.74}
 const state={pieces:[{x:-3.12,z:7.25,loc}],w,h,F:w,cam:{x:0,z:0,y:1.68,yaw:0},dest:{yaw:0},horizon:h*.46,clamp:ctx.clamp,$:()=>({})}
 vm.runInNewContext(part('let focusPiece','function resize')+';baseF=w;baseH=horizon;this.lens=lens',state)
 for(let i=0;i<10;i++)state.lens(8,loc.x,loc.y)
 const d=Math.hypot(3.12,7.25)
 assert(Math.abs(state.cam.yaw-Math.atan2(-3.12,7.25))<.0001)
 assert(Math.abs(state.horizon+state.F*(state.cam.y-loc.center)/d-h/2)<.01)
 state.lens(1);assert(Math.abs(state.cam.yaw)<.001&&state.F===w)
}
console.log('PASS repeated exhibit zoom centering and reset at phone and desktop dimensions')

vm.runInNewContext("baseH=horizon=360;baseF=400;lens(2,200,360)",ctx)
room.wheel({target:canvas,ctrlKey:true,deltaY:-12,clientX:200,clientY:400,preventDefault(){}})
assert(ctx.F>800)
room.wheel({target:canvas,ctrlKey:true,deltaY:12,clientX:200,clientY:400,preventDefault(){}})
assert(Math.abs(ctx.F-800)<.001)
console.log('PASS trackpad pinch reversal')

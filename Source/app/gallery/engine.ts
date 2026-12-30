import * as THREE from "three";
import type { MuseumSlot } from "../museum/circular-layout";

export type SceneExhibit = { slot: MuseumSlot; name: string; image: string; occupied: boolean };
type View = { x: number; z: number; yaw: number; pitch: number };
export type MuseumScene = {
  focus: (index: number) => void;
  restore: () => void;
  reset: () => void;
  key: (key: string, down: boolean) => void;
  pause: (paused: boolean) => void;
  dispose: () => void;
};
function canvasTexture(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  draw(context);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function stoneTexture() {
  return canvasTexture(256, 256, c => {
    const pixels = c.createImageData(256, 256);
    let seed = 3811;
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const v = 89 + (seed >>> 27) * .65;
      pixels.data[i] = v;
      pixels.data[i + 1] = v + 1;
      pixels.data[i + 2] = v + 3;
      pixels.data[i + 3] = 255;
    }
    c.putImageData(pixels, 0, 0);
  });
}

function labelTexture(index: number, name: string) {
  return canvasTexture(640, 112, c => {
    c.fillStyle = "#101217";
    c.fillRect(0, 0, 640, 112);
    c.fillStyle = "#a8abb3";
    c.font = "18px sans-serif";
    c.fillText("UNBLAK  /  " + String(index + 1).padStart(2, "0"), 22, 32);
    c.fillStyle = "#efefed";
    c.font = "32px Georgia, serif";
    c.fillText(name || "FUTURE EXHIBITION", 22, 78, 592);
  });
}

export function createMuseumScene(
  host: HTMLElement,
  exhibits: SceneExhibit[],
  onInspect: (index: number) => void,
  reducedMotion: boolean,
  onUnavailable: () => void,
): MuseumScene {
 const renderer=new THREE.WebGLRenderer({antialias:false,alpha:false})
 const canvas=renderer.domElement
 host.appendChild(canvas)
 const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
 const software=!!info&&/swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
 renderer.setPixelRatio(software?.8:Math.min(devicePixelRatio,1.5))
 const world=new THREE.Scene(), camera=new THREE.PerspectiveCamera(64,1,.05,62)
 world.background=new THREE.Color(0x201916)
 world.fog=new THREE.FogExp2(0x271f1a,.039)
 world.add(new THREE.HemisphereLight(0xffefd9,0xaca2a0,1.72))
 const sun=new THREE.DirectionalLight(0xffedcc,1.8)
 sun.position.set(5,10,7);world.add(sun)
 const stone=stoneTexture();stone.wrapS=stone.wrapT=THREE.RepeatWrapping;stone.repeat.set(4,4)
 const plaster=new THREE.MeshStandardMaterial({map:stone,color:0xffe2bf})
 const basic=(color:number)=>new THREE.MeshBasicMaterial({color})
 const mat=(color:number)=>new THREE.MeshStandardMaterial({color})
 const gold=mat(0xb38a4d),dark=mat(0x262422),ivory=mat(0xc9b596),lit=basic(0xffefc8),bronze=mat(0x825234)
 const cube=new THREE.BoxGeometry(),quad=new THREE.PlaneGeometry(),drum=new THREE.CylinderGeometry(1,1,1,48)
 function mesh(geo:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number,w=1,h=1,d=1){
  const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(w,h,d);world.add(o);return o
 }
 const box=(m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>mesh(cube,m,x,y,z,w,h,d)
 const cylinder=(m:THREE.Material,x:number,y:number,z:number,r:number,h:number)=>mesh(drum,m,x,y,z,r,h,r)
 function surface(map:THREE.Texture){return new THREE.MeshBasicMaterial({map,transparent:true,side:THREE.DoubleSide,alphaTest:.01})}
 const floorMap=canvasTexture(512,512,c=>{
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   c.fillStyle=(i+j)%2?'#393633':'#44403b';c.fillRect(i*128,j*128,128,128)
   c.strokeStyle='#211f1f';c.strokeRect(i*128,j*128,128,128)
   c.fillStyle='#ac9472';c.fillRect(i*128-3,j*128-3,6,6)
  }
  for(let k=0;k<5000;k++){c.fillStyle='rgba(240,217,182,.04)';c.fillRect(Math.random()*512,Math.random()*512,Math.random()*15,1)}
 })
 floorMap.wrapS=floorMap.wrapT=THREE.RepeatWrapping;floorMap.repeat.set(8,7)
 const floor=mesh(quad,new THREE.MeshStandardMaterial({map:floorMap,roughness:.48}),15,0,0,40,36)
 floor.rotation.x=-Math.PI/2
 box(dark,15,8.6,0,40,.2,36)
 for(const z of [-18,18])box(plaster,15,4,z,40,9,.35)
 for(let wall=0;wall<=4;wall++){
  const x=wall*10-5,outer=!wall||wall===4,z=outer?0:wall%2?3:-3,d=outer?36:30
  box(plaster,x,4,z,.4,9,d)
  for(const y of [.35,1.15,4.9,5.24,8.1])box(y===1.15||y===4.9?gold:ivory,x,y,z,.65,y===.35?.7:.12,d)
 }
 const artHits:THREE.Mesh[]=[],items:THREE.Mesh[]=[],floaters:THREE.Mesh[]=[],places:THREE.Vector3[]=[]
 const arch=new THREE.TorusGeometry(4.34,.18,8,48,Math.PI)
 const jar=new THREE.LatheGeometry([[.26,0],[.26,.1],[.13,.18],[.16,.33],[.4,.59],[.46,.86],[.39,1.08],[.2,1.2],[.19,1.41],[.27,1.47],[.27,1.53]].map(([x,y])=>new THREE.Vector2(x,y)),32)
 const halo=canvasTexture(256,256,c=>{
  const g=c.createRadialGradient(128,128,5,128,128,128)
  g.addColorStop(0,'#ffe3ac99');g.addColorStop(1,'#ffd69800');c.fillStyle=g;c.fillRect(0,0,256,256)
 })
 const glow=surface(halo);glow.depthWrite=false;glow.blending=THREE.AdditiveBlending
 function fresco(i:number){
  return canvasTexture(512,360,c=>{
   let seed=i+23;const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
   const g=c.createLinearGradient(0,0,0,340)
   g.addColorStop(0,['#354451','#342c33','#57625b'][i%3]);g.addColorStop(.55,'#efb478');g.addColorStop(1,'#473326')
   c.fillStyle=g;c.fillRect(0,0,512,360)
   c.fillStyle='#ffe5ae';c.beginPath();c.arc(90+random()*330,110,32,0,7);c.fill()
   for(let j=0;j<6;j++){
    c.fillStyle=['#a5785a','#80574a','#654a3c','#493731','#30292a','#19191c'][j]
    let n=random()*10
    for(let x=0;x<512;x++){n+=(random()-.5)*5;c.fillRect(x,163+j*31+Math.sin(x/55+i+j)*30+n,1,360)}
    if(j===3){const a=50+random()*240;c.fillRect(a,137,166,10)
     for(let k=0;k<6;k++){c.fillRect(a+5+k*29,143,10,130);c.fillRect(a+2+k*29,145,16,6)}
     c.beginPath();c.moveTo(a-6,137);c.lineTo(a+85,104);c.lineTo(a+172,137);c.fill()}
   }
   for(let k=0;k<24000;k++){c.fillStyle=random()>.5?'#ffdea417':'#170a0619';c.fillRect(random()*512,random()*360,random()*8,2)}
  })
 }
 let dead=false,loaded=0
 const loader=new THREE.TextureLoader()
 for(let wing=0;wing<4;wing++){
  const center=wing*10,sign=wing%2?-1:1
  for(const side of [-1,1])box(gold,center+side*1.32,.009,0,.045,.015,30)
  if(wing<3)for(const side of [-1,1])box(gold,center+5,.009,-15*sign+side*1.32,10,.015,.05)
  for(let j=0;j<6;j++){
   const z=(12-j*4.8)*sign
   mesh(arch,ivory,center,3.92,z)
   mesh(arch,gold,center,3.92,z+.16,.97,.97,.5)
   for(const side of [-1,1]){
    const x=center+side*4.34
    cylinder(ivory,x,2,z,.27,4)
    for(const y of [.2,.48,3.55,3.85])cylinder(y===3.55?gold:ivory,x,y,z,.4,.22)
   }
   if(j===5)break
   const i=wing*5+j,slot=exhibits[i],s=j%2?-1:1
   const mid=z-2.4*sign,x=center+s*2.5
   places.push(new THREE.Vector3(x,2,mid))
   box(gold,center,7.83,mid,3,.1,3.6);box(lit,center,7.76,mid,2.84,.06,3.44)
   for(const side of [-1,1]){
    const ax=center+side*4.62
    box(gold,ax,2.94,mid,.14,2.84,3.85)
    box(dark,ax-side*.08,2.94,mid,.06,2.62,3.63)
    const art=mesh(quad,surface(fresco(i*2+(side>0?1:0))),ax-side*.12,2.94,mid,3.5,2.48)
    art.rotation.y=-side*Math.PI/2;artHits.push(art)
    box(lit,ax-side*.22,4.52,mid,.12,.05,1.6)
   }
   if(!slot?.occupied){
    cylinder(ivory,x,.55,mid,.59,1.1);cylinder(gold,x,1.1,mid,.58,.07)
    mesh(jar,i%2?bronze:dark,x,1.14,mid);cylinder(gold,x,2,mid,.47,.055)
    continue
   }
   const base=[dark,bronze,ivory][i%3]
   cylinder(dark,x,.12,mid,1.22,.24);cylinder(gold,x,.27,mid,1.11,.055)
   cylinder(base,x,.57,mid,1.05,.56);cylinder(dark,x,.87,mid,1.09,.09)
   const ring=mesh(new THREE.TorusGeometry(1,.033,10,64),lit,x,.94,mid);ring.rotation.x=Math.PI/2
   const aura=mesh(quad,glow,x,.935,mid,3,3);aura.rotation.x=-Math.PI/2
   const light=mesh(quad,glow,x,.025,mid,4,4);light.rotation.x=-Math.PI/2
   const tag=mesh(quad,surface(labelTexture(i,slot.name)),x-s*.81,.59,mid+sign*.82,1.54,.32)
   tag.rotation.y=Math.atan2(-s,sign);tag.userData.id=i;items.push(tag)
   const tex=loader.load(slot.image,t=>{
    if(dead){t.dispose();return}
    loaded++;const ratio=t.image.width/t.image.height
    o.scale.set(Math.min(2.18,2.22*ratio),Math.min(2.22,2.18/ratio),1)
   })
   tex.colorSpace=THREE.SRGBColorSpace
   const material=surface(tex);material.color.setScalar(slot.slot.light)
   const o=mesh(quad,material,x,2.26,mid,1.7,2.2)
   o.userData.id=i;items.push(o);floaters.push(o)
  }
 }
 const keys=new Set<string>(),events=new AbortController(),opts={signal:events.signal}
 const p=camera.position
 let yaw=0,pitch=0,goal:THREE.Vector3|null=null,paused=false,raf=0,last=0
 function focus(i:number){
  const a=places[i];if(!a)return
  const sign=Math.floor(i/5)%2?-1:1
  p.set(Math.round(a.x/10)*10,1.85,a.z+sign*4.35)
  yaw=Math.atan2(p.x-a.x,p.z-a.z);pitch=-.05;goal=null
 }
 function valid(x:number,z:number){
  if(x< -3.7||x>33.7||Math.abs(z)>17.2)return false
  for(let i=1;i<4;i++)if(Math.abs(x-(10*i-5))<1.3&&z*(i%2?1:-1)>-12.9)return false
  return !places.some((a,i)=>Math.hypot(a.x-x,a.z-z)<(exhibits[i]?.occupied?1.55:1))
 }
 function move(dx:number,dz:number){
  if(valid(p.x+dx,p.z))p.x+=dx
  if(valid(p.x,p.z+dz))p.z+=dz
 }
 function key(k:string,down:boolean){
  if(paused)return
  if(down){keys.add(k);goal=null}else keys.delete(k)
 }
 for(const type of ['keydown','keyup'] as const)window.addEventListener(type,e=>{
  if(paused||e.altKey||e.metaKey||e.ctrlKey)return
  const k=({ArrowUp:'w',ArrowDown:'s',ArrowRight:'d',ArrowLeft:'a'} as Record<string,string>)[e.key]||e.key.toLowerCase()
  if(['w','a','s','d','q','e'].includes(k)){e.preventDefault();key(k,type==='keydown')}
 },opts)
 window.addEventListener('blur',()=>keys.clear(),opts)
 let drag=false,moved=0,px=0,py=0
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);drag=true;moved=0;px=e.clientX;py=e.clientY;goal=null},opts)
 canvas.addEventListener('pointermove',e=>{
  if(!drag)return
  const dx=e.clientX-px,dy=e.clientY-py;moved+=Math.abs(dx)+Math.abs(dy)
  yaw-=dx*.005;pitch=THREE.MathUtils.clamp(pitch-dy*.004,-.8,.88)
  px=e.clientX;py=e.clientY
 },opts)
 canvas.addEventListener('pointercancel',()=>drag=false,opts)
 canvas.addEventListener('pointerup',e=>{
  drag=false;if(moved>7||paused)return
  const b=canvas.getBoundingClientRect(),ray=new THREE.Raycaster()
  ray.setFromCamera(new THREE.Vector2(2*(e.clientX-b.x)/b.width-1,1-2*(e.clientY-b.y)/b.height),camera)
  const hit=ray.intersectObjects(world.children.filter(o=>o.visible&&!(o instanceof THREE.Mesh&&o.material===glow)),false)[0];if(!hit)return
  if(items.includes(hit.object as THREE.Mesh)&&hit.distance<13){onInspect(hit.object.userData.id);return}
  if(artHits.includes(hit.object as THREE.Mesh)&&hit.distance<9){
   const a=hit.object.position,center=Math.round(a.x/10)*10
   p.set(center,1.95,a.z);yaw=a.x>center?-Math.PI/2:Math.PI/2;pitch=.21;return
  }
  if(hit.object===floor){goal=hit.point.clone();goal.y=p.y}
 },opts)
 canvas.addEventListener('webglcontextlost',onUnavailable,opts)
 function resize(){
  loaded++;const w=host.clientWidth,h=host.clientHeight||1
  camera.aspect=w/h;camera.fov=w<h?78:61;camera.updateProjectionMatrix();renderer.setSize(w,h,false)
 }
 window.addEventListener('resize',resize,opts)
 let rendered=""
 function tick(now:number){
  if(dead)return
  raf=requestAnimationFrame(tick)
  if(paused||document.hidden)return
  if(now-last< (software?90:16))return
  const dt=Math.min(.12,(now-last)/1000);last=now
  yaw+=(Number(keys.has('q'))-Number(keys.has('e')))*dt*1.8
  const f=Number(keys.has('w'))-Number(keys.has('s')),r=Number(keys.has('d'))-Number(keys.has('a'))
  if(goal){
   const v=goal.clone().sub(p),d=v.length(),old=p.clone()
   if(d<.08)goal=null
   else {v.setLength(Math.min(d,dt*4));move(v.x,v.z);if(old.distanceTo(p)<.001)goal=null}
  }else move((r*Math.cos(yaw)-f*Math.sin(yaw))*dt*4,(-f*Math.cos(yaw)-r*Math.sin(yaw))*dt*4)
  if(software||reducedMotion){
   const state=[p.x,p.z,pitch,yaw,loaded,camera.aspect].join("/")
   if(state===rendered)return
   rendered=state
  }
  camera.rotation.set(pitch,yaw,0,'YXZ')
  for(const o of floaters){
   o.rotation.y=Math.atan2(p.x-o.position.x,p.z-o.position.z)
   if(!reducedMotion&&!software)o.position.y=2.26+.047*Math.sin(now*.0016+o.userData.id)
  }
  // Skip whole wings obscured by the full-height partitions.
  for(const o of world.children)if(o instanceof THREE.Mesh&&o!==floor&&o.scale.x<20){
    const dx=Math.abs(o.position.x-p.x)
    o.visible=dx<10 || (Math.abs(p.z)>11 && dx<21)
  }
  renderer.render(world,camera)
 }
 resize();focus(3);tick(0)
 return {focus,key,reset:()=>focus(3),restore(){},pause(v){paused=v;keys.clear();goal=null},dispose(){
  dead=true;events.abort();cancelAnimationFrame(raf)
  world.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}})
  renderer.dispose();canvas.remove()
 }}
}

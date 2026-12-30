'use strict';
(async()=>{
const $=id=>document.getElementById(id), pad=i=>('0'+(i+1)).slice(-2);
const offline=false,data=[{"id": "socks", "type": "Cushion socks", "hero": 0, "tag": "Comfort, no matter what’s underfoot.", "text": "A trouser hem lifts with the heel, showing a sliver of sock. That’s where we put the name, high on the back of each cuff. Follow the vertical ribs down to the rounded bands of cushioning under the foot.", "labels": ["Front right", "Back", "Reinforced heel", "Front", "Back right", "Cuff embroidery", "Upper cushioning", "Sole cushioning", "Front left", "Right side", "Left side", "Back left"], "name": "SOFT LANDING", "photos": ["/earth-museum/view-socks-0.webp", "/earth-museum/view-socks-1.webp", "/earth-museum/view-socks-2.webp", "/earth-museum/view-socks-3.webp", "/earth-museum/view-socks-4.webp", "/earth-museum/view-socks-5.webp", "/earth-museum/view-socks-6.webp", "/earth-museum/view-socks-7.webp", "/earth-museum/view-socks-8.webp", "/earth-museum/view-socks-9.webp", "/earth-museum/view-socks-10.webp", "/earth-museum/view-socks-11.webp"]}, {"id": "tracksuit-01", "type": "Tracksuit", "hero": 0, "tag": "Take the long way home.", "text": "The straight route home takes ten minutes. The other one takes you past the last game on the court and the tea stall that’s still open. We drew the second route. Follow the charcoal line as it curls around each sleeve and reappears on the trousers.", "labels": ["Front"], "name": "NO CURFEW", "photos": ["/earth-museum/view-tracksuit-01-0.webp"]}, {}, {"id": "tribe", "type": "Warli bandana", "hero": 4, "tag": "The circle is the stage.", "text": "In a cypher, the crowd makes the stage by leaving the middle open. An MC takes the centre of the square, surrounded by rings of Warli-inspired dancers and musicians. Fold the cloth into a narrow strip and the people at the edge become the whole picture.", "labels": ["Border", "Fold", "Dancers", "MC detail", "Full artwork"], "name": "WARLI CYPHER", "photos": ["/earth-museum/view-tribe-0.webp", "/earth-museum/view-tribe-1.webp", "/earth-museum/view-tribe-2.webp", "/earth-museum/view-tribe-3.webp", "/earth-museum/view-tribe-4.webp"]}, {}, {}],videoURL='/films/unblak-approved-grey-gas.mp4';
const eco=typeof navigator!=='undefined'&&(navigator.connection?.saveData||navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4);
const mql=matchMedia('(prefers-reduced-motion: reduce)');
let lowMotion=mql.matches,inside=false,opening=false,modal=null;
if(offline)document.body.classList.add('offline');
// Room dimensions in metres. Depth increases from the front door towards the horizon.
const canvas=$('view'), main=canvas.getContext('2d',{alpha:false});
const mirror=document.createElement('canvas'),reflection=mirror.getContext('2d');
const PI=Math.PI, tau=PI*2, clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const texture=document.createElement('canvas');texture.width=texture.height=192;
{
 const tx=texture.getContext('2d'),a=tx.createImageData(192,192);
 let rng=1409;
 for(let i=0;i<a.data.length;i+=4){
   rng=(Math.imul(rng,1664525)+1013904223)>>>0;
   a.data[i]=a.data[i+1]=a.data[i+2]=rng>>>24;a.data[i+3]=30;
 }
 tx.putImageData(a,0,0);
}
const grain=main.createPattern(texture,'repeat');
let w,h,ratio,F,horizon,C,S,c=main,ref=false,time=0,startZ=0,dirty=true,roomReady=false;
const cam={x:0,z:0,y:1.68,yaw:0},dest={x:0,z:0,yaw:0};
const bays=Array.from({length:11},(_,i)=>4.08+6.34*i);
const layout=await fetch('/api/museum/layout',{cache:'no-store'}).then(r=>{
 if(!r.ok)throw Error('Gallery unavailable');
 return r.json();
});
let slots=layout.slots;
if(new URLSearchParams(location.search).get('preview')==='1'){
 const draft=JSON.parse(sessionStorage.getItem('unblak-museum-preview')||'null');
 if(Array.isArray(draft)&&draft.length===20)slots=draft;
}
const editions=await fetch('/earth-museum/editions.json',{cache:'no-store'}).then(r=>r.json()).catch(()=>({}));
$('bagLink').hidden=!Object.keys(editions).length;
$('bagLink').onclick=()=>location.assign('/?cart=open');
const pieces=[];
const positions=slots.map((slot,i)=>{
 const row=Math.floor(i/2);
 const base={x:(i%2?1:-1)*([3.12,3.13,3.18][row]??3.18),z:[7.25,13.5,20][row]??bays[row]+3.17,idx:i};
 const p=layout.products.find(p=>slot.active&&p.id!=="orbit"&&p.id===slot.productId);
 if(!p)return {...base,empty:true};
 if(p.display&&(!p.photos.some(v=>v.src===p.display.front)||!p.photos.some(v=>v.src===p.display.back)))p.display=null;
 const source=data.findIndex(a=>a.id===p.id);
 const original=p.display||source<0?null:data[source];
 const custom=typeof slot.image==='string'&&/^\/(img\/|api\/images\/)/.test(slot.image)?slot.image:'';
 const photos=p.photos.map(v=>v.src);
 const labels=p.photos.map(v=>v.label);
 let hero=0;
 if(custom){
  hero=photos.indexOf(custom);
  if(hero===-1){hero=photos.length;photos.push(custom);labels.push('Exhibition image')}
 }
 if(!photos.length)return {...base,empty:true};
 
 const item={...base,display:custom?null:p.display,id:p.id,name:p.name,type:p.display?.kind||original?.type||p.category,tag:original?.tag||'', 
  text:slot.note||p.description||original?.text,photos,labels,hero,source,
  custom:!!custom||!original||!p.photos[0].src.startsWith("/img/phase6/tribe/"),light:Math.max(.4,Math.min(1.6,Number(slot.light)||1)),
  order:pieces.length,height:p.display?.height??[1.84,2.38,1.47,1.55,2.17,2.27][source]??1.8};
 pieces.push(item);return item;
});
$('total').textContent=pieces.length===6?'Six exhibits':pieces.length+(pieces.length===1?' exhibit':' exhibits');
if(!pieces.length)$('roster').textContent='No exhibits on view.';
// These paths crop the display projection only. Detail views open the complete source.
const windows=[
 [380,380,110,48,165,304,'M171 57 Q183 46 236 50 Q266 51 269 58 Q247 162 261 220 Q285 282 247 295 Q235 304 226 333 Q198 355 132 346 Q106 342 116 312 Q120 299 139 295 Q159 269 175 231 Q197 195 171 57Z'],
 [253,380,61,5,128,370,'M102 56 Q92 22 124 6 Q150 12 153 55 L147 60 Q173 66 181 96 L188 135 Q188 165 168 173 L183 273 Q189 334 172 341 L174 354 L171 372 L141 373 L137 361 L128 329 L130 274 L127 234 L119 273 L121 326 L113 352 L108 373 L80 373 L77 343 Q60 332 69 268 L86 174 Q62 164 63 133 L73 90 Q78 67 105 61Z'],
 [319,380,56,12,242,323,'M168 95 C138 22 262 -19 293 55 C315 106 237 129 197 111 L194 126 L201 136 A104 104 0 1 1 156 130 L166 109 Z M178 78 C160 22 269 9 284 60 Q283 105 200 100 L208 80 L183 72 L178 78 Z'],
 [352,380,8,14,334,341,'M8 14 H342 V355 H8Z'],
 [380,214,7,4,63,110,'M20 7L36 5L53 7L69 54L62 58L52 44L66 110L44 113L37 65L32 113L10 110L21 47L15 58L8 54Z'],
 [253,380,77,6,96,362,'M96 55 Q99 13 159 7 Q178 51 160 69 L166 157 L149 165 L162 242 L167 359 L85 366 Q71 275 93 169 L80 166 L89 82Z']
];
// Use the two supplied transparent photographs without distorting the garments.
const cutoutBounds={"/img/exhibition/09_SOFT_LANDING_Front_Transparent.png":[1024,1024,199,98,825,961],"/img/exhibition/10_SOFT_LANDING_Back_Transparent.png":[1024,1024,168,130,857,946],"/img/exhibition/09_LOW_PROFILE_Front_Transparent.png":[832,1248,189,62,644,1183],"/img/exhibition/10_LOW_PROFILE_Back_Transparent.png":[832,1248,199,64,634,1187],"/img/exhibition/01_POSTCARD_Front.png":[895,1120,61,140,832,997],"/img/exhibition/02_POSTCARD_Back.png":[895,1120,61,139,831,995],"/img/exhibition/13_DEEP_COVER_Front_Transparent.png":[895,1120,38,120,843,1005],"/img/exhibition/14_DEEP_COVER_Back_Transparent.png":[895,1120,71,115,823,1005],"/img/exhibition/01_HEAVY_TYPE_Front.png":[1024,1024,92,91,931,942],"/img/exhibition/02_HEAVY_TYPE_Back.png":[1024,1024,56,67,968,965],"/img/exhibition/09_BLUEPRINT_Front_Transparent.png":[832,1248,150,149,681,1106],"/img/exhibition/10_BLUEPRINT_Back_Transparent.png":[832,1248,178,206,648,1048],"/img/exhibition/09_DOUBLE_LIFE_Front_Transparent.png":[895,1120,60,166,836,953],"/img/exhibition/10_DOUBLE_LIFE_Back_Transparent.png":[895,1120,69,166,828,954],"/img/exhibition/09_NEGATIVE_SPACE_Front_Transparent.png":[895,1120,66,139,829,986],"/img/exhibition/10_NEGATIVE_SPACE_Back_Transparent.png":[895,1120,52,142,841,981],"/img/exhibition/09_FREEFORM_Front_Transparent.png":[895,1120,69,166,826,956],"/img/exhibition/10_FREEFORM_Back_Transparent.png":[895,1120,77,170,818,952],"/img/exhibition/09_POLARITY_Front_Transparent.png":[832,1248,162,164,671,1163],"/img/exhibition/10_POLARITY_Back_Transparent.png":[832,1248,164,160,670,1167],"/img/exhibition/09_FAULT_LINE_Front_Transparent.png":[832,1248,197,8,630,1236],"/img/exhibition/10_FAULT_LINE_Back_Transparent.png":[832,1248,191,86,642,1236],"/img/exhibition/09_WILD_FORM_Front_Transparent.png":[832,1248,84,54,749,1176],"/img/exhibition/10_WILD_FORM_Back_Transparent.png":[832,1248,122,43,696,1173]};
function previewAsset(src){
 return src.startsWith('/img/exhibition/')&&src.endsWith('.png')?src.replace('/exhibition/','/previews/')+'.webp':src
}
function loadSide(item,side){
 const img=new Image();item[side+'Loading']=true;
 img.decoding='async';
 img.fetchPriority=item.idx<2?'high':'low';
 let retried=false;img.onerror=()=>{if(!retried){retried=true;img.src=item.display[side];return}item[side+'Loading']=true;if(side==='front'&&!item.front&&item.photos.length){img.onerror=null;img.src=item.photos[0]}};

 img.onload=()=>{
  const bounds=cutoutBounds[item.display[side]];
  if(bounds&&Math.abs(bounds[0]/bounds[1]-img.width/img.height)<.005){
   const [x,y,right,bottom]=bounds.slice(2).map((v,i)=>Math.round(v*(i%2?img.height/bounds[1]:img.width/bounds[0]))),cut=document.createElement('canvas');
   cut.width=right-x;cut.height=bottom-y;
   cut.getContext('2d').drawImage(img,x,y,cut.width,cut.height,0,0,cut.width,cut.height);
   item[side]=cut;dirtyMirror=dirty=true;return;
  }
  const board=document.createElement('canvas');
  board.width=img.width;board.height=img.height;
  const ctx=board.getContext('2d');ctx.drawImage(img,0,0);
  const bytes=ctx.getImageData(0,0,img.width,img.height).data;
  let l=img.width,r=0,t=img.height,b=0;
  for(let y=0;y<img.height;y++)for(let x=0;x<img.width;x++){
   if(bytes[(y*img.width+x)*4+3]<32)continue;
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
  }
  if(l>=r||t>=b){l=0;t=0;r=img.width-1;b=img.height-1}
  const width=r-l+1,height=b-t+1;
  const cut=document.createElement('canvas');cut.width=width;cut.height=height;
  cut.getContext('2d').drawImage(img,l,t,width,height,0,0,width,height);
  item[side]=cut;dirtyMirror=dirty=true;
 };
 img.src=previewAsset(item.display[side]);
}
function prepare(item){
 if(item.display){loadSide(item,'front');return}
 const media=new Image();
 media.onload=()=>{
  if(item.custom){
   item.aspect=media.width/media.height;item.height=Math.min(item.height,2.35/item.aspect);
   item.plane=media;dirtyMirror=dirty=true;return;
  }
  const [ow,oh,x,y,width,height,d]=windows[item.source];
  const plane=document.createElement('canvas');
  plane.height=Math.min(1050,Math.round(media.height*height/oh));plane.width=Math.round(width/height*plane.height);
  const g=plane.getContext('2d');g.scale(plane.width/width,plane.height/height);g.translate(-x,-y);
  g.clip(new Path2D(d),'evenodd');g.imageSmoothingQuality='high';g.drawImage(media,0,0,ow,oh);
  item.plane=plane;dirtyMirror=dirty=true;
 };
 let remaining=item.photos.filter(src=>src!==item.photos[item.hero]);
 media.onerror=()=>{if(remaining.length){item.custom=true;media.src=remaining.shift()}else{item.unavailable=true;dirty=true}};
 media.src=item.photos[item.hero];
}
let mirrorKey='',dirtyMirror=true;
let focusPiece=null;
function wheelRatio(e){
 // Trackpad gestures use small pixel deltas. Bound a single event on coarse wheels.
 const rate=e.deltaMode===2?.24:e.deltaMode===1?.065:e.ctrlKey?.009:.0022;
 return Math.exp(clamp(-e.deltaY*rate,-.27,.27));
}
let lensAngle=0,magnification=1,baseF=1,baseH=0;
const neutralH=()=>h*(w/h<.87?.464:.432);
const boundLook=(value,scale=1)=>clamp(value,neutralH()-baseF*1.35*scale,neutralH()+baseF*1.35*scale);
function lens(scale,x=w/2,y=horizon){
 let next=clamp(scale,1,3.5);
 // Keep one world-space anchor through successive wheel and pinch events.
 if(next<1.00001){next=1;focusPiece=null}
 if(next>1 && typeof pieces!=='undefined'&&!focusPiece){
  focusPiece=pieces.filter(p=>p.loc&&Math.abs(p.loc.x-x)<Math.max(p.loc.pw*.59,p.loc.ph*.32,28)&&Math.abs(p.loc.y-y)<Math.max(p.loc.ph*.67,28))
   .sort((a,b)=>Math.hypot(a.loc.x-x,a.loc.y-y)-Math.hypot(b.loc.x-x,b.loc.y-y))[0]||null;
 }
 const focus=next>1&&focusPiece?.loc;
 let turn;
 if(focus){
  const dx=focusPiece.x-cam.x,dz=focusPiece.z-cam.z,angle=Math.atan2(dx,dz)-cam.yaw;
  turn=Math.atan2(Math.sin(angle),Math.cos(angle));
  const factor=Math.hypot(dx,dz)/baseF;
  // Allow a modest detail view even when the piece already fills the frame.
  const limit=Math.min(h*.80*factor/focus.height,w*.90*factor/focus.width);
  next=Math.min(next,Math.max(1.08,limit));
  dest.z=cam.z;dest.x=cam.x;dest.yaw=cam.yaw;
  horizon=h/2-(cam.y-focus.center)*next/factor;
 }else{
  turn=next===1?-lensAngle:Math.atan((x-w/2)/F)-Math.atan((x-w/2)/(baseF*next));
  horizon=next===1?baseH:boundLook(y+(horizon-y)*next/magnification,next);
 }
 lensAngle+=turn;dest.yaw+=turn;cam.yaw+=turn;

 magnification=next;F=baseF*next;dirty=true;
 $('lens').hidden=next===1;$('lens').textContent='Reset zoom · '+Math.round(next*100)+'%';
}
$('lens').onclick=()=>lens(1);
function resize(){
 w=innerWidth;h=innerHeight;
 ratio=Math.min(eco?1.15:2,devicePixelRatio||1,Math.sqrt(2450000/(w*h)));
 canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
 mirror.width=Math.round(w*.5);mirror.height=Math.round(h*.35);
 F=Math.min(1.26*h,Math.max(.76*w,Math.min(.99*w,1.08*h)));
 horizon=h*(w/h<.87?.464:.432);
 baseH=horizon;baseF=F;lens(1);
 const boundary=w/h<.85?-1.95:0;
 if(Math.abs(dest.z-startZ)<.01&&Math.abs(cam.x)<.01)dest.z=cam.z=boundary;
 startZ=boundary;dirty=true;
}
function reset(jump=false){
 clearGesture();clearKeys();
 baseH=h*(w/h<.87?.464:.432);lens(1);dest.x=dest.yaw=0;dest.z=startZ;
 Object.assign(cam,dest);cam.y=1.68;
 dirty=true;$('visit').classList.remove('moved');
}
const set=(a,b)=>{C=Math.cos(a);S=Math.sin(a);ref=b};
function point(x,y,z){
 const dx=x-cam.x,dz=z-cam.z;
 return [dx*C-dz*S,cam.y-(ref?-y:y),dz*C+dx*S];
}
function project(p){return [w/2+F*p[0]/p[2],horizon+F*p[1]/p[2],p[2]]}
function screen(x,y,z){return project(point(x,y,z))}
function coords(v){
 const v1=v.map(p=>point(...p));let out=[],a=v1.at(-1);
 for(const b of v1){
  if((a[2]<.09)!=(b[2]<.09)){
   const t=(.09-a[2])/(b[2]-a[2]);out.push(project([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.09]));
  }
  if(b[2]>=.09)out.push(project(b));a=b;
 }
 if(out.every(p=>p[0]<-2)||out.every(p=>p[0]>w+2)||out.every(p=>p[1]<-2)||out.every(p=>p[1]>h+2))return [];
 return out;
}
function trace(arr){
 c.beginPath();c.moveTo(arr[0][0],arr[0][1]);for(let j=1;j<arr.length;j++)c.lineTo(arr[j][0],arr[j][1]);c.closePath();
}
function poly(v,fill,edge,width){
 const arr=coords(v);if(!arr.length)return;
 trace(arr);if(fill){c.fillStyle=fill;c.fill()}
 if(edge){c.lineWidth=width||1;c.strokeStyle=edge;c.stroke()}
}
function edge(a,b,color,thick=1){
 const p=coords([a,b]);if(p.length<2)return;
 c.beginPath();c.moveTo(...p[0]);c.lineTo(...p[1]);if(p.length>2)c.lineTo(...p[2]);c.strokeStyle=color;c.lineWidth=thick;c.stroke();
}
function gradient(x,y,x2,y2,...colors){
 const g=c.createLinearGradient(x,y,x2,y2);colors.forEach((v,j)=>g.addColorStop(j/(colors.length-1),v));return g;
}
function oval(x,y,rx,ry,color){
 if(rx<=0||ry<=0||x+rx<0||x-rx>w||y+ry<0||y-ry>h)return;
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fill();
}
function haze(x,y,rx,ry,rgb,alpha){
 if(rx<.1||ry<.1||x+rx<0||x-rx>w||y+ry<0||y-ry>h)return;
 c.save();c.translate(x,y);c.scale(rx,ry);
 const a=c.createRadialGradient(0,0,.01,0,0,1),shade='rgba('+rgb+',';
 a.addColorStop(0,shade+alpha+')');a.addColorStop(.48,shade+alpha*.39+')');a.addColorStop(1,shade+'0)');
 c.fillStyle=a;c.fillRect(-1,-1,2,2);c.restore();
}
const half=5.95,roof=5.45,back=69.18,front=-6,metal='218,207,190',white='249,244,233';
// Each panel lies on a wall. Project vertical image strips in the same camera as the hall.
const collectionArt=new Image();
const galleryGrade=document.createElement('canvas');
collectionArt.onload=()=>{
 galleryGrade.width=collectionArt.naturalWidth;galleryGrade.height=collectionArt.naturalHeight;
 dirtyMirror=true;const g=galleryGrade.getContext('2d');g.filter='contrast(1.08) saturate(1.06)';g.drawImage(collectionArt,0,0);
 dirty=true;
};
collectionArt.src='/earth-museum/collection.png';
// Pigmented lime plaster. Generate the surfaces once in wall coordinates.
function makeWall(i){
 const tile=document.createElement('canvas');tile.width=1200;tile.height=960;
 const g=tile.getContext('2d');let seed=52453+i*661;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 g.fillStyle=['#504a42','#474641','#414346','#49463f','#484543','#434344'][i];g.fillRect(0,0,1200,960);
 for(const size of [6,16,43,115,300,800]){
  const patch=document.createElement('canvas');patch.width=size;patch.height=Math.ceil(.8*size);
  const m=patch.getContext('2d'),pixels=m.createImageData(size,patch.height);
  for(let k=0;k<pixels.data.length;k+=4){let v=rnd()*252;pixels.data[k]=v;pixels.data[k+1]=v;pixels.data[k+2]=v;pixels.data[k+3]=255}
  m.putImageData(pixels,0,0);g.globalAlpha=size===800?.21:.108;g.globalCompositeOperation='overlay';g.drawImage(patch,0,0,1200,960)
 }
 g.globalCompositeOperation='source-over';
 // Staggered limestone joints, tonal variation and a recessed dado.
 for(let row=0;row<9;row++){
  const top=28+row*98;
  for(let left=-(row%2)*151;left<1200;left+=302){
   g.globalAlpha=.025+rnd()*.045;g.fillStyle=rnd()>.5?'#ffedc7':'#130f09';
   g.fillRect(left,top,302,98);
   g.globalAlpha=1;g.strokeStyle='#0c0b083b';g.lineWidth=1.6;
   g.strokeRect(left+.5,top+.5,301,97);
   g.strokeStyle='#e1ceaa1c';g.lineWidth=1;g.strokeRect(left+2,top+2,299,95);
  }
 }
 for(const u of [342,842]){
  g.save();g.translate(u,400);g.scale(.75,1.12);
  const wash=g.createRadialGradient(0,-130,15,0,-70,460);
  wash.addColorStop(0,'#ffe5af3b');wash.addColorStop(.62,'#ecd5af13');wash.addColorStop(1,'#d3b49300');
  g.fillStyle=wash;g.fillRect(-540,-400,1080,960);g.restore();
 }
 g.globalAlpha=1;
 const wash=g.createLinearGradient(0,0,0,960);for(const [k,c] of [[0,'#080909af'],[.24,'#d6ac740c'],[.58,'#13131212'],[1,'#090908b0']])wash.addColorStop(k,c);
 g.fillStyle=wash;g.fillRect(0,0,1200,960);
 for(let y of [28,912,931]){g.fillStyle='#12100dc9';g.fillRect(0,y,1200,4);g.fillStyle='#ad936668';g.fillRect(0,y+4,1200,1.5)}
 return tile
}
const stoneTiles=Array.from({length:6},(_,i)=>makeWall(i));
function stoneWall(id,x,z,y,width,height,alongWall=true){
 if(!stoneTiles[id]||Math.abs(z-cam.z)>26)return;
 const dir=alongWall?Math.sign(x):Math.sign(z-cam.z);
 const pt=(u,v)=>[x+(alongWall?0:dir*u),y+v,z+(alongWall?-dir*u:0)];
 const a=width/2,b=height/2;
 const outline=coords([pt(-a,b),pt(a,b),pt(a,-b),pt(-a,-b)]);
 if(outline.length<3)return;
 const depth=screen(x,y,z)[2];
 const n=Math.min(ref?14:eco?52:100,Math.max(10,Math.ceil(width*F/Math.max(.15,depth)/8)));
 c.save();trace(outline);c.clip();const img=stoneTiles[id];c.globalAlpha=id>5?.99:ref?.47:.82;
 if(ref){c.translate(0,2*horizon);c.scale(1,-1)}
 for(let k=0;k<n;k++){
  const u=-a+width*k/n,v=-a+width*(k+1)/n;
  const l=screen(...pt(u,b)),r=screen(...pt(v,b)),m=screen(...pt((u+v)/2,b)),bottom=screen(...pt((u+v)/2,-b));
  if(l[2]<.09||r[2]<.09||r[0]<=l[0]||r[0]<0||l[0]>w)continue;
  const y1=ref?2*horizon-m[1]:m[1],y2=ref?2*horizon-bottom[1]:bottom[1];
  if(y2<=y1)continue;
  c.drawImage(img,k*img.width/n,0,img.width/n+.12,img.height,l[0],y1,r[0]-l[0]+.55,y2-y1);
 }
 c.restore();
}

function panel(id,x,z,y,size,alongWall=false){
 if(!collectionArt.naturalWidth||Math.abs(z-cam.z)>23)return;
 if(id===6||id===15)return;
 const artifact=id===7||id>=12;
 const dir=alongWall?Math.sign(x):Math.sign(z-cam.z);
 const pt=(u,v)=>[x+(alongWall?0:dir*u),y+v,z+(alongWall?-dir*u:0)];
 const a=size/2;
 const rect=r=>[pt(-r,r),pt(r,r),pt(r,-r),pt(-r,-r)];
 const clip=coords(rect(a));if(!clip.length)return;
 const [cx,cy,d]=screen(x,y,z);
 if(d>.25&&!ref){
  haze(cx,cy-.31*size*F/d,F*size*.94/d,F*size*.94/d,'255,224,175',artifact?.10:.16);
  poly([pt(-a-.16,a+.12),pt(a+.17,a+.12),pt(a+.17,-a-.21),pt(-a-.16,-a-.21)],'#08070588');
 }
 if(!artifact){
  if(d>.25&&!ref)haze(cx,cy,F*size*.84/d,F*size*.82/d,'212,190,152',.12);
  poly(rect(a+.15),'#0a0908');
  poly(rect(a+.112),'#241b15','#987950',1);
  poly(rect(a+.09),'#171310','#725635',1);
  poly(rect(a+.052),'#806341','#b59867',1);
  poly(rect(a+.029),'#231b14','#59482d',1);
 }else if(id>=12)poly(rect(a+.04),'#090807','#42382a',1);
 const cell=collectionArt.naturalWidth/4;
 const sx=(id%4)*cell+3,sy=Math.floor(id/4)*cell+3,span=cell-6;
 const n=Math.min(ref?12:eco?54:110,Math.max(8,Math.ceil(size*F/Math.max(.1,d)/5)));
 c.save();trace(clip);c.clip();
 if(ref){c.translate(0,2*horizon);c.scale(1,-1)}
 const proj=(u,v)=>screen(...pt(u,v));
 for(let k=0;k<n;k++){
  const u=size*k/n-a,v=size*(k+1)/n-a;
  const l=proj(u,a),r=proj(v,a);
  if(l[2]<.06||r[2]<.06||r[0]<0||l[0]>w||r[0]<=l[0])continue;
  const m=proj((u+v)/2,a);
  c.drawImage(!artifact&&galleryGrade.width===collectionArt.naturalWidth?galleryGrade:collectionArt,sx+span*k/n,sy,span/n+.22,span,l[0],ref?2*horizon-m[1]:m[1],r[0]-l[0]+.65,size*F/m[2]);
 }
 c.restore();
}

// Project the entrance inscription in wall coordinates, including grazing angles.
const inscription=document.createElement('canvas');
inscription.width=1536;inscription.height=320;
{
 const g=inscription.getContext('2d');
 g.fillStyle='#e8e6de';g.font='bold 284px Arial';g.textAlign='center';g.textBaseline='middle';
 g.fillText('UNBLAK',768,169,1480);
}
function entranceType(){
 if(ref)return;
 const n=192;
 for(let j=0;j<n;j++){
  const u=2.16-4.32*j/n;
  const a=screen(u,3.1,front),b=screen(u-4.32/n,3.1,front);
  if(Math.min(a[2],b[2])<.09||b[0]<0||a[0]>w||b[0]<=a[0])continue;
  c.drawImage(inscription,j*8,0,8,320,a[0],(a[1]+b[1])/2,b[0]-a[0]+.52,1.8*F/(a[2]+b[2]));
 }
}
function architecture(){
 const shade=ref?1:-1;
 const ceiling=gradient(0,horizon,0,horizon+shade*h*.52,'#484b51','#1c1e22','#0d0e11','#0a0a0c');
 poly([[-half,roof,front],[half,roof,front],[half,roof,back],[-half,roof,back]],ceiling);
 for(let k=-8;k<=8;k++){
  const x=k*.706;edge([x,roof,front],[x,roof,back],'#010203',1.2);
  edge([x+.016,roof,front],[x+.016,roof,back],'#a8b1c21d',.8);
 }
 for(const s of [-1,1]){
  const end=s>0?back:front;
  const corners=[[-half,0,end],[half,0,end],[half,roof,end],[-half,roof,end]];
  const clip=coords(corners);
  if(!clip.length)continue;
  c.save();trace(clip);c.clip();c.fillStyle='#07080b';c.fillRect(0,0,w,h);
  const [x,y,d]=screen(0,2.86,end),sc=F/Math.max(.1,d);
  if(d>.05&&s>0){
    const media=$('film').readyState>1&&!lowMotion?$('film'):$('sky');
    const width=16.2*sc,height=width*.563;
    if(media.videoWidth||media.naturalWidth){
     c.save();c.translate(x,y);c.scale(1,ref?-1:1);
     c.drawImage(media,-width*.747,-height*.463,width,height);
     c.restore();
    }
    haze(x,y+sc*1.45,sc*6.3,sc*1.3,metal,.11);
  }
  if(d>.05&&s<0){
    haze(x,y,sc*6.5,sc*4.2,metal,.16);
  }
  if(s<0){
   for(const sign of [-1,1])stoneWall(sign>0?4:1,sign*3.44,end,2.72,2.19,5.43,false);
   // Deep-set bronze-trimmed portal on the reverse approach.
   for(const [span,base,top,paint,rim] of [[2.69,.04,4.26,'#151411','#846b49'],[2.61,.05,4.18,'#27231e','#b49769'],[2.51,.06,4.08,'#0c0d0e','#443930']]){
    poly([[-span,base,end],[span,base,end],[span,top,end],[-span,top,end]],paint,rim,1.25);
   }
   for(const x of [-2.29,2.29])edge([x,.09,end],[x,3.88,end],'#ab9267a1',1.3);
   if(d>.1)haze(x,y,sc*3,sc*2.3,metal,.19);
   entranceType()
  }
  for(const side of [-1,1]){
   for(let i=0;i<13;i++){
    const xx=side*(4.44+i*.112);
    edge([xx,.04,end],[xx,roof,end],i===0?'#f3f4faaf':'#c1d0dc35',i===0?1.65:1);
   }
  }
  edge([-half,.04,end],[half,.04,end],'#eeeeedb0',1.6);
  c.restore();
 }
 for(const side of [-1,1]){
  const x=side*half;
  const wall=coords([[x,0,front],[x,roof,front],[x,roof,back],[x,0,back]]);
  if(!wall.length)continue;
  c.save();trace(wall);c.clip();
  c.fillStyle=gradient(0,horizon-shade*h*.4,0,horizon+shade*h*.58,'#08090a','#17191d','#26272b','#131418','#08090a');c.fillRect(0,0,w,h);
  // Coat each bay, including the entrance and the two return walls.
  const seams=[front,-2.32,...bays,back];
  for(let j=0;j<seams.length-1;j++){
   const begin=seams[j],end=seams[j+1];
   stoneWall((j+(side>0?3:0))%6,x,(begin+end)/2,roof/2,end-begin,roof);

  }
  for(let i=0;i<12;i++){
   const z=7.25+(i-2)*6.33;
   const p=screen(x,3.45,z),dist=p[2];
   if(dist>.2)haze(p[0],p[1],F*2.55/dist,F*4.5/dist,metal,.18);
   for(let k=-2;k<=2;k++){
    const zz=z+k*1.267+.63;
    edge([x,.02,zz],[x,roof,zz],'#090a0bcd',1.8);edge([x,.02,zz+.015],[x,roof,zz+.015],'#b1bac338',.85);
   }
  }
  for(const y of [.03,.15,5.28])edge([x,y,front],[x,y,back],y===.03?'#f1f2f0b3':'#0101015c',y===.03?1.9:1);
  for(let i=0;i<10;i++){
   const id=(side<0?[7,6,15,12,6,13,15,14,6,7]:[15,7,6,15,14,6,7,15,12,6])[i];
   if(id!==6&&id!==15)panel(id,x,positions[i*2].z-1.17,3.15,1.56,true);
   const z=positions[i*2].z+1.42;
   const painting=[0,3,5,9,2,10,1,11,4,8][(i+(side>0?4:0))%10];
   panel(painting,x,z,2.85,1.92,true);
   // Brass rail and a pair of suspension pins.
   edge([x,1.72,z-1.08],[x,1.72,z+1.08],'#ac885c',1.25);
   for(const dz of [-.68,.68])edge([x,3.89,z+dz],[x,4.67,z+dz],'#ab90644d',.85);
  }
  c.restore();
  for(const band of [1.98,4.8]){
   const x1=band*side,x2=(band+.074)*side;
   poly([[x1,roof,front],[x2,roof,front],[x2,roof,back],[x1,roof,back]],band>3?'#f7f7f5':'#a0a5ae');
   edge([x1,roof,front],[x1,roof,back],'#d1d9fc18',9);
  }
 }
 const supports=[-5.6,-2.32,...bays].sort((a,b)=>Math.abs(b-cam.z)-Math.abs(a-cam.z));
 for(const z of supports){
  const near=z<cam.z?z+.32:z-.32;
  for(const s of [-1,1]){
   const xi=s*5.26,xo=s*5.96;
   poly([[xi,0,z-.32],[xi,0,z+.32],[xi,roof,z+.32],[xi,roof,z-.32]],'#1c1e21','#46464a',.6);
   const face=[[xi,0,near],[xo,0,near],[xo,roof,near],[xi,roof,near]];
   poly(face,'#191816','#4e4942',1);
   for(const y of [.06,.19,roof-.53,roof-.39,roof-.29]){
    const r=xi-s*.09;
    poly([[r,y,near],[xo,y,near],[xo,y+.075,near],[r,y+.075,near]],'#302e29','#857762',.75);
   }
   edge([xi,0,near],[xi,roof,near],'#c2c6cc87',1.5);
   edge([xi+s*.16,.09,near],[xi+s*.16,roof-.28,near],'#8f9aaa50',1);
   edge([xi+s*.24,.09,near],[xi+s*.24,roof-.28,near],'#8f9aaa37',1);
   edge([xi,0,z],[xi,roof-.17,z],'#e7e9eca8',2.2);
   edge([xi,0,z],[xi,roof-.17,z],'#dae1ff13',9);
  }
  poly([[-5.3,roof-.2,near],[5.3,roof-.2,near],[5.3,roof,near],[-5.3,roof,near]],'#0b0c0e','#44464b',.75);
  // Shallow stepped vault, sprung from the original pier line.
  for(const arc of [0,.068,.15]){
   const rim=[];
   for(let i=0;i<=20;i++){
    const t=Math.PI*i/20;
    rim.push([-5.23*Math.cos(t),roof-1.13+.92*Math.sin(t)-arc,near]);
   }
   if(!arc)poly([[-5.23,roof-.19,near],...rim,[5.23,roof-.19,near]],'#24221e','#332e28',1);
   const p=coords(rim);
   if(p.length&&rim.every(v=>point(...v)[2]>.09)){
    c.beginPath();p.forEach(([x,y])=>c.lineTo(x,y));c.strokeStyle=arc===.068?'#b8a07a80':'#060606ac';c.lineWidth=arc===.068?1.2:2;c.stroke();
   }
  }
  edge([-5.3,roof-.2,z],[5.3,roof-.2,z],'#afb6c453',1.1);
 }
}
function floor(){
 c=main;set(cam.yaw,false);
 c.fillStyle=gradient(0,horizon,0,h,'#353740','#25282d','#0d0e11','#070709');c.fillRect(0,horizon,w,h);
 c.save();
 const surface=coords([[-half,0,front],[half,0,front],[half,0,back],[-half,0,back]]);
 if(surface.length){
  trace(surface);c.clip();c.globalAlpha=.28;
  c.drawImage(mirror,0,0,w,h);
  c.globalAlpha=.065;c.drawImage(mirror,-2,8,w+4,h+12);c.drawImage(mirror,2,-4,w-4,h+14);c.globalAlpha=1;
  c.fillStyle=gradient(0,horizon,0,h,'#14161a0d','#0b0c0e44','#050506c0');c.fillRect(0,0,w,h);
  for(let i=-4;i<=4;i++){
   const x=i*1.34;edge([x,0,front],[x,0,back],'#050506aa',1.05);
   edge([x+.012,0,front],[x+.012,0,back],'#c3ccdf31',.78);
  }
  for(let z=front;z<back;z+=1.75){
   edge([-half,0,z],[half,0,z],'#0008',1);edge([-half,0,z+.012],[half,0,z+.012],'#cfd8ea22',.7);
  }
  const path=[[0,front]];
  for(let i=0;i<10;i++){
   path.push([0,positions[2*i].z]);
   const turn=turns.find(t=>t.z===bays[i+1]);
   if(turn)path.push([turn.side*2.36,turn.z]);
  }
  path.push([0,back]);
  for(const a of [-1,1])for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[xx,zz]=path[i];
   for(const d of [0,.04]){
    const offset=(u)=>(u?1.02:1.35)+d;
    edge([x+a*offset(x),0,z],[xx+a*offset(xx),0,zz],d?'#b0bac353':'#a1aaba8f',d?.8:1.35);
   }
  }
  for(const z of bays){
   for(const s of [-1,1])edge([s*1.4,0,z],[s*5.25,0,z],'#a6abb376',1.3);
  }
 }
 c.restore();
}
function pedestal(x,y,r,sc,flip,marble){
 // Turned metal base, stepped stone drum, narrow two-tier light seam.
 const material=marble?gradient(x-r,y,x+r,y,"#07080a","#33353a","#191b1e","#0a0a0b","#18191c","#060709"):gradient(x-r,y,x+r,y,'#151618','#4e5054','#202225','#0a0b0c','#141518','#33363b','#101113');
 const ring=gradient(x-r,y,x+r,y,'#9a9da4','#fafafb','#93949b','#48494c','#a1a5ac','#f1f2f4','#a3a7af');
 function tier(y1,y2,b,style,cap){
  const bottom=y-y1*sc*flip,top=y-y2*sc*flip,r1=r*b;
  const ry=clamp((cam.y-y1*flip)/F*sc,.048,.65)*r1,ry2=clamp((cam.y-y2*flip)/F*sc,.048,.65)*r1;
  oval(x,bottom,r1,ry,style);c.fillStyle=style;c.fillRect(x-r1,Math.min(bottom,top),2*r1,Math.abs(top-bottom)+.3);
  oval(x,top,r1,ry2,cap||style);
 }
 tier(0,.06,.91,'#050506');tier(.06,.073,.92,ring);
 tier(.073,.125,.88,'#0e0f12');tier(.125,.144,.88,'#eeeff3');
 tier(.144,.46,1,material);
 if(marble){
  c.save();c.translate(x,y);c.scale(r,sc*flip);c.lineWidth=.004
  for(let k=0;k<5;k++){
   c.strokeStyle=k===2?'#c4c4bf50':'#b2ad9e29';c.beginPath()
   for(let j=0;j<45;j++){
    const a=j/44,u=-.93+.37*k+.34*a+.018*Math.sin(15*a+k)+.009*Math.cos(66*a)
    c.lineTo(u,-.18-.24*a)
   }
   c.stroke()
  }
  c.restore()
 }
 tier(.46,.475,1,ring);
 tier(.475,.50,.984,'#070708','#62656b');tier(.50,.513,.94,ring,'#1c1d20');
 tier(.513,.535,.91,'#eeeff0','#63666c');
 if(!ref){
  const top=y-.535*sc;haze(x,top,.93*r,Math.max(1,r*1.23*sc/F),white,.42);
  oval(x,top,.86*r,clamp(1.13*sc/F,.035,.65)*.86*r,'#2a2c2f');
  haze(x,top,.76*r,.12*r,white,.56);
 }
}
function exhibit(p,drawn){
 if(p.empty)return;
 if(p.display&&Math.abs(cam.z-p.z)<10){
  if(!p.frontLoading)loadSide(p,'front');
  if(!p.backLoading)loadSide(p,'back');
 }
 const [x,y,d]=screen(p.x,0,p.z);
 const sc=F/d,R=sc*1.1;
 if(d<.35||d>32||x<-R*1.65||x>w+R*1.65)return;
 const flip=ref?-1:1,drift=lowMotion||focusPiece===p?0:.028*Math.sin(time*.0012+p.idx);
 const reverse=cam.z>p.z;
 if(p.display&&!p.frontLoading)loadSide(p,'front');
 if(p.display&&reverse&&!p.backLoading)loadSide(p,'back');
 const plane=p.display?((reverse&&p.back)||p.front||p.back):p.plane;
 const aspect=plane?plane.width/plane.height:(p.aspect??1);
 const height=p.display?Math.min(p.height,2.35/aspect):p.height;
 const bottom=.84+drift,top=bottom+height;
 if(!ref){
  haze(x,y,R*1.7,R*.32,metal,.22);haze(x,y+.04*sc,R*1.4,R*.25,'0,0,0',.9);
  // Soft light from above without painted cones or visible fixtures.
  haze(x,y-sc*2.59,R*1.16,sc*2.5,'249,229,199',.17);
  haze(x,y-sc*.58,R*.68,sc*.11,'7,5,4',.78);
  haze(x,y-sc*1.85,R*1.34,sc*2.1,metal,.24);
  haze(x,y-sc*.55,R*1.02,sc*.21,white,.15);
  haze(x,y-sc*3.3,R*.83,sc*1.64,white,.10);
 }
 pedestal(x,y,R,sc,flip,p.idx===0);
 const ph=height*sc,pw=ph*(p.display?aspect:(p.aspect??(p.custom?1:windows[p.source][4]/windows[p.source][5])));
 if(plane){
  c.save();c.translate(x,y-bottom*sc*flip);c.scale(1,flip);
  if(p.light!==1)c.filter="brightness("+p.light+")";
  c.drawImage(plane,-pw*.5,-ph,pw,ph);
  c.restore();
 }
 if(!plane&&!ref&&sc>44){
  c.save();c.font='14px Georgia';c.textAlign='center';c.fillStyle='#e9dfca';
  c.fillText(p.name,x,y-sc*1.65,sc*2);c.restore()
 }
 if(!ref){
  const labelY=Math.min(h-54,y+R*clamp(sc*1.68/F,.05,.5)+(w<751?37:clamp(sc*.24,20,29)));
  const maxH=labelY-(y-top*sc);
  const hit=Math.max(22,Math.min(R*1.06,Math.max(pw*.60,R*.66)));
  const rect={x:x-hit,y:y-top*sc,w:2*hit,h:maxH,d};
  if(x>-R&&x<w+R&&rect.h>0){
   drawn.push({p,rect,cy:y-(bottom+height/2)*sc,ph,pw,height,width:pw/sc,center:bottom+height/2});
  }
 }
}
// Reuse the two existing column lines. The passage alternates sides.
const turns=[1,4,7].map((b,i)=>({z:bays[b],side:i%2?-1:1,art:i}));
function partition({z,side,art}){
 const x=-side*half, tip=.88*side, face=z+(cam.z<z?-.16:.16);
 const finish=gradient(0,horizon-h*.4,0,horizon+h*.58,'#08090a','#17191d','#26272b','#131418','#08090a');
 poly([[x,0,face],[tip,0,face],[tip,roof,face],[x,roof,face]],finish,'#46464a',.8);
 stoneWall((art+(cam.z<z?0:3))%6,(x+tip)/2,face,roof/2,Math.abs(x-tip),roof,false);
 for(let u=tip-side*.8;u*side>-half;u-=side*1.267)
  edge([u,0,face],[u,roof,face],'#090a0bcd',1.6);
 for(const y of [.03,.15,5.28])
  edge([x,y,face],[tip,y,face],y===.03?'#f1f2f0b3':'#0101015c',y===.03?1.9:1);
 poly([[tip,0,z-.16],[tip,0,z+.16],[tip,roof,z+.16],[tip,roof,z-.16]],'#1c1e21','#46464a',.7);
 panel((cam.z<z?[0,1,3,8,10]:[2,4,5,9,11])[art],-2.42*side,face,2.75,2.5);
 // A carved reveal marks the open side on both approaches.
 for(const inset of [.12,.19,.22,.66,.7]){
  const u=tip-inset*side;
  edge([u,.23,face],[u,roof-.24,face],inset===.19?'#d4ba828c':'#1e1916b0',inset===.12?3:1.1);
 }
 panel([12,13,14,7,12][art],-4.81*side,face,2.72,1.22);
 edge([tip,0,face],[tip,roof,face],'#e7e9eca8',2);
 edge([tip,0,face],[tip,roof,face],'#dae1ff13',9);
}
function visible(p){
 return turns.every(t=>{
  if((p.z-t.z)*(cam.z-t.z)>=0)return true;
  const at=cam.x+(p.x-cam.x)*(t.z-cam.z)/(p.z-cam.z);
  return at*t.side>.88;
 });
}
// Adapted from the Museum 13 component Page, navigation.mjs.
// Coordinates are [x,z] in floor units. Rectangles are [minX,minZ,maxX,maxZ].
const planDistance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const validPoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const validRect=r=>Array.isArray(r)&&r.length===4&&r.every(Number.isFinite)&&r[2]>r[0]&&r[3]>r[1];

function intersects(a,b,box){
 let from=0,to=1;
 for(let i=0;i<2;i++){
   const delta=b[i]-a[i];
   if(delta===0){
     if(a[i]<box[i]||a[i]>box[i+2])return false;
     continue;
   }
   const p=(box[i]-a[i])/delta,q=(box[i+2]-a[i])/delta;
   from=Math.max(from,Math.min(p,q));
   to=Math.min(to,Math.max(p,q));
   if(from>to)return false;
 }
 return true;
}
function floorPlan(bounds,obstacles,radius){
 if(!validRect(bounds)||!obstacles.every(validRect)||!Number.isFinite(radius)||radius<0)
   throw new Error('Invalid floor or camera clearance');
 const margin=1e-5;
 const blocked=obstacles.map(([x,z,X,Z])=>[x-radius,z-radius,X+radius,Z+radius]);
 const contains=p=>validPoint(p)&&p[0]>=bounds[0]+radius&&p[0]<=bounds[2]-radius&&
   p[1]>=bounds[1]+radius&&p[1]<=bounds[3]-radius&&!blocked.some(r=>intersects(p,p,r));
 const clear=(a,b)=>contains(a)&&contains(b)&&!blocked.some(r=>intersects(a,b,r));
 const corners=blocked.flatMap(([x,z,X,Z])=>[
  [x-margin,z-margin],[X+margin,z-margin],[X+margin,Z+margin],[x-margin,Z+margin]
 ]).filter(contains);
 const links=corners.map((a,i)=>corners.flatMap((b,j)=>i!==j&&clear(a,b)?[[j,planDistance(a,b)]]:[]));
 function route(start,end){
   if(!contains(start)||!contains(end))return null;
   if(clear(start,end))return [start,end];
   const nodes=corners.concat([start,end]),s=nodes.length-2,t=s+1;
   const adj=links.map(a=>a.slice()).concat([[],[]]);
   corners.forEach((p,i)=>{
    if(clear(start,p))adj[s].push([i,planDistance(start,p)]);
    if(clear(p,end))adj[i].push([t,planDistance(p,end)]);
   });
   const costs=nodes.map(()=>Infinity),prev=[],done=new Set();
   costs[s]=0;
   while(true){
    let at=-1,best=Infinity;
    costs.forEach((c,i)=>{if(!done.has(i)&&c<best){at=i;best=c}});
    if(at===-1)return null;
    if(at===t)break;
    done.add(at);
    for(const [j,c] of adj[at]){
     if(best+c<costs[j]){costs[j]=best+c;prev[j]=at}
    }
   }
   const path=[];
   for(let i=t;i!==undefined;i=prev[i])path.unshift(nodes[i]);
   return path;
 }
 return {contains,clear,route};
}

// Drive in the existing animation loop. Keep vertical position and view rotation in the host.
function walker(plan,position,setPosition,{speed=3,reduced=false}={}){
 if(!Number.isFinite(speed)||speed<=0)throw new Error('Speed must be positive');
 let rest=[];
 function stop(){rest=[]}
 function go(target){
   stop();
   const path=plan.route(position(),target);
   if(!path)return false;
   rest=path.slice(1).map(p=>p.slice());
   if(typeof reduced==='function'?reduced():reduced){setPosition(rest.at(-1));stop()}
   return true;
 }
 function tick(seconds){
   if(!Number.isFinite(seconds)||seconds<=0)return;
   let step=Math.min(.08,seconds)*speed;
   while(rest.length&&step>0){
     const p=position(),q=rest[0];
     if(!plan.clear(p,q)){stop();return}
     const d=planDistance(p,q);
     if(d<=step){setPosition(rest.shift());step-=d}
     else {setPosition(p.map((v,i)=>v+(q[i]-v)*step/d));return}
   }
 }
 return {go,tick,stop};
}

// Use on the renderer canvas only. Supply the nearest visible hit, including occluders.
function gestures({pick,inspect,move,look,zoom,stop=()=>{}}){
 const active=new Map();
 let first=null,mode='idle',origin,started,span;
 const spread=()=>planDistance(...active.values());
 function midpoint(){const [a,b]=active.values();return [(a[0]+b[0])/2,(a[1]+b[1])/2]}
 function cancel(){active.clear();first=null;mode='idle'}
 function down(id,p,time){
   active.set(id,p);
   if(active.size===1){mode='tap';origin=p;started=time}
   else {
    mode=active.size===2?'pinch':'ignore';first=null;
    if(mode==='pinch')span=spread();
    stop();
   }
 }
 function change(id,p){
   const before=active.get(id);if(!before)return;
   active.set(id,p);
   if(mode==='pinch'){
    const next=spread();
    if(span>5&&next>5)zoom(clamp(next/span,.5,2),...midpoint());
    span=next;return;
   }
   if(mode==='tap'&&planDistance(origin,p)>7){mode='drag';first=null;stop()}
   if(mode==='drag')look(p[0]-before[0],p[1]-before[1]);
 }
 function up(id,p,time,type='touch'){
   if(!active.has(id))return;
   const tap=mode==='tap'&&time>=started&&time-started<450&&planDistance(p,origin)<=7;
   active.delete(id);
   mode=active.size?'ignore':'idle';
   if(!tap){first=null;return}
   const hit=pick(p);
   if(hit?.kind==='exhibit'){first=null;stop();inspect(hit.id);return}
   if(hit?.kind!=='floor'||!validPoint(hit.point)){first=null;return}
   if(first&&first.type===type&&time>=first.time&&time-first.time<=300&&
      planDistance(p,first.p)<=(type==='mouse'?10:24)){
      first=null;move(hit.point);
   }else first={p,time,type};
 }
 return {down,change,up,cancel,lost(id){if(active.has(id))cancel()}};
}

// Footprints in real hall coordinates. Keep space for the near plane and shoulders.
const obstacles=[
 ...turns.map(t=>t.side===1?[-half,t.z-.16,.88,t.z+.16]:[-.88,t.z-.16,half,t.z+.16]),
 ...pieces.map(p=>[p.x-1.19,p.z-1.19,p.x+1.19,p.z+1.19])
];
const plan=floorPlan([-5.05,-4.10,5.05,67.88],obstacles,.40);
const travel=walker(plan,()=>[cam.x,cam.z],([x,z])=>{
 cam.x=dest.x=x;cam.z=dest.z=z;dirty=true;
},{speed:4.2,reduced:()=>lowMotion});
function stopTravel(){
 travel.stop();dest.x=cam.x;dest.z=cam.z;
}
function slide(x,z,nx,nz){
 const p=[x,z];
 if(plan.clear(p,[nx,nz]))return [nx,nz];
 if(plan.clear(p,[x,nz]))return [x,nz];
 if(plan.clear(p,[nx,z]))return [nx,z];
 return p;
}
function unproject(x,y){
 if(y<=horizon+1)return null;
 const depth=cam.y*F/(y-horizon), lateral=(x-w*.5)*depth/F;
 const sin=Math.sin(cam.yaw),cos=Math.cos(cam.yaw);
 const point=[cam.x+sin*depth+cos*lateral,cam.z+cos*depth-sin*lateral];
 if(!plan.contains(point)||!visible({x:point[0],z:point[1]}))return null;
 return point;
}

function render(){
 const drawn=[];
 function pass(isReflection){
  c=isReflection?reflection:main;set(cam.yaw,isReflection);
  c.setTransform(c.canvas.width/w,0,0,c.canvas.height/h,0,0);c.fillStyle='#060709';c.fillRect(0,0,w,h);
  if(!ref)floor();
  architecture();
  if(!ref){
   haze(w/2,horizon,w*.59,h*.24,metal,.07);
   c.save();c.globalAlpha=.5;c.globalCompositeOperation='overlay';c.fillStyle=grain;c.fillRect(0,0,w,h);c.restore();
  }
  for(const item of [...positions,...turns].sort((a,b)=>Math.abs(b.z-cam.z)-Math.abs(a.z-cam.z)||((b.x??0)-(a.x??0))*S)){
   if(item.side)partition(item);
   else exhibit(item,visible(item)?drawn:[]);
  }
 }
 const stamp=[cam.x,cam.z,cam.yaw,F,horizon,w,h].join('/');
 if(dirtyMirror||stamp!==mirrorKey){pass(true);mirrorKey=stamp;dirtyMirror=false}
 pass(false);
 const order=new Set();let near=Infinity;
 for(const {p,rect} of drawn)if(rect.x+rect.w*.5>0&&rect.x+rect.w*.5<w)near=Math.min(near,rect.d);
 for(const {p,rect,cy,ph,pw,height,width,center} of drawn){
  const mid=rect.x+rect.w*.5,limit=innerWidth<751?45:97;
  const full=rect.d<near+2.5&&mid>limit&&mid<w-limit&&rect.y+rect.h<h-80&&h>480;
  const button=p.button;
  button.classList.toggle('far',!full);button.hidden=false;
  Object.assign(button.style,{left:rect.x+'px',width:rect.w+'px',top:rect.y+'px',height:rect.h+'px',zIndex:String(Math.min(99,Math.max(1,Math.round(160/rect.d))))});
  order.add(p);p.loc={x:mid,y:cy,ph,pw,height,width,center};
 }
 for(const p of pieces)if(!order.has(p)){p.button.hidden=true;p.loc=null}
 if(focusPiece&&!order.has(focusPiece))lens(1)
}

const keys=new Set(),steps=[...document.querySelectorAll('[data-step]')];
function mediaState(){
 document.body.classList.toggle('reduce',lowMotion);
 $('motion').setAttribute('aria-pressed',String(lowMotion));
 $('motion').textContent=lowMotion?'Allow motion':'Reduce motion';
 const movie=$('film');movie.muted=true;
 if(inside||lowMotion||document.hidden||modal){movie.pause();movie.classList.remove('active')}
 else{if(!movie.src)movie.src=videoURL;movie.play().then(()=>{if(!lowMotion)movie.classList.add('active')}).catch(()=>{})}
 dirty=true;
}
$('motion').onclick=()=>{lowMotion=!lowMotion;mediaState()};
mql.addEventListener('change',e=>{lowMotion=e.matches;mediaState()});
document.addEventListener('visibilitychange',()=>{clearKeys();mediaState()});
$('sky').onload=()=>{dirty=true};
const sound=$('sound');
let ctx,loopBuffer,source,gain,resumeMusic=false,requestId=0,offset=0,startedAt=0;
function silence(){
 requestId++;
 if(source){
  offset=(offset+ctx.currentTime-startedAt)%loopBuffer.duration;
  gain.gain.setTargetAtTime(0,ctx.currentTime,.012);source.stop(ctx.currentTime+.06);source=null
 }
 sound.textContent='Music off';sound.setAttribute('aria-pressed','false')
}
async function startMusic(){
 const token=++requestId;
 sound.textContent='Loading…';
 try{
  ctx??=new AudioContext();
  await ctx.resume();
  if(!loopBuffer){
   const response=await fetch('/earth-museum/after-hours.wav');
   if(!response.ok)throw Error('Sound unavailable');
   const bytes=await response.arrayBuffer();
   // PCM16 mono WAV. Read the chunk offsets to allow optional encoder metadata.
   const view=new DataView(bytes);let pos=12;
   while(pos+8<=bytes.byteLength&&view.getUint32(pos)!==0x64617461){const len=view.getUint32(pos+4,true);pos+=8+len+(len%2)}
   const n=view.getUint32(pos+4,true)/2;
   const buffer=ctx.createBuffer(1,n,view.getUint32(24,true)),samples=buffer.getChannelData(0);
   for(let j=0;j<n;j++)samples[j]=view.getInt16(pos+8+j*2,true)/32768;
   loopBuffer=buffer;
  }
  if(token!==requestId||document.hidden)return;
  source=ctx.createBufferSource();source.buffer=loopBuffer;source.loop=true;
  gain=ctx.createGain();gain.gain.value=0;gain.gain.setTargetAtTime(.29,ctx.currentTime,.06);
  source.connect(gain);gain.connect(ctx.destination);startedAt=ctx.currentTime;source.start(startedAt,offset);
  sound.textContent='Music on';sound.setAttribute('aria-pressed','true')
 }catch(e){if(token===requestId){silence();sound.textContent='Retry music'}}
}
sound.onclick=()=>{resumeMusic=false;if(source||sound.textContent==='Loading…')silence();else startMusic()};
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){resumeMusic=!!source;silence()}
 else if(resumeMusic){resumeMusic=false;startMusic()}
});
window.addEventListener('pagehide',()=>{resumeMusic=false;silence()});
function enterHall(keyEntry=false){
 if(inside||opening)return;
 $('room').hidden=false;resize();reset(true);
 roomReady=inside=dirty=true;entered();
 $('visit').classList.add('inside');$('entry').hidden=true;
 $('leave').querySelector('span').textContent='Home';
 mediaState();
 if(keyEntry)$('directory').focus({preventScroll:true});
}
$('enter').firstChild.nodeValue='Enter exhibition ';$('enter').disabled=false;
$('enter').onclick=e=>enterHall(!e.detail);
$('leave').onclick=()=>{
 if(!offline){window.location.assign('/#museum');return}
 if(opening||!inside)return;
 inside=roomReady=false;clearKeys();$('room').hidden=true;$('entry').hidden=false;
 $('visit').classList.remove('inside','moved');
 $('enter').focus({preventScroll:true});
};
function move(l,r,assist=false){
 travel.stop();
 focusPiece=null;
 const steps=Math.max(1,Math.ceil(Math.hypot(l,r)/.09));
 const co=Math.cos(dest.yaw),si=Math.sin(dest.yaw);
 for(let i=0;i<steps;i++){
  let dx=(l*co+r*si)/steps,dz=(r*co-l*si)/steps;
  if(assist&&Math.abs(co)>.86){
   // At walking speed follow the inlaid path around each return wall.
   const turn=turns.find(t=>(t.z-dest.z)*Math.sign(dz)>-.65&&Math.abs(t.z-dest.z)<3.9);
   const gap=turn?Math.abs(turn.z-dest.z):4;
   const axis=turn?turn.side*1.78*clamp((3.9-gap)/2.9,0,1):0;
   dx=clamp(axis-dest.x,-Math.abs(dz)*.97,Math.abs(dz)*.97);
   if(turn&&gap<.75&&turn.side*dest.x<1.32)dz=0;
  }
  const nx=clamp(dest.x+dx,-4.64,4.64),nz=clamp(dest.z+dz,-3.69,67.47);
  [dest.x,dest.z]=slide(dest.x,dest.z,nx,nz);
  // Do not queue an interpolated shortcut through a corner.
  if(!plan.clear([cam.x,cam.z],[dest.x,dest.z])){
   [dest.x,dest.z]=slide(cam.x,cam.z,dest.x,dest.z);break;
  }
 }
 dirty=true;$('visit').classList.add('moved');
}
function lookBy(dx,dy){
 focusPiece=null;lensAngle=0;
 dest.yaw-=dx*tau/(1.55*w*Math.sqrt(magnification));
 const next=boundLook(horizon+dy,magnification);
 baseH=boundLook(baseH+(next-horizon)/magnification);
 horizon=next;dirty=true;$('visit').classList.add('moved');
}
function keyMove(key,amt){
 if(key==='q'||key==='e'){stopTravel();focusPiece=null;lensAngle=0;dest.yaw+=(key==='e'?1:-1)*amt*.55;dirty=true;return}
 if(key==='z'||key==='x'){stopTravel();lookBy(0,(key==='z'?1:-1)*amt*h*.25);return}
 move(key==='a'?-amt:key==='d'?amt:0,key==='w'?amt:key==='s'?-amt:0, (key==='w'||key==='s')&&!keys.has('a')&&!keys.has('d'));
}
function startKey(key){
 if(!inside||modal)return;
 if(!keys.has(key)){keys.add(key);keyMove(key,.42)}
 steps.forEach(b=>b.classList.toggle('pressed',keys.has(b.dataset.step)));
}
function endKey(key){keys.delete(key);steps.forEach(b=>b.classList.toggle('pressed',keys.has(b.dataset.step)))}
function clearKeys(){keys.clear();steps.forEach(b=>b.classList.remove('pressed'))}
for(const b of steps){
 b.onpointerdown=e=>{if(e.button!==0)return;b.setPointerCapture(e.pointerId);startKey(b.dataset.step)};
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>endKey(b.dataset.step);
 b.onclick=e=>{if(!e.detail)keyMove(b.dataset.step,1.25)};
 b.oncontextmenu=e=>e.preventDefault();
}
$('moveToggle').onclick=()=>{
 const open=$('steps').hidden;$('steps').hidden=!open;
 $('moveToggle').setAttribute('aria-expanded',String(open));
 $('moveToggle').textContent=open?'Walk controls':'Show walk controls';
 if(!open)clearKeys();
};
$('zoomIn').onclick=()=>{stopTravel();lens(magnification*1.35,w*.5,h*.5)};
$('zoomOut').onclick=()=>{stopTravel();lens(magnification/1.35,w*.5,h*.5)};
let hitButton=null,afterTap=null;
// Mobile browsers may synthesize a second click over a just-opened dialog.
// Ignore that compatibility click only. A fresh pointerdown always wins.
window.addEventListener('pointerdown',()=>{afterTap=null},true);
window.addEventListener('click',e=>{
 const tap=afterTap;afterTap=null;
 if(tap&&e.detail&&Math.abs(e.timeStamp-tap.time)<650&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<26){
  e.preventDefault();e.stopImmediatePropagation();
 }
},true);
function pick([x,y]){
 if(hitButton){
  const p=pieces.find(p=>p.button===hitButton&&p.loc);
  if(p)return {kind:'exhibit',id:p.order};
  return null;
 }
 const point=unproject(x,y);
 return point?{kind:'floor',point}:null;
}
const controls=gestures({
 pick,inspect:n=>inspect(n,true),stop:stopTravel,
 move:point=>{
  focusPiece=null;stopTravel();
  if(travel.go(point))$('visit').classList.add('moved');
 },
 look:lookBy,
 zoom:(ratio,x,y)=>lens(magnification*ratio,x,y)
});
function clearGesture(){controls.cancel();hitButton=null;stopTravel()}
const room=$('room');
room.addEventListener('pointerdown',e=>{
 if(!inside||modal||e.button!==0||e.target.closest('#walkbar,#tourRail,#lens,#dismissGuide'))return;
 const target=e.target.closest('.exhibit');
 if(!target&&e.target!==canvas)return;
 hitButton=target;room.setPointerCapture(e.pointerId);
 controls.down(e.pointerId,[e.clientX,e.clientY],e.timeStamp);
});
room.addEventListener('pointermove',e=>controls.change(e.pointerId,[e.clientX,e.clientY]));
room.addEventListener('pointerup',e=>{
 if(hitButton&&e.pointerType==='touch')afterTap={time:e.timeStamp,x:e.clientX,y:e.clientY};
 if(inside&&!modal)controls.up(e.pointerId,[e.clientX,e.clientY],e.timeStamp,e.pointerType);
 hitButton=null;
});
room.addEventListener('pointercancel',clearGesture);
room.addEventListener('lostpointercapture',e=>controls.lost(e.pointerId));
for(const event of ['blur','resize','pagehide'])window.addEventListener(event,()=>{clearKeys();clearGesture()});
document.addEventListener('visibilitychange',clearGesture);
if(matchMedia('(pointer:coarse)').matches)$('guideLine').textContent='Drag to look · Double-tap floor or hold arrows · Pinch to zoom';
else $('guideLine').textContent='Drag to look · Double-click floor or use WASD · Scroll to walk';
$('dismissGuide').onclick=()=>{$('guideLine').hidden=true;$('dismissGuide').hidden=true;try{localStorage.setItem('ub-guide-dismissed','1')}catch{}};
try{if(localStorage.getItem('ub-guide-dismissed')==='1')$('dismissGuide').onclick()}catch{}
room.addEventListener('wheel',e=>{
 if(!inside||modal||!e.deltaY||e.target.closest('#tourRail,#walkbar'))return;
 e.preventDefault();
 const over=pieces.some(p=>p.loc&&Math.abs(p.loc.x-e.clientX)<p.loc.pw*.55&&Math.abs(p.loc.y-e.clientY)<p.loc.ph*.56);
 if(e.ctrlKey||e.metaKey||over){
  stopTravel();lens(magnification*wheelRatio(e),e.clientX,e.clientY);return;
 }
 const step=clamp(e.deltaY*(e.deltaMode===1?.235:e.deltaMode===2?1.45:.008),-1.25,1.25);
 if(Math.hypot(dest.x-cam.x,dest.z-cam.z)>2.15)return;
 move(0,step,true);
 dirty=true;
},{passive:false});
let last=0,lastRender=0;
function animate(t){
 requestAnimationFrame(animate);const dt=Math.min(.06,(t-last)*.001);last=t;
 if(!roomReady||document.hidden||modal)return;
 travel.tick(dt);for(const key of keys)keyMove(key,dt*3.43);
 const delta=Math.abs(cam.z-dest.z)+Math.abs(cam.x-dest.x)+Math.abs(cam.yaw-dest.yaw);
 if(delta>.0008){
  const amount=lowMotion?1:1-Math.exp(-dt*(opening?2.65:9));
  const oldX=cam.x,oldZ=cam.z;
  for(const k of ['x','z','yaw'])cam[k]+=(dest[k]-cam[k])*amount;
  [cam.x,cam.z]=slide(oldX,oldZ,cam.x,cam.z);
  if(Math.abs(cam.yaw)>tau*4&&Math.abs(dest.yaw-cam.yaw)<.04){const turns=Math.trunc(cam.yaw/tau)*tau;cam.yaw-=turns;dest.yaw-=turns}
  dirty=true;
 }
 if(magnification===1){
  // A wider field at the ends keeps the nearest pair of plinths in view on return.
  const wide=clamp((cam.z-63)/4,0,1)*clamp(-Math.cos(cam.yaw),0,1)
  const normal=Math.min(1.26*h,Math.max(.76*w,Math.min(.99*w,1.08*h)));
  baseF=F=normal+(Math.min(normal,w*.49)-normal)*wide
 }
 if(!dirty&&(lowMotion||t-lastRender<(eco?260:w<700?180:125)))return;
 if(t-lastRender<(eco?30:14))return;
 cam.y=1.68+(lowMotion||opening?0:Math.min(.012,delta*.012)*Math.sin(t*.011));
 lastRender=time=t;dirty=false;render();
}
let selected=0,picture=0;
function show(d){
 clearKeys();clearGesture();
 if(!d.open&&typeof history!=='undefined'&&(!modal||modal.open))history.pushState({ubPanel:true},'');
 modal=d;
 if(!d.open)d.showModal();
 d.scrollTop=0;mediaState();
}
function closePanel(d,back=false){
 if(!d.open)return;
 if(!back&&typeof history!=='undefined'&&history.state?.ubPanel){
  skipBack++;history.back();
 }
 d.close();modal=$('detail').open?$('detail'):null;
 if(!modal){Object.assign(dest,{x:cam.x,z:cam.z,yaw:cam.yaw});dirty=true}
 mediaState();
}
let skipBack=0;
window.addEventListener('popstate',()=>{
 if(skipBack){skipBack--;return}
 if(modal)closePanel(modal,true);
});
for(const d of document.querySelectorAll('dialog')){
 d.addEventListener('cancel',e=>{e.preventDefault();closePanel(d)});
 d.querySelector('.close').onclick=()=>closePanel(d);
 d.addEventListener('click',e=>{if(e.target===d||e.target.classList.contains('closer'))closePanel(d)});
}
$('directory').onclick=()=>show($('index'));$('help').onclick=()=>show($('instructions'));
function viewPhoto(n){
 const p=pieces[selected],length=p.photos.length;picture=(n+length)%length;
 $('photo').alt=p.name+' — '+p.labels[picture];const original=p.photos[picture],small=previewAsset(original),photo=$('photo')
 let fallback=small===original
 photo.onerror=()=>{if(!fallback){fallback=true;photo.src=original;return}
  $('picLabel').textContent='Photo unavailable · Choose another view'}
 photo.src=small;
 $('backphoto').hidden=$('nextphoto').hidden=length===1;
 $('picLabel').textContent=p.labels[picture]+(length>1?'   ·   '+pad(picture)+' / '+pad(length-1):'');
}
function inspect(n,fromRoom=false){
 selected=(n+pieces.length)%pieces.length;const p=pieces[selected],from=p.loc;
 if($('index').open)$('index').close();
 const edition=editions[p.id];
 $('rate').href='/studio/index.html?rate='+encodeURIComponent(p.id);
 $('rate').hidden=!edition;
 if(new URLSearchParams(location.search).get('preview')!=='1')fetch('/api/collector/view',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:p.id,token:crypto.randomUUID()}),keepalive:true}).catch(()=>{});
 $('collect').hidden=$('amount').hidden=!edition;
 $('amount').textContent=edition?'₹'+edition.price.toLocaleString('en-IN'):'';
 $('collect').textContent='Add to Bag';
 $('collect').onclick=()=>{
  if(!edition)return;
  try{
   const ids=JSON.parse(localStorage.getItem('ub-editions')||'[]');
   localStorage.setItem('ub-editions',JSON.stringify([...new Set([...ids.filter(id=>Object.hasOwn(editions,id)),p.id])]));
   location.assign('/?cart=open');
  }catch{$('collect').textContent='Check browser storage'}
 };
 $('piece').textContent=p.name;$('kind').textContent=p.type;$('tag').textContent=p.tag;$('story').textContent=p.text;
 $('specs').replaceChildren()
 if(edition?.sizes?.length){
  const fit=document.createElement('p');fit.textContent=edition.sizes.join('   /   ');$('specs').appendChild(fit)
 }
 for(const detail of edition?.details||[]){
  const line=document.createElement('p');line.textContent=detail.label+' · '+detail.text;$('specs').appendChild(line)
 }
 $('caption').textContent='Museum   /   '+pad(selected)+'   of   '+pad(pieces.length-1);
 viewPhoto(p.hero);savedLabel();show($('detail'));
 if(!lowMotion){
  const b=$('photo').getBoundingClientRect();
  const first=fromRoom&&from?
   'translate('+(from.x-b.x-b.width/2)+'px,'+(from.y-b.y-b.height/2)+'px) scale('+clamp(from.ph/b.height,.12,.69)+')':'scale(.92)';
  $('photo').animate([{opacity:.3,transform:first},{opacity:1,transform:'none'}],{duration:fromRoom?550:310,easing:'cubic-bezier(.2,.64,.24,1)'});
 }
}
for(const p of pieces){
 const b=document.createElement('button');p.button=b;b.className='exhibit';b.hidden=true;
 b.setAttribute('aria-label','View '+p.name);
 b.innerHTML='<span class="mark"><b>'+pad(p.order)+'</b><span></span><i><svg><use href="#plus"/></svg></i></span>';
 b.querySelector('.mark span').textContent=p.name;
 b.onclick=e=>{if(!e.detail)inspect(p.order,true)};
 $('labels').appendChild(b);
 const a=document.createElement('button');a.innerHTML='<b>'+pad(p.order)+'</b><span></span><svg><use href="#arrow"/></svg>';
 a.querySelector('span').textContent=p.name;
 a.onclick=()=>inspect(p.order);$('roster').appendChild(a);
 if(!p.display||p.idx<4)prepare(p);
}
$('prev').onclick=()=>inspect(selected-1);$('next').onclick=()=>inspect(selected+1);
$('backphoto').onclick=()=>viewPhoto(picture-1);$('nextphoto').onclick=()=>viewPhoto(picture+1);
let swipe=0,swiped=false,swipeY=0,swipeId=null;
const galleryTouches=new Map();
$('enlarge').addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch')return;
 galleryTouches.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(galleryTouches.size!==2)return;
 swiped=true;swipeId=null;
 $('enlarge').onclick({detail:0});
 for(const [id,point] of galleryTouches){
  try{$('pan').setPointerCapture(id);touches.set(id,point)}catch{}
 }
 if(touches.size===2)pinch=distance();
 galleryTouches.clear();
});
for(const ev of ['pointercancel','pointerup','lostpointercapture'])$('enlarge').addEventListener(ev,e=>galleryTouches.delete(e.pointerId));
$('detail').addEventListener('close',()=>{galleryTouches.clear();swipeId=null});
$('enlarge').onpointerdown=e=>{if($('loupe').open)return;if(swipeId!==null){swiped=true;return}e.currentTarget.setPointerCapture(e.pointerId);swipeId=e.pointerId;swipe=e.clientX;swipeY=e.clientY;swiped=false;};
$('enlarge').onpointercancel=()=>{swipeId=null;swiped=true};
$('enlarge').onpointerup=e=>{
 if(e.pointerId!==swipeId)return;
 swipeId=null;
 if(!swiped&&Math.abs(e.clientX-swipe)>Math.max(42,Math.abs(e.clientY-swipeY))){
  swiped=true;viewPhoto(picture+(e.clientX<swipe?1:-1))
 }
};
let zoom=1,px=0,py=0;
function fitPhoto(){px=py=0;zoom=1;scale(0)}
$('scaleText').onclick=fitPhoto;
function scale(step,anchorX=0,anchorY=0){
 const z=zoom+step<1.00001?1:clamp(zoom+step,1,6),im=$('large'),aspect=(im.naturalWidth||1)/(im.naturalHeight||1);
 const maxX=Math.max(0,(Math.min(innerWidth,innerHeight*aspect)*z-innerWidth)/2);
 const maxY=Math.max(0,(Math.min(innerHeight,innerWidth/aspect)*z-innerHeight)/2);
 px=clamp(anchorX+(px-anchorX)*z/zoom,-maxX,maxX);py=clamp(anchorY+(py-anchorY)*z/zoom,-maxY,maxY);zoom=z;
 im.style.transform='translate('+px+'px,'+py+'px) scale('+z+')';
 $('scaleText').textContent=Math.round(z*100)+'%';$('in').disabled=z>=6;$('out').disabled=z<=1;
}
$('enlarge').onclick=e=>{
 if(e.detail&&swiped){swiped=false;return}
 const big=$('large');big.onerror=()=>{big.onerror=null;big.src=$('photo').src};big.src=pieces[selected].photos[picture];big.alt=$('photo').alt;$('zoomTitle').textContent=big.alt;
 show($('loupe'));px=py=0;zoom=1;scale(0);big.onload=()=>scale(0);
};
$('in').onclick=()=>scale(.5);$('out').onclick=()=>scale(-.5);
$('pan').onwheel=e=>{if(!e.deltaY)return;e.preventDefault();scale(zoom*(wheelRatio(e)-1),e.clientX-innerWidth/2,e.clientY-innerHeight/2)};
let pinch=0;const touches=new Map();
function distance(){const [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)}
$('pan').onpointerdown=e=>{
 if(touches.size>=2||e.button>0)return;
 $('pan').setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(touches.size===2)pinch=distance();
};
$('pan').onpointermove=e=>{
 const p=touches.get(e.pointerId);if(!p)return;
 touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(touches.size===2){
  const [a,b]=touches.values(),next=distance();
  if(next<5||pinch<5){pinch=next;return}
  px+=(e.clientX-p.x)/2;py+=(e.clientY-p.y)/2;
  scale(zoom*(next/Math.max(1,pinch)-1),(a.x+b.x-innerWidth)/2,(a.y+b.y-innerHeight)/2);pinch=next
 }
 else{px+=e.clientX-p.x;py+=e.clientY-p.y;scale(0)}
};
$('pan').onpointerup=$('pan').onpointercancel=$('pan').onlostpointercapture=e=>{
 touches.delete(e.pointerId);pinch=0
};
$('loupe').addEventListener('close',()=>{touches.clear();pinch=0});
$('pan').ondblclick=e=>{e.preventDefault();if(zoom>1)fitPhoto();else scale(1,e.clientX-innerWidth/2,e.clientY-innerHeight/2)};
const keyMap={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'};
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 const k=e.key.toLowerCase(),key=keyMap[k]||k;
 if(!inside){
  if(k==='enter'&&e.target!==$('leave')&&e.target!==$('tourStart')){e.preventDefault();enterHall(true)}return;
 }
 if(modal){
  if(modal===$('detail')&&(k==='arrowleft'||k==='arrowright')){
   e.preventDefault();const d=k==='arrowleft'?-1:1;if(e.shiftKey||pieces[selected].photos.length===1)inspect(selected+d);else viewPhoto(picture+d);
  }else if(modal===$('loupe')){
   if(k==='0')fitPhoto();
   if(['+','=','-'].includes(k))scale(k==='-'?-.5:.5);
   if(keyMap[k]){e.preventDefault();px+=key==='a'?48:key==='d'?-48:0;py+=key==='w'?48:key==='s'?-48:0;scale(0)}
  }
  return;
 }
 if(['w','a','s','d','q','e','z','x'].includes(key)){e.preventDefault();if(!e.repeat)startKey(key)}
 if(k==='i')$('directory').onclick();if(k==='r')$('reset').onclick();
 if(k==='0')lens(1);if(['+','=','-'].includes(k)){stopTravel();lens(magnification*(k==='-'?.8:1.25))}
});
window.addEventListener('keyup',e=>{const k=e.key.toLowerCase();endKey(keyMap[k]||k)});
window.addEventListener('resize',()=>{resize();if($('loupe').open)scale(0)});

const previewMode=new URLSearchParams(location.search).has('preview')
const track=kind=>{if(!previewMode)fetch('/api/visit?kind='+kind,{method:'POST'}).catch(()=>{})}
let tourIndex=-1,started=false,activeSeconds=0,lastActivity=Date.now(),saved=new Set()
try{saved=new Set(JSON.parse(localStorage.getItem('ub-saved-art')||'[]'))}catch{}
for(const event of ['pointerdown','wheel','keydown'])window.addEventListener(event,()=>lastActivity=Date.now(),{passive:true})
const watch=setInterval(()=>{
 if(!inside||document.hidden||Date.now()-lastActivity>60000)return
 activeSeconds+=5
 if(activeSeconds>=600){track('engaged');clearInterval(watch)}
},5000)
function entered(){if(!started){track('museum');started=true}}
function positionAt(i,touring=true,reverse=false){
 const p=pieces[i];if(!p)return
 if(modal)closePanel(modal)
 clearKeys();clearGesture();lens(1)
 const x=Math.sign(p.x)*.52,z=p.z+(reverse?2.34:-2.34),yaw=Math.atan2(p.x-x,p.z-z)
 Object.assign(dest,{x,z,yaw});Object.assign(cam,dest)
 baseH=horizon=h*.46;dirty=true
 if(!lowMotion&&$('view').animate)$('view').animate([{opacity:.28},{opacity:1}],{duration:420,easing:'ease-out'})
 tourIndex=touring?i:-1;returning=reverse
 $('tourRail').hidden=!touring
 $('guideLine').hidden=touring||$('dismissGuide').hidden
 if(touring){
  $('tourStop').textContent=pad(i)+' / '+pieces.length+'   ·   '+p.name
  $('tourText').textContent=p.text||p.type
  $('tourPrev').disabled=!reverse&&i===0
  $('tourNext').textContent=reverse?(i===0?'Finish':'Previous bay'):i===pieces.length-1?'Return walk':'Next →'
  $('tourPrev').textContent=reverse?'Forward →':'← Previous'
  $('tourStop').textContent+=(reverse?' · Return':'')
 }
}
let returning=false;
function endTour(){tourIndex=-1;returning=false;$('tourRail').hidden=true;$('guideLine').hidden=$('dismissGuide').hidden}
function beginTour(){if(!inside)enterHall();positionAt(0);track('tour')}
$('tourStart').onclick=beginTour;$('tourAgain').onclick=beginTour
$('tourEnd').onclick=endTour
$('tourNext').onclick=()=>returning?(tourIndex===0?endTour():positionAt(tourIndex-1,true,true)):tourIndex===pieces.length-1?positionAt(tourIndex,true,true):positionAt(tourIndex+1)
$('tourPrev').onclick=()=>returning?(tourIndex===pieces.length-1?positionAt(tourIndex):positionAt(tourIndex+1,true,true)):positionAt(tourIndex-1)
$('tourStop').onclick=()=>inspect(tourIndex,true)
$('reset').onclick=()=>{endTour();reset(true)};
// A drag can suppress a subsequent synthetic click on some touch browsers.
// Handle a short, stationary touch release once. Keep native keyboard activation.
let resetTouch=null;
$('reset').addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch'&&e.isPrimary)resetTouch=[e.pointerId,e.clientX,e.clientY,e.timeStamp];
});
$('reset').addEventListener('pointercancel',()=>resetTouch=null);
$('reset').addEventListener('pointerup',e=>{
 const a=resetTouch;resetTouch=null;
 if(!a||a[0]!==e.pointerId||e.timeStamp-a[3]>500||Math.hypot(a[1]-e.clientX,a[2]-e.clientY)>12)return;
 afterTap={time:e.timeStamp,x:e.clientX,y:e.clientY};$('reset').onclick();
});
function savedLabel(){
 const active=saved.has(pieces[selected]?.id)
 $('savePiece').textContent=active?'Saved on this device ✓':'Save on this device'
 $('savePiece').setAttribute('aria-pressed',String(active))
}
$('savePiece').onclick=()=>{
 const id=pieces[selected].id
 if(saved.has(id))saved.delete(id);else saved.add(id)
 try{localStorage.setItem('ub-saved-art',JSON.stringify([...saved]));savedLabel()}catch{$('savePiece').textContent='Storage unavailable'}
}
$('goToPiece').onclick=()=>positionAt(selected,false)
function drawMap(){
 const grid=$('roomMap');grid.replaceChildren()
 positions.forEach(p=>{
  const b=document.createElement('button')
  b.textContent=p.empty?'—':pad(p.order)+'  '+p.name
  b.disabled=!!p.empty
  if(!p.empty)b.onclick=()=>positionAt(p.order,false)
  grid.appendChild(b)
 })
 const shortlist=pieces.filter(p=>saved.has(p.id))
 $('savedList').replaceChildren()
 for(const p of shortlist){const b=document.createElement('button');b.textContent=p.name;b.onclick=()=>inspect(p.order);$('savedList').appendChild(b)}
 $('savedList').hidden=!shortlist.length
}
$('directory').onclick=()=>{drawMap();show($('index'))}
fetch('/api/experience',{cache:'no-store'}).then(r=>r.json()).then(v=>{
 $('heading').textContent=v.museumTitle
 $('tourStart').hidden=$('tourAgain').hidden=!v.tour||!pieces.length
}).catch(()=>{})


canvas.addEventListener('contextlost',e=>{e.preventDefault();clearGesture();$('directory').onclick()});
canvas.addEventListener('contextrestored',()=>{resize();dirtyMirror=dirty=true});
resize();mediaState();requestAnimationFrame(animate);
const direct=pieces.find(p=>p.id===new URLSearchParams(location.search).get('piece'));
if(direct){enterHall();positionAt(direct.order,false);inspect(direct.order)}else if(document.querySelector('meta[name=admitted]')?.content==='yes')enterHall()
})().catch(error=>{
 console.error(error);
 document.getElementById('hint').textContent='Unable to load the exhibition. Check the private server and retry.';
 document.getElementById('enter').disabled=false;document.getElementById('enter').textContent='Retry';
 document.getElementById('enter').onclick=()=>location.reload();
 document.getElementById('leave').onclick=()=>location.assign('/#museum');
});
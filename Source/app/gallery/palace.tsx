"use client";
import {useState,useEffect,useRef,useMemo} from "react";
import type {Product} from "../drop";
import {type SiteContent,imageAllowed,defaultContent} from "../site-content";
import {defaultMuseumSlots,readMuseumSlots} from "../museum/circular-layout";
import "./collection.css";

const num=(n:number)=>String(n).padStart(2,"0");
const captions:Record<string,string>={
 socks:"Follow the ribs down the cuff. The knit changes direction where the foot meets the ground.",
 "tracksuit-01":"Look at the shoulders first. A narrow seam catches the light and draws the eye down the sleeve.",
 orbit:"A world small enough to turn between two fingers. The continents emerge as light crosses the relief.",
 tribe:"Start at the border. Follow the figures around the cloth until the last one meets the first.",
 "first-light":"Seen together, the front and back reveal how the pattern travels across the seams.",
 "last-light":"From the side, the pocket interrupts the print. A second silhouette appears within the first."
};
function angles(p:Product){
 if(p.id==="socks")return p.photos.filter(x=>/0[1-8]_\d{3}_/.test(x.src)).sort((a,b)=>a.src.localeCompare(b.src));
 if(p.id==="orbit"||p.id==="tracksuit-01")return Array.from({length:p.id==="orbit"?8:9},(_,i)=>({src:"/img/museum-spin/"+p.id+"/"+i+".webp",label:"Angle "+(i+1)}));
 return [];
}
export function Palace({products,content}:{products:Product[],content:SiteContent}){
 const [slots,setSlots]=useState(content.museumSlots??defaultMuseumSlots);
 const [hash,setHash]=useState("");
 const [copy,changeCopy]=useState(content);
 const [draft,setDraft]=useState(false);
 const [index,setIndex]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);
 const touch=useRef([0,0]);
 const list=useMemo(()=>slots.flatMap(slot=>{
  const p=products.find(x=>x.id===slot.productId&&x.section==="museum");
  const src=slot.image||p?.photos[0]?.src;
  return slot.active&&p&&src?[{p,slot,src}]:[];
 }),[slots,products]);
 useEffect(()=>{
  if(new URLSearchParams(location.search).get("preview")==="1"){
   try{const data=readMuseumSlots(JSON.parse(sessionStorage.getItem("unblak-museum-preview")||"null"),imageAllowed);
    if(data){setSlots(data);setDraft(true);
     const text=JSON.parse(sessionStorage.getItem("unblak-museum-text")||"null");
     if(typeof text?.title==="string"&&typeof text?.intro==="string")changeCopy({...content,museumTitle:text.title,museumText:text.intro});
    }
   }catch{}
  }
  const sync=()=>{setHash(location.hash);setIndex(false)};
  sync();window.addEventListener("hashchange",sync);return ()=>window.removeEventListener("hashchange",sync);
 },[]);
 const i=list.findIndex(({p})=>hash==="#study-"+p.id||hash==="#room-"+p.id);
 const item=list[i], inspect=!!item&&hash.startsWith("#study-");
 function room(n:number){
  setIndex(false);
  const next=list[n]?"room-"+list[n].p.id:"entrance";
  if(inspect){history.replaceState(null,"","#"+next);setHash("#"+next)}
  else location.hash=next;
 }
 useEffect(()=>{
  const d=dialog.current!;
  if(index||inspect){if(!d.open)d.showModal();d.scrollTop=0}
  else if(d.open)d.close();
 },[index,inspect]);
 useEffect(()=>{
  function key(e:KeyboardEvent){
   if(index||inspect||e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.key==="ArrowRight")room(i+1);
   if(e.key==="ArrowLeft"&&i>=0)room(i-1);
   if(e.key==="Escape")room(-1);
  }
  window.addEventListener("keydown",key);return ()=>window.removeEventListener("keydown",key);
 });
 function close(){if(index)setIndex(false);else room(i)}
 return <main className="house" onTouchStart={e=>{if(index||inspect)return;touch.current=[e.touches[0].clientX,e.touches[0].clientY]}}
 onTouchEnd={e=>{if(index||inspect||e.touches.length)return;const dx=e.changedTouches[0].clientX-touch.current[0];
 if(Math.abs(dx)>70&&Math.abs(dx)>2*Math.abs(e.changedTouches[0].clientY-touch.current[1]))room(i+(dx<0?1:-1))}}>
 <header><a className="houseLogo" href="/">UNBLAK</a><nav>{draft&&<small>Draft</small>}<button onClick={()=>setIndex(true)}>Index</button><a href="/#museum">Exit ↗</a></nav></header>
 {!item?<section className="arrival">
 <img fetchPriority="high" src="/exhibition/hall.webp" alt="A black disc at the end of a sunlit gallery"/>
 <article><small>UNBLAK Museum</small><h1>The Private<br/><em>Collection</em></h1>
 {list.length?<button className="ink" onClick={()=>room(0)}>Enter exhibition <span>⟶</span></button>:<p>The gallery is between exhibitions.</p>}</article>
 <footer><small>Made on Earth</small><small>{num(list.length)} works</small></footer></section>:
 <section className="salon" aria-live="polite">
 <div className="wall" style={{filter:["saturate(.38)","grayscale(.9)","sepia(.2) saturate(.55)","saturate(.82)","saturate(.25) brightness(1.3)","grayscale(.85) brightness(.7)"][i%6]}}/>
 <div className="mount" key={item.p.id}>
 <a href={"#study-"+item.p.id} aria-label={"Inspect "+item.p.name}><img src={item.src} alt={item.p.name} style={{filter:"brightness("+item.slot.light+")"}}/></a>
 <h1>{item.p.name}</h1><a className="ink" href={"#study-"+item.p.id}>Inspect work <span>↗</span></a></div>
 <footer><button onClick={()=>room(i-1)}>← {i?"Previous":"Entrance"}</button><small>{num(i+1)} / {num(list.length)}</small><button onClick={()=>room(i+1)}>{i===list.length-1?"Entrance":"Next"} →</button></footer>
 </section>}
 <dialog ref={dialog} aria-label={index?"Exhibition index":"Object study"} onCancel={e=>{e.preventDefault();close()}}>
 <header><small>{index?"Exhibition index":"Object study  /  "+num(i+1)}</small><button onClick={close}>Close ×</button></header>
 {index?<div className="registry"><h2>{copy.museumTitle===defaultContent.museumTitle?"The Private Collection":copy.museumTitle}</h2><p>{copy.museumText}</p>{list.map(({p,src},n)=><button key={p.id} onClick={()=>room(n)}><small>{num(n+1)}</small><img src={src} alt=""/>{p.name}<span>↗</span></button>)}<button className="ink" onClick={()=>room(-1)}>Entrance</button></div>:
 inspect&&<Study key={item.p.id} product={item.p} image={item.src} note={item.slot.note}/>}
 </dialog></main>
}
function Study({product:p,image,note}:{product:Product,image:string,note:string}){
 const [spin,toggle]=useState(false),[zoom,magnify]=useState(false),[n,set]=useState(0);
 const drag=useRef(0),moved=useRef(false);
 const frames=angles(p);
 const photos=spin?frames:[{src:image,label:"Exhibition view"},...p.photos.filter(x=>x.src!==image)];
 const photo=photos[n];
 function step(d:number){set(x=>(x+d+photos.length)%photos.length);magnify(false)}
 return <div className="study">
 <div><div className={"lens"+(zoom?" enlarged":"")}>
 <button aria-label={zoom?"Zoom out":"Zoom in"} style={{touchAction:zoom?"auto":"pan-y pinch-zoom"}}
 onPointerDown={e=>{drag.current=e.clientX;moved.current=false;e.currentTarget.setPointerCapture(e.pointerId)}}
 onPointerMove={e=>{if(zoom||!e.currentTarget.hasPointerCapture(e.pointerId)||photos.length<2)return;
 const dx=drag.current-e.clientX;
 if(Math.abs(dx)>(spin?24:65)&&(spin||!moved.current)){moved.current=true;step(Math.sign(dx));drag.current=e.clientX}}}
 onClick={()=>{if(!moved.current)magnify(!zoom)}}>
 <img draggable={false} src={photo.src} alt={p.name+" — "+photo.label}/></button></div>
 <div className="plate">{photos.length>1&&<button aria-label="Previous image" onClick={()=>step(-1)}>←</button>}<small>{num(n+1)} / {num(photos.length)}</small><button onClick={()=>magnify(!zoom)}>{zoom?"Fit":"Zoom +"}</button>{photos.length>1&&<button aria-label="Next image" onClick={()=>step(1)}>→</button>}</div></div>
 <article><small>UNBLAK Museum</small><h2>{p.name}</h2><p>{note||captions[p.id]||p.description}</p>
 {frames.length>=8&&<button className="ink" onClick={()=>{set(0);magnify(false);toggle(!spin)}}>{spin?"Return to photographs":"360° view"}</button>}
 {spin&&<p>Drag across the photograph to rotate.</p>}
 {p.details.map(d=><details key={d.label}><summary>{d.label}</summary><p>{d.text}</p></details>)}
 <a className="ink" href={"/pieces/"+encodeURIComponent(p.id)}>View piece ↗</a> <a className="ink" href="/museum/private">Private viewing ↗</a>
 </article></div>
}

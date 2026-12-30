"use client";
import {useState,useRef,useEffect} from "react";
import {Arrow,num,useBrowse} from "../cinema";
import type {Product} from "../drop";

const notes:Record<string,[string,string]>={
 orbit:["Detail","Notice where the pin meets the globe. The ring stays still as the continents turn."],
 "signature-tee":["Sleeve","Look for the loose edge of the sleeve. The name sits just above it, stitched black on black."],
 socks:["Sole","Follow the ribs down the ankle. Under the foot, the knit changes to form the cushion."],
 can:["Front","The scale of the wordmark gives the outside away. The design inside stays a surprise."],
 tribe:["Dancers","Start with the figures around the centre. Fold the square and the crowd becomes a border."],
 jorts:["Waistband","At the back waist, raised letters cast small shadows. At the front, a finer line of thread marks the pocket."],
 tee:["Back","What looks plain from the front changes at the shoulders. The lettering runs across the entire back."],
 "tracksuit-01":["Jacquard","The weave catches the light at the shoulder. Find the same pattern on the trouser leg."]
};
const hashId=()=>window.location.hash.startsWith("#study-")?window.location.hash.slice(7):"";
export function Study({pieces}:{pieces:Product[]}){
 const [id,setId]=useState(pieces[0]?.id??"");
 const [close,setClose]=useState(false);
 const strip=useRef<HTMLDivElement>(null);
 const [expanded,setExpanded]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);
 const stage=useRef<HTMLElement>(null);
 const index=Math.max(0,pieces.findIndex(p=>p.id===id));
 const p=pieces[index];
 const count=pieces.length;
 function select(next:number,write=true){
    const item=pieces[(next+count)%count];
    if(!item)return;
    setId(item.id);setClose(false);
    if(write)window.history.replaceState(window.history.state,"","#study-"+item.id);
 }
 const browse=useBrowse(d=>select(index+d));
 useEffect(()=>{
   const bar=strip.current;
   const active=bar?.querySelector<HTMLElement>('[aria-pressed="true"]');
   if(bar&&active&&bar.scrollWidth>bar.clientWidth){
    const delta=active.getBoundingClientRect().left-bar.getBoundingClientRect().left;
    bar.scrollLeft+=delta-(bar.clientWidth-active.clientWidth)/2;
   }
 },[id]);
 useEffect(()=>{
    function read(){
     const i=pieces.findIndex(x=>x.id===hashId());
     if(i<0)return;
     setId(pieces[i].id);setClose(false);
     requestAnimationFrame(()=>stage.current?.scrollIntoView({block:"start",behavior:"instant"}));
    }
    const repeat=(e:MouseEvent)=>{
     if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.button!==0)return;
     const a=e.target instanceof Element?e.target.closest("a"):null;
     if(a?.hash&&a.hash===location.hash&&a.pathname===location.pathname)read();
    };
    read();window.addEventListener("hashchange",read);document.addEventListener("click",repeat);
    return ()=>{window.removeEventListener("hashchange",read);document.removeEventListener("click",repeat)};
 },[pieces]);
 useEffect(()=>{
   if(!expanded)return;
   const saved=document.body.style.overflow;
   document.body.style.overflow="hidden";
   return ()=>{document.body.style.overflow=saved};
 },[expanded]);
 if(!p)return null;
 const note=p.section?undefined:notes[p.id];
 const detail=p.photos.find(f=>f.label===note?.[0]&&f.src!==p.photos[0].src)??p.photos.at(1);
 const photo=close&&detail?detail:p.photos[0];
 const buttons=<div className="u82-study-actions">
  {detail&&<button type="button" className="u82-switch" aria-pressed={close} onClick={()=>setClose(v=>!v)}>{close?"Whole piece":"See detail"} <span aria-hidden="true">{close?"−":"+"}</span></button>}
  <a className="u82-text" href={"/pieces/"+p.id}>View piece <Arrow direction="diagonal"/></a>
 </div>;
 const controls=<div className="u82-study-nav" role="group" aria-label="Browse exhibits">
     <button className="u82-arrow" type="button" aria-label="Previous exhibit" disabled={count<2} onClick={()=>select(index-1)}><Arrow direction="left"/></button>
     <span>{num(index+1)} <i>/</i> {num(count)}</span>
     <button className="u82-arrow" type="button" aria-label="Next exhibit" disabled={count<2} onClick={()=>select(index+1)}><Arrow/></button>
 </div>;
 return <>
 <section className="u82-study" id="object-study" ref={stage} aria-label="Object study" aria-roledescription="carousel" {...browse}>
   <button type="button" className="u82-object" aria-label={"Enlarge "+p.name} onClick={()=>{dialog.current?.showModal();setExpanded(true)}}>
     <img src={photo.src} alt={photo.alt} key={photo.src} draggable={false} fetchPriority="high"/>
     <span className="u82-enlarge"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg></span>
   </button>
   <div className="u82-study-copy">
    <div className="u82-index">Object study <span> / </span> {num(index+1)}</div>
    <div aria-live="polite" aria-atomic="true"><h2>{p.name}</h2>
    <p>{close?photo.caption:(note?.[1]??p.description)}</p></div>
    {buttons}
   </div>
   <div className="u82-dock">
     <div className="u82-strips" ref={strip} onTouchStart={e=>e.stopPropagation()} onTouchEnd={e=>e.stopPropagation()} role="group" aria-label="Exhibit index">{pieces.map((item,i)=><button key={item.id} onClick={()=>select(i)} aria-label={"Study "+item.name} aria-pressed={index===i}><img src={item.photos[0].src} alt="" loading="lazy"/></button>)}</div>
     {controls}
   </div>
 </section>
 <dialog ref={dialog} className="u82-focus" aria-label="Immersive object study" onClose={()=>setExpanded(false)} {...browse}>
  {expanded&&<div className="u82-focus-body">
    <header><span className="u82-index">UNBLAK / Museum</span><button autoFocus type="button" className="u82-arrow" aria-label="Close immersive view" onClick={()=>dialog.current?.close()}>×</button></header>
    <img key={photo.src} src={photo.src} alt={photo.alt} draggable={false}/>
    <footer>
     <div aria-live="polite"><h2>{p.name}</h2><p>{photo.caption}</p></div>{buttons}{controls}
    </footer>
  </div>}
 </dialog>
 </>
}

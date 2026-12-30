"use client";
import {useEffect,useRef,useState,type KeyboardEvent,type TouchEvent} from "react";
import type {Product} from "./drop";
import {defaultContent,heroPresentation,type SiteContent} from "./site-content";

export function Arrow({direction="right"}:{direction?:"left"|"right"|"diagonal"|"down"}){
 const angle={left:180,right:0,diagonal:-45,down:90}[direction];
 return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.35" style={{transform:"rotate("+angle+"deg)"}}><path d="M2 12H21M13 4L21 12L13 20"/></svg>;
}
export const num=(n:number)=>String(n).padStart(2,"0");
export function useBrowse(change:(direction:number)=>void){
 const touch=useRef<[number,number]|null>(null);
 return {
  onKeyDown(e:KeyboardEvent<HTMLElement>){
    if(e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return;
    if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();change(e.key==="ArrowLeft"?-1:1)}
  },
  onTouchStart(e:TouchEvent<HTMLElement>){
   const t=e.touches[0];touch.current=e.touches.length===1?[t.clientX,t.clientY]:null;
  },
  onTouchEnd(e:TouchEvent<HTMLElement>){
   const t=e.changedTouches[0],from=touch.current;touch.current=null;
   if(!t||!from)return;
   const dx=t.clientX-from[0],dy=t.clientY-from[1];
   if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.6)change(dx>0?-1:1);
  },
  onTouchCancel(){touch.current=null}
 };
}

const captions:Record<string,{name:string;detail:string;line:string}>={
 "signature-tee":{name:"The tee",detail:"Sleeve",line:"A boxy cut. One line of embroidery on each sleeve."},
 socks:{name:"The socks",detail:"Cuff",line:"A ribbed upper with a denser knit underfoot."},
 can:{name:"The can",detail:"Front",line:"Choose your size. The graphic stays sealed."}
};
export function Cinema({pieces,content}:{pieces:Product[];content:SiteContent}){
 const hero=heroPresentation(content);
 const initial=content.heroImage===defaultContent.heroImage;
 const [scene,go]=useState(0);
 const selected=pieces[scene-1];
 const n=selected?scene:0;
 const size=pieces.length+1;
 const move=(d:number)=>go(i=>(i+d+size)%size);
 const browse=useBrowse(move);
 const [reduced,setReduced]=useState(false);
 useEffect(()=>{
  const q=window.matchMedia("(prefers-reduced-motion: reduce)");
  const sync=()=>setReduced(q.matches);
  sync();q.addEventListener("change",sync);
  return ()=>q.removeEventListener("change",sync);
 },[]);
 const featured=selected?captions[selected.id]:null;
 const photo=selected?.photos.find(p=>p.label===featured?.detail)??selected?.photos[0];
 const title=selected?.name??hero.headline;
 const copy=selected?featured?.line:hero.subline===defaultContent.subline?"Collectible streetwear. Each design is released once.":hero.subline;
 return <section className="u82-cinema" aria-label="Collection stories" aria-roledescription="carousel" data-scene={selected?.id??"intro"} {...browse}>
   <div className="u82-screen" aria-hidden="true" key={photo?.src??content.heroImage}>
    {photo||!initial?<img src={photo?.src??content.heroImage} alt="" fetchPriority="high" draggable={false}/>:null}
   </div>
   <div className="u82-lightfall" aria-hidden="true"/>
   <div className="u82-frame" key={selected?.id??"title"} aria-live="polite" aria-atomic="true">
    <p className="u82-pretitle"><i aria-hidden="true"/>{selected?"The drop  /  "+num(n):"Independent streetwear"}</p>
    <h1 id="hero-title" data-long={title.length>8}>{title}</h1>
    {!selected&&<p className="u82-signature">Made on Earth</p>}
    <p className="u82-caption">{copy}</p>
    <div className="u82-actions">
      <a className="u82-primary" href={selected?"/pieces/"+selected.id:"#drop"}>{selected?"View piece":"Shop the drop"}<Arrow direction={selected?"diagonal":"down"}/></a>
      <a className="u82-text" href={selected?"/museum#study-"+selected.id:"/museum"}>Enter Museum<Arrow direction="diagonal"/></a>
    </div>
   </div>
   {size>1&&<div className="u82-dock">
    <div className="u82-scenes" role="group" aria-label="Choose a scene">
     {[null,...pieces].map((p,i)=><button type="button" key={p?.id??"intro"} aria-pressed={i===n} aria-label={p?.name??"Opening scene"} onClick={()=>go(i)}>
      <img draggable={false} alt="" src={p?.photos[0].src??content.heroImage}/><span>{num(i)}</span>
     </button>)}
    </div>
    <div className="u82-controls">
     <span className="u82-shot">{featured?.name??"Prologue"}</span>
     <button className="u82-arrow" aria-label="Previous scene" onClick={()=>move(-1)}><Arrow direction="left"/></button>
     <button className="u82-arrow" aria-label="Next scene" onClick={()=>move(1)}><Arrow/></button>
    </div>
   </div>}
   {n===0&&initial&&!reduced&&<span className="u82-flare" aria-hidden="true"/>}
 </section>
}

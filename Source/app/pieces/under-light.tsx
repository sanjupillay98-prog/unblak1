"use client";

import {useRef, useState} from "react";
import type {Product} from "../drop";

const views = ["Sleeve","Collar","Signature","Fabric"];

export function UnderLight({product}:{product:Product}){
 const [index,setIndex]=useState(0);
 const [still,setStill]=useState(false);
 const [open,setOpen]=useState(false);
 const image=useRef<HTMLDivElement>(null);
 const details=views.flatMap(label=>product.photos.filter(p=>p.label===label).slice(0,1));
 if(!details.length) return null;
 const active=details[index]??details[0];
 function spotlight(x:number,y:number){
   const el=image.current;
   if(!el||still)return;
   const rect=el.getBoundingClientRect();
   el.style.setProperty("--beam-x",100*(x-rect.left)/rect.width+"%");
   el.style.setProperty("--beam-y",100*(y-rect.top)/rect.height+"%");
 }
 return <details id="under-light" className="ub81-light" onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary>Under Light <span>Explore details</span></summary>
    {open&&<>
    <div className="ub81-detail-nav" role="group" aria-label="Construction details">
      {details.map((p,i)=><button type="button" aria-pressed={active===p} key={p.src} onClick={()=>setIndex(i)}>{p.label}</button>)}
    </div>
    <div ref={image} className="ub81-lamp" data-still={still}
      onPointerDown={e=>spotlight(e.clientX,e.clientY)}
      onPointerMove={e=>spotlight(e.clientX,e.clientY)}>
      <img src={active.src} alt={active.alt} loading="lazy" draggable={false}/>
    </div>
    <p aria-live="polite">{active.caption}</p>
    <button className="ub81-still" type="button" aria-pressed={still} onClick={()=>setStill(!still)}>{still?"Use spotlight":"Show evenly lit"}</button>
    </>}
 </details>;
}

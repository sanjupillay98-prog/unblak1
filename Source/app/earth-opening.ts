"use client";

import {createElement as h, Fragment, useEffect, useRef, useState, type MouseEvent, type KeyboardEvent, type TouchEvent, type SyntheticEvent} from "react";
import type {Product} from "./drop";
import "./earth-opening.css";

type VoidData = Pick<Product, "id" | "name" | "photos" | "price" | "sizes"> & {description?:string;purchasable?:boolean;previewOnly?:boolean};
type Props = {product?: VoidData; offlineReview?: boolean};
const copy = "One premium plain black T-shirt, rolled inside a matte-black tin. Choose your size and lift the lid.";
const original = "/img/phase6/can/new-wordmark-front.webp";

function symbol(name:"plus"|"close"|"prev"|"next"|"minus"|"diagonal") {
  const d = {plus:"M4 12h16M12 4v16",minus:"M4 12h16",close:"M5 5l14 14M19 5 5 19",prev:"M14 5l-7 7 7 7",next:"M10 5l7 7-7 7",diagonal:"M5 19 19 5M5 5h14v14"}[name];
  return h("svg",{viewBox:"0 0 24 24",width:22,height:22,fill:"none",stroke:"currentColor",strokeWidth:1.35,"aria-hidden":true},h("path",{d}));
}

// Only this specific approved front photo gets the aligned display mask.
// Enlarging it always shows the complete original with its studio background.
function outline() {
  return h("svg",{width:0,height:0,"aria-hidden":true,style:{position:"absolute"}},
    h("defs",null,h("clipPath",{id:"earth-void-front",clipPathUnits:"objectBoundingBox"},
      h("path",{d:"M.282 .069 C.282 .042 .712 .042 .716 .069 L.716 .081 L.712 .088 C.712 .124 .756 .163 .756 .198 L.756 .853 C.756 .885 .714 .901 .712 .921 L.714 .932 C.70 .962 .30 .962 .286 .932 L.288 .922 C.286 .902 .244 .887 .244 .853 L.244 .198 C.244 .163 .288 .124 .288 .088 L.283 .081Z"}))));
}

function VoidView({product:p,offlineReview=false}:{product:VoidData;offlineReview?:boolean}) {
  const copyText=p.description||copy;
  const purchasable=!offlineReview&&p.purchasable!==false&&!p.previewOnly;
  const [index,setIndex]=useState(0);
  const [zoom,setZoom]=useState(false);
  const [choice,choose]=useState("");
  const [show,setShow]=useState(false);
  const [unavailable,setUnavailable]=useState<string[]>([]);
  useEffect(()=>{
    if(!show||offlineReview)return;
    const ctrl=new AbortController();setUnavailable(p.sizes);choose("");
    fetch("/api/availability",{cache:"no-store",signal:ctrl.signal}).then(r=>r.json() as Promise<{availability:{product_id:string;available:boolean;stock:number;size:string}[]}>).then(({availability})=>{
      const blocked=p.sizes.filter(size=>!availability.some(r=>r.product_id===p.id&&r.size===size&&r.stock>0&&r.available));
      setUnavailable(blocked);choose(old=>blocked.includes(old)?"":old);
    }).catch(()=>{if(!ctrl.signal.aborted){setUnavailable(p.sizes);choose("")}});return ()=>ctrl.abort();
  },[show,offlineReview]);

  const dialog=useRef<HTMLDialogElement>(null);
  const touch=useRef<[number,number]|null>(null);
  const [failed,setFailed]=useState<string[]>([]);
  const photos=p.photos.filter((v,i,a)=>v.src && !failed.includes(v.src) && i===a.findIndex(x=>x.src===v.src));
  const n=photos.length, current=index<n?index:0, frame=photos[current];
  const move=(step:number)=>{ if(n>1){setZoom(false);setIndex((current+step+n)%n)} };
  const price="₹"+p.price.toLocaleString("en-IN");
  useEffect(()=>{
    const d=dialog.current; if(show&&d)fetch("/api/collector/view",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:"can",token:crypto.randomUUID()})}).catch(()=>{});
    if (!show || !d) return;
    if(!d.open)d.showModal();
    return ()=>{if(d.open)d.close()};
  },[show]);
  function close() {
    setShow(false);setZoom(false);
  }
  function glance(e:MouseEvent<HTMLButtonElement>) {
    const box=e.currentTarget.getBoundingClientRect();
    const x=e.clientX?Math.max(0,Math.min(100,(e.clientX-box.x)*100/box.width)):50;
    const y=e.clientY?Math.max(0,Math.min(100,(e.clientY-box.y)*100/box.height)):50;
    e.currentTarget.style.setProperty("--at",x+"% "+y+"%");
  }
  function image(detail:boolean) {
    if(!frame) return h("span",{className:"earth-unavailable"},"View product details");
    return h("img",{key:frame.src,src:frame.src,alt:frame.alt||p.name,
      draggable:false,decoding:"async",loading:detail?"eager":"lazy",
      className:!detail&&frame.src.split("?")[0]===original?"earth-trim":undefined,
      onError:()=>setFailed(arr=>arr.includes(frame.src)?arr:[...arr,frame.src])});
  }
  function arrows(){
    if(n<2)return null;
    return h("div",{className:"earth-slides"},
      h("button",{type:"button","aria-label":"Previous photo",onClick:()=>move(-1)},symbol("prev")),
      h("span",{"aria-live":"polite"},(current+1)+" / "+n),
      h("button",{type:"button","aria-label":"Next photo",onClick:()=>move(1)},symbol("next")));
  }
  const swipe={
    onKeyDown:(e:KeyboardEvent<HTMLElement>)=>{
      if(e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||n<2)return;
      if(e.key==="ArrowLeft"||e.key==="ArrowRight"){ e.preventDefault();move(e.key==="ArrowLeft"?-1:1); }
    },
    onTouchStart:(e:TouchEvent<HTMLElement>)=>{
      const t=e.touches[0];touch.current=e.touches.length===1?[t.clientX,t.clientY]:null;
    },
    onTouchCancel:()=>{touch.current=null},
    onTouchEnd:(e:TouchEvent<HTMLElement>)=>{
      const from=touch.current;touch.current=null;
      if(zoom||!from||!e.changedTouches.length)return;
      const t=e.changedTouches[0],dx=t.clientX-from[0];
      if(Math.abs(dx)>48 && Math.abs(dx)>1.6*Math.abs(t.clientY-from[1]))move(dx<0?1:-1);
    }
  };
  const open=()=>setShow(true);
  return h("section",{className:"earth-void",id:"void","aria-labelledby":"void-heading"},
    outline(),
    h("div",{className:"earth-void-inner"},
      h("div",{className:"earth-copy"},
        h("h2",{id:"void-heading"},h("span",null,"UNBLAK "),"VOID"),
        h("p",null,copyText)),
      h("div",{className:"earth-portrait",...swipe},
        h("button",{className:"earth-can",type:"button","aria-label":"Open UNBLAK VOID details","aria-haspopup":"dialog",onClick:open},
          image(false),h("span",{className:"earth-circle"},symbol("plus"))),arrows())),
    h("dialog",{ref:dialog,className:"earth-dialog","aria-labelledby":"earth-detail-title",
      onCancel:(e:SyntheticEvent<HTMLDialogElement>)=>{e.preventDefault();if(zoom)setZoom(false);else close()},
      onClose:()=>{if(!dialog.current?.open)close()},
      onClick:(e:MouseEvent<HTMLDialogElement>)=>{if(e.target===e.currentTarget)close()}},
      show&&h("div",{className:"earth-sheet"},
        h("button",{className:"earth-x",type:"button","aria-label":"Close details",onClick:close},symbol("close")),
        h("div",{className:"earth-viewer",...swipe},
          h("button",{type:"button",className:"earth-zoom",disabled:!frame,"data-zoom":zoom,
            "aria-label":zoom?"Zoom out":"Zoom in","aria-pressed":zoom,
            onClick:(e:MouseEvent<HTMLButtonElement>)=>{glance(e);setZoom(!zoom)},
            onMouseMove:(e:MouseEvent<HTMLButtonElement>)=>{if(zoom)glance(e)}},
            image(true),frame&&h("span",{className:"earth-circle"},symbol(zoom?"minus":"plus"))),arrows()),
        h("div",{className:"earth-info"},
          h("h3",{id:"earth-detail-title"},p.name),
          h("p",{className:"earth-price"},price),
          h("p",{className:"earth-desc"},copyText),
          h("div",{className:"earth-choose"},
            h("p",{id:"earth-fit"},"T-shirt size"),
            h("div",{className:"earth-sizes",role:"group","aria-labelledby":"earth-fit"},
              p.sizes.map(size=>h("button",{type:"button",key:size,disabled:unavailable.includes(size),"aria-label":size+(unavailable.includes(size)?" unavailable":""),"aria-pressed":choice===size,onClick:()=>choose(size)},size)))),
          purchasable && h("p",{className:"earth-note",role:"status"},choice?"Size "+choice+" selected · Private preview":"Private preview · No payment required"),
          !purchasable
            ?h("p",{className:"earth-note",role:"status"},(choice?"Size "+choice+" selected. ":"")+"Private preview. Ordering is disabled.")
            :h("button",{className:"earth-reveal",disabled:!choice,onClick:()=>choice&&addVoid(choice,close,p.id)},choice?"Add to Bag":unavailable.length===p.sizes.length?"Currently unavailable":"Choose a size"),!offlineReview && h("a",{className:"void-feedback",href:"/studio/index.html?rate=can"},"Share design feedback")))));
}

export function EarthOpening({product,offlineReview=false}:Props) {
  return h(Fragment,null,
    h("section",{className:"earth-hero","aria-labelledby":"hero-title"},
      h("div",{className:"earth-lockup"},h("h1",{id:"hero-title"},"UNBLAK"),h("p",null,"MADE ON EARTH")),
      h("a",{className:"earth-cue",href:product?"#void":"#drop","aria-label":product?"Scroll to UNBLAK VOID":"Scroll to catalogue"},h("span",{className:"earth-line","aria-hidden":true}))),
    product
      ? h(VoidView,{product,offlineReview}) : null);
}
function addVoid(size:string,close:()=>void,id:string){
 try{
 const raw=JSON.parse(localStorage.getItem('unblak-cart')||'[]');
 const cart=Array.isArray(raw)?raw.filter(x=>typeof x?.id==='string'&&Number.isInteger(x.quantity)&&x.quantity>0):[];
 const existing=cart.find((x:{id:string,size:string,quantity:number})=>x.id===id&&x.size===size);
 if(existing){if(existing.quantity>=9)return alert('Bag limit reached');existing.quantity++}
 else cart.push({id,size,quantity:1});
 localStorage.setItem('unblak-cart',JSON.stringify(cart));
 close();window.dispatchEvent(new Event('unblak-bag'))
 }catch{alert('Check browser storage and try again.')}
}

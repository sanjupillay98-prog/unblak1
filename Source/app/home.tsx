"use client";
import {defaultMuseumSlots} from "./museum/circular-layout";
import {works} from "./museum/works";
import {useState,useEffect,useRef,type FormEvent} from "react";
import {responsivePhoto} from "./responsive-photos";
import {categories,money,type Category,type Product} from "./drop";
import {StoreShell} from "./store-shell";
import {RecentlyViewed} from "./discovery";
import {featuredPieces,searchPieces} from "./discovery-logic";
import "./earth-portal.css";
import {ReleaseAnnouncement} from "./release-announcement";
import {dropDate} from "./drop";
import {EarthOpening} from "./earth-opening";
import type {SiteContent} from "./site-content";

const serviceTopics=[
 {id:"personal",name:"Personal Assistance",detail:"Product advice, sizing and styling.",prompt:"Tell us about the piece or fit you have in mind."},
 {id:"ownership",name:"Order & Ownership",detail:"Delivery, care and after-sales services.",prompt:"Tell us how we can help with your order or piece."},
 {id:"creative",name:"Creative Enquiries",detail:"Artists, collaborations and partnerships.",prompt:"Tell us about your idea or proposal."}
] as const;
function ClientServices(){
 const [topic,setTopic]=useState<typeof serviceTopics[number]["id"]|null>(null);
 const [status,setStatus]=useState("");const [busy,setBusy]=useState(false);const lock=useRef(false);
 const selected=serviceTopics.find(x=>x.id===topic);const formPanel=useRef<HTMLDivElement>(null);
 function choose(id:typeof serviceTopics[number]["id"]){if(lock.current)return;setTopic(id);setStatus("")}
 useEffect(()=>{if(topic)formPanel.current?.focus({preventScroll:true})},[topic]);
 async function send(e:FormEvent<HTMLFormElement>){e.preventDefault();if(lock.current||!selected)return;const form=e.currentTarget;const fields=new FormData(form);lock.current=true;setBusy(true);setStatus("");try{const r=await fetch("/api/experience",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"contact",name:fields.get("name"),email:fields.get("email"),message:`[${selected.name}] ${fields.get("message")??""}`})});const data=await r.json() as {message?:string};if(!r.ok){setStatus(r.status<500?data.message||"Please check your details.":"We could not send your message. Please try again.");return}setStatus("Your message has been saved. Thank you for getting in touch.");form.reset()}catch{setStatus("We could not send your message. Please try again.")}finally{lock.current=false;setBusy(false)}}
 return <section id="contact" className="six-section ub7-conversation" aria-labelledby="ub7-conversation-title"><div className="ub7-service-intro"><p className="six-kicker">UNBLAK / CLIENT SERVICES</p><h2 id="ub7-conversation-title">In Conversation.</h2><p>Every conversation begins somewhere.</p></div><div className="ub7-service-body"><div className="ub7-service-topics" aria-label="Choose an enquiry">{serviceTopics.map(s=><button key={s.id} type="button" disabled={busy} aria-expanded={topic===s.id} aria-controls="ub7-service-form" onClick={()=>choose(s.id)}><span><strong>{s.name}</strong><small>{s.detail}</small></span><span aria-hidden="true">{topic===s.id?"−":"↗"}</span></button>)}</div><div id="ub7-service-form" ref={formPanel} tabIndex={-1} className="ub7-service-panel" hidden={!selected}>{selected&&<form className="six-contact-form" onSubmit={send}><p className="ub7-form-context">{selected.prompt}</p><label>Name<input name="name" required maxLength={80} autoComplete="name" disabled={busy}/></label><label>Email<input name="email" required type="email" maxLength={254} autoComplete="email" disabled={busy}/></label><label>Message<textarea name="message" required minLength={10} maxLength={1150} rows={4} disabled={busy}/></label><button className="six-cta" disabled={busy}>{busy?"Sending…":"Send enquiry"}</button><p role="status" aria-live="polite">{status}</p></form>}</div><p className="ub7-service-signoff">MADE ON EARTH.</p></div></section>
}
// Reserved product ratio keeps layout stable while images arrive. Cached images are detected on mount.
function CollectionPhoto({photo}:{photo:Product["photos"][number]}){
 const ref=useRef<HTMLImageElement>(null);
 const [status,setStatus]=useState<"loading"|"ready"|"error">("loading");
 useEffect(()=>{const image=ref.current;if(image?.complete)setStatus(image.naturalWidth>0?"ready":"error")},[photo.src]);
 return <><span className="ub-card-loading" data-loading={status==="loading"} aria-hidden="true"/><img ref={ref} src={photo.src} {...responsivePhoto(photo.src,"(max-width: 950px) 46vw, (max-width: 1800px) 22vw, 380px")} alt={photo.alt} loading="lazy" decoding="async" onLoad={()=>setStatus("ready")} onError={()=>setStatus("error")}/>{status==="error"&&<span className="ub-card-fallback" aria-hidden="true">Image unavailable</span>}</>
}
function CatalogueCountdown(){
 const [remaining,setRemaining]=useState<number|null>(null);
 useEffect(()=>{
  const deadline=dropDate.getTime();
  const tick=()=>setRemaining(Math.max(0,Math.ceil((deadline-Date.now())/1000)));
  tick();
  const timer=window.setInterval(tick,1000);
  document.addEventListener("visibilitychange",tick);
  return ()=>{window.clearInterval(timer);document.removeEventListener("visibilitychange",tick)};
 },[]);
 const units=["Days","Hours","Mins","Secs"];
 const values=remaining===null?["--","--","--","--"]:[Math.floor(remaining/86400),Math.floor(remaining/3600)%24,Math.floor(remaining/60)%60,remaining%60].map(n=>String(n).padStart(2,"0"));
 if(remaining===0)return <span>Stay tuned</span>;
 return <time className="catalogue-countdown" role="timer" aria-live="off" aria-label={remaining===null?"Countdown loading":values.map((value,i)=>value+" "+units[i]).join(", ")}>{values.map((value,i)=><span className="countdown-unit" key={units[i]}><b>{value}</b><small>{units[i]}</small></span>)}</time>;
}
export default function Home({products,content}:{products:Product[];content:SiteContent}){
 // Apply the existing Business Manager content only after React has mounted.
 useEffect(()=>{
  document.documentElement.dataset.unblakHome="ready";
  window.dispatchEvent(new Event("unblak:home-ready"));
  return ()=>{delete document.documentElement.dataset.unblakHome};
 },[]);
 const [category,setCategory]=useState<Category>("All"),[query,setQuery]=useState(""),[sort,setSort]=useState("curated");
 const [scope,setScope]=useState<"drop"|"all">("drop");
 const phase6Void=products.find(p=>p.section==="homepage");
  const catalogue=products.filter(p=>p.section==="catalogue");
  const phase6Active=products.some(p=>p.section!==undefined);
  const commercial=phase6Active?catalogue:products;
  const featured=phase6Active?catalogue:featuredPieces(products);
 const all=scope==="all"||category!=="All"||Boolean(query.trim());
 const source=all?commercial:featured;
 const categoryProducts=source.filter(p=>category==="All"||p.category===category);
 const filtered=searchPieces(categoryProducts,query).sort((a,b)=>sort==="low"?a.price-b.price:sort==="high"?b.price-a.price:0);
 const suggestions=query.trim()?filtered.slice(0,4):[];
 function selectScope(next:"drop"|"all"){
   try{sessionStorage.removeItem("ub81-filters")}catch{}
   setScope(next);setCategory("All");setQuery("");setSort("curated");
   window.history.replaceState(window.history.state,"",next==="all"?"#collection":"#drop");
 }
 useEffect(()=>{
  function restore(){
    if(location.hash==="#drop")selectScope("drop");
    if(location.hash==="#collection"){
      setScope("all");
      try{
        const state=JSON.parse(sessionStorage.getItem("ub81-filters")??"null");
        if(state&&categories.includes(state.category)&&typeof state.q==="string"&&["curated","low","high"].includes(state.sort)){
          setCategory(state.category);setQuery(state.q.slice(0,120));setSort(state.sort);
        }
      }catch{}
      requestAnimationFrame(()=>document.getElementById("drop")?.scrollIntoView());
    }
  }
  function openDrop(e:globalThis.MouseEvent){
    if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    const link=e.target instanceof Element?e.target.closest("a"):null;
    if(link?.hash==="#drop"&&link.pathname===location.pathname&&location.hash==="#drop")selectScope("drop");
  }
  document.addEventListener("click",openDrop);
  restore();window.addEventListener("hashchange",restore);
  return ()=>{document.removeEventListener("click",openDrop);window.removeEventListener("hashchange",restore)};
 },[]);
 function rememberListing(){
  try {sessionStorage.setItem("ub81-filters",JSON.stringify({category,q:query,sort}));}catch{}
  if(all)window.history.replaceState(window.history.state,"","#collection");
 }
 return <StoreShell products={products.filter(p=>p.section!=="museum")}><main id="main" className="six-main ub-home-polish"><EarthOpening product={phase6Void}/><ReleaseAnnouncement/>
  <section id="drop" className="six-section ub81-list" data-view={all?"all":"drop"} aria-labelledby="collection-title">
 <div className="ub81-row"><h2 id="collection-title" className="ub-timeless-title">The Catalogue</h2><div className="release-note"><span>New catalogue dropping soon</span><CatalogueCountdown/></div></div></section><MuseumPortal count={(content.museumSlots??defaultMuseumSlots()).filter(slot=>slot.active&&products.some(p=>p.id===slot.productId&&(p.section==="museum"||Object.hasOwn(works,p.id)))).length}/><RecentlyViewed products={products.filter(p=>p.section!=="museum")}/><section id="about" className="six-section ub81-about" aria-labelledby="ub81-origin">
 <h2 id="ub81-origin">Made on Earth</h2><p>We design each collectible with a lifetime in mind. Wear it often. Care for it. Repair it when needed. Pass it on.</p>
 </section><ClientServices/></main></StoreShell>
}

function MuseumPortal({count}:{count:number}){
 useEffect(()=>{
   if(window.location.hash!=="#museum")return;
   const frame=requestAnimationFrame(()=>document.getElementById("museum")?.scrollIntoView({block:"start",behavior:"instant"}));
   return ()=>cancelAnimationFrame(frame);
 },[]);
 return (
   <section id="museum" className="earth-portal" aria-labelledby="earth-museum-name">
     <a href="/earth-museum/index.html" className="earth-museum-link">
       <h2 id="earth-museum-name">UNBLAK MUSEUM</h2>
     </a>
   </section>
 );
}
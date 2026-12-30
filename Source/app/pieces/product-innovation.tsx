"use client";
import {useEffect,useState} from "react";
import {money,type Product} from "../drop";
import {responsivePhoto} from "../responsive-photos";
import {pairPieces} from "../discovery-logic";
import "./product-innovation.css";

type Stock = {product_id:string;size:string;stock:number};
function useAvailability(enabled:boolean){
 const [rows,setRows]=useState<Stock[]>([]);
 const [status,setStatus]=useState<"idle"|"loading"|"ready"|"error">("idle");
 const [retry,setRetry]=useState(0);
 useEffect(()=>{if(!enabled)return;let active=true;const controller=new AbortController();setStatus("loading");setRows([]);
  fetch("/api/availability",{cache:"no-store",signal:controller.signal}).then(async r=>{if(!r.ok)throw Error();const d=await r.json() as {availability?:Stock[]};if(!Array.isArray(d?.availability))throw Error();return d.availability.filter((x:Stock)=>x&&typeof x.product_id==="string"&&typeof x.size==="string"&&Number.isFinite(x.stock));}).then(r=>{if(active){setRows(r);setStatus("ready");}}).catch(()=>{if(active)setStatus("error");});
  return()=>{active=false;controller.abort();};},[enabled,retry]);
 return {rows,status,refresh:()=>setRetry(x=>x+1)};
}
function AvailabilityNote({status,refresh}:{status:string;refresh:()=>void}){return <p className="ub73-note" role="status">{status==="ready"?"Stock checked for this session; availability can change.":status==="error"?"Stock could not be checked.":"Checking availability…"} {status==="ready"||status==="error"?<button type="button" className="ub73-text-button" onClick={refresh}>Refresh stock</button>:null}</p>}

export function XRay({product}:{product:Product}){
 const [open,setOpen]=useState(false);const [active,setActive]=useState(0);
 const photo=product.photos[active]??product.photos[0];
 return <details className="ub73-panel" id="product-xray" onToggle={e=>setOpen(e.currentTarget.open)}><summary><span className="ub73-index">01 / OBJECT STUDY</span><span>UNBLAK X-RAY</span><small>Explore the design, detail by detail.</small></summary>
 {open&&<div className="ub73-content"><div className="ub73-xray-grid"><figure className="ub73-image"><img src={photo.src} {...responsivePhoto(photo.src,"(max-width: 700px) 90vw, 500px")} alt={photo.alt} loading="lazy"/><span className="ub73-image-index" aria-hidden="true">{String(active+1).padStart(2,"0")} / {String(product.photos.length).padStart(2,"0")}</span><figcaption aria-live="polite"><strong>{photo.label}</strong><span>{photo.caption}</span></figcaption></figure><div className="ub73-markers" role="group" aria-label="Explore design detail photographs">{product.photos.map((p,i)=><button type="button" key={i} aria-pressed={active===i} onClick={()=>setActive(i)}><span>{String(i+1).padStart(2,"0")}</span>{p.label}<span aria-hidden="true">↗</span></button>)}</div></div><dl className="ub73-specs">{product.details.map((d,i)=><div key={i}><dt>{d.label}</dt><dd>{d.text}</dd></div>)}</dl><p className="ub73-note">Design study based on the existing catalogue photographs and design notes. Not a literal X-ray, verified manufacturing specification or hidden internal scan. {product.id==="socks"?"Cushioning is a design concept; material and performance testing are pending.":""}</p></div>}
 </details>;
}
export function FittingRoom({product}:{product:Product}){
 const [open,setOpen]=useState(false);const [usual,setUsual]=useState("");const [fit,setFit]=useState("regular");const {rows,status,refresh}=useAvailability(open);
 const stock=(s:string)=>rows.some(r=>r.product_id===product.id&&r.size===s&&r.stock>0);
 const ix=product.sizes.indexOf(usual);const isApparel=product.sizes.some(s=>/^(XS|S|M|L|XL|XXL|XXXL)$|^\d+ in$/.test(s));
 const comparison=ix<0?"":product.sizes[Math.max(0,Math.min(product.sizes.length-1,ix+(fit==="relaxed"?1:fit==="close"?-1:0)))];
 return <details className="ub73-panel six-piece-info" id="size-guide" onToggle={e=>setOpen(e.currentTarget.open)}><summary><span className="ub73-index">02 / PERSONAL FIT</span><span>The Fitting Room</span><small>Find the right starting point.</small></summary>
 {open&&<div className="ub73-content"><p>Available size labels for this design</p><div className="ub73-size-grid">{product.sizes.map(s=><div key={s}><strong>{s}</strong><small>{status==="ready"?stock(s)?"In stock":"Unavailable":"Not checked"}</small></div>)}</div><AvailabilityNote status={status} refresh={refresh}/>
 {product.sizes.length>1&&<div className="ub73-form"><label>Size label you normally wear<select id="ub73-usual" value={usual} onChange={e=>setUsual(e.target.value)}><option value="">Choose a familiar label</option>{product.sizes.map(s=><option key={s}>{s}</option>)}</select></label>{isApparel&&<label>Preferred fit<select id="ub73-fit" value={fit} onChange={e=>setFit(e.target.value)}><option value="regular">Regular</option><option value="relaxed">More room</option><option value="close">Closer fit</option></select></label>}</div>}
 {usual&&<div className="ub73-result" aria-live="polite"><strong>{isApparel?"Compare size labels":"Selected size label"}: {comparison}</strong><p>{isApparel?"This is only a label comparison based on your preference, not a size recommendation. Compare actual garment measurements before ordering.":"Confirm your usual size falls within the stated label. Actual fit is not guaranteed."}</p>{status==="ready"&&<p>{stock(comparison)?"Currently in stock.":"Currently unavailable."}</p>}</div>}
 <p className="ub73-note">Verified garment measurements, tolerances and fit trials are not yet available. No body measurements are collected or saved. {isApparel?"Compare the chest or waist, length and other relevant measurements of a garment you already own once the verified chart is published.":""}</p><a className="ub73-contact" href="/#contact">Ask Personal Assistance about your fit ↗</a></div>}
 </details>;
}
const moods:Record<string,string[]>={everyday:["Tees","Shirts","Jorts","Trousers","Socks"],statement:["Tracksuits","Accessories","Collectibles"],comfort:["Socks","Tees","Tracksuits"]};
export function Stylist({product,products}:{product:Product;products:Product[]}){
 const [open,setOpen]=useState(false);const [mood,setMood]=useState("everyday");const [budget,setBudget]=useState("any");const [onlyStock,setOnlyStock]=useState(true);const {rows,status,refresh}=useAvailability(open);
 const available=(p:Product)=>rows.some(r=>r.product_id===p.id&&p.sizes.includes(r.size)&&r.stock>0);
 const paired=pairPieces(product,products).map(p=>p.id);const ranked=products.filter(p=>p.id!==product.id&&moods[mood].includes(p.category)&&(budget==="any"||p.price<=Number(budget))).sort((a,b)=>Number(paired.includes(b.id))-Number(paired.includes(a.id))||a.price-b.price);
 const items=(onlyStock?(status==="ready"?ranked.filter(available):[]):ranked).slice(0,3);
 return <details className="ub73-panel ub73-stylist" id="the-stylist" onToggle={e=>setOpen(e.currentTarget.open)}><summary><span className="ub73-index">03 / CURATED FOR YOU</span><span>The Stylist</span><small>Build your own UNBLAK combination.</small></summary>{open&&<div className="ub73-content"><div className="ub73-form"><label>Choose a direction<select id="ub73-mood" value={mood} onChange={e=>setMood(e.target.value)}><option value="everyday">Everyday essentials</option><option value="statement">Statement pieces</option><option value="comfort">Comfort & layers</option></select></label><label>Maximum price per additional piece<select id="ub73-budget" value={budget} onChange={e=>setBudget(e.target.value)}><option value="any">Any price</option><option value="1500">₹1,500</option><option value="3000">₹3,000</option><option value="6000">₹6,000</option></select></label></div><label className="ub73-check"><input id="ub73-stock" type="checkbox" checked={onlyStock} onChange={e=>setOnlyStock(e.target.checked)}/> Show in-stock pieces only</label><AvailabilityNote status={status} refresh={refresh}/><p className="ub73-note">Editorial suggestions based on your selected style, price and stock, with compatible catalogue pairings prioritized. Not an AI stylist or a size guarantee.</p><div className="ub73-stylist-grid" aria-live="polite">{items.map(p=><a className="ub73-stylist-card" key={p.id} href={'/pieces/'+encodeURIComponent(p.id)}><img src={p.photos[0].src} {...responsivePhoto(p.photos[0].src,"(max-width: 700px) 45vw, 300px")} loading="lazy" alt={p.photos[0].alt}/><span>{p.name}</span><strong>{money(p.price)}</strong><small>{status==="ready"?(available(p)?"In stock":"Unavailable"):"Stock not checked"}</small></a>)}</div>{!items.length&&<p role="status">{onlyStock&&status!=="ready"?"Waiting for confirmed availability. You can turn off the stock filter to browse all matching designs.":"No matching pieces. Try another style, price range or stock filter."}</p>}</div>}</details>;
}

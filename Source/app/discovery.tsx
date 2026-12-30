"use client";
import {useEffect,useState} from "react";
import {responsivePhoto} from "./responsive-photos";
import {money,type Product} from "./drop";
import {recentIds,pairPieces} from "./discovery-logic";
const recentKey="unblak-recent",recentEvent="unblak-recent-change";
function readRecent(){try{return recentIds(JSON.parse(localStorage.getItem(recentKey)||"[]"))}catch{return []}}
export function rememberPiece(id:string){try{localStorage.setItem(recentKey,JSON.stringify(recentIds([id,...readRecent()])));window.dispatchEvent(new Event(recentEvent))}catch{}}
function SmallPieces({items}:{items:Product[]}){return <div className="six-discovery-small-grid">{items.map(p=><article key={p.id}><a className="ub7-small-link" href={`/pieces/${encodeURIComponent(p.id)}`}><img src={p.photos[0].src} {...responsivePhoto(p.photos[0].src,"(max-width: 600px) 44vw, 300px")} alt={p.photos[0].alt} loading="lazy" decoding="async"/><h3>{p.name}</h3><p>{money(p.price)}</p></a></article>)}</div>}
export function RecentlyViewed({products,currentId}:{products:Product[];currentId?:string}){
 const [ids,setIds]=useState<string[]>([]);
 useEffect(()=>{function sync(){setIds(readRecent())}sync();window.addEventListener(recentEvent,sync);window.addEventListener("storage",sync);return()=>{window.removeEventListener(recentEvent,sync);window.removeEventListener("storage",sync)}},[]);
 const items=ids.filter(id=>id!==currentId).flatMap(id=>products.filter(p=>p.id===id)).slice(0,4);
 if(!items.length)return null;
 return <section className="six-discovery-section" aria-label="Recently viewed"><header><div><h2>Recently viewed.</h2></div><button type="button" className="six-link" onClick={()=>{try{localStorage.removeItem(recentKey)}catch{}setIds([]);window.dispatchEvent(new Event(recentEvent))}}>Clear history</button></header><p className="six-muted">Stored on this device only.</p><SmallPieces items={items}/></section>
}
export function CompleteLook({product,products}:{product:Product;products:Product[]}){
 const items=pairPieces(product,products);if(!items.length)return null;
 return <section className="six-discovery-section" aria-label="Complete the look"><header><div><h2>Complete the look.</h2></div><a className="six-link" href="/#drop">All pieces ↗</a></header><p className="six-muted">Styling suggestions. Availability and size checked individually.</p><SmallPieces items={items}/></section>
}

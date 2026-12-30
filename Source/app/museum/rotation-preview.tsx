"use client";
import {useEffect,useRef,useState} from "react";
import {responsivePhoto} from "../responsive-photos";
import "./orbit-rotation.css";
const dimensions:Record<string,[number,number]> = {"tracksuit-01": [140, 267], "jorts": [174, 206], "signature-tee": [286, 328], "orbit": [320, 517]};
export function RotationPreview({id,name,count,museum=false,fallback}:{id:string;name:string;count:number;museum?:boolean;fallback?:string}){
 const [frame,setFrame]=useState(0),[hover,setHover]=useState(false),[requested,setRequested]=useState(!museum),[ready,setReady]=useState(false),[failed,setFailed]=useState(false),[touch,setTouch]=useState(false);
 const origin=useRef<{x:number;y:number}|null>(null),last=useRef(0),dragged=useRef(false),resetTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const native=dimensions[id]??[240,300]; const path=(n:number)=>`/img/museum-spin/${id}/${n}.webp`;
 useEffect(()=>{if(!requested||!count)return;let active=true;Promise.all(Array.from({length:count},(_,i)=>new Promise<boolean>(resolve=>{const img=new Image();img.onload=()=>resolve(true);img.onerror=()=>resolve(false);img.src=`/img/museum-spin/${id}/${i}.webp`;}))).then(results=>{if(active){setReady(results.every(Boolean));setFailed(results.some(x=>!x))}});return()=>{active=false}},[requested,id,count]);
 useEffect(()=>{if(museum||!hover||!ready||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;const timer=window.setInterval(()=>setFrame(n=>(n+1)%count),Math.round(3800/count));return()=>window.clearInterval(timer)},[hover,ready,count,museum]);
 useEffect(()=>()=>{if(resetTimer.current!==null)clearTimeout(resetTimer.current)},[]);
 function move(n:number){if(ready)setFrame(f=>(f+n+count)%count)}
 const spinning=ready&&!failed&&(!museum||hover||touch);const src=spinning?path(frame):fallback??path(0);
 return <div className={museum?"orbit-spin orbit-spin-museum":"orbit-spin orbit-spin-detail"}>
  <div className="orbit-spin-image" data-native={spinning} style={{"--spin-width":native[0]+"px","--spin-height":native[1]+"px"} as React.CSSProperties}
   onPointerEnter={e=>{if(museum&&e.pointerType==="mouse"){setRequested(true);setHover(true)}}}
   onPointerLeave={()=>{setHover(false);if(museum&&!origin.current){setFrame(0);setTouch(false)}}}
   onPointerDown={e=>{if(resetTimer.current!==null){clearTimeout(resetTimer.current);resetTimer.current=null}dragged.current=false;if(!museum||e.pointerType==="touch"){origin.current={x:e.clientX,y:e.clientY};last.current=e.clientX;setRequested(true);setHover(false)}}}
   onPointerMove={e=>{const o=origin.current;if(!o)return;const dx=e.clientX-o.x,dy=e.clientY-o.y;if(!dragged.current&&Math.abs(dx)>14&&Math.abs(dx)>Math.abs(dy)*1.3){dragged.current=true;setTouch(true);e.currentTarget.setPointerCapture(e.pointerId)}if(dragged.current&&Math.abs(e.clientX-last.current)>=24){move(e.clientX>last.current?1:-1);last.current=e.clientX}}}
   onPointerUp={()=>{origin.current=null; if(museum){if(resetTimer.current!==null)clearTimeout(resetTimer.current);resetTimer.current=setTimeout(()=>{setTouch(false);setFrame(0);resetTimer.current=null},600)}}} onPointerCancel={()=>{origin.current=null;dragged.current=false;setTouch(false);setFrame(0)}}
   onClickCapture={e=>{if(dragged.current){e.preventDefault();e.stopPropagation();dragged.current=false}}}>
   <img src={src} {...(!spinning?responsivePhoto(src,"(max-width: 600px) 90vw, 32vw"): {})} alt={`${name} — ${spinning?"multi-angle design preview":"product photograph"}`} draggable={false} loading="lazy" decoding="async"/>
  </div>
  {!museum&&<><p className="orbit-spin-note">Image-based design preview · {count} supplied views · Full-resolution photos above · Not a 3D model</p><div className="orbit-spin-controls"><button type="button" disabled={!ready} onClick={()=>move(-1)} aria-label="Previous rotation view">←</button><input type="range" min={0} max={count-1} value={frame} disabled={!ready} onChange={e=>{setFrame(Number(e.target.value))}} aria-label="Rotation view"/><button type="button" disabled={!ready} onClick={()=>move(1)} aria-label="Next rotation view">→</button></div><p className="orbit-spin-note" aria-live="off">View {frame+1} / {count} · Horizontal views only</p>{failed&&<p className="orbit-spin-note" role="status">Rotation unavailable. Original photographs remain available.</p>}</>}
 </div>
}

"use client";
import {useEffect,useRef,useState} from "react";
export default function SitewideHorizon(){
 const [motion,setMotion]=useState(false); const video=useRef<HTMLVideoElement>(null);
 useEffect(()=>{
  const q=window.matchMedia("(prefers-reduced-motion: reduce)");
  let timer:ReturnType<typeof setTimeout>|undefined;
  const start=()=>{if(!q.matches)setMotion(true)};
  const afterLoad=()=>{timer=setTimeout(start,350)};
  const cancel=()=>{window.removeEventListener("load",afterLoad);if(timer!==undefined)clearTimeout(timer)};
  const sync=()=>{cancel();if(q.matches){setMotion(false);return}
    // Keep the approved still visible immediately. On small screens, let initial content load before the ambient film competes for bandwidth.
    if(!window.matchMedia("(max-width: 760px)").matches){start();return}
    if(document.readyState==="complete")afterLoad();else window.addEventListener("load",afterLoad,{once:true});
  };
  sync();q.addEventListener("change",sync);return()=>{cancel();q.removeEventListener("change",sync)};
 },[]);
 useEffect(()=>{if(!motion)return;const sync=()=>{const v=video.current;if(!v)return;if(document.hidden)v.pause();else void v.play().catch(()=>{});};sync();document.addEventListener("visibilitychange",sync);return()=>document.removeEventListener("visibilitychange",sync)},[motion]);
 return <div className="unblak-approved-horizon" aria-hidden="true"><img src="/img/unblak-approved-horizon.webp" alt="" decoding="async"/>{motion&&<video ref={video} muted loop autoPlay playsInline preload="auto" src="/films/unblak-approved-grey-gas.mp4" onError={()=>setMotion(false)}/>}</div>;
}

"use client";
import {useEffect,useRef,useState,type ReactNode} from "react";
import "./atelier.css";
const groups=[
 [["overview","Overview"]],
 [["orders","Orders & shipping"],["queue","History"],["returns","Returns"],["commercial","Operations"]],
 [["leads","Enquiries"],["customers","Customers"],["feedback","Feedback"],["passports","Ownership"]],
 [["inventory","Inventory"]],
 [["content","Museum & website"],["services","Services"],["analytics","Insights"],["interest","Museum demand"],["activity","Activity"],["health","System & backups"]]
];
export function Workspace({initial,panels}:{initial:string,panels:Record<string,ReactNode>}){
 const [view,set]=useState(initial),desk=useRef<HTMLDivElement>(null);
 const group=groups.find(g=>g.some(([id])=>id===view))||groups[0];
 function select(id:string){
  set(id);history.replaceState(null,"",id==="overview"?"/admin/orders":"/admin/orders?view="+id);
  window.scrollTo(0,0);
  if(["overview","leads","feedback","interest","queue"].includes(id))window.dispatchEvent(new CustomEvent("studio-mode",{detail:id}));
 }
 useEffect(()=>{
  const host=desk.current!;
  if(!host.shadowRoot){
   const root=host.attachShadow({mode:"open"});
   root.innerHTML='<link rel="stylesheet" href="/studio/ui.css"><div data-owner="yes" class="inside"><div hidden><a id="back"></a><span id="section"></span><span id="title"></span></div><div role="status" id="notice">Loading activity…</div><div id="root"></div></div>';
   const script=document.createElement("script");script.src="/studio/app.js";root.append(script);
  }
  function follow(e:MouseEvent){
   const link=e.composedPath().find(el=>el instanceof HTMLAnchorElement) as HTMLAnchorElement|undefined;
   if(!link||link.origin!==location.origin||link.pathname!=="/admin/orders"||e.metaKey||e.ctrlKey||e.shiftKey)return;
   const id=new URL(link.href).searchParams.get("view")||"overview";
   if(groups.flat().some(([key])=>key===id)){e.preventDefault();select(id)}
  }
  function opened(e:Event){
   const id=(e as CustomEvent).detail;
   if(!groups.flat().some(([key])=>key===id))return;
   set(id);history.replaceState(null,"","/admin/orders?view="+id);window.scrollTo(0,0);
  }
  window.addEventListener("studio-open",opened);
  document.addEventListener("click",follow);
  return ()=>{window.removeEventListener("studio-open",opened);document.removeEventListener("click",follow)};
 },[]);
 function item([id,label]:string[],main=false){
  return <button key={id} aria-pressed={main?group[0][0]===id:view===id} onClick={()=>select(id)}>{main?({orders:"Orders",leads:"People",content:"Settings"} as Record<string,string>)[id]||label:label}</button>
 }
 return <section className="signature">
  <nav aria-label="Business areas">{groups.map(g=>item(g[0],true))}</nav>
  <div className="sig-title"><div><small>PRIVATE STUDIO   /   TEST MODE</small><h1>{view==="overview"?"Business overview":group.find(([id])=>id===view)?.[1]}</h1></div><button onClick={()=>location.reload()}>Refresh</button></div>
  {group.length>1&&<nav className="subnav" aria-label="Tools">{group.map(t=>item(t))}</nav>}
  <div id="signature-desk" ref={desk} hidden={!["overview","leads","feedback","interest","queue"].includes(view)}/>
  <div className="ub-content" key={view}>{panels[view]}</div>
 </section>
}

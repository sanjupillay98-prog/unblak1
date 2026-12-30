"use client";
import {useState} from "react";
import {OrbitRotation} from "./orbit-rotation";
import {ClothingRotation} from "./clothing-rotation";
export function MuseumAngles({id,name,fallback}:{id:string;name:string;fallback?:string}){
 const [open,setOpen]=useState(false);
 return <div className="ub77-angle"><button type="button" aria-expanded={open} aria-controls={`ub77-angle-${id}`} onClick={()=>setOpen(v=>!v)}>{open?"Close multi-angle study":"Open multi-angle study"}<span aria-hidden="true">{open?"−":"+"}</span></button><div id={`ub77-angle-${id}`} hidden={!open}>{open&&(id==="orbit"?<OrbitRotation fallback={fallback}/>:<ClothingRotation id={id} name={name} fallback={fallback}/>)}</div></div>;
}

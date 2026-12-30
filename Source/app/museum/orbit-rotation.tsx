"use client";
import {RotationPreview} from "./rotation-preview";
export function OrbitRotation({museum=false,fallback}:{museum?:boolean;fallback?:string}){return <RotationPreview id="orbit" name="Orbit 002" count={8} museum={museum} fallback={fallback}/>}

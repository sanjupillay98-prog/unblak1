"use client";
import {RotationPreview} from "./rotation-preview";
import {counts,hasClothingRotation} from "./clothing-rotation-data";
export function ClothingRotation({id,name,museum=false,fallback}:{id:string;name:string;museum?:boolean;fallback?:string}){return hasClothingRotation(id)?<RotationPreview key={id} id={id} name={name} count={counts[id]} museum={museum} fallback={fallback}/>:null}

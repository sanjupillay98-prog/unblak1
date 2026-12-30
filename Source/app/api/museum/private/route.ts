import {env} from "cloudflare:workers";
import {customerAccount,localCustomerAllowed} from "../../../customer-session";
export const dynamic="force-dynamic";
const reply=(data:object,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store","Vary":"Cookie"}});
export async function GET(req:Request){
 if(!localCustomerAllowed(req))return reply({message:"Private viewing is available in the local preview only."},403);
 try{if(!await customerAccount(req))return reply({message:"Sign in to enter Private Viewing."},401);
 const {DB}=env as unknown as {DB:D1Database};
 const preview=await DB.prepare("SELECT title,body,updated_at FROM museum_private_viewing WHERE id=1 AND published=1").first<{title:string;body:string;updated_at:string}>();
 return reply({preview:preview??null});}catch{return reply({message:"Private viewing is unavailable. Try again."},503)}
}

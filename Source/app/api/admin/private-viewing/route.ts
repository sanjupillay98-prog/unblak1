import {expectedOrigin} from "../../origin";
import {readAdminText} from "../bounded-text";
import {orderAccess,orderEnv} from "../../../admin/orders/access";
export const dynamic="force-dynamic";
const reply=(data:object,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store","Vary":"Cookie"}});
async function state(){return orderEnv.DB.prepare("SELECT title,body,published,revision,updated_at FROM museum_private_viewing WHERE id=1").first<{title:string;body:string;published:number;revision:number;updated_at:string}>()}
export async function GET(){if(await orderAccess()!=="owner")return reply({message:"Owner access required."},403);try{const row=await state();return row?reply(row):reply({message:"Apply the local museum migration."},503)}catch{return reply({message:"Private viewing unavailable."},503)}}
export async function POST(req:Request){
 if(await orderAccess()!=="owner")return reply({message:"Owner access required."},403);
 if(req.headers.get("origin")!==expectedOrigin(req)||req.headers.get("content-type")?.split(";")[0]!=="application/json")return reply({message:"Invalid request."},403);
 try{const bounded = await readAdminText(req,16000);
    if(bounded.ok===false)return reply({message:bounded.message},bounded.status);
    const raw=bounded.value;
    const d=JSON.parse(raw);
 if(!d||!Number.isSafeInteger(d.revision)||d.revision<0||!['publish','withdraw'].includes(d.action))return reply({message:"Invalid action or revision."},422);
 let result;
 if(d.action==='publish'){
 if(typeof d.title!=="string"||typeof d.body!=="string"||!d.title.trim()||d.title.length>120||!d.body.trim()||d.body.length>2400||/\b(?:2050|2070)\b/.test(d.title+' '+d.body))return reply({message:"Enter a valid preview title and text."},422);
 result=await orderEnv.DB.prepare("UPDATE museum_private_viewing SET title=?,body=?,published=1,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=1 AND revision=?").bind(d.title.trim(),d.body.trim(),d.revision).run();
 }else{result=await orderEnv.DB.prepare("UPDATE museum_private_viewing SET published=0,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=1 AND revision=?").bind(d.revision).run()}
 if(!result.meta.changes)return reply({message:"Preview changed. Reload before updating."},409);
 return reply(await state()??{});
 }catch{return reply({message:"Could not update Private Viewing."},503)}
}

import {orderAccess,orderEnv} from "../../../admin/orders/access";
export const dynamic="force-dynamic";
const reply=(data:object,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(request:Request){
 if(await orderAccess()!=="owner")return reply({message:"Owner access required."},403);
 const offset=Number(new URL(request.url).searchParams.get("offset")||0);
 if(!Number.isSafeInteger(offset)||offset<0||offset>100000)return reply({message:"Invalid page."},400);
 try{const rows=await orderEnv.DB.prepare("SELECT id,filename,content_type,size_bytes,created_at FROM product_images ORDER BY created_at DESC,id DESC LIMIT 51 OFFSET ?").bind(offset).all<{id:string;filename:string;content_type:string;size_bytes:number;created_at:string}>();return reply({images:rows.results.slice(0,50).map(r=>({...r,url:"/api/images/"+r.id})),next:rows.results.length>50?offset+50:null});}catch{return reply({message:"Media unavailable."},500)}
}

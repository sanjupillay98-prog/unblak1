import {works} from "../../../museum/works";
import {expectedOrigin} from "../../origin";
import {readAdminText} from "../bounded-text";
import {orderAccess,orderEnv} from "../../../admin/orders/access";
import {defaultContent,validateContent,uploadedImageId} from "../../../site-content";
import {getCatalogue} from "../../../catalogue";
export const dynamic="force-dynamic";
const reply=(data:object,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
async function get(){const row=await orderEnv.DB.prepare("SELECT draft,published,revision FROM site_content WHERE id=1").first<{draft:string;published:string;revision:number}>();return row?{draft:validateContent(JSON.parse(row.draft))??defaultContent,published:validateContent(JSON.parse(row.published))??defaultContent,revision:row.revision}:{draft:defaultContent,published:defaultContent,revision:0}}
export async function GET(){
 if(await orderAccess()!=="owner")return reply({message:"Owner access required."},403);
 try{const [state,history,catalogue]=await Promise.all([get(),orderEnv.DB.prepare("SELECT revision,draft,published,action,created_at FROM content_revisions ORDER BY revision DESC LIMIT 30").all<{revision:number;draft:string;published:string;action:string;created_at:string}>(),getCatalogue(true)]);return reply({...state,history:history.results.map(r=>({...r,draft:validateContent(JSON.parse(r.draft)),published:validateContent(JSON.parse(r.published))})),products:catalogue.map(e=>({id:e.product.id,name:e.product.name,active:e.active,section:e.product.section,photo:works[e.product.id]?.front??e.product.photos[0]?.src,exhibitPhoto:e.product.photos[Math.min(1,e.product.photos.length-1)]?.src}))});}
 catch{return reply({message:"Content unavailable. Check database migration."},503)}
}
export async function POST(req:Request){
 if(await orderAccess()!=="owner")return reply({message:"Owner access required."},403);
 if(req.headers.get("origin")!==expectedOrigin(req)||req.headers.get("content-type")?.split(";")[0]!=="application/json")return reply({message:"Invalid request."},403);
 try{const bounded = await readAdminText(req,12000);
    if(bounded.ok===false)return reply({message:bounded.message},bounded.status);
    const raw=bounded.value;
    const data=JSON.parse(raw);const content=validateContent(data?.content);if(!content||!["draft","publish"].includes(data.action)||!Number.isSafeInteger(data.revision)||data.revision<0)return reply({message:"Check the content fields."},422);
  if(content.museumSlots){
    const catalogue=await getCatalogue(true);
    for(const slot of content.museumSlots){
      if(slot.active&&slot.productId&&["first-light","last-light","orbit"].includes(slot.productId))return reply({message:"Choose an available museum exhibit."},422);
      if(slot.active&&slot.productId&&!catalogue.some(e=>e.active&&e.product.id===slot.productId&&(e.product.section==="museum"||Object.hasOwn(works,e.product.id))))
        return reply({message:"Choose an active museum piece or disable its position."},422);
    }
  }
  for(const src of [content.heroImage,content.materialImage,...(content.museumSlots??[]).map(slot=>slot.image)]){const id=src&&uploadedImageId(src);if(id&&!(await orderEnv.DB.prepare("SELECT id FROM product_images WHERE id=?").bind(id).first()))return reply({message:"An image is no longer available. Select another image."},422);}
  if(content.exhibitIds){const catalogue=await getCatalogue(true);if(content.exhibitIds.some(id=>!catalogue.some(e=>e.product.id===id)))return reply({message:"An exhibit no longer exists. Review your selection."},422);}
  const old=await get();if(old.revision!==data.revision)return reply({message:"Content changed. Reload before saving."},409);
  const revision=old.revision+1;const published=data.action==="publish"?content:old.published;
  const result=await orderEnv.DB.prepare("INSERT INTO site_content(id,draft,published,revision,last_action) VALUES(1,?,?,?,?) ON CONFLICT(id) DO UPDATE SET draft=excluded.draft,published=excluded.published,revision=excluded.revision,last_action=excluded.last_action,updated_at=CURRENT_TIMESTAMP WHERE site_content.revision=?").bind(JSON.stringify(content),JSON.stringify(published),revision,data.action,old.revision).run();if(!result.meta.changes)return reply({message:"Content changed. Reload before saving."},409);return reply({draft:content,published,revision});
 }catch{return reply({message:"Content could not be saved."},500)}
}

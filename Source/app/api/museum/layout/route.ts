import {works} from "../../../museum/works";
import { getProducts } from "../../../catalogue";
import { publishedContent } from "../../../site-content-server";
import { defaultMuseumSlots } from "../../../museum/circular-layout";

export const dynamic = "force-dynamic";

export async function GET() {
  const [catalogue, content] = await Promise.all([getProducts(), publishedContent()]);
  const products = catalogue.filter(p=>!["first-light","last-light","orbit"].includes(p.id)).filter(p => p.section === "museum" || Object.hasOwn(works,p.id)).map(p => ({
    display:works[p.id]??null, id:p.id, name:p.name, category:p.category, description:p.description,
    photos:p.photos.map(({src,label})=>({src,label}))
  }));
  return Response.json({products, slots:(content.museumSlots ?? defaultMuseumSlots()).map(s=>["first-light","last-light","orbit"].includes(s.productId)?{...s,productId:"",image:"",note:"",active:false}:s)}, {
    headers:{"Cache-Control":"private, no-store"}
  });
}

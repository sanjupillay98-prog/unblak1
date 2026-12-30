import {expectedOrigin} from "../../../origin";
import {readAdminText} from "../../bounded-text";
import { orderAccess, orderEnv } from "../../../../admin/orders/access";
export const dynamic = "force-dynamic";
const reply = (data: object, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
type Change = {product_id:string;size:string;stock:number;low_stock_threshold:number;expected_stock:number;expected_threshold:number};
const integer = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v>=0 && v<=100000;
export async function POST(request: Request) {
  if (await orderAccess() !== "owner") return reply({message:"Owner access required."},403);
  if (request.headers.get("origin") !== expectedOrigin(request) || request.headers.get("content-type")?.split(";")[0] !== "application/json") return reply({message:"Invalid request."},403);
  try {
    const bounded = await readAdminText(request,65536);
    if(bounded.ok===false)return reply({message:bounded.message},bounded.status);
    const raw=bounded.value;
    
    const body: unknown = JSON.parse(raw);
    if(!Array.isArray(body)||!body.length||body.length>100) return reply({message:"Select 1–100 changed variants."},422);
    const rows: Change[]=[]; const seen=new Set<string>();
    for(const value of body){
      if(!value || typeof value!=="object" || Array.isArray(value)) return reply({message:"Invalid inventory row."},422);
      const r=value as Record<string,unknown>;
      if(r.product_id!=="can"||typeof r.product_id!=="string"||!r.product_id||r.product_id.length>200||typeof r.size!=="string"||!r.size||r.size.length>100||!integer(r.stock)||!integer(r.low_stock_threshold)||!integer(r.expected_stock)||!integer(r.expected_threshold)) return reply({message:"Check product, size, stock and threshold values."},422);
      const key=JSON.stringify([r.product_id,r.size]);
      if(seen.has(key)) return reply({message:"Duplicate variant in batch."},422);
      seen.add(key); rows.push({product_id:r.product_id,size:r.size,stock:r.stock,low_stock_threshold:r.low_stock_threshold,expected_stock:r.expected_stock,expected_threshold:r.expected_threshold});
    }
    // All baseline and catalogue checks are part of the same atomic SQL statement.
    const result=await orderEnv.DB.prepare(`WITH changes AS (
      SELECT json_extract(value,'$.product_id') AS product_id,
             json_extract(value,'$.size') AS size,
             json_extract(value,'$.stock') AS stock,
             json_extract(value,'$.low_stock_threshold') AS threshold,
             json_extract(value,'$.expected_stock') AS expected_stock,
             json_extract(value,'$.expected_threshold') AS expected_threshold
      FROM json_each(?)
    )
    INSERT INTO inventory(product_id,size,stock,low_stock_threshold)
    SELECT c.product_id,c.size,c.stock,c.threshold FROM changes c
    WHERE NOT EXISTS (
      SELECT 1 FROM changes x LEFT JOIN inventory i ON i.product_id=x.product_id AND i.size=x.size
      WHERE COALESCE(i.stock,0)<>x.expected_stock OR COALESCE(i.low_stock_threshold,5)<>x.expected_threshold
        OR NOT EXISTS (SELECT 1 FROM product_catalogue p, json_each(p.product_json,'$.sizes') s WHERE p.id=x.product_id AND s.value=x.size)
    )
    ORDER BY (c.stock-c.expected_stock) ASC, c.product_id, c.size
    ON CONFLICT(product_id,size) DO UPDATE SET stock=excluded.stock,low_stock_threshold=excluded.low_stock_threshold,updated_at=CURRENT_TIMESTAMP`).bind(JSON.stringify(rows)).run();
    if(!result.success || result.meta.changes!==rows.length) return reply({message:"Inventory or catalogue changed. No batch changes applied. Refresh and prepare a new preview."},409);
    return reply({message:"Inventory batch saved.",updated:rows.length});
  } catch (error) {const message=String(error);if(message.includes("EDITION_LIMIT_EXCEEDED"))return reply({message:"Maximum 500 pieces per collectible across all sizes."},409);if(message.includes("MUSEUM_STOCK_NOT_ALLOWED"))return reply({message:"Museum exhibits cannot have commercial stock."},422);return reply({message:"Unable to save inventory batch. Refresh to verify current values before retrying."},500);}
}

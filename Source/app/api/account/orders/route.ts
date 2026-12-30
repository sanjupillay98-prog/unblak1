import {env} from "cloudflare:workers";
import {customerAccount,localCustomerAllowed} from "../../../customer-session";
export const dynamic="force-dynamic";
const DB=(env as unknown as {DB:D1Database}).DB;
function reply(data:object,status=200){return Response.json(data,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})}
export async function GET(req:Request){
 if(!localCustomerAllowed(req))return reply({message:"Local preview only."},403);
 try{const account=await customerAccount(req);if(!account)return reply({message:"Sign in to see your orders."},401);
 const orders=await DB.prepare("SELECT o.id,o.created_at,o.total,o.status,o.payment_status,o.tracking FROM customer_orders o JOIN customer_order_accounts a ON a.order_id=o.id WHERE a.account_id=? ORDER BY o.created_at DESC,o.id DESC LIMIT 50").bind(account.id).all<{id:string;created_at:string;total:number;status:string;payment_status:string;tracking:string|null}>();
 const items=await DB.prepare("SELECT i.order_id,i.product_name,i.size,i.quantity,i.unit_price FROM customer_order_items i JOIN customer_order_accounts a ON a.order_id=i.order_id WHERE a.account_id=? AND i.order_id IN (SELECT o.id FROM customer_orders o JOIN customer_order_accounts b ON b.order_id=o.id WHERE b.account_id=? ORDER BY o.created_at DESC,o.id DESC LIMIT 50) ORDER BY i.id").bind(account.id,account.id).all<{order_id:string;product_name:string;size:string;quantity:number;unit_price:number}>();
 return reply({username:account.username,orders:orders.results.map(o=>({...o,items:items.results.filter(i=>i.order_id===o.id)}))});
 }catch{return reply({message:"Order history is temporarily unavailable."},503)}
}

import {env} from "cloudflare:workers";
import type {Passport} from "./passport-types";
export const passportDB=(env as unknown as {DB:D1Database}).DB;
export const passportReply=(data:object,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}});
export const passportSelect=`SELECT p.serial,i.product_name,i.size,p.materials,p.care,p.collection,p.issued_at,CASE WHEN p.revoked_at IS NOT NULL THEN 'Revoked' WHEN o.status!='Delivered' OR o.payment_status!='Paid' THEN 'Inactive' ELSE 'Registered' END AS state`;
export const passportFrom=` FROM product_passports p JOIN customer_order_items i ON i.id=p.item_id JOIN customer_orders o ON o.id=i.order_id JOIN customer_order_accounts a ON a.order_id=o.id`;
export async function findPassport(serial:string){return passportDB.prepare(passportSelect+passportFrom+" WHERE p.serial=?").bind(serial).first<Passport>()}

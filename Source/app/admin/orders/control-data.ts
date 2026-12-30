import { orderAccess, orderEnv } from "./access";

export const controlQueries = {
 overview: `SELECT COUNT(*) AS orders, COALESCE(SUM(CASE WHEN status IN ('New','Packed') THEN 1 ELSE 0 END),0) AS pending, COALESCE(SUM(CASE WHEN status <> 'Cancelled' AND payment_status = 'Unpaid' THEN total ELSE 0 END),0) AS unpaid, COALESCE(SUM(CASE WHEN status <> 'Cancelled' AND payment_status = 'Paid' THEN total ELSE 0 END),0) AS paid, COALESCE(SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END),0) AS cancelled FROM customer_orders`,
 catalogue: `SELECT COUNT(*) AS products FROM product_catalogue WHERE active=1`,
 stock: `SELECT p.id AS product_id,json_extract(p.product_json,'$.name') AS name,j.value AS size,COALESCE(i.stock,0) AS stock,COALESCE(i.low_stock_threshold,5) AS threshold FROM product_catalogue p JOIN json_each(p.product_json,'$.sizes') j LEFT JOIN inventory i ON i.product_id=p.id AND i.size=j.value WHERE p.active=1 AND p.id='can' AND COALESCE(i.stock,0)<=COALESCE(i.low_stock_threshold,5) ORDER BY stock ASC,name,size`,
 daily: `SELECT date(created_at,'+330 minutes') AS day,COUNT(*) AS orders,COALESCE(SUM(CASE WHEN status <> 'Cancelled' THEN total ELSE 0 END),0) AS value FROM customer_orders WHERE date(created_at,'+330 minutes') >= date('now','+330 minutes','-29 days') GROUP BY day ORDER BY day`,
 top: `SELECT i.product_id,MAX(i.product_name) AS name,SUM(i.quantity) AS units,SUM(i.quantity*i.unit_price) AS value FROM customer_order_items i JOIN customer_orders o ON o.id=i.order_id WHERE o.status <> 'Cancelled' GROUP BY i.product_id ORDER BY units DESC,name LIMIT 15`,
 customers: `SELECT lower(trim(email)) AS email, COUNT(*) AS orders, MAX(created_at) AS last_order, COALESCE(SUM(CASE WHEN status <> 'Cancelled' THEN total ELSE 0 END),0) AS value FROM customer_orders WHERE trim(email) <> '' GROUP BY lower(trim(email)) ORDER BY last_order DESC LIMIT 200`,
 activity: `SELECT area,subject,detail,created_at FROM (SELECT area,subject,detail,created_at,id FROM control_audit UNION ALL SELECT 'Website','Content','Revision ' || revision || ': ' || action,created_at,id FROM content_audit) ORDER BY created_at DESC,id DESC LIMIT 100`
};
export type Overview={orders:number;pending:number;unpaid:number;paid:number;cancelled:number};
export type Stock={product_id:string;name:string;size:string;stock:number;threshold:number};
export type Day={day:string;orders:number;value:number};
export type Top={product_id:string;name:string;units:number;value:number};
export type Customer={email:string;orders:number;last_order:string;value:number};
export type Activity={area:string;subject:string;detail:string;created_at:string};
export async function loadControl(view:string){
 // Defence in depth: this module never reads owner data for an anonymous request.
 if(await orderAccess()!=="owner") return null;
 const db=orderEnv.DB;
 const all=async <T>(sql:string)=>(await db.prepare(sql).all<T>()).results;
 try{
   if(view==="overview"){
    const [overview,catalogue,stock,daily]=await Promise.all([db.prepare(controlQueries.overview).first<Overview>(),db.prepare(controlQueries.catalogue).first<{products:number}>(),all<Stock>(controlQueries.stock),all<Day>(controlQueries.daily)]);
    return {kind:"overview" as const,overview,catalogue,stock,daily};
   }
   if(view==="analytics")return {kind:"analytics" as const,daily:await all<Day>(controlQueries.daily),top:await all<Top>(controlQueries.top)};
   if(view==="customers")return {kind:"customers" as const,customers:await all<Customer>(controlQueries.customers)};
   if(view==="activity")return {kind:"activity" as const,activity:await all<Activity>(controlQueries.activity)};
 }catch{ return {kind:"error" as const}; }
 return null;
}

import {expectedOrigin} from "../origin";
import {readJsonObject} from "../request-json";
import { env } from "cloudflare:workers";
import { getProducts } from "../../catalogue";
import {customerAccount as account, customerToken as token, localCustomerAllowed as allowed} from "../../customer-session";
export const dynamic = "force-dynamic";
const cfg=env as unknown as {DB:D1Database;LOCAL_ADMIN_ENABLED?:string};
const cookieName="unblak_v82_customer";
const lifetime=7*86400;
const hex=(b:ArrayBuffer|Uint8Array)=>Array.from(b instanceof Uint8Array?b:new Uint8Array(b)).map(x=>x.toString(16).padStart(2,"0")).join("");
const bytes=(s:string)=>Uint8Array.from(s.match(/../g)??[],x=>parseInt(x,16));
const random=(n:number)=>hex(crypto.getRandomValues(new Uint8Array(n)));
const encoder=new TextEncoder();
async function digest(s:string){return hex(await crypto.subtle.digest("SHA-256",encoder.encode(s)))}
async function passwordHash(password:string,salt:string){
 const key=await crypto.subtle.importKey("raw",encoder.encode(password),"PBKDF2",false,["deriveBits"]);
 return hex(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:bytes(salt),iterations:100000},key,256));
}
function equal(a:string,b:string){if(a.length!==b.length)return false;let v=0;for(let i=0;i<a.length;i++)v|=a.charCodeAt(i)^b.charCodeAt(i);return v===0;}
function reply(data:object,status=200,cookie?:string){const headers:Record<string,string>={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};if(cookie!==undefined)headers["Set-Cookie"]=cookie;return Response.json(data,{status,headers})}
function cookie(req:Request,value:string,maxAge:number){return `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${new URL(req.url).protocol==="https:"?"; Secure":""}`}
async function state(a:{id:string;username:string}){const rows=await cfg.DB.prepare("SELECT product_id FROM customer_wardrobe WHERE account_id=? ORDER BY created_at DESC,product_id").bind(a.id).all<{product_id:string}>();return {username:a.username,ids:rows.results.map(r=>r.product_id)}}
async function startSession(req:Request,a:{id:string;username:string}){const t=random(32),old=token(req);const q=[cfg.DB.prepare("DELETE FROM customer_sessions WHERE expires_at<=?").bind(Date.now())];if(old)q.push(cfg.DB.prepare("DELETE FROM customer_sessions WHERE token_hash=?").bind(await digest(old)));q.push(cfg.DB.prepare("INSERT INTO customer_sessions(token_hash,account_id,expires_at) VALUES(?,?,?)").bind(await digest(t),a.id,Date.now()+lifetime*1000));await cfg.DB.batch(q);return reply(await state(a),200,cookie(req,t,lifetime));}
async function throttle(){const bucket=Math.floor(Date.now()/60000);const row=await cfg.DB.prepare("INSERT INTO customer_auth_throttle(bucket,attempts) VALUES(?,1) ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 RETURNING attempts").bind(bucket).first<{attempts:number}>();await cfg.DB.prepare("DELETE FROM customer_auth_throttle WHERE bucket<?").bind(bucket-2).run();return (row?.attempts??99)<=10;}
export async function GET(req:Request){if(!allowed(req))return reply({message:"Accounts are available only in the private local preview."},403);try{const a=await account(req);return reply(a?await state(a):{username:null,ids:[]})}catch{return reply({message:"Account service unavailable. Please try again."},503)}}
export async function POST(req:Request){
 if(!allowed(req)||req.headers.get("origin")!==expectedOrigin(req)||req.headers.get("content-type")?.split(";")[0]!=="application/json")return reply({message:"Request not allowed."},403);
 try{
 const parsed=await readJsonObject(req,12000);if(!parsed.ok)return reply({message:parsed.message},parsed.status);const d=parsed.value as {action?:unknown;username?:unknown;password?:unknown;id?:unknown;ids?:unknown;expectedUsername?:unknown};
 if(!d||typeof d!=="object"||Array.isArray(d))return reply({message:"Invalid request."},400);
 if(d.action==="register"||d.action==="login"){
  if(!await throttle())return reply({message:"Too many attempts. Try again in a minute."},429);
  const username=typeof d.username==="string"?d.username.trim().toLowerCase():"";
  const password=typeof d.password==="string"?d.password:"";
  if(!/^[a-z0-9_.-]{3,32}$/.test(username)||password.length<12||password.length>128)return reply({message:"Use a 3–32 character username and a 12–128 character password."},422);
  const existing=await cfg.DB.prepare("SELECT id,username,password_salt,password_hash FROM customer_accounts WHERE username=?").bind(username).first<{id:string;username:string;password_salt:string;password_hash:string}>();
  if(d.action==="register"){
   const salt=random(16),hash=await passwordHash(password,salt),id=crypto.randomUUID();
   const result=await cfg.DB.prepare("INSERT OR IGNORE INTO customer_accounts(id,username,password_salt,password_hash) VALUES(?,?,?,?)").bind(id,username,salt,hash).run();
   if(!result.meta.changes)return reply({message:"Unable to create account. Choose another username or sign in."},409);
   return startSession(req,{id,username});
  }
  const hash=await passwordHash(password,existing?.password_salt??"00000000000000000000000000000000");
  if(!existing||!equal(hash,existing.password_hash))return reply({message:"Incorrect username or password."},401);
  return startSession(req,existing);
 }
 if(d.action==="logout"){const t=token(req);if(t)await cfg.DB.prepare("DELETE FROM customer_sessions WHERE token_hash=?").bind(await digest(t)).run();return reply({username:null,ids:[]},200,cookie(req,"",0))}
 const a=await account(req);if(!a)return reply({message:"Sign in to manage your account wardrobe."},401);
 if(d.expectedUsername!==undefined&&d.expectedUsername!==a.username)return reply({message:"Your account changed. Refresh and try again."},409);
 if(d.action==="remove"&&typeof d.id==="string")await cfg.DB.prepare("DELETE FROM customer_wardrobe WHERE account_id=? AND product_id=?").bind(a.id,d.id).run();
 else if(d.action==="save"||d.action==="import"){
  const requested=d.action==="save"?[d.id]:d.ids;
  if(!Array.isArray(requested)||requested.length>100||requested.some(x=>typeof x!=="string"))return reply({message:"Invalid selection."},422);
  const active=new Set((await getProducts()).map(p=>p.id));const ids=Array.from(new Set(requested as string[])).filter(id=>active.has(id));
  if(ids.length)await cfg.DB.batch(ids.map(id=>cfg.DB.prepare("INSERT OR IGNORE INTO customer_wardrobe(account_id,product_id) VALUES(?,?)").bind(a.id,id)));
 }else return reply({message:"Unknown action."},400);
 return reply(await state(a));
 }catch{return reply({message:"Account request could not be completed. Please try again."},500)}
}

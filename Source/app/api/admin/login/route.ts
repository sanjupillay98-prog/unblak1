import {expectedOrigin} from "../../origin";
import { localAdminPassword, sessionSignature, safeEqual, orderEnv } from "../../../admin/orders/access";
const reply=(message:string,status:number,extra:Record<string,string>={})=>new Response(message,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff",...extra}});
export async function POST(request:Request){
 const password=localAdminPassword(request.headers.get("host"));
 if(!password || request.headers.get("origin")!==expectedOrigin(request))return reply("Local login unavailable or invalid request",403);
 if(request.headers.get("content-type")?.split(";")[0]!=="application/x-www-form-urlencoded")return reply("Invalid form",415);
 try{
  const reader=request.body?.getReader(); if(!reader)return reply("Invalid form",400);
  const decoder=new TextDecoder();let body="",size=0;
  while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>4096){await reader.cancel();return reply("Form too large",413)}body+=decoder.decode(value,{stream:true})}body+=decoder.decode();
  const entered=new URLSearchParams(body).get("password");const now=Date.now(),windowMs=900000;
  const row=await orderEnv.DB.prepare("INSERT INTO local_admin_login_limit(id,started_at,attempts) VALUES(1,?,1) ON CONFLICT(id) DO UPDATE SET attempts=CASE WHEN started_at<=? THEN 1 ELSE MIN(attempts+1,9) END,started_at=CASE WHEN started_at<=? THEN excluded.started_at ELSE started_at END RETURNING attempts,started_at").bind(now,now-windowMs,now-windowMs).first<{attempts:number;started_at:number}>();
  if(!row || row.attempts>8)return reply("Too many attempts. Try again after the 15 minute window.",429,{"Retry-After":String(Math.max(1,Math.ceil(((row?.started_at??now)+windowMs-now)/1000)))});
  if(!entered||!safeEqual(entered,password))return reply("Incorrect password",401);
  const token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");
  const hash=await sessionSignature(password,token);
  // Rotate every local admin session on a successful login; the solo owner uses one active session.
  await orderEnv.DB.batch([orderEnv.DB.prepare("DELETE FROM local_admin_sessions"),orderEnv.DB.prepare("INSERT INTO local_admin_sessions(token_hash,expires_at) VALUES(?,?)").bind(hash,now+28800000)]);
  return new Response(null,{status:303,headers:{Location:"/admin/orders","Set-Cookie":`unblak_v82_admin=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800${new URL(request.url).protocol==="https:"?"; Secure":""}`,"Cache-Control":"no-store"}});
 }catch{return reply("Login service unavailable. Check the local database migration.",503)}
}

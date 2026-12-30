import {env} from "cloudflare:workers";
export const dynamic="force-dynamic";
export async function GET(){try{const {DB}=env as unknown as {DB:D1Database};const release=await DB.prepare("SELECT title,body,release_at FROM release_announcements WHERE id=1 AND enabled=1 AND release_at<=?").bind(Date.now()).first();return Response.json({release:release??null},{headers:{"Cache-Control":"no-store"}})}catch{return Response.json({message:"Release information unavailable."},{status:503,headers:{"Cache-Control":"no-store"}})}}

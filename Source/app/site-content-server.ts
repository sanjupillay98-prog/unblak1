import {env} from "cloudflare:workers";
import {defaultContent,validateContent} from "./site-content";
export async function publishedContent(){try{const {DB}=env as unknown as {DB:D1Database};const row=await DB.prepare("SELECT published FROM site_content WHERE id=1").first<{published:string}>();return row?validateContent(JSON.parse(row.published))??defaultContent:defaultContent}catch{return defaultContent}}

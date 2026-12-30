import {env} from "cloudflare:workers";
const cfg=env as unknown as {DB:D1Database;LOCAL_ADMIN_ENABLED?:string};
export const customerCookie="unblak_v82_customer";
export function localCustomerAllowed(req:Request){return cfg.LOCAL_ADMIN_ENABLED==="true"&&/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(req.headers.get("host")??"")&&["localhost","127.0.0.1"].includes(new URL(req.url).hostname)}
export function customerToken(req:Request){const t=(req.headers.get("cookie")??"").split(";").map(s=>s.trim()).find(s=>s.startsWith(customerCookie+"="))?.slice(customerCookie.length+1)??"";return /^[a-f0-9]{64}$/.test(t)?t:null}
export async function customerAccount(req:Request){if(!localCustomerAllowed(req))return null;const t=customerToken(req);if(!t)return null;const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t))),v=>v.toString(16).padStart(2,"0")).join("");return cfg.DB.prepare("SELECT a.id,a.username FROM customer_sessions s JOIN customer_accounts a ON a.id=s.account_id WHERE s.token_hash=? AND s.expires_at>?").bind(hash,Date.now()).first<{id:string;username:string}>()}

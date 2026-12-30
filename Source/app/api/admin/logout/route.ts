import {expectedOrigin} from "../../origin";
import { localAdminPassword, sessionSignature, orderEnv } from "../../../admin/orders/access";
export async function POST(request:Request){
 const password=localAdminPassword(request.headers.get("host"));
 if(!password||request.headers.get("origin")!==expectedOrigin(request))return new Response("Invalid request",{status:403,headers:{"Cache-Control":"no-store"}});
 const token=(request.headers.get("cookie")??"").match(/(?:^|;\s*)unblak_v82_admin=([a-f0-9]{64})(?=;|$)/)?.[1];
 try{if(token)await orderEnv.DB.prepare("DELETE FROM local_admin_sessions WHERE token_hash=?").bind(await sessionSignature(password,token)).run();}
 catch{return new Response("Logout could not be completed. Try again.",{status:503,headers:{"Cache-Control":"no-store"}})}
 return new Response(null,{status:303,headers:{Location:"/admin/orders","Set-Cookie":"unblak_v82_admin=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0","Cache-Control":"no-store"}});
}

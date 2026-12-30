import {customerAccount,localCustomerAllowed} from "../../../customer-session";
import {passportDB,passportReply,passportSelect,passportFrom} from "../../../passport-server";
import type {Passport} from "../../../passport-types";
export const dynamic="force-dynamic";
export async function GET(req:Request){if(!localCustomerAllowed(req))return passportReply({message:"Local preview only."},403);try{const a=await customerAccount(req);if(!a)return passportReply({message:"Sign in first."},401);const r=await passportDB.prepare(passportSelect+passportFrom+" WHERE a.account_id=? ORDER BY p.issued_at DESC,p.serial LIMIT 200").bind(a.id).all<Passport>();return passportReply({username:a.username,passports:r.results})}catch{return passportReply({message:"Unable to load your vault."},503)}}

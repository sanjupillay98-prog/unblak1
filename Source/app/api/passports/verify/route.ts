import {localCustomerAllowed} from "../../../customer-session";
import {findPassport,passportReply} from "../../../passport-server";
import {serialPattern} from "../../../passport-types";
export const dynamic="force-dynamic";
export async function GET(req:Request){if(!localCustomerAllowed(req))return passportReply({message:"Local preview only."},403);const serial=(new URL(req.url).searchParams.get("serial")??"").trim().toUpperCase();if(!serialPattern.test(serial))return passportReply({message:"Enter a complete UNBLAK serial."},422);try{const p=await findPassport(serial);if(!p)return passportReply({message:"No matching registry entry."},404);return passportReply({passport:p})}catch{return passportReply({message:"Verification unavailable."},503)}}

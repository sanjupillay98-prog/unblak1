import {getProducts} from "../catalogue";
import {StoreShell} from "../store-shell";
import {VerifyPanel} from "./panel";
import "../account/account.css";
export const dynamic="force-dynamic";
export default async function VerifyPage({searchParams}:{searchParams:Promise<{serial?:string|string[]}>}){const q=await searchParams;return <StoreShell products={await getProducts()}><VerifyPanel initial={typeof q.serial==="string"?q.serial.slice(0,40):""}/></StoreShell>}

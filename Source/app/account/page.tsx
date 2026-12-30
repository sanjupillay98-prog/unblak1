import {getProducts} from "../catalogue";
import {StoreShell} from "../store-shell";
import {AccountPanel} from "./panel";
import "./account.css";
export const dynamic="force-dynamic";
export default async function AccountPage(){const products=await getProducts();return <StoreShell products={products}><AccountPanel products={products}/></StoreShell>}

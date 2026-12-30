import {getProducts} from "../../catalogue";
import {StoreShell} from "../../store-shell";
import PrivateViewing from "./panel";
export const dynamic="force-dynamic";
export default async function Page(){return <StoreShell products={await getProducts()}><main id="main" className="six-main six-museum-page"><section className="six-section"><a href="/museum" className="six-link">← Museum</a><p className="six-kicker">UNBLAK / MEMBERS</p><h1>Private Viewing.</h1><PrivateViewing/></section></main></StoreShell>}

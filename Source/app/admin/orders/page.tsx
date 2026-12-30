import {Workspace} from "./workspace";
import { CommercialView } from "./commercial-view";
import { SystemHealth } from "./system-health";
import { ReturnsAdmin } from "./returns-panel";
import { AdvancedAnalytics } from "./advanced-analytics";
import { ServicesAdmin } from "./services-panel";
import { PassportPanel } from "./passport-panel";
import { headers } from "next/headers";
import {
  chatGPTSignInPath,
  chatGPTSignOutPath
} from "../../chatgpt-auth";
import { ContentPanel } from "./content-panel";
import { orderAccess } from "./access";
import { ControlView } from "./control-view";
import "./control.css";
import { CustomerOrdersPanel } from "./customer-panel";
import { InventoryPanel } from "./inventory-panel";


export const dynamic = "force-dynamic";

const sections = [
  { id: "overview", name: "Overview", icon: "01" },
  { id: "feedback", name: "Feedback", icon: "00" },
  { id: "interest", name: "Museum demand", icon: "00" },
  { id: "queue", name: "Order history", icon: "00" },
  { id: "leads", name: "Enquiries", icon: "00" },
  { id: "orders", name: "Orders", icon: "02" },

  { id: "inventory", name: "Inventory", icon: "04" },
  { id: "content", name: "Website editor", icon: "05" },
  { id: "customers", name: "Customers", icon: "06" },
  { id: "analytics", name: "Analytics", icon: "07" },
  { id: "activity", name: "Activity history", icon: "08" },
  { id: "passports", name: "Ownership registry", icon: "09" },
  { id: "services", name: "Customer services & releases", icon: "10" },
  { id: "returns", name: "Returns & cancellations", icon: "11" },
  { id: "health", name: "System health & recovery", icon: "12" },
  { id: "commercial", name: "Commercial operations", icon: "13" }
];

export default async function OrdersPage({
  searchParams
}: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const access = await orderAccess();
  const host = (await headers()).get("host") ?? "";
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host);

  const query = await searchParams;
  const active =
    sections.find(s => s.id === query.view) ?? sections[0];

  return (
    <main className="wrap orders-page ub-admin">
      <header className="orders-mast">
        <a className="wordmark" href="/">UNBLAK</a>

        {access === "owner" ? (
          local ? (
            <form action="/api/admin/logout" method="post">
              <button className="button" type="submit">
                Sign out
              </button>
            </form>
          ) : (
            <a href={chatGPTSignOutPath("/admin/orders")}>
              Sign out
            </a>
          )
        ) : (
          <a href="/">Visit store</a>
        )}
      </header>

      {access === "owner" ? (
        <>
          <Workspace initial={active.id} panels={{
            overview:<ControlView view="overview"/>, customers:<ControlView view="customers"/>,
            analytics:<><ControlView view="analytics"/><AdvancedAnalytics/></>,
            activity:<ControlView view="activity"/>, orders:<CustomerOrdersPanel/>,
            inventory:<InventoryPanel/>, content:<ContentPanel/>,
            passports:<PassportPanel/>, services:<ServicesAdmin/>, returns:<ReturnsAdmin/>,
            health:<SystemHealth/>, commercial:<CommercialView/>
          }}/>
        </>
      ) : (
        <section className="orders-login">
          <div>
            <p className="micro accent">Owner access</p>
            <h1>Owner sign-in</h1>

            {local ? (
              <form action="/api/admin/login" method="post">
                <p>Enter your private owner password.</p>
                <p className="six-muted">For Windows, use the temporary password shown in CMD. For a private server, use the owner credential set during installation.</p>
                <label htmlFor="preview-password">Admin password</label>
                <input
                  type="password"
                  name="password" id="preview-password"
                  placeholder="Admin password"
                  autoComplete="off"
                  required
                  style={{
                    width: "100%",
                    padding: "15px",
                    marginBottom: "15px"
                  }}
                />

                <button
                  className="button primary"
                  type="submit"
                >
                  Sign in
                </button>
              </form>
            ) : (
              <a
                className="button primary"
                href={
                  access === "forbidden"
                    ? chatGPTSignOutPath("/admin/orders")
                    : chatGPTSignInPath("/admin/orders")
                }
              >
                {access === "forbidden"
                  ? "Sign out"
                  : "Sign in with ChatGPT"}
              </a>
            )}
          </div>

          <img
            src="/img/phase6/can/new-wordmark-front.webp"
            alt="UNBLAK VOID T-shirt tin"
          />
        </section>
      )}
    </main>
  );
}
"use client";

import { useEffect, useState, useRef } from "react";
import { money } from "../../drop";
import {downloadText} from "./commercial-files";

type Status =
  | "New"
  | "Packed"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

type Order = {
  id: string;
  created_at: string;
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  total: number;
  payment_status: string;
  status: Status;
  tracking: string | null;
};

type Item = {
  id: number;
  order_id: string;
  product_name: string;
  size: string;
  quantity: number;
  unit_price: number;
};

const statuses = [
  "All",
  "New",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled"
] as const;

export function CustomerOrdersPanel() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [filter, setFilter] =
    useState<(typeof statuses)[number]>("All");

  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [documentNotice,setDocumentNotice]=useState("");

  const [page,setPage]=useState(1);
  const [counts,setCounts]=useState<Record<string,number>>({});
  const [total,setTotal]=useState(0);
  const [pageSize,setPageSize]=useState(50);
  const [reload,setReload]=useState(0);
  const [saving,setSaving]=useState(false);
  const revision=useRef(0);
  function refresh(){ setReload(n=>n+1); }
  useEffect(()=>{
    const controller=new AbortController();
    const request=++revision.current;
    setBusy(true);setLoaded(false);setError("");
    const timer=setTimeout(async()=>{
      try {
        const params=new URLSearchParams({q:search.trim(),status:filter,page:String(page)});
        const response=await fetch("/api/admin/customer-orders?"+params,{
          cache:"no-store",signal:controller.signal
        });
        const data=await response.json() as {orders:Order[];items:Item[];pageSize:number;counts:Record<string,number>;total:number;message?:string};
        if(!response.ok)throw new Error(data.message||"Unable to load orders.");
        if(request!==revision.current)return;
        const last=Math.max(1,Math.ceil(data.total/data.pageSize));
        if(page>last){setPage(last);return;}
        setOrders(data.orders);setItems(data.items);setPageSize(data.pageSize);
        setCounts(data.counts);setTotal(data.total);setLoaded(true);
      }catch(err){
        if(!controller.signal.aborted)setError(err instanceof Error?err.message:"Unable to load orders.");
      }finally{if(!controller.signal.aborted)setBusy(false);}
    },search.trim()?220:0);
    return ()=>{controller.abort();clearTimeout(timer);};
  },[search,filter,page,reload]);

  async function update(
    id: string,
    status: Status,
    tracking = ""
  ) {
    if (busy || saving) return;

    if (
      status === "Cancelled" &&
      !window.confirm("Cancel this order?")
    ) return;

    setSaving(true);
    setError("");

    try {
      const response = await fetch(
        "/api/admin/customer-orders",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            id,
            status,
            tracking
          })
        }
      );

      const data = await response.json() as { message?: string };

      if (!response.ok) {
        throw new Error(data.message || "Update failed.");
      }

      refresh();

    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Update failed."
      );
    } finally {
      setSaving(false);
    }
  }

  const visible = loaded ? orders : [];
  const pages=Math.max(1,Math.ceil(total/pageSize));
  const orderValue = orders
    .filter(order => order.status !== "Cancelled")
    .reduce((sum, order) => sum + order.total, 0);

  return (
    <section className="orders-card">
      <div className="queue-heading">
        <h2>Customer Orders</h2>

        <button
          className="refresh-orders"
          disabled={busy||saving}
          onClick={() => void refresh()}
        >
          Refresh
        </button>
      </div>

      <p>Local customer checkout - test mode</p>
      <p>Search all test orders. Fulfilment statuses are for this private preview only.</p>
      <p role="status">{documentNotice}</p>

      <div className="orders-layout">
        <div className="orders-card">
          <p>Matching orders</p>
          <h2>{loaded?total:"…"}</h2>
        </div>

        <div className="orders-card">
          <p>Page value · excludes cancellations</p>
          <h2>{loaded?money(orderValue):"…"}</h2>
        </div>
      </div>

      <div className="contact-form">
        <input
          aria-label="Search customer orders"
          placeholder="Search name, email, phone or order ID"
          value={search}
          maxLength={180} disabled={saving}
          onChange={event => {setPage(1);setSearch(event.target.value)}}
        />
      </div>

      <div className="filters">
        {statuses.map(status => (
          <button
            key={status}
            aria-pressed={filter === status}
            disabled={saving} onClick={() => {setPage(1);setFilter(status)}}
          >
            {status}{" "}
            <span>
              {loaded?(counts[status]??0):"…"}</span>
          </button>
        ))}
      </div>

      {(busy||saving) && <p role="status">Processing...</p>}
      {loaded && pages>1 && <nav className="ub81-pager" aria-label="Customer orders">
        <button type="button" className="refresh-orders" disabled={saving||busy||page<=1} onClick={()=>setPage(n=>n-1)}>Previous</button>
        <span aria-live="polite">Page {page} of {pages}</span>
        <button type="button" className="refresh-orders" disabled={saving||busy||page>=pages} onClick={()=>setPage(n=>n+1)}>Next</button>
      </nav>}

      {loaded && !visible.length && (
        <p>No matching customer orders.</p>
      )}

      {visible.map(order => (
        <details
          key={order.id}
          className="orders-entry"
        >
          <summary>
            <span className="row-item">
              <strong>{order.customer_name}</strong>
              <small>
                {order.status} / {order.payment_status}
              </small>
            </span>

            <strong>{money(order.total)}</strong>
          </summary>

          <p className="orders-number">
            Order ID: {order.id}
          </p>

          <p>Created: {order.created_at} UTC</p>

          <h3>Customer details</h3>
          <p>Name: {order.customer_name}</p>
          <p>Email: {order.email}</p>
          <p>Phone: {order.phone}</p>

          <h3>Delivery address</h3>
          <p>{order.address}</p>
          <p>
            {order.city}, {order.state} - {order.pincode}
          </p>
          <p>{order.country}</p>

          <h3>Purchased products</h3>

          {items
            .filter(item => item.order_id === order.id)
            .map(item => (
              <div key={item.id}>
                <strong>{item.product_name}</strong>
                <p>
                  Size: {item.size} / Quantity: {item.quantity}
                </p>
                <p>
                  {money(item.unit_price * item.quantity)}
                </p>
              </div>
            ))}

          <h3>Total: {money(order.total)}</h3>
          <p>Payment: {order.payment_status}</p>
          <p>Order status: {order.status}</p>
          <button type="button" className="button secondary" onClick={()=>{try{const lines=items.filter(i=>i.order_id===order.id);const clean=(v:string)=>v.replace(/[\r\n]+/g," ");const content=["UNBLAK / PRIVATE TEST PACKING DRAFT","NOT A SHIPPING LABEL OR TAX INVOICE. DO NOT DISPATCH.","Order: "+clean(order.id),"Status: "+clean(order.status),"Recorded payment: "+clean(order.payment_status),"Recipient: "+clean(order.customer_name),"Address: "+clean(order.address),clean(order.city)+", "+clean(order.state)+" "+clean(order.pincode),clean(order.country),"Phone: "+clean(order.phone),"",...lines.map(i=>`${i.quantity} × ${clean(i.product_name)} / ${clean(i.size)} / ${money(i.unit_price*i.quantity)}`),"", "Recorded subtotal: "+money(order.total),"No tax or freight calculation; no carrier booking; keep private."].join("\n");downloadText(`UNBLAK-TEST-packing-${order.id}.txt`,content);setDocumentNotice("Private test packing draft download requested.")}catch{setDocumentNotice("Could not prepare packing draft.")}}}>Download test packing draft</button>
          <p className="ctl-note">Contains private customer details. Not a courier label or invoice. Do not ship.</p>

          {order.tracking && (
            <p>Tracking: {order.tracking}</p>
          )}

          {order.status === "New" && (
            <button
              className="button secondary"
              disabled={busy||saving}
              onClick={() =>
                void update(order.id, "Packed")
              }
            >
              Mark as packed
            </button>
          )}

          {order.status === "Packed" && (
            <form
              className="contact-form"
              onSubmit={event => {
                event.preventDefault();

                const form = new FormData(
                  event.currentTarget
                );

                void update(
                  order.id,
                  "Shipped",
                  String(form.get("tracking") || "")
                );
              }}
            >
              <label>
                Tracking number
                <input
                  name="tracking"
                  maxLength={80}
                  required
                />
              </label>

              <button
                className="button secondary"
                disabled={busy||saving}
              >
                Mark as shipped
              </button>
            </form>
          )}

          {order.status === "Shipped" && (
            <button
              className="button secondary"
              disabled={busy||saving}
              onClick={() =>
                void update(order.id, "Delivered")
              }
            >
              Mark as delivered
            </button>
          )}

          {(order.status === "New" ||
            order.status === "Packed") && (
            <button
              className="button secondary"
              disabled={busy||saving}
              onClick={() =>
                void update(order.id, "Cancelled")
              }
            >
              Cancel order
            </button>
          )}
        </details>
      ))}

      {error && (
        <p className="feedback error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
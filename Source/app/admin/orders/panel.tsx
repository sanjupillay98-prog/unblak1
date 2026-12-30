"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { type Product, money } from "../../drop";

type Option = Pick<Product,"id"|"name"|"sizes"|"price">;
type Status = "New" | "Packed" | "Shipped";
type Order = { id: string; product: string; size: string; quantity: number; total: number; status: Status; tracking: string | null };
type Interest = { product_id: string; preferred_size: string; count: number };
const statuses: Status[] = ["New", "Packed", "Shipped"];

async function ordersRequest(body?: object) {
  const response = await fetch("/api/admin/orders", body ? {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  } : { cache: "no-store" });
  const result = await response.json() as { orders?: Order[]; products?: Option[]; interest?: Interest[]; id?: string; message?: string };
  if (!response.ok) throw new Error(result.message ?? "Orders are unavailable.");
  return result;
}

export function OrdersPanel() {
  const [interest, setInterest] = useState<Interest[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState<Status>("New");
  const [products, setProducts] = useState<Option[]>([]);
  const [selection, setSelection] = useState("");
  const product = products.find(item => item.id === selection && item.sizes.length) ?? products.find(item => item.sizes.length);
  const [created, setCreated] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const queue = useRef<HTMLElement>(null);
  const attempt = useRef("");

  async function refresh() {
    const result = await ordersRequest();
    setProducts(result.products ?? []);
    setOrders(result.orders ?? []);
    setInterest(result.interest ?? []);
    setLoaded(true);
  }

  useEffect(() => {
    void refresh().catch(() => setError("Orders could not load. Select Refresh to try again."));
  }, []);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Orders are unavailable.");
    } finally {
      setBusy(false);
    }
  }

  function checkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!product || busy) return;
    const form = new FormData(event.currentTarget);
    attempt.current ||= `TEST-${crypto.randomUUID()}`;
    void run(async () => {
      const result = await ordersRequest({ action: "create", id: attempt.current, product: product.id, size: form.get("size"), quantity: Number(form.get("quantity")) });
      setCreated(result.id ?? "");
      attempt.current = "";
      await refresh();
    });
  }

  const visible = orders.filter(order => order.status === status);

  return (
    <>
      <div className="orders-layout">
      <section ref={queue} tabIndex={-1} className="orders-card order-queue" aria-label="Order queue">
        <div className="queue-heading"><h2>Order queue</h2><button className="refresh-orders" disabled={busy} onClick={() => void run(refresh)}>Refresh</button></div>
        <p className="queue-caption">Latest 100 test orders</p>
        <div className="filters" aria-label="Order status">
          {statuses.map(value => <button key={value} aria-pressed={status === value} onClick={() => setStatus(value)}>{value} <span>{loaded ? orders.filter(order => order.status === value).length : "–"}</span></button>)}

        </div>
        {!loaded && !error && <p role="status" className="queue-empty">Loading orders…</p>}
        {loaded && !visible.length && <p className="queue-empty">No {status.toLowerCase()} orders in this queue.</p>}
        {visible.map(order => (
          <details key={order.id} className="orders-entry">
            <summary><span className="row-item"><strong>{order.product}</strong><small>Size {order.size} · Qty {order.quantity}</small></span><strong>{money(order.total)}</strong></summary>
            <p className="orders-number">Order ID · {order.id}</p>
            <p>Sample customer · Sample delivery address</p>
            {order.tracking && <p>Tracking number {order.tracking}</p>}
            {order.status !== "Shipped" && <form className="contact-form" onSubmit={event => {
              event.preventDefault();
              const tracking = new FormData(event.currentTarget).get("tracking");
              const next = order.status === "New" ? "Packed" : "Shipped";
              void run(async () => {
                await ordersRequest({ action: "advance", id: order.id, status: next, tracking });
                await refresh();
                setStatus(next);
              });
            }}>
              {order.status === "Packed" && <label>Tracking number<input name="tracking" required maxLength={80} /></label>}
              <button className="button secondary" disabled={busy}>{order.status === "New" ? "Mark as packed" : "Mark as shipped"}</button>
            </form>}
          </details>
        ))}
      </section>
      <aside className="orders-card sample-order">
        <h2>Test checkout</h2>
        <p>Create a sample order to try the fulfilment process.</p>
        {product ? <form className="contact-form" onSubmit={checkout} onChange={() => { attempt.current = ""; }}>
          <fieldset disabled={busy}>
            <label>Product<select value={product.id} onChange={event => setSelection(event.target.value)}>
              {products.filter(item => item.sizes.length > 0).map(item => <option key={item.id} value={item.id}>{item.name} · {money(item.price)}</option>)}
            </select></label>
            <label>Size<select key={product.id} name="size">{product.sizes.map(size => <option key={size}>{size}</option>)}</select></label>
            <label>Quantity<input type="number" name="quantity" min={1} max={9} defaultValue={1} required /></label>
            <button className="button primary">Place test order</button>
          </fieldset>
        </form> : loaded && <p>No sizes available for testing.</p>}
        {created && <div role="status"><strong>Order received</strong><p className="orders-number">{created}</p>
          <button className="button secondary" disabled={busy} onClick={() => void run(async () => { await refresh(); setStatus("New"); queue.current?.focus(); })}>View in Orders</button>
        </div>}
      </aside>
      </div>
      <section className="orders-card interest-card" aria-label="Product waitlists">
        <div className="queue-heading"><h2>Product waitlists</h2><button className="refresh-orders" disabled={busy} onClick={() => void run(refresh)}>Refresh</button></div>
        <p className="queue-caption">One signup per email per piece. Open a row for size preferences.</p>
        {loaded && products.map(product => {
          const rows = interest.filter(row => row.product_id === product.id);
          const total = rows.reduce((sum, row) => sum + row.count, 0);
          return <details className="orders-entry" key={product.id}>
            <summary><span className="row-item">{product.name}</span><strong>{total}</strong></summary>
            {total ? <ul>{rows.map(row => <li key={row.preferred_size}>{row.preferred_size || "No size specified"} · {row.count}</li>)}</ul> : <p>No signups yet.</p>}
          </details>;
        })}
      </section>
      {error && <p className="feedback error" role="alert">{error}</p>}
    </>
  );
}

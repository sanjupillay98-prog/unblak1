"use client";

import { useEffect, useState } from "react";
import { money } from "../../drop";
import { BulkInventory } from "./inventory-bulk";

type Inventory = {
  product_id: string;
  product_name: string;
  category: string;
  price: number;
  active: boolean;
  photo?: string;
  size: string;
  stock: number;
  low_stock_threshold: number;
  status: string;
};

export function InventoryPanel() {
  const [selected,setSelected]=useState(String());
  const [page,setPage]=useState(0);
  const [rows, setRows] = useState<Inventory[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [scope,setScope] = useState<"active" | "inactive" | "all">("active");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const response = await fetch(
      "/api/admin/inventory",
      { cache: "no-store" }
    );

    const data = await response.json() as { message?: string; inventory?: Inventory[] };

    if (!response.ok) {
      throw new Error(data.message || "Unable to load inventory.");
    }

    setRows(data.inventory ?? []);
  }

  async function refresh() {
    setBusy(true);
    setError("");

    try {
      await load();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Unable to load inventory."
      );
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function save(
    row: Inventory,
    stock: number,
    threshold: number
  ) {
    if (busy) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        "/api/admin/inventory",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            product_id: row.product_id,
            size: row.size,
            stock,
            low_stock_threshold: threshold,
            expected_stock: row.stock,
            expected_threshold: row.low_stock_threshold
          })
        }
      );

      const data = await response.json() as { message?: string };

      if (!response.ok) {
        throw new Error(data.message || "Update failed.");
      }

      await load();
      setMessage("Inventory updated successfully.");

    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Update failed."
      );
    } finally {
      setBusy(false);
    }
  }

  const scopedRows = rows.filter(row => scope === "all" || row.active === (scope === "active"));
  const totalStock = scopedRows.reduce(
    (sum, row) => sum + row.stock, 0
  );

  const stockValue = scopedRows.reduce(
    (sum, row) => sum + row.stock * row.price, 0
  );

  const lowStock = scopedRows.filter(
    row => row.status === "Low stock"
  ).length;

  const outOfStock = scopedRows.filter(
    row => row.stock === 0
  ).length;

  const visible = scopedRows.filter(row =>
    (filter === "All" || row.status === filter) &&
    `${row.product_name} ${row.size} ${row.category}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const grouped=new Map<string,Inventory[]>();
  for(const r of visible){const g=grouped.get(r.product_id)||[];g.push(r);grouped.set(r.product_id,g);}
  const groups=Array.from(grouped.values()),pages=Math.max(1,Math.ceil(groups.length/8)),current=Math.min(page,pages-1);
  return (
    <section className="orders-card">

      <div className="queue-heading">
        <h2>Stock by size</h2>

        <button
          className="refresh-orders"
          disabled={busy}
          onClick={() => void refresh()}
        >
          Refresh
        </button>
      </div>

      <p className="ctl-note">UNBLAK VOID · {scopedRows.length} variants · {lowStock+outOfStock} stock alerts.</p>
      <div className="orders-layout">

        <div className="orders-card">
          <p>Total available units</p>
          <h2>{totalStock}</h2>
        </div>

        <div className="orders-card">
          <p>Stock retail value</p>
          <h2>{money(stockValue)}</h2>
        </div>

        <div className="orders-card">
          <p>Low-stock variants</p>
          <h2>{lowStock}</h2>
        </div>

        <div className="orders-card">
          <p>Out-of-stock variants</p>
          <h2>{outOfStock}</h2>
        </div>

      </div>

      <BulkInventory key={scope} rows={scopedRows} busy={busy} onSaved={refresh} />
      <div className="contact-form">
        <input
          aria-label="Search inventory"
          placeholder="Search product, size or category"
          value={search}
          onChange={event=>{setSearch(event.target.value);setPage(0);setSelected(String());}}
        />
      </div>

      <div className="filters">
        {[
          "All",
          "In stock",
          "Low stock",
          "Out of stock"
        ].map(status => (
          <button
            key={status}
            aria-pressed={filter === status}
            onClick={()=>{setFilter(status);setPage(0);setSelected(String());}}
          >
            {status}
          </button>
        ))}
      </div>

      {busy && <p role="status">Processing...</p>}

      {!busy && !visible.length && (
        <p>No matching inventory.</p>
      )}

      {groups.slice(current*8,current*8+8).map(g => {
        const first=g[0];
        const row=g.find(r=>selected===JSON.stringify([r.product_id,r.size]));
        return <article key={first.product_id} style={{border:'1px solid #333',borderRadius:10,padding:12,marginBottom:8}}>
          <div style={{display:'flex',alignItems:'center',gap:12,flexWrap:'wrap'}}>
            <div style={{flex:'1 1 150px'}}><strong>{first.product_name}</strong><div style={{fontSize:11,opacity:.75}}>{first.category} · {first.active ? "Active" : "Inactive"}</div></div>
            <div style={{display:'flex',gap:6,flexWrap:'wrap',flex:'2 1 200px'}}>{g.map(r=><button type='button' key={r.size} aria-pressed={row?.size===r.size} disabled={busy} style={{padding:'6px 9px',border:'1px solid #444',borderRadius:7,background:row?.size===r.size?'#333':'#171717',color:r.stock===0?'#ffaaa5':r.stock<=r.low_stock_threshold?'#f3c879':'#9ad8b7',fontSize:12}} onClick={()=>setSelected(row?.size===r.size?'':JSON.stringify([r.product_id,r.size]))}>{r.size}: {r.stock}</button>)}</div>
            <strong>{g.reduce((n,r)=>n+r.stock,0)} units</strong>
          </div>
          {row && <div style={{marginTop:8}}><strong>Editing size {row.size}</strong>
          <form
            key={JSON.stringify([row.product_id,row.size,row.stock,row.low_stock_threshold])}
            className="contact-form"
            onSubmit={event => {
              event.preventDefault();

              const form = new FormData(
                event.currentTarget
              );

              void save(
                row,
                Number(form.get("stock")),
                Number(form.get("threshold"))
              );
            }}
          >
            <label>
              Available stock

              <input
                name="stock"
                type="number"
                min={0}
                max={100000}
                step={1}
                defaultValue={row.stock}
                required
              />
            </label>

            <label>
              Low-stock alert threshold

              <input
                name="threshold"
                type="number"
                min={0}
                max={100000}
                step={1}
                defaultValue={row.low_stock_threshold}
                required
              />
            </label>

            <button
              className="button primary"
              disabled={busy}
            >
              Update stock
            </button>
          </form>
          </div>}
        </article>;
      })}
      {pages>1 && <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}}><button type='button' disabled={current===0} onClick={()=>{setPage(current-1);setSelected('');}}>Previous</button><small>Page {current+1} / {pages}</small><button type='button' disabled={current+1>=pages} onClick={()=>{setPage(current+1);setSelected('');}}>Next</button></div>}

      {message && <p role="status">{message}</p>}

      {error && (
        <p className="feedback error" role="alert">
          {error}
        </p>
      )}

    </section>
  );
}
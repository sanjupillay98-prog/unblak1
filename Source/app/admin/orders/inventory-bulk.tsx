"use client";
import { useState } from "react";
import "./inventory-bulk.css";
export type BulkRow = {product_id:string;product_name:string;size:string;stock:number;low_stock_threshold:number;photo?:string;active:boolean};
type Draft = BulkRow & {nextStock:string;nextThreshold:string};
const sku=(r:BulkRow)=>`UB:${encodeURIComponent(r.product_id)}:${encodeURIComponent(r.size)}`;
const header="sku,stock,low_stock_threshold,expected_stock,expected_threshold";
const valid=(s:string)=>/^\d{1,6}$/.test(s)&&Number(s)<=100000;
const draft=(r:BulkRow):Draft=>({...r,nextStock:String(r.stock),nextThreshold:String(r.low_stock_threshold)});
export function BulkInventory({rows,busy,onSaved}:{rows:BulkRow[];busy:boolean;onSaved:()=>Promise<void>}){
  const [open,setOpen]=useState(false),[edits,setEdits]=useState<Draft[]>([]),[review,setReview]=useState(false),[saving,setSaving]=useState(false),[notice,setNotice]=useState(""),[error,setError]=useState("");
  const changed=edits.filter(r=>r.nextStock!==String(r.stock)||r.nextThreshold!==String(r.low_stock_threshold));
  const validChanges=changed.length>0&&changed.length<=100&&changed.every(r=>valid(r.nextStock)&&valid(r.nextThreshold));
  function start(){setEdits(rows.map(draft));setOpen(true);setReview(false);setError("");setNotice("");}
  function edit(key:string,field:"nextStock"|"nextThreshold",value:string){setEdits(old=>old.map(r=>sku(r)===key?{...r,[field]:value}:r));setReview(false);setError("");}
  function exportCSV(){
    const csv=[header,...rows.map(r=>[sku(r),r.stock,r.low_stock_threshold,r.stock,r.low_stock_threshold].join(","))].join("\r\n")+"\r\n";
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="unblak-inventory.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function importCSV(file:File){
    setError("");setNotice("");
    try{
      if(file.size>131072)throw Error("CSV exceeds 128 KB.");
      const lines=(await file.text()).replace(/^\uFEFF/,"").split(/\r?\n/).filter(x=>x.trim());
      if(lines.shift()?.trim()!==header)throw Error("Use the exported CSV template with the original column names.");
      const next=rows.map(draft),lookup=new Map(next.map(r=>[sku(r),r])),seen=new Set<string>();
      for(const line of lines){const cells=line.split(",").map(v=>v.trim());if(cells.length!==5)throw Error("Invalid CSV row. Keep the five original columns.");const [key,stock,threshold,oldStock,oldThreshold]=cells;const r=lookup.get(key);if(!r||seen.has(key))throw Error("Unknown or duplicate SKU in this catalogue scope.");if(![stock,threshold,oldStock,oldThreshold].every(valid))throw Error("Stock and thresholds must be whole numbers from 0 to 100000.");if(Number(oldStock)!==r.stock||Number(oldThreshold)!==r.low_stock_threshold)throw Error("CSV baseline is stale. Export a new CSV first.");seen.add(key);r.nextStock=String(Number(stock));r.nextThreshold=String(Number(threshold));}
      setEdits(next);setOpen(true);setReview(false);setNotice("CSV loaded into draft. Nothing has been saved.");
    }catch(e){setError(e instanceof Error?e.message:"Invalid CSV.");}
  }
  async function commit(){if(!review||!validChanges||saving)return;setSaving(true);setError("");setNotice("");try{
    const response=await fetch("/api/admin/inventory/bulk",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(changed.map(r=>({product_id:r.product_id,size:r.size,stock:Number(r.nextStock),low_stock_threshold:Number(r.nextThreshold),expected_stock:r.stock,expected_threshold:r.low_stock_threshold})))});
    const data=await response.json() as {message?:string;updated?:number};if(!response.ok)throw Error(data.message||"Unable to save batch.");
    setOpen(false);setReview(false);setNotice(`${data.updated??changed.length} variants saved. Activity history updated for actual changes.`);await onSaved();
  }catch(e){setError(e instanceof Error?e.message:"Unable to save batch.");setReview(false);}finally{setSaving(false);}}
  return <section className="ibulk" aria-label="Bulk inventory management">
    <div className="ibulk-head"><div><h3>Inventory workspace</h3><p>Batch editing and CSV tools for the selected catalogue scope.</p></div><div className="ibulk-actions"><button type="button" className="button secondary" disabled={busy||saving||!rows.length} onClick={exportCSV}>Export CSV</button><label className="button secondary ibulk-import">Import CSV<input type="file" accept=".csv,text/csv" disabled={busy||saving||!rows.length} onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void importCSV(file);}}/></label><button type="button" className="button primary" disabled={busy||saving||!rows.length} onClick={()=>{if(open){setOpen(false);setReview(false);}else start();}}>{open?"Close draft":"Bulk edit"}</button></div></div>
    {notice&&<p role="status">{notice}</p>}{error&&<p className="feedback error" role="alert">{error}</p>}
    {open&&<><p className="ibulk-note">Stock means available units, not a separate reservation count. Edit up to 100 changed variants per batch. Closing or changing scope discards unsaved edits.</p><div className="ibulk-scroll"><table><thead><tr><th>Product / SKU</th><th>Size</th><th>Available stock</th><th>Alert threshold</th></tr></thead><tbody>{(review?changed:edits).map(r=><tr key={sku(r)}><td><div className="ibulk-product">{r.photo&&<img src={r.photo} alt="" loading="lazy"/>}<div><strong>{r.product_name}</strong><small>{sku(r)}</small></div></div></td><td>{r.size}</td><td>{review?`${r.stock} → ${r.nextStock}`:<input aria-label={`${r.product_name} ${r.size} stock`} inputMode="numeric" value={r.nextStock} disabled={saving} onChange={e=>edit(sku(r),"nextStock",e.target.value)}/>}</td><td>{review?`${r.low_stock_threshold} → ${r.nextThreshold}`:<input aria-label={`${r.product_name} ${r.size} alert threshold`} inputMode="numeric" value={r.nextThreshold} disabled={saving} onChange={e=>edit(sku(r),"nextThreshold",e.target.value)}/>}</td></tr>)}</tbody></table></div><div className="ibulk-foot"><span>{changed.length} changed variants{!validChanges&&changed.length>0?" · Check quantities or batch limit":""}</span>{review?<><button type="button" className="button secondary" disabled={saving} onClick={()=>setReview(false)}>Edit preview</button><button type="button" className="button primary" disabled={saving||busy||!validChanges} onClick={()=>void commit()}>{saving?"Saving…":"Confirm stock changes"}</button></>:<button type="button" className="button primary" disabled={!validChanges||busy||saving} onClick={()=>setReview(true)}>Review changes</button>}</div></>}
  </section>;
}

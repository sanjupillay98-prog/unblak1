"use client";
import {works} from "../../museum/works";
import { useState } from "react";
import { defaultMuseumSlots, type MuseumSlot } from "../../museum/circular-layout";
import type { SiteContent } from "../../site-content";
import "./circular-editor.css";

type Piece = { id: string; name: string; active: boolean; section?: string; photo?: string };
type Media = { url: string; filename: string };

export function CircularEditor({ content, products, media, onChange }: {
  content: SiteContent;
  products: Piece[];
  media: Media[];
  onChange: (slots: MuseumSlot[]) => void;
}) {
  const [index, setIndex] = useState(0);
  const [notice, setNotice] = useState("");
  const slots = content.museumSlots ?? defaultMuseumSlots();
  const slot = slots[index];
  const product = products.find(p => p.id === slot.productId);
  function update(change: Partial<MuseumSlot>) {
    onChange(slots.map((s, i) => i === index ? { ...s, ...change } : s));
    setNotice("");
  }
  function swap(to: number) {
    const next = slots.slice();
    [next[index], next[to]] = [next[to], next[index]];
    onChange(next); setIndex(to); setNotice("");
  }
  function preview() {
    try {
      sessionStorage.setItem("unblak-museum-preview", JSON.stringify(slots));
      const opened = window.open("/earth-museum/index.html?preview=1", "_blank");
      setNotice(opened ? "Draft preview opened in a new tab." : "Allow pop-ups to open the draft preview.");
    } catch { setNotice("The draft preview could not be opened in this browser."); }
  }
  return <section className="ub-ce">
    <div className="ub-ce-head"><div><h3>Private collection</h3><p>{slots.filter(s=>s.active&&s.productId&&products.some(p=>p.active&&(p.section==="museum"||Object.hasOwn(works,p.id))&&p.id===s.productId)).length} on view · 20 positions. Unassigned positions keep their illuminated bases. Odd numbers are on the left as you enter.</p></div>
      <button type="button" className="button" onClick={preview}>Preview draft ↗</button></div>
    <div className="ub-ce-grid">
      <div className="ub-ce-ring" aria-label="Exhibition positions">
        {slots.map((s, i) => <button type="button" key={i} aria-pressed={i === index}
          aria-label={"Position " + (i + 1) + (s.productId ? " " + (products.find(p => p.id === s.productId)?.name ?? s.productId) : " vacant")}
          
          onClick={() => setIndex(i)}><small>{String(i + 1).padStart(2, "0")}</small> {products.find(p=>p.id===s.productId)?.name || "Vacant"}{s.productId&&!s.active?" · Hidden":""}</button>)}
        
      </div>
      <div className="ub-ce-fields">
        <h4>Position {String(index + 1).padStart(2, "0")}</h4>
        <label>Exhibition<select value={slot.productId} onChange={e => update({ productId: e.target.value, image: "", note: "",light:1 })}>
          <option value="">Future exhibition</option>
          {products.filter(p => p.active && (p.section==="museum"||Object.hasOwn(works,p.id))).map(p => <option key={p.id} value={p.id}
            disabled={p.id !== slot.productId && slots.some(s => s.productId === p.id)}>{p.name}</option>)}
        </select></label>
        <label><input type="checkbox" checked={slot.active} onChange={e => update({ active: e.target.checked })} /> Show exhibit</label>
        <label>Display image<select value={slot.image} onChange={e => update({ image: e.target.value })}>
          <option value="">{product ? "Original museum image" : "No exhibit"}</option>
          {media.filter((m, i, a) => a.findIndex(x => x.url === m.url) === i).map(m => <option key={m.url} value={m.url}>{m.filename}</option>)}
        </select></label>
        {(slot.image || product?.photo) && <img className="ub-ce-preview" src={slot.image || product?.photo} alt="Selected exhibition image" />}
        <label>Exhibition description<textarea rows={3} maxLength={240} placeholder="Use original museum text"
          value={slot.note} onChange={e => update({ note: e.target.value })} /></label>
        <label>Lighting · {slot.light.toFixed(1)}<input type="range" min=".4" max="1.6" step=".1" value={slot.light}
          onChange={e => update({ light: Number(e.target.value) })} /></label>
        <label>Move exhibition to<select value={index} onChange={e => swap(Number(e.target.value))}>
          {slots.map((_, i) => <option key={i} value={i}>Position {String(i + 1).padStart(2, "0")}</option>)}
        </select></label>
      </div>
    </div>
    {notice && <p role="status">{notice}</p>}
  </section>;
}

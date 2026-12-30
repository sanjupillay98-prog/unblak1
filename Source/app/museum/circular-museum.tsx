"use client";
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import type { Product } from "../drop";
import { imageAllowed, type SiteContent } from "../site-content";
import { defaultMuseumSlots, readMuseumSlots, type MuseumSlot } from "./circular-layout";
import type { MuseumScene, SceneExhibit } from "./circular-engine";
import "./circular-museum.css";

type Modal = "index" | "guide" | "detail" | null;
const number = (i: number) => String(i + 1).padStart(2, "0");

function Entrance({ enter }: { enter: () => void }) {
  const area = useRef<HTMLDivElement>(null);
  const dragging = useRef<number | null>(null);
  const [star, setStar] = useState({ x: 16, y: 65 });
  function place(e: PointerEvent<HTMLDivElement>) {
    const b = area.current?.getBoundingClientRect();
    if (!b) return;
    const x = Math.max(0, Math.min(100, (e.clientX - b.left) / b.width * 100));
    const y = Math.max(0, Math.min(100, (e.clientY - b.top) / b.height * 100));
    setStar({ x, y });
    if (Math.hypot(x - 50, y - 50) < 6.3) { dragging.current = null; enter(); }
  }
  function end() { dragging.current = null; setStar({ x: 16, y: 65 }); }
  return <section className="ub-cm-entry" aria-labelledby="cm-entry-title">
    <div ref={area} className={"ub-cm-aperture" + (dragging.current !== null ? " dragging" : "")}
      onPointerDown={e => { if (e.button !== 0) return; dragging.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); place(e); }}
      onPointerMove={e => { if (dragging.current === e.pointerId) place(e); }}
      onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
      <img src="/img/unblak-approved-horizon.webp" alt="" draggable={false} />
      <svg viewBox="0 0 100 100" aria-hidden="true"><path d="M16 65 Q33 64 50 50" /></svg>
      <span className="ub-cm-target" aria-hidden="true"><i /></span>
      <span className="ub-cm-star" aria-hidden="true" style={{ left: star.x + "%", top: star.y + "%" }}><i /></span>
    </div>
    <div className="ub-cm-welcome">
      <p>UNBLAK / Living Museum</p>
      <h1 id="cm-entry-title">UNBLAK MUSEUM</h1>
      <button type="button" onClick={enter}>Verify yourself to enter <span aria-hidden="true">→</span></button>
      <small>Drag the light into the centre, or select the entrance.</small>
    </div>
    <div className="ub-cm-entry-foot"><span>Private view</span><span>20 exhibition positions</span></div>
  </section>;
}

export function CircularMuseum({ products, content }: { products: Product[]; content: SiteContent }) {
  const [slots, setSlots] = useState<MuseumSlot[]>(content.museumSlots ?? defaultMuseumSlots);
  const [entered, setEntered] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [modal, setModal] = useState<Modal>(null);
  const [selected, setSelected] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<MuseumScene | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const returning = useRef(false);
  const exhibits = useMemo(() => slots.map(slot => {
    const product = slot.active ? products.find(p => p.id === slot.productId) : undefined;
    return { slot, product, name: product?.name ?? "", image: slot.active ? slot.image || product?.photos[0]?.src || "" : "", occupied: !!product };
  }), [slots, products]);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(media.matches);
    const change = () => setReduced(media.matches);
    media.addEventListener("change", change);
    if (new URLSearchParams(location.search).get("preview") === "1") {
      try {
        const draft = readMuseumSlots(JSON.parse(sessionStorage.getItem("unblak-museum-preview") || "null"), imageAllowed);
        if (draft) setSlots(draft);
      } catch { /* Published settings remain available. */ }
    }
    return () => media.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (!entered || !host.current || fallback) return;
    let cancelled = false;
    let instance: MuseumScene | undefined;
    void import("./circular-engine").then(({ createMuseumScene }) => {
      if (cancelled || !host.current) return;
      try {
        instance = createMuseumScene(host.current, exhibits as SceneExhibit[], index => {
          returning.current = true;
          setSelected(index); setPhotoIndex(0); setZoom(false); setModal("detail");
        }, reduced, () => setFallback(true));
        scene.current = instance;
      } catch { setFallback(true); }
    }).catch(() => { if (!cancelled) setFallback(true); });
    return () => { cancelled = true; instance?.dispose(); scene.current = null; };
  }, [entered, exhibits, reduced, fallback]);
  useEffect(() => {
    const d = dialog.current;
    scene.current?.pause(!!modal);
    if (modal && d && !d.open) d.showModal();
    if (!modal && d?.open) d.close();
  }, [modal]);
  function close() {
    const restore = modal === "detail" && returning.current;
    returning.current = false;
    setModal(null); setZoom(false);
    if (restore) scene.current?.restore();
  }
  function select(index: number) {
    if (!exhibits[index]) return;
    if (!exhibits[index].occupied) {
      if (scene.current && !fallback) {
        setModal(null); scene.current.pause(false); scene.current.focus(index);
      }
      return;
    }
    setSelected(index); setPhotoIndex(0); setZoom(false);
    if (scene.current && !fallback) {
      setModal(null);
      scene.current.pause(false);
      scene.current.focus(index);
    } else {
      returning.current = false;
      setModal("detail");
    }
  }
  const current = exhibits[selected];
  const photos = current?.product ? [
    ...(current.image ? [{ src: current.image, label: current.image === current.product.photos[0]?.src ? current.product.photos[0].label : "Exhibition image" }] : []),
    ...current.product.photos.filter(p => p.src !== current.image).map(p => ({ src: p.src, label: p.label })),
  ] : [];
  const photo = photos[photoIndex];
  const control = (key: string, label: string, glyph: string) => <button type="button" aria-label={label}
    onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); scene.current?.key(key, true); }}
    onPointerUp={() => scene.current?.key(key, false)} onPointerCancel={() => scene.current?.key(key, false)}
    onLostPointerCapture={() => scene.current?.key(key, false)}
    onKeyDown={e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); scene.current?.key(key, true); } }}
    onKeyUp={e => { if (e.key === " " || e.key === "Enter") scene.current?.key(key, false); }}>{glyph}</button>;
  return <main className="ub-cm">
    <header className="ub-cm-header">
      <a href="/" className="ub-cm-brand">UNBLAK <small>MADE ON EARTH</small></a>
      <nav aria-label="Museum navigation">
        {entered && <><button onClick={() => setModal("index")}>Index</button><button onClick={() => setModal("guide")}>Guide</button></>}
        <a href="/">Home ↗</a>
      </nav>
    </header>
    {!entered ? <Entrance enter={() => { setEntered(true); }} /> : <>
      <div className="ub-cm-canvas" ref={host} />
      {fallback ? <section className="ub-cm-fallback"><h1>Explore the exhibition</h1><p>The 3D view is unavailable on this device. Browse every position below.</p>
        <button onClick={() => setModal("index")}>Open museum index →</button>
        <button onClick={() => setFallback(false)}>Try 3D view</button></section> : <div className="ub-cm-hud">
        <button onClick={() => scene.current?.reset()}>Reset view</button>
        <div className="ub-cm-movement"><span>Drag to look · WASD or arrows to walk</span>
          <div aria-label="Movement controls">{control("a", "Move left", "←")}{control("w", "Move forward", "↑")}{control("s", "Move back", "↓")}{control("d", "Move right", "→")}</div>
        </div>
        <button onClick={() => setModal("index")}>Browse exhibits</button>
      </div>}
    </>}
    <dialog ref={dialog} className={"ub-cm-dialog" + (modal === "detail" ? " detail" : "")}
      onCancel={e => { e.preventDefault(); close(); }} onClose={() => { if (modal) close(); }}>
      <div className="ub-cm-dialog-head"><span>UNBLAK / {modal === "detail" ? "Exhibition " + number(selected) : modal === "guide" ? "Visitor guide" : "Museum index"}</span>
        <button aria-label="Close" onClick={close}>×</button></div>
      {modal === "index" && <><h2>Exhibition index</h2><div className="ub-cm-index">
        {exhibits.map((item, i) => <button key={i} disabled={!item.occupied && (fallback || !scene.current)} onClick={() => select(i)}>
          <span>{number(i)}</span><strong>{item.occupied ? item.name : "Future exhibition"}</strong><span>{item.occupied ? "↗" : "—"}</span>
        </button>)}
      </div></>}
      {modal === "guide" && <><h2>Visitor guide</h2><dl className="ub-cm-guide">
        <dt>Walk</dt><dd>Use WASD, the arrow keys, or the on-screen movement controls.</dd>
        <dt>Look around</dt><dd>Drag the view with your mouse or finger. Q and E turn the view.</dd>
        <dt>Inspect</dt><dd>Select an exhibition or choose it from the index. Close its details to return to your position.</dd>
        <dt>Motion</dt><dd>Your device’s reduced-motion preference is respected.</dd>
      </dl><button onClick={() => { setFallback(true); setModal("index"); }}>Browse in 2D →</button></>}
      {modal === "detail" && current?.product && <>
        <div className="ub-cm-detail-grid">
          <div className={"ub-cm-photo" + (zoom ? " zoom" : "")}>
            <button onClick={() => setZoom(v => !v)} aria-label={zoom ? "Zoom out" : "Zoom image"}>
              {photo && <img src={photo.src} alt={current.name + " — " + photo.label} />}
            </button>
            <div className="ub-cm-photo-nav">
              <button disabled={photos.length < 2} onClick={() => { setPhotoIndex((photoIndex + photos.length - 1) % photos.length); setZoom(false); }} aria-label="Previous image">←</button>
              <span>{photo?.label} · {photoIndex + 1} / {photos.length}</span>
              <button disabled={photos.length < 2} onClick={() => { setPhotoIndex((photoIndex + 1) % photos.length); setZoom(false); }} aria-label="Next image">→</button>
            </div>
          </div>
          <article><p className="ub-cm-kicker">Exhibition {number(selected)}</p><h2>{current.name}</h2>
            <p>{current.slot.note || current.product.description}</p>
            {current.product.details.map((d, i) => <details key={i}><summary>{d.label}</summary><p>{d.text}</p></details>)}
            {current.product.editionLimit != null && <p className="ub-cm-kicker">Edition limit · {current.product.editionLimit} worldwide</p>}
            <a href={"/pieces/" + encodeURIComponent(current.product.id)}>View full piece ↗</a>
          </article>
        </div>
      </>}
    </dialog>
  </main>;
}

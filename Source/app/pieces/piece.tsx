"use client";

import { useState, useRef, useEffect } from "react";
import {UnderLight} from "./under-light";
import {OrbitRotation} from "../museum/orbit-rotation";
import {ClothingRotation} from "../museum/clothing-rotation";
import {hasClothingRotation} from "../museum/clothing-rotation-data";
import { responsivePhoto } from "../responsive-photos";
import { money, type Product } from "../drop";

import { StoreShell, SavePiece } from "../store-shell";
import { AddToCart } from "../add-to-cart";
import {RecentlyViewed,CompleteLook,rememberPiece} from "../discovery";

import {XRay,FittingRoom,Stylist} from "./product-innovation";

const filmNotes: Record<string, string> = {
  orbit: "The engraved ring, globe pivot and fitted presentation box.",
  "tracksuit-01": "The complete set, engraved zip pull, jacquard and chest embroidery.",

};

function Gallery({ product }: { product: Product }) {
  const [view, setView] = useState(0);
  const [film, setFilm] = useState(false);
  const [tour, setTour] = useState(false);
   const [zoom, setZoom] = useState(false);
   const [point, setPoint] = useState({x:50,y:50});
   const [full, setFull] = useState(false);
   const [enlarged,setEnlarged]=useState(false);
   const [magnification, setMagnification] = useState(2.5);
   const fullDialog = useRef<HTMLDialogElement>(null);
   const touchStart = useRef<{x:number;y:number}|null>(null);
   const lastSwipe = useRef(0);

   useEffect(() => {
     const el = fullDialog.current;
     if (!el) return;
     if (full && !el.open) el.showModal();
     if (!full && el.open) el.close();
   }, [full]);
  useEffect(() => {
    if (!tour) return;
    if (view >= product.photos.length - 1) {
      setTour(false);
      return;
    }
    const timer = window.setTimeout(() => setView(index => Math.min(index + 1, product.photos.length - 1)), 3500);
    return () => window.clearTimeout(timer);
  }, [tour, view, product.photos.length]);
  useEffect(() => {
    function pauseOnHide() { if (document.hidden) setTour(false); }
    document.addEventListener("visibilitychange", pauseOnHide);
    return () => document.removeEventListener("visibilitychange", pauseOnHide);
  }, []);
  const photo = product.photos[view];
  function toggleTour() {
    if (tour) { setTour(false); return; }
    setFilm(false);
    setZoom(false);
    setFull(false);
    if (view >= product.photos.length - 1) setView(0);
    setTour(true);
  }
  function show(index: number) {
    setTour(false);
    setView(index);
    setEnlarged(false);
    setFilm(false);
    setZoom(false);
  }
  return <div className="product-gallery">
    <figure className="gallery-feature">
      {film ? <video className="piece-film" controls autoPlay playsInline preload="metadata"
        poster={product.photos[0].src} aria-label={product.name + " detail film"} src={"/films/" + product.id + ".mp4"} /> :
        <div className="piece-stage"><div className="piece-image">
          
  <button type="button"
    className="v3-magnifier"
    aria-label={zoom ? "Close magnifier" : "Inspect product"}
    aria-pressed={zoom}
    onClick={event => {
      if (event.detail !== 0 && Date.now()-lastSwipe.current < 500) return;
      setTour(false); setZoom(!zoom);
    }}
    onKeyDown={event => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        show((view+(event.key === "ArrowRight" ? 1 : -1)+product.photos.length)%product.photos.length);
      } else if (event.key === "Escape" && zoom) {
        event.preventDefault(); setZoom(false);
      }
    }}
    onPointerMove={event => {
      if (!zoom) return;
      const r = event.currentTarget.getBoundingClientRect();
      setPoint({
        x: Math.max(0, Math.min(100,
          (event.clientX-r.left)/r.width*100)),
        y: Math.max(0, Math.min(100,
          (event.clientY-r.top)/r.height*100))
      });
    }}
    onTouchStart={event => {
      const touch = event.touches[0];
      touchStart.current = event.touches.length === 1 && touch ? {x:touch.clientX,y:touch.clientY} : null;
    }}
    onTouchCancel={() => {touchStart.current=null;}}
    onTouchEnd={event => {
      const start=touchStart.current; touchStart.current=null;
      const touch=event.changedTouches[0];
      if (zoom || !start || !touch || event.touches.length) return;
      const distance=touch.clientX-start.x;
      const vertical=touch.clientY-start.y;
      if (Math.abs(distance)>55 && Math.abs(distance)>Math.abs(vertical)*1.4) {
        lastSwipe.current=Date.now();
        show((view+(distance<0?1:-1)+product.photos.length)%product.photos.length);
      }
    }}>

    <img key={photo.src} className={tour ? "six-tour-photo" : undefined} src={photo.src}
      alt={photo.alt}
      decoding="async"
      fetchPriority={view===0?"high":"auto"} />

    {zoom && <span
      aria-hidden="true"
      className="v3-lens"
      style={{
        left: Math.max(18, Math.min(82, point.x))+"%",
        top: Math.max(18, Math.min(82, point.y))+"%",
        backgroundImage:"url("+JSON.stringify(photo.src)+")",
        backgroundSize:(magnification*280)+"%",
        backgroundPosition:point.x+"% "+point.y+"%"
      }} />}
  </button>

        </div></div>}
      <figcaption aria-live="polite"><strong>{film ? "Detail film" : photo.label}</strong>
        <span>{film ? filmNotes[product.id] : photo.caption}</span></figcaption>
    </figure>
    {!product.section&&product.id==="orbit"&&<OrbitRotation fallback={product.photos[0].src}/>}
    {!product.section&&hasClothingRotation(product.id)&&<ClothingRotation id={product.id} name={product.name} fallback={product.photos[0].src}/>}
    <div className="six-photo-controls" aria-label="Gallery controls">
      {product.photos.length>1&&<><button type="button" aria-label="Previous photograph" onClick={() => show((view-1+product.photos.length)%product.photos.length)}>←</button>
      <span className="six-photo-count" aria-live="polite" aria-atomic="true">{view+1} / {product.photos.length}</span>
      <button type="button" aria-label="Next photograph" onClick={() => show((view+1)%product.photos.length)}>→</button></>}
      <span className="six-photo-spacer" />
      {!film && <><button type="button" aria-pressed={zoom} onClick={() => {setTour(false); setZoom(!zoom);}}>{zoom ? "Close zoom" : "Zoom"}</button>
      <button type="button" onClick={() => {setTour(false); setFull(true);}}>Fullscreen ↗</button></>}
    </div>
    {product.photos.length > 1 && <div className="six-gallery-tour">
      <div className="six-tour-copy"><span>GUIDED PRODUCT VIEW</span><small>Available photographs · not a 3D model</small></div>
      <button type="button" aria-pressed={tour} onClick={toggleTour}>{tour ? "Pause" : "Play views"} <span aria-hidden="true">{tour ? "Ⅱ" : "▷"}</span></button>
      <div className="six-tour-steps" aria-hidden="true">{product.photos.map((_, index) => <span key={index} className={index===view ? "current" : ""}/>)}</div>
    </div>}
    {zoom && !film && <div className="six-photo-zoom"><span>Move across the image to inspect details.</span><label>Zoom <select value={magnification} onChange={event => setMagnification(Number(event.target.value))}><option value={2}>2×</option><option value={2.5}>2.5×</option><option value={3}>3×</option></select></label></div>}

  <dialog ref={fullDialog}
    className="v3-lightbox"
    onClose={() => {setFull(false);setEnlarged(false);}}
    onKeyDown={event => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        show((view + (event.key === "ArrowRight" ? 1 : -1) + product.photos.length) % product.photos.length);
      }
    }}
    aria-label="Full screen product gallery">

    <button type="button"
      className="v3-lightbox-close"
      onClick={() => setFull(false)}>
      CLOSE
    </button>

    {full && <><div className="ub73-full-stage" data-enlarged={enlarged} tabIndex={0} role="region" aria-label="Scrollable photograph"><img src={photo.src} alt={photo.alt}/></div><div className="ub73-full-toolbar"><button type="button" aria-pressed={enlarged} onClick={()=>setEnlarged(v=>!v)}>{enlarged?"Fit to screen":"Enlarge 2×"}</button><span>{enlarged?"Scroll to inspect. Original image resolution unchanged.":"Original photograph"}</span></div></>}

    {product.photos.length>1&&<div className="v3-lightbox-controls">
      <button type="button"
        onClick={() => show(
          (view-1+product.photos.length)%product.photos.length
        )}>PREVIOUS</button>
      <span>{photo.label}</span>
      <button type="button"
        onClick={() => show(
          (view+1)%product.photos.length
        )}>NEXT</button>
    </div>}
  </dialog>

  {(product.photos.length>1||(!product.section&&filmNotes[product.id]))&&<div className="gallery-thumbnails" role="group" aria-label="Product views">
      {!product.section&&filmNotes[product.id] && <button className="film-tab" aria-pressed={film} onClick={() => {setTour(false); setFilm(true);}}><span aria-hidden="true">▷</span>Film</button>}
      {product.photos.map((image, index) => <button key={`${image.label}-${index}`} aria-pressed={!film && view === index}
          onClick={() => show(index)} aria-label={"View " + image.label}>
        <span className="gallery-frame"><img src={image.src} {...responsivePhoto(image.src,"96px")} alt="" loading="lazy" width={96} height={96}/></span>
        <span className="view-name">{image.label}</span>
      </button>)}
    </div>}
    <p className="six-photo-disclosure">Design preview · Images show the available design views.</p>
  </div>;
}

export function Piece({ product, products }: { product: Product; products: Product[] }) {
  useEffect(()=>{rememberPiece(product.id)},[product.id]);
  const [share, setShare] = useState("");
  const isMuseum=product.section==="museum";
  const canPurchase=!isMuseum&&product.purchasable!==false&&product.previewOnly!==true;
  const commercial=products.filter(p=>p.section!=="museum");
  async function copyLink() {
    try { await navigator.clipboard.writeText(window.location.href); setShare("Link copied."); }
    catch { setShare(window.location.href); }
  }
  return <StoreShell products={commercial}><main id="main" className="wrap piece-page six-piece">
    <header className="six-breadcrumb"><a href="/#void">← UNBLAK</a><a href="/museum">Museum ↗</a><SavePiece id={product.id}/></header>
    <article className="product-detail">
      <div className="v4-media-column">
    <Gallery key={product.id} product={product}/>
    {!product.section&&product.id==="signature-tee"&&<UnderLight product={product}/>}
    
  </div>
      <div className="detail-copy">
        <p className="micro accent">{product.category==="Jorts"?"Shorts":product.category}</p><h1>{product.name}</h1>
        {!isMuseum&&<div className="piece-price">
          <p className="detail-price">{money(product.price)}</p><p>{product.priceDetail}</p>
        </div>}
        {canPurchase&&<div className="six-buy"><AddToCart product={product}/></div>}
  {isMuseum&&<p className="micro accent">Museum · Private enquiry</p>}
  {isMuseum&&<><p className="detail-price">{money(product.price)}</p><a className="six-cta" href={"/earth-museum/index.html?piece="+encodeURIComponent(product.id)}>View in Museum</a></>}
  {!isMuseum&&!canPurchase&&<p>Private preview. Ordering is currently closed.</p>}
  {product.editionLimit&&<p>Limited to {product.editionLimit} pieces worldwide.</p>}
        <p><a className="six-link" href="#size-guide" onClick={() => {const guide=document.getElementById("size-guide"); if(guide instanceof HTMLDetailsElement) guide.open=true;}}>Size &amp; fit guide ↗</a></p>{canPurchase&&<a className="six-link" href={`/account?watch=${encodeURIComponent(product.id)}`}>Watch an unavailable size ↗</a>}
        <div className="six-piece-information">
          <details className="six-piece-info">
            <summary>Product details</summary>
            <p>{product.description}</p>
          </details>
          {product.details.length>0&&<details className="six-piece-info">
            <summary>Design & craftsmanship</summary>
            <dl className="product-specs">{product.details.map(detail => <div key={detail.label}><dt>{detail.label}</dt><dd>{detail.text}</dd></div>)}</dl>
          </details>}
          {!product.section&&<FittingRoom key={product.id} product={product}/>}
          {!product.section&&<XRay key={product.id} product={product}/>}
        </div>

        <button className="refresh-orders share-piece" onClick={copyLink}>Copy product link</button><p className="form-note" role="status">{share}</p>
      </div>
    </article>
   {!isMuseum&&!product.section&&<Stylist key={product.id} product={product} products={commercial}/>}
   {!isMuseum&&!product.section&&<CompleteLook product={product} products={commercial}/>}
   <RecentlyViewed products={commercial} currentId={product.id}/>
  </main></StoreShell>;
}

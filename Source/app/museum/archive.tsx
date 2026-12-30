import {Study} from "./study";
import {responsivePhoto} from "../responsive-photos";
import {getProducts} from "../catalogue";
import {publishedContent} from "../site-content-server";
import {StoreShell} from "../store-shell";
import {defaultExhibits} from "../site-content";
import {museumCutouts} from "./cutouts";
import "./museum-gallery.css";
import "./immersive.css";
import "./editorial.css";
import {MuseumAngles} from "./museum-angles";
import {hasClothingRotation} from "./clothing-rotation-data";

const rooms=[
 {id:"digital-archive",number:"01",title:"Digital Archive",description:"Objects of culture",motif:"archive"},
 {id:"material-lab",number:"02",title:"Material Lab",description:"Beyond the surface",motif:"material"},
 {id:"prototype-room",number:"03",title:"Prototype Room",description:"Ideas before objects",motif:"prototype"},
 {id:"private-viewing",number:"04",title:"Private Viewing",description:"Member previews",motif:"private"}
] as const;
const roomPhotos:Record<string,string>={archive:"/img/v81/01-01-cover.webp",material:"/img/gallery/jorts-denim.webp",prototype:"/img/v81/can-front.webp",private:"/img/gallery/orbit-box.webp"};
// Optimized copies are only used by this exhibition. The original product galleries are unchanged.
const editorialCopies:Record<string,{src:string;width:number}>={"/img/gallery/can-campaign.webp":{"src":"/img/museum-editorial/can-campaign-768.webp","width":768},"/img/gallery/signature-tee-front.webp":{"src":"/img/museum-editorial/signature-tee-front-480.webp","width":480},"/img/gallery/jorts-denim.webp":{"src":"/img/museum-editorial/jorts-denim-446.webp","width":446},"/img/gallery/can-material.webp":{"src":"/img/museum-editorial/can-material-480.webp","width":480},"/img/gallery/orbit-box.webp":{"src":"/img/museum-editorial/orbit-box-480.webp","width":480}};
function museumPhoto(src:string,sizes:string,editorial=false){
 const copy=editorial?editorialCopies[src]:undefined;
 const responsive=responsivePhoto(src,sizes);
 const candidates=(responsive.srcSet??"").split(",").map(s=>s.trim()).filter(Boolean);
 if(copy){const entry=`${copy.src} ${copy.width}w`;const options=candidates.filter(s=>!s.endsWith(` ${copy.width}w`));options.push(entry);options.sort((a,b)=>parseInt(a.split(" ").at(-1)??"0")-parseInt(b.split(" ").at(-1)??"0"));return {src:copy.src,srcSet:options.join(", "),sizes};}
 // A responsive fallback also avoids downloading a full-size original if a browser does not select srcSet before a preload.
 const fallback=candidates.find(s=>s.endsWith(" 640w"))??candidates[0];
 return {src:fallback?.split(" ")[0]??src,...responsive};
}
function ExhibitionPhoto({src,className="",eager=false,wide=false}:{src:string;className?:string;eager?:boolean;wide?:boolean}){
 const sizes=eager||wide?"(max-width: 600px) 92vw, 46vw":"(max-width: 850px) 44vw, 23vw";
 return <img className={className} {...museumPhoto(src,sizes,true)} alt="" loading={eager?"eager":"lazy"} fetchPriority={eager?"high":"low"} decoding="async"/>;
}
const studiesInProgress=[
 {code:"P–01",title:"Adaptive footwear cover",question:"Can a protective outer layer adapt to different everyday shoes?",note:"Explore stretch, fit range, grip and ease of removal. No fit or performance claims until physical testing."},
 {code:"P–02",title:"Cushion Core research",question:"How can cushioning feel integrated into a sock rather than a separate insole?",note:"Explore cushioning placement, thickness, recovery and comfort in different shoes. This is a research direction, not a new product specification."},
 {code:"P–03",title:"Collectible packaging",question:"Can the container become an object worth keeping?",note:"Explore opening experience, material finish and a legible object identity. No production or release commitment."}
];
function Artefact({number,title,children}:{number:string;title:string;children:React.ReactNode}){return <details className="ub72-artefact"><summary><span className="ub72-artefact-glyph" aria-hidden="true">✳</span><span><span className="six-kicker">HIDDEN ARTEFACT / {number}</span><strong>{title}</strong></span><span className="ub72-artefact-action" aria-hidden="true"/></summary><div className="ub72-artefact-note"><p className="six-kicker">EDITORIAL FRAGMENT / {number}</p>{children}<p className="ub72-artefact-fine">A public exhibition note. No membership or purchase required.</p></div></details>}

export const dynamic="force-dynamic";
export default async function Museum(){
 const [products,content]=await Promise.all([getProducts(),publishedContent()]);
 const phase6Active=products.some(p=>p.section!==undefined);
  const museumProducts=phase6Active
    ?products.filter(p=>p.section==="museum")
    :products;
  const commercial=products.filter(p=>p.section!=="museum");
  const order=[...new Set(content.exhibitIds??defaultExhibits)];
 const featured=order.flatMap(id=>museumProducts.filter(p=>p.id===id));
 const archive=[...featured,...museumProducts.filter(p=>!order.includes(p.id))];
 const groups=[
  {id:"clothing-collection",name:"Clothing Collection",pieces:archive.filter(p=>["Tees","Shirts","Jorts","Trousers","Tracksuits"].includes(p.category))},
  {id:"accessories-collection",name:"Accessories Collection",pieces:archive.filter(p=>p.category==="Accessories")},
  {id:"signature-collection",name:"Signature Collection",pieces:archive.filter(p=>!["Tees","Shirts","Jorts","Trousers","Tracksuits","Accessories"].includes(p.category))}
 ].filter(g=>g.pieces.length>0);
 const material=/material|fabric|denim|collar|embroidery|hardware|jacquard|construction|sole|cuff|finish|footbed|upper|shell|print|lettering/i;
 const studies=museumProducts.flatMap(p=>{const photo=p.photos.find(x=>material.test(x.label));return photo?[{p,photo,details:p.details.filter(x=>material.test(x.label)).slice(0,3)}]:[]});
 return <StoreShell products={commercial}><main id="main" className="six-main six-museum-page museum-open">
  <header className="u82-mast">
    <div><p className="u82-index">UNBLAK / Museum</p>
    <h1 id="museum-title">{content.museumTitle}</h1></div>
    <p>{content.museumText}</p>
    <a className="u82-text" href="#exhibition-directory">Four rooms <span aria-hidden="true">↓</span></a>
  </header>
  <Study pieces={content.exhibitIds?.length?archive:[...archive].sort((a,b)=>Number(b.id==="orbit")-Number(a.id==="orbit"))}/>
  <section className="six-section ub72-directory" id="exhibition-directory" aria-label="Exhibition directory"><div className="ub72-directory-label"><p className="six-kicker">EXHIBITION DIRECTORY</p><span>04 ROOMS / EXPLORE IN ANY ORDER</span></div><nav className="museum-nav ub72-room-nav" aria-label="Museum rooms">{rooms.map(r=><a key={r.id} href={`#${r.id}`} className="ub72-room-link" data-motif={r.motif}><div className="ub72-room-art" aria-hidden="true"><ExhibitionPhoto src={phase6Active?(museumProducts[Number(r.number)-1]?.photos[0].src??roomPhotos[r.motif]):roomPhotos[r.motif]}/></div><div className="ub72-room-copy"><span>{r.number} / ROOM</span><strong>{r.title}</strong><span>{r.description}</span></div><span className="ub72-room-arrow" aria-hidden="true">↘</span></a>)}</nav></section>
  <section className="six-section museum-archive" id="digital-archive" aria-labelledby="archive-title">
   <div className="museum-heading"><div><p className="six-kicker">01 / DIGITAL ARCHIVE</p><h2 id="archive-title">Objects of culture.</h2></div><p>{archive.length} {archive.length===1?"piece":"pieces"} / Current design collection</p></div>
   <p className="museum-interaction-guide">Choose an object study for a closer look, or open the full product gallery.</p>
   {groups.length>0&&<nav className="museum-group-nav" aria-label="Exhibition collections">{groups.map(g=><a key={g.id} href={`#${g.id}`}>{g.name}</a>)}</nav>}
   {groups.map(g=><section className="museum-collection-group" key={g.id} id={g.id} aria-labelledby={`${g.id}-title`}>
    <div className="museum-group-heading"><h3 id={`${g.id}-title`}>{g.name}</h3><span>{g.pieces.length} {g.pieces.length===1?"piece":"pieces"}</span></div>
    <div className="museum-floats">{g.pieces.map((p,i)=>{
    const photo=p.photos.find(x=>/^(front|studio|globe|artwork|pair|profile)$/i.test(x.label))??p.photos[0];
    const cutout=!p.section&&Object.prototype.hasOwnProperty.call(museumCutouts,p.id)?museumCutouts[p.id]:undefined;
    const src=cutout??photo?.src;
    return <article key={p.id} className="museum-object"><a className="museum-object-link" href={`/pieces/${encodeURIComponent(p.id)}`} aria-label={`View ${p.name}`}>
     <div className="museum-stage" data-cutout={cutout?"true":"false"} data-spin={!p.section&&(p.id==="orbit"||hasClothingRotation(p.id))?"true":"false"}>{src?<img {...museumPhoto(src,"(max-width: 600px) 90vw, (max-width: 1000px) 44vw, 28vw")} alt={cutout?p.name:photo?.alt??p.name} loading="lazy" fetchPriority="low" decoding="async"/>:<span className="museum-unavailable">Image unavailable</span>}</div>
     <div className="museum-caption"><p className="six-kicker">{String(i+1).padStart(2,"0")} / {p.category==="Jorts"?"Shorts":p.category}</p><h4>{p.name}</h4><p>{p.subtitle}</p>
  {p.section==="museum"&&<p className="six-kicker">EXHIBITION ONLY / NOT FOR SALE</p>}<span className="museum-view">View piece <span aria-hidden="true">↗</span></span></div>
    </a><a className="u82-inspect" href={"#study-"+p.id}>Object study <span aria-hidden="true">↗</span></a>{!p.section&&(p.id==="orbit"||hasClothingRotation(p.id))&&<MuseumAngles id={p.id} name={p.name} fallback={src}/>}</article>;
   })}</div></section>)}{!archive.length&&<p>No exhibits published yet.</p>}
   <p className="six-museum-note">The Museum presents exclusive UNBLAK collectibles for exhibition. These pieces are not available for purchase.</p>
   <Artefact number="01" title="The object before the label"><p>Look at the silhouette before reading the name. A piece begins as a relationship between volume, proportion and the body. Branding comes after that relationship.</p></Artefact>
   <a className="ub72-next-room" href="#material-lab"><span>CONTINUE / 02</span>Material Lab <span aria-hidden="true">↓</span></a>
  </section>
  <section className="six-section museum-material" id="material-lab" aria-labelledby="material-title">
   <div className="museum-heading"><div><p className="six-kicker">02 / MATERIAL LAB</p><h2 id="material-title">{content.materialTitle??"Beyond the garment."}</h2></div><p>{content.materialText??"A closer look at surface, form and construction."}</p></div>
   <p className="six-museum-note">Design studies from the current catalogue. Final materials may differ.</p>
   {!phase6Active&&content.materialImage&&<figure className="ub81-material"><ExhibitionPhoto src={content.materialImage}/></figure>}
   <div className="museum-studies">{studies.map(({p,photo,details})=><article key={p.id}><a href={`/pieces/${encodeURIComponent(p.id)}`}><img {...museumPhoto(photo.src,"(max-width: 680px) 92vw, 35vw")} alt={photo.alt} loading="lazy" fetchPriority="low" decoding="async"/></a><div><p className="six-kicker">{p.category} / {photo.label}</p><h3>{p.name}</h3><p>{photo.caption}</p>{details.map((d,i)=><details key={i}><summary>{d.label}</summary><p>{d.text}</p></details>)}<a className="museum-view" href={`/pieces/${encodeURIComponent(p.id)}`}>View piece ↗</a></div></article>)}</div>{!studies.length&&<p>No material studies published yet.</p>}
   <Artefact number="02" title="The invisible layer"><p>Construction can matter as much as a visible surface. Examine how the seams, edges and underside of each piece are finished.</p></Artefact>
   <a className="ub72-next-room" href="#prototype-room"><span>CONTINUE / 03</span>Prototype Room <span aria-hidden="true">↓</span></a>
  </section>
   <section className="six-section ub72-prototype" id="prototype-room" aria-labelledby="prototype-title">
    <div className="museum-heading"><div><p className="six-kicker">03 / PROTOTYPE ROOM</p><h2 id="prototype-title">Before the object.</h2></div><p>Design questions from the studio. These early studies are still in development.</p></div>
    <div className="ub72-study-grid">{studiesInProgress.map(study=><article key={study.code} className="ub72-study"><div className="ub77-study-number"><span>RESEARCH NOTE</span><strong>{study.code}</strong></div><div className="ub72-study-copy"><p className="six-kicker">CONCEPT STUDY / {study.code}</p><h3>{study.title}</h3><p>{study.question}</p><details><summary>Read the research direction</summary><p>{study.note}</p></details></div></article>)}</div>
    <p className="six-museum-note">Research notes are unverified concepts, not finished products. No release dates are announced.</p>
    <Artefact number="03" title="The unfinished object"><p>A prototype is a question made tangible. The purpose of this room is to preserve the question, not to promise a finished product before it exists.</p></Artefact>
    <a className="ub72-next-room" href="#private-viewing"><span>CONTINUE / 04</span>Private Viewing <span aria-hidden="true">↓</span></a>
   </section>
   <section className="six-section museum-members ub72-members" id="private-viewing" aria-labelledby="private-title"><div className="ub72-private-art ub77-public-image" aria-hidden="true"><ExhibitionPhoto src={phase6Active?(museumProducts.at(-1)?.photos[0].src??"/img/gallery/orbit-box.webp"):"/img/gallery/orbit-box.webp"} wide/><span>PUBLIC EDITORIAL / MEMBER ACCESS BELOW</span></div><div><p className="six-kicker">04 / PRIVATE VIEWING</p><h2 id="private-title">Private Viewing.</h2><p>Read member previews when the studio publishes them. Access remains subject to your account permissions.</p><a className="museum-view" href="/museum/private">Explore member access ↗</a></div></section>
   <section className="six-section ub72-exit" aria-label="Leave or revisit the exhibition"><span className="six-kicker">UNBLAK / MADE ON EARTH</span><a href="#exhibition-directory">Revisit the rooms ↑</a><a href="/#drop">Return to the collection ↗</a></section>
 </main></StoreShell>
}

import { readMuseumSlots, WARLI_CUTOUT, type MuseumSlot } from "./museum/circular-layout";
import phase6Assets from "../phase6-assets.json";

export const filmIds = ["tracksuit-01"] as const;
export const filmNames: Record<string,string> = {can:"The Sealed Object","tracksuit-01":"Form and Texture",orbit:"Object in Orbit"};
export const bundledImages: string[] = [
  "/img/event-horizon.webp",
  "/img/unblak-approved-horizon.webp",
  "/img/v81/can-front.webp",
  "/img/v81/04-01-cover.webp",
  "/img/v81/04-02-rear-angle.webp",
  "/img/v81/04-03-neckline.webp",
  "/img/v81/04-04-hem.webp",
  "/img/v81/05-01-cover.webp",
  "/img/v81/05-02-back.webp",
  "/img/v81/05-03-angle.webp",
  "/img/v81/05-05-waistband.webp",
  "/img/v81/05-06-pocket.webp",
  "/img/v81/05-07-denim.webp",
  "/img/v81/05-08-hem.webp",
  "/img/v81/07-01-cover.webp",
  "/img/v81/07-02-flat.webp",
  "/img/v81/07-03-connector.webp",
  "/img/v81/07-04-globe.webp",
  "/img/v81/07-05-engraving.webp",
  "/img/v81/07-06-box.webp",
  "/img/v81/08-01-cover.webp",
  "/img/v81/08-02-fold.webp",
  "/img/v81/08-03-border.webp",
  "/img/v81/08-04-dancers.webp",
  "/img/v81/08-05-centre.webp",
  "/img/gallery/tracksuit-study-set.webp",
  "/img/gallery/tracksuit-01-hood.webp",
  "/img/gallery/tracksuit-study-zip.webp",
  "/img/gallery/tracksuit-study-stitch.webp",
  "/img/gallery/tracksuit-01-jacquard.webp",
  "/img/v81/01-01-cover.webp",
  "/img/v81/01-02-back.webp",
  "/img/v81/01-03-left-angle.webp",
  "/img/v81/01-06-unblak.webp",
  "/img/v81/01-05-collar.webp",
  "/img/gallery/signature-tee-signature.webp",
  "/img/gallery/signature-tee-fabric.webp",
  "/img/v81/02-01-cover.webp",
  "/img/v81/02-02-front.webp",
  "/img/v81/02-03-back.webp",
  "/img/v81/02-05-cuff.webp",
  "/img/v81/02-07-sole.webp",
  "/img/v81/02-08-heel.webp",
  "/img/blackout-tee.webp",
  "/img/editorial/jorts.webp",
  "/img/editorial/orbit.webp",
  "/img/editorial/signature-tee.webp",
  "/img/editorial/socks.webp",
  "/img/editorial/tee.webp",
  "/img/editorial/tracksuit-01.webp",
  "/img/editorial/tribe.webp",
  "/img/gallery/jorts-approved-construction.webp",
  "/img/gallery/jorts-approved-pocket.webp",
  "/img/gallery/jorts-approved-rear.webp",
  "/img/gallery/jorts-approved-stitch.webp",
  "/img/gallery/jorts-back.webp",
  "/img/gallery/jorts-denim.webp",
  "/img/gallery/jorts-embroidery.webp",
  "/img/gallery/jorts-front.webp",
  "/img/gallery/jorts-lettering.webp",
  "/img/gallery/orbit-box.webp",
  "/img/gallery/orbit-globe.webp",
  "/img/gallery/orbit-pivot.webp",
  "/img/gallery/orbit-profile.webp",
  "/img/gallery/signature-tee-back.webp",
  "/img/gallery/signature-tee-collar.webp",
  "/img/gallery/signature-tee-front.webp",
  "/img/gallery/signature-tee-sleeve.webp",
  "/img/gallery/signature-tee-wordmark.webp",
  "/img/gallery/socks-profile.webp",
  "/img/gallery/socks-sole.webp",
  "/img/gallery/socks-tonal-cuff.webp",
  "/img/gallery/socks-tonal-pair.webp",
  "/img/gallery/tee-flatlay.webp",
  "/img/gallery/tee-hem.webp",
  "/img/gallery/tee-rear-angle.webp",
  "/img/gallery/tee-ribbed-collar.webp",
  "/img/gallery/tracksuit-01-back.webp",
  "/img/gallery/tracksuit-01-embroidery.webp",
  "/img/gallery/tracksuit-01-front.webp",
  "/img/gallery/tracksuit-01-hardware.webp",
  "/img/gallery/tracksuit-study-construction.webp",
  "/img/gallery/tribe-artwork.webp",
  "/img/gallery/tribe-border.webp",
  "/img/gallery/tribe-dancers.webp",
  "/img/gallery/tribe-fold.webp",
  "/img/gallery/tribe-mc-detail.webp",
  "/img/hero-socks-transparent.webp",
  "/img/hero-tee-transparent.webp"
];
const earlierMedia: string[] = ["/img/blackout-tee.webp", "/img/editorial/can.webp", "/img/editorial/jorts.webp", "/img/editorial/orbit.webp", "/img/editorial/signature-tee.webp", "/img/editorial/socks.webp", "/img/editorial/tee.webp", "/img/editorial/tracksuit-01.webp", "/img/editorial/tribe.webp", "/img/event-horizon.webp", "/img/gallery/can-campaign.webp", "/img/gallery/can-material.webp", "/img/gallery/can-overhead.webp", "/img/gallery/can-side-profile.webp", "/img/gallery/jorts-approved-construction.webp", "/img/gallery/jorts-approved-pocket.webp", "/img/gallery/jorts-approved-rear.webp", "/img/gallery/jorts-approved-stitch.webp", "/img/gallery/jorts-back.webp", "/img/gallery/jorts-denim.webp", "/img/gallery/jorts-embroidery.webp", "/img/gallery/jorts-front.webp", "/img/gallery/jorts-lettering.webp", "/img/gallery/orbit-box.webp", "/img/gallery/orbit-globe.webp", "/img/gallery/orbit-pivot.webp", "/img/gallery/orbit-profile.webp", "/img/gallery/signature-tee-back.webp", "/img/gallery/signature-tee-collar.webp", "/img/gallery/signature-tee-fabric.webp", "/img/gallery/signature-tee-front.webp", "/img/gallery/signature-tee-signature.webp", "/img/gallery/signature-tee-sleeve.webp", "/img/gallery/signature-tee-wordmark.webp", "/img/gallery/socks-profile.webp", "/img/gallery/socks-sole.webp", "/img/gallery/socks-tonal-cuff.webp", "/img/gallery/socks-tonal-pair.webp", "/img/gallery/tee-flatlay.webp", "/img/gallery/tee-hem.webp", "/img/gallery/tee-rear-angle.webp", "/img/gallery/tee-ribbed-collar.webp", "/img/gallery/tracksuit-01-back.webp", "/img/gallery/tracksuit-01-embroidery.webp", "/img/gallery/tracksuit-01-front.webp", "/img/gallery/tracksuit-01-hardware.webp", "/img/gallery/tracksuit-01-hood.webp", "/img/gallery/tracksuit-01-jacquard.webp", "/img/gallery/tracksuit-study-construction.webp", "/img/gallery/tracksuit-study-set.webp", "/img/gallery/tracksuit-study-stitch.webp", "/img/gallery/tracksuit-study-zip.webp", "/img/gallery/tribe-artwork.webp", "/img/gallery/tribe-border.webp", "/img/gallery/tribe-dancers.webp", "/img/gallery/tribe-fold.webp", "/img/gallery/tribe-mc-detail.webp", "/img/hero-can-transparent.webp", "/img/hero-socks-transparent.webp", "/img/hero-tee-transparent.webp", "/img/mystery-can-white-print.webp"];
bundledImages.splice(0,bundledImages.length,"/img/event-horizon.webp","/img/unblak-approved-horizon.webp");
bundledImages.push(...phase6Assets.flatMap(product => product.photos), WARLI_CUTOUT);
export const defaultExhibits = ["jorts","tracksuit-01","tribe","socks","can"];
export type SiteContent = {headline:string;subline:string;heroImage:string;museumTitle:string;museumText:string;heroFilm?:string;exhibitIds?:string[];materialImage?:string;materialTitle?:string;materialText?:string;filmOrder?:string[];museumSlots?:MuseumSlot[]};
export const defaultContent:SiteContent={headline:"UNBLAK",subline:"Objects of culture. Made with intention.",heroImage:"/img/event-horizon.webp",museumTitle:"An archive in motion.",museumText:"An exhibition of design, material and independent culture."};
export const heroImages=bundledImages;
export const uploadedImageId=(path:string)=>/^\/api\/images\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i.exec(path)?.[1];
export function imageAllowed(value:unknown):value is string {return typeof value==="string"&&(bundledImages.includes(value)||earlierMedia.includes(value)||!!uploadedImageId(value));}
const validText=(value:unknown,max:number):value is string=>typeof value==="string"&&!!value.trim()&&value.length<=max&&!/\b(?:2050|2070)\b/.test(value);
function validList(value:unknown,max:number,accept:(id:string)=>boolean):value is string[]{return Array.isArray(value)&&value.length<=max&&value.every(id=>typeof id==="string"&&accept(id))&&new Set(value).size===value.length;}
export function validateContent(value:unknown):SiteContent|null {
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const v=value as Record<string,unknown>;
 if(!validText(v.headline,120)||!validText(v.subline,240)||!imageAllowed(v.heroImage)||!validText(v.museumTitle,120)||!validText(v.museumText,600))return null;
 const result:SiteContent={headline:v.headline.trim(),subline:v.subline.trim(),heroImage:v.heroImage,museumTitle:v.museumTitle.trim(),museumText:v.museumText.trim()};
 if(v.museumSlots!==undefined){const slots=readMuseumSlots(v.museumSlots,imageAllowed);if(!slots)return null;result.museumSlots=slots;}
 if(v.heroFilm!==undefined){if(typeof v.heroFilm!=="string"||(v.heroFilm!==""&&v.heroFilm!=="can"&&!filmIds.some(id=>id===v.heroFilm)))return null;result.heroFilm=v.heroFilm==="can"?"":v.heroFilm;}
 if(v.exhibitIds!==undefined){if(!validList(v.exhibitIds,12,id=>/^[a-zA-Z0-9_-]{1,80}$/.test(id)))return null;result.exhibitIds=v.exhibitIds;}
 if(v.filmOrder!==undefined){if(!validList(v.filmOrder,3,id=>id==="can"||filmIds.some(f=>f===id)))return null;result.filmOrder=v.filmOrder.filter((id:string)=>id!=="can");}
 if(v.materialImage!==undefined){if(!imageAllowed(v.materialImage))return null;result.materialImage=v.materialImage;}
 if(v.materialTitle!==undefined){if(!validText(v.materialTitle,120))return null;result.materialTitle=v.materialTitle.trim();}
 if(v.materialText!==undefined){if(!validText(v.materialText,600))return null;result.materialText=v.materialText.trim();}
 return result;
}
export function heroPresentation(content:SiteContent){
 const legacy=content.headline==="Objects of culture."&&content.subline==="Independent streetwear. Designed with intention. Made on Earth.";
 return legacy?{headline:defaultContent.headline,subline:defaultContent.subline}:{headline:content.headline,subline:content.subline};
}


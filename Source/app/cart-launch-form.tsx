"use client";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {CheckoutAddressPicker} from "./account/checkout-address-picker";
import {cartTotals,money,type CartLine,type Product} from "./drop";
export type CheckoutAddress={name:string;email:string;phone:string;address:string;city:string;state:string;pincode:string;country:string};
export const blankCheckoutAddress:CheckoutAddress={name:"",email:"",phone:"",address:"",city:"",state:"",pincode:"",country:"India"};
type Field=Exclude<keyof CheckoutAddress,"country">;
type Errors=Partial<Record<Field,string>>;
function validate(d:CheckoutAddress):Errors {
 const e:Errors={};
 if(!d.name.trim()||d.name.length>100)e.name="Enter your full name.";
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())||d.email.length>254)e.email="Enter a valid email address.";
 if(!/^[6-9][0-9]{9}$/.test(d.phone.trim()))e.phone="Enter a valid 10-digit Indian mobile number.";
 if(d.address.trim().length<10||d.address.length>300)e.address="Enter your complete delivery address (at least 10 characters).";
 if(!d.city.trim()||d.city.length>80)e.city="Enter your city.";
 if(!d.state.trim()||d.state.length>80)e.state="Enter your state or union territory.";
 if(!/^[1-9][0-9]{5}$/.test(d.pincode.trim()))e.pincode="Enter a valid 6-digit PIN code.";
 return e;
}
export function CartLaunchForm({cart,products,details,onDetailsChange,onBusy,onComplete,onFinish}:{cart:CartLine[];products:Product[];details:CheckoutAddress;onDetailsChange:(d:CheckoutAddress)=>void;onBusy?:(v:boolean)=>void;onComplete?:()=>void;onFinish?:()=>void}){
 const [stage,setStage]=useState<"delivery"|"review"|"done">("delivery"),[busy,setBusy]=useState(false),[error,setError]=useState(""),[errors,setErrors]=useState<Errors>({}),[order,setOrder]=useState<{orderId:string;total:number}|null>(null);
 const lock=useRef(false),request=useRef<{body:string;id:string}|null>(null),heading=useRef<HTMLHeadingElement>(null),form=useRef<HTMLFormElement>(null),first=useRef(true);
 const totals=cartTotals(cart,products);
 useEffect(()=>{if(first.current){first.current=false;return}heading.current?.focus()},[stage]);
 function update(k:Field,value:string){onDetailsChange({...details,[k]:value});setErrors(prev=>({...prev,[k]:undefined}))}
 function review(e:FormEvent<HTMLFormElement>){e.preventDefault();const next=validate(details);setErrors(next);setError("");const invalid=Object.keys(next)[0];if(invalid){form.current?.querySelector<HTMLElement>(`[name="${invalid}"]`)?.focus();return}if(cart.length)setStage("review")}
 const field=(k:Field,label:string,autocomplete:string,maxLength:number,type="text",inputMode?:"numeric"|"email"|"tel")=><label htmlFor={`checkout-${k}`}>{label}<input id={`checkout-${k}`} name={k} type={type} autoComplete={autocomplete} inputMode={inputMode} required maxLength={maxLength} value={details[k]} onChange={e=>update(k,e.target.value)} aria-invalid={!!errors[k]} aria-describedby={errors[k]?`checkout-${k}-error`:undefined}/>{errors[k]&&<span className="six-field-error" id={`checkout-${k}-error`}>{errors[k]}</span>}</label>;
 async function place(){if(lock.current||order||!cart.length)return;lock.current=true;setBusy(true);onBusy?.(true);setError("");try{const body=JSON.stringify({...details,expectedTotal:totals.amount,items:cart.map(l=>({...l,expectedPrice:products.find(p=>p.id===l.id)?.price}))});if(!request.current||request.current.body!==body){let id=crypto.randomUUID();try{const prior=JSON.parse(sessionStorage.getItem("unblak-checkout-attempt")||"null");const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(body));const fingerprint=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,"0")).join("");if(prior?.fingerprint===fingerprint&&typeof prior.id==="string")id=prior.id;sessionStorage.setItem("unblak-checkout-attempt",JSON.stringify({fingerprint,id}))}catch{}request.current={body,id}}const res=await fetch("/api/checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...JSON.parse(body),requestId:request.current.id})});const data=await res.json() as {message?:string;orderId?:string;total?:number};if(!res.ok||!data.orderId||typeof data.total!=="number")throw Error(res.status===409?data.message||"Your bag has changed. Return to the bag and review it.":res.status>=500?"Confirmation unavailable. Retry this same order to check its status.":data.message||"Please check your details.");setOrder({orderId:data.orderId,total:data.total});setStage("done");try{sessionStorage.removeItem("unblak-checkout-attempt")}catch{}onComplete?.()}catch(e){setError(e instanceof Error?e.message:"We could not confirm the order. Retry the same order.")}finally{lock.current=false;setBusy(false);onBusy?.(false)}}

 if(stage==="done"&&order)return <div className="six-confirm"><p className="six-kicker">UNBLAK / ORDER RECEIVED</p><h2 ref={heading} tabIndex={-1}>Thank you.</h2><p>Your local test order has been recorded. No payment or shipment will occur.</p><p>Order reference</p><strong className="six-order-id">{order.orderId}</strong><p>{money(order.total)} · Unpaid</p><p>Test confirmation only. Shipping, tax treatment and final payable amount are not configured.</p><a className="six-outline" href="/#drop" onClick={onFinish}>Return to collection</a></div>;
 return <div className="six-checkout six-checkout-wide">
  <ol className="six-progress" aria-label="Checkout progress">{(["delivery","review","done"] as const).map((s,i)=><li key={s} aria-current={stage===s?"step":undefined}><span className="six-step-number">0{i+1}</span><span>{["Delivery","Review","Confirmation"][i]}</span></li>)}</ol>
  <p className="six-checkout-preview">Private test checkout · No payment or shipment.</p>
  <div className="six-checkout-layout">
   <div className="six-checkout-main">
    {stage==="delivery"?<form id="six-delivery-form" ref={form} onSubmit={review} noValidate>
     <h3 ref={heading} tabIndex={-1}>Delivery details</h3>
     <CheckoutAddressPicker onSelect={a=>{onDetailsChange(a);setErrors({});setError("")}}/>
     {field("name","Full name","name",100)}
     <div className="six-form-pair">{field("email","Email","email",254,"email","email")}{field("phone","Mobile (+91)","tel-national",10,"tel","numeric")}</div>
     <label htmlFor="checkout-address">Delivery address<textarea id="checkout-address" name="address" required maxLength={300} rows={3} autoComplete="street-address" placeholder="House / flat, street and locality" value={details.address} onChange={e=>update("address",e.target.value)} aria-invalid={!!errors.address} aria-describedby={errors.address?"checkout-address-error":undefined}/>{errors.address&&<span className="six-field-error" id="checkout-address-error">{errors.address}</span>}</label>
     <div className="six-form-pair">{field("city","City","address-level2",80)}{field("state","State / union territory","address-level1",80)}{field("pincode","PIN code","postal-code",6,"text","numeric")}<label htmlFor="checkout-country">Country<input id="checkout-country" name="country" autoComplete="country-name" value="India" readOnly/></label></div>
     <p className="six-muted" data-ub75-pin>{/^[1-9][0-9]{5}$/.test(details.pincode.trim())?"PIN format valid. Courier serviceability has not been checked.":"Enter a six-digit Indian PIN. Serviceability and delivery estimates are not connected."}</p>
     {Object.values(errors).some(Boolean)&&<p className="six-field-error" role="alert">Please check the highlighted fields.</p>}
    </form>:<div><h3 ref={heading} tabIndex={-1}>Review your order</h3><div className="six-review-address"><h3>Deliver to</h3><p>{details.name}<br/>{details.address}<br/>{details.city}, {details.state} {details.pincode}<br/>India<br/>{details.email} · {details.phone}</p><button type="button" className="six-link" disabled={busy} onClick={()=>setStage("delivery")}>Edit delivery details</button></div><p className="six-muted">Check your selection and delivery details. This test order will stay on this device. No payment or shipment will occur.</p>{error&&<p className="six-checkout-error" role="alert">{error}</p>}</div>}
   </div>
   <aside className="six-checkout-order" aria-label="Order summary"><p className="six-kicker">YOUR SELECTION</p><h3>Order summary</h3><div className="six-checkout-items">{cart.map(l=>{const p=products.find(x=>x.id===l.id);return <div className="six-review-line six-review-product" key={JSON.stringify([l.id,l.size])}>{p&&<img src={p.photos[0].src} alt={p.name}/>}<div><strong>{p?.name??"Unavailable piece"}</strong><p>Size {l.size} · Qty {l.quantity}</p></div><strong>{money((p?.price??0)*l.quantity)}</strong></div>})}{!cart.length&&<p className="six-muted">Your bag is empty.</p>}</div><div className="six-checkout-cost"><span>Items ({totals.count})</span><strong>{money(totals.amount)}</strong></div><div className="six-checkout-cost"><span>Delivery</span><span>Not calculated</span></div><div className="six-checkout-cost six-checkout-total"><span>Subtotal</span><strong>{money(totals.amount)}</strong></div><p className="six-muted" data-ub75-cost>Product subtotal only. Shipping and taxes are pending. No payment will be collected.</p></aside>
   <div className="six-checkout-action">{stage==="delivery"?<button className="six-cta" type="submit" form="six-delivery-form" disabled={!cart.length}>Review order →</button>:<button className="six-cta" type="button" disabled={busy||!cart.length} onClick={place}>{busy?"Confirming…":"Place Order"}</button>}</div>
  </div>
 </div>;
}

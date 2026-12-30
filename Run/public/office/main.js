
'use strict';
const $=id=>document.getElementById(id),screenEl=$('screen'),dlg=$('editor'),fields=$('fields')
const escapeHTML=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),e=escapeHTML
const money=v=>'₹'+Number(v).toLocaleString('en-IN'), date=v=>new Date(v).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})
const groups=[
 ['Workspace',['members','Accounts','M4 4h16v16H4zM8 9h8M8 14h8'],['home','Overview','M3 3h7v8H3zM14 3h7v5h-7zM3 15h7v6H3zM14 12h7v9h-7z'],['orders','Orders','M4 7h16l1 14H3zM8 9V6a4 4 0 0 1 8 0v3'],['returns','Returns','M3 9h12a6 6 0 1 1 0 12H9M8 4 3 9l5 5'],['customers','Customers','M15 21v-2a6 6 0 0 0-12 0v2M9 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8M16 4q6 3 0 7M18 14q4 2 3 7'],['leads','Enquiries','M3 4h18v13H9l-6 4zM8 9h8M8 13h4'],['bids','Bidders','M4 21h16M6 16l10-10M11 3l10 10M3 12l10 10']],
 ['Collection',['products','Products','M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7 5l9 5'],['inventory','Inventory','M3 4h18v5H3zM5 9v12h14V9M10 13h4'],['museum','Museum','M2 8l10-6 10 6H2M5 11v7M12 11v7M19 11v7M2 21h20'],['passports','Ownership','M5 3h14v18l-7-4-7 4zM9 9l2 2 4-4']],
 ['Storefront',['website','Website editor','M3 4h18v16H3zM3 9h18M9 9v11'],['media','Media library','M3 3h18v18H3zM3 17l6-6 5 5 3-3 4 4M15 8h1'],['marketing','Marketing','M4 8h4l12-5v16L8 14H4zM8 14l2 7H6l-2-7'],['services','Customer service','M3 14V9a9 9 0 0 1 18 0v7q0 5-9 5M3 10h4v7H3zM21 10h-4v7h4z']],
 ['Management',['analytics','Analytics','M3 3v18h18M7 16v-5M12 16V5M17 16V9'],['commercial','Reports','M5 2h10l4 4v16H5zM9 10h6M9 14h6M9 18h4'],['settings','Settings & SEO','M4 5h16M4 12h16M4 19h16M8 2v6M16 9v6M10 16v6'],['security','Security','M12 2l8 3v7q0 6-8 10-8-4-8-10V5zM8 12l3 3 5-6'],['backup','Backups','M4 4h16v6H4zM4 14h16v6H4zM8 7h1M8 17h1']]
]
const links=groups.flatMap(g=>g.slice(1))
document.querySelector('nav').innerHTML=groups.map(([g,...items])=>`<small>${g}</small>`+items.map(([k,n,d])=>`<a href="#${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>${n}</a>`).join('')).join('')
let state,desk,page,toastTimer,busy=false,dirty=false,version=0,modalDirty=false
const btn=(action,text,extra='',cl='')=>`<button type="button" data-act="${action}" data-val="${e(extra)}" class="${cl}">${e(text)}</button>`
const link=(id,label)=>`<a class="btn" href="#${id}">${e(label)}</a>`
const pill=(t,c='')=>`<span class="pill ${c}">${e(t)}</span>`
const card=(h,body)=>`<section class="card"><h2>${e(h)}</h2>${body}</section>`
const row=(label,sub,right='')=>`<div class="handle"><div><strong>${e(label)}</strong><small>${e(sub)}</small></div>${right}</div>`
const table=(cols,rows,empty='No records yet')=>rows.length?`<div class="scroll"><table><thead><tr>${cols.map(x=>`<th>${e(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(a=>`<tr>${a.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:`<div class="empty">${e(empty)}</div>`
const input=(k,n,v='',type='text',attrs='')=>`<label>${e(n)}${type==='area'?`<textarea name="${k}" ${attrs}>${e(v)}</textarea>`:`<input name="${k}" type="${type}" value="${e(v)}" ${attrs}>`}</label>`
const select=(k,n,opts,v)=>`<label>${e(n)}<select name="${k}">${opts.map(x=>{let [id,name]=Array.isArray(x)?x:[x,x];return `<option value="${e(id)}" ${id===v?'selected':''}>${e(name)}</option>`}).join('')}</select></label>`
const tick=(k,n,v)=>`<label><input type="checkbox" name="${k}" ${v?'checked':''}>${e(n)}</label>`
const thumb=src=>`<img class="thumb" loading="lazy" src="${e(src)}" alt="">`
const get=k=>document.querySelector(`[name="${k}"]`),val=k=>get(k)?.value.trim()||''
const fileUrl=a=>'/office-media/'+a.id
function toast(t){clearTimeout(toastTimer);$('notice').textContent=t;$('notice').hidden=false;toastTimer=setTimeout(()=>$('notice').hidden=true,4700)}
function report(err){let target=dlg.open?fields:screenEl;target.querySelector('.dangerBox')?.remove();let p=document.createElement('div');p.className='dangerBox';p.role='alert';p.textContent=err.message;target.prepend(p);p.scrollIntoView({block:'nearest'})}
async function api(path,body){
 const r=await fetch(path,{cache:'no-store',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})})
 const d=await r.json().catch(()=>({}));if(!r.ok){if(r.status===403){
  dirty=modalDirty=false;screenEl.replaceChildren();fields.replaceChildren();location.replace('/admin')
 }throw Error(d.error||d.message||'Unable to save. Refresh to check the latest data.')}return d
}
const change=(action,b={})=>api('/api/office/change',{...b,action})
function modal(title,body){$('editorTitle').textContent=title;fields.innerHTML=body;if(!dlg.open)dlg.showModal();dlg.scrollTop=0;modalDirty=false}
dlg.onclose=()=>{fields.replaceChildren();modalDirty=false}
const close=()=>{if(!modalDirty||confirm('Discard unsaved changes?')){modalDirty=false;dlg.close()}}
$('close').onclick=close;dlg.oncancel=ev=>{ev.preventDefault();close()}
$('menu').onclick=()=>{$('menu').setAttribute('aria-expanded',String($('sidebar').classList.toggle('open')))}
const named=id=>state.products.find(p=>p.id===id)?.name||id
const metrics=items=>`<div class="metrics">${items.map(([n,v,sub,href])=>`<a href="#${href}" class="metric"><span>${e(n)}</span><strong>${e(v)}</strong><small>${e(sub)}</small></a>`).join('')}</div>`
const count=s=>desk.orders.counts.find(i=>i.status===s)?.n||0
const enquiries=()=>desk.events.filter(t=>t.kind==='enquiry')
const openCalls=()=>enquiries().filter(t=>['New','Contacted'].includes(t.status))
function launchPanel(){
 const v=state.live, shop=state.products.filter(p=>p.active&&p.section!=='museum')
 const featured=[v.feature1,v.feature2,v.feature3].map(id=>shop.find(p=>p.id===id)).filter(Boolean)
 const missing=['contact','privacy','terms','returns'].filter(k=>!v[k])
 const pending=shop.filter(p=>p.price<=1)
 const unavailable=shop.filter(p=>!stockRows().some(s=>s.p.id===p.id&&s.stock>0))
 const rows=[
 ['marketing','Catalogue',v.cataloguePreview?'Preview · Cards hidden':v.showDrop?featured.map(p=>p.name).join(' · ')||'Choose featured pieces':'Hidden on homepage'],
 ['products','Pricing',pending.length?'Set retail price for '+pending.map(p=>p.name).join(', '):'Review '+shop.length+' shop prices'],
 ['inventory','Inventory',unavailable.length?unavailable.length+' designs out of stock':'Confirm physical stock before launch'],
 ['settings','Customer information',missing.length?'Complete '+missing.join(', '):'Review policies and contact details']]
 return '<section class="launchPanel"><h2>Store setup <small>Private · Payments off</small></h2><div>'+rows.map(([id,title,value])=>'<a href="#'+id+'"><strong>'+title+' ↗</strong><span>'+e(value)+'</span></a>').join('')+'</div></section>'
}
function overview(){
 const bids=desk.bids.filter(b=>!b.closed),alerts=stockRows().filter(s=>s.stock<=s.limit)
 const queue=[['To pack',count('New'),'orders'],['To dispatch',count('Packed'),'orders'],['Awaiting a call',openCalls().length,'leads'],['Stock alerts',alerts.length,'inventory']]
 return metrics([['Test order value',money(state.sales.value),'Excludes cancellations · test only','commercial'],['Orders',state.sales.orders,'All recorded orders','orders'],['Enquiries',enquiries().length,'Museum requests','leads'],['Low or sold out',alerts.length,'Sizes requiring review','inventory']])+launchPanel()+`<div class="split"><div>`+
 card('Recent orders',table(['Customer','Order','Status','Total'],desk.orders.recent.slice(0,7).map(o=>[e(o.customer_name),e(o.id),pill(o.status),money(o.total)]),'New orders will appear here.')+link('orders','Manage orders'))+
 card('Customer follow-ups',openCalls().slice(0,5).map(t=>row(t.payload.name,'UB-'+t.ref+' · '+date(t.created),pill(t.status,'warn'))).join('')||'<p>No calls waiting.</p>')+
 `</div><div>`+card('Needs attention',queue.map(([label,n,id])=>`<a class="handle" href="#${id}"><div>${label}</div>${pill(n,n?'warn':'ok')} →</a>`).join(''))+
 card('Private review',row('Storefront',JSON.stringify(state.draft)===JSON.stringify(state.live)?'No pending copy changes':'Unpublished website edits',link('website','Edit'))+row('Museum',state.invitation?'Invitation required':'Private exhibition',link('museum','Manage'))+row('Backups',state.snapshots.length?'Verified copies · '+state.snapshots.length:'No snapshots yet',link('backup','Review')))+
 `</div></div>`+card('Quick actions',`<div class="toolbar">${link('orders','Review orders')}${link('website','Edit homepage')}${link('museum','Arrange Museum')}${link('backup','Create backup')}</div>`)
}
const frame=(id)=>`<iframe title="${e(id)} management" src="/admin/orders?view=${id}&amp;panel=1"></iframe>`
function insights(){
 const sum=k=>state.traffic.filter(r=>r.kind===k).reduce((a,r)=>a+r.n,0)
 const days=Array.from({length:30},(_,i)=>new Date(Date.now()+19800000-(29-i)*86400000).toISOString().slice(0,10))
 const nums=days.map(d=>state.traffic.find(r=>r.day===d&&r.kind==='store')?.n||0)
 return metrics([['Store views',sum('store'),'Homepage loads','analytics'],['Museum visits',sum('museum'),'Entries','museum'],['Tour starts',sum('tour'),'Guided visits','museum'],['10 minutes',sum('engaged'),'Active Museum visits','analytics']])+card('Last 30 days · India time',`<p>Page loads and events, including private reviews. Repeat visits count separately. No personal tracking.</p><div class="chart">${days.map((d,i)=>`<div title="${d} · ${nums[i]}" style="height:${nums[i]*100/Math.max(1,...nums)}%"></div>`).join('')}</div><div class="row"><small>${days[0]}</small><small>Today</small></div><details><summary>Daily breakdown</summary>${table(['Day','Store views','Museum visits','Tour starts','10 minutes'],days.reverse().map(d=>[d,...['store','museum','tour','engaged'].map(k=>state.traffic.find(r=>r.day===d&&r.kind===k)?.n||0)]))}</details>`)+card('Customers · all time',table(['Orders per customer','Customers'],[['One order',(state.customers?.buyers||0)-(state.customers?.repeat_count||0)],['Repeat customers',state.customers?.repeat_count||0]])+'<p>Grouped by checkout email. Cancelled orders are excluded.</p>')+card('Shopping activity · 30 days',table(['Activity','Count'],[['Product page views',sum('design')],['Bag events',sum('bag')],['Checkout requests',sum('checkout')],['New order responses',sum('order')]])+'<p>Requests include retries. See Orders for confirmed records.</p>')+card('Museum interest',table(['Design','Opened','Enquiries'],desk.products.map(p=>[e(p.name),desk.views.find(v=>v.id===p.id)?.n||0,enquiries().filter(t=>t.payload.lines?.some(l=>l.id===p.id)).length])))+frame('analytics')
}
function bidPage(){
 return card('Private bids',`<p>Record offers you received directly. Bids do not change stock or create an order.</p>${btn('addBid','Record a bid','','primary')}`+table(['Bidder','Design','Offer','Status',''],desk.bids.map(b=>[e(b.bidder),e(named(b.design)),money(b.amount),pill(b.closed?'Closed':'Open'),btn('bidStatus',b.closed?'Reopen':'Close',b.token)])))
}
function stockRows(){
 return state.products.filter(p=>p.active&&p.section!=='museum').flatMap(p=>p.sizes.map(size=>{
  const r=state.stock.find(s=>s.product_id===p.id&&s.size===size)
  return {p,size,stock:r?.stock??0,limit:r?.low_stock_threshold??5}
 }))
}
// Filters adapted from the Museum 13 Control Centre, using the store's actual rupees and variants.
function matches(row,q){return row.join(' ').toLowerCase().includes(q.toLowerCase().trim())}
function filterOrders(data,q='',status=''){
 return data.filter(r=>(!status||r.status===status)&&matches([r.id,r.customer,r.city,r.status,r.email,r.phone,...r.items.map(i=>i.title+' '+i.size+' '+i.productId)],q));
}
function filterStock(data,q='',level=''){
 return data.filter(r=>matches([r.title,r.size,r.variantId,r.productId],q)&&
  (!level||(level==='available'?r.stock>r.threshold:level==='empty'?r.stock===0:r.stock>0&&r.stock<=r.threshold)));
}

const searchState={q:'',level:''}, orderState={q:'',status:'All',page:1};
let orderData=[],orderRequest=0;
const orderPath='/api/admin/customer-orders';
const stepsFor={New:['Packed','Cancelled'],Packed:['Shipped','Cancelled'],Shipped:['Delivered']};
function orderFilters(){
 return '<div class="deskFilters">'+input('orderQuery','Search orders',orderState.q,'search','placeholder="Order, customer, city, design or size" maxlength="180"')+
 select('orderStatus','Status',['All','New','Packed','Shipped','Delivered','Cancelled'],orderState.status)+btn('orderClear','Clear filters')+'</div>'
}
function orderRow(r,items){
 return {...r,customer:r.customer_name,items:items.filter(i=>i.order_id===r.id).map(i=>({...i,title:i.product_name,productId:i.product_id}))}
}
function orderDate(value){return date(value.replace(' ','T')+'Z')}
function summary(items){
 return '<div class="summary">'+items.map(([label,value])=>'<div><small>'+e(label)+'</small><strong>'+e(value)+'</strong></div>').join('')+'</div>'
}
async function orderResults(){
 const req=++orderRequest,filter={...orderState};
 const data=await api(orderPath+'?'+new URLSearchParams(filter));
 if(req!==orderRequest||page!=='orders')return '';
 const raw=data.orders.map(r=>orderRow(r,data.items));
 // Full-text search and pagination run in SQLite. Keep only matching statuses in this view.
 orderData=filterOrders(raw,'',filter.status==='All'?'':filter.status);
 const lines=orderData.flatMap(r=>r.items);
 const pages=Math.max(1,Math.ceil(data.total/data.pageSize));
 if(filter.page>pages){orderState.page=pages;return orderResults()}
 return summary([['Matching orders',data.total],['Units on this page',lines.reduce((n,l)=>n+l.quantity,0)],['Test value on page',money(orderData.reduce((n,o)=>n+(o.status==='Cancelled'?0:o.total),0))]])+
 table(['Order / placed (IST)','Customer','Selection','Status','Value',''],orderData.map(o=>[
 '<strong title="'+e(o.id)+'">'+e(o.id.slice(0,15))+'</strong><small>'+e(orderDate(o.created_at))+'</small>',
 e(o.customer)+'<small>'+e(o.city)+'</small>',o.items.map(i=>e(i.title)+' · '+e(i.size)+' × '+e(i.quantity)).join('<br>'),
 pill(o.status,o.status==='New'?'warn':o.status==='Cancelled'?'':'ok'),money(o.total),btn('orderDetail','Open',o.id)]),'No orders match. Check the filters or place a private test order from VOID.')+
 '<div class="row pager">'+(data.page>1?btn('orderPage','Previous',data.page-1):'<span></span>')+'<small>Page '+data.page+' of '+pages+' · Test value excludes cancelled orders</small>'+(data.page<pages?btn('orderPage','Next',data.page+1):'<span></span>')+'</div>'
}
async function orders(){
 const rows=await orderResults()
 return card('Order desk',orderFilters()+'<div id="orderResults" aria-live="polite">'+rows+'</div>')+
 '<div class="toolbar">'+link('queue','Order history')+link('returns','Returns and cancellations')+link('activity','Audit log')+link('samples','Other order tools')+'</div>'
}
async function refreshOrders(){
 const el=$('orderResults');if(!el||page!=='orders')return
 el.setAttribute('aria-busy','true')
 try{const html=await orderResults();if(html&&el===$('orderResults'))el.innerHTML=html}
 catch(err){report(err)}
 finally{el.setAttribute('aria-busy','false')}
}
async function orderDetail(id,message=''){
 const origin=version
 const a=await api(orderPath+'?q='+encodeURIComponent(id))
 if(version!==origin||page!=='orders')return
 const r=a.orders.find(o=>o.id===id)
 if(!r)throw Error('Order unavailable. Refresh orders.')
 const o=orderRow(r,a.items),next=stepsFor[o.status]||[]
 modal('Order details','<div class="orderInfo">'+(message?'<p role="status" class="changeNote">'+e(message)+'</p>':'')+
 row(o.id,orderDate(o.created_at)+' IST',pill(o.status))+
 '<div class="formgrid"><div><h3>Customer</h3><p>'+[o.customer,o.phone,o.email].map(e).join('<br>')+'</p></div><div><h3>Delivery address</h3><p>'+[o.address,o.city,o.state,o.pincode,o.country].map(e).join(', ')+'</p></div></div>'+
 table(['Design','Size','Units','Unit price','Total'],o.items.map(i=>[e(i.title),e(i.size),e(i.quantity),money(i.unit_price),money(i.quantity*i.unit_price)]))+
 row('Order value · '+o.payment_status,'Private test · No payment or dispatch',money(o.total))+
 (o.tracking?row('Tracking reference',o.tracking):'')+
 (next.length?'<div class="formgrid">'+select('newStatus','Next status',[['','Choose status'],...next],'')+(next.includes('Shipped')?input('tracking','Test tracking reference for Shipped','','text','maxlength="80"'):'')+'</div><div class="toolbar">'+btn('orderUpdate','Save status',id,'primary')+btn('orderClose','Back to results')+'</div>':btn('orderClose','Back to results'))+'</div>')
 fields.dataset.revision=String(o.revision)
 fields.dataset.status=o.status
}
async function updateOrder(id){
 const status=val('newStatus'),tracking=val('tracking')
 if(!(stepsFor[fields.dataset.status]||[]).includes(status))throw Error('Choose a valid next status.')
 if(status==='Shipped'&&!tracking)throw Error('Enter a test tracking reference.')
 if(status==='Cancelled'&&!confirm('Cancel this test order and return its reserved units to inventory?'))return
 const revision=Number(fields.dataset.revision)
 let message='Saved · '+status
 try{await api(orderPath,{id,revision,status,tracking})}
 catch(error){message='Could not confirm the update. Review the current order. '+error.message}
 modalDirty=false;await refreshOrders();if(dlg.open)await orderDetail(id,message)
}
function stockFilterRows(){
 return stockRows().map(r=>({...r,title:r.p.name,variantId:r.p.id+' / '+r.size,productId:r.p.id,threshold:r.limit}))
}
function stockSummary(rows){
 return summary([['Sizes shown',rows.length],['Low stock',filterStock(rows,'','low').length],['Sold out',filterStock(rows,'','empty').length]])
}
function applyStockFilter(){
 const rows=stockFilterRows(),shown=filterStock(rows,searchState.q,searchState.level)
 $('stockSummary').innerHTML=stockSummary(shown)
 $('stockEmpty').hidden=shown.length!==0
 for(const section of screenEl.querySelectorAll('[data-stock-id]')){
  const id=section.dataset.stockId
  const sizes=rows.filter(r=>r.p.id===id)
  section.hidden=!shown.some(r=>r.p.id===id)
  section.querySelectorAll('tbody tr').forEach((tr,i)=>{tr.hidden=!shown.includes(sizes[i])})
 }
}
function inventory(){
 const all=stockFilterRows()
 return card('Stock by size','<div class="deskFilters">'+input('stockQuery','Find a variant',searchState.q,'search','maxlength="100" placeholder="Design, ID or size"')+
 select('stockLevel','Availability',[['','All levels'],['available','In stock'],['low','Low stock'],['empty','Sold out']],searchState.level)+btn('stockClear','Clear filters')+
 '</div><div id="stockSummary">'+stockSummary(all)+'</div><p>Counts reflect private test orders. Save each design separately. Filters use saved quantities and keep edits in place.</p><p id="stockEmpty" hidden>No matching sizes.</p>')+
 state.products.filter(p=>p.active&&p.section!=='museum').map(p=>{
 const rows=all.filter(r=>r.p.id===p.id)
 return '<div data-stock-id="'+e(p.id)+'">'+card(p.name,'<p>'+e(p.id)+' · '+(p.id==='can'?'VOID':'500 pieces worldwide across all sizes')+' · '+rows.reduce((n,r)=>n+r.stock,0)+' available</p>'+
 table(['Size','Stock','Alert at','Status'],rows.map((s,i)=>[e(s.size),'<input aria-label="Stock '+e(s.size)+'" type="number" min="0" max="100000" step="1" name="stock'+e(p.id)+i+'" value="'+s.stock+'">','<input aria-label="Alert '+e(s.size)+'" type="number" min="0" max="100000" step="1" name="limit'+e(p.id)+i+'" value="'+s.limit+'">',pill(s.stock===0?'Sold out':s.stock<=s.limit?'Low':'In stock',s.stock<=s.limit?'warn':'ok')]))+
 btn('saveStock','Save stock',p.id,'primary'))+'</div>'
 }).join('')
}
let filterTimer;
function filterInput(el){
 if(['orderQuery','orderStatus'].includes(el.name)){
  orderState.q=val('orderQuery');orderState.status=val('orderStatus');orderState.page=1;orderRequest++;
  clearTimeout(filterTimer);filterTimer=setTimeout(refreshOrders,180);return true;
 }
 if(['stockQuery','stockLevel'].includes(el.name)){
  searchState.q=val('stockQuery');searchState.level=val('stockLevel');applyStockFilter();return true
 }
 return false
}

let editing,photos=[],cms,slots
function products(){
 const rows=[...state.drafts,...state.products.filter(p=>!state.drafts.some(q=>q.id===p.id))]
 return card('Design library',`<div class="toolbar"><input type="search" id="find" placeholder="Search designs" aria-label="Search designs">${btn('new','Add product','','primary')}</div>`+table(['Image','Name','Location','Price','Status',''],rows.map(p=>[thumb(p.photos[0].src),e(p.name),e(p.section==='homepage'?'VOID':p.section==='museum'?'Museum':'Catalogue'),p.price===1&&p.section!=='museum'?pill('Price pending','warn'):money(p.price),p.draftVersion?pill('Draft','warn'):pill(p.active?'Published':'Archived',p.active?'ok':''),btn('edit','Edit',p.id)+' '+(p.draftVersion?btn('discard','Discard draft',p.id):['can','signature-tee','tee','socks','jorts','tracksuit-01','orbit','tribe'].includes(p.id)&&p.active?'':btn('archive',p.active?'Archive':'Restore',p.id))])))
}
function uploadField(video=false){return `<label>Upload ${video?'an image or MP4':'images'}<input type="file" id="files" multiple accept="image/jpeg,image/webp,image/png${video?',video/mp4':''}"></label><small>JPG, PNG or WebP up to 8 MB${video?' · MP4 up to 24 MB':''}. Upload only media you want visitors to see.</small><p id="uploadStatus"></p>`}
function edit(id){
 editing=state.drafts.find(p=>p.id===id)||state.products.find(p=>p.id===id)||{section:'catalogue',sizes:['S','M','L','XL','XXL'],photos:[],category:'Tees'}
 const p=editing;photos=structuredClone(p.photos)
 modal(id?'Edit design':'New design',`<div class="formgrid">${input('productName','Product name',p.name)}${input('price','Price in ₹',p.price,'number','min="1"')}${input('category','Category',p.category)}${p.revision?`<p>Location · ${e(p.section)}</p>`:select('location','Location',[['catalogue','Catalogue'],['museum','Museum']],p.section)}</div>`+
 input('sizes','Sizes, separated by commas',p.sizes.join(', '))+input('description','Description',p.description,'area')+
 input('details','Specifications · one per line, using Label = Value',(p.details||[]).map(d=>d.label+' = '+d.text).join('\n'),'area')+
 `<p>For fit guidance, enter one verified measurement line per size, such as Size M = width × length in cm. Leave unconfirmed measurements out.</p><h2>Gallery</h2><p>Use matching views only. The first image is the cover. Use a transparent PNG for new Museum pieces.</p><div id="photos"></div>${uploadField()}<div id="picker"></div><p>Publishing a new shop item starts it at zero stock. Museum items need a position in the room.</p><div class="toolbar sticky">${btn('saveProduct','Save draft')}${btn('previewProduct','Preview')}${btn('publishProduct','Publish product','','primary')}</div><div id="productPreview"></div>`)
 drawPhotos()
}
function drawPhotos(){
 $('photos').innerHTML=photos.map((p,i)=>`<div class="handle">${thumb(p.src)}<div><input aria-label="View ${i+1}" name="label${i}" value="${e(p.label)}"></div>${i?btn('up','↑',i):''}${btn('removePhoto','Remove',i)}</div>`).join('')
 $('picker').innerHTML=select('pick','Choose an uploaded photo',[['','Select image'],...state.assets.filter(a=>a.mime.startsWith('image')).map(a=>[a.id,a.name])],'')+btn('attach','Add to gallery')
}
function readPhotos(){photos.forEach((p,i)=>p.label=val('label'+i)||'View '+(i+1))}
function readProduct(){
 readPhotos()
 return {id:editing.id||'',revision:editing.revision||0,draftVersion:editing.draftVersion||0,section:val('location')||editing.section,name:val('productName'),category:val('category'),price:Number(val('price')),sizes:val('sizes').split(',').map(s=>s.trim()).filter(Boolean),description:val('description'),details:val('details').split('\n').filter(Boolean).map(s=>{const [label,...rest]=s.split('=');if(!rest.length)throw Error('Use Label = Value for each specification.');return {label:label.trim(),text:rest.join('=').trim()}}),photos}
}
function media(){
 return card('Upload media',uploadField(true))+'<div class="tiles">'+state.assets.map(a=>`<div class="card">${a.mime==='video/mp4'?`<video class="thumb" controls preload="metadata" src="${fileUrl(a)}"></video>`:thumb(fileUrl(a))}<strong>${e(a.name)}</strong><small> · ${e(a.mime)}</small><br>${btn('copyMedia','Copy path',fileUrl(a))}</div>`).join('')+'</div>'
}
function dropEditor(v){
 if(state.invitation&&!v.firstDrop)return card('The Catalogue','<p>Preview only · Product cards remain hidden. The countdown never opens sales.</p>'+input('catalogueTitle','Section heading',v.catalogueTitle,'text','maxlength="64"'))
 const options=[['','Leave empty'],...state.products.filter(p=>p.active&&p.section!=='museum').map(p=>[p.id,p.name])]
 return card('The Drop',tick('cataloguePreview','Preview only · hide all catalogue cards',v.cataloguePreview)+'<p>Choose up to three designs in display order. Other catalogue pieces stay below. VOID also needs to be visible in Website editor.</p>'+[1,2,3].map(i=>select('feature'+i,'Position '+i,options,v['feature'+i])).join(''))
}
function website(){
 const v=state.draft,field=(k,l,t='text')=>{
  const max=({title:36,strap:90,aboutHeading:80,about:4000,gateNote:160,museumTitle:64,contactHeading:70,contactIntro:200,teaser:110,afterTimer:140,seo:110,banner:200,terms:4000,privacy:4000,returns:4000})[k]||300
  return input(k,l,v[k],t,'maxlength="'+max+'"')
 }
 const assets=type=>[['','Original UNBLAK asset'],...state.assets.filter(a=>a.mime.startsWith(type)).map(a=>[fileUrl(a),a.name])]
 const history=card('Published versions',state.history.map(r=>row('Version '+r.rev,date(r.stamp),btn('undo','Load as draft',r.rev))).join(''))
 return `<p>${JSON.stringify(v)===JSON.stringify(state.live)?'Draft matches the published website.':'You have unpublished changes.'} Website, Marketing and Settings share this draft.</p><div id="siteForm">`+(page==='website'?
 card('Homepage',field('title','Hero title')+field('strap','Signature line')+select('hero','Background image',assets('image'),v.hero)+select('video','Background video',assets('video'),v.video)+field('aboutHeading','About heading')+field('about','About the brand','area'))+
 card('VOID campaign',tick('showCampaign','Show the rotating can',v.showCampaign)+select('campaign','Campaign video',assets('video'),v.campaign))+card('Museum entrance',select('galleryImage','Entrance image',assets('image'),v.galleryImage)+field('museumTitle','Museum title')+field('gateNote','Invitation prompt')+link('museum','Manage visitor access'))+
 card('Client services',field('contactHeading','Contact heading')+field('contactIntro','Introduction')+link('settings','Contact and policies'))+
 card('Visibility',tick('showVoid','Show VOID',v.showVoid)+tick('showDrop','Show catalogue',v.showDrop)+tick('showMuseum','Show Museum link',v.showMuseum)+tick('showAbout','Show About',v.showAbout)+tick('tour','Offer guided exhibition',v.tour)+`<p>Visibility controls the homepage. To withdraw a product from sale, archive it or set stock to zero.</p>`)
 :page==='marketing'?dropEditor(v)+card('Launch & catalogue',field('launchTitle','Drop heading')+tick('showTeaser','Show catalogue announcement',v.showTeaser)+field('catalogueTitle','Catalogue title'))+card('Announcement',field('banner','Announcement text')+`<div class="formgrid">${field('starts','Start · IST','datetime-local')}${field('ends','End · IST','datetime-local')}</div><p>Leave the text blank to turn it off. Promotional text does not change checkout prices.</p>`)+card('Catalogue countdown',tick('showTimer','Display countdown',v.showTimer)+field('teaser','Catalogue message')+field('deadline','Deadline · IST','datetime-local')+field('afterTimer','Message at zero (leave blank to hide)')+'<p>The clock changes the message only. Products and stock stay under your control.</p>'):
 card('Search appearance',field('seo','Page title')+field('description','Meta description','area')+'<p>Private review stays hidden from search engines.</p>')+card('Contact and policies',field('contact','Public business contact')+field('instagram','Instagram profile URL')+field('terms','Terms','area')+field('privacy','Privacy','area')+field('returns','Returns and delivery','area')))+`</div><div class="toolbar sticky">${btn('draft','Save draft')}${btn('preview','Preview draft')}${btn('publish','Publish to private store','','primary')}</div>`+history
}
function saveSettings(){
 const content={...state.draft}
 for(const el of $('siteForm').querySelectorAll('[name]'))content[el.name]=el.type==='checkbox'?el.checked:el.value
 return content
}
async function museum(){
 const [c,l]=await Promise.all([api('/api/admin/content'),api('/api/museum/layout')]);cms=c;slots=structuredClone(c.draft.museumSlots||l.slots)
 return (state.invitation?card('Visitor access','<div class="invitationPanel">'+input('inviteCode','Museum code',state.invitation,'text','minlength="6" maxlength="32" autocomplete="off" spellcheck="false"')+'<p>6–32 letters, numbers or hyphens. Each ticket lasts up to one hour. Updating the code revokes tickets for future requests.</p><div class="toolbar">'+btn('copyCode','Copy active code')+btn('randomCode','Generate new code')+btn('invite','Update code')+'</div>'+'</div>'):'')+`<p>${slots.filter(s=>s.active&&s.productId).length} on view · 20 positions · ${slots.filter(s=>!s.productId).length} available. Position 1 is on the left near the entrance. Choose a position to replace, move or remove a piece.</p><div class="toolbar sticky">${btn('museumSave','Save draft')}${btn('museumPreview','Preview room')}${btn('museumPublish','Publish room','','primary')}${btn('museumReset','Revert to published')}</div><div class="tiles" id="positions"></div><div class="toolbar">${link('products','Edit designs and prices')}${link('feedback','Design feedback')}${link('interest','Museum demand')}</div>`
}
function positions(){
 $('positions').innerHTML=slots.map((s,i)=>{
 const p=state.products.find(p=>p.id===s.productId)
 return `<div class="card">${pill('Position '+(i+1),s.active&&p?'ok':'')}${p?thumb(s.image||p.photos[0].src):'<div class="empty">Available</div>'}<strong>${e(p?.name||'Empty position')}</strong><br><small>${p?(s.active?'On view':'Hidden')+' · '+money(p.price):'Reserved'}</small><br>${btn('slot','Edit',i)}</div>`
 }).join('')
}
function slot(i){
 const s=slots[i]
 modal('Position '+(i+1),select('design','Design',[['','Leave empty'],...state.products.filter(p=>p.section==='museum'&&p.active&&!['first-light','last-light','orbit'].includes(p.id)&&!slots.some((q,n)=>n!==i&&q.productId===p.id)).map(p=>[p.id,p.name])],s.productId)+input('note','Exhibition note',s.note,'area','maxlength="240"')+input('light','Light intensity · 0.4 to 1.6',s.light,'number','min=".4" max="1.6" step=".1"')+tick('active','On view',s.productId?s.active:true)+select('moveTo','Move or swap with',slots.map((q,n)=>[String(n),`${n+1} · ${q.productId?named(q.productId):'Empty'}`]),String(i))+btn('applySlot','Update layout',i,'primary'))
}
function security(){
 return card('Owner access',row('Password',state.custom?'Personal password set':'Using the startup password',btn('password','Change password'))+row('Authenticator app',state.mfa?'Enabled':'Optional second factor',btn(state.mfa?'disable':'enroll',state.mfa?'Disable':'Set up'))+'<p>Use a fresh code for each action. A security change signs you out. Keep an offline copy of your authenticator setup key in a safe place.</p>')+card('Owner activity',state.logs.map(l=>row(l.event,date(l.stamp))).join(''))+link('activity','Order and stock history')
}
function backupPage(){return card('Private database backups','<p>Create a verified copy of your business data and uploaded media. Keep it private. Owner credentials and sessions are excluded. Recovery opens a separate local instance to protect current orders.</p>'+btn('backup','Create snapshot','','primary')+state.snapshots.map(n=>row('Database · '+date(Number(n.split('-')[1])),n,btn('download','Download',n))).join(''))+card('Recover a copy','<p>Put a downloaded snapshot beside Restore-Review.cmd and drag the snapshot onto that file. The original database stays in place. Sign in to the recovered copy using its temporary password.</p>')+link('health','System health')}
function challenge(task,name){
 modal(({password:'Change password',enroll:'Authenticator setup',disable:'Disable authenticator',backup:'Create snapshot',download:'Download private backup'})[task],input('current','Current password','','password','autocomplete="current-password"')+(state.mfa?input('otp','Fresh authenticator code','','text','inputmode="numeric" autocomplete="one-time-code"'):'')+(task==='password'?input('next','New password · 16–128 characters','','password','autocomplete="new-password"')+input('confirm','Confirm new password','','password','autocomplete="new-password"'):'')+`<div id="challenge"></div>${btn('secure','Continue',task,'primary')}`)
 fields.dataset.name=name||''
}
async function members(){
 const {accounts}=await api('/api/office/members?q='+encodeURIComponent(memberSearch))
 return card('Registered accounts', '<form id="memberFind"><label>Find by username<input name="q" maxlength="60" value="'+e(memberSearch)+'"></label><button type="submit">Search</button></form><p>Latest 100 matches. Use Orders for delivery and contact details.</p>'+table(['Username','Joined','Saved','Orders','Latest order'],accounts.map(a=>[e(a.username),e(a.created_at)+' UTC',a.saved,a.orders,e(a.latest||'—')]))+link('orders','Open orders'))
}
let memberSearch=''
document.addEventListener('submit',ev=>{if(ev.target.id==='memberFind'){ev.preventDefault();memberSearch=new FormData(ev.target).get('q');load()}})
const screens={members,home:overview,orders,products,inventory,samples:()=>frame('orders'),media,museum,website,settings:website,marketing:website,analytics:insights,bids:bidPage,security,backup:backupPage}
const extra={samples:'Other order tools',feedback:'Design feedback',activity:'Order and stock history',interest:'Museum demand',health:'System health',queue:'Order history'}
async function load(message=''){
 clearTimeout(filterTimer);orderRequest++;const v=++version
 $('sidebar').classList.remove('open');$('menu').setAttribute('aria-expanded','false')
 page=location.hash.slice(1)||'home'
 if(!links.some(l=>l[0]===page)&&!Object.hasOwn(extra,page))page='home'
 const info=links.find(l=>l[0]===page)
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+page))
 $('title').textContent=page==='home'?'Business overview':info?.[1]||extra[page]
 $('group').textContent=groups.find(g=>g.slice(1).includes(info))?.[0]||'Management'
 $('actions').innerHTML='<small>India time · IST</small>'+btn('refresh','Refresh')
 screenEl.innerHTML='<p>Loading…</p>';dirty=false;window.scrollTo(0,0)
 try{
  const result=await Promise.all([api('/api/office/state'),api('/api/collector/dashboard')])
  if(v!==version)return
  ;[state,desk]=result
  const html=Object.hasOwn(screens,page)?await screens[page]():((page==='orders'?`<div class="toolbar">${link('queue','Order history')}${link('returns','Returns and cancellations')}</div>`:page==='leads'?`<div class="toolbar">${link('feedback','Design feedback')}${link('interest','Museum demand')}</div>`:'')+frame(page))
  if(v!==version)return
  screenEl.innerHTML=html;if(page==='museum')positions();if(page==='inventory')applyStockFilter()
  if(message)toast(message)
 }catch(err){if(v===version){screenEl.innerHTML='';report(err)}}
}


async function run(a,v,button){
 if(a==='orderDetail')return orderDetail(v)
 if(a==='orderUpdate')return updateOrder(v)
 if(a==='orderClose'){close();return}
 if(a==='orderPage'){orderState.page=Number(v);return refreshOrders()}
 if(a==='orderClear'){
  get('orderQuery').value='';get('orderStatus').value='All'
  Object.assign(orderState,{q:'',status:'All',page:1});return refreshOrders()
 }
 if(a==='stockClear'){
  get('stockQuery').value=get('stockLevel').value='';searchState.q=searchState.level='';return applyStockFilter()
 }
 if(a==='randomCode'){
  get('inviteCode').value=crypto.randomUUID().slice(0,13).toUpperCase();toast('Proposed code. Select Update code to activate it.');dirty=true;return
 }
 if(a==='copyCode'){
  if(!state.invitation)throw Error('No active invitation.')
  await navigator.clipboard.writeText(state.invitation);toast('Active code copied.');return
 }
 if(a==='invite'){
  const code=val('inviteCode').toUpperCase()
  if(!/^[A-Z0-9-]{6,32}$/.test(code)||!/[A-Z0-9]/.test(code)||code===state.invitation)throw Error('Choose a new code with 6–32 letters, digits or hyphens.')
  if(!confirm('Save the new visitor code and revoke current visitor tickets?'))return
  await change('invite',{code,previous:state.invitation})
  state.invitation=code;get('inviteCode').value=code;dirty=JSON.stringify(slots)!==JSON.stringify(cms.draft.museumSlots||[])
  toast('Visitor code updated. Previous tickets revoked.');return
 }
 if(a==='refresh'){if(!dirty||confirm('Discard unsaved changes?'))await load();return}
 if(a==='new'||a==='edit')return edit(v)
 if(a==='slot')return slot(+v)
 if(a==='applySlot'){
  const s=slots[+v],id=val('design'),n=Number(val('moveTo')),light=Number(val('light'))
  if(!Number.isFinite(light)||light<.4||light>1.6||!Number.isInteger(n)||!slots[n])throw Error('Use a light value from 0.4 to 1.6.')
  slots[+v]={productId:id,active:!!id&&get('active').checked,note:id?val('note'):'',light,image:s.productId===id?s.image:''}
  ;[slots[+v],slots[n]]=[slots[n],slots[+v]];dlg.close();positions();dirty=true;toast('Layout changed. Save or publish when ready.');return
 }
 if(a==='copyMedia'){await navigator.clipboard.writeText(location.origin+v);toast('Link copied');return}
 if(['removePhoto','up','attach'].includes(a)){
  readPhotos()
  if(a==='removePhoto')photos.splice(+v,1)
  if(a==='up')[photos[+v-1],photos[+v]]=[photos[+v],photos[+v-1]]
  if(a==='attach'){if(!val('pick'))throw Error('Choose an image.');const src='/office-media/'+val('pick');if(photos.some(p=>p.src===src))throw Error('Already in this gallery.');photos.push({src,label:'View '+(photos.length+1)})}
  drawPhotos();modalDirty=true;return
 }
 if(a==='previewProduct'){
  const p=readProduct();$('productPreview').innerHTML=card(p.name,`<p>${money(p.price)} · ${e(p.sizes.join(' / '))}</p><p>${e(p.description)}</p><div class="tiles">${p.photos.map(q=>thumb(q.src)).join('')}</div>`);$('productPreview').scrollIntoView();return
 }
 if(a==='addBid'){modal('Record an offer',input('bidder','Bidder name')+select('bidDesign','Museum design',desk.products.filter(p=>p.id!=='can').map(p=>[p.id,p.name]),'')+input('amount','Offer in ₹','','number')+btn('createBid','Record offer',crypto.randomUUID(),'primary'));return}
 if(['password','enroll','disable','backup','download'].includes(a))return challenge(a,v)
 let message='Changes saved'
 if(a==='secure'){
  const payload={current:get('current').value,otp:val('otp'),task:v,verify:val('verify'),next:get('next')?.value,name:fields.dataset.name}
  if(v==='password'&&payload.next!==get('confirm').value)throw Error('Passwords do not match.')
  if(v==='download'){
   const r=await fetch('/api/office/change',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,action:'download'})})
   if(!r.ok)throw Error((await r.json()).error)
   const anchor=document.createElement('a');anchor.href=URL.createObjectURL(await r.blob());anchor.download=payload.name;anchor.click();setTimeout(()=>URL.revokeObjectURL(anchor.href),30000);message='Download started'
  }else if(v==='backup'){await change('backup',payload);message='Backup verified'}
  else{
   const result=await change('security',payload)
   if(v==='enroll'){
    $('challenge').innerHTML=`<p>Add this key manually in your authenticator app. Choose time-based codes. Keep the key private.</p><code>${e(result.secret)}</code>${input('verify','Six-digit code')}`
    button.dataset.val='enable';button.textContent='Confirm setup';return
   }
   dirty=false;modalDirty=false;location.replace('/admin');return
  }
 }else if(a==='createBid')await api('/api/collector/bid',{token:v,bidder:val('bidder'),id:val('bidDesign'),amount:Number(val('amount'))})
 else if(a==='bidStatus')await api('/api/collector/bid',{token:v,closed:!desk.bids.find(b=>b.token===v).closed})
 else if(a==='saveStock'){
  const lines=stockRows().filter(r=>r.p.id===v).map((r,i)=>{
   const s=val('stock'+v+i),l=val('limit'+v+i);if(![s,l].every(n=>/^\d+$/.test(n)&&Number(n)<=100000))throw Error('Enter whole quantities from 0 to 100,000 for '+r.size+'.')
   return {size:r.size,was:r.stock,oldLimit:r.limit,stock:+s,limit:+l}
  })
  await change('stock',{id:v,lines})
  // Update this design only so unrelated stale values retain their original comparison.
  state.stock=state.stock.filter(r=>r.product_id!==v).concat(lines.map(l=>({product_id:v,size:l.size,stock:l.stock,low_stock_threshold:l.limit})))
  const other=stockRows().filter(r=>r.p.id!==v).some(r=>{const i=r.p.sizes.indexOf(r.size);return Number(val('stock'+r.p.id+i))!==r.stock||Number(val('limit'+r.p.id+i))!==r.limit})
  if(other){dirty=true;applyStockFilter();toast('Saved this design. Other stock edits still need saving.');return}
 }else if(a==='archive'){
  const p=state.products.find(p=>p.id===v);if(!confirm((p.active?'Archive ':'Restore ')+p.name+'? Order history will stay intact.'))return
  await change(a,{id:v,revision:p.revision,active:!p.active})
 }else if(a==='discard'){
  if(!confirm('Discard this draft?'))return
  await change(a,{id:v,draftVersion:state.drafts.find(p=>p.id===v).draftVersion})
 }else if(a==='saveProduct'||a==='publishProduct'){
  if(a==='publishProduct'){
   const p=readProduct()
   if(!p.photos.length||!p.sizes.length||!p.name.trim()||!(p.price>0))throw Error('Check the name, price, sizes and photos.')
   if(!confirm([p.name,p.section+' · '+money(p.price),p.sizes.join(' / '),p.photos.length+' photos','Publish to the private store?'].join('\n')))return
  }
  await change(a,readProduct());message=a==='saveProduct'?'Draft saved':'Published. Review stock or Museum placement.'
 }else if(a==='undo'){
  if(!confirm('Replace the website draft with this revision?'))return
  await change(a,{target:+v,rev:state.rev});message='Revision loaded as draft'
 }else if(['draft','preview','publish'].includes(a)){
  const next=saveSettings()
  const changes=Object.keys(next).filter(k=>next[k]!==state.live[k])
  if(a==='publish'&&!confirm('Publish '+changes.length+' changed fields to this private store?\n'+changes.join(', ')))return
  await change(a==='publish'?'publish':'draft',{content:saveSettings(),rev:state.rev})
  message=a==='publish'?'Published to your private store':'Draft saved'
  if(a==='preview'){state.rev++;state.draft=saveSettings();dirty=false;modal('Private draft','<iframe id="preview" title="Store draft" src="/?draft=1"></iframe>');return}
 }else if(a==='museumPreview'){
  sessionStorage.setItem('unblak-museum-preview',JSON.stringify(slots));modal('Exhibition preview','<iframe id="preview" title="Museum draft" src="/earth-museum/index.html?preview=1"></iframe>');return
 }else if(a==='museumReset'){
  if(!confirm('Replace the room draft with the published layout?'))return
  slots=(await api('/api/museum/layout')).slots;positions();dirty=true;return
 }else if(['museumPublish','museumSave'].includes(a)){
  if(get('inviteCode')&&val('inviteCode')!==state.invitation)throw Error('Save the visitor code separately or revert it first.')
  if(a==='museumPublish'&&!confirm('Publish these Museum positions?'))return
  await api('/api/admin/content',{action:a==='museumPublish'?'publish':'draft',revision:cms.revision,content:{...cms.draft,museumSlots:slots}})
  message=a==='museumPublish'?'Room published':'Room draft saved'
 }else throw Error('Unknown action')
 modalDirty=false;dlg.close();await load(message)
}
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('[data-act]')
 if(!b||busy)return
 busy=true;b.disabled=true;fields.querySelector('.dangerBox')?.remove()
 try{await run(b.dataset.act,b.dataset.val,b)}catch(err){report(err)}finally{b.disabled=false;busy=false}
})
document.addEventListener('input',ev=>{
 if(filterInput(ev.target))return
 if(ev.target.id==='find'){
  for(const tr of screenEl.querySelectorAll('tbody tr'))tr.hidden=!tr.textContent.toLowerCase().includes(ev.target.value.toLowerCase())
 }else if(dlg.open)modalDirty=true;else dirty=true
})
document.addEventListener('change',async ev=>{
 if(ev.target.id!=='files'||busy)return
 busy=true
 try{
  if(dlg.open)readPhotos()
  const files=[...ev.target.files]
  for(const file of files){
   const image=['image/png','image/webp','image/jpeg'].includes(file.type)
   if(!image&&(dlg.open||file.type!=='video/mp4'))throw Error(dlg.open?'Choose a PNG, JPG or WebP product photo.':'Choose a PNG, JPG, WebP or MP4 file.')
   if(file.size>(image?8000000:24000000))throw Error(file.name+' exceeds the '+(image?'8 MB image':'24 MB video')+' limit.')
   $('uploadStatus').textContent='Uploading '+file.name
   const r=await fetch('/api/office/upload?name='+encodeURIComponent(file.name),{method:'POST',headers:{'Content-Type':file.type},body:file})
   const item=await r.json();if(!r.ok)throw Error(item.error)
   if(!state.assets.some(x=>x.id===item.id))state.assets.unshift(item)
   if(dlg.open&&!photos.some(p=>p.src===fileUrl(item))){modalDirty=true;photos.push({src:fileUrl(item),label:'View '+(photos.length+1)});drawPhotos()}
  }
  if(!dlg.open)await load('Media uploaded')
  else $('uploadStatus').textContent='Uploaded to the library'
 }catch(err){report(err)}finally{busy=false;ev.target.value=''}
})
window.addEventListener('beforeunload',ev=>{if(dirty||modalDirty&&dlg.open){ev.preventDefault();ev.returnValue=''}})
window.onhashchange=()=>{if((dirty||modalDirty&&dlg.open)&&!confirm('Leave without saving?')){history.replaceState(null,'','#'+page);return}if(dlg.open)dlg.close();load()}
window.addEventListener('pageshow',ev=>{if(ev.persisted)location.reload()})
window.addEventListener('pagehide',()=>{screenEl.replaceChildren();fields.replaceChildren()})
setInterval(async()=>{
 if(document.hidden||busy||dlg.open||dirty||page!=='home')return
 const v=version
 try{
  const updated=await Promise.all([api('/api/office/state'),api('/api/collector/dashboard')])
  if(v===version&&page==='home'&&!busy&&!dirty&&!dlg.open&&!screenEl.contains(document.activeElement)){
   ;[state,desk]=updated;screenEl.innerHTML=overview()
  }
 }catch{toast('Could not refresh. Check the server connection.')}
},60000)
load()


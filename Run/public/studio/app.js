(()=>{
const embedded=document.getElementById('signature-desk')?.shadowRoot, $=id=>(embedded||document).getElementById(id),root=$('root'),notice=$('notice'),params=new URLSearchParams(location.search),owner=!!embedded||params.has('owner'),rating=params.get('rate')
if(!embedded&&owner&&location.pathname==='/studio/index.html'){location.replace('/admin/orders');return}
const modes={overview:'Overview',leads:'Enquiries',interest:'Products',queue:'Orders',feedback:'Feedback'}
if(!embedded) document.body.dataset.owner=owner?'yes':'no'
function el(tag,text='',cls=''){const n=document.createElement(tag);n.textContent=text;n.className=cls;return n}
function add(node,...children){node.append(...children);return node}
function field(label,control){return add(el('label',label),control)}
function options(labels){const n=el('select');for(const l of labels)n.add(new Option(l,l));return n}
function button(label,fn){const b=el('button',label);b.type='button';b.onclick=fn;return b}
const money=v=>'₹'+v.toLocaleString('en-IN')
async function api(op,body){
 const r=await fetch('/api/collector/'+op,{cache:'no-store',signal:AbortSignal.timeout(15000),...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})})
 if(r.status===403&&owner){revision++;data=null;q='';root.replaceChildren();throw Error('Sign in through Admin, then reopen the studio.')}
 if(r.status===429)throw Error('Too many requests. Retry in '+(r.headers.get('Retry-After')||60)+' seconds.')
 if(!r.ok)throw Error(r.status===409?'Details changed. Refresh to see the latest version.':'Could not save or load details. Check availability and retry.')
 return r.json()
}
function warn(e){notice.textContent=e.message;notice.scrollIntoView({block:'nearest'})}
function line(p){const img=el('img');img.src=p.img;img.alt='';return add(el('div','','line'),img,add(el('div'),el('strong',p.name),el('div',money(p.price))))}
async function customer(){
 const items=await api('products')
 const saved=rating?[rating]:JSON.parse(localStorage.getItem('ub-editions')||'[]')
 const ids=Array.isArray(saved)?[...new Set(saved)].filter(id=>typeof id==='string'&&items.some(p=>p.id===id)):[]
 if(!Array.isArray(ids)||!ids.length||(!rating&&ids.includes("can")))throw Error('Your Museum selection is empty.')
 const selected=ids.map(id=>items.find(p=>p.id===id))
 if(selected.some(p=>!p))throw Error('One piece is no longer on display. Return to your Bag to update it.')
 const f=el('form'),submit=el('button',rating?'Send feedback':'Request a call'),name=el('input'),phone=el('input'),consent=el('input'),score=options(['Choose a rating','5','4','3','2','1']),note=el('textarea'),choices=[]
 submit.type='submit'
 $('title').textContent=rating?'Your take on '+selected[0].name:'Complete your enquiry'
 if(rating){
 $('back').textContent='Back to collection';$('back').href=rating==='can'?'/#void':'/earth-museum/index.html'
 note.maxLength=400;note.placeholder='What would you keep or change?'
 score.options[0].value='';score.required=true
 add(f,line(selected[0]),field('Design rating · 5 is highest',score),field('Comments (optional)',note),el('p','Keep personal details out of feedback.'))
 }else{
 $('section').textContent='MUSEUM   /   PRIVATE ENQUIRY'
 add(f,el('p','Choose a size for each piece. We’ll call to discuss fit and availability. No payment or stock reservation.'))
 for(const p of selected){
 const size=options(p.sizes);if(p.sizes.length>1){size.add(new Option('Select size',''),0);size.selectedIndex=0}
 size.required=true;choices.push({p,size});add(f,add(line(p),field('Size',size)))
 }
 name.required=phone.required=consent.required=true;name.maxLength=80;name.autocomplete='name';phone.type='tel';phone.autocomplete='tel';phone.placeholder='+91 98765 43210';consent.type='checkbox'
 add(f,el('p','Selection total · '+money(selected.reduce((n,p)=>n+p.price,0))),field('Full name',name),field('Phone with country code',phone),add(el('label'),consent,'I agree that UNBLAK may store these details and call me about this enquiry.'))
 }
 add(f,submit);root.replaceChildren(f);notice.textContent=''
 let previous='',token
 f.onsubmit=async e=>{
 e.preventDefault();if(submit.disabled)return
 const body=rating?{id:rating,score:Number(score.value),note:note.value}:{name:name.value.trim(),phone:phone.value.replace(/[\s()-]/g,''),consent:consent.checked,lines:choices.map(({p,size})=>({id:p.id,size:size.value,price:p.price}))}
 if(!rating&&(!body.name||!/^\+?\d{8,15}$/.test(body.phone)))return warn(Error('Enter a name and a valid phone number.'))
 const signature=JSON.stringify(body);if(signature!==previous){token=crypto.randomUUID();previous=signature}
 submit.disabled=true;notice.textContent='Sending…'
 try{
 const {ref}=await api(rating?'rating':'enquiry',{...body,token})
 if(!rating){try{const current=JSON.parse(localStorage.getItem('ub-editions')||'[]');localStorage.setItem('ub-editions',JSON.stringify(current.filter(id=>!ids.includes(id))))}catch{}}
 root.replaceChildren(el('p',rating?'Thank you for sharing your feedback.':'Reference UB-'+ref+' · Your call request is saved. No payment has been taken.'))
 $('title').textContent=rating?'Feedback received':'Enquiry received';notice.textContent='';window.scrollTo(0,0)
 }catch(e){warn(e);submit.disabled=false}
 }
}
let sorting='Museum demand',queue='Customer orders'
let mode=embedded&&Object.hasOwn(modes,params.get('view'))?modes[params.get('view')]:'Overview',q='',filter='All',data,updated,revision=0
async function load(){
 $('back').href='/admin/orders';$('back').textContent='Admin home';$('section').textContent='OWNER   /   PRIVATE STUDIO';$('title').textContent='Collector desk'
 const version=++revision,result=await api('dashboard');if(version!==revision)return
 data=result;updated=new Date().toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata'});notice.textContent='';draw()
}
function draw(){
 const {products,events,views,plans}=data,requests=events.filter(e=>e.kind==='enquiry'),ratings=events.filter(e=>e.kind==='rating')
 const {orders}=data,open=requests.filter(e=>['New','Contacted'].includes(e.status))
 const grid=el('div','','grid'),count=state=>orders.counts.find(r=>r.status===state)?.n||0
 const go=(m,f='All',term='')=>{
 if(embedded)window.dispatchEvent(new CustomEvent('studio-open',{detail:Object.keys(modes).find(k=>modes[k]===m)}))
 mode=m;filter=f;q=term;if(m==='Orders')queue='Customer orders';draw()}
 for(const [label,n,m,f] of [['To call',requests.filter(e=>e.status==='New').length,'Enquiries','New'],['Contacted',open.filter(e=>e.status==='Contacted').length,'Enquiries','Contacted'],['To pack',count('New'),'Orders'],['To ship',count('Packed'),'Orders']]){
 const tile=button('',()=>go(m,m==='Orders'?(label==='To pack'?'New':'Packed'):f));tile.className='metric'
 add(grid,add(tile,el('small',label),el('strong',String(n))))
 }
 const totals=new Map()
 for(const e of requests)for(const l of e.payload.lines)totals.set(l.id,(totals.get(l.id)||0)+1)
 const interest=products.map(p=>({...p,requests:totals.get(p.id)||0,opens:views.find(v=>v.id===p.id)?.n||0}))
 const rank=(a,b)=>b.requests-a.requests||b.opens-a.opens||a.name.localeCompare(b.name)
 interest.sort(rank)
 const manage=el('a','Manage orders ↗');manage.href='/admin/orders?view=orders'
 const nav=el('nav'),search=el('input'),list=el('div'),states=['New','Contacted','Confirmed','Closed'],sel=options(['All',...states])
 for(const m of ['Overview','Enquiries','Products','Feedback','Orders']){const b=button(m,()=>go(m));b.setAttribute('aria-pressed',String(m===mode));add(nav,b)}
 add(nav,button('Refresh',()=>load().catch(warn)))
 search.type='search';search.placeholder=mode==='Enquiries'?'Search enquiries':'Search design';search.value=q;search.setAttribute('aria-label',search.placeholder)
 search.oninput=()=>{q=search.value;render()};sel.value=filter;sel.onchange=()=>{filter=sel.value;render()};sel.setAttribute('aria-label','Follow-up status')
 const meta=add(el('div','','row info'),el('small','Updated '+updated+' IST'),manage)
 if(embedded){
 manage.textContent='Manage orders'
 if(mode==='Overview')root.replaceChildren(meta,grid)
 else root.replaceChildren(meta)
 }else root.replaceChildren(meta,grid,nav)
 if(mode==='Overview'){
 const desk=el('div','','split'),sales=el('article'),book=el('article')
 const shortcut=(text,view)=>{const a=el('a',text);a.href='/admin/orders?view='+view;return a}
 add(sales,el('small','Customer orders only'),el('h2','Latest orders'))
 for(const o of orders.recent.slice(0,5)){
  const row=button('',()=>go('Orders','All',o.id));row.className='entry'
  add(sales,add(row,add(el('div'),el('strong',o.customer_name),el('div',o.id+' · '+o.status)),el('span',money(o.total))))
 }
 if(!orders.recent.length)add(sales,el('p','No customer orders yet.'))
 add(sales,add(el('div','','row'),shortcut('Customer directory →','customers'),shortcut('Order history →','queue')))
 const active=data.bids.filter(b=>!b.closed)
 add(book,el('small','Private register · manually recorded'),el('h2','Bidders'))
 const form=el('form'),name=el('input'),amount=el('input'),design=el('select'),submit=el('button','Record bid')
 name.required=true;name.maxLength=80;amount.type='number';amount.min='1';amount.max='999999999';amount.required=true
 for(const p of products.filter(p=>p.id!=='can'))design.add(new Option(p.name,p.id))
 design.required=true;submit.disabled=!design.length
 add(form,field('Bidder name',name),field('Museum piece',design),field('Offer in ₹',amount),submit)
 const details=el('details')
 add(book,add(details,el('summary','+ Record a private bid'),form))
 const token=crypto.randomUUID()
 form.onsubmit=async e=>{
  e.preventDefault();if(!name.value.trim()||submit.disabled)return
  submit.disabled=true
  try{await api('bid',{token,bidder:name.value,id:design.value,amount:Number(amount.value)});await load()}catch(e){warn(e);submit.disabled=false}
 }
 const past=add(el('details'),el('summary','Closed bids · '+(data.bids.length-active.length)))
 const more=add(el('details'),el('summary','More active bids · '+(active.length-5)))
 if(!active.length)add(book,el('p','No open bids. Enquiries are tracked separately.'))
 for(const [i,b] of data.bids.entries()){
  const toggle=button(b.closed?'Reopen':'Close bid',async()=>{
   toggle.disabled=true
   try{await api('bid',{token:b.token,closed:!b.closed});await load()}catch(e){warn(e);toggle.disabled=false}
  })
  const item=el('details'),line=el('summary','','entry')
  add(line,add(el('div'),el('strong',b.bidder),el('div',b.design)),el('span',money(b.amount)))
  add(b.closed?past:i>=5?more:book,add(item,line,el('p',new Date(b.created).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST'),toggle))
 }
 if(active.length>5)add(book,more)
 if(active.length<data.bids.length)add(book,past)
 add(root,add(desk,sales,book))
 const split=el('div','','split'),calls=el('article'),popular=el('article')
 add(calls,el('small','Oldest first'),el('h2','Follow-ups · '+open.length))
 for(const e of open.slice().reverse().slice(0,5)){
 const b=button('',()=>go('Enquiries','All','UB-'+e.ref));b.className='entry'
 add(calls,add(b,add(el('div'),el('strong',e.payload.name),el('div','UB-'+e.ref+' · '+e.status)),el('span',new Date(e.created).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short'}))))
 }
 if(!open.length)add(calls,el('p','No outstanding calls.'))
 add(calls,button('All enquiries · '+requests.length,()=>go('Enquiries')))
 add(popular,el('small','All time'),el('h2','Museum demand'))
 const leaders=interest.filter(p=>p.requests).slice(0,5)
 for(const p of leaders){
 const b=button('',()=>go('Products','All',p.name));b.className='entry'
 const bar=el('div','','bar');bar.setAttribute('style','width:'+100*p.requests/leaders[0].requests+'%')
 add(popular,add(b,add(el('div'),el('strong',p.name),bar),el('span',String(p.requests))))
 }
 if(!leaders.length)add(popular,el('p','Requests will appear after a customer submits an enquiry.'))
 add(popular,button('View demand',()=>go('Products')))
 add(root,add(split,calls,popular))
 return
 }
 if(mode==='Orders'){
 const customer=queue==='Customer orders',tabs=el('div','','row')
 for(const label of ['Customer orders','Test orders']){
 const b=button(label,()=>{queue=label;filter='All';q='';draw()});b.setAttribute('aria-pressed',String(label===queue));add(tabs,b)
 }
 add(root,tabs,el('p',customer?['New','Packed','Shipped','Delivered','Cancelled'].map(k=>k+' '+count(k)).join(' · '):'Practice orders only. Excluded from customer totals.'))
 const pick=options(['All','New','Packed','Shipped',...(customer?['Delivered','Cancelled']:[])])
 pick.value=filter;pick.onchange=()=>{filter=pick.value;render()};add(root,field('Order status · latest 20',pick))
 search.placeholder='Search latest 20 · name, order ID or tracking'
 search.setAttribute('aria-label',search.placeholder)
 }
 if(mode==='Products'){
 const sort=options(['Museum demand','Most opened','Name']);sort.value=sorting;sort.onchange=()=>{sorting=sort.value;render()}
 add(root,field('Sort designs',sort),el('p','Counts include all enquiry statuses. Dates are private plans.'))
 }
 add(root,search)
 if(mode==='Enquiries')add(root,field('Follow-up status',sel))
 add(root,list)
 function render(){
 list.replaceChildren()
 const matches=s=>s.toLowerCase().includes(q.trim().toLowerCase())
 const stamp=e=>new Date(e.created).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST'
 if(mode==='Orders'){
 const customer=queue==='Customer orders'
 for(const o of customer?orders.recent:orders.samples){
 if(filter!=='All'&&o.status!==filter)continue
 if(!matches((o.customer_name||'')+' '+o.id+' '+(o.tracking||'')))continue
 const card=el('article')
 if(customer)add(card,el('strong',o.customer_name,'person'))
 add(card,add(el('div','','row'),el('small',o.id),el('strong',o.status)),el('p',stamp({created:o.created_at.replace(' ','T').replace(/(Z|[+-]\d\d:\d\d)?$/,suffix=>suffix||'Z')})),el('h2',customer?money(o.total)+' · '+o.payment_status:o.product+' · '+o.size+' × '+o.quantity))
 if(o.tracking)add(card,el('div','Tracking · '+o.tracking))
 add(list,card)
 }
 }
 if(mode==='Enquiries')for(const e of requests){
 const p=e.payload;if((filter!=='All'&&filter!==e.status)||!(/^UB-\d+$/i.test(q.trim())?q.trim().toUpperCase()==='UB-'+e.ref:matches([p.name,p.phone,...p.lines.map(l=>l.name)].join(' ')+' UB-'+e.ref)))continue
 const phone=p.redactedAt?el('p','Contact removed'):el('a',p.phone);if(!p.redactedAt)phone.href='tel:'+p.phone
 const status=options(states);status.value=e.status;status.disabled=!!p.redactedAt;status.setAttribute('aria-label','Status UB-'+e.ref)
 status.onchange=async()=>{status.disabled=true;try{await api('status',{ref:e.ref,status:status.value,previous:e.status});await load()}catch(err){status.value=e.status;warn(err)}finally{status.disabled=false}}
 const card=add(el('article'),add(el('div','','row'),el('small','UB-'+e.ref+'  /  '+stamp(e)),status),el('h2',p.redactedAt?'Closed enquiry':p.name),phone)
 for(const l of p.lines)add(card,add(el('div','','line'),el('div',l.name+'  ·  '+l.size),el('strong',money(l.price))))
 add(card,add(el('div','','row'),el('small','Enquiry total'),el('strong',money(p.lines.reduce((sum,l)=>sum+l.price,0)))),el('small',p.redactedAt?'Contact removed · '+stamp({created:p.redactedAt}):'Call permission received'))
 if(e.status==='Closed'&&!p.redactedAt){
  const remove=button('Remove contact details',async()=>{
   const ref='UB-'+e.ref
   if(window.prompt('Permanently remove the name and phone number from this closed enquiry? Product counts and older backups remain. Type '+ref+' to confirm.')!==ref)return
   remove.disabled=true
   try{
    await api('redact',{ref:e.ref,created:e.created,confirm:ref})
    q='';data=null;root.replaceChildren();await load();notice.textContent='Contact details removed from '+ref
   }catch(err){warn(err)}finally{remove.disabled=false}
  })
  add(card,add(el('div','','row'),remove))
 }
 add(list,card)
 }
 if(mode==='Products')for(const p of interest.sort(sorting==='Most opened'?(a,b)=>b.opens-a.opens||rank(a,b):sorting==='Name'?(a,b)=>a.name.localeCompare(b.name):rank)){
 if(!matches(p.name))continue
 const rs=ratings.filter(e=>e.payload.id===p.id),sizes=new Map()
 for(const r of requests)for(const l of r.payload.lines)if(l.id===p.id)sizes.set(l.size,(sizes.get(l.size)||0)+1)
 const date=el('input');date.type='date';date.value=plans.find(d=>d.id===p.id)?.day||''
 const save=button('Save date',async()=>{save.disabled=true;try{await api('plan',{id:p.id,day:date.value});await load();notice.textContent='Saved · '+p.name}catch(err){warn(err)}finally{save.disabled=false}})
 const avg=rs.length?(rs.reduce((v,r)=>v+r.payload.score,0)/rs.length).toFixed(1)+'/5':'No ratings'
 add(list,add(el('article'),line(p),el('small',p.requests+' requests'),el('p',(views.find(v=>v.id===p.id)?.n||0)+((views.find(v=>v.id===p.id)?.n===1)?' open · ':' opens · ')+avg+' ('+rs.length+')'),el('strong',Array.from(sizes,([s,n])=>s+' × '+n).join('   /   ')||'No size requests'),add(el('div','','row'),field('Planned launch',date),save)))
 }
 if(mode==='Feedback')for(const e of ratings){
 const p=e.payload,n=products.find(x=>x.id===p.id)?.name||p.id;if(!matches(n))continue
 add(list,add(el('article'),el('small',stamp(e)),el('h2',n+' · '+p.score+'/5'),el('p',p.note||'Rating only')))
 }
 if(!list.childElementCount)add(list,el('p','No matching records.'))
 }
 render()
}
if(owner&&typeof document.addEventListener==='function'){
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){revision++;data=null;q='';root.replaceChildren();notice.textContent='Private view hidden'}
  else load().catch(warn)
 })
}
if(embedded){
 // Refresh the read-only overview only. Keep entered form values intact on other tabs.
 let busy=false
 const refreshOverview=async()=>{
  if(busy||document.hidden||!embedded.host.isConnected||embedded.host.hidden||mode!=='Overview'||embedded.activeElement)return
  busy=true
  try{await load()}catch(e){warn(e)}finally{busy=false}
 }
 const refreshTimer=window.setInterval(()=>{if(!embedded.host.isConnected)window.clearInterval(refreshTimer);else refreshOverview()},30000)
 window.addEventListener('pagehide',()=>window.clearInterval(refreshTimer),{once:true})
}
if(owner)window.addEventListener('pagehide',()=>{revision++;data=null;root.replaceChildren()})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
if(embedded)window.addEventListener('studio-mode',e=>{
 if(!embedded.host.isConnected)return
 root.replaceChildren();notice.textContent='Loading…'
 mode=modes[e.detail]||'Overview';q='';filter='All';queue='Customer orders';load().catch(warn)
})
return (owner?load():customer()).catch(warn)

})()
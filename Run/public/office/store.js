
;(async()=>{
 const get=async p=>{const r=await fetch(p,{cache:'no-store'});if(!r.ok)throw Error('Store unavailable');return r.json()}
 const draft=new URLSearchParams(location.search).has('draft')
 const query=s=>document.querySelector(s)
 const add=(p,t,cls,txt)=>{const a=document.createElement(t);if(cls)a.className=cls;if(txt)a.textContent=txt;p.appendChild(a);return a}
 const [v,c]=await Promise.all([get('/api/experience'+(draft?'?draft=1':'')),get('/api/catalogue')])
 if(!draft)fetch('/api/visit?kind=store',{method:'POST'}).catch(()=>{})
 const show=(sel,on)=>{if(!on)document.querySelectorAll(sel).forEach(n=>n.classList.add('officeHide'))}
 function set(sel,t){const n=query(sel);if(n&&n.textContent!==t)n.textContent=t}
 function apply(){
  if(!query('#main'))return
  document.title=v.seo
  if(v.cataloguePreview)document.body.classList.add('ubPreview')
  set('#ub81-origin',v.aboutHeading)
  set('#ub7-conversation-title',v.contactHeading)
  set('.ub7-service-intro>p:last-child',v.contactIntro)
  let desc=query('meta[name=description]')||add(document.head,'meta');desc.name='description';desc.content=v.description
  show('#void',v.showVoid);show('#museum,nav a[href*="earth-museum"]',v.showMuseum);show('#drop,nav a[href="/#drop"]',v.showDrop);show('#about,nav a[href="/#about"]',v.showAbout)
  set('#hero-title',v.title);set('.earth-lockup p',v.strap);set('#about>p',v.about);set('#earth-museum-name',v.museumTitle)
  if(v.title.length>7&&query('#hero-title'))query('#hero-title').style.fontSize=Math.max(3.25,95/v.title.length)+'vw'
  const can=c.products.find(p=>p.id==='can')
  if(can){set('.earth-copy p',can.description);set('.earth-desc',can.description);if(can.name!=='UNBLAK VOID'){set('#void-heading',can.name);set('#earth-detail-title',can.name)}}
  const cue=query('.earth-cue')
  if(cue&&!v.showVoid){cue.href=v.showDrop?'#drop':v.showMuseum?'#museum':'#contact';cue.setAttribute('aria-label','Continue')}
  if(v.hero){const img=query('.unblak-approved-horizon img');if(img)img.src=v.hero;if(!v.video)document.body.classList.add('officeHero')}
  function film(){const a=query('.unblak-approved-horizon video');if(a&&v.video&&a.getAttribute('src')!==v.video){a.src=v.video;a.play().catch(()=>{})}}
  film();if(v.video&&query('.unblak-approved-horizon'))new MutationObserver(film).observe(query('.unblak-approved-horizon'),{childList:true})
  if(draft)add(document.body,'div','officePreview','Owner preview · Draft')
  const stamp=t=>Date.parse(t+':00+05:30')
  const hero=query('.earth-hero')
  if(v.banner&&hero){const a=add(document.body,'div','officeBanner',v.banner);hero.after(a);const toggle=()=>a.classList.toggle('officeHide',!!(v.starts&&Date.now()<stamp(v.starts)||v.ends&&Date.now()>=stamp(v.ends)));toggle();setInterval(toggle,30000)}
  const drop=query('#drop')
  if(v.firstDrop){
   document.body.classList.add('firstCollection')
   const canButton=query('.earth-can')
   if(canButton&&v.showCampaign&&v.showVoid&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const film=add(canButton,'video','orbitFilm')
    film.muted=true;film.loop=true;film.playsInline=true;film.autoplay=true
    film.setAttribute('aria-hidden','true')
    film.onplaying=()=>film.classList.add('playing')
    film.onerror=()=>film.classList.remove('playing')
    film.src=v.campaign||'/films/void-orbit.mp4?apparel=3'
    const controls=add(query('.earth-copy'),'button','motionToggle','Pause rotation')
    controls.type='button'
    controls.onclick=()=>{if(film.paused){film.play().catch(()=>{});controls.textContent='Pause rotation'}else{film.pause();controls.textContent='Play rotation'}}
    if(typeof MutationObserver!=='undefined'){
     let resume=false,otherView=false
     const syncView=()=>{
      const still=canButton.querySelector('img')
      const next=/void-(inside|back)\.webp/.test(still?.src||'')
      if(next===otherView)return
      otherView=next
      if(next){resume=!film.paused;film.pause()}
      else if(resume)film.play().catch(()=>controls.textContent='Play rotation')
     }
     new MutationObserver(syncView).observe(canButton,{childList:true,attributes:true,attributeFilter:['src'],subtree:true})
     syncView()
    }
    film.play().catch(()=>controls.textContent='Play rotation')
   }
   const hall=query('#museum')
   if(hall&&v.showMuseum){
    if(v.galleryImage)hall.style.backgroundSize='cover';if(v.galleryImage)hall.style.backgroundImage='linear-gradient(#05050488,#050504c9),url("'+v.galleryImage+'")'
    const title=query('#earth-museum-name')
    hall.replaceChildren(title)
    const form=add(hall,'form','gateLine')
    form.action='/earth-museum/index.html';form.method='post'
    const code=add(form,'input');code.name='code';code.placeholder=v.gateNote||'Enter your code';code.required=true;code.minLength=6;code.maxLength=32;code.autocomplete='off';code.setAttribute('aria-label',code.placeholder)
    const enter=add(form,'button','','→');enter.type='submit';enter.setAttribute('aria-label','Enter museum')
    document.querySelectorAll('nav a[href*="earth-museum"]').forEach(a=>a.href='/#museum')
   }
   if(drop&&v.showTeaser&&v.showDrop&&!v.cataloguePreview){
    const next=document.createElement('section');next.id='catalogue';next.className='catalogueNotice'
    add(next,'h2','',v.catalogueTitle);add(next,'p','',v.teaser);drop.after(next)
   }
  }
  const featured='feature1' in v?[v.feature1,v.feature2,v.feature3]:['signature-tee','socks','can']
  const catalogue=featured.map(id=>c.products.find(p=>p.id===id&&p.section!=='museum')).filter(Boolean)
  if(!v.showVoid){const i=catalogue.findIndex(p=>p.id==='can');if(i>=0)catalogue.splice(i,1)}
  if(drop&&v.cataloguePreview)set('#collection-title',v.catalogueTitle||'The Catalogue')
  if(drop&&!v.cataloguePreview&&catalogue.length){
   const inventory=get('/api/availability').catch(()=>null)
   set('#collection-title',v.launchTitle||'The Drop')
   const grid=add(drop,'div','officeCards')
   for(const p of catalogue){
    const card=add(grid,'article','dropCard')
    const a=add(card,'a');a.href='/pieces/'+encodeURIComponent(p.id)
    const img=add(a,'img');img.loading='lazy';img.decoding='async';img.alt=p.name
    let view=0
    img.onerror=()=>{if(++view<p.photos.length)img.src=p.photos[view].src;else {img.hidden=true;add(a,'span','missingView','Open design ↗')}}
    img.src=p.photos[0].src
    const l=add(a,'p');add(l,'span','',p.name);add(l,'span','',p.price===1?'Test ₹1':'₹'+p.price.toLocaleString('en-IN'))
    if(p.id==='can')add(card,'div','voidContents','One plain black T-shirt in a matte-black tin')
    const sizes=add(card,'div','dropSizes');sizes.setAttribute('role','group');sizes.setAttribute('aria-label',p.name+' size')
    const message=add(card,'small','dropMessage',p.price===1?'Retail price pending · private test':'Choose a size')
    message.setAttribute('role','status')
    const button=add(card,'button','dropBuy','Add to bag')
    let size='',busy=false
    button.disabled=true
    for(const value of p.sizes){
     const key=add(sizes,'button','',value);key.setAttribute('aria-pressed','false')
     inventory.then(result=>{
      if(!result?.availability)return
      const units=result.availability.find(row=>row.product_id===p.id&&row.size===value)?.stock||0
      if(units<1){
       key.disabled=true;key.title='Sold out';key.setAttribute('aria-label',value+' sold out')
       if(size===value){size='';button.disabled=true;message.textContent='Sold out in this size'}
      }
      if([...sizes.children].every(k=>k.disabled)){message.textContent='Sold out';button.disabled=true}
     })
     key.onclick=()=>{
      if(busy)return
      for(const peer of sizes.children)peer.setAttribute('aria-pressed',String(key===peer))
      size=value;button.disabled=false;message.textContent='Selected · '+size
     }
    }
    if(!p.purchasable||p.previewOnly||draft){button.hidden=sizes.hidden=true;message.textContent='Preview only';continue}
    button.onclick=async()=>{
     if(!size||busy)return
     busy=button.disabled=true;message.textContent='Checking stock…'
     try{
      const [fresh,inventory]=await Promise.all([get('/api/catalogue'),get('/api/availability')])
      const current=fresh.products.find(i=>i.id===p.id)
      if(!current?.purchasable||current.previewOnly||current.section==='museum'||!current.sizes.includes(size)||current.price!==p.price){message.textContent='Design updated. Refresh to continue.';return}
      const available=inventory.availability.find(row=>row.product_id===p.id&&row.size===size)?.stock||0
      const cart=JSON.parse(localStorage.getItem('unblak-cart')||'[]')
      const line=cart.find(item=>item.id===p.id&&item.size===size)
      if((line?.quantity||0)>=Math.min(available,9)){message.textContent=available?'Maximum quantity in bag':'Sold out in this size';return}
      if(line)line.quantity++;else cart.push({id:p.id,size,quantity:1})
      localStorage.setItem('unblak-cart',JSON.stringify(cart))
      message.textContent='Added · '+size;window.dispatchEvent(new Event('unblak-bag'))
     }catch{message.textContent='Could not update the bag. Check your connection and try again.'}
     finally{busy=button.disabled=false}
    }
   }
  }
  const extra=c.products.filter(p=>p.section==='catalogue'&&!featured.includes(p.id))
  if(drop&&!v.firstDrop&&!v.cataloguePreview&&extra.length){
   add(drop,'h3','otherDesigns','Catalogue')
   const other=add(drop,'div','officeCards otherCards')
   for(const p of extra){
    const a=add(other,'a');a.href='/pieces/'+encodeURIComponent(p.id)
    const img=add(a,'img');img.src=p.photos[0].src;img.loading='lazy';img.alt=p.name
    add(a,'p','',p.name+(p.price===1?' · Price pending':' · ₹'+p.price.toLocaleString('en-IN')))
   }
  }
  if(drop){
   const note=query('.release-note');if(note){
    show('#drop .release-note',false)
    if(v.showTimer!==false){
    const r=add(note.parentNode,'div','officeTimer')
    r.setAttribute('role','timer')
    const update=()=>{
     let seconds=Math.max(0,Math.ceil((stamp(v.deadline)-Date.now())/1000))
     const values=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60]
     r.textContent=seconds?v.teaser+'  ·  '+values.map((n,i)=>String(n).padStart(2,'0')+['d','h','m','s'][i]).join('  '):(v.afterTimer||(v.cataloguePreview?'Coming soon':''));r.hidden=!r.textContent
    };update();const timer=setInterval(()=>{update();if(Date.now()>=stamp(v.deadline))clearInterval(timer)},1000)
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()})
    }
   }
  }
  if(v.contact||v.instagram||v.terms||v.privacy||v.returns){
   const f=add(query('#main'),'footer','officeFooter')
   if(v.contact)add(f,'p','',v.contact)
   if(v.instagram){const a=add(f,'a','','Instagram ↗');a.href=v.instagram;a.rel='noopener';a.target='_blank'}
   for(const [k,label] of [['terms','Terms'],['privacy','Privacy'],['returns','Returns & delivery']])if(v[k]){const d=add(f,'details');add(d,'summary','',label);add(d,'p','',v[k])}
  }
 }
 // Wait for the Home component, including on slow devices and draft previews.
 if(!document.documentElement||document.documentElement.dataset.unblakHome==='ready')apply();
 else window.addEventListener('unblak:home-ready',apply,{once:true})
})().catch((err)=>{console.error(String(err));
 const host=document.querySelector('#drop')||document.body
 const box=document.createElement('div');box.setAttribute('role','alert');box.className='storeIssue'
 box.textContent='Collection unavailable. '
 const retry=document.createElement('button');retry.textContent='Retry';retry.onclick=()=>location.reload()
 box.appendChild(retry);host.appendChild(box)
})


;(()=>{
 if(new URLSearchParams(location.search).has('draft'))return
 const count=kind=>fetch('/api/visit?kind='+kind,{method:'POST',keepalive:true}).catch(()=>{})
 window.addEventListener('unblak-bag',()=>count('bag'))
 
})()

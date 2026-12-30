;(async()=>{
 const a=document.querySelector('a[href="#size-guide"]')
 if(!a)return
 const res=await fetch('/api/catalogue',{cache:'no-store'})
 const p=(await res.json()).products.find(p=>p.id===location.pathname.split('/').filter(Boolean).pop())
 if(!p)return
 if(p.price===1&&p.section!=='museum'){
  document.querySelectorAll('.detail-price').forEach(n=>n.textContent='₹1 · Test amount only')
 }
 if(p.id==='ub-dna')document.querySelectorAll('.detail-price').forEach(n=>n.hidden=true)
 if(p.section==='museum'){
  document.querySelectorAll('.detail-price').forEach(n=>n.hidden=true)
  if(['orbit','tee'].includes(p.id)){
   const link=document.querySelector('a[href*="earth-museum/index.html?piece="]')
   if(link){link.href='/earth-museum/index.html';link.textContent='Explore the Museum'}
  }
 }
 if(document.getElementById('size-guide'))return
 const detail=document.createElement('details'),title=document.createElement('summary'),text=document.createElement('p')
 detail.className='six-piece-info';detail.id='size-guide'
 title.textContent='Sizes'
 text.textContent=p.sizes.join('   /   ')
 const measures=(p.details||[]).filter(d=>/^size\s+/i.test(d.label))
 title.textContent=measures.length?'Garment measurements':'Available sizes'
 detail.append(title,text)
 for(const d of measures){const row=document.createElement('p');row.textContent=d.label+' · '+d.text;detail.appendChild(row)}
 document.querySelector('.six-piece-information')?.prepend(detail)
 a.textContent='View sizes ↓'
})().catch(()=>{})

;(()=>{
 if(new URLSearchParams(location.search).has('draft'))return
 const count=kind=>fetch('/api/visit?kind='+kind,{method:'POST',keepalive:true}).catch(()=>{})
 window.addEventListener('unblak-bag',()=>count('bag'))
 count('design')
})()

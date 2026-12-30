import assert from 'node:assert/strict'
const base='http://127.0.0.1:'+(process.env.PORT||3030)
const read=async(path,expected=200)=>{
 const r=await fetch(base+path,{redirect:'manual',signal:AbortSignal.timeout(10000)})
 assert.equal(r.status,expected,path+' unexpected HTTP status')
 return r
}
async function check(){
 const {products}=await (await read('/api/catalogue')).json()
 assert(products.length&&products.every(p=>p.section!=='museum'||p.previewOnly===true&&p.purchasable===false),'Check preview flags')
 assert(products.some(p=>p.id==='can'&&Number.isSafeInteger(p.price)&&p.price>0),'Check VOID')
 await (await read('/api/museum/layout',403)).arrayBuffer()
 assert((await (await read('/earth-museum/index.html')).text()).includes('Enter your code'),'Missing visitor entrance')
 const items=await (await read('/api/collector/products')).json()
 const editions=await (await read('/earth-museum/editions.json')).json()
 const assignments=items.filter(i=>i.id!=='can').map(i=>i.id)
 assert(assignments.length<=20&&assignments.every(id=>products.some(p=>p.id===id&&p.section==='museum')),'Check Museum mapping')
 if(!Object.keys(editions).length)assert(products.some(p=>p.id==='signature-tee'),'Missing drop records')
 else for(const id of assignments){
  const record=items.find(i=>i.id===id)
  assert(record&&editions[id]&&record.price===editions[id].price&&record.name===editions[id].name,'Museum price or name mismatch: '+id)
 }
 for(const path of ['/api/admin/orders','/api/collector/dashboard'])await (await read(path,403)).arrayBuffer()
 for(const path of ['/','/earth-museum/index.html','/studio/index.html'])await (await read(path)).arrayBuffer()
 console.log('Private preview ready. Exhibits:',assignments.length)
}
for(let i=0;;i++){
 try{await check();break}catch(err){
  if(i>=19||!process.argv.includes('--wait'))throw err
  await new Promise(resolve=>setTimeout(resolve,500))
 }
}

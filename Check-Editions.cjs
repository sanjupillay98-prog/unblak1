const fs=require('fs'),assert=require('assert'),vm=require('vm')
const dir='Run/public/earth-museum/',editions=require('./'+dir+'editions.json'),v=fs.readFileSync(dir+'visit.js','utf8'),map={},nodes={}
const ctx={URLSearchParams,crypto,editions,$:k=>nodes[k]??={},location:{assign:u=>assert.equal(u,'/?cart=open')},localStorage:{getItem:k=>map[k],setItem:(k,v)=>map[k]=v},window:{dispatchEvent(){},addEventListener(){}},Event,fetch:async()=>({json:async()=>editions})}
for(const id of Object.keys(editions)){
 assert(fs.existsSync('Run/public'+editions[id].img))
 vm.runInNewContext(v.slice(v.indexOf(' const edition='),v.indexOf(" $('piece').textContent")),{...ctx,p:{id}})
 nodes.collect.onclick();nodes.collect.onclick()
}
assert.equal(JSON.parse(map['ub-editions']).length,13)
assert.equal(Object.keys(editions).length,13)
const page=fs.readFileSync('Run/.next/static/chunks/app/'+fs.readdirSync('Run/.next/static/chunks/app').find(n=>n.startsWith('page-')),'utf8')
const start=page.lastIndexOf('function(',page.indexOf('localStorage.getItem("unblak-cart")'))
const end=page.indexOf('}}(',page.indexOf('Check browser storage and try again.',start))
assert(start>=0&&end>start,'Compiled VOID handler missing')
vm.runInNewContext('const addVoid='+page.slice(start,end+2)+';addVoid("M",()=>{},"can");addVoid("M",()=>{},"can")',ctx)
assert.equal(JSON.parse(map['unblak-cart'])[0].id,'can');assert.equal(JSON.parse(map['unblak-cart'])[0].quantity,2)
let rows=[],once=true
ctx.react={useState:()=>[rows,r=>rows=r],useEffect:f=>{if(once)f();once=false},createElement:(...a)=>a}
const fn=vm.runInNewContext(fs.readFileSync('Source/app/editions.js','utf8').slice(7)+';useEditions',ctx)
fn(ctx.react)
setTimeout(()=>{const bag=fn(ctx.react);assert.equal(bag.count,13);assert(!JSON.stringify(bag.view).includes('Made to Order')&&JSON.stringify(bag.view).includes('Museum selection'));for(let i=13;i>0;i--){fn(ctx.react).view[2][3][4][1].onClick();assert.equal(rows.length,i-1)} console.log('PASS  13 additions, duplicates, removals and VOID size quantities')},20)

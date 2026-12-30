import {readdirSync} from 'node:fs'
// Only called inside the initial seed transaction. Never rewrite an owner's saved catalogue.
export function prepareDrop(db,demo){
 const museum=process.env.UNBLAK_INVITE==='1'
 const existing=id=>JSON.parse(db.prepare('SELECT product_json FROM product_catalogue WHERE id=?').get(id).product_json)
 const gallery=(id,views)=>views.map(v=>({src:'/img/gallery/'+id+'-'+v+'.webp',label:v.replaceAll('-',' '),alt:id+' · '+v,caption:''}))
 const folder=id=>readdirSync('public/img/phase6/'+id).filter(f=>f.endsWith('.webp')).sort().map(f=>{
  const label=f.replace(/^(orbit-|[0-9]+_)/,'').replace(/\.webp$/,'').replaceAll('_',' ')
  return {src:'/img/phase6/'+id+'/'+f,label,alt:id+' · '+label,caption:''}
 })
 const sizes=['S','M','L','XL','XXL']
 const archive={price:1,section:'museum',previewOnly:true,purchasable:false,category:'Collectibles',sizes:['One Size'],details:[],editionLimit:500,subtitle:'MADE ON EARTH',priceDetail:'Archive'}
 const launch={...archive,section:'catalogue',previewOnly:!demo,purchasable:demo,priceDetail:'Private test checkout'}
 const items=[
 {...launch,id:'signature-tee',name:'Premium Boxy T-shirt',category:'Tees',sizes,price:6500,description:'A black boxy tee with two quiet signatures. UNBLAK on the right sleeve. MADE ON EARTH on the left.',photos:gallery('signature-tee',['front','back','wordmark','signature','collar','fabric'])},
 {...launch,id:'socks',name:'Cushion Core Socks',category:'Socks',sizes:existing('socks').sizes,description:'Ribbed black socks with a cushioned sole and embroidery at the back of the cuff.',photos:folder('socks'),priceDetail:'Test amount only · retail price pending'},
 {...archive,id:'tee',name:'LAST WORD',category:'Tees',sizes,price:7500,photos:gallery('tee',['flatlay','rear-angle','ribbed-collar','hem']),description:'A study in black, from the ribbed collar to the finished hem.'},
 {...archive,id:'orbit',name:'ORBIT',photos:folder('orbit'),description:'An archived object from the UNBLAK collection.'}]
 for(const [i,p] of items.entries()){
  if(museum&&p.id==='socks')continue
  if(p.id==='socks')db.prepare('UPDATE product_catalogue SET product_json=?,sort_order=? WHERE id=?').run(JSON.stringify(p),i+1,p.id)
  else db.prepare('INSERT INTO product_catalogue(id,product_json,active,sort_order,revision) VALUES(?,?,1,?,1)').run(p.id,JSON.stringify(p),i+1)
  if(demo&&p.section==='catalogue')for(const size of p.sizes)db.prepare('INSERT INTO inventory(product_id,size,stock) VALUES(?,?,?)').run(p.id,size,3)
 }
 const ids=['tribe','tracksuit-01','','guest-list','','deep-cover','jorts','blueprint','','double-life','','negative-space','freeform','','polarity','','fault-line','','wild-form','']
 if(museum)ids[2]='socks'
 const museumSlots=ids.map((productId,i)=>({productId,active:!!productId,image:i===0?'/img/museum/warli-cypher-cutout.webp':'',note:'',light:['jorts','blueprint'].includes(productId)?1.12:1}))
 const content=JSON.stringify({headline:'UNBLAK',subline:'MADE ON EARTH',heroImage:'/img/event-horizon.webp',museumTitle:'UNBLAK MUSEUM',museumText:'Explore the collection.',museumSlots})
 db.prepare("INSERT INTO site_content(id,draft,published,revision,last_action) VALUES(1,?,?,1,'publish')").run(content,content)
}

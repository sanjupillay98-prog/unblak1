export function useEditions(React){
 const [rows,setRows]=React.useState([]);
 React.useEffect(()=>{
 let active=true;
 const refresh=()=>fetch('/earth-museum/editions.json',{cache:'no-store'}).then(r=>r.json()).then(data=>{
 const saved=JSON.parse(localStorage.getItem('ub-editions')||'[]');
 if(!Array.isArray(saved)||!active)return;
 const ids=[...new Set(saved)].filter(id=>typeof id==='string'&&Object.hasOwn(data,id));
 if(ids.length!==saved.length)try{localStorage.setItem('ub-editions',JSON.stringify(ids))}catch{}
 if(active)setRows([...new Set(ids)].filter(id=>Object.hasOwn(data,id)).map(id=>({...data[id],id})))
 }).catch(()=>{});
 refresh();window.addEventListener('storage',refresh);window.addEventListener('pageshow',refresh);
 return ()=>{active=false;window.removeEventListener('storage',refresh);window.removeEventListener('pageshow',refresh)}
 },[]);
 const h=React.createElement,money=v=>'₹'+v.toLocaleString('en-IN');
 function remove(id){
 try{const next=rows.filter(p=>p.id!==id);localStorage.setItem('ub-editions',JSON.stringify(next.map(p=>p.id)));setRows(next)}
 catch{alert('Unable to update bag')}
 }
 return {count:rows.length,view:rows.length?h('section',{'aria-label':'Museum selection'},
 ...rows.map(p=>h('article',{key:p.id,className:'six-line six-bag-line',style:{marginBottom:20}},
 h('div',{className:'six-bag-photo'},h('img',{src:p.img,alt:p.name})),
 h('div',{className:'six-bag-item'},h('div',{className:'six-bag-item-top'},h('strong',null,p.name),h('strong',null,money(p.price))),
 h('p',{style:{color:'#d8c5a1',margin:'12px 0',letterSpacing:1}},'Museum selection'),
 h('button',{className:'six-link',onClick:()=>remove(p.id)},'Remove')))),
 h('strong',null,'Museum subtotal  ·  '+money(rows.reduce((v,p)=>v+p.price,0))),
 h('p',{style:{fontSize:13,margin:'12px 0',color:'#bbb'}},'Choose sizes and request a call. No payment is required.'),
 h('a',{className:'six-cta',style:{display:'block',textAlign:'center',padding:16,marginBottom:12,background:'#eee9de',color:'#111'},href:'/studio/index.html'},'Review selection'),h('a',{className:'six-link',href:'/earth-museum/index.html'},'Return to Museum')):null}
}

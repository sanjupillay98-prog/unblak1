import type { Product } from "./drop";
export const launchIds = ["signature-tee","socks","can"] as const;
export function featuredPieces(products: Product[]) {
  return launchIds.flatMap(id=>products.find(p=>p.id===id)??[]);
}
const aliases:Record<string,string[]>={
  tshirt:["tee","tees"],tshirts:["tee","tees"],tee:["tee","tees"],tees:["tee","tees"],shorts:["jorts","shorts"],jorts:["jorts","shorts"],sock:["sock","socks"],socks:["sock","socks"],track:["tracksuit","tracksuits"],tracksuit:["tracksuit","tracksuits"],tracksuits:["tracksuit","tracksuits"],keyring:["keychain","keyring"],keyrings:["keychain","keyring"],keychains:["keychain","keyring"],bandanas:["bandana","bandanas"],bandana:["bandana","bandanas"]
};
const ignored=new Set(["show","me","the","a","some","for","and","in","with","of","find","please"]);
function normalize(value:string){return value.toLowerCase().replace(/\bt[\s-]*shirts?\b/g,"tshirt").replace(/[^a-z0-9]+/g," ").trim()}
export function searchPieces(products:Product[],query:string):Product[]{
  const raw=query.slice(0,120);
  const budget=/\b(under|below|less than|up to|max|at most)\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*)(?:\.(\d+))?\s*(k)?\b/i;
  const match=raw.match(budget);
  if(match){
    const amount=Number(match[2].replace(/,/g,"")+"."+(match[3]||"0"))*(match[4]?1000:1);
    const exclusive=/^(under|below|less than)$/i.test(match[1]);
    products=products.filter(p=>exclusive?p.price<amount:p.price<=amount);
  }
  const normalized=normalize(raw.replace(budget," ")).replace(/\bshirts?\b/g,"tshirt");
  const words=normalized.split(/\s+/).filter(w=>w&&!ignored.has(w));
  if(!words.length)return products.slice();
  return products.map((p,index)=>{
    const name=normalize(p.name),category=normalize(p.category);
    const fields=[name,category,normalize([p.subtitle,p.description,p.priceDetail,...p.details.flatMap(d=>[d.label,d.text]),...p.sizes].join(" "))];
    const scores=words.map(word=>Math.max(0,...(aliases[word]??[word]).map(term=>Math.max(0,...fields.map((field,i)=>{
      const tokens=field.split(" ");return tokens.includes(term)?[12,8,3][i]:term.length>=3&&tokens.some(t=>t.startsWith(term))?[7,5,1][i]:0;
    })))));
    return {p,index,score:scores.every(Boolean)?scores.reduce((a,b)=>a+b,0)+(name.includes(normalized)?20:0):-1};
  }).filter(x=>x.score>=0).sort((a,b)=>b.score-a.score||a.index-b.index).map(x=>x.p);
}
export function recentIds(raw:unknown):string[]{return Array.isArray(raw)?Array.from(new Set(raw.filter((v):v is string=>typeof v==="string"&&v.length<=100))).slice(0,8):[]}
const pairings:Record<string,string[]>={can:["socks","jorts","orbit"],tee:["jorts","socks","orbit"],"signature-tee":["jorts","socks","tribe"],jorts:["signature-tee","tee","socks"],"tracksuit-01":["socks","orbit","tribe"],socks:["signature-tee","tracksuit-01","jorts"],tribe:["signature-tee","jorts","orbit"],orbit:["can","tracksuit-01","tribe"]};
export function pairPieces(product:Product,products:Product[]):Product[]{return (pairings[product.id]??[]).filter(id=>id!==product.id).flatMap(id=>products.filter(p=>p.id===id)).slice(0,3)}

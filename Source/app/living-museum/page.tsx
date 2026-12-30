import {redirect} from 'next/navigation';
export default async function Museum({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  redirect('/earth-museum/index.html'+((await searchParams).preview==='1'?'?preview=1':''));
}

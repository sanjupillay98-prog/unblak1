// Preserve existing JSON character limits while bounding the incoming stream.
type Result = {ok:true;value:string} | {ok:false;status:400|413;message:string};
export async function readAdminText(request:Request,maxChars:number):Promise<Result>{
 const invalid=():Result=>({ok:false,status:400,message:"Invalid request."});
 const large=():Result=>({ok:false,status:413,message:"Request too large."});
 const reader=request.body?.getReader();
 if(!reader)return invalid();
 const decoder=new TextDecoder("utf-8",{fatal:true});
 let size=0,raw="";
 try{
  while(true){
   const {done,value}=await reader.read();if(done)break;
   size+=value.byteLength;
   if(size>maxChars*3){void reader.cancel().catch(()=>{});return large();}
   raw+=decoder.decode(value,{stream:true});
   if(raw.length>maxChars){void reader.cancel().catch(()=>{});return large();}
  }
  raw+=decoder.decode();
  if(raw.length>maxChars)return large();
  return {ok:true,value:raw};
 }catch{void reader.cancel().catch(()=>{});return invalid();}
 finally{reader.releaseLock();}
}

// Bound JSON request bodies before parsing, without changing existing character limits.
type JsonResult = {ok:true; value:Record<string,unknown>} | {ok:false; status:400|413; message:string};
export async function readJsonObject(request:Request, maxChars:number):Promise<JsonResult> {
 const invalid = ():JsonResult => ({ok:false,status:400,message:"Invalid JSON request."});
 const large = ():JsonResult => ({ok:false,status:413,message:"Request too large."});
 // Allow the existing character limit for UTF-8 names and addresses, but bound memory while reading.
 const maxBytes=maxChars*3;
 const reader=request.body?.getReader();
 if(!reader)return invalid();
 let size=0, raw="";
 const decoder=new TextDecoder("utf-8",{fatal:true});
 try {
  while(true){
   const {done,value}=await reader.read();
   if(done)break;
   size+=value.byteLength;
   if(size>maxBytes){void reader.cancel().catch(()=>{});return large();}
   raw+=decoder.decode(value,{stream:true});
   if(raw.length>maxChars){void reader.cancel().catch(()=>{});return large();}
  }
  raw+=decoder.decode();
  if(raw.length>maxChars)return large();
  const parsed:unknown=JSON.parse(raw);
  if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))return invalid();
  return {ok:true,value:parsed as Record<string,unknown>};
 } catch {void reader.cancel().catch(()=>{});return invalid();}
 finally {reader.releaseLock();}
}

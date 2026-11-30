/** Keep an unknown server's pack capability single-flight across failed probes.
 * The caller owns request timeouts, tile checksums and retry policy. */
export type DetailPack = Readonly<{file:string;bytes:number}>;
export type DetailSpan = Readonly<{offset:number;bytes:number}>;
type Body = Readonly<{res:Pick<Response,'status'|'headers'>;body:ArrayBuffer}>;
export type FetchDetailRange = (name:string,header:string)=>Promise<Body>;
type State = {probedRange:boolean;full?:ArrayBuffer;probe?:Promise<void>};

export class DetailPacks {
 private readonly states = new Map<string,State>();
 private readonly request:FetchDetailRange;
 constructor(request:FetchDetailRange){this.request=request;}
 async bytes(pack:DetailPack,span:DetailSpan){
  const {file,bytes:total}=pack,{offset,bytes}=span;
  const stop=offset+bytes;
  if(typeof file!=='string'||!file||![total,offset,bytes,stop].every(Number.isSafeInteger)||
     total<1||offset<0||bytes<1||stop>total)throw Error('Invalid detail pack span');
  const key=JSON.stringify([file,total]),state=this.states.get(key)??{probedRange:false};
  this.states.set(key,state);
  const slice=(x:ArrayBuffer)=>x.slice(offset,stop);
  const load=async()=>{
   const end=stop-1,{res,body}=await this.request(file,'bytes='+offset+'-'+end);
   if(res.status===200&&body.byteLength===total){
    // Unknown-range mode admits just one whole body. If a server changes
    // behavior after a valid Range response, the first whole body wins.
    state.full??=body;return slice(state.full);
   }
   if(res.status===206&&body.byteLength===bytes&&res.headers.get('content-range')==='bytes '+offset+'-'+end+'/'+total){
    state.probedRange=true;return body;
   }
   throw Error('Invalid detail pack response');
  };
  for(;;){
   if(state.full)return slice(state.full);
   if(state.probedRange)return load();
   if(state.probe){await state.probe;continue;}
   let wake!:()=>void;
   const probe=new Promise<void>(resolve=>{wake=resolve;});
   state.probe=probe;
   try{return await load();}
   finally{
    // A rejected response does not teach us how the server handles Range.
    // Clearing the lease before waking waiters makes the next request the
    // sole replacement probe, without issuing a retry for its predecessor.
    if(state.probe===probe)state.probe=undefined;
    wake();
   }
  }
 }
}

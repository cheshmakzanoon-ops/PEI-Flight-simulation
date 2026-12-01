import {buildWallGeometry,loadWallArchive,prepareQueensWallActor,queensBankSha,verifiedWallGzip} from './actor.ts';
import type {QueensWallConfig} from './actor.ts';
import {PINS as FRONT} from './pins.generated.ts';
import {RETURN_PINS as BOTH,SUFFIX} from './return-pins.generated.ts';
type Actor=NonNullable<Awaited<ReturnType<typeof prepareQueensWallActor>>>;

/** The new surface is an optional suffix; it cannot replace a ready frontage
 * until both original and new signed banks have combined successfully. */
export async function joinedReturnPayload(prefix:(name:string)=>Uint8Array<ArrayBuffer>|undefined,
 compressedSuffix:Uint8Array<ArrayBuffer>,signal:AbortSignal){
 const suffix=await verifiedWallGzip(compressedSuffix,SUFFIX,signal);
 if(!suffix)return;
 const output=new Uint8Array(BOTH.rawBytes);
 for(const [i,end] of BOTH.attrs.entries()){
  if(signal.aborted)return;
  const start=FRONT.attrs[i],side=SUFFIX.attrs[i],a=prefix(start.name);
  if(!a||start.name!==side.name||start.name!==end.name||start.type!==side.type||start.type!==end.type||
   start.size!==side.size||start.size!==end.size||a.length!==start.bytes||
   start.bytes+side.bytes!==end.bytes||end.offset+end.bytes>output.length||
   await queensBankSha(a)!==start.sha)return;
  const b=suffix.slice(side.offset,side.offset+side.bytes);
  if(b.length!==side.bytes||await queensBankSha(b)!==side.sha)return;
  output.set(a,end.offset);output.set(b,end.offset+start.bytes);
  if(await queensBankSha(output.slice(end.offset,end.offset+end.bytes))!==end.sha)return;
 }
 return !signal.aborted&&await queensBankSha(output)===BOTH.rawSHA?output:undefined;
}

export async function prepareQueensReturn(o:QueensWallConfig,front:Actor){
 if(!front.live()||o.signal.aborted||!o.permit())return;
 return prepareQueensWallActor(o,{pins:BOTH,build:async signal=>{
  const served=await loadWallArchive(new URL('./QUEENS-RETURN-SUFFIX.rgpack',import.meta.url),SUFFIX.transferBytes,signal);
  if(!served||!front.live()||!o.permit())return;
  const joined=await joinedReturnPayload(front.copyAuthored,served,signal);
  if(!joined||!front.live()||!o.permit())return;
  return buildWallGeometry(joined,BOTH,signal);
 }});
}

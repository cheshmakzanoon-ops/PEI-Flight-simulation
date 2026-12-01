import type {Face148} from './finish148.ts';
import {loadSignedTail,optionalSigned,type Pack,type Tail} from './tail-reader.ts';

type Bank = Readonly<{type:'Float32Array'|'Uint8Array'|'Int16Array';size:number;nBytes:number;sha:string}>;
export type Authority148=Readonly<{
 tail:Pack; candidateE:Readonly<{count:number;sha:string}>;
 banks:Readonly<Record<string,Bank>>;
 faces:readonly Face148[];
}>;
export type Variant148=Readonly<{pin:Authority148;tail:Tail}>;
export function read148(url:URL,pin:Authority148,signal:AbortSignal,origin=location.origin,request=fetch) {
 return optionalSigned(signal,async s=>{
  const tail=await loadSignedTail(url,pin.tail,'S1480001',s,origin,request);
  return tail?{pin,tail}:undefined;
 },8000);
}

import {BufferAttribute} from 'three';
import {loadSignedTail,optionalSigned,type Pack} from '../summerside-block/tail-reader.ts';

export function readNorthStreetPack(url:URL,pin:Pack,signal:AbortSignal,origin=location.origin,request=fetch){
 return optionalSigned(signal,async own=>{
  const art=await loadSignedTail(url,pin,'R1538001',own,origin,request);
  if(!art||pin.rows!==630||!art.position||!art.normal||!art.color||!art.uv||!art.r1538Look)return;
  return {position:art.position,normal:art.normal,color:art.color,uv:art.uv,r1538Look:art.r1538Look,
   topFlag:new BufferAttribute(new Float32Array(630),1,false),
   facadeStyle:new BufferAttribute(new Uint8Array(630),1,false),
   townWallFit:new BufferAttribute(new Int16Array(630*3),3,false)};
 },8000);
}

/** Detached immutable capability; no sidecar or game UI is shipped by this module. */
export const FinishRole={Stock:0,House:1,Residential:2,Row:3,Apartments:4,School:5} as const;
export type FinishRole=typeof FinishRole[keyof typeof FinishRole];
type Tile={sourceRows:number;wire:string;flags:Uint8Array};
const present=/^q[0-3]{1,14}$/;
const digest=(a:Uint8Array)=>Array.from(a,b=>b.toString(16).padStart(2,'0')).join('');
const nativeAtlas='538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557';
const datedMap='a194019961a640669474f9679a23a8fb9a7522d3ff08f0852e61c4d20d6d4bd7';
export type FacadeRoleCatalog={
 readonly candidateCount:number;
 readonly chunkCount:number;
 lookup(tile:string,wire:string,oldDecodedRowCount:number,atlas:string):((ordinal:number)=>FinishRole)|undefined;
};
function decodeOwned(raw:Uint8Array):FacadeRoleCatalog|undefined{
 if(raw.length<77||raw.length>1_000_000)return;
 const dv=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
 if(dv.getUint32(0)!==0x50454631||raw[4]!==1||digest(raw.subarray(11,43))!==nativeAtlas||digest(raw.subarray(43,75))!==datedMap)return;
 const T=dv.getUint16(5,true),n=dv.getUint32(7,true);
 if(T<1||T>295||n<T||n>85866)return;
 const lookup=new Map<string,Tile>();
 let last='',at=75,total=0;
 const decoder=new TextDecoder('ascii',{fatal:true});
 for(let i=0;i<T;i++){
  const idN=raw[at++];
  if(!idN||idN>15||at+idN+36>raw.length)return;
  const id=decoder.decode(raw.subarray(at,at+idN));at+=idN;
  if(!present.test(id)||id<=last||id==='q1200031')return;
  last=id;
  const sourceRows=dv.getUint16(at,true),count=dv.getUint16(at+2,true);at+=4;
  if(!sourceRows||sourceRows>=8192||!count||count>sourceRows||at+32+2*count>raw.length)return;
  const wire=digest(raw.subarray(at,at+32));at+=32;
  if(!/[^0]/.test(wire))return;
  const flags=new Uint8Array(sourceRows);
  let prev=-1;
  for(let j=0;j<count;j++){
   const word=dv.getUint16(at,true),role=word&7,ordinal=word>>>3;at+=2;
   if(!role||role>5||ordinal<=prev||ordinal>=sourceRows)return;
   prev=ordinal;flags[ordinal]=role;
  }
  total+=count;
  lookup.set(id,{sourceRows,wire,flags});
 }
 if(at!==raw.length||n!==total)return;
 return {
  candidateCount:n,chunkCount:T,
  lookup(id,wire,rows,atlas){
   if(atlas!==nativeAtlas)return;
   const t=lookup.get(id);
   if(!t||t.wire!==wire||t.sourceRows!==rows)return;
   return (ordinal)=>Number.isSafeInteger(ordinal)&&ordinal>=0&&ordinal<rows?t.flags[ordinal] as FinishRole:FinishRole.Stock;
  }
 };
}
export async function authenticateFacadeRoleCandidates(raw:Uint8Array,authority:string){
 // Authority is immutable caller-owned and always compared before decoding. The
 // original allocation/atlas remains untouched on unavailable or drifted input.
 if(!/^[0-9a-f]{64}$/.test(authority)||!globalThis.crypto?.subtle||raw.length<77||raw.length>1_000_000)return;
 const stable=Uint8Array.from(raw);
 try{
  const h=digest(new Uint8Array(await crypto.subtle.digest('SHA-256',stable)));
  if(h===authority)return decodeOwned(stable);
 }catch{return;}
}

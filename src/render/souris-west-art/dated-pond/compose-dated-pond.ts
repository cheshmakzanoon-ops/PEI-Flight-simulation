import {BufferGeometry,BufferAttribute,Vector3} from 'three';
type F32=Float32Array;type Lane=F32|Uint8Array|Uint16Array|Int16Array;
type P=readonly [number,number,number];type T=readonly [number,number,number];
type Meta=Readonly<{type:'f32'|'u8'|'u16'|'i16';width:number;bytes:number;sha:string;normalized:false}>;
type Shape=Readonly<{
 kind:string;
 source:{rows:readonly [number,number];existingElementSlots:readonly [number,number];modelTranslationXZ:readonly [number,number];sharedArchiveBanks:Readonly<Record<string,Meta>>};
 toes:readonly P[];roof:readonly P[];roofIndices:readonly T[];floorIndices:readonly T[];boundary:readonly (readonly [number,number])[];
}>;
const pinned=Object.freeze({sha:'56f3317316ef43ed30215c37d19f0dab8fa20fa048a1d3b99a29d88cc437f69c',bytes:108090,kind:'DETACHED-SOURIS-189-NATIVE-ANCHORED-SHADER-SAFE-F32'});
// Representative painted color from the dated documented range. This is not a sampled texture.
const illustratedPaleRoof=Object.freeze([.275,.286,.298] as const);
const type={f32:Float32Array,u8:Uint8Array,u16:Uint16Array,i16:Int16Array} as const;
const fields=['color','facadeStyle','normal','position','sr296Part','swSiding','topFlag','townWallFit','uv'];
const pinc=(a:Uint8Array)=>crypto.subtle.digest('SHA-256',Uint8Array.from(a)).then(r=>Array.from(new Uint8Array(r),b=>b.toString(16).padStart(2,'0')).join(''));
function need(v:unknown,msg:string):asserts v{if(!v)throw Error(msg);}
/** A signed no-draw geometry composition for this exact pre-existing Q bank.
 * Security, installation, fallback and retention belong to its caller during Dispatch.
 * This composer cannot enable anything or mutate the incumbent. */
export async function composeDatedPond(shapeBytes:Uint8Array,archived:Readonly<Record<string,Lane>>){
 need(pinned&&shapeBytes.length===pinned.bytes,'wrong detached shape size');
 const raw=Uint8Array.from(shapeBytes);need(await pinc(raw)===pinned.sha,'wrong detached shape bytes');
 const s=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw)) as Shape,marks=s.source.sharedArchiveBanks;
 need(s.kind===pinned.kind&&s.roof.length===744&&s.toes.length===744&&
      s.roofIndices.length===1326&&s.floorIndices.length===158&&s.boundary.length===160,'wrong detached native anchor shape');
 const lanes=[...fields,'E'],base:Record<string,Lane>={};
 need(Object.keys(archived).length===lanes.length,'foreign owner or missing original bank');
 for(const k of lanes){const a=archived[k],m=marks[k];need(m&&a instanceof type[m.type]&&a.byteLength===m.bytes&&m.normalized===false,'wrong original ABI '+k);base[k]=a.slice();}
 await Promise.all(lanes.map(async k=>need(await pinc(new Uint8Array(base[k].buffer))===marks[k].sha,'wrong original native words '+k)));
 const [lo,hi]=s.source.rows,[e0,e1]=s.source.existingElementSlots;
 const old=base.E as Uint16Array;
 for (let i=0;i<old.length;i++)need((old[i]>=lo&&old[i]<hi)===(i>=e0&&i<e1),'stock/owned E ranges crossed');
 const baseCount=base.position.length/3,p=new Vector3(),q=new Vector3(),n=new Vector3();
 const roofNormals=Array.from({length:s.roof.length},()=>new Vector3());
 for(const [a,b,c]of s.roofIndices){
  p.fromArray(s.roof[b]).sub(q.fromArray(s.roof[a]));
  n.fromArray(s.roof[c]).sub(q).cross(p).negate();
  need(n.y>0,'new actual signed roof normal inverted');
  for(const i of[a,b,c])roofNormals[i].add(n);
 }
 const palette=(roof:boolean)=>{
  const colors=base.color as Float32Array, tops=base.topFlag as Float32Array;
  for(let i=lo;i<hi;i++)if(tops[i]===Number(roof))return Array.from(colors.subarray(i*3,i*3+3));
  throw Error('old roof/side palette missing');
 };
 const top=illustratedPaleRoof,side=palette(false);
 const suffix=Object.fromEntries(fields.map(k=>[k,[] as number[]]));
 const add=(point:P,norm:Vector3,t:boolean,uv:readonly [number,number])=>{
  const idx=suffix.position.length/3;
  need(norm.lengthSq()>.99&&norm.lengthSq()<1.01,'detached nonunit physical normal');
  suffix.position.push(...point);suffix.normal.push(...norm.toArray());suffix.uv.push(...uv);
  suffix.color.push(...(t?top:side));suffix.topFlag.push(Number(t));suffix.facadeStyle.push(0);
  suffix.sr296Part.push(0,0);suffix.swSiding.push(0,0,0,0);suffix.townWallFit.push(0,0,0);
  return idx+baseCount;
 };
 const indices:number[]=[];
 for(let i=0;i<s.roof.length;i++)add(s.roof[i],roofNormals[i].normalize(),true,[0,0]);
 for(const t of s.roofIndices)indices.push(...t.map(i=>i+baseCount));
 const seats=new Map<number,number>();
 for(const t of s.floorIndices)for(const i of t){
  let ix=seats.get(i);if(ix===undefined){ix=add(s.toes[i],new Vector3(0,-1,0),false,[0,0]);seats.set(i,ix);}
  indices.push(ix);
 }
 for(const [a,b]of s.boundary){
  const direction=new Vector3(s.toes[a][2]-s.toes[b][2],0,s.toes[b][0]-s.toes[a][0]).normalize();
  // The invariant U=0 is outside the inherited procedural window mask. No fabricated openings.
  // To isolate shape, a future flat control uses this SAME finish and wall UV contract.
  const ix=add(s.roof[b],direction,false,[0,s.roof[b][1]-s.toes[b][1]]);
  add(s.roof[a],direction,false,[0,s.roof[a][1]-s.toes[a][1]]);
  add(s.toes[a],direction,false,[0,0]);add(s.toes[b],direction,false,[0,0]);
  indices.push(ix,ix+1,ix+2,ix,ix+2,ix+3);
 }
 need(indices.length===1804*3&&e1-e0===156&&suffix.position.length===1544*3&&baseCount+1544<65535,'unexpected detached physical draw count');
 const candidate=new BufferGeometry();
 for(const k of fields){
  const a=base[k], m=marks[k], b=new type[m.type](a.length+suffix[k].length);
  b.set(a,0);b.set(suffix[k],a.length);
  candidate.setAttribute(k,new BufferAttribute(b,m.width,false));
 }
 const e=new Uint16Array(old.length-(e1-e0)+indices.length);
 e.set(old.subarray(0,e0));e.set(indices,e0);e.set(old.subarray(e1),e0+indices.length);
 candidate.setIndex(new BufferAttribute(e,1));
 candidate.computeBoundingBox();candidate.computeBoundingSphere();
 return {geometry:candidate,oldElementWords:old.length,newElementWords:e.length,nativeOrigin:s.source.modelTranslationXZ,
  protectedPositionPrefixRows:baseCount,addedRows:1544,removedOriginalOwnerRows:156};
}

import {BufferAttribute,BufferGeometry,Float32BufferAttribute,Mesh,ShaderMaterial} from 'three';
import {ST_DAVIDS as Q} from '../render/st-davids/source.generated.ts';
import {schoolFinishShader} from '../render/school-wall-finish.ts';
import {georgetownSchoolFinish} from '../render/georgetown-school-finish.generated.ts';
import {stDavidsDrawAllows,stDavidsOwnerBytes} from '../render/st-davids/admit.ts';
import {forkLiveShaderUniforms} from '../render/live-shader-uniforms.ts';
import {attachWallV2} from './wall-art-v2.ts';
import {shellWallLane} from './wall-layout.ts';

export const SITE='georgetown-low', QUERY='?departure=georgetown-low&diagnostics';
export const WINDOWS=[320,500] as const;
export const EXCLUDED=[67,106,130,137,148,182,203,338] as const;
export const COLORS=[[11,244,143],[248,19,117]] as const;
export const NAMES=['position','normal','uv','color','topFlag','facadeStyle'] as const;
export const MIN_AGL=35, GATE=Object.freeze({rowPixels:32,commonRows:5,strong:300,strongCode:3});
const NAMED_FACES=Object.values(georgetownSchoolFinish.walls).map(w=>w.span);
const WIRE={tile:Q.tile,offset:Q.offset,bytes:Q.size,count:Q.count,atlas:Q.atlas,chunk:Q.chunk};
export const SOURCE=Object.freeze(WIRE);
type Row=Readonly<{start:number;end:number;ordinal:number}>;
type Roster={rows:readonly (Row & {enabled:boolean})[];allowed:ReadonlySet<number>};
export type PaintOwner={mesh:Mesh;stockGeom:BufferGeometry;generic:ShaderMaterial;roster:Roster;still:()=>boolean};
export type Grant=Readonly<{scope:string;origin:string;query:string;source:string;build:string;review:string;nonce:string}>;
export const SCOPE='one detached Georgetown ordinary V2 matched lab only';
export function auditedGrant(x:unknown,loc:Pick<Location,'origin'|'pathname'|'search'|'hash'>):Grant|undefined{
 if(!x||typeof x!=='object'||!Object.isFrozen(x))return;
 const q=x as Grant;
 if(Object.keys(q).sort().join()!=='build,nonce,origin,query,review,scope,source'||q.origin!==loc.origin||!/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/.test(q.origin)||
  loc.pathname!=='/'||loc.hash||loc.search!==QUERY||q.query!==QUERY||q.scope!==SCOPE||!/^([a-f0-9]{32})$/.test(q.nonce)||
  ![q.source,q.build,q.review].every(h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h)))return;
 return q;
}
const exact=(lo:number,hi:number)=>Number.isSafeInteger(lo)&&Number.isSafeInteger(hi)&&lo%3===0&&hi%3===0&&lo<=hi;
function overlaps(lo:number,hi:number,a:number,b:number){return lo<b&&a<hi;}
export function studyRows(starts:readonly number[],eligible:ReadonlySet<number>):Roster|undefined{
 if(starts.length!==Q.count+1||starts[0]!==0||starts.at(-1)!==Q.vertices||
    starts.some((s,i)=>i>0&&!exact(starts[i-1],s)))return;
 // Empty original skipped rows stay empty, preserving every independent source ordinal.
 if(starts[Q.ordinal]!==Q.start||starts[Q.ordinal+1]!==Q.end)return;
 const rows: (Row&{enabled:boolean})[]=[],allowed=new Set<number>();
 for(let i=0;i<Q.count;i++){
  const start=starts[i],end=starts[i+1],enabled=eligible.has(i)&&!(EXCLUDED as readonly number[]).includes(i)&&
   !NAMED_FACES.some(([a,b])=>overlaps(start,end,a,b));
  if(start===end)continue;
  if(enabled)allowed.add(i);
  rows.push({ordinal:i,start,end,enabled});
 }
 return {rows,allowed};
}
type AttributePin={name:string;attr:BufferAttribute;array:BufferAttribute['array'];version:number;count:number;size:number;normalized:boolean};
function snapshot(g:BufferGeometry){
 const keys=Object.keys(g.attributes).sort().join();
 if(keys!==[...NAMES].sort().join()||g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity)return;
 const out:AttributePin[]=[];
 for(const name of NAMES){
  const attr=g.getAttribute(name);
  if(!(attr instanceof BufferAttribute)||attr.count!==Q.vertices)return;
  out.push({name,attr,array:attr.array,version:attr.version,count:attr.count,size:attr.itemSize,normalized:attr.normalized});
 }
 return out;
}
export async function registerOrdinary(q:PaintOwner,wire:ArrayBuffer){
 const a=snapshot(q.stockGeom);
 if(!a||q.mesh.geometry!==q.stockGeom||q.mesh.material!==q.generic||q.stockGeom.index||
   !q.still()||!await stDavidsOwnerBytes(wire)||!await stDavidsDrawAllows(q.mesh,[Q.start,Q.end],q.stockGeom)||!q.still())return;
 // Preserve construction-born bytes and attributes across both the old pass and native lesson.
 const same=(g:BufferGeometry)=>!!snapshot(g)&&a.every(v=>g.getAttribute(v.name)===v.attr&&v.attr.array===v.array&&
  v.attr.version===v.version&&v.attr.count===v.count&&v.attr.itemSize===v.size&&v.attr.normalized===v.normalized);
 const lane=shellWallLane(q.stockGeom,q.roster.rows,q.mesh.position.x,q.mesh.position.z);
 if(!lane)return;
 const sourceFaces:{ordinal:number;shape:number;start:number}[]=[];
 const data=lane.attribute.array;
 for(const [j,r] of q.roster.rows.entries()){
  if(!r.enabled){data.fill(0,r.start*4,r.end*4);continue;}
  const s=lane.summary[j];
  if(s.shape>0&&s.primary!==0)return;
  if(s.shape===0||!('faces' in s)||!s.faces)continue;
  for(const f of s.faces)sourceFaces.push({ordinal:r.ordinal,shape:s.shape,start:f.lo});
 }
 if(new Set(sourceFaces.map(x=>x.ordinal)).size<8||!sourceFaces.length||!q.still())return;
 return {...q,wire:Q.chunk,same,lane:lane.attribute,sourceFaces};
}
export type ReadyOwner=NonNullable<Awaited<ReturnType<typeof registerOrdinary>>>;
export function originalChurchIndex(g:BufferGeometry){
 const a=g.index;
 return a&&a.array instanceof Uint16Array&&a.count===Q.vertices-(Q.end-Q.start)&&a.itemSize===1&&!a.normalized&&
  a.array.every((v,i)=>v===(i<Q.start?i:i+(Q.end-Q.start)))?a:undefined;
}
const bytes=(a:BufferAttribute)=>new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);
function sameBytes(a:Uint8Array,b:Uint8Array){return a.length===b.length&&a.every((v,i)=>v===b[i]);}
function equalOwned(a:BufferAttribute,b:BufferAttribute){
 return a!==b&&a.array!==b.array&&a.array.buffer!==b.array.buffer&&a.array.constructor===b.array.constructor&&a.count===b.count&&
  a.itemSize===b.itemSize&&a.normalized===b.normalized&&sameBytes(bytes(a),bytes(b));
}
export function ownedAlternate(g:BufferGeometry,lane:Float32BufferAttribute){
 if(!snapshot(g)||!originalChurchIndex(g)||lane.count!==Q.vertices||lane.itemSize!==4||lane.normalized)return;
 const alt=g.clone();
 const ok=NAMES.every(k=>{
  const a=g.getAttribute(k),b=alt.getAttribute(k);
  return a instanceof BufferAttribute&&b instanceof BufferAttribute&&equalOwned(a,b);
 })&&alt.index&&g.index&&equalOwned(g.index,alt.index);
 if(!ok)return; // never dispose an unverified clone that might borrow something
 alt.setAttribute('owShellLane',new Float32BufferAttribute(lane.array.slice(),4,false));
 return alt;
}
export function forkVariants(generic:ShaderMaterial,live:ShaderMaterial){
 const old=schoolFinishShader(generic.vertexShader,generic.fragmentShader,georgetownSchoolFinish);
 if(!old||old.vertexShader!==live.vertexShader||old.fragmentShader!==live.fragmentShader||
   live.uniformsGroups.length||Object.keys(live.uniforms).length||live.side!==2||live.transparent||
   !live.depthWrite||!live.depthTest||!live.colorWrite||live.wireframe||!live.vertexColors||
   live.onBeforeCompile!==ShaderMaterial.prototype.onBeforeCompile||live.customProgramCacheKey!==ShaderMaterial.prototype.customProgramCacheKey)return;
 const fork=attachWallV2(generic.vertexShader,generic.fragmentShader);
 const ready=fork&&schoolFinishShader(fork.vertexShader,fork.fragmentShader,georgetownSchoolFinish);
 if(!ready)return;
 const gain={value:0};
 const variant=forkLiveShaderUniforms(live,{peiEnvelopeLook:gain});
 Object.assign(variant,ready);
 const marker=(triplet:readonly number[])=>{
  const a='#include <colorspace_fragment>';
  if(ready.fragmentShader.split(a).length!==2)throw Error('Marker terminal anchor');
  const x=forkLiveShaderUniforms(variant);
  x.fragmentShader=ready.fragmentShader.replace(a,a+'\n if(roof<.5&&abs(facade)<.1&&w2shell.z>.5&&georgetownSchoolWall==0.)gl_FragColor.rgb=vec3('+
   triplet.map(x=>x.toFixed(1)).join(',')+')/255.;');
  return x;
 };
 return {gain,variant,marks:COLORS.map(marker)};
}

import {BufferAttribute,BufferGeometry,Mesh,MeshStandardMaterial} from 'three';
import {prepareStreetSurface} from './bank.ts';
import {readExactSummerGrade} from './packet.ts';
import {SUMMER} from './source.ts';

export const SPINNAKERS_STREET_ROUTE='spinnakers-low';
export const SPINNAKERS_STREET_PROJECTION=SUMMER.P;
export type RoadOwner={mesh:Mesh<BufferGeometry,MeshStandardMaterial>;geometry:BufferGeometry;current:()=>boolean};
export type GradePeer={geometry:BufferGeometry;seam?:string};
type Peers={ground:GradePeer;walk:GradePeer};
type Surface=NonNullable<Awaited<ReturnType<typeof prepareStreetSurface>>>;
type Lease={road:RoadOwner;surface:Surface};
type Verified={versions:readonly (readonly [BufferAttribute,number])[];positive:boolean};
const url=()=>new URL('./spinnakers-street.rgpack',import.meta.url);
const digest=async(a:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('');
const words=(a:BufferAttribute)=>new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength).slice();
const sameVersions=(a:Verified|undefined,b:Verified['versions'])=>!!a&&a.versions.length===b.length&&a.versions.every(([old,n],i)=>old===b[i][0]&&n===b[i][1]);

async function load(signal:AbortSignal){
 const href=url();
 if(href.origin!==location.origin||!crypto?.subtle)return;
 const input=await fetch(href,{signal,redirect:'error',credentials:'same-origin'});
 if(!input.ok||input.url!==href.href||input.headers.has('content-encoding')||!input.body)return;
 const bytes=new Uint8Array(SUMMER.quad.packedBytes),reader=input.body.getReader();
 let at=0;
 try{
  for(;;){
   const part=await reader.read();if(part.done)break;
   if(part.value.length+at>bytes.length){await reader.cancel();return;}
   bytes.set(part.value,at);at+=part.value.length;
  }
 }finally{reader.releaseLock();}
 if(at===bytes.length)return readExactSummerGrade(bytes);
}

/** Keep the live road at its original cull and depth-sort center. The edited
 * wearing surface is usable only when all new vertices fit the stock sphere. */
export function retainRoadBounds(stock:BufferGeometry,candidate:BufferGeometry){
 const s=stock.boundingSphere,p=candidate.getAttribute('position');
 if(!s||!Number.isFinite(s.radius)||s.radius<=0||!(p instanceof BufferAttribute))return false;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)-s.center.x,y=p.getY(i)-s.center.y,z=p.getZ(i)-s.center.z;
  if(!(Math.hypot(x,y,z)<=s.radius))return false;
 }
 candidate.boundingSphere=s.clone();
 candidate.boundingBox=stock.boundingBox?.clone()??null;
 return true;
}

export class SpinnakersStreet<Flight extends object>{
 private ready?:Lease;
 private active?:Lease&{flight:Flight};
 private ticket?:AbortController;
 private readonly checked=new WeakMap<BufferGeometry,Map<string,Verified>>();
 private consumed=false;
 private stopped=false;
 private submitted=false;
 get state(){return this.submitted?'authored':this.ready?'ready':'stock';}
 warm(permitted:()=>boolean,owner:()=>RoadOwner|undefined,peers:()=>Peers|undefined){
  if(!permitted()){this.reset();return;}
  this.peers(peers());
  if(this.ticket||this.stopped||this.ready||this.active||this.consumed)return;
  const road=owner();
  if(!road?.current()||!road.geometry.boundingSphere)return;
  const job=new AbortController();this.ticket=job;
  const current=()=>!job.signal.aborted&&road.current();
  void load(job.signal).then(async packet=>{
   if(!packet||!current()||!permitted())return;
   const surface=await prepareStreetSurface(road.geometry,packet,SUMMER.geometry,current);
   if(!surface)return;
   if(!current()||!permitted()||!retainRoadBounds(road.geometry,surface.geometry)){surface.dispose();return;}
   this.ready={road,surface};
  }).catch(()=>{}).finally(()=>{
   if(this.ticket!==job)return;
   this.ticket=undefined;
   if(!this.ready)this.stopped=true;
  });
 }
 begin(normal:boolean,permitted:()=>boolean){
  const lease=this.ready;
  this.ready=undefined;this.reset(true);
  if(!normal||!lease?.surface.current()||!permitted()){lease?.surface.dispose();return;}
  return (flight:Flight)=>{
   if(lease.surface.current())this.active={...lease,flight};
   else lease.surface.dispose();
  };
 }
 draw(flight:Flight,permitted:()=>boolean,peers:()=>Peers|undefined,body:()=>void){
  this.submitted=false;
  const lease=this.active;
  if(!lease){body();return;}
  if(lease.flight!==flight||!lease.surface.current()){
   this.reset(true);body();return;
  }
  if(!permitted()||!this.peers(peers())){body();return;}
  const {road,surface}=lease;
  road.mesh.geometry=surface.geometry;
  try{body();this.submitted=true;}
  finally{
   if(road.mesh.geometry===surface.geometry)road.mesh.geometry=road.geometry;
   else this.reset(true);
  }
 }
 reset(consumed=false){
  this.ticket?.abort();this.ticket=undefined;
  this.ready?.surface.dispose();this.ready=undefined;
  this.active?.surface.dispose();this.active=undefined;
  this.stopped=this.consumed=consumed;this.submitted=false;
 }
 private peers(q:Peers|undefined){
  if(!q)return false;
  const seam=q.ground.seam as keyof typeof SUMMER.ground.positionsBySeam|undefined;
  if(!seam||!Object.hasOwn(SUMMER.ground.positionsBySeam,seam))return false;
  const ground=this.verify(q.ground.geometry,seam,{
   position:SUMMER.ground.positionsBySeam[seam],uv:SUMMER.ground.expected.uv,index:SUMMER.ground.expected.E
  });
  const walk=this.verify(q.walk.geometry,'walk',SUMMER.walk.expected);
  return ground&&walk;
 }
 private verify(g:BufferGeometry,key:string,expected:Readonly<Record<string,string>>){
  const pairs=Object.entries(expected).map(([name,sha])=>{
   const a=name==='index'?g.index:g.getAttribute(name);
   return a instanceof BufferAttribute?{a,sha}:undefined;
  });
  if(pairs.some(x=>!x))return false;
  const needed=pairs.map(x=>x!), versions=needed.map(({a})=>[a,a.version] as const);
  let memo=this.checked.get(g);
  if(!memo){memo=new Map();this.checked.set(g,memo);}
  const old=memo.get(key);
  if(sameVersions(old,versions))return old!.positive;
  const item={versions,positive:false};memo.set(key,item);
  void Promise.all(needed.map(async({a,sha})=>await digest(words(a))===sha))
   .then(result=>{item.positive=result.every(Boolean)&&needed.every(({a},i)=>a.version===versions[i][1]);}).catch(()=>{});
  return false;
 }
}

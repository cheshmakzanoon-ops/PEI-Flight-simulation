/** All-or-original boot stage for the explicit Basin Head combined study. */
import * as T from 'three';
import {BASIN_CHANNEL} from '../sim/basin-head-channel.generated.ts';
import {BASIN_GROUND} from '../sim/basin-bank-relief.generated.ts';
import {Cover} from '../sim/cover.ts';
import {WaterInset} from '../sim/harbour-cover.ts';
import {NativeBank,decodeBasinGround,type NativeBankSource} from '../sim/basin-bank-relief.ts';
import {GROUND_LIFT,WORLD_COLS,WORLD_ROWS} from '../sim/coastal-terrain.ts';
import type {Terrain} from '../sim/terrain.ts';
import {nativeBankMesh} from './native-bank-mesh.ts';
import {createBasinFootbridge} from './basin-footbridge.ts';
import {createBasinCannery} from './basin-cannery.ts';

const INTAKE_MS=2400;
const BANK_TILE_VERTICES=22030,BANK_TILE_INDICES=124854;
type Pack={asset:string;wireBytes:number;wireSHA256:string;decodedBytes:number;sha256:string};
const channelPack:Pack={...BASIN_CHANNEL,wireBytes:BASIN_CHANNEL.compressedBytes,wireSHA256:BASIN_CHANNEL.archiveSha256};
const bankPack:Pack={...BASIN_GROUND,wireBytes:BASIN_GROUND.compressedBytes,wireSHA256:BASIN_GROUND.compressedSha256};
const hex=async(b:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),
 n=>n.toString(16).padStart(2,'0')).join('');
/** Bound an actual reading independently of response/decompress framing.
 * Release idle or uncooperative streams promptly on the shared deadline. */
async function bounded(body:ReadableStream<Uint8Array>|null,cap:number,signal:AbortSignal){
 if(!body||signal.aborted)return;
 const out=new Uint8Array(cap),reader=body.getReader();
 const drop=()=>{void reader.cancel().catch(()=>{});};
 signal.addEventListener('abort',drop,{once:true});
 try{
  let n=0;
  while(!signal.aborted){
   const r=await reader.read();
   if(signal.aborted)return;
   if(r.done)return out.buffer.slice(0,n);
   if(r.value.byteLength>cap-n){drop();return;}
   out.set(r.value,n);n+=r.value.byteLength;
  }
 }finally{signal.removeEventListener('abort',drop);reader.releaseLock();}
}
async function signedBody(base:string,pack:Pack,get:typeof fetch,signal:AbortSignal){
 try{
  const r=await get(base+pack.asset,{signal,redirect:'error'}),length=r.headers.get('content-length');
  if(signal.aborted||r.status!==200||r.redirected||r.headers.has('content-range')||
    (length!==null&&length!==String(pack.wireBytes)&&length!==String(pack.decodedBytes))){
   void r.body?.cancel().catch(()=>{});return;
  }
  let raw=await bounded(r.body,pack.decodedBytes,signal);
  if(!raw||signal.aborted)return;
  if(raw.byteLength===pack.wireBytes){
   if(await hex(raw)!==pack.wireSHA256||signal.aborted)return;
   raw=await bounded(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip')),pack.decodedBytes,signal);
  }
  if(raw?.byteLength!==pack.decodedBytes||await hex(raw)!==pack.sha256||signal.aborted)return;
  return raw;
 }catch{return;}
}
const terrainExtent=[-64.47,45.94,-61.93,47.1] as const;
type Inputs={enabled:boolean;base:string;terrain:Terrain;terrainSha:string;cover:Cover;signal?:AbortSignal};
export type BasinCoastBoot=Readonly<{
 terrain:Terrain;cover:Cover;bank:NativeBank;source:NativeBankSource;near:T.BufferGeometry;
 actors:T.Group;bridge:T.Group;cannery:T.Group;data:Readonly<{foundationProbes:number;bridgeTriangles:number;canneryTriangles:number;nearTriangles:number}>;
}>;
type Factories={bridge:typeof createBasinFootbridge;cannery:typeof createBasinCannery};
const makers:Factories={bridge:createBasinFootbridge,cannery:createBasinCannery};
const expectedBridge=[
 ['Survey-profile footbridge deck',864],['Authored open rail and bracing',3576],
 ['Recessed rail connection plates',216],['Shore-seated approach caps',312],
] as const;
const expectedCannery=[
 ['Cannery cladding',68],['Cannery trim',646],['Cannery roof',28],['Cannery harbourRoof',4],
 ['Cannery timber',636],['Cannery door',10],['Cannery glass',56],['Cannery gallery',12],
] as const;
function actor(g:T.Group|undefined,name:string,rows:readonly (readonly [string,number])[]):g is T.Group{
 return !!g&&!g.parent&&g.name===name&&Number.isFinite(g.position.x)&&g.position.y===0&&Number.isFinite(g.position.z)&&
  g.children.length===rows.length&&g.children.every((o,i)=>{
   if(!(o instanceof T.Mesh)||o.children.length||o.name!==rows[i][0]||Array.isArray(o.material)||
     !(o.material instanceof T.MeshStandardMaterial)||o.material.transparent||!o.material.depthWrite)return false;
   const g=o.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),uv=g.getAttribute('uv'),e=g.getIndex();
   const finite=(a:unknown,size:number)=>a instanceof T.BufferAttribute&&a.itemSize===size&&!a.normalized&&
    a.array instanceof Float32Array&&a.count===p.count&&a.array.every(Number.isFinite);
   return !!p&&finite(p,3)&&finite(n,3)&&(!uv||finite(uv,2))&&!g.groups.length&&!g.indirect&&
    g.drawRange.start===0&&g.drawRange.count===Infinity&&(e?.count??p.count)===3*rows[i][1]&&
    (!e||e.itemSize===1&&!e.normalized&&(e.array instanceof Uint16Array||e.array instanceof Uint32Array)&&e.array.every((k:number)=>k<p.count));
  });
}
function free(g:T.Group|undefined,owned?:T.Group){
 if(!g||g.parent&&g.parent!==owned)return; // never destroy an incoming foreign actor
 g.removeFromParent();g.traverse(o=>{
  if(o instanceof T.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}
 });
}
const corners=(t:Terrain)=>{
 const w=(t.right-t.left)/WORLD_COLS,d=(t.bottom-t.top)/WORLD_ROWS;
 return [t.left+BASIN_GROUND.tileX*w,t.top+BASIN_GROUND.tileZ*d,w,d] as const;
};
/** Same Float32 creation and exact native bank emitter as the old 112 path.
 * Build/validate before publishing the new cover; stock and legacy retain
 * the ordinary world patch code and ownership. */
function nearGeometry(t:Terrain,bank:NativeBank){
 const [x0,z0,w,d]=corners(t),g=new T.PlaneGeometry(w,d,112,112).rotateX(-Math.PI/2);
 try{
  const p=g.getAttribute('position'),uv=g.getAttribute('uv');
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)+x0+w/2,z=p.getZ(i)+z0+d/2;
   p.setY(i,t.atlasElevation(x,z)+GROUND_LIFT);uv.setXY(i,...t.uv(x,z));
  }
  const out=nativeBankMesh(g,bank,t,x0,z0,w,d);
  out.computeBoundingSphere();
  const has=(key:string,words:Function,size:number,norm:boolean)=>{
   const a=out.getAttribute(key);
   return a instanceof T.BufferAttribute&&a.array instanceof words&&a.itemSize===size&&a.normalized===norm&&
    a.count===BANK_TILE_VERTICES&&a.array.every(Number.isFinite);
  };
  const e=out.getIndex();
  if(Object.keys(out.attributes).length!==4||!has('position',Float32Array,3,false)||!has('uv',Float32Array,2,false)||
     !has('normal',Int16Array,3,true)||!has('surveyWeight',Uint8Array,1,true)||
     !e||!(e.array instanceof Uint16Array)||e.itemSize!==1||e.normalized||e.count!==BANK_TILE_INDICES||
     !e.array.every(k=>k<BANK_TILE_VERTICES)||out.indirect||out.groups.length||out.drawRange.start!==0||
     out.drawRange.count!==Infinity||!out.boundingSphere||out.boundingSphere.radius<=0||
     ![...out.boundingSphere.center.toArray(),out.boundingSphere.radius].every(Number.isFinite)){
   out.dispose();return;
  }
  return out;
 }finally{g.dispose();}
}
function fits(t:Terrain,bank:NativeBank){
 const [x,z,w,d]=corners(t),g=bank.grid,inside=([l,n,r,b]:readonly number[])=>l>x+1&&n>z+1&&r<x+w-1&&b<z+d-1;
 return inside(BASIN_CHANNEL.boundsXZ)&&inside([g.x0,g.z0,g.x1,g.z1]);
}
function assemble(terrain:Terrain,cover:Cover,channel:WaterInset,source:NativeBankSource,f:Factories):BasinCoastBoot|undefined{
 let bridge:T.Group|undefined,cannery:T.Group|undefined,near:T.BufferGeometry|undefined,actors:T.Group|undefined,ok=false,probes=0;
 try{
  if(channel.plan!==BASIN_CHANNEL||source.terrain.spec!==BASIN_GROUND||BASIN_GROUND.pinBasinSha256!==channel.plan.sha256)return;
  // Never change another continuous structural or wet owner. The scene
  // assembler also refuses a competing owner of the submitted tile.
  const bank=new NativeBank(terrain,source),g=bank.grid;
  const channelBox=BASIN_CHANNEL.boundsXZ,bankBox=[g.x0,g.z0,g.x1,g.z1] as const;
  const overlaps=(box:readonly [number,number,number,number])=>
   cover.waterInsets.some(old=>old.intersects(...box))||cover.baywalk?.intersects(...box)||
   terrain.surveyGrids.some(q=>q.x1>=box[0]&&q.z1>=box[1]&&q.x0<=box[2]&&q.z0<=box[3]);
  if(!fits(terrain,bank)||overlaps(channelBox)||overlaps(bankBox)||terrain.surveyGrids.some(q=>
    q.spec.tileX===BASIN_GROUND.tileX&&q.spec.tileZ===BASIN_GROUND.tileZ))return;
  const candidate=new Cover(cover.width,cover.height,cover.bytes,cover.harbour,cover.sourceSha,
   channel,cover.montague,cover.sourceDecodedSha,false,cover.baywalk);
  const land=(x:number,z:number)=>candidate.distance(terrain,x,z)>=0;
  const floor=(x:number,z:number)=>{
   const y=bank.grid.inside(x,z)?bank.grid.height(x,z)!+GROUND_LIFT:terrain.contactHeight(x,z,land(x,z));
   if(++probes>1466||![x,z,y].every(Number.isFinite))throw Error('Unknown Basin foundation witness');
   return y;
  };
  bridge=f.bridge(floor,land);
  if(!actor(bridge,'Basin Head park footbridge (survey-era exterior)',expectedBridge))return;
  cannery=f.cannery(floor);
  if(!actor(cannery,'Historic Cannery at Basin Head',expectedCannery)||probes!==1466)return;
  near=nearGeometry(terrain,bank);if(!near)return;
  actors=new T.Group();actors.name='Basin Head signed local boot cohort';actors.add(bridge,cannery);
  if(actors.children.length!==2||bridge.parent!==actors||cannery.parent!==actors)return;
  ok=true;
  return Object.freeze({terrain,cover:candidate,bank,source,near,actors,bridge,cannery,
   data:Object.freeze({foundationProbes:probes,bridgeTriangles:4968,canneryTriangles:1460,nearTriangles:near.index!.count/3})});
 }catch{return;}
 finally{if(!ok){free(bridge,actors);free(cannery,actors);near?.dispose();}}
}
/** Use only after the base atlas is complete, before World is built or
 * flight exists. No late callback can install anything. */
export async function prepareBasinStandardCoast(q:Inputs,get:typeof fetch=fetch,f:Factories=makers,ms=INTAKE_MS){
 const {cover,terrain,terrainSha,signal}=q;
 if(!q.enabled||signal?.aborted||!globalThis.crypto?.subtle||T.REVISION!=='187'||
   terrainSha!==BASIN_GROUND.pinTerrainSha256||cover.sourceSha!==BASIN_CHANNEL.pinCoverSha256||
   cover.sourceDecodedSha!==BASIN_CHANNEL.pinCoverDecodedSha256||cover.basin||cover.wharfToe||
   terrain.spec.width!==4096||terrain.spec.height!==2720||cover.width!==4096||cover.height!==2720||
   terrain.spec.bounds.length!==4||terrainExtent.some((v,i)=>terrain.spec.bounds[i]!==v))return;
 const ctl=new AbortController(),deadline=ms>0&&ms<=INTAKE_MS?ms:INTAKE_MS;
 const external=()=>ctl.abort();
 signal?.addEventListener('abort',external,{once:true});
 let timer:ReturnType<typeof setTimeout>;
 const stops=new Promise<undefined>(resolve=>{
  ctl.signal.addEventListener('abort',()=>resolve(undefined),{once:true});
  timer=setTimeout(()=>ctl.abort(),deadline);
 });
 const read=async()=>{
  const accept=async(pack:Pack)=>{
   const bytes=await signedBody(q.base,pack,get,ctl.signal);
   if(!bytes)ctl.abort();
   return bytes;
  };
  const [body,fine]=await Promise.all([accept(channelPack),accept(bankPack)]);
  if(!body||!fine||ctl.signal.aborted)return;
  const source=decodeBasinGround(fine);
  if(source)return {channel:new WaterInset(new Uint8Array(body),BASIN_CHANNEL),source};
 };
 try{
  const pair=await Promise.race([read(),stops]);
  if(pair&&!ctl.signal.aborted)return assemble(terrain,cover,pair.channel,pair.source,f);
 }catch{return;}
 finally{clearTimeout(timer!);signal?.removeEventListener('abort',external);ctl.abort();}
}

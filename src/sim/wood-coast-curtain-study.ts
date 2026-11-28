import type {Cover} from './cover.ts';
import type {Terrain} from './terrain.ts';
import type {ShoreSegment} from './shoreline.ts';
import {strictArc,type Quad} from './strict-shore-arc.ts';
import {ORBY_COVER_SHA,matchesOrbyTerrainBounds} from './orby-shore-closure.ts';

export const WOOD_ARC_CELL=Object.freeze([2779,2697] as const);
const words:Quad=[12,14,-4,-12];
const HEIGHT_SHA='661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d';
/** Project only a separately attested original mixed cell. No shoreline reclassification,
 * original owner rewrite, datum assertion, contact, change to adjacent cells, or survey. */
export function woodStockClosure(cover:Cover,terrain:Terrain){
 if(cover.width!==4096||cover.height!==2720||cover.sourceSha!==ORBY_COVER_SHA||
    (!('sha256' in terrain.spec)||terrain.spec.sha256!==HEIGHT_SHA)||!matchesOrbyTerrainBounds(terrain.spec.bounds))return undefined;
 const [i,j]=WOOD_ARC_CELL,w=cover.width,h=cover.height;
 const k=(j*w+i)*2+1,n=2*w;
 const q:Quad=[cover.bytes[k]-128,cover.bytes[k+2]-128,cover.bytes[k+n+2]-128,cover.bytes[k+n]-128];
 if(!q.every((v,k)=>v===words[k]))return undefined;
 const dx=(terrain.right-terrain.left)/w,dz=(terrain.bottom-terrain.top)/h;
 const x0=terrain.left+(i+.5)*dx,z0=terrain.top+(j+.5)*dz;
 const a=strictArc(q,dx,dz,.047,32,.60,false);
 if(a.mode!=='exact'||a.points.length<=2||a.boundM>.047||a.points.length>33)return undefined;
 // Fixed 32 equal u intervals on the exactly certified zero, never widened
 // or selected from the candidate render. Their analytic chord error is
 // bounded by max |v''|*dz/8 × (1/32)^2 on this declared one-cell branch.
 const divisions=32,points=Array.from({length:divisions+1},(_,k)=>{
  const u=k/divisions,v=(12+2*u)/(24-6*u);
  return {x:x0+u*dx,z:z0+v*dz};
 });
 const packedPlanBound=.25*6*120*dz/(18**3*divisions**2);
 if(packedPlanBound>.002)return undefined;
 const p0=points[0],p1=points.at(-1)!;
 const stock={ax:p0.x,az:p0.z,bx:p1.x,bz:p1.z};
 const arcs:ShoreSegment[]=points.slice(1).map((p,k)=>({
  ax:points[k].x,az:points[k].z,bx:p.x,bz:p.z,seatedLegacyArc:stock
 }));
 return {arcs,stock,oldError:a.oldChordErrorM,errorBound:packedPlanBound,
   provedCell:[x0,z0,x0+dx,z0+dz] as const};
}

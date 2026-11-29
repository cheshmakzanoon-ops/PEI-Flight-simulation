/** Original North Cape seat. Only one ordinary N112 facet can support this artwork. */
import * as T from 'three';
import {project} from '../sim/geo.ts';
import type {World} from './world.ts';
export const NORTH_CAPE_LIGHT_ANCHOR=Object.freeze(project(-63.99689779508974,47.05772217250531));
const A=NORTH_CAPE_LIGHT_ANCHOR,r=4.4;
export const NORTH_CAPE_LIGHT_BOUNDS=Object.freeze([A.x-r,A.z-r,A.x+r,A.z+r] as const);
const PINS=[
 [10164,2774.505126953125,4.399219512939453,1726.966796875,0.1861049085855484,0.03612012788653374],
 [10165,2828.9072265625,4.613504886627197,1726.966796875,0.1863839328289032,0.03612012788653374],
 [10277,2774.505126953125,5.756364345550537,1779.2991943359375,0.1861049085855484,0.03652597591280937],
 [10278,2828.9072265625,5.180759906768799,1779.2991943359375,0.1863839328289032,0.03652597591280937],
] as const;
const E0=(89*112+107)*6, E=[10164,10277,10165,10277,10278,10165] as const;
const BASE_Y=5.209488561540124;
export type NorthCapeLightWorld=Pick<World,'terrain'|'cover'|'visualGroundHeight'|'northCapeLightGroundOwner'>;
type Owner=NonNullable<ReturnType<World['northCapeLightGroundOwner']>>;
export type NorthCapeLightSeat=Readonly<{
 owner:Owner;base:number;groundMin:number;groundMax:number;minimumCover:number;
 still:()=>boolean;
}>;
function cuts(a:number,b:number,offset:number,spacing:number,phase:number){
 if(![a,b,spacing].every(Number.isFinite)||b<=a||spacing<=0||b-a>=spacing)return [];
 const out=[a,b],i=Math.floor((a-offset)/spacing-phase)+1,k=offset+(i+phase)*spacing;
 if(k>a&&k<b)out.splice(1,0,k);return out;
}
/** Bilinear extrema are at the corners of the partition by native pixel centres.
 * Nearest-texel land is a separate source check on each intersected pixel cell. */
function dry(w:NorthCapeLightWorld){
 const t=w.terrain,c=w.cover,[x0,z0,x1,z1]=NORTH_CAPE_LIGHT_BOUNDS;
 const dx=(t.right-t.left)/c.width,dz=(t.bottom-t.top)/c.height;
 const xs=cuts(x0,x1,t.left,dx,.5),zs=cuts(z0,z1,t.top,dz,.5);
 const tx=cuts(x0,x1,t.left,(t.right-t.left)/t.spec.width,0);
 const tz=cuts(z0,z1,t.top,(t.bottom-t.top)/t.spec.height,0);
 if(!xs.length||!zs.length||!tx.length||!tz.length)return;
 let m=Infinity;
 for(const x of xs)for(const z of zs){const d=c.legacyDistance(t,x,z);if(!Number.isFinite(d)||d<80)return;m=Math.min(m,d);}
 for(let i=1;i<tx.length;i++)for(let j=1;j<tz.length;j++)if(!t.isLand((tx[i]+tx[i-1])*.5,(tz[j]+tz[j-1])*.5))return;
 // The half-open maximally addressed edge alone can enter the next pixel.
 for(const x of [x0,x1])for(const z of [z0,z1])if(!t.isLand(x,z))return;
 return m;
}
const sameVector=(a:Readonly<THREECoords>,v:readonly number[])=>a.x===v[0]&&a.y===v[1]&&a.z===v[2];
type THREECoords={x:number;y:number;z:number};
function originIs(m:T.Mesh,scene:T.Scene,o:readonly [number,number,number]){
 // Do not update stock transforms under the proposal. Wait for the normal
 // render to have established identity+translation on the live local draw.
 return m.parent===scene&&m.visible&&m.layers.mask===1&&m.renderOrder===0&&
  sameVector(m.position,o)&&sameVector(m.scale,[1,1,1])&&
  m.quaternion.x===0&&m.quaternion.y===0&&m.quaternion.z===0&&m.quaternion.w===1&&
  m.matrixAutoUpdate&&m.matrixWorldAutoUpdate&&m.matrixWorld.elements.every((q,i)=>q===(i>=12&&i<=14?o[i-12]:i%5===0?1:0));
}
function admitted(owner:Owner){
 const g=owner.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),uv=g.getAttribute('uv'),e=g.getIndex();
 if(!(p instanceof T.BufferAttribute)||!(n instanceof T.BufferAttribute)||!(uv instanceof T.BufferAttribute)||
    !(p.array instanceof Float32Array)||!(n.array instanceof Float32Array)||!(uv.array instanceof Float32Array)||
    p.normalized||n.normalized||uv.normalized||p.itemSize!==3||n.itemSize!==3||uv.itemSize!==2||
    p.count!==12769||n.count!==12769||uv.count!==12769||!e||!(e.array instanceof Uint16Array)||
    e.count!==75264||e.itemSize!==1||e.normalized||g.groups.length||g.drawRange.start||
    g.drawRange.count!==Infinity||g.indirect!==null||Object.keys(g.attributes).length!==3||Object.keys(g.morphAttributes).length)return;
 if(!PINS.every(([i,x,y,z,u,v])=>p.getX(i)===x&&p.getY(i)===y&&p.getZ(i)===z&&
    uv.getX(i)===u&&uv.getY(i)===v&&n.getX(i)===0&&n.getY(i)===1&&n.getZ(i)===6.123234262925839e-17)||
    !E.every((v,i)=>e.getX(E0+i)===v))return;
 return {p,n,uv,e};
}
export function northCapeLightSeat(w:NorthCapeLightWorld,scene:T.Scene):NorthCapeLightSeat|undefined{
 try{
  const b=NORTH_CAPE_LIGHT_BOUNDS,owner=w.northCapeLightGroundOwner(b);
  if(!owner||!originIs(owner.mesh,scene,owner.origin))return;
  const lanes=admitted(owner);
  const minimumCover=dry(w);
  if(!lanes||minimumCover===undefined)return;
  const {p}=lanes,ids=PINS.map(q=>q[0]),[nw,ne,sw,se]=ids,ox=owner.origin[0],oz=owner.origin[2];
  const x0=p.getX(nw),z0=p.getZ(nw),dx=p.getX(ne)-x0,dz=p.getZ(sw)-z0;
  const h:number[]=[],prior:number[]=[];
  for(const x of [b[0],b[2]])for(const z of [b[1],b[3]]){
   const u=(x-ox-x0)/dx,v=(z-oz-z0)/dz;
   if(!(u>.02&&u<.98&&v>.02&&v<.98&&u+v>1.05))return;
   h.push(p.getY(se)+(p.getY(sw)-p.getY(se))*(1-u)+(p.getY(ne)-p.getY(se))*(1-v));
   const y=w.visualGroundHeight(x,z);
   if(!Number.isFinite(y)||Math.abs(y-h.at(-1)!)>.00001)return;
   prior.push(y);
  }
  const groundMin=Math.min(...h),groundMax=Math.max(...h),base=Math.min(...prior)-.02;
  if(Math.abs(base-BASE_Y)>1e-6||groundMin-base<.0199||groundMax-base>.211)return;
  const snapshots=Object.values(lanes).map(q=>[q,q.version,q.array] as const),c=w.cover.bytes,t=w.terrain.samples,mat=owner.material;
  const checks=()=>w.cover.bytes===c&&w.terrain.samples===t&&dry(w)===minimumCover&&
   b[0]===A.x-r&&originIs(owner.mesh,scene,owner.origin)&&mat.visible&&mat.colorWrite&&mat.side===T.FrontSide&&mat.depthWrite&&mat.depthTest&&
   mat.depthFunc===T.LessEqualDepth&&!mat.transparent&&!mat.polygonOffset;
  if(!checks())return;
  return {owner,base,groundMin,groundMax,minimumCover,still:()=>{
   try{
    const p=w.northCapeLightGroundOwner(b);
    if(!p||p.geometry!==owner.geometry||p.mesh!==owner.mesh||p.material!==mat||
       p.origin.some((q,i)=>q!==owner.origin[i])||!checks())return false;
    const a=admitted(p);
    if(!a||Object.values(a).some((q,i)=>q!==snapshots[i][0]||q.version!==snapshots[i][1]||q.array!==snapshots[i][2]))return false;
    const live=[w.visualGroundHeight(b[0],b[1]),w.visualGroundHeight(b[0],b[3]),
     w.visualGroundHeight(b[2],b[1]),w.visualGroundHeight(b[2],b[3])];
    return live.every((q,i)=>q===prior[i]);
   }catch{return false;}
  }};
 }catch{return;}
}

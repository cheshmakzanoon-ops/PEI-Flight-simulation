import * as T from 'three';
import {aperturePlanes,disjointWoodBox,type DeviceAperture} from './wood-blend-disjoint.ts';
type Box=[number,number,number,number,number,number];
type FloatAttribute=T.InstancedBufferAttribute&{array:Float32Array};
const signed=(a:unknown,n:number):a is FloatAttribute=>
 a instanceof T.InstancedBufferAttribute&&a.array instanceof Float32Array&&!a.normalized&&a.itemSize===n&&a.meshPerAttribute===1;
const same=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length&&a.every((q,i)=>q===b[i]);
type Bucket={all:Box;parts:Box[]};
/** Only for the immutable ordinary shadow program invoking absolute stems
 * from Vegetation. The caller checks its construction-born material identity
 * and exact source strings before passing a draw here. */
export class WoodStockShadowBounds{
 private key:readonly unknown[]=[];
 private blocks:readonly Bucket[]|undefined;
 private prepare(g:T.InstancedBufferGeometry){
  const a=g.getAttribute('stem'),b=g.getAttribute('shape'),c=g.getAttribute('hedgeGround'),p=g.getAttribute('position'),n=g.instanceCount;
  if(!signed(a,3)||!signed(b,4)||!signed(c,4)||!(p instanceof T.BufferAttribute)||p.normalized||
   p.count!==4||p.itemSize!==3||g.index?.count!==6||g.groups.length||
   ![0,Infinity].every((x,i)=>x===[g.drawRange.start,g.drawRange.count][i])||
   n<0||n>45000||!Number.isInteger(n)||Math.min(a.count,b.count,c.count)<n)return undefined;
  for(let i=0;i<4;i++)if(![p.getX(i),p.getY(i)].every(x=>x===.5||x===-.5)||p.getZ(i)!==0)return;
  const key=[g,a,b,c,p,a.array,b.array,c.array,a.version,b.version,c.version,p.version,n];
  if(same(this.key,key))return this.blocks;
  this.key=key;this.blocks=undefined;
  const cells=new Map<string,Bucket>();
  for(let i=0;i<n;i++){
   const x=a.getX(i),y=a.getY(i),z=a.getZ(i),height=b.getX(i),width=b.getY(i),
    u=c.getX(i),v=c.getY(i),w=c.getZ(i),t=c.getW(i);
   if(![x,y,z,height,width,u,v,w,t].every(Number.isFinite)||height<0||width<0||height>100||width>100||
    Math.abs(x)>120000||Math.abs(z)>120000||[y,u,v,w,t].some(q=>Math.abs(q)>10000))return;
   const px=x+.43*height,pz=z+.21*height,sx=.71*width,sz=.595*width;
   const ys=[u,v,w,t];
   const lo=ys.some(q=>q!==0)?Math.min(...ys):y+.46,hi=ys.some(q=>q!==0)?Math.max(...ys):y+.46;
   // Conservative guard covers stock float arithmetic, e.g. world coords
   // around z=61km. Still far below the subaperture's 2 px padding.
   const bounds:Box=[px-sx-.025,lo-.02,pz-sz-.025,px+sx+.025,hi+.02,pz+sz+.025];
   const bin=Math.floor(px/64)+','+Math.floor(pz/64);
   const box=cells.get(bin);
   if(!box){cells.set(bin,{all:[...bounds],parts:[bounds]});continue;}
   for(let k=0;k<3;k++){
    box.all[k]=Math.min(box.all[k],bounds[k]);box.all[k+3]=Math.max(box.all[k+3],bounds[k+3]);
   }
   box.parts.push(bounds);
  }
  this.blocks=Array.from(cells.values());
  return this.blocks;
 }
 disjoint(g:T.InstancedBufferGeometry,c:T.PerspectiveCamera,ap:DeviceAperture){
  const boxes=this.prepare(g);
  if(!boxes)return false;
  const planes=aperturePlanes(c.projectionMatrix,ap,c.matrixWorldInverse);
  return boxes.every(r=>disjointWoodBox(planes,r.all)||r.parts.every(b=>disjointWoodBox(planes,b)));
 }
}

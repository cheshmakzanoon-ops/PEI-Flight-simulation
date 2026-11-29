/** Archive-only closure trial. Never used to install visual or physics terrain. */
import * as THREE from 'three';
type GroundPoint=readonly [x:number,worldRelativeGroundY:number,z:number];
type Face=readonly [a:number,b:number,c:number];
type OriginalSeal=Readonly<{verts:readonly GroundPoint[];sides:readonly Face[];floor:readonly Face[]}>;
const HALF=Math.fround(2.71),EPS=1e-8;
const STREAMS=['position','normal','uv'] as const;
const vector=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
const northWest=[-HALF,-HALF], northEast=[HALF,-HALF],southEast=[HALF,HALF],southWest=[-HALF,HALF];
const corners=[northWest,northEast,southEast,southWest];


/** Add the fixed peer-certified side and buried lower fan within the same
 * quiet-base material group. No old geometry beyond its four underside
 * cap triangles is changed. Strict word and geometry checks are local only. */
export function capeGroundSeal(old:THREE.BufferGeometry,seal:OriginalSeal){
 const {verts,sides,floor}=seal;
 if(old.index||old.groups.length!==8||verts.length!==23||sides.length!==22||floor.length!==18||
    !verts.every(([x,y,z])=>[x,y,z].every(n=>Number.isFinite(n)&&Math.fround(n)===n)&&Math.abs(x)<=HALF&&Math.abs(z)<=HALF&&y>=-.25&&y<=0))
  throw Error('Invalid signed Cape seal packet');
 const group=old.groups[2];
 if(group.materialIndex!==2||group.count!==84)throw Error('Unknown original quiet base role');
 const attrs=STREAMS.map((k,i)=>{
  const a=old.getAttribute(k);
  if(!(a instanceof THREE.BufferAttribute)||a.itemSize!==(i<2?3:2)||!(a.array instanceof Float32Array))
   throw Error('Unknown original Cape tower stream '+k);
  return a as THREE.BufferAttribute;
 });
 const [p,n]=attrs,removed=new Set<number>();
 for(let i=group.start;i<group.start+group.count;i+=3)
  if([i,i+1,i+2].every(k=>p.getY(k)===0&&n.getY(k)===-1&&n.getX(k)===0&&n.getZ(k)===0))removed.add(i);
 const xyz=[...removed].flatMap(j=>[j,j+1,j+2].map(k=>[p.getX(k),p.getZ(k)]));
 const originalExtent=xyz.every(v=>v.every(a=>a===0||Math.abs(Math.abs(a)-HALF)<EPS));
 if(removed.size!==4||!originalExtent||corners.some(([x,z])=>!xyz.some(p=>Math.abs(p[0]-x)<EPS&&Math.abs(p[1]-z)<EPS)))
  throw Error('Cape seal cannot identify exact bottom cap');
 const patches=[[],[],[]] as [number[],number[],number[]];
 const open=new Map<string,number>();
 const plane=(u:number,v:number)=>u===v&&(Math.abs(u)===HALF);
 const points=verts.map(([x,y,z])=>vector(x,y,z));
 if(corners.some(([x,z],i)=>!points[18+i].equals(vector(x,0,z))))throw Error('Cape seal upper edge changed');
 function wedge([i,j,k]:Face,side:boolean){
  if(new Set([i,j,k]).size!==3||[i,j,k].some(n=>!Number.isInteger(n)||n<0||n>=points.length))throw Error('Invalid Cape seal triangle');
  const [a,b,c]=[points[i],points[j],points[k]];
  const v=b.clone().sub(a).cross(c.clone().sub(a));
  if(v.lengthSq()<1e-16)throw Error('Cape seal degenerate face');
  if(side){
   const xPlane=plane(a.x,b.x)&&plane(b.x,c.x),zPlane=plane(a.z,b.z)&&plane(b.z,c.z);
   if(xPlane===zPlane||v.x*a.x+v.z*a.z<=0)throw Error('Cape seal side escaped exact base outline');
  }else if(!(v.y<0)||Math.max(a.y,b.y,c.y)>=-.02)throw Error('Cape bottom outside exact buried face set');
  v.normalize();
  for(const x of [a,b,c]){
   patches[0].push(x.x,x.y,x.z);patches[1].push(v.x,v.y,v.z);
   if(side)patches[2].push(x.x+x.z,x.y);else patches[2].push(x.x,x.z);
  }
  for(const [a,b]of [[i,j],[j,k],[k,i]]){
   if(open.delete(b+':'+a))continue;
   if(open.has(a+':'+b))throw Error('Cape seal mismatched face use');
   open.set(a+':'+b,1);
  }
 }
 for(const f of sides)wedge(f,true);
 for(const f of floor)wedge(f,false);
 if(open.size!==4||[0,1,2,3].some(i=>!open.has((18+i)+':'+(18+(i+1)%4))))throw Error('Cape seal not closed against exact original ring');
 const result=new THREE.BufferGeometry(),dst=attrs.map(()=>[] as number[]);
 for(const role of old.groups){
  const first=dst[0].length/3;
  for(let i=role.start;i<role.start+role.count;i+=3){
   if(removed.has(i))continue;
   for(const [k,a]of attrs.entries())dst[k].push(...a.array.subarray(i*a.itemSize,(i+3)*a.itemSize));
  }
  if(role===group)for(let k=0;k<3;k++)dst[k].push(...patches[k]);
  result.addGroup(first,dst[0].length/3-first,role.materialIndex);
 }
 for(const [i,k]of STREAMS.entries())result.setAttribute(k,new THREE.Float32BufferAttribute(dst[i],attrs[i].itemSize));
 result.computeBoundingBox();result.computeBoundingSphere();
 return result;
}

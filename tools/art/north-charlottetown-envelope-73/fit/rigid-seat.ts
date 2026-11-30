import {Matrix4,Vector3} from 'three';
import {EXACT_SHELL as S} from './exact-shell.generated.ts';
type Result={oldSpace:Matrix4;matchedVertices:number;matchedRoofTriangles:number;maxSeamM:number};
const hash=async(a:Float32Array)=>[...new Uint8Array(await crypto.subtle.digest(
 'SHA-256',Uint8Array.from(new Uint8Array(a.buffer,a.byteOffset,a.byteLength))))].map(x=>x.toString(16).padStart(2,'0')).join('');
const diff=(a:number,b:number)=>a===b?0:Math.abs(a-b);
/** Reconstruct local model seat from the exact existing registered renderer lane only.
 * Does not read an absolute survey or keep a site transform, install, or edit geometry. */
export async function prepareExactVirtualMate(p:Float32Array,n:Float32Array):Promise<Result|undefined>{
 if(!(p instanceof Float32Array)||!(n instanceof Float32Array)||p.length!==11043*3||n.length!==p.length)return;
 if(await hash(p)!==S.archivePosition||await hash(n)!==S.sourceLaneSHA256.normal)return;
 const prior=S.priorFacadeSpan[0],right=new Vector3().fromArray(p,3*prior),
  left=new Vector3().fromArray(p,3*(S.priorFacadeSpan[1]-1));
 const y=Math.min(left.y,right.y), dx=right.x-left.x,dz=right.z-left.z,w=Math.hypot(dx,dz);
 if(!(w>0))return;
 const u=dx/w,v=dz/w;
 const faceNormal=new Vector3().fromArray(n,prior*3);
 if(faceNormal.dot(new Vector3(-v,0,u))<.9999999)return;
 const oldSpace=new Matrix4().set(u,0,-v,left.x, 0,1,0,y, v,0,u,left.z, 0,0,0,1);
 if(diff(oldSpace.determinant(),1)>1e-12)return;
 const at=(i:number,f:boolean)=>new Vector3(S.corners[i].xz[0],f?S.roofY:S.corners[i].toe,S.corners[i].xz[1]).applyMatrix4(oldSpace);
 let count=0,errs=0;
 const assertWord=(i:number,q:Vector3)=>{
  const old=new Vector3().fromArray(p,i*3);
  errs=Math.max(errs,old.distanceTo(q));
  return Math.fround(q.x)===old.x&&Math.fround(q.y)===old.y&&Math.fround(q.z)===old.z;
 };
 for(let e=0;e<16;e++){
  const z=(e+1)%16,a0=at(e,false),a1=at(e,true),z0=at(z,false),z1=at(z,true);
  const vs=[a0,a1,z1,a0,z1,z0];
  if(!vs.every((q,j)=>assertWord(S.oldWall[0]+e*6+j,q)))return;
  count+=vs.length;
 }
 let roofs=0;
 for(const tri of S.roofTriangles){
  if(!tri.every((i,j)=>assertWord(S.oldRoof[0]+3*roofs+j,at(i,true))))return;
  roofs++;count+=3;
 }
 if(count!==138||roofs!==14||errs>1e-6)return;
 return {oldSpace,matchedVertices:count,matchedRoofTriangles:roofs,maxSeamM:errs};
}

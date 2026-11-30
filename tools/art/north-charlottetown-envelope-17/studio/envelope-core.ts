/** Exact virtual body in the inherited façade’s unplaced local-metre frame. */
import {Group,Mesh,MeshStandardMaterial,Color} from 'three';
import {EXACT_SHELL as S} from './exact-shell.generated.ts';
import {MeshKernel,type V,type V2} from './mesh-kernel.ts';
export const TOP=S.roofY;
export const FRONT=S.frontSide;
export const EDGECOUNT=S.corners.length;
export const MERGE_EPSILON=3e-6;
export type Edge=Readonly<{
 index:number; a:V2;b:V2;length:number;toeA:number;toeB:number;
 toe:(x:number)=>number;out:V2; to3:(x:number,y:number,z?:number)=>V;
}>;
export const EDGES:readonly Edge[]=Object.freeze(S.corners.map((b,index)=>{
 const a=S.corners[(index+1)%EDGECOUNT],dx=b.xz[0]-a.xz[0],dz=b.xz[1]-a.xz[1],length=Math.sqrt(dx*dx+dz*dz);
 const ux=dx/length,uz=dz/length,out:V2=[-uz,ux];
 return Object.freeze({index,a:a.xz,b:b.xz,length,toeA:a.toe,toeB:b.toe,out,
  toe:(x:number)=>a.toe+(b.toe-a.toe)*x/length,
  to3:(x:number,y:number,z=0):V=>x===0&&z===0?[a.xz[0],y,a.xz[1]]:x===length&&z===0?[b.xz[0],y,b.xz[1]]:
      [a.xz[0]+x*ux+z*out[0],y,a.xz[1]+x*uz+z*out[1]],
 });
}));
export function originalRoof(v:number,y:number=TOP):V{const c=S.corners[v];return [c.xz[0],y,c.xz[1]];}
export function originalToe(v:number):V{return originalRoof(v,S.corners[v].toe);}
export function closedSourceMeshes(){
 const b=new MeshKernel();
 for(const e of EDGES){const {length:w,to3:f,toeA:l,toeB:r}=e;b.quad(0,f(0,l),f(w,r),f(w,TOP),f(0,TOP));}
 for(const [i,j,k]of S.roofTriangles){
  b.tr(1,originalRoof(i),originalRoof(j),originalRoof(k));
  // Unseen reference closure of the exact toe contour. No surveyed floor.
  b.tr(2,originalToe(i),originalToe(k),originalToe(j));
 }
 const material=[
  new MeshStandardMaterial({name:'Original geometry wall control (unshaded catalogue pigment)',color:new Color(.520995557308197,.533276379108429,.4507857859134674),roughness:.94}),
  new MeshStandardMaterial({name:'Original flat roof geometry control',color:new Color(.22322796285152435,.14995978772640228,.09758734703063965),roughness:.91}),
  new MeshStandardMaterial({name:'Unmeasured underside closure',color:0x5a5650,roughness:1})
 ];
 const mesh=new Mesh(b.geometry(),material);mesh.name='Signed outline control';
 const group=new Group();group.add(mesh);group.name='Relative outline control · specimen 17';
 group.userData={...publicScope,finish:false,flatPigmentControlNotPlayerShader:true};
 return {group,textures:new Map(),dispose:()=>{mesh.geometry.dispose();material.forEach(m=>m.dispose());}};
}
export const publicScope=Object.freeze({scope:'Detached virtual-outline art specimen 17',worldAnchor:false,
 notInPlayer:true,survey:false,originalRoofFlat:true,sourceFootprintPreserved:true,returnDetailInterpretive:true,
 roofDetailInterpretive:true,openingPlacementInterpretive:true,civicIdentity:false});

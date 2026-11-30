/** The exact local virtual shell. All outer coordinates come from the signed stock row. */
import {Color,Group,Mesh,MeshStandardMaterial} from 'three';
import {EXACT_SHELL as S} from './exact-shell.generated.ts';
import {MeshKernel,type V,type V2} from './mesh-kernel.ts';
export const EAVE=S.eaveY;
export const RIDGE=S.ridge[0][1];
export const FRONT=S.frontSide;
export type Edge=Readonly<{
 index:number; a:V2;b:V2;length:number;toeA:number;toeB:number;
 toe:(x:number)=>number;out:V2;along:V2;to3:(x:number,y:number,z?:number)=>V;
}>;
export const EDGES:readonly Edge[]=Object.freeze(S.corners.map((b,index)=>{
 const a=S.corners[(index+1)%S.corners.length],dx=b.xz[0]-a.xz[0],dz=b.xz[1]-a.xz[1],length=Math.hypot(dx,dz);
 const ux=dx/length,uz=dz/length,out:V2=[-uz,ux],along:V2=[ux,uz];
 return Object.freeze({index,a:a.xz,b:b.xz,length,toeA:a.toe,toeB:b.toe,out,along,
  toe:(x:number)=>a.toe+(b.toe-a.toe)*x/length,
  to3:(x:number,y:number,z=0):V=>x===0&&z===0?[a.xz[0],y,a.xz[1]]:x===length&&z===0?[b.xz[0],y,b.xz[1]]:
      [a.xz[0]+x*ux+z*out[0],y,a.xz[1]+x*uz+z*out[1]],
 });
}));
export function from3(e:Edge,p:V):V{
 const x=p[0]-e.a[0],z=p[2]-e.a[1];
 return [x*e.along[0]+z*e.along[1],p[1],x*e.out[0]+z*e.out[1]];
}
export function capPoint(v:number):V{const c=S.corners[v];return c?[c.xz[0],EAVE,c.xz[1]]:S.ridge[v-S.corners.length];}
export function toePoint(v:number):V{const c=S.corners[v];return [c.xz[0],c.toe,c.xz[1]];}
export const ROOF_SLOPES=S.renderRosterTri.slice(0,4);
export const GABLE_INFILL=S.renderRosterTri.slice(4);
export const gableSide=(i:number)=>i===1||i===3;
/** Parameterization of one *original* exact gable triangle; no flat fitted replacement. */
export function gableOf(e:Edge){
 if(!gableSide(e.index))throw Error('not a source gable face');
 const apex=capPoint(e.index===1?4:5),[mid,,offset]=from3(e,apex),dy=apex[1]-EAVE;
 if(!(mid>0&&mid<e.length&&Math.abs(offset)<2e-5&&dy>0))throw Error('source gable warp or datum');
 const ceiling=(x:number)=>EAVE+dy*(x<=mid?x/mid:(e.length-x)/(e.length-mid));
 const point=(x:number,y:number,depth=0):V=>e.to3(x,y,offset*(y-EAVE)/dy+depth);
 return {e,apex,mid,offset,dy,ceiling,point};
}
export const publicScope=Object.freeze({scope:'Detached virtual-outline residential-sized cedar specimen 177',worldAnchor:false,
 notInPlayer:true,survey:false,originalRoofFlat:false,sourceFootprintPreserved:true,sourceRoofGablePreserved:true,
 illustrativeOnly:true,openingPlacementInterpretive:true,civicIdentity:false});
export function closedSourceMeshes(){
 const b=new MeshKernel();
 for(const e of EDGES){const {length:w,to3:f,toeA:l,toeB:r}=e;b.quad(0,f(0,l),f(w,r),f(w,EAVE),f(0,EAVE));}
 for(const [i,j,k]of GABLE_INFILL)b.tr(0,capPoint(i),capPoint(j),capPoint(k));
 for(const [i,j,k]of ROOF_SLOPES)b.tr(1,capPoint(i),capPoint(j),capPoint(k));
 // Non-survey underside, only used to bound the detached piece at the exact virtual toe.
 for(const [i,j,k]of S.bottomClosureTri)b.tr(2,toePoint(i),toePoint(j),toePoint(k));
 const color=(x:readonly[number,number,number])=>new Color(...x);
 const material=[
  new MeshStandardMaterial({name:'Original geometry wall control (flat stock catalogue pigment)',color:color(S.originalCatalogueWallLinear),roughness:.94}),
  new MeshStandardMaterial({name:'Original gabled roof geometry control (flat stock catalogue pigment)',color:color(S.originalCatalogueRoofLinear),roughness:.91}),
  new MeshStandardMaterial({name:'Unmeasured underside closure',color:0x5a5650,roughness:1})
 ];
 const mesh=new Mesh(b.geometry(),material);mesh.name='Signed gabled geometry control';
 const group=new Group();group.add(mesh);group.name='Relative outline control · specimen 177';
 group.userData={...publicScope,finish:false,flatPigmentControlNotPlayerShader:true};
 return {group,textures:new Map(),dispose:()=>{mesh.geometry.dispose();material.forEach(m=>m.dispose());}};
}

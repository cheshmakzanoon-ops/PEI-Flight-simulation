import {Color,Group,Mesh,MeshStandardMaterial} from 'three';
import {SHELL as S} from './exact-shell.generated.ts';
import {MeshKernel,type V,type V2} from './mesh-kernel.ts';
export const TOP=S.capY,STUDIO_HERO=S.hero,ROAD_EDGE=S.road;
export type Edge=Readonly<{i:number;left:V2;right:V2;length:number;toeA:number;toeB:number;axis:V2;out:V2;
 toe(x:number):number;point(x:number,y:number,z?:number):V}>;
export const EDGES:readonly Edge[]=Object.freeze(S.corners.map((a,i)=>{
 const b=S.corners[(i+1)%S.corners.length],dx=a.xz[0]-b.xz[0],dz=a.xz[1]-b.xz[1],length=Math.hypot(dx,dz);
 const x=dx/length,z=dz/length,dir:V2=[x,z],out:V2=[-z,x];
 return Object.freeze({i,left:b.xz,right:a.xz,length,toeA:b.toe,toeB:a.toe,axis:dir,out,toe:(l:number)=>b.toe+(a.toe-b.toe)*l/length,
  point:(w:number,y:number,s=0):V=>w===0&&s===0?[b.xz[0],y,b.xz[1]]:w===length&&s===0?[a.xz[0],y,a.xz[1]]:
   [b.xz[0]+w*x+s*out[0],y,b.xz[1]+w*z+s*out[1]]});
}));
export function rel(e:Edge,p:V):V{
 const x=p[0]-e.left[0],z=p[2]-e.left[1];
 return [x*e.axis[0]+z*e.axis[1],p[1],x*e.out[0]+z*e.out[1]];
}
export const toe=(i:number):V=>[S.corners[i].xz[0],S.corners[i].toe,S.corners[i].xz[1]];
export const cap=(i:number):V=>[S.corners[i].xz[0],TOP,S.corners[i].xz[1]];
export const scope=Object.freeze({subject:'Detached original artwork on virtual shell q130331/50',
 realCivicIdentity:false,buildingUseVerified:false,realMaterialVerified:false,worldAnchor:false,notInPlayer:true,
 virtualOriginalFootprint:true,virtualOriginalFlatCap:true,illustratedJoinery:true});

export function appendRoofAndBase(m:MeshKernel,top: (i:number)=>V=cap){
 for(const [a,b,c]of S.roofTri){
  m.tr(1,top(a),top(b),top(c));
  m.tr(2,toe(a),toe(c),toe(b));
 }
}
export function shellControl(){
 const k=new MeshKernel();
 for(const e of EDGES)k.quad(0,e.point(e.length,e.toeB),e.point(e.length,TOP),e.point(0,TOP),e.point(0,e.toeA));
 appendRoofAndBase(k);
 const mat=[
  new MeshStandardMaterial({name:'Exact virtual wall outline with old catalogue RGB',color:new Color(...S.oldWallLinear),roughness:1}),
  new MeshStandardMaterial({name:'Exact virtual flat roof with old catalogue RGB',color:new Color(...S.oldCapLinear),roughness:.94}),
  new MeshStandardMaterial({name:'Unmeasured underside closure',color:0x53534d,roughness:1})
 ];
 const mesh=new Mesh(k.geometry(),mat);mesh.name='Signed structural outline (not live-world shader)';
 const group=new Group();group.name='Souris low-rise structural control · unplaced';group.userData=scope;group.add(mesh);
 return {group,textures:new Map(),dispose(){mesh.geometry.dispose();mat.forEach(q=>q.dispose());}};
}

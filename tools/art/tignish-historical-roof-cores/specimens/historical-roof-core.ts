/** Open two-plane historic roof interiors: no georeference, exterior, or World integration. */
import * as T from 'three';
import {profileFor,COVERAGE_RECEIPT,TIGNISH_HISTORICAL_CORE_ORDINALS,TIGNISH_HISTORICAL_UNMODELED} from './profiles.generated.ts';
export {TIGNISH_HISTORICAL_CORE_ORDINALS,TIGNISH_HISTORICAL_UNMODELED};
export type RoofSide='local-negative-Z'|'local-positive-Z';
export const RIDGE_Y:0=0;
export const GRID_M:.5=.5;

function panel(x0:number,x1:number,z0:number,z1:number,g:number,drop:number,side:RoofSide,mat:T.MeshStandardMaterial){
 const geo=new T.BufferGeometry();
 const left=side==='local-negative-Z',s=left?1:-1;
 const points=[x0,z0,x0,z1,x1,z1,x1,z0];
 const pos=new Float32Array(12);
 const n=new T.Vector3(-g,1,-s*drop).normalize();
 const normals=new Float32Array(12);
 for(let i=0;i<4;i++){
  const x=points[2*i],z=points[2*i+1];
  pos.set([x,g*x+s*drop*z,z],i*3);
  normals.set(n.toArray(),i*3);
 }
 geo.setAttribute('position',new T.BufferAttribute(pos,3));
 geo.setAttribute('normal',new T.BufferAttribute(normals,3));
 geo.setIndex(new T.Uint16BufferAttribute([0,1,2,0,2,3],1));
 geo.computeBoundingBox();geo.computeBoundingSphere();
 const m=new T.Mesh(geo,mat);
 m.name=side;
 m.userData={role:side,kind:'separately attributable relative model plane',surveyed:false};
 m.receiveShadow=false;m.castShadow=false;
 return m;
}
export function makeTignishHistoricalRoofCore(ordinal:number){
 const p=profileFor(ordinal);
 if(!p)return undefined;
 const [i0,i1,j0,j1]=p.cells;
 const [g,a,b]=p.coefficients;
 const [x0,x1,z0,z1]=[i0*GRID_M,i1*GRID_M,j0*GRID_M,j1*GRID_M];
 const group=new T.Group();
 group.name='Tignish q22301 /'+p.ordinal+' historical roof core';
 group.userData={
  subject:'q22301/'+p.ordinal,scope:'detached local 2020 model interior only',
  sourceReceipt:COVERAGE_RECEIPT,units:'metres',convention:'X along, +Y up, Z across. Y=0 is own modeled ridge at X=0.',
  footprintCoverage:'closed modeled support only',worldAnchor:false,relativeAcrossOwners:false,eaves:false,surveyedCurrent:false
 };
 const mat=new T.MeshStandardMaterial({color:0x646260,roughness:.92,metalness:0,side:T.FrontSide,
  transparent:false,opacity:1,depthTest:true,depthWrite:true});
 mat.name='Untinted historical model matte (not source paint)';
 const negative=panel(x0,x1,z0,0,g,a,'local-negative-Z',mat);
 const positive=panel(x0,x1,0,z1,g,b,'local-positive-Z',mat);
 const parts=[negative,positive] as const;
 group.add(...parts);
 let disposed=false;
 const dispose=()=>{
  if(disposed)return;
  disposed=true;
  group.removeFromParent();group.remove(...parts);
  negative.geometry.dispose();positive.geometry.dispose();mat.dispose();
 };
 return {group,parts,profile:p,dispose};
}

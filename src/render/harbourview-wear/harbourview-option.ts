import type{ExactRowOffer}from'../rustico-timber-finish/shared-post-sort-loan.ts';
import {MeshStandardMaterial,type BufferGeometry,type Mesh,type PerspectiveCamera,type Scene,type WebGLRenderer} from 'three';
import {prepareHarbourviewRoad} from './prepare-harbourview.ts';
import {lendHarbourviewSortedMaterial} from './harbourview-sorted-material.ts';
import {HARBOURVIEW_AUTHORITY as A} from './harbourview-authority.ts';
type Owner=Readonly<{mesh:Mesh;geometry:BufferGeometry;material:MeshStandardMaterial;sourceRoad:string;current:()=>boolean}>;
type Arg=Readonly<{renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;source:Owner;signal:AbortSignal;present:()=>boolean}>;
type Report='original'|'owner-culled'|'one-sorted-slot';
type Option=Readonly<{live:()=>boolean;reserve:()=>boolean;exactCoownedRow:(permit:()=>boolean)=>ExactRowOffer|undefined;paint:(permit:()=>boolean,body:()=>void)=>Report;dispose:()=>void}>;
export async function prepareHarbourviewOption(o:Arg):Promise<Option|undefined>{
 const {renderer,scene,camera,source,signal}=o;
 const liveSource=()=>!signal.aborted&&source.sourceRoad===A.road&&source.current()&&
  source.mesh.geometry===source.geometry&&source.mesh.material===source.material;
 const present=()=>liveSource()&&o.present();
 if(!present()||!(source.material instanceof MeshStandardMaterial))return;
 const mesh=source.mesh as Mesh<BufferGeometry,MeshStandardMaterial>;
 const lease=await prepareHarbourviewRoad({renderer,scene,camera,signal,mesh,present,
  witnesses:A.attrs,matrix:A.model,materialKey:A.key,shaderWitness:A.stock,authoredWitness:A.art,plan:A.parts});
 if(!lease)return;
 let kept=false;
 try{
  if(!present()||lease.geometry!==source.geometry||!lease.arm())return;
  kept=true;
  const row={mesh,geometry:source.geometry,original:source.material,detail:lease.material};
  return {live:()=>liveSource()&&lease.current(),reserve:()=>liveSource()&&lease.arm(),
   exactCoownedRow:(permit)=>{
    const actual=()=>liveSource()&&lease.current()&&permit();
    if(!actual())return;
    return Object.freeze({role:'R' as const,mesh,geometry:source.geometry,stock:source.material,
     paint:lease.material,readOnlyProof:actual});
   },
   paint:(permit,body)=>lendHarbourviewSortedMaterial(renderer,scene,camera,row,()=>liveSource()&&lease.current()&&permit(),body),dispose:lease.dispose};
 }finally{if(!kept)lease.dispose();}
}

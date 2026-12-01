import {MeshStandardMaterial,type BufferGeometry,type Mesh,type PerspectiveCamera,type Scene,type WebGLRenderer} from 'three';
import {prepareWestRoad} from './prepare-west-road.ts';
import {lendSourisSortedRoadMaterial} from './souris-r-sorted-material.ts';
import type {RoadLease} from './session.ts';
import witness from './ROAD-MATERIAL-WITNESS.json';
import plan from './ROAD-WEST-SOURCE.json';
const NETWORK='72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1';
export type Source=Readonly<{
 mesh:Mesh;geometry:BufferGeometry;material:MeshStandardMaterial;sourceRoad:string;current():boolean;
}>;
type Args=Readonly<{
 renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;source:Source;
 signal:AbortSignal;present:()=>boolean;
}>;
export async function prepareSourisWestRoadOption(o:Args):Promise<RoadLease|undefined>{
 const {renderer,scene,camera,source,signal}=o;
 const liveSource=()=>!signal.aborted&&source.sourceRoad===NETWORK&&source.current()&&
  source.mesh.geometry===source.geometry&&source.mesh.material===source.material;
 const present=()=>liveSource()&&o.present();
 if(!present()||!(source.material instanceof MeshStandardMaterial))return;
 const mesh=source.mesh as Mesh<BufferGeometry,MeshStandardMaterial>;
 const s=witness.stock;
 const seat=await prepareWestRoad({renderer,scene,camera,signal,mesh,present,
  witnesses:{position:s.P,normal:s.N,color:s.C,roadSurface:s.S},matrix:s.M,materialKey:s.stockKey,
  shaderWitness:witness.stockHook as [string,string],authoredWitness:witness.authoredHook as [string,string],
  plan:plan as unknown as Parameters<typeof prepareWestRoad>[0]['plan']});
 if(!seat)return;
 let kept=false;
 try{
  if(!present()||seat.geometry!==source.geometry||!seat.arm())return;
  kept=true;
  const owner={mesh,geometry:source.geometry,original:source.material,detail:seat.material};
  return {live:()=>liveSource()&&seat.current(),reserve:()=>liveSource()&&seat.arm(),
   paint:(permit,body)=>lendSourisSortedRoadMaterial(renderer,scene,camera,owner,permit,body),
   dispose:seat.dispose};
 }finally{if(!kept)seat.dispose();}
}

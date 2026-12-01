import {Group,Mesh,MeshStandardMaterial} from 'three';
import {GAIN,detachedJunction} from './art.ts';
import {olearyLinkPrograms} from '../../oleary-railway/program-gate.ts';
import {verifiedRoofPrefix}from './roof-prefix.ts';
import type {Artwork,Context,JoinedRoad,SourceLease} from './native.types.ts';
const program=(r:Context['renderer'],m:MeshStandardMaterial)=>
 (r.properties.get(m) as {currentProgram?:{program?:WebGLProgram}}).currentProgram?.program;
export async function prepare(ctx:Context,w:JoinedRoad,registered:()=>boolean,signal:AbortSignal,roof:SourceLease):Promise<Artwork|undefined>{
 const {renderer:r,camera,scene}=ctx,original=w.owner.material;
 if(!registered()||signal.aborted||!(original instanceof MeshStandardMaterial))return;
 const roofPrefix=await verifiedRoofPrefix(roof.prefix,()=>registered()&&!signal.aborted&&roof.current());
 if(!roofPrefix||!roofPrefix()||!registered()||signal.aborted)return;
 const a=await detachedJunction({mesh:w.owner.mesh,geometry:w.joined,material:original,sourceRoad:w.owner.sourceRoad,registered},2);
 if(!a)return;
 const bench=new Group(),actor=new Mesh(w.joined,a.material);
 actor.frustumCulled=false;bench.add(actor);
 let adopted=false;
 try{
  if(!a.still()||signal.aborted)return;
  const gl=r.getContext();
  const proof=await olearyLinkPrograms(r,camera,scene,1,false,14000)(bench,signal);
  const p=program(r,a.material);
  const linked=()=>!!proof&&proof()&&!!p&&r.getContext()===gl&&!gl.isContextLost()&&program(r,a.material)===p;
  if(signal.aborted||!a.still()||!a.linked()||!linked()||!p||!gl.isProgram(p)||
    gl.getProgramParameter(p,gl.LINK_STATUS)!==true||gl.getUniformLocation(p,GAIN)===null||gl.getAttribLocation(p,'roadSurface')<0)return;
  if(!roofPrefix())return;
  adopted=true;return {...a,linked,roofPrefix};
 }finally{bench.clear();if(!adopted)a.dispose();}
}

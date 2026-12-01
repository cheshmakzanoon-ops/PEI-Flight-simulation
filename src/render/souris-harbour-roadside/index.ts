import {Group,Mesh, type BufferGeometry,type Camera,type Scene,type ShaderMaterial,type WebGLRenderer} from 'three';
import {olearyLinkPrograms} from '../oleary-railway/program-gate.ts';
import {buildRoadsideGeometry} from './roadside-suffix-geometry.ts';
import {prepareRoadsideMaterial,ROADSIDE_GAIN} from './roadside-material.ts';
import {loadRoadsideSuffix} from './roadside-suffix.ts';
import type {RoadsideShape} from './shape-authority.ts';
import {submitRoadsideFrame} from './roadside-draw.ts';
import uri from './roadside-relief.rgpack?url&no-inline';

type Args=Readonly<{
 above:BufferGeometry; foundation:BufferGeometry; ancestor:ShaderMaterial;
 current:()=>boolean; prepared:()=>boolean; linkedAbove:()=>boolean;
 accept:(q:RoadsideShape)=>((range?:number)=>boolean)|undefined;
 renderer:WebGLRenderer;camera:Camera;scene:Scene;url:URL;
}>;
export type RoadsideExtension=Readonly<{
 shape:RoadsideShape;material:ShaderMaterial;gain:{value:number};
 current:()=>boolean; linked:()=>boolean; submitting:(range?:number)=>boolean;dispose:()=>void;paint:typeof submitRoadsideFrame;
}>;
const live=(f:()=>boolean)=>{try{return f()===true;}catch{return false;}};
export async function prepareRoadsideExtension(q:Args,signal:AbortSignal):Promise<RoadsideExtension|undefined>{
 const pre=()=>!signal.aborted&&live(q.prepared)&&live(q.current)&&live(q.linkedAbove);
 if(!pre())return;
 const raw=await loadRoadsideSuffix(q.url,uri,signal);
 if(!raw||!pre())return;
 const shape=await buildRoadsideGeometry(q.above,q.foundation,raw,q.current,signal);
 if(!shape)return;
 let m:Awaited<ReturnType<typeof prepareRoadsideMaterial>>,kept=false;
 try{
  if(!pre())return;
  const submit=q.accept(shape);
  if(!submit||!pre())return;
  m=await prepareRoadsideMaterial(q.ancestor,()=>live(q.current)&&live(q.linkedAbove),async(material,signal)=>{
   const g=new Group(),mesh=new Mesh(shape.geometry,material);mesh.frustumCulled=false;g.add(mesh);
   try{
    const check=await olearyLinkPrograms(q.renderer,q.camera,q.scene,1,false,14000)(g,signal);
    if(!check?.()||!pre())return;
    const gl=q.renderer.getContext() as WebGL2RenderingContext;
    if(!(gl instanceof WebGL2RenderingContext)||gl.isContextLost())return;
    const lookup=()=>(q.renderer.properties.get(material) as {currentProgram?:{program?:WebGLProgram}}).currentProgram?.program;
    const program=lookup();
    if(!program||!gl.isProgram(program)||!gl.getProgramParameter(program,gl.LINK_STATUS)||
       [ROADSIDE_GAIN,'srsV5CutPermit','srsWestLive','capMap75','capGain75'].some(x=>gl.getUniformLocation(program,x)===null)||
       gl.getAttribLocation(program,'homeFinish')<0)return;
    return ()=>check()&&!gl.isContextLost()&&lookup()===program;
   }finally{g.clear();}
  },signal);
  if(!m||!pre()||!shape.current()||!m.current())return;
  let alive=true;const material=m;kept=true;
  return Object.freeze({shape,material:m.material,gain:m.gain,paint:submitRoadsideFrame,
   current:()=>alive&&shape.current()&&material.current(),linked:()=>alive&&material.current(),
   submitting:(range=Infinity)=>alive&&submit(range),
   dispose(){if(alive){alive=false;try{material.dispose();}finally{shape.dispose();}}}});
 }finally{if(!kept){try{m?.dispose();}finally{shape.dispose();}}}
}

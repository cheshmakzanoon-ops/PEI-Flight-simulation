import {Group,Mesh,Texture,type BufferGeometry,type Camera,type Scene,type ShaderMaterial,type WebGLRenderer} from 'three';
import {olearyLinkPrograms} from '../oleary-railway/program-gate.ts';
import {prepareReliefMaterial} from './material.ts';
import {prepareReliefGeometry} from './loader.ts';
import {V5} from './pins.ts';
import wire from './v5-two-shells.rg.gz?url&no-inline';
type Parent={
 geometry:BufferGeometry; material:ShaderMaterial; ownerCurrent:()=>boolean; prepared:()=>boolean;
 accept:(bank:{source:BufferGeometry;candidate:BufferGeometry;current:()=>boolean;material:ShaderMaterial})=>(()=>boolean)|undefined;
};
async function exactLocalPack(signal:AbortSignal){
 const a=new URL(wire,location.href);
 if(a.origin!==location.origin||a.search||a.hash)return;
 const r=await fetch(a,{signal:AbortSignal.any([signal,AbortSignal.timeout(8500)]),
  cache:'no-store',credentials:'same-origin',redirect:'error'});
 if(!r.ok||r.url!==a.href||!r.body)return;
 const cl=r.headers.get('Content-Length');
 if(cl!==null&&Number(cl)!==V5.packedBytes)return;
 const reader=r.body.getReader(),bytes=new Uint8Array(V5.packedBytes);
 let at=0,done=false;
 try{
  while(!signal.aborted){
   const v=await reader.read();
   if(v.done){done=true;break;}
   if(at+v.value.byteLength>bytes.length)return;
   bytes.set(v.value,at);at+=v.value.byteLength;
  }
  return done&&at===bytes.length&&!signal.aborted?bytes:undefined;
 }finally{if(!done)void reader.cancel().catch(()=>{});reader.releaseLock();}
}
export async function prepareSourisAboveGradeArt(p:Parent,r:WebGLRenderer,c:Camera,s:Scene,signal:AbortSignal){
 const ready=()=>!signal.aborted&&p.prepared()&&p.ownerCurrent();
 if(!ready()||!(p.material.uniforms.capMap75?.value instanceof Texture))return;
 const data=await exactLocalPack(signal);
 if(!data||!ready())return;
 const bank=await prepareReliefGeometry(p.geometry,data,p.ownerCurrent);
 if(!bank)return;
 let mat:ReturnType<typeof prepareReliefMaterial>,retained=false;
 const bench=new Group();
 try{
  if(!bank.exact()||!ready())return;
  mat=prepareReliefMaterial(p.material);if(!mat)return;
  const mesh=new Mesh(bank.candidate,mat.material);mesh.frustumCulled=false;bench.add(mesh);
  const available=await olearyLinkPrograms(r,c,s,1,false,18000)(bench,signal);
  if(!available?.()||!ready()||!bank.exact())return;
  const gl=r.getContext() as WebGL2RenderingContext;
  const lookup=()=>(r.properties.get(mat!.material) as {currentProgram?:{program?:WebGLProgram}}).currentProgram?.program;
  const program=lookup();
  if(!program||!gl.isProgram(program)||!gl.getProgramParameter(program,gl.LINK_STATUS)||
     gl.getUniformLocation(program,'srsV5CutPermit')===null||gl.getUniformLocation(program,'capMap75')===null)return;
  let live=true;
  const current=()=>live&&!!available?.()&&bank.current()&&p.ownerCurrent()&&!gl.isContextLost()&&lookup()===program&&
     !mat!.incompatibleValueForDebug()&&p.material.uniforms.capMap75?.value instanceof Texture;
  const submitting=p.accept({source:p.geometry,candidate:bank.candidate,current,material:mat.material});
  if(!submitting||!current()||!ready())return;
  retained=true;
  return {geometry:bank.candidate,material:mat.material,gain:mat.cutGain,submitting,current,
   dispose(){if(live){live=false;mat!.dispose();bank.dispose();}}};
 }finally{bench.clear();if(!retained){mat?.dispose();bank.dispose();}}
}

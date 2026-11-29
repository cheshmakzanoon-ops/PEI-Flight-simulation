import * as T from 'three';
import {townWitnessPins as pins} from './ordinary-town-pins.generated.ts';

type F={time:number;x:number;y:number;z:number;heading:number;status:string};
type Mesh=T.Mesh<T.BufferGeometry,T.Material>;
const frames:unknown[]=[];
let begin:{id:string;trusted:boolean}|undefined,state:unknown,error:string|undefined;
window.addEventListener('click',e=>{
 const n=e.target instanceof Element?e.target.closest('button#start'):null;
 if(n)begin={id:n.id,trusted:e.isTrusted};
},true);
const mats=new WeakMap<T.ShaderMaterial,Map<string,T.ShaderMaterial>>();
const H=async(a:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),v=>v.toString(16).padStart(2,'0')).join('');
function marker(original:T.ShaderMaterial,a:number,b:number,opposite:boolean){
 let slots=mats.get(original);if(!slots)mats.set(original,slots=new Map());
 const key=[a,b,Number(opposite)].join('/');
 const found=slots.get(key);if(found)return found;
 const start='void main(){',final='#include <colorspace_fragment>';
 if(original.vertexShader.split(start).length!==2||original.fragmentShader.split(final).length!==2||
   original.transparent||!original.depthWrite||!original.depthTest)throw Error('unknown original roof program');
 const m=new T.ShaderMaterial().copy(Object.create(original,{uniforms:{value:{}}}) as T.ShaderMaterial);
 m.uniforms=original.uniforms;m.onBeforeCompile=original.onBeforeCompile;m.customProgramCacheKey=original.customProgramCacheKey;
 m.vertexShader='flat varying int townRole;\n'+original.vertexShader.replace(start,start+
  'townRole=(gl_VertexID>='+a+'&&gl_VertexID<'+b+')?1:0;');
 m.fragmentShader='flat varying int townRole;\n'+original.fragmentShader.replace(final,final+
  '\nif(townRole==1&&roof>.5)gl_FragColor.rgb=vec3('+(opposite?'0.,1.,0.':'1.,0.,1.')+');');
 slots.set(key,m);return m;
}

export function recordOrdinaryTown(r:T.WebGLRenderer,s:T.Scene,c:T.PerspectiveCamera,buildingOwner:unknown,
 route:string,mode:string,view:number,f:F,draw:()=>void){
 const pin=pins.find(x=>x.route===route);if(!pin)return false;
 const b=buildingOwner as {meshes:Map<string,Mesh>}|undefined;
 const mesh=b?.meshes.get(pin.tile);
 state={route,mode,view,t:f.time,exists:!!mesh,frames:frames.length,error,begin};
 if(error||view!==0||mode!=='flight'||!begin?.trusted||f.status!=='flying'||frames.length>=pin.times.length)return false;
 const t=pin.times[frames.length];if(f.time<t)return false;
 let ordinaryDrawn=false;
 try{
  const gl=r.getContext();
  if(!mesh||!mesh.visible||f.time>t+.16||r.getRenderTarget()!==null||r.xr.isPresenting||
    gl.isContextLost()||r.getPixelRatio()!==1||gl.getParameter(gl.SAMPLES)!==4||
    r.domElement.width!==1200||r.domElement.height!==760)throw Error('missing original target, unsupported native state or missed fixed time');
  const g=mesh.geometry,p=g.getAttribute('position'),top=g.getAttribute('topFlag'),[a,z]=pin.span;
  if(g.index||g.groups.length||g.drawRange.start||g.drawRange.count!==Infinity||
    p.count!==pin.expectedVertexCount||p.count!==top.count)throw Error('foreign source draw topology');
  const stockRoofIndices=Array.from({length:z-a},(_,j)=>j+a).filter(j=>top.getX(j)>.5);
  if(stockRoofIndices.length!==pin.triangles*3||
    stockRoofIndices.some(j=>p.getY(j)!==pin.flatY))throw Error('original flat F32 range changed');
  const orig=r.renderBufferDirect;let native:T.ShaderMaterial|undefined,ownerMaterial:T.ShaderMaterial|undefined;
  const expose=(substitute?:T.ShaderMaterial)=>{
   let n=0;const queue:string[]=[];
   r.renderBufferDirect=(...args)=>{
    const [camera,scene,geometry,material,obj,group]=args;
    if(camera!==c||scene!==s||r.getRenderTarget()!==null)throw Error('unexpected nested draw');
    queue.push([geometry.id,obj.id,material.uuid,group?.materialIndex??-1].join('/'));
    if(obj===mesh){
     if(geometry!==g||group!=null||g.getAttribute('position')!==p||g.getAttribute('topFlag')!==top||
       !(material instanceof T.ShaderMaterial)||ownerMaterial&&ownerMaterial!==material)throw Error('invalid original roof material');
     ownerMaterial=material;n++;if(substitute)args[3]=substitute;
    }
    return orig.apply(r,args);
   };
   try{draw();}finally{r.renderBufferDirect=orig;}
   if(n!==1||gl.getError()!==gl.NO_ERROR)throw Error('witness did not get exactly one ordinary target draw');
   return{png:r.domElement.toDataURL(),queue,calls:r.info.render.calls,tris:r.info.render.triangles};
  };
  const old=expose();ordinaryDrawn=true;native=ownerMaterial;
  if(!native)throw Error('missing linked source roof program');
  let A:ReturnType<typeof expose>,B:ReturnType<typeof expose>,restore:ReturnType<typeof expose>;
  try{A=expose(marker(native,a,z,false));B=expose(marker(native,a,z,true));}
  finally{restore=expose();}
  const world=mesh.matrixWorld.elements.slice();
  const keys=Object.keys(pin.attributes[0]) as (keyof typeof pin.attributes[0])[];
  const seal=Promise.all([
   Promise.all(keys.map(k=>{const d=g.getAttribute(k).array;return H(new Uint8Array(d.buffer,d.byteOffset,d.byteLength) as Uint8Array<ArrayBuffer>);})),
   H(new TextEncoder().encode(native.vertexShader+'\n'+native.fragmentShader))
  ]).then(([digests,stockProgram])=>{
   const attributes=Object.fromEntries(keys.map((k,i)=>[k,digests[i]]));
   const match=pin.attributes.some(m=>keys.every(k=>m[k]===attributes[k]))&&pin.world.some(m=>m.every((v,i)=>v===world[i]));
   return{attributes,match,stockProgram};
  });
  frames.push({route,ordinal:pin.ordinal,tile:pin.tile,triangleCount:stockRoofIndices.length/3,f:{...f},
   camera:c.position.toArray(),V:c.matrixWorldInverse.elements.slice(),P:c.projectionMatrix.elements.slice(),
   sourceWorld:world,old,A,B,restore,seal,begin});
  return true;
 }catch(e){
  error=String(e);state={route,mode,view,t:f.time,exists:!!mesh,frames:frames.length,error,begin};
  return ordinaryDrawn;
 }
}
Object.assign(window,{__ordinaryTownState:()=>state,__ordinaryTownFrames:frames});

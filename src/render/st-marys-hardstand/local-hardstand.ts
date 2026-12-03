import {BufferAttribute,Mesh,REVISION,type Camera,type Scene,type WebGLRenderer} from 'three';
import type {World} from '../world.ts';
import {parkingGeometry,seatParking} from '../parking-surfaces.ts';
import {parkingMaterial} from '../parking-material.ts';
import {ST_MARYS_COURT as LOT} from './court.seed.ts';
const PIN={
 key:'27-14',
 // All words of the exact native N112 terrain donor are pinned below.
 exactP:'55d795287b359d6e3ae29b6c25ec279c092a6179a532953137ffc2f721bf4914',
 exactE:'33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa',
} as const;
const digest=async (a:BufferAttribute)=>{
 const source=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(source))),a=>a.toString(16).padStart(2,'0')).join('');
};
const signature=(owner:BufferAttribute)=>[owner.array,owner.version,owner.count] as const;
const current=(owner:BufferAttribute,s:ReturnType<typeof signature>)=>owner.array===s[0]&&owner.version===s[1]&&owner.count===s[2];
export async function prepareStMarysHardstand(world:World,scene:Scene,r:WebGLRenderer,camera:Camera,signal:AbortSignal,dispatch:()=>boolean){
 const ok=()=>!signal.aborted&&dispatch();
 if(REVISION!=='187'||!ok()||!globalThis.crypto?.subtle)return;
 const gl=r.getContext();
 if(!(gl instanceof WebGL2RenderingContext)||gl.isContextLost()||r.getRenderTarget()!==null||
    r.xr.isPresenting||scene.overrideMaterial||camera.layers.mask!==1||gl.getParameter(gl.SAMPLES)!==4)return;
 const owner=world.rollingCanopyOwner(LOT.box);
 if(owner?.key!==PIN.key)return;
 const g=owner.geometry,P=g.getAttribute('position'),I=g.index;
 if(!(P instanceof BufferAttribute)||!(I instanceof BufferAttribute)||!g.boundingSphere||
    P.count!==12769||P.itemSize!==3||!(P.array instanceof Float32Array)||
    I.count!==75264||I.itemSize!==1||!(I.array instanceof Uint16Array)||g.groups.length||
    g.drawRange.start!==0||g.drawRange.count!==Infinity)return;
 const ps=signature(P),is=signature(I),stamp=world.visualGroundSignature(LOT.box);
 if(!stamp||stamp.includes('*')||stamp.includes('g;'))return;
 const pinned=()=>!signal.aborted&&!gl.isContextLost()&&r.getContext()===gl&&r.getRenderTarget()===null&&
   !r.xr.isPresenting&&!scene.overrideMaterial&&camera.layers.mask===1&&g.getAttribute('position')===P&&g.index===I&&
   current(P,ps)&&current(I,is)&&world.rollingCanopyStill(PIN.key,g)&&
   world.visualGroundSignature(LOT.box)===stamp;
 if(!(await Promise.all([digest(P),digest(I)]).then(([p,e])=>p===PIN.exactP&&e===PIN.exactE))||!pinned()||!ok())return;
 const model=parkingGeometry(LOT,world.terrain,(x,z)=>world.cover.distance(world.terrain,x,z)>=.55,
  b=>world.terrain.inlandGrids.some(g=>b[0]<g.x1&&b[2]>g.x0&&b[1]<g.z1&&b[3]>g.z0));
 const geometry=model.geometry,rows=geometry.getAttribute('position').count;
 let keep=false,material:ReturnType<typeof parkingMaterial>|undefined;
 try{
  if(!rows||rows>8000||!ok()||!pinned())return;
  seatParking(model,LOT,(x,z)=>world.visualGroundHeight(x,z));
  material=parkingMaterial(world.sun,world.buildingShadows,true);
  // This one documented court only: a neutral illustrative gray instead of
  // the generic warm paved palette. No measured pavement binder or RGB.
  const style='if(park.x>4.5&&park.x<5.5)c=vec3(.150,.137,.119);';
  const shader=material.fragmentShader;
  if(shader.split(style).length!==2)return;
  material.fragmentShader=shader.replace(style,'if(park.x>4.5&&park.x<5.5)c=vec3(.108,.111,.108);');
  material.customProgramCacheKey=()=> 'st-marys-dated-neutral-gray-v1';
  const mesh=new Mesh(geometry,material);
  mesh.position.set(LOT.ox,0,LOT.oz);mesh.name='Souris dated neutral St Marys hardstand';
  // Warm this exact painter while detached. It must never appear at Dispatch.
  const compiled=r.compile(mesh,camera,scene);
  const h=(r.properties.get(material) as {currentProgram?:{program:WebGLProgram;isReady():boolean}}).currentProgram;
  if(!compiled.has(material)||!h||!gl.isProgram(h.program))return;
  mesh.visible=false;
  const deadline=performance.now()+2400;
  while(!h.isReady()){
   if(!ok()||!pinned()||performance.now()>deadline)return;
   await new Promise(resolve=>setTimeout(resolve,16));
  }
  if(!ok()||!pinned()||!gl.isProgram(h.program)||gl.getProgramParameter(h.program,gl.LINK_STATUS)!==true)return;
  scene.add(mesh);keep=true;
  let disposed=false;
  const ready=()=>!disposed&&pinned()&&!mesh.visible&&mesh.parent===scene&&mesh.geometry===geometry&&mesh.material===material&&h.isReady();
  const begin=()=>{
   if(!ready())return;
   const p=camera.position;
   material!.uniforms.parkAltitude.value=Math.max(0,p.y-world.visualGroundHeight(p.x,p.z));
   mesh.visible=true;
   return ()=>{mesh.visible=false;};
  };
  const dispose=()=>{
   if(disposed)return;disposed=true;
   mesh.visible=false;mesh.removeFromParent();
   try{geometry.dispose();}finally{material!.dispose();}
  };
  return Object.freeze({ready,begin,dispose});
 }finally{if(!keep){try{geometry.dispose();}finally{material?.dispose();}}}
}

import {streetNativeBox} from '../queens-harbour-walls/street-raster-size.ts';
import {BufferAttribute,BufferGeometry,Mesh,MeshBasicMaterial,Object3D,ShaderMaterial,REVISION} from 'three';
import type {PerspectiveCamera,Scene,WebGLRenderer} from 'three';
import {forkLiveShaderUniforms} from '../live-shader-uniforms.ts';
import {APRON} from './pins.ts';
import {APRON_GAIN,APRON_ROLE,composeQueensAsphalt} from './material.ts';

export type ApronSource=Readonly<{mesh:Mesh;current:()=>boolean}>;
type Setup=Readonly<{renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;source:ApronSource;
 signal:AbortSignal;allowed:()=>boolean}>;
const allow=(f:()=>boolean)=>{try{return f()}catch{return false;}};
const names=Object.keys(APRON.attributes).sort();
const exactProjection=[1.2702701091766357,0,0,0,0,2.0056896209716797,0,0,0,0,-1.0000004768371582,-1,0,0,-.1600000411272049,0] as const;
function sameRaster(renderer:WebGLRenderer,gl:WebGL2RenderingContext,camera:PerspectiveCamera){
 const v=gl.getParameter(gl.VIEWPORT) as Int32Array;
 const z=streetNativeBox(renderer.getPixelRatio(),gl.drawingBufferWidth,gl.drawingBufferHeight);
 return !!z&&
  gl.getParameter(gl.SAMPLES)===4&&gl.getParameter(gl.DEPTH_BITS)===24&&gl.getParameter(gl.ALPHA_BITS)===8&&
  gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null&&gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)===null&&
  v.length===4&&v[0]===0&&v[1]===0&&v[2]===z[0]&&v[3]===z[1]&&
  camera.aspect===1200/760&&camera.fov===53&&camera.near===.08&&camera.far===350000&&
  camera.projectionMatrix.elements.every((p,i)=>Math.fround(p)===exactProjection[i]);
}

const linked=(r:WebGLRenderer,m:ShaderMaterial)=> (r.properties.get(m) as {currentProgram?:{program:WebGLProgram;isReady:()=>boolean}}).currentProgram;
const sha=async(x:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',x)),v=>v.toString(16).padStart(2,'0')).join('');
const byteWords=(a:BufferAttribute)=>Uint8Array.from(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength));
const pause=()=>new Promise<void>(resolve=>setTimeout(resolve,18));
export function apronRoles(){
 const r=new Uint8Array(APRON.rows);r.fill(4,11430,12405);return r;
}
export async function prepareQueensApron(x:Setup){
 const {renderer:r,scene,camera,source,signal}=x,m=source.mesh,old=m.geometry,stock=m.material,gl=r.getContext();
 if(REVISION!=='187'||!crypto?.subtle||!(gl instanceof WebGL2RenderingContext)||!(stock instanceof ShaderMaterial)||
    !(old instanceof BufferGeometry)||!m.parent||!old.boundingSphere||m.name!==APRON.meshName||
    m.parent.name!==APRON.group||m.parent.parent!==scene||old.index||old.getIndirect()||old.groups.length||
    old.drawRange.start!==0||old.drawRange.count!==Infinity||Object.keys(old.attributes).sort().join()!==names.join())return;
 const originalProgram=linked(r,stock),parent=m.parent,renderOrder=m.renderOrder,uniforms=stock.uniforms;
 const materialVersion=stock.version,environment=scene.environment;
 const v=stock.vertexShader,f=stock.fragmentShader;
 if(!originalProgram||!originalProgram.isReady()||!gl.isProgram(originalProgram.program)||
    !Object.keys(uniforms).sort().every((a,i)=>a===APRON.sourceUniforms[i])||Object.keys(uniforms).length!==2)return;
 const wrapper=Object.entries(uniforms),bounds=[...old.boundingSphere.center.toArray(),old.boundingSphere.radius];
 const fields=names.map(name=>{
  const a=old.getAttribute(name),p=APRON.attributes[name as keyof typeof APRON.attributes];
  if(!(a instanceof BufferAttribute)||!(a.array instanceof Float32Array)||a.count!==APRON.rows||a.itemSize!==p.size||
     a.normalized!==p.normalized||a.array.byteLength!==p.bytes)return;
  return {name,a,array:a.array,version:a.version,p};
 });
 if(fields.some(q=>!q))return;
 const sourceState=()=>Object.entries(APRON.sourceState).every(([k,v])=>(stock as unknown as Record<string,unknown>)[k]===v);
 const verifyGeometry=()=>m.geometry===old&&old.boundingSphere!==null&&
  [...old.boundingSphere.center.toArray(),old.boundingSphere.radius].every((a,i)=>a===bounds[i])&&
  !old.index&&!old.getIndirect()&&!old.groups.length&&old.drawRange.start===0&&old.drawRange.count===Infinity&&
  Object.keys(old.attributes).length===fields.length&&fields.every(q=>!!q&&old.getAttribute(q.name)===q.a&&q.a.array===q.array&&q.a.version===q.version);
 const still=()=>!signal.aborted&&allow(x.allowed)&&allow(source.current)&&r.getContext()===gl&&!gl.isContextLost()&&
  r.getRenderTarget()===null&&r.sortObjects&&!r.xr.enabled&&!r.shadowMap.enabled&&!scene.overrideMaterial&&
  sameRaster(r,gl,camera)&&
  m.material===stock&&m.parent===parent&&parent.parent===scene&&m.visible&&parent.visible&&
  m.renderOrder===renderOrder&&m.layers.test(camera.layers)&&m.onBeforeRender===Object3D.prototype.onBeforeRender&&
  m.onAfterRender===Object3D.prototype.onAfterRender&&m.matrixWorld.elements.every((a,i)=>Math.fround(a)===APRON.matrix[i])&&
  stock.version===materialVersion&&stock.vertexShader===v&&stock.fragmentShader===f&&stock.uniforms===uniforms&&
  wrapper.every(([k,b])=>uniforms[k]===b)&&scene.environment===environment&&
  linked(r,stock)===originalProgram&&sourceState()&&verifyGeometry();
 if(!still())return;
 const role=apronRoles(),shader=composeQueensAsphalt(v,f);
 if(!shader||await sha(role)!==APRON.roleSha||await sha(new TextEncoder().encode(v+'\0'+f))!==APRON.shaderSha||
    !(await Promise.all(fields.map(async q=>!!q&&await sha(byteWords(q.a))===q.p.sha))).every(Boolean)||!still())return;
 const g=new BufferGeometry(),gain={value:0};
 for(const q of fields)if(q)g.setAttribute(q.name,q.a);
 const roleAttribute=new BufferAttribute(role,1,false);
 g.setAttribute(APRON_ROLE,roleAttribute);
 g.boundingSphere=old.boundingSphere.clone();g.boundingBox=old.boundingBox?.clone()??null;
 const art=forkLiveShaderUniforms(stock,{[APRON_GAIN]:gain});
 art.vertexShader=shader.vertexShader;art.fragmentShader=shader.fragmentShader;
 art.name='Queens waterfront asphalt finish';
 const helper=new MeshBasicMaterial({visible:false});
 // The invisible-material carrier registers just the extra VBO in r187.
 // The actual parking mesh/material and stock sort input are never assigned.
 const carrier=new Mesh(g,helper);carrier.frustumCulled=false;carrier.layers.mask=m.layers.mask;carrier.visible=false;
 scene.add(carrier);
 let ready=false,dead=false,busy=false;
 const release=()=>{
  scene.remove(carrier);for(const q of names)g.deleteAttribute(q);
  g.dispose();helper.dispose();art.dispose();
 };
 try{
  const detached=new Mesh(g,art),compiled=r.compile(detached,camera,scene),program=linked(r,art);
  if(compiled.size!==1||!compiled.has(art)||!program||!gl.isProgram(program.program))return;
  for(let i=0;!program.isReady();i++){
   if(i>=160||!still()||linked(r,art)!==program)return;
   await pause();
  }
  if(!still()||gl.getProgramParameter(program.program,gl.LINK_STATUS)!==true||
     gl.getAttribLocation(program.program,APRON_ROLE)<0||gl.getUniformLocation(program.program,APRON_GAIN)===null)return;
  const current=()=>!dead&&still()&&carrier.parent===scene&&carrier.geometry===g&&carrier.material===helper&&
   !helper.visible&&g.getAttribute(APRON_ROLE)===roleAttribute&&g.index===null&&linked(r,art)===program;
  const live=()=>!busy&&!carrier.visible&&gain.value===0&&allow(current);
  const paint=(original:()=>void,strength=1)=>{
   if(!live()||!Number.isFinite(strength)||strength<=0||strength>1){original();return;}
   const list=r.renderLists.get(scene,0),sort=list.sort,d=Object.getOwnPropertyDescriptor(list,'sort');
   if(!d?.configurable||d.value!==sort||typeof sort!=='function'){original();return;}
   const stamp=r.info.render.frame;
   type Row=typeof list.opaque[number];
   let row:Row|undefined,sorts=0;
   const ours:typeof sort=function(this:typeof list,...params){
    Reflect.apply(sort,this,params);
    if(++sorts!==1||this!==list||list.sort!==ours||r.info.render.frame!==stamp+1||list.transmissive.length||!allow(current))return;
    const hits=list.opaque.filter(y=>y.object===m);
    if(hits.length!==1||hits[0].geometry!==old||hits[0].material!==stock||hits[0].group!==null||
       list.transparent.some(y=>y.object===m)||list.transmissive.some(y=>y.object===m))return;
    const a=hits[0];
    if(!Object.getOwnPropertyDescriptor(a,'geometry')?.writable||!Object.getOwnPropertyDescriptor(a,'material')?.writable)return;
    row=a;
    a.geometry=g;a.material=art;
   };
   try{Object.defineProperty(list,'sort',{...d,value:ours});}catch{original();return;}
   busy=true;carrier.visible=true;gain.value=strength;art.uniformsNeedUpdate=true;
   try{original();}
   finally{
    gain.value=0;art.uniformsNeedUpdate=true;carrier.visible=false;
    if(row?.geometry===g)row.geometry=old;
    if(row?.material===art)row.material=stock;
    if(list.sort===ours)Object.defineProperty(list,'sort',d);
    busy=false;if(dead)release();
   }
  };
  ready=true;
  return {live,paint,dispose(){if(!dead){dead=true;if(!busy)release();}}};
 }finally{if(!ready)release();}
}

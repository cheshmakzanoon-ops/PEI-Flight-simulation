/** Detached original-ground shade preparation. No route, replacement, or drawing authority. */
import {BufferAttribute,Mesh,REVISION,ShaderMaterial,type BufferGeometry,type PerspectiveCamera,type Scene,type WebGLRenderer} from 'three';
import {loadWestDaylight,traceWestDaylight} from './west-baked-daylight.ts';
type Ground=Mesh<BufferGeometry,ShaderMaterial>;
type Prep=Readonly<{owner:Ground;renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;gz:Uint8Array;
 signal:AbortSignal;source:()=>boolean;compiling:()=>boolean;active:()=>boolean}>;
const isYes=(fn:()=>boolean)=>{try{return fn()===true;}catch{return false;}};
const stages=['82b0e70cfb51e1520b71a2ed51c58567aec062d3571606ee8a5d11ddfa9e1c48','a5710676bbdd0aa5c8842af71b8fc17b543a0d8ac2e7b8b51355bd6700facfac'] as const;
const rawP='bad335ec0dbf24b60b78439d60bf3ee278ffbc46946012942436699009e0c98b';
const rawE='33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa';
const m=[1,0,0,0,0,1,0,0,0,0,1,0,-33511.66796875,0,6568.609375,1];
const e=new TextEncoder();
const sha=async(s:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',s)),x=>x.toString(16).padStart(2,'0')).join('');
const bv=(a:BufferAttribute)=>new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);
const aligned=(()=>new Uint8Array(new Uint16Array([0x1234]).buffer)[0]===0x34)();
function bytesEqual(a:Uint8Array,b:Uint8Array){
 return a.length===b.length&&a.every((x,j)=>x===b[j]);
}
async function decompress(gz:Uint8Array,live:()=>boolean){
 if(gz.length>2900||!isYes(live)||typeof DecompressionStream==='undefined')return;
 const buf=new Uint8Array(31680),r=new Blob([Uint8Array.from(gz)]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
 let n=0,done=false;
 try{
  while(isYes(live)){
   const f=await r.read();
   if(f.done){done=true;break;}
   if(!isYes(live)||n+f.value.length>buf.length)return;
   buf.set(f.value,n);n+=f.value.length;
  }
  if(done&&n===buf.length&&isYes(live))return buf;
 }catch{return;}finally{
  if(!done)try{await r.cancel();}catch{}
  r.releaseLock();
 }
}
export async function prepareWestGroundDaylight(i:Prep){
 const {owner,renderer:r,scene,camera,signal}=i,geo=owner.geometry,stock=owner.material;
 const p=geo.getAttribute('position'),b=geo.getIndex(),U=stock.uniforms;
 if(REVISION!=='187'||!aligned||!(stock instanceof ShaderMaterial)||!(p instanceof BufferAttribute)||!(b instanceof BufferAttribute)||
    !(p.array instanceof Float32Array)||!(b.array instanceof Uint16Array)||p.itemSize!==3||p.count!==12769||b.itemSize!==1||
    b.count!==75264||p.normalized||b.normalized||r.getRenderTarget()!==null||'westBakedDaylight' in U)return;
 const G=geo,pp=p.array,bb=b.array,pv=p.version,bv0=b.version,originalVersion=stock.version;
 const ordinary=Object.entries(U);
 const gl0=r.getContext();
 type ActualProgram={program:WebGLProgram;isReady:()=>boolean};
 const boundStock=()=>(r.properties.get(stock)as {currentProgram?:ActualProgram}).currentProgram;
 const stockProgram=boundStock();
 const linkStock=()=>stockProgram&&r.getContext()===gl0&&!gl0.isContextLost()&&stockProgram===boundStock()&&stockProgram.isReady()&&
  gl0.isProgram(stockProgram.program)&&gl0.getProgramParameter(stockProgram.program,gl0.LINK_STATUS)===true;

 const exact=()=>!signal.aborted&&linkStock()===true&&isYes(i.source)&&!scene.overrideMaterial&&owner.parent===scene&&owner.visible&&owner.layers.test(camera.layers)&&
  owner.geometry===G&&owner.material===stock&&stock.version===originalVersion&&stock.uniforms===U&&ordinary.every(([k,v])=>U[k]===v)&&
  G.getAttribute('position')===p&&G.index===b&&p.array===pp&&b.array===bb&&p.version===pv&&b.version===bv0&&
  p.count===12769&&b.count===75264&&!p.normalized&&!b.normalized&&G.groups.length===0&&G.getIndirect()===null&&
  G.drawRange.start===0&&G.drawRange.count===Infinity&&owner.matrixWorld.elements.every((q,j)=>Math.fround(q)===m[j]);
 const cold=()=>exact()&&isYes(i.compiling);
 if(!cold()||!stockProgram)return;
 const active=gl0.getAttachedShaders(stockProgram.program);
 if(active?.length!==2)return;
 const original=[gl0.VERTEX_SHADER,gl0.FRAGMENT_SHADER].map(type=>{
  const x=active.filter(a=>gl0.getShaderParameter(a,gl0.SHADER_TYPE)===type);
  return x.length===1?gl0.getShaderSource(x[0]!):null;
 });
 if(original.some(k=>!k))return;
 const before=await Promise.all(original.map(k=>sha(e.encode(k!))));
 if(before[0]!=='82b0e70cfb51e1520b71a2ed51c58567aec062d3571606ee8a5d11ddfa9e1c48'||
  before[1]!=='e8177237a5a26adb4b477d43ef43a4470ea0aae4ca8c0d6992324cddc1787d54'||!cold())return;
 let texture:Awaited<ReturnType<typeof loadWestDaylight>>,mat:ShaderMaterial|undefined,keep=false,closed=false;
 try{
  const ps=Uint8Array.from(bv(p)),bs=Uint8Array.from(bv(b));
  const [wantP,wantB,next]=await Promise.all([sha(ps),sha(bs),traceWestDaylight({vertex:stock.vertexShader,fragment:stock.fragmentShader},'raw')]);
  if(wantP!==rawP||wantB!==rawE||!next||!cold()||!bytesEqual(bv(p),ps)||!bytesEqual(bv(b),bs))return;
  const bytes=await decompress(i.gz,cold);if(!bytes)return;
  texture=await loadWestDaylight(bytes);if(!texture||!cold())return;
  const surf=texture,tex=texture.source,im=tex.data,uv={value:surf};
  const material=stock.clone();mat=material;
  material.vertexShader=next.vertex;
  material.fragmentShader=next.fragment;
  material.uniforms={...U,westBakedDaylight:uv};
  material.customProgramCacheKey=()=> 'kensington-fixed-archived-fit-building-daylight-'+stages[1].slice(0,16);
  const mesh=new Mesh(G,material);mesh.layers.mask=owner.layers.mask;
  const gl=r.getContext(),maps=material.uniforms;
  type Program={program:WebGLProgram;isReady:()=>boolean};
  const linked=()=> (r.properties.get(material) as {currentProgram?:Program}).currentProgram;
  const result=r.compile(mesh,camera,scene),program=linked();
  if(!program||result.size!==1||!result.has(material))return;
  const end=performance.now()+4800;
  while(!program.isReady()){
   if(!cold()||program!==linked()||performance.now()>end)return;
   await new Promise(resolve=>setTimeout(resolve,18));
  }
  const sameProgram=()=>r.getContext()===gl&&!gl.isContextLost()&&linked()===program&&program.isReady()&&gl.isProgram(program.program)&&
    gl.getProgramParameter(program.program,gl.LINK_STATUS)===true;
  if(!cold()||!sameProgram())return;
  const source=gl.getAttachedShaders(program.program);
  if(source?.length!==2)return;
  const code=(shape:number)=>{
   const q=source.filter(x=>gl.getShaderParameter(x,gl.SHADER_TYPE)===shape);
   return q.length===1?gl.getShaderSource(q[0]!):null;
  };
  const v=code(gl.VERTEX_SHADER),f=code(gl.FRAGMENT_SHADER);
  if(!v||!f)return;
  const [sv,sf]=await Promise.all([sha(e.encode(v)),sha(e.encode(f))]);
  if(sv!==stages[0]||sf!==stages[1]||!cold()||!sameProgram()||!bytesEqual(bv(p),ps)||!bytesEqual(bv(b),bs))return;
  const texVersion=surf.version,pixelVersion=tex.version,version=material.version;
  const retained=()=>!closed&&sameProgram()&&exact()&&surf.source===tex&&tex.data===im&&surf.version===texVersion&&tex.version===pixelVersion&&
   !surf.flipY&&!surf.generateMipmaps&&surf.unpackAlignment===1&&material.version===version&&material.uniforms===maps&&
   maps.westBakedDaylight===uv&&uv.value===surf&&ordinary.every(([k,u])=>maps[k]===u)&&material.vertexShader===next.vertex&&material.fragmentShader===next.fragment;
  const live=()=>retained()&&isYes(i.active);
  keep=true;
  return {ready:()=>retained()&&isYes(i.compiling),
   offer:{role:'G' as const,owner,parent:scene,source:G,original:stock,geometry:G,material,valid:live,armed:live},
   close(){if(!closed){closed=true;try{material.dispose();}finally{surf.dispose();}}}};
 }catch{return;}finally{if(!keep){try{mat?.dispose();}finally{texture?.dispose();}}}
}

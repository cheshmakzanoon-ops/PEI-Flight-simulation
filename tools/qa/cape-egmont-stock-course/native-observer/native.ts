/** Compiled only in a disposable stock course observer. No normal application imports this. */
import * as T from 'three';
import {lock} from './egmont-config.ts';

type Obj=T.Mesh<T.BufferGeometry,T.Material>;
type Pilot=Readonly<{x:number;y:number;z:number;time:number;heading:number;status:string}>;
type BaseWorld={byId:Map<string,{lod:number;fine?:Obj;seams?:string;coarse:Obj}>,woodOldOcean?:Obj;surface:(x:number,z:number)=>unknown};
type LiveBuildings={meshes:Map<string,Obj>;sourceAtlasSha256?:string};
type A=T.BufferAttribute|T.InterleavedBufferAttribute;
type Lease={o:Obj;m:T.ShaderMaterial;g:T.BufferGeometry;attrs:readonly {name:string;a:T.BufferAttribute;array:T.BufferAttribute['array'];version:number}[];
 world:number[];key:number;digests:Record<string,string>;pinnedText:[string,string]; materialVersion:number};
type Row=[string,number,number,string,number,number];
type Arm={key:string;png:string;queue:Row[];calls:number;triangles:number};
type Report={route:string;mode:string;view:number;t:number;x:number;y:number;z:number;distance:number;resident:boolean;ready:boolean;frames:number;error?:string};

const names=['position','normal','uv','color','topFlag','facadeStyle'] as const;
const getBytes=(a:A)=>new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength) as Uint8Array<ArrayBuffer>;
const hash=async(a:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),
 v=>v.toString(16).padStart(2,'0')).join('');
const same=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const matrix=(a:T.Matrix4)=>a.elements.slice();
const snap=new Array<unknown>();
const stringHash=(s:string)=>hash(new TextEncoder().encode(s));
let state:Report|undefined,firstLease:Lease|undefined,pending:Obj|undefined,error:string|undefined;
let beginTimestamp=0,sawTrusted=false;
const markers=new WeakMap<T.Material,Map<string,T.Material>>();
const programID=new WeakMap<object,number>(),vaoID=new WeakMap<object,number>();
const id=(map:WeakMap<object,number>,obj:object|null,slot:'P'|'E')=>{
 if(!obj)return -1;
 let n=map.get(obj);
 if(n===undefined){n=slot==='P'?++programSerial:++vaoSerial;map.set(obj,n);}
 return n;
};
let programSerial=0,vaoSerial=0;
document.addEventListener('click',e=>{
 const b=e.target instanceof Element?e.target.closest('button'):undefined;
 if(b?.id==='start'&&!beginTimestamp){sawTrusted=e.isTrusted;beginTimestamp=performance.now();}
},true);
function select(o:Obj,s:T.Scene){
 const g=o.geometry,m=o.material;
 if(!(m instanceof T.ShaderMaterial)||m.transparent||!m.depthTest||!m.depthWrite||!m.colorWrite||
  m.side!==T.DoubleSide||m.depthFunc!==T.LessEqualDepth||!m.toneMapped||
  m.onBeforeCompile!==T.Material.prototype.onBeforeCompile||
  m.customProgramCacheKey!==T.Material.prototype.customProgramCacheKey||
  o.parent!==s||!o.visible||!(o.matrixAutoUpdate&&o.matrixWorldAutoUpdate)||o.layers.mask!==1||
  g.index||g.indirect||g.groups.length||Object.keys(g.morphAttributes).length||
  g.drawRange.start!==0||g.drawRange.count!==Infinity||g.getAttribute('position').count!==42441||
  !same(Object.keys(g.attributes).sort(),[...names].sort()))
  throw Error('not the actual original stock resident shape and material');
 const items=names.map((name,i)=>{
  const a=g.getAttribute(name);
  if(!(a instanceof T.BufferAttribute)||a.normalized||a.version!==(name==='normal'?1:0)||a.count!==42441||a.itemSize!==[3,3,2,3,1,1][i]||
   !(name==='facadeStyle'?a.array instanceof Uint8Array:a.array instanceof Float32Array))
   throw Error('unsupported source attribute '+name);
  return {name,a,array:a.array,version:a.version};
 });
 return {o,g,m,world:matrix(o.matrixWorld),items};
}
function stable(q:Lease,s:T.Scene,o?:Obj){
 const a=q.o;
 return a===o&&a.matrixAutoUpdate&&a.matrixWorldAutoUpdate&&a.layers.mask===1&&a.geometry===q.g&&a.material===q.m&&a.parent===s&&a.visible&&!q.g.index&&!q.g.indirect&&
  !q.g.groups.length&&q.g.drawRange.start===0&&q.g.drawRange.count===Infinity&&
  same(q.world,a.matrixWorld.elements)&&q.attrs.every(x=>q.g.getAttribute(x.name)===x.a&&x.a.array===x.array&&x.a.version===x.version)&&
  Object.keys(q.g.morphAttributes).length===0&&same(Object.keys(q.g.attributes).sort(),[...names].sort())&&
  q.m.version===q.materialVersion&&q.m.onBeforeCompile===T.Material.prototype.onBeforeCompile&&
  q.m.customProgramCacheKey===T.Material.prototype.customProgramCacheKey&&q.m.vertexShader===q.pinnedText[0]&&q.m.fragmentShader===q.pinnedText[1]&&
  q.m.depthWrite&&q.m.depthTest&&q.m.colorWrite&&!q.m.transparent&&q.m.depthFunc===T.LessEqualDepth&&q.m.side===T.DoubleSide;
}
function warm(o:Obj,s:T.Scene,b:LiveBuildings){
 if(firstLease||o===pending||error)return;
 if(o.matrixWorld.elements[12]!==o.position.x||o.matrixWorld.elements[14]!==o.position.z)return;
 pending=o;
 try{
  if(b.sourceAtlasSha256!==lock.atlas)throw Error('foreign stock building atlas');
  const {o:q,g,m,items,world}=select(o,s);
  const V=m.vertexShader,F=m.fragmentShader;
  void Promise.all([Promise.all(items.map(x=>hash(getBytes(x.a)))),stringHash(V),stringHash(F)]).then(([hashes,v,f])=>{
   if(v!==lock.material.vertex||f!==lock.material.fragment)throw Error('noncanonical original q0230 shader');
   const key=lock.world.findIndex(w=>same(w.world,world)&&items.every(({name},i)=>w.attribs[name]===hashes[i]));
   if(key<0)throw Error('no literal original source tuple');
   const proof:Lease={o:q,m,g,attrs:items,world,key,digests:Object.fromEntries(items.map(({name},i)=>[name,hashes[i]])),pinnedText:[V,F],materialVersion:m.version};
   if(!stable(proof,s,b.meshes.get(lock.stock)))throw Error('stock owner changed while hashing');
   firstLease=proof;
  }).catch(e=>{error=String(e);});
 }catch(e){error=String(e);}
}
const anchor='#include <colorspace_fragment>';
function writeRGB(base:string,body:string){
 if(base.split(anchor).length!==2)throw Error('unsupported logged actual source output transform');
 return base.replace(anchor,anchor+'\n'+body+'\n');
}
const channel=(n:number,a:boolean)=>'vec3('+[0,1,2].map(k=>(((n>>k)&1)^(a?0:1))+'.0').join(',')+')';
function variant(m:T.Material,k:number,a:boolean){
 let by=markers.get(m);if(!by){by=new Map;markers.set(m,by);}
 const key=k+':'+a,have=by.get(key);if(have)return have;
 const shade='gl_FragColor.rgb='+channel(k,a)+';';
 let r:T.Material;
 if(m instanceof T.ShaderMaterial){
  const s=new T.ShaderMaterial().copy(Object.create(m,{uniforms:{value:{}}}) as T.ShaderMaterial);
  s.uniforms=m.uniforms;s.onBeforeCompile=m.onBeforeCompile;s.customProgramCacheKey=m.customProgramCacheKey;
  s.fragmentShader=writeRGB(m.fragmentShader,shade);r=s;
  if(k===0){
   const at='void main(){';
   if(m.vertexShader.split(at).length!==2||!m.fragmentShader.includes('varying float roof'))throw Error('stock role shader anchor');
   s.vertexShader='flat varying int signedEgmRole;\n'+m.vertexShader.replace(at,at+
    'signedEgmRole=(gl_VertexID>='+lock.subject[0]+' && gl_VertexID<'+lock.subject[1]+')?1:'
    +'((gl_VertexID>='+lock.house[0]+' && gl_VertexID<'+lock.house[1]+')?3:0);');
   s.fragmentShader='flat varying int signedEgmRole;\n'+writeRGB(m.fragmentShader,
    'if(signedEgmRole==1){if(roof>.5)gl_FragColor.rgb='+channel(1,a)+';else gl_FragColor.rgb='+channel(2,a)+
    ';} else if(signedEgmRole==3)gl_FragColor.rgb='+channel(3,a)+';');
  }
 }else{
  if(k!==3||!(m instanceof T.MeshStandardMaterial)||m.transparent||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile)
   throw Error('unproved stock airframe path');
  r=m.clone();
  r.onBeforeCompile=(shader,renderer)=>{m.onBeforeCompile(shader,renderer);shader.fragmentShader=writeRGB(shader.fragmentShader,shade);};
  r.customProgramCacheKey=()=>m.customProgramCacheKey()+'|cape-egmont-control:'+key;
 }
 if(!m.depthWrite||!m.depthTest||m.transparent||m.opacity!==1||!m.colorWrite||
    r.side!==m.side||r.depthFunc!==m.depthFunc||r.depthWrite!==m.depthWrite||r.depthTest!==m.depthTest)
  throw Error('non-opaque role source');
 by.set(key,r);return r;
}
function coreP(g:T.BufferGeometry){
 const x=g.getAttribute('position');
 if(!(x.array instanceof Float32Array)||x.count!==113**2||x.itemSize!==3)throw Error('wrong stock N112 position layout');
 const p=new Float32Array(111**2*3);
 for(let z=1;z<112;z++)for(let ix=1;ix<112;ix++){
  const a=3*(z*113+ix);p.set(x.array.subarray(a,a+3),3*((z-1)*111+ix-1));
 }
 return new Uint8Array(p.buffer);
}
export const egmontStockWitness={
 take(r:T.WebGLRenderer,s:T.Scene,c:T.PerspectiveCamera,building:unknown,w0:unknown,aircraft:T.Group,route:string,mode:string,view:number,f:Pilot,draw:()=>void){
  if(route!==lock.id||location.search!=='?departure='+lock.id)return false;
  const b=building as LiveBuildings|undefined,w=w0 as BaseWorld,
   o=b?.meshes.get(lock.stock),q=firstLease,ref=q?lock.world[q.key]:undefined,d0=ref?.origin??lock.world[0].origin,
   distance=Math.hypot(f.x-d0[0],f.z-d0[1]),n=snap.length,ready=!!q&&stable(q,s,o)&&!error;
  state={route,mode,view,t:f.time,x:f.x,y:f.y,z:f.z,distance,resident:!!o,ready,frames:n,error};
  if(mode==='dispatch'&&o&&b&&f.time===0)warm(o,s,b);
  if(mode!=='flight'||n>=lock.windows.length||error)return false;
  const [lo,hi]=lock.windows[n];if(distance<lo)return false;
  if(distance>=hi||!ready||!ref||!q||!sawTrusted||view!==0||f.status!=='flying'){
   error='missed fixed first visible stock frame; no delay';state.error=error;return false;
  }
  let ordinary=false;
  const oldRender=r.renderBufferDirect;
  try{
   const gl=r.getContext();
   if(!(gl instanceof WebGL2RenderingContext)||r.getRenderTarget()||gl.isContextLost()||r.xr.isPresenting||
    !r.capabilities.logarithmicDepthBuffer||r.capabilities.reversedDepthBuffer||!r.autoClear||!r.autoClearColor||!r.autoClearDepth||
    !r.sortObjects||r.getScissorTest()||r.shadowMap.enabled||r.localClippingEnabled||r.clippingPlanes.length||s.overrideMaterial||
    gl.getParameter(gl.SAMPLES)!==4||!gl.getContextAttributes()?.depth||!gl.getContextAttributes()?.antialias||
    c.fov!==53||c.aspect!==1080/700||c.near!==.08||c.far!==350000||c.zoom!==1||c.parent||c.layers.mask!==1||
    c.reversedDepth||c.view||c.filmOffset!==0||r.getPixelRatio()!==1||r.domElement.width!==lock.size[0]||r.domElement.height!==lock.size[1])
    throw Error('invalid actual original raster profile');
   const land=w.byId.get('4-13'),lm=land?.fine,water=w.woodOldOcean,hull=aircraft.children[0];
   if(!land||land.lod!==112||!land.seams?.startsWith('112:')||land.coarse.visible||!lm||
    !(lm.material instanceof T.ShaderMaterial)||!lm.visible||lm.parent!==s||!lm.geometry.index||
    !water||water.parent!==s||!(water.material instanceof T.ShaderMaterial)||water.position.y!==-.055||
    !(hull instanceof T.Mesh)||hull.parent!==aircraft||aircraft.parent!==s||
    hull.geometry.getAttribute('position').count!==lock.EgmBody||hull.geometry.index?.count!==lock.EgmE)
    throw Error('missing authentic original support or airframe');
   const roles=new Map<T.Object3D,{role:string;material:T.Material;geo:T.BufferGeometry;count:number}>();
   for(const [obj,role] of [[q.o,'owner'],[lm,'land'],[water,'water'],[hull,'hull']] as const)
    roles.set(obj,{role,material:obj.material,geo:obj.geometry,count:0});
   const terrainGeo=lm.geometry,groundP=terrainGeo.getAttribute('position'),
    landPose=lm.position.toArray(),seams=land.seams,view=matrix(c.matrixWorldInverse),P=matrix(c.projectionMatrix);
   const landSeal=Promise.all([hash(coreP(terrainGeo)),hash(getBytes(groundP)),
    hash(getBytes(terrainGeo.getAttribute('normal'))),hash(getBytes(terrainGeo.getAttribute('uv'))),hash(getBytes(terrainGeo.index!))]).then(
    ([coreP,fullP,N,UV,E])=>({coreP,fullP,N,UV,E,world:landPose,seams,
     match:coreP===ref.land.coreP&&N===ref.land.attributes.normal&&UV===ref.land.attributes.uv&&E===ref.land.E&&same(landPose,ref.land.world)}));
   const shot=(key:string,kind:0|1|2=0,a=true):Arm=>{
    const queue:Row[]=[];
    for(const role of roles.values())role.count=0;
    const ptr:typeof r.renderBufferDirect=(...args)=>{
     const [cam,sc,g,mat,obj,group]=args,role=roles.get(obj);
     if(cam!==c||sc!==s||r.getRenderTarget()||r.renderBufferDirect!==ptr)throw Error('foreign rendering path');
     if(role){
      if(mat!==role.material||g!==role.geo||group)throw Error('foreign old native draw arguments for '+role.role);
      role.count++;
      if(kind===1&&role.role==='owner')args[3]=variant(mat,0,a);
      if(kind===2&&role.role!=='owner')args[3]=variant(mat,role.role==='water'?1:role.role==='land'?2:3,a);
     }
     oldRender.apply(r,args);
     const program=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram|null,vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject|null;
     if(role&&(!program||!vao||!gl.getProgramParameter(program,gl.LINK_STATUS)))throw Error('real role binding did not link');
     queue.push([role?.role??'',obj.id,g.id,mat.uuid,id(programID,program,'P'),id(vaoID,vao,'E')]);
    };
    r.renderBufferDirect=ptr;
    try{draw();}finally{
     if(r.renderBufferDirect!==ptr)throw Error('native pointer stolen');
     r.renderBufferDirect=oldRender;
    }
    if([...roles.values()].some(z=>z.count!==1)||gl.getError()!==gl.NO_ERROR||
     !same(view,c.matrixWorldInverse.elements)||!same(P,c.projectionMatrix.elements)||!stable(q,s,b?.meshes.get(lock.stock))||
     terrainGeo!==lm.geometry||groundP!==terrainGeo.getAttribute('position')||gl.isContextLost())
     throw Error('native draw or camera/owner changed in '+key);
    return {key,png:r.domElement.toDataURL('image/png'),queue,calls:r.info.render.calls,triangles:r.info.render.triangles};
   };
   const original=shot('old');ordinary=true;
   const all=[original,shot('off'),shot('subject-A',1,true),shot('subject-B',1,false),
    shot('control-A',2,true),shot('control-B',2,false),shot('restore')];
   snap.push({route,mode,view:c.position.toArray(),distance,flight:{...f},surface:w.surface(f.x,f.z),
    key:q.key,attr:q.digests,world:q.world,viewMatrix:view,projection:P,landSeal,arms:all});
   return true;
  }catch(e){
   error=String(e);state.error=error;
   if(ordinary&&r.renderBufferDirect===oldRender)try{draw();}catch{/** Preserve failed evidence. */}
   return ordinary;
  }
 },
};
Object.assign(window,{__capeEgmontState:()=>state,__capeEgmontFrames:snap,__capeEgmontBegin:()=>({sawTrusted,beginTimestamp})});

import {Mesh,MeshBasicMaterial,ShaderMaterial,REVISION,type BufferAttribute,type BufferGeometry,
 type PerspectiveCamera,type Scene,type WebGLRenderer} from 'three';
import {attachResidentialStreetLook} from './street-appearance.ts';
import {prepareStreetTilePrefix,type StreetTilePin} from './street-tile-prefix.ts';
import {exactBackedMouths} from './mouth-contract.ts';
import {forkLiveShaderUniforms} from '../live-shader-uniforms.ts';

type Owner=Mesh<BufferGeometry,ShaderMaterial>;
type GLProgram={program:WebGLProgram;isReady:()=>boolean};
type WirePin={
 readonly atlas:string;readonly chunk:string;readonly id:string;readonly wireBytes:number;
 readonly normalSource:readonly [string,string];readonly matrix:readonly number[];
};
export type Placement=Readonly<{
 renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;mesh:Owner;
 raw:ArrayBuffer;tile:{id:string;atlas:string};wire:WirePin;permit:()=>boolean;signal:AbortSignal;
 pin:StreetTilePin;tail:Readonly<Record<string,BufferAttribute>>;
 faces:Parameters<typeof attachResidentialStreetLook>[3];proof:Parameters<typeof exactBackedMouths>[1];
 validateCombined?:()=>boolean;
}>;
const h=async(b:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),
 x=>x.toString(16).padStart(2,'0')).join('');
const geometryKey=(x:Owner)=>x.matrixWorld.elements.map(Math.fround);
const equal=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((v,i)=>v===b[i]);

/** No render-list wrappers, refocus, download, geometry mutation or new
 * visible object while preparing. A caller owns removal/commit boundaries. */
export async function prepareStreetPlacement(o:Placement){
 const {mesh,renderer:r,camera,scene,signal,pin,tail,raw,wire,tile}=o;
 const stock=mesh.geometry,old=mesh.material,gl=r.getContext(),enc=new TextEncoder();
 if(REVISION!=='187'||!(gl instanceof WebGL2RenderingContext)||!(old instanceof ShaderMaterial)||
    tile.id!==wire.id||tile.atlas!==wire.atlas||raw.byteLength!==wire.wireBytes)return;
 const sourceDirect=r.renderBufferDirect;
 const get=(m:ShaderMaterial)=>(r.properties.get(m) as {currentProgram?:GLProgram}).currentProgram;
 const originalProgram=get(old);
 if(!originalProgram||!gl.isProgram(originalProgram.program)||!originalProgram.isReady()||
    !gl.getProgramParameter(originalProgram.program,gl.LINK_STATUS))return;
 const vs=old.vertexShader,fs=old.fragmentShader,u=old.uniforms,version=old.version;
 const preflight=()=>!signal.aborted&&o.permit()&&mesh.parent===scene&&mesh.geometry===stock&&mesh.material===old&&
  !gl.isContextLost()&&r.getContext()===gl&&get(old)===originalProgram&&equal(geometryKey(mesh),wire.matrix)&&
  mesh.onBeforeRender===Mesh.prototype.onBeforeRender&&mesh.onAfterRender===Mesh.prototype.onAfterRender&&
  old.vertexShader===vs&&old.fragmentShader===fs&&old.uniforms===u&&old.version===version;
 if(!preflight())return;
 const [digest,vsha,fsha]=await Promise.all([h(new Uint8Array(raw).slice()),h(enc.encode(vs)),h(enc.encode(fs))]);
 if(digest!==wire.chunk||vsha!==wire.normalSource[0]||fsha!==wire.normalSource[1]||!preflight())return;
 if(!(o.validateCombined?o.validateCombined():exactBackedMouths(tail,o.proof,o.faces)))return;
 const shaders=attachResidentialStreetLook(vs,fs,pin.rows,o.faces);
 const g=shaders&&await prepareStreetTilePrefix(stock,tail,pin,signal);
 if(!shaders||!g)return;
 if(!preflight()||!g.sourceCurrent()){g.geometry.dispose();return;}
 const authoredGeometry=g.geometry;
 const m=forkLiveShaderUniforms(old);
 m.uniforms=u;m.vertexShader=shaders.vertex;m.fragmentShader=shaders.fragment;
 const inherited=old.customProgramCacheKey();
 m.customProgramCacheKey=()=>inherited+(pin.appearance?.upperStyle===5?'|pei-queens-houses-plus-406-v1':'|pei-queens-houses-r1538-v1');
 m.name='Queens residential street materials';m.needsUpdate=true;
 const skip=new MeshBasicMaterial({visible:false});
 const carrier=new Mesh(g.geometry,skip);
 carrier.visible=false;carrier.frustumCulled=false;carrier.layers.mask=mesh.layers.mask;
 let didPrepare=false,disposed=false,busy=false,retire=false;
 let compiled:GLProgram|undefined;
 const compiledReady=()=>compiled&&r.getContext()===gl&&!gl.isContextLost()&&get(m)===compiled;
 const release=()=>{
  if(disposed)return;
  scene.remove(carrier);m.dispose();g.geometry.dispose();skip.dispose();disposed=true;
 };
 const dispose=()=>{retire=true;if(!busy)release();};
 try{
  const draft=new Mesh(g.geometry,m);draft.layers.mask=mesh.layers.mask;
  const made=r.compile(draft,camera,scene);
  compiled=get(m);
  if(made.size!==1||!made.has(m)||!compiled||!gl.isProgram(compiled.program))return;
  const end=performance.now()+8000;
  while(!compiled.isReady()){
   if(!preflight()||!compiledReady()||performance.now()>=end)return;
   await new Promise(resolve=>setTimeout(resolve,20));
  }
  if(!preflight()||!g.sourceCurrent()||!compiledReady()||!gl.getProgramParameter(compiled.program,gl.LINK_STATUS)||
    gl.getAttribLocation(compiled.program,'r1538Look')<0)return;
  scene.add(carrier);
  const stable=()=>!disposed&&!retire&&preflight()&&g.sourceCurrent()&&!!compiledReady()&&carrier.parent===scene&&!skip.visible;
  const ready=()=>!busy&&!carrier.visible&&stable()&&r.renderBufferDirect===sourceDirect;
  function paint(body:()=>void){
   const desc=Object.getOwnPropertyDescriptor(r,'renderBufferDirect');
   if(!ready()||!desc?.configurable||!Object.hasOwn(desc,'value')||desc.value!==sourceDirect){body();return 'stock' as const;}
   let replaced=false,seen=0,invalid=false,restored=false,actual=false;
   const frame=r.info.render.frame;
   function swap(this:WebGLRenderer,...x:Parameters<WebGLRenderer['renderBufferDirect']>){
    if(x[4]!==mesh)return Reflect.apply(sourceDirect,this,x);
    seen++;
    const list=r.renderLists.get(scene,0);
    const rows=list.opaque.filter(a=>a.object===mesh);
    if(seen!==1||this!==r||x[0]!==camera||x[1]!==scene||x[2]!==stock||x[3]!==old||x[5]!==null||
       r.renderBufferDirect!==swap||r.info.render.frame!==frame+1||!stable()||
       rows.length!==1||rows[0].geometry!==stock||rows[0].material!==old||rows[0].group!==null||
       list.opaque.some(a=>a.object===carrier)||list.transmissive.some(a=>a.object===mesh)||
       list.transparent.some(a=>a.object===mesh)){
     invalid=true;return Reflect.apply(sourceDirect,this,x);
    }
    const calls=r.info.render.calls;
    const ret=Reflect.apply(sourceDirect,this,[x[0],x[1],authoredGeometry,m,x[4],x[5]]);
    actual=r.info.render.calls===calls+1;invalid||=!actual;
    return ret;
   }
   busy=true;
   try{
    try{Object.defineProperty(r,'renderBufferDirect',{...desc,value:swap});replaced=true;}catch{/* keep original */}
    if(!replaced){body();return 'stock' as const;}
    carrier.visible=true;
    try{body();}
    finally{
     carrier.visible=false;
     if(r.renderBufferDirect===swap){Object.defineProperty(r,'renderBufferDirect',desc);restored=true;}
    }
    if(!restored||invalid||r.info.render.frame!==frame+1||!stable())return 'stock' as const;
    return actual?'authored' as const:'not-visible' as const;
   }finally{busy=false;if(retire)release();}
  }
  didPrepare=true;
  return {paint,ready,dispose};
 }finally{if(!didPrepare)dispose();}
}

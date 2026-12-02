import {BufferGeometry,BufferAttribute,Mesh,ShaderMaterial,REVISION,LessEqualDepth,FrontSide,CustomBlending,OneFactor,ZeroFactor,AddEquation,
 type PerspectiveCamera,type Scene,type WebGLRenderer} from 'three';
import type {WalkOverlay,Offer} from '../kensington-east-buildings/sorted-east.ts';
import {mappedWalkSpec as S,compressedWalk} from './shape-data.generated.ts';
type Program={program:WebGLProgram;isReady:()=>boolean};
type Stages=Readonly<{vertex:Readonly<{bytes:number;sha:string}>;fragment:Readonly<{bytes:number;sha:string}>}>;
type Donor=Readonly<{offer:Offer;ready:()=>boolean}>;
type Attempt=Readonly<{
 renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;ground:Donor;
 signal:AbortSignal;room:()=>boolean;dispatch:()=>boolean;beforeBegin:()=>boolean;flight:()=>boolean;altitude:()=>number;
 makeMaterial:()=>ShaderMaterial|Promise<ShaderMaterial>;raw:Stages;attached:Stages;
}>;
const sha=async(b:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const yes=(p:()=>boolean)=>{try{return p()===true;}catch{return false;}};
async function sig(p:Stages,v:string,f:string){
 const a=new TextEncoder().encode(v),b=new TextEncoder().encode(f);
 if(a.length!==p.vertex.bytes||b.length!==p.fragment.bytes)return false;
 const both=await Promise.all([sha(a),sha(b)]);
 return both[0]===p.vertex.sha&&both[1]===p.fragment.sha;
}
const meshMaterial=(m:ShaderMaterial)=>m.visible&&!m.transparent&&m.opacity===1&&m.side===FrontSide&&m.depthTest&&m.depthWrite&&m.colorWrite&&
 m.depthFunc===LessEqualDepth&&!m.alphaHash&&m.alphaTest===0&&m.alphaToCoverage&&m.blending===CustomBlending&&m.blendSrc===OneFactor&&m.blendDst===ZeroFactor&&
 m.blendSrcAlpha===ZeroFactor&&m.blendDstAlpha===OneFactor&&m.blendEquation===AddEquation&&m.blendEquationAlpha===AddEquation&&
 !m.wireframe&&!m.stencilWrite&&!m.polygonOffset;
async function geometry(guard:()=>boolean){
 if(!globalThis.crypto?.subtle||!globalThis.DecompressionStream||!guard())return;
 const z=Uint8Array.from(atob(compressedWalk),x=>x.charCodeAt(0));
 if(z.byteLength!==S.compressed.bytes||await sha(z)!==S.compressed.sha256||!guard())return;
 const a=new Uint8Array(S.raw.bytes),p=new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
 let len=0;
 try{
  for(;;){
   if(!guard())return;
   const x=await p.read();if(x.done)break;
   if(len+x.value.length>a.length)return;
   a.set(x.value,len);len+=x.value.length;
  }
 }finally{await p.cancel().catch(()=>{});p.releaseLock();}
 if(!guard()||len!==a.length||await sha(a)!==S.raw.sha256||!guard())return;
 const g=new BufferGeometry(),view=new DataView(a.buffer);
 try{
  for(const [name,lane]of Object.entries(S.attributes)){
   const b=a.slice(lane.offset,lane.offset+lane.size);
   if(b.byteLength!==lane.width*4*S.count||await sha(b)!==lane.sha256||!guard())throw Error('Unregistered geometry');
   const vals=new Float32Array(lane.size/4);
   for(let i=0;i<vals.length;i++){
    const x=view.getFloat32(lane.offset+4*i,true);
    if(!Number.isFinite(x))throw Error('Nonfinite walk attribute');
    vals[i]=x;
   }
   g.setAttribute(name,new BufferAttribute(vals,lane.width));
  }
  g.computeBoundingSphere();g.computeBoundingBox();
  if(!g.boundingSphere||g.boundingSphere.radius>85||!guard())throw Error('Unregistered path scope');
  return g;
 }catch{g.dispose();return;}
}
export async function qualifyWalk(i:Attempt){
 const {renderer:r,scene:s,camera:c,signal,ground}=i,gl=r.getContext(),b=ground.offer;
 if(REVISION!=='187'||typeof WebGL2RenderingContext==='undefined'||!(gl instanceof WebGL2RenderingContext)||
  b.role!=='G'||b.parent!==s||b.source!==b.geometry||b.source.index?.count!==75264||b.source.getAttribute('position')?.count!==12769)return;
 const coupled=()=>!signal.aborted&&r.getContext()===gl&&!gl.isContextLost()&&r.getRenderTarget()===null&&!s.overrideMaterial&&!c.parent&&
  b.owner.visible&&b.owner.parent===s&&b.owner.geometry===b.source&&b.owner.material===b.original&&yes(i.room);
 const prepare=()=>coupled()&&yes(i.dispatch)&&yes(ground.ready);
 if(!prepare())return;
 const g=await geometry(prepare);
 if(!g)return;
 let keep=false,retired=false,started=false,m:ShaderMaterial|undefined,child:Mesh<BufferGeometry,ShaderMaterial>|undefined;
 const release=()=>{if(retired)return;retired=true;if(child){child.visible=false;child.removeFromParent();}m?.dispose();g.dispose();};
 try{
  m=await i.makeMaterial();
  const mat=m,rawV=mat.vertexShader,rawF=mat.fragmentShader;
  const sky=mat.uniforms.walkAltitude,sun=mat.uniforms.walkSun;
  if(!sky||!sun?.value?.isVector3||Object.keys(mat.uniforms).length!==2)return;
  const sun0=sun.value.toArray().slice();
  if(!meshMaterial(mat)||!await sig(i.raw,rawV,rawF)||!prepare())return;
  const q=child=new Mesh(g,mat);
  q.name='East Kensington mapped sidewalk';q.renderOrder=9400;q.visible=false;
  // An isolated temporary visible compiler probe is never enrolled or rendered.
  const alone=new Mesh(g,mat);
  const done=r.compile(alone,c,s);
  const get=()=>(r.properties.get(mat)as{currentProgram?:Program}).currentProgram;
  const program=get(),deadline=performance.now()+8400,version=mat.version;
  if(!program||done.size!==1||!done.has(mat))return;
  while(!program.isReady()){
   if(!prepare()||get()!==program||performance.now()>deadline)return;
   await new Promise(ok=>setTimeout(ok,20));
  }
  const link=()=>program.isReady()&&gl.isProgram(program.program)&&gl.getProgramParameter(program.program,gl.LINK_STATUS)===true;
  if(!prepare()||!link())return;
  const stages=gl.getAttachedShaders(program.program)??[];
  if(stages.length!==2)return;
  const code=(type:number)=>{
   const z=stages.filter(sh=>gl.getShaderParameter(sh,gl.SHADER_TYPE)===type);
   return z.length===1?gl.getShaderSource(z[0]!):null;
  };
  const v=code(gl.VERTEX_SHADER),f=code(gl.FRAGMENT_SHADER);
  if(!v||!f||!await sig(i.attached,v,f)||!prepare())return;
  const entries=Object.entries(g.attributes);
  if(!entries.every(([,a])=>a instanceof BufferAttribute))return;
  const bars=entries.map(([key,a])=>{const x=a as BufferAttribute;return [key,x,x.version,x.array]as const;});
  const alive=()=>!retired&&coupled()&&link()&&get()===program&&mat.version===version&&mat.vertexShader===rawV&&mat.fragmentShader===rawF&&
    meshMaterial(mat)&&mat.uniforms.walkAltitude===sky&&mat.uniforms.walkSun===sun&&
    Object.keys(mat.uniforms).length===2&&sun0.every((x:number,k:number)=>x===sun.value.toArray()[k])&&
    q.geometry===g&&q.material===mat&&q.renderOrder===9400&&q.position.lengthSq()===0&&q.rotation.x===0&&q.rotation.y===0&&q.rotation.z===0&&
    q.scale.x===1&&q.scale.y===1&&q.scale.z===1&&g.index===null&&g.groups.length===0&&
    g.drawRange.start===0&&g.drawRange.count===Infinity&&Object.keys(g.attributes).length===bars.length&&
    bars.every(([key,att,version,array])=>g.getAttribute(key)===att&&att.array===array&&att.version===version);
  const ready=()=>!started&&!q.visible&&q.parent===null&&alive()&&yes(i.beforeBegin)&&yes(ground.ready);
  if(!ready())return;
  const current=()=>started&&q.parent===s&&alive()&&yes(i.flight)&&yes(b.valid)&&yes(b.armed);
  const offer:WalkOverlay={mesh:q,geometry:g,material:mat,current};
  keep=true;
  return {ready,
   begin(){if(!ready())return false;s.add(q);started=q.parent===s;if(!started)release();return started;},
   offer:()=>{
    if(q.visible||!current())return;
    const h=i.altitude();
    if(!Number.isFinite(h)||h<0||h>=425)return;
    sky.value=h;
    return offer;
   },
   release};
 }finally{if(!keep)release();}
}

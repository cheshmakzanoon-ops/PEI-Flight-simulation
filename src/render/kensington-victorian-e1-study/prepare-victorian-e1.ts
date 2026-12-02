/** Detached owner-specific material admission. Slight local appearance only.
 * No scene mount, browser, or player dispatch route. */
import {BufferAttribute,BufferGeometry,Mesh,ShaderMaterial,REVISION,type WebGLRenderer,type Scene,type PerspectiveCamera} from 'three';
import {Q} from './stock-q-inputs.generated.ts';
type MaterialInput={vertex:string;fragment:string};
type Signature={bytes:number;sha:string};
export type ComposeInput=Readonly<{
 compose:(stock:MaterialInput)=>Promise<MaterialInput|undefined>;
 raw:ReadOnlyStages;linked:ReadOnlyStages;id:string;
}>;
type ReadOnlyStages=Readonly<{vertex:Signature;fragment:Signature}>;
type Program={program:WebGLProgram;isReady:()=>boolean};
const enc=new TextEncoder();
const sha=async(b:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const room=(f:()=>boolean)=>{try{return f()===true;}catch{return false;}};
async function fits(p:ReadOnlyStages,a:MaterialInput){
 for(const k of ['vertex','fragment']as const){
  if(typeof a[k]!=='string')return false;
  const b=enc.encode(a[k]);if(b.length!==p[k].bytes||await sha(b)!==p[k].sha)return false;
 }
 return true;
}
function shaders(gl:WebGL2RenderingContext,p:Program){
 const q=gl.getAttachedShaders(p.program)??[];
 if(q.length!==2)return;
 const slot=(k:number)=>{
  const a=q.filter(x=>gl.getShaderParameter(x,gl.SHADER_TYPE)===k);
  return a.length===1?gl.getShaderSource(a[0]!):null;
 };
 const vertex=slot(gl.VERTEX_SHADER),fragment=slot(gl.FRAGMENT_SHADER);
 if(vertex&&fragment)return {vertex,fragment};
}
export async function qualifyVictorianStockQ(g:BufferGeometry,control:()=>boolean){
 if(g.index||g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||!room(control)||
  Object.keys(g.attributes).length!==Object.keys(Q.baseBank).length||!crypto?.subtle)return;
 const refs:Array<{name:string;attribute:BufferAttribute;array:BufferAttribute['array'];version:number;copy:Uint8Array<ArrayBuffer>;hash:string}>=[];
 // Capture every original identity and exact bytes before yielding even once.
 for(const [name,p]of Object.entries(Q.baseBank)){
  const a=g.getAttribute(name);
  if(!(a instanceof BufferAttribute)||a.count!==Q.count||a.itemSize!==p.width||a.normalized||
   a.array.byteLength!==p.bytes||!(p.type==='u8'?a.array instanceof Uint8Array:a.array instanceof Float32Array))return;
  const array=a.array,version=a.version,copy=Uint8Array.from(new Uint8Array(array.buffer,array.byteOffset,array.byteLength));
  refs.push({name,attribute:a,array,version,copy,hash:p.sha});
 }
 const shallow=()=>room(control)&&g.index===null&&!g.groups.length&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
  refs.every(x=>g.getAttribute(x.name)===x.attribute&&x.array===x.attribute.array&&x.version===x.attribute.version);
 if(!(await Promise.all(refs.map(async x=>await sha(x.copy)===x.hash))).every(Boolean)||!shallow())return;
 if(!refs.every(x=>new Uint8Array(x.array.buffer,x.array.byteOffset,x.array.byteLength).every((b,j)=>x.copy[j]===b))||!shallow())return;
 return shallow;
}
export async function prepareVictorianE1(i:Readonly<{
 renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;owner:Mesh<BufferGeometry,ShaderMaterial>;
 input:ComposeInput;source:()=>boolean;dispatch:()=>boolean;flight:()=>boolean;signal:AbortSignal;
}>){
 const {renderer:r,scene:s,camera:c,owner:q,input:x,signal}=i,g=r.getContext();
 if(REVISION!=='187'||typeof WebGL2RenderingContext==='undefined'||!(g instanceof WebGL2RenderingContext)||!/^e1-[a-z0-9]{12,40}$/.test(x.id))return;
 const old=q.material,shape=q.geometry,bound=Q.Qmodel.map(Math.fround),unifs=old.uniforms,ver=old.version,oldV=old.vertexShader,oldF=old.fragmentShader,
   oldKey=old.customProgramCacheKey,ownerFlags=Object.freeze([old.side,old.transparent,old.opacity,old.depthTest,old.depthWrite,old.depthFunc,old.colorWrite,old.stencilWrite,old.alphaTest,old.alphaToCoverage]);
 const program=(m:ShaderMaterial)=>(r.properties.get(m)as{currentProgram?:Program}).currentProgram;
 const link=(p:Program|undefined):p is Program=>!!p&&p.isReady()&&g.isProgram(p.program)&&g.getProgramParameter(p.program,g.LINK_STATUS)===true;
 const oldProgram=program(old);
 const matchesShape=()=>bound.every((u,k)=>u===Math.fround(q.matrixWorld.elements[k]!));
 const parent=()=>!signal.aborted&&r.getContext()===g&&!g.isContextLost()&&r.getRenderTarget()===null&&!s.overrideMaterial&&!c.parent&&
  q.parent===s&&q.visible&&q.material===old&&q.geometry===shape&&matchesShape()&&old.uniforms===unifs&&old.version===ver&&
  old.vertexShader===oldV&&old.fragmentShader===oldF&&old.customProgramCacheKey===oldKey&&program(old)===oldProgram&&link(oldProgram)&&room(i.source);
 const warm=()=>parent()&&room(i.dispatch);
 if(!warm()||!oldProgram)return;
 const signature=shaders(g,oldProgram);
 if(!signature||!await fits({vertex:Q.stockStages[0],fragment:Q.stockStages[1]},signature)||!warm())return;
 const lanes=await qualifyVictorianStockQ(shape,parent);
 if(!lanes||!warm())return;
 const art=await x.compose({vertex:oldV,fragment:oldF});
 if(!art||!await fits(x.raw,art)||!warm()||!lanes())return;
 const m=old.clone();
 let keep=false,closed=false,started=false;
 const close=()=>{if(!closed){closed=true;m.dispose();}};
 try{
  m.uniforms=unifs;m.vertexShader=art.vertex;m.fragmentShader=art.fragment;
  m.customProgramCacheKey=()=>oldKey.call(old)+'|'+x.id;
  const tmp=new Mesh(shape,m);tmp.layers.mask=q.layers.mask;
  const done=r.compile(tmp,c,s),v=program(m),rev=m.version;
  if(!v||done.size!==1||!done.has(m))return;
  const deadline=performance.now()+6800;
  while(!v.isReady()){
   if(!warm()||!lanes()||program(m)!==v||performance.now()>=deadline)return;
   await new Promise(resolve=>setTimeout(resolve,20));
  }
  if(!link(v)||!warm()||!await fits(x.linked,shaders(g,v)??{vertex:'',fragment:''})||!warm()||!lanes())return;
  const states=()=>[m.side,m.transparent,m.opacity,m.depthTest,m.depthWrite,m.depthFunc,m.colorWrite,m.stencilWrite,m.alphaTest,m.alphaToCoverage];
  const current=()=>!closed&&parent()&&lanes()&&m.uniforms===unifs&&m.version===rev&&
    m.vertexShader===art.vertex&&m.fragmentShader===art.fragment&&program(m)===v&&link(v)&&states().every((a,j)=>a===ownerFlags[j]);
  const ready=()=>!started&&current()&&room(i.dispatch);
  if(!ready())return;
  const live=()=>started&&current()&&room(i.flight);
  keep=true;
  return {ready,begin:()=>ready()&&(started=true),offer:()=>{
   if(!live())return;
   return {role:'Q',owner:q,parent:s,source:shape,original:old,geometry:shape,material:m,armed:live,valid:live}as const;
  },close};
 }finally{if(!keep)close();}
}

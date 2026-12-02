/** Exact private #864 alternative. No browser, route, or ground/road side effect here. */
import {DoubleSide,LessEqualDepth,Material,Mesh,MeshBasicMaterial,REVISION,ShaderMaterial,
 type BufferGeometry,type PerspectiveCamera,type Scene,type WebGLRenderer} from 'three';
import {composeVictorianE1} from '../kensington-victorian-e1-study/victorian-e1-material.ts';
import {Q} from '../kensington-victorian-e1-study/stock-q-inputs.generated.ts';
import type {Offer} from '../kensington-east-buildings/sorted-east.ts';
import {BLOCK} from './recipe.generated.ts';
import {composeGeometry,composeVictorianBlock,authenticate,snapped,retained,truth,pinnedStages,unindexed,type Pair} from './compose.ts';
type QOwner=Mesh<BufferGeometry,ShaderMaterial>;
export type MeshOwner=Mesh<BufferGeometry,Material>;
export type SourceOwner=Readonly<{owner:MeshOwner;exists:()=>boolean}>;
export type PeerSet=Readonly<{G:SourceOwner;R:SourceOwner}>;
type Program=Readonly<{program:WebGLProgram;isReady:()=>boolean}>;
const counts=BLOCK.totalCount;
const state=(m:Material)=>[m.visible,m.side,m.depthTest,m.depthWrite,m.depthFunc,m.colorWrite,m.stencilWrite,m.transparent,m.opacity,
 m.alphaTest,m.alphaToCoverage,m.alphaHash,m.blending,m.blendEquation,m.blendSrc,m.blendDst,m.blendEquationAlpha,m.blendSrcAlpha,
 m.blendDstAlpha,m.premultipliedAlpha,m.polygonOffset,m.polygonOffsetFactor,m.polygonOffsetUnits,m.forceSinglePass,m.clipIntersection,
 m.clipShadows,m.clippingPlanes,'wireframe' in m&&m.wireframe,'fog'in m&&m.fog,m.onBeforeRender];
const equal=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length&&a.every((x,j)=>Object.is(x,b[j]));
const matrix=(m:MeshOwner,expected:readonly number[])=>expected.every((x,j)=>Math.fround(m.matrixWorld.elements[j]!)===x);
function read(g:WebGL2RenderingContext,p:Program):Pair|undefined{
 const list=g.getAttachedShaders(p.program);if(!list||list.length!==2)return;
 const s=(t:number)=>{
  const found=list.filter(a=>g.getShaderParameter(a,g.SHADER_TYPE)===t);
  return found.length===1?g.getShaderSource(found[0]!):null;
 };
 const vertex=s(g.VERTEX_SHADER),fragment=s(g.FRAGMENT_SHADER);
 if(vertex&&fragment)return {vertex,fragment};
}
export function positionInBlockSurvey(x:number,y:number,z:number){
 // Actual archived eyes bound a prospective non-steered path. This is not
 // a floor for renderer evidence or a claim new motion/raster edges pass.
 const A=BLOCK.keeper[0].eye,B=BLOCK.keeper[1].eye;
 if(![x,y,z].every(Number.isFinite))return false;
 const t=(z-A[2])/(B[2]-A[2]);
 const X=A[0]+t*(B[0]-A[0]),Y=A[1]+t*(B[1]-A[1]);
 return t>=-.13&&t<=1.14&&Math.abs(x-X)<=.43&&Math.abs(y-Y)<=.26;
}
export function cameraInBlockSurvey(camera:PerspectiveCamera){
 const p=camera.position,A=BLOCK.keeper[0],B=BLOCK.keeper[1];
 const t=(p.z-A.eye[2])/(B.eye[2]-A.eye[2]),V=camera.matrixWorldInverse.elements;
 if(!positionInBlockSurvey(p.x,p.y,p.z)||!A.P.every((a,j)=>Math.fround(camera.projectionMatrix.elements[j]!)===a))return false;
 return [0,1,2,4,5,6,8,9,10].every(j=>Math.abs(V[j]!-(A.V[j]!+t*(B.V[j]!-A.V[j]!)))<=.0027);
}
export type BlockOffer=Offer&Readonly<{peers:PeerSet;pose:()=>boolean}>;
export async function prepareVictorianBlock(i:Readonly<{
 renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;owner:QOwner;source:()=>boolean;peers:PeerSet;
 room:()=>boolean;dispatch:()=>boolean;flight:()=>boolean;signal:AbortSignal;
}>){
 const {renderer:r,scene:s,camera:c,owner:q,peers,signal}=i,g=r.getContext();
 if(REVISION!=='187'||typeof WebGL2RenderingContext==='undefined'||!(g instanceof WebGL2RenderingContext)||!globalThis.crypto?.subtle)return;
 const old=q.material,stock=q.geometry,flags=state(old),oldVersion=old.version,unifs=old.uniforms,
  raw={vertex:old.vertexShader,fragment:old.fragmentShader},hook=old.onBeforeCompile,key=old.customProgramCacheKey;
 const native=(m:Material)=>(r.properties.get(m)as {currentProgram?:Program}).currentProgram;
 const readyGL=(p:Program|undefined):p is Program=>!!p&&p.isReady()&&g.isProgram(p.program)&&g.getProgramParameter(p.program,g.LINK_STATUS)===true;
 const oldLink=native(old);
 const stockCurrent=()=>!signal.aborted&&r.getContext()===g&&!g.isContextLost()&&r.getRenderTarget()===null&&!s.overrideMaterial&&
  !c.parent&&truth(i.room)&&truth(i.source)&&q.parent===s&&q.visible&&q.geometry===stock&&q.material===old&&matrix(q,Q.Qmodel)&&
  unindexed(stock)&&native(old)===oldLink&&oldLink?.isReady()===true&&old.version===oldVersion&&old.uniforms===unifs&&
  old.vertexShader===raw.vertex&&old.fragmentShader===raw.fragment&&old.onBeforeCompile===hook&&old.customProgramCacheKey===key&&
  old.onBeforeRender===Material.prototype.onBeforeRender&&equal(state(old),flags);
 const linkedCheck=async(p:Program,stages:readonly [{bytes:number;sha:string},{bytes:number;sha:string}],f:()=>boolean)=>{
  const a=read(g,p);
  return a&&truth(f)&&await pinnedStages({vertex:stages[0],fragment:stages[1]},a)&&truth(f);
 };
 const peerEntry=(kind:'G'|'R')=>{
  const who=peers[kind],o=who.owner,b=o.geometry,m=o.material,z=o.parent;
  const source=BLOCK.peers[kind],version=m.version,program=native(m),rail=state(m);
  const p=snapped(b,'position'),j=kind==='G'?snapped(b,'index',true):undefined;
  if(!z||!p||p.width!==3||p.normalized||!(p.array instanceof Float32Array)||p.bytes!==source.bank.position.bytes||
    (kind==='G'?(!j||j.width!==1||j.count!==75264||j.normalized||!(j.array instanceof Uint16Array)):!unindexed(b)))return;
  const current=()=>truth(who.exists)&&!!program&&program.isReady()&&native(m)===program&&m.visible&&m.version===version&&equal(rail,state(m))&&
   o.visible&&o.parent===z&&o.material===m&&o.geometry===b&&matrix(o,source.matrix)&&retained(p)&&
   b.getIndirect()===null&&b.groups.length===0&&b.drawRange.start===0&&b.drawRange.count===Infinity&&
   (kind==='G'?!!j&&retained(j):b.index===null);
  return {kind,current,program,source,vs:p,index:j};
 };
 const A=peerEntry('G'),B=peerEntry('R');
 const hold=()=>stockCurrent()&&A?.current()===true&&B?.current()===true;
 const cold=()=>hold()&&truth(i.dispatch);
 if(!oldLink||!A?.program||!B?.program||!readyGL(oldLink)||!readyGL(A.program)||!readyGL(B.program)||!cold()||
   old.side!==DoubleSide||!old.vertexColors||old.transparent||old.opacity!==1||!old.depthTest||!old.depthWrite||
   old.depthFunc!==LessEqualDepth||!old.colorWrite||old.stencilWrite||old.alphaToCoverage||old.alphaHash||old.wireframe)return;
 if(!await linkedCheck(oldLink,Q.stockStages,cold)||
    !await linkedCheck(A.program,BLOCK.peers.G.attached,cold)||!await linkedCheck(B.program,BLOCK.peers.R.attached,cold)||!cold())return;
 if(!A.index||!(await Promise.all([authenticate(A.vs,BLOCK.peers.G.bank.position,cold),authenticate(A.index,BLOCK.peers.G.bank.index,cold),
   authenticate(B.vs,BLOCK.peers.R.bank.position,cold)])).every(Boolean)||!cold())return;
 const base=await composeVictorianE1(raw,'raw');
 if(!base||!cold())return;
 const art=await composeVictorianBlock(base);
 if(!art||!cold())return;
 const compound=await composeGeometry(stock,hold);
 if(!compound)return;
 let m:ShaderMaterial|undefined,carrier:Mesh<BufferGeometry,MeshBasicMaterial>|undefined;
 let closed=false,armed=false,kept=false;
 const close=()=>{
  if(closed)return;
  closed=true;
  signal.removeEventListener('abort',close);
  carrier?.removeFromParent();carrier?.material.dispose();m?.dispose();compound.geometry.dispose();
 };
 try{
  if(!cold()||!compound.present())return;
  m=old.clone();m.uniforms=unifs;m.vertexShader=art.vertex;m.fragmentShader=art.fragment;
  const variant=m,memo='kensington-victorian-block-v3-015760173a0d6625';
  variant.customProgramCacheKey=()=>key.call(old)+'|'+memo;
  const vkey=variant.customProgramCacheKey,ver=variant.version;
  const donor=new Mesh(compound.geometry,variant);donor.layers.mask=q.layers.mask;
  const done=r.compile(donor,c,s),link=native(variant);
  if(done.size!==1||!done.has(variant)||!link)return;
  const deadline=performance.now()+6500;
  while(!link.isReady()){
   if(!cold()||!compound.present()||native(variant)!==link||performance.now()>deadline)return;
   await new Promise(resolve=>setTimeout(resolve,20));
  }
  if(!readyGL(link)||!cold()||!await pinnedStages(BLOCK.snapshots.linked.beauty,read(g,link)??{vertex:'',fragment:''})||!cold()||!compound.present())return;
  const dummy=new Mesh(compound.geometry,new MeshBasicMaterial({visible:false}));
  carrier=dummy;dummy.layers.mask=q.layers.mask;dummy.visible=false;dummy.frustumCulled=false;dummy.renderOrder=q.renderOrder;
  const fakeMaterial=dummy.material;
  s.add(dummy);
  const current=()=>!closed&&hold()&&compound.present()&&compound.geometry.getAttribute('position').count===counts&&
    dummy.parent===s&&dummy.geometry===compound.geometry&&dummy.material===fakeMaterial&&!fakeMaterial.visible&&!dummy.frustumCulled&&
    dummy.layers.mask===q.layers.mask&&dummy.renderOrder===q.renderOrder&&
    native(variant)===link&&link.isReady()&&variant.uniforms===unifs&&variant.version===ver&&variant.customProgramCacheKey===vkey&&
    variant.vertexShader===art.vertex&&variant.fragmentShader===art.fragment&&equal(state(variant),flags);
  const ready=()=>!armed&&!dummy.visible&&current()&&truth(i.dispatch);
  if(!ready())return;
  signal.addEventListener('abort',close,{once:true});kept=true;
  const active=()=>armed&&current()&&truth(i.flight);
  return {ready,begin:()=>ready()&&(armed=true),offer():BlockOffer|undefined{
   if(!active()||dummy.visible||!positionInBlockSurvey(c.position.x,c.position.y,c.position.z))return;
   return {role:'Q',owner:q,parent:s,source:stock,original:old,geometry:compound.geometry,material:variant,carrier:dummy,
    armed:()=>active()&&!dummy.visible,valid:active,peers,pose:()=>cameraInBlockSurvey(c)};
  },close};
 }finally{if(!kept)close();}
}
export type PreparedBlock=NonNullable<Awaited<ReturnType<typeof prepareVictorianBlock>>>;

import {BufferAttribute,BufferGeometry,DoubleSide,Mesh,ShaderMaterial,type PerspectiveCamera,type Scene,type WebGLRenderer}from 'three';
import {SIGNED}from './owners.generated.ts';
import {makeLacardyFaces, type SourceFaces}from './facade.ts';
import exactPacket from './geometry-index.json';
const LANES=['position','normal','uv','color','topFlag','facadeStyle'] as const;
const MAT=[1,0,0,0,0,1,0,0,0,0,1,0,-947.4423062889116,0,29028.43866986403,1] as const;
type Offer=Readonly<{mesh:Mesh<BufferGeometry,ShaderMaterial>;current:()=>boolean}>;
const bytes=(a:ArrayBufferView)=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const hash=async(a:ArrayBufferView)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(bytes(a)))),x=>x.toString(16).padStart(2,'0')).join('');
const equal=(a:ArrayBufferView,b:ArrayBufferView)=>{
 const x=bytes(a),y=bytes(b);return x.length===y.length&&x.every((v,i)=>v===y[i]);
};
const eq=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
/** Two exact original faces, not the roof material owner. This is only a
 * separately authenticated optional diagnostic for the scoped façade art. */
export async function prepareCornwall(offer:Offer,r:WebGLRenderer,s:Scene,c:PerspectiveCamera,
 held:()=>boolean,permit:()=>boolean,signal:AbortSignal){
 const q=offer.mesh,g=q.geometry,m=q.material,ctx=r.getContext(),after=q.onAfterRender;
 const V=m.vertexShader,F=m.fragmentShader;
 const still=()=>!signal.aborted&&held()&&offer.current()&&r.getContext()===ctx&&!ctx.isContextLost()&&
  r.getRenderTarget()===null&&!r.xr.isPresenting&&!r.shadowMap.enabled&&!s.overrideMaterial&&!r.getScissorTest()&&
  q.parent===s&&q.geometry===g&&q.material===m&&q.onAfterRender===after&&m.depthWrite&&m.depthTest&&
  !m.transparent&&m.side===DoubleSide&&V===m.vertexShader&&F===m.fragmentShader&&eq(q.matrixWorld.elements,MAT)&&
  !!g.boundingSphere&&g.getIndex()===null&&!g.indirect&&g.groups.length===0&&g.drawRange.start===0&&g.drawRange.count===Infinity;
 if(!(ctx instanceof WebGL2RenderingContext)||ctx.getParameter(ctx.SAMPLES)!==4||!still())return;
 const src=LANES.map((name,i)=>{
  const a=g.getAttribute(name),p=exactPacket.lane[name];
  if(!(a instanceof BufferAttribute)||a.count!==31812||a.itemSize!==[3,3,2,3,1,1][i]||
   a.normalized||(name==='facadeStyle'?!(a.array instanceof Uint8Array):!(a.array instanceof Float32Array)))return;
  return {name,a,version:a.version,storage:a.array,copy:a.array.slice(),p};
 });
 if(src.some(q=>!q)||!eq(SIGNED.owners.map(o=>o.i),[71,85])||
   !eq(SIGNED.owners.map(o=>o.streetFace),[0,2]))return;
 const lanes=src as NonNullable<(typeof src)[number]>[];
 const live=()=>still()&&lanes.every(a=>g.getAttribute(a.name)===a.a&&a.a.array===a.storage&&a.a.version===a.version);
 const match=await Promise.all([...lanes.map(a=>hash(a.copy)),hash(new TextEncoder().encode(V)),hash(new TextEncoder().encode(F))]);
 if(!live()||!lanes.every((a,i)=>match[i]===a.p.stock&&equal(a.a.array,a.copy))||
   match[6]!=='0d53b72c008f4b429c6569b02263f2c8e25a99c6ccbc344b4dbdebb607c20ac5'||
   match[7]!=='cfc44caaca0bf2cdb0e2ba67800b16be29e16b4605d35d07b91422f27e1bae5d')return;
 const removed=new Set<number>();
 const offerFaces:SourceFaces=SIGNED.owners.map(o=>{
  const [lo,hi]=o.vertexSpan;
  if(hi-lo!==6||lo%3||lo<0||hi>31812||!(hi<24042||lo>=24084))throw Error('Overlapping signed faces');
  for(let i=lo;i<hi;i++){if(removed.has(i))throw Error('Duplicated signed triangle');removed.add(i);}
  const [position,normal,uv,color,topFlag,facadeStyle]=lanes.map(v=>v.copy.slice(lo*v.a.itemSize,hi*v.a.itemSize));
  return {i:o.i,lanes:{position,normal,uv,color,topFlag,facadeStyle}};
 });
 if(removed.size!==12)return;
 const finished=makeLacardyFaces(offerFaces);
 if(!finished||!live()||finished.triangles<220||finished.triangles>1000)return;
 const actor=finished.mesh,ap=actor.geometry.getAttribute('position');
 const [p,n,col]=await Promise.all([hash(ap.array),hash(actor.geometry.getAttribute('normal').array),
   hash(actor.geometry.getAttribute('color').array)]);
 if(p!==exactPacket.authoredP||n!==exactPacket.authoredN||col!==exactPacket.authoredColor||!live()||actor.geometry.getIndex()||ap.count!==exactPacket.authoredVertices){
  actor.geometry.dispose();actor.material.dispose();return;
 }
 actor.matrixAutoUpdate=false;actor.matrix.copy(q.matrix);actor.matrixWorldNeedsUpdate=true;
 actor.updateWorldMatrix(true,true);actor.visible=false;actor.renderOrder=q.renderOrder;
 const neutral=new BufferGeometry(),remain=new BufferGeometry(),idx=new Uint16Array(31800);
 for(let i=0,j=0;i<31812;i++)if(!removed.has(i))idx[j++]=i;
 if(await hash(idx)!==exactPacket.retainedIndex||!live()){
  actor.geometry.dispose();actor.material.dispose();neutral.dispose();remain.dispose();return;
 }
 // Keep independent attributes/lifetimes; never dispose a shared original buffer.
 for(const a of lanes){
  neutral.setAttribute(a.name,new BufferAttribute(a.copy,a.a.itemSize));
  remain.setAttribute(a.name,new BufferAttribute(a.copy.slice(),a.a.itemSize));
 }
 remain.setIndex(new BufferAttribute(idx,1));
 for(const v of [neutral,remain]){
  v.boundingSphere=g.boundingSphere?.clone()??null;v.boundingBox=g.boundingBox?.clone()??null;
 }
 let busy=false,closed=false,queueClose=false;
 const close=()=>{if(closed)return;if(busy){queueClose=true;return;}closed=true;
  actor.removeFromParent();actor.geometry.dispose();actor.material.dispose();neutral.dispose();remain.dispose();
 };
 const ready=()=>!busy&&!closed&&!queueClose&&live()&&!actor.parent&&!actor.visible;
 const draw=(which:'stock'|'control'|'fitted',paint:()=>void)=>{
  if(!ready()||which!=='stock'&&!permit()){paint();return false;}
  const geo=which==='stock'?g:which==='control'?neutral:remain,base=r.renderBufferDirect;
  let owners=0,authored=0;
  const hook:typeof base=(C,S,G,T,O,H)=>{
   Reflect.apply(base,r,[C,S,G,T,O,H]);
   if(C!==c||S!==s||H!==null)return;
   if(O===q&&G===geo&&T===m)owners++;
   if(O===actor&&G===actor.geometry&&T===actor.material)authored++;
  };
  busy=true;
  try{
   q.geometry=geo;
   if(which==='fitted'){
    s.add(actor);actor.matrixWorldNeedsUpdate=true;actor.updateWorldMatrix(true,true);
    if(!eq(actor.matrixWorld.elements,MAT)||actor.parent!==s)throw Error('Actual authored facade model drifted');
    actor.visible=true;
   }
   r.renderBufferDirect=hook;paint();
  }finally{
   r.renderBufferDirect=base;q.geometry=g;actor.visible=false;actor.removeFromParent();busy=false;
   if(queueClose||!live())close();
  }
  return owners===1&&authored===Number(which==='fitted');
 };
 const meta={...exactPacket,owners:finished.faces,removed:[...removed].sort((a,b)=>a-b)};
 return Object.freeze({draw,ready,close,meta});
}

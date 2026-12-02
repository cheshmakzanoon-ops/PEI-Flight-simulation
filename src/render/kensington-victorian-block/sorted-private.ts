/** Exactly one existing sorted Q row; no competing East or E1 wrapper.
 * No draw outside the body and no R/G replacement or GPU readback. */
import {Material,Object3D,type BufferGeometry,type PerspectiveCamera,type Scene,type WebGLRenderer}from'three';
import type {Offer}from'../kensington-east-buildings/sorted-east.ts';
import {BLOCK}from'./recipe.generated.ts';
import {truth,unindexed}from'./compose.ts';
import type {BlockOffer,MeshOwner}from'./prepare.ts';
type Direct=WebGLRenderer['renderBufferDirect'];
type Av=Parameters<Direct>;
type Result='block'|'e1'|'original'|'culled'|'lost-after-draw';
const exact=(a:PropertyDescriptor|undefined,b:PropertyDescriptor)=>!!a&&Object.hasOwn(a,'value')&&a.value===b.value&&
 a.enumerable===b.enumerable&&a.configurable===b.configurable&&a.writable===b.writable;
const inert=(q:MeshOwner)=>q.onBeforeRender===Object3D.prototype.onBeforeRender&&q.onAfterRender===Object3D.prototype.onAfterRender&&
 q.material.onBeforeRender===Material.prototype.onBeforeRender;
const props=(q:Material)=>[q.visible,q.side,q.transparent,q.opacity,q.alphaTest,q.alphaToCoverage,q.alphaHash,q.colorWrite,q.depthWrite,q.depthTest,
 q.depthFunc,q.stencilWrite,q.blending,q.blendSrc,q.blendDst,q.blendEquation,q.blendSrcAlpha,q.blendDstAlpha,q.blendEquationAlpha,
 q.polygonOffset,q.polygonOffsetFactor,q.polygonOffsetUnits,q.clippingPlanes,q.clipIntersection,q.clipShadows,
 q.premultipliedAlpha,q.forceSinglePass,'wireframe'in q&&q.wireframe,'fog'in q&&q.fog];
const fg=(source:BufferGeometry,num:number)=>{
 const a=source.getAttribute('position');
 return unindexed(source)&&a?.array instanceof Float32Array&&a.count===num&&a.itemSize===3&&!a.normalized;
};
export function paintVictorianBlock(r:WebGLRenderer,s:Scene,c:PerspectiveCamera,incumbent:Offer,b:BlockOffer,
 before:()=>boolean,inside:()=>boolean,body:()=>void){
 const original=Object.getOwnPropertyDescriptor(r,'renderBufferDirect'),direct=r.renderBufferDirect;
 if(!original?.configurable||!exact(original,{...original,value:direct})||!truth(before))return;
 const q=b.owner,v=b.carrier,gg=b.peers.G,rr=b.peers.R;
 if(!v||b.owner!==incumbent.owner||b.original!==incumbent.original||b.parent!==s||incumbent.parent!==s||
    b.role!=='Q'||incumbent.role!=='Q'||incumbent.carrier||incumbent.geometry!==b.source||b.source!==incumbent.source||
    b.source===b.geometry||b.material===incumbent.material||gg.owner===rr.owner||q===gg.owner||q===rr.owner||v===q||v===gg.owner||v===rr.owner)return;
 const carrier=v;
 const rail=props(b.original);
 const clean=(m:Material)=>m!==b.original&&m.onBeforeRender===Material.prototype.onBeforeRender&&
    props(m).every((v,i)=>Object.is(v,rail[i]));
 const qLive=()=>q.visible&&q.parent===s&&s.visible&&!s.overrideMaterial&&q.geometry===b.source&&q.material===b.original&&
  q.layers.test(c.layers)&&inert(q)&&fg(b.source,BLOCK.oldCount)&&props(b.original).every((v,i)=>Object.is(v,rail[i]));
 const carry=()=>carrier.parent===s&&carrier.geometry===b.geometry&&carrier.layers.mask===q.layers.mask&&!carrier.frustumCulled&&inert(carrier)&&!carrier.material.visible;
 const canE1=()=>qLive()&&clean(incumbent.material)&&truth(incumbent.valid)&&truth(incumbent.armed);
 const canTry=()=>qLive()&&carry()&&fg(b.geometry,BLOCK.totalCount)&&clean(b.material)&&truth(b.valid);
 if(carrier.visible||!canTry()||!canE1()||!truth(b.armed)||!truth(gg.exists)||!truth(rr.exists))return;
 const gm=gg.owner.material,rm=rr.owner.material,gp=gg.owner.geometry,rp=rr.owner.geometry;
 const frame=r.info.render.frame;
 const state:{result:Result;g:number;r:number;q:number;gBefore:boolean;rAfter:boolean}={
  result:'culled',g:0,r:0,q:0,gBefore:false,rAfter:false,
 };
 const inBody=()=>exact(Object.getOwnPropertyDescriptor(r,'renderBufferDirect'),owned)&&r.info.render.frame===frame+1&&truth(inside);
 const same=(a:Av,owner:MeshOwner,geo:BufferGeometry,m:Material)=>a[0]===c&&a[1]===s&&a[2]===geo&&a[3]===m&&a[4]===owner&&a[5]===null;
 function wrapper(this:WebGLRenderer,...a:Av){
  if(a[4]===gg.owner||a[4]===rr.owner){
   const G=a[4]===gg.owner;
   const good=this===r&&inBody()&&same(a,G?gg.owner:rr.owner,G?gp:rp,G?gm:rm)&&truth(G?gg.exists:rr.exists);
   if(G)state.g++;
   else state.r++;
   const calls=r.info.render.calls;
   const value=Reflect.apply(direct,this,a);
   const returned=good&&r.info.render.calls===calls+1;
   if(G)state.gBefore=returned&&state.g===1&&state.q===0;
   else state.rAfter=returned&&state.r===1&&state.q===1;
   return value;
  }
  if(a[4]!==q)return Reflect.apply(direct,this,a);
  state.q++;
  const lists=r.renderLists.get(s,0);
  const match=(o:Object3D,g:BufferGeometry,m:Material)=>{
   const x=lists.opaque.map((x,i)=>({x,i})).filter(e=>e.x.object===o);
   return x.length===1&&x[0]!.x.geometry===g&&x[0]!.x.material===m&&x[0]!.x.group===null&&
    !lists.transparent.some(v=>v.object===o)&&!lists.transmissive.some(v=>v.object===o)?x[0]!.i:-1;
  };
  const qi=match(q,b.source,b.original);
  const one=this===r&&a[4]===q&&state.q===1&&inBody()&&same(a,q,b.source,b.original)&&qi>=0&&
    !(lists.opaque.some(x=>x.object===carrier)||lists.transparent.some(x=>x.object===carrier)||lists.transmissive.some(x=>x.object===carrier));
  const allowed=one&&canTry()&&carrier.visible&&truth(b.pose)&&state.g===1&&state.gBefore&&state.r===0&&truth(gg.exists)&&truth(rr.exists)&&
    match(gg.owner,gp,gm)>=0&&match(gg.owner,gp,gm)<qi&&match(rr.owner,rp,rm)>qi;
  const choice=allowed?b:one&&canE1()?incumbent:undefined;
  if(!choice){
   state.result=state.result==='block'||state.result==='lost-after-draw'?'lost-after-draw':'original';
   return Reflect.apply(direct,this,a);
  }
  const calls=r.info.render.calls;
  const out=Reflect.apply(direct,this,[c,s,choice.geometry,choice.material,q,null]);
  state.result=r.info.render.calls===calls+1?allowed?'block':'e1':'lost-after-draw';
  return out;
 }
 const owned={...original,value:wrapper};
 if(!Reflect.defineProperty(r,'renderBufferDirect',owned))return;
 let restored=false;
 try{
  carrier.visible=true;
  body(); // A foreign throw propagates after cleanup; never replay.
 }finally{
  carrier.visible=false;
  if(exact(Object.getOwnPropertyDescriptor(r,'renderBufferDirect'),owned)){
   restored=Reflect.defineProperty(r,'renderBufferDirect',original)&&exact(Object.getOwnPropertyDescriptor(r,'renderBufferDirect'),original);
  }
 }
 if(!restored||r.info.render.frame!==frame+1||(state.result==='block'&&(!truth(inside)||!canTry()||
   !state.gBefore||!state.rAfter||state.q!==1||state.g!==1||state.r!==1)))state.result='lost-after-draw';
 else if(state.result==='culled'){
  const lists=r.renderLists.get(s,0);
  if(!qLive()||[lists.opaque,lists.transparent,lists.transmissive].some(z=>z.some(x=>x.object===q||x.object===carrier)))state.result='original';
 }
 return {state:state.result,restored}as const;
}

/** Detached subject/ground/road composer, a single opaque traversal. Until a
 * separate host signs it, this file is not permission to publish or draw. */
import {Material,Object3D,type BufferGeometry,type PerspectiveCamera,type Scene,type WebGLRenderer}from'three';
import type {Offer}from'../kensington-east-buildings/sorted-east.ts';
import {BLOCK}from'../kensington-victorian-block/recipe.generated.ts';
import {truth,unindexed}from'../kensington-victorian-block/compose.ts';
import type {BlockOffer,MeshOwner}from'../kensington-victorian-block/prepare.ts';
type Direct=WebGLRenderer['renderBufferDirect'];
type Av=Parameters<Direct>;
type Result='block'|'e1'|'original'|'culled'|'lost-after-draw';
type SurfaceRole='G'|'R';
type SurfaceState='stock'|'replaced'|'lost-after-draw';
type Surfaces=Partial<Readonly<Record<SurfaceRole,Offer>>>;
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
export function paintConservedWestStreet(r:WebGLRenderer,s:Scene,c:PerspectiveCamera,incumbent:Offer,b:BlockOffer,
 before:()=>boolean,inside:()=>boolean,body:()=>void,surfaces:Surfaces={}){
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
 const frame=r.info.render.frame,painted:Record<SurfaceRole,SurfaceState>={G:'stock',R:'stock'};
 const chosen={G:surfaces.G,R:surfaces.R};
 const qReturned={called:false};
 const geometryRole=(a:Offer,k:SurfaceRole)=>{
   const p=a.source.getAttribute('position'),e=a.source.index;
   return p?.array instanceof Float32Array&&p.itemSize===3&&!p.normalized&&
    (k==='G'?p.count===12769&&e?.array instanceof Uint16Array&&e.count===75264&&e.itemSize===1&&!e.normalized:
     p.count===9258&&e===null)&&a.source.getIndirect()===null&&a.source.groups.length===0&&
    a.source.drawRange.start===0&&a.source.drawRange.count===Infinity&&!Object.keys(a.source.morphAttributes).length;
 };
 const liveSurface=(v:Offer|undefined,k:SurfaceRole)=>{
  const slot=k==='G'?gg:rr,peer=slot.owner,base=k==='G'?gm:rm,geo=k==='G'?gp:rp;
  if(!v||v.role!==k||v.owner!==peer||v.parent!==peer.parent||!v.parent.visible||!peer.visible||!peer.layers.test(c.layers)||
    v.source!==geo||v.geometry!==geo||v.carrier||peer.geometry!==geo||v.original!==base||peer.material!==base||
    !inert(peer)||v.material===base||v.material.onBeforeRender!==Material.prototype.onBeforeRender||
    v.material.transparent||!geometryRole(v,k)||!truth(slot.exists)||!truth(v.armed)||!truth(v.valid))return false;
  const props0=props(base),props1=props(v.material);
  return props0.every((x,i)=>Object.is(x,props1[i]));
 };

 const state:{result:Result;g:number;r:number;q:number;gBefore:boolean;rAfter:boolean}={
  result:'culled',g:0,r:0,q:0,gBefore:false,rAfter:false,
 };
 const inBody=()=>exact(Object.getOwnPropertyDescriptor(r,'renderBufferDirect'),owned)&&r.info.render.frame===frame+1&&truth(inside);
 const same=(a:Av,owner:MeshOwner,geo:BufferGeometry,m:Material)=>a[0]===c&&a[1]===s&&a[2]===geo&&a[3]===m&&a[4]===owner&&a[5]===null;
 const match=(o:Object3D,g:BufferGeometry,m:Material)=>{
  const lists=r.renderLists.get(s,0);
  const x=lists.opaque.map((x,i)=>({x,i})).filter(e=>e.x.object===o);
  return x.length===1&&x[0]!.x.geometry===g&&x[0]!.x.material===m&&x[0]!.x.group===null&&
   !lists.transparent.some(v=>v.object===o)&&!lists.transmissive.some(v=>v.object===o)?x[0]!.i:-1;
 };
 function wrapper(this:WebGLRenderer,...a:Av){
  if(a[4]===gg.owner||a[4]===rr.owner){
   const G=a[4]===gg.owner;
   const good=this===r&&inBody()&&same(a,G?gg.owner:rr.owner,G?gp:rp,G?gm:rm)&&truth(G?gg.exists:rr.exists);
   if(G)state.g++;
   else state.r++;
   const role:SurfaceRole=G?'G':'R',v=chosen[role];
   if((G?state.g:state.r)!==1&&painted[role]==='replaced')painted[role]='lost-after-draw';
   const gate=good&&v&&liveSurface(v,role)&&
     (G?state.g===1&&state.q===0&&state.r===0:state.r===1&&qReturned.called&&state.gBefore&&state.q===1);
   let choose=false;
   if(gate){
    const gi=match(gg.owner,gp,gm),qi=match(q,b.source,b.original),ri=match(rr.owner,rp,rm);
    choose=gi>=0&&gi<qi&&ri>qi;
   }
   const calls=r.info.render.calls;
   const value=Reflect.apply(direct,this,choose&&v?[c,s,a[2],v.material,a[4],null]:a);
   const returned=good&&r.info.render.calls===calls+1;
   if(choose)painted[role]=returned?'replaced':'lost-after-draw';
   if(G)state.gBefore=returned&&state.g===1&&state.q===0;
   else state.rAfter=returned&&state.r===1&&state.q===1;
   return value;
  }
  if(a[4]!==q)return Reflect.apply(direct,this,a);
  state.q++;
  const lists=r.renderLists.get(s,0);
  const qi=match(q,b.source,b.original);
  const one=this===r&&a[4]===q&&state.q===1&&inBody()&&same(a,q,b.source,b.original)&&qi>=0&&
    !(lists.opaque.some(x=>x.object===carrier)||lists.transparent.some(x=>x.object===carrier)||lists.transmissive.some(x=>x.object===carrier));
  const allowed=one&&canTry()&&carrier.visible&&truth(b.pose)&&state.g===1&&state.gBefore&&state.r===0&&truth(gg.exists)&&truth(rr.exists)&&
    match(gg.owner,gp,gm)>=0&&match(gg.owner,gp,gm)<qi&&match(rr.owner,rp,rm)>qi;
  const choice=allowed?b:one&&canE1()?incumbent:undefined;
  if(!choice){
   state.result=state.result==='block'||state.result==='lost-after-draw'?'lost-after-draw':'original';
   const n=r.info.render.calls;
   const value=Reflect.apply(direct,this,a);
   qReturned.called=one&&r.info.render.calls===n+1;
   return value;
  }
  const calls=r.info.render.calls;
  const out=Reflect.apply(direct,this,[c,s,choice.geometry,choice.material,q,null]);
  qReturned.called=r.info.render.calls===calls+1;
  state.result=qReturned.called?allowed?'block':'e1':'lost-after-draw';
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
 for(const role of ['G','R']as const)if(painted[role]==='replaced'&&(
   !restored||r.info.render.frame!==frame+1||!truth(inside)||!liveSurface(chosen[role],role)||
   state.g!==1||state.q!==1||state.r!==1||!state.gBefore||!qReturned.called||!state.rAfter))painted[role]='lost-after-draw';
 return {state:state.result,restored,surfaces:painted}as const;
}

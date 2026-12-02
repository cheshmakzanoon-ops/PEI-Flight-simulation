/** Private successor: one owner lookup, one descriptor and one original body.
 * Terrain, road and façade are independent original sorted rows, never nested. */
import {Object3D,Material,type BufferGeometry,type Camera,type Mesh,type Scene,type WebGLRenderer}from'three';
type Direct=WebGLRenderer['renderBufferDirect'];
type Owner=Mesh<BufferGeometry,Material>;
export type Role='G'|'Q'|'R';
export type Outcome='original'|'culled'|'lent'|'lost-after-draw';
export type Offer=Readonly<{
 role:Role;owner:Owner;parent:Object3D;source:BufferGeometry;original:Material;
 geometry:BufferGeometry;material:Material;carrier?:Owner;
 valid:()=>boolean;armed:()=>boolean;
}>;
export type WalkOverlay=Readonly<{mesh:Owner;geometry:BufferGeometry;material:Material;current:()=>boolean}>;
type WalkResult='not-in-body'|'did-not-draw'|'painted'|'lost-after-draw';
const yes=(p:()=>boolean)=>{try{return p()===true;}catch{return false;}};
const ds=(a:PropertyDescriptor|undefined,b:PropertyDescriptor)=>!!a&&Object.hasOwn(a,'value')&&a.value===b.value&&
 a.writable===b.writable&&a.configurable===b.configurable&&a.enumerable===b.enumerable;
const state=(m:Material)=>[m.visible,'fog'in m&&m.fog,m.side,m.depthTest,m.depthWrite,m.depthFunc,m.colorWrite,m.stencilWrite,
 m.transparent,m.opacity,m.alphaTest,m.alphaToCoverage,m.alphaHash,m.blending,m.blendEquation,m.blendSrc,m.blendDst,
 m.blendEquationAlpha,m.blendSrcAlpha,m.blendDstAlpha,m.premultipliedAlpha,m.polygonOffset,m.polygonOffsetFactor,
 m.polygonOffsetUnits,m.forceSinglePass,m.clipIntersection,m.clipShadows,m.clippingPlanes,'wireframe'in m&&m.wireframe];
const inert=(m:Material)=>m.onBeforeRender===Material.prototype.onBeforeRender;
const meshInert=(q:Owner)=>q.onBeforeRender===Object3D.prototype.onBeforeRender&&q.onAfterRender===Object3D.prototype.onAfterRender;
const geo=(g:BufferGeometry,n:number,indexed=false)=>{
 const p=g.getAttribute('position'),e=g.index;
 const indexOK=indexed?e?.array instanceof Uint16Array&&e.itemSize===1&&e.count===75264&&!e.normalized:e===null;
 return indexOK&&g.getIndirect()===null&&!g.groups.length&&!Object.keys(g.morphAttributes).length&&
    !g.morphTargetsRelative&&g.drawRange.start===0&&g.drawRange.count===Infinity&&p?.count===n&&p.itemSize===3&&p.array instanceof Float32Array&&!p.normalized;
};
export function exactEastRows(r:WebGLRenderer,s:Scene,c:Camera){
 const base=r.renderBufferDirect,desc=Object.getOwnPropertyDescriptor(r,'renderBufferDirect');
 if(!desc?.configurable||desc.value!==base)return;
 const original:PropertyDescriptor=desc;
 let inPaint=false;
 function live(q:Offer){
  const st=state(q.original),other=state(q.material),isQ=q.role==='Q',isG=q.role==='G',same=q.source===q.geometry;
  const count=isQ?28686:isG?12769:9258;
  const exactCarrier=()=>{
   const c=q.carrier,m=c?.material;
   return !!c&&!!m&&c!==q.owner&&c.parent===s&&c.geometry===q.geometry&&meshInert(c)&&inert(m)&&!m.visible&&
    !c.frustumCulled&&c.layers.mask===q.owner.layers.mask;
  };
  return !s.overrideMaterial&&q.owner.parent===q.parent&&q.parent.visible&&q.owner.visible&&q.owner.geometry===q.source&&
   q.owner.material===q.original&&q.owner.layers.test(c.layers)&&meshInert(q.owner)&&inert(q.original)&&inert(q.material)&&
   q.original!==q.material&&!q.original.transparent&&q.original.visible&&st.every((x,i)=>Object.is(x,other[i]))&&
   (q.role==='R'||q.parent===s)&&(isQ||same)&&geo(q.source,count,isG)&&geo(q.geometry,isQ&&!same?29334:count,isG)&&
   (same?!q.carrier:exactCarrier())&&yes(q.valid);
 }
 function paint(input:readonly Offer[],unwrapped:()=>boolean,inside:()=>boolean,body:()=>void,walk?:WalkOverlay){
  if(inPaint)throw Error('East scenery draw may not re-enter');
  if(!yes(unwrapped)||!ds(Object.getOwnPropertyDescriptor(r,'renderBufferDirect'),original)||input.length>3||
   new Set(input.map(v=>v.role)).size!==input.length||new Set(input.map(v=>v.owner)).size!==input.length)return;
  const states:Record<Role,Outcome>={G:'original',Q:'original',R:'original'};
  const offers=new Map<Owner,Offer>();
  for(const v of input)if(!v.carrier?.visible&&live(v)&&yes(v.armed)){offers.set(v.owner,v);states[v.role]='culled';}
  if(!offers.size){body();return {state:states,restored:ds(Object.getOwnPropertyDescriptor(r,'renderBufferDirect'),original)};}
  const carrier=[...offers.values()].find(v=>v.role==='Q')?.carrier;
  const peers=[...offers.values()],g=peers.find(x=>x.role==='G'),rr=peers.find(x=>x.role==='R');
  const validWalk=()=>!!walk&&!!g&&!!rr&&walk.mesh!==carrier&&!offers.has(walk.mesh)&&walk.mesh.parent===s&&
   walk.mesh.geometry===walk.geometry&&walk.mesh.material===walk.material&&walk.mesh.layers.test(c.layers)&&
   walk.mesh.renderOrder===9400&&meshInert(walk.mesh)&&inert(walk.material)&&
   walk.material.visible&&!walk.material.transparent&&walk.material.depthTest&&walk.material.depthWrite&&walk.material.colorWrite&&
   geo(walk.geometry,156)&&yes(walk.current);
  const keep=!!walk&&!walk.mesh.visible&&yes(validWalk);
  const walking:{result:WalkResult}={result:'not-in-body'};let walkCalls=0;
  const done=new Set<Role>(),found=new Set<Role>(),frame=r.info.render.frame;
  const any=(a:readonly {object:Object3D}[],o:Offer)=>a.some(x=>x.object===o.owner||x.object===o.carrier);
  function owned(this:WebGLRenderer,...a:Parameters<Direct>){
   // Conditioning a new object never invokes a second world body. If the
   // two unchanged ordinary owners have not returned, skip only this mesh.
   if(walk&&a[4]===walk.mesh){
    if(++walkCalls!==1){if(walking.result==='painted')walking.result='lost-after-draw';return;}
    const qualified=keep&&!!g&&!!rr&&this===r&&ds(Object.getOwnPropertyDescriptor(r,'renderBufferDirect'),active)&&
     r.info.render.frame===frame+1&&yes(inside)&&states.G==='lent'&&states.R==='lent'&&live(g)&&live(rr)&&
     walk.mesh.visible&&yes(validWalk)&&a[0]===c&&a[1]===s&&a[2]===walk.geometry&&a[3]===walk.material&&a[5]===null;
    if(!qualified){walking.result='did-not-draw';return;}
    const lists=r.renderLists.get(s,0),rows=lists.opaque.filter(q=>q.object===walk.mesh);
    if(rows.length!==1||rows[0].geometry!==walk.geometry||rows[0].material!==walk.material||rows[0].group!==null||
       lists.transparent.some(q=>q.object===walk.mesh)||lists.transmissive.some(q=>q.object===walk.mesh)){
     walking.result='did-not-draw';return;
    }
    const before=r.info.render.calls;
    const q=Reflect.apply(base,this,a);
    walking.result=r.info.render.calls===before+1?'painted':'lost-after-draw';
    return q;
   }
   const o=offers.get(a[4] as Owner);if(!o)return Reflect.apply(base,this,a);
   const fallback=()=>{states[o.role]=done.has(o.role)?'lost-after-draw':'original';return Reflect.apply(base,this,a);};
   // Never require the *old* exposed function here. Never query the
   // hidden-carrier precondition after showing it for WebGLObjects residency.
   const allow=this===r&&ds(Object.getOwnPropertyDescriptor(r,'renderBufferDirect'),active)&&
    r.info.render.frame===frame+1&&yes(inside)&&!found.has(o.role)&&live(o)&&
    a[0]===c&&a[1]===s&&a[2]===o.source&&a[3]===o.original&&a[5]===null;
   found.add(o.role);if(!allow)return fallback();
   const rows=r.renderLists.get(s,0),opaque=rows.opaque.filter(x=>x.object===o.owner);
   if(opaque.length!==1||opaque[0].geometry!==o.source||opaque[0].material!==o.original||opaque[0].group!==null||
     any(rows.transparent,o)||any(rows.transmissive,o)||o.carrier&&rows.opaque.some(x=>x.object===o.carrier))return fallback();
   const calls=r.info.render.calls;
   done.add(o.role);
   const x=Reflect.apply(base,this,[c,s,o.geometry,o.material,o.owner,null]);
   states[o.role]=r.info.render.calls===calls+1?'lent':'lost-after-draw';
   return x;
  }
  const active={...original,value:owned};
  if(!Reflect.defineProperty(r,'renderBufferDirect',active))return;
  inPaint=true;let restored=false;
  try{
   if(carrier)carrier.visible=true;
   if(keep&&walk)walk.mesh.visible=true;
   // Once entered, foreign callback errors propagate; no replay.
   body();
  }finally{
   if(carrier)carrier.visible=false;
   if(keep&&walk)walk.mesh.visible=false;
   if(ds(Object.getOwnPropertyDescriptor(r,'renderBufferDirect'),active))
      restored=Reflect.defineProperty(r,'renderBufferDirect',original)&&ds(Object.getOwnPropertyDescriptor(r,'renderBufferDirect'),original);
   inPaint=false;
  }
  const exactWorld=restored&&r.info.render.frame===frame+1&&yes(inside);
  const rows=exactWorld?r.renderLists.get(s,0):undefined;
  for(const o of offers.values()){
   if(done.has(o.role)&&(!live(o)||!exactWorld))states[o.role]='lost-after-draw';
   else if(states[o.role]==='culled'&&(!rows||!live(o)||any(rows.opaque,o)||any(rows.transparent,o)||any(rows.transmissive,o)))
    states[o.role]='original';
  }
  if(walking.result==='painted'&&(!exactWorld||!yes(validWalk)||states.R!=='lent'||states.G!=='lent'))walking.result='lost-after-draw';
  return walk?{state:states,restored,walked:walking.result}:{state:states,restored};
 }
 return {unwrapped:()=>ds(Object.getOwnPropertyDescriptor(r,'renderBufferDirect'),original),paint};
}

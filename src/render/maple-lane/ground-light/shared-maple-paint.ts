/** One world paint with optional indexed ground and original building/road rows.
 * Never installed as a nested wrapper. The known original Q and R rows
 * keep their original ordering (R can be conditional on a real prior Q). */
import{Object3D,type Camera,type Scene,type Mesh,type Material,type BufferGeometry,type WebGLRenderer}from'three';
type Owner=Mesh<BufferGeometry,Material>;
type Direct=WebGLRenderer['renderBufferDirect'];
type Role='G'|'Q'|'R';
type Outcome='original'|'culled'|'lent'|'lost-after-draw';
export type Offer=Readonly<{
 role:Role;owner:Owner;parent:Object3D;source:BufferGeometry;original:Material;
 geometry:BufferGeometry;material:Material;carrier?:Owner;
 valid:()=>boolean;armed:()=>boolean;needsQ?:boolean;
}>;
const safe=(f:()=>boolean)=>{try{return f()===true;}catch{return false;}};
const states=(m:Material)=>[m.visible,'fog'in m&&m.fog,m.side,m.depthTest,m.depthWrite,m.depthFunc,m.colorWrite,m.stencilWrite,
 m.transparent,m.opacity,m.alphaTest,m.alphaToCoverage,m.alphaHash,m.blending,m.blendEquation,m.blendSrc,m.blendDst,
 m.blendEquationAlpha,m.blendSrcAlpha,m.blendDstAlpha,m.premultipliedAlpha,m.polygonOffset,m.polygonOffsetFactor,
 m.polygonOffsetUnits,m.forceSinglePass,m.clipIntersection,m.clipShadows,m.clippingPlanes,'wireframe'in m&&m.wireframe];
const same=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
const dsc=(a:PropertyDescriptor|undefined,b:PropertyDescriptor)=>!!a&&Object.hasOwn(a,'value')&&
 same([a.value,a.configurable,a.enumerable,a.writable],[b.value,b.configurable,b.enumerable,b.writable]);
export function captureSharedMaplePaint(r:WebGLRenderer,s:Scene,c:Camera){
 const base=r.renderBufferDirect,f=Object.getOwnPropertyDescriptor(r,'renderBufferDirect');
 if(!f?.configurable||f.value!==base)return;
 const stockDescriptor:PropertyDescriptor=f;
 const geometry=(g:BufferGeometry,role:Role)=>
  (role==='G'?g.index?.count===75264&&g.index.itemSize===1&&!g.index.normalized&&g.index.array instanceof Uint16Array:!g.index)&&!g.getIndirect()&&!g.groups.length&&!Object.keys(g.morphAttributes).length&&g.drawRange.start===0&&g.drawRange.count===Infinity;
 const live=(o:Offer)=>!s.overrideMaterial&&o.owner.parent===o.parent&&o.parent.visible&&o.owner.visible&&o.owner.geometry===o.source&&
  o.owner.material===o.original&&o.owner.layers.test(c.layers)&&o.owner.onBeforeRender===Object3D.prototype.onBeforeRender&&
  o.owner.onAfterRender===Object3D.prototype.onAfterRender&&o.material!==o.original&&o.original.visible&&!o.original.transparent&&
  same(states(o.original),states(o.material))&&geometry(o.source,o.role)&&geometry(o.geometry,o.role)&&
  (o.role!=='G'||o.geometry===o.source&&!o.carrier&&!o.needsQ)&&safe(o.valid)&&
  (o.geometry===o.source?!o.carrier:!!o.carrier&&o.carrier.parent===s&&o.carrier!==o.owner&&o.carrier.geometry===o.geometry&&
    !o.carrier.material.visible&&!o.carrier.frustumCulled&&o.carrier.layers.mask===o.owner.layers.mask);
 let active=false,closed=false;
 function draw(offers:readonly Offer[],permit:()=>boolean,body:()=>void){
  const outcomes:Record<Role,Outcome>={G:'original',Q:'original',R:'original'};
  if(active)throw Error('nested Maple source transaction');
  const stock=()=>{body();return {restored:true,roles:outcomes};};
  if(closed||!safe(permit)||!dsc(Object.getOwnPropertyDescriptor(r,'renderBufferDirect'),stockDescriptor)||
   offers.length<1||offers.length>3||new Set(offers.map(o=>o.role)).size!==offers.length||
   new Set(offers.map(o=>o.owner)).size!==offers.length)return stock();
  const possible=offers.filter(o=>live(o)&&safe(o.armed)&&!o.carrier?.visible);
  const peerQ=possible.find(o=>o.role==='Q'),peerR=possible.find(o=>o.role==='R');
  const included=possible.filter(o=>o.role!=='G'||peerQ&&peerR),owners=new Map(included.map(o=>[o.owner,o]));
  if(!owners.size)return stock();
  if(included.some(o=>o.carrier&&included.some(x=>x!==o&&(x.carrier===o.carrier||x.owner===o.carrier))))return stock();
  const frame=r.info.render.frame,seen=new Set<Role>(),committed=new Set<Role>();
  for(const o of included)outcomes[o.role]='culled';
  function owned(this:WebGLRenderer,...a:Parameters<Direct>){
   const q=owners.get(a[4] as Owner);
   if(!q)return Reflect.apply(base,this,a);
   const index=safe(permit)&&this===r&&r.renderBufferDirect===owned&&r.info.render.frame===frame+1&&!seen.has(q.role)&&
    a[0]===c&&a[1]===s&&a[2]===q.source&&a[3]===q.original&&a[5]===null&&live(q)&&
    (!q.needsQ||q.role==='R'&&outcomes.Q==='lent')&&(q.role!=='G'||!seen.has('Q')&&!seen.has('R'));
   seen.add(q.role);
   const original=()=>{outcomes[q.role]=committed.has(q.role)?'lost-after-draw':'original';return Reflect.apply(base,this,a);};
   if(!index)return original();
   const lists=r.renderLists.get(s,0);
   const queued=(v:Offer)=>{
    let row=-1;
    for(let j=0;j<lists.opaque.length;j++)if(lists.opaque[j].object===v.owner){if(row!==-1)return -1;row=j;}
    const e=lists.opaque[row];
    return e&&e.material===v.original&&e.geometry===v.source&&e.group===null&&
       !lists.transmissive.some(x=>x.object===v.owner||x.object===v.carrier)&&
       !lists.transparent.some(x=>x.object===v.owner||x.object===v.carrier)&&
       (!v.carrier||!lists.opaque.some(x=>x.object===v.carrier))?row:-1;
   };
   const row=queued(q);if(row<0)return original();
   if(q.role==='G'){
    // G precedes the peers; verify their exact sorted opaque identities now.
    // A later refusal can be recorded and retired, but never replay this body.
    // Armed was checked before installing the carriers. The exact fold
    // intentionally requires its carrier hidden at arming, not at submission.
    if(!peerQ||!peerR||!live(peerQ)||!live(peerR))return original();
    const aQ=queued(peerQ),aR=queued(peerR);
    if(aQ<=row||aR<=row||(peerR.needsQ&&aR<=aQ))return original();
   }
   const calls=r.info.render.calls;
   committed.add(q.role);
   const v=Reflect.apply(base,this,[c,s,q.geometry,q.material,q.owner,null]);
   outcomes[q.role]=r.info.render.calls===calls+1?'lent':'lost-after-draw';
   return v;
  }
  const ownDesc={...stockDescriptor,value:owned};
  let restored=false;active=true;
  try{
   if(!Reflect.defineProperty(r,'renderBufferDirect',ownDesc))return stock();
   for(const q of included)if(q.carrier)q.carrier.visible=true;
   try{body();}
   finally{
    for(const q of included)if(q.carrier)q.carrier.visible=false;
    if(dsc(Object.getOwnPropertyDescriptor(r,'renderBufferDirect'),ownDesc))
     restored=Reflect.defineProperty(r,'renderBufferDirect',stockDescriptor)&&dsc(Object.getOwnPropertyDescriptor(r,'renderBufferDirect'),stockDescriptor);
   }
   for(const q of included)if(committed.has(q.role)&&(!restored||r.info.render.frame!==frame+1||!live(q)))outcomes[q.role]='lost-after-draw';
   return {restored,roles:outcomes};
  }finally{active=false;}
 }
 return{draw,close(){closed=true;}};
}

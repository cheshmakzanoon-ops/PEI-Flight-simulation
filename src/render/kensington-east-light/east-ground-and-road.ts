/** One world paint with two independent sorted row owners.
 * Never installed as a nested wrapper. The known original Q and R rows
 * keep their original ordering (R can be conditional on a real prior Q). */
import{Material,Object3D,type Camera,type Scene,type Mesh,type BufferGeometry,type WebGLRenderer}from'three';
type Owner=Mesh<BufferGeometry,Material>;
type Direct=WebGLRenderer['renderBufferDirect'];
type Role='G'|'R';
type Outcome='original'|'culled'|'lent'|'lost-after-draw';
export type Offer=Readonly<{
 role:Role;owner:Owner;parent:Object3D;source:BufferGeometry;original:Material;
 geometry:BufferGeometry;material:Material;
 valid:()=>boolean;armed:()=>boolean;
}>;
const safe=(f:()=>boolean)=>{try{return f()===true;}catch{return false;}};
const states=(m:Material)=>[m.visible,'fog'in m&&m.fog,m.side,m.depthTest,m.depthWrite,m.depthFunc,m.colorWrite,m.stencilWrite,
 m.transparent,m.opacity,m.alphaTest,m.alphaToCoverage,m.alphaHash,m.blending,m.blendEquation,m.blendSrc,m.blendDst,
 m.blendEquationAlpha,m.blendSrcAlpha,m.blendDstAlpha,m.premultipliedAlpha,m.polygonOffset,m.polygonOffsetFactor,
 m.polygonOffsetUnits,m.forceSinglePass,m.clipIntersection,m.clipShadows,m.clippingPlanes,'wireframe'in m&&m.wireframe];
const same=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
const dsc=(a:PropertyDescriptor|undefined,b:PropertyDescriptor)=>!!a&&Object.hasOwn(a,'value')&&
 same([a.value,a.configurable,a.enumerable,a.writable],[b.value,b.configurable,b.enumerable,b.writable]);
export function captureEastGroundAndRoad(r:WebGLRenderer,s:Scene,c:Camera){
 const base=r.renderBufferDirect,f=Object.getOwnPropertyDescriptor(r,'renderBufferDirect');
 if(!f?.configurable||f.value!==base)return;
 const stockDescriptor:PropertyDescriptor=f;
 const geometry=(g:BufferGeometry,role:Role)=>{
  if(g.getIndirect()||g.groups.length||Object.keys(g.morphAttributes).length||g.drawRange.start!==0||g.drawRange.count!==Infinity)return false;
  const p=g.getAttribute('position');if(!p||p.itemSize!==3||!(p.array instanceof Float32Array)||p.normalized)return false;
  if(role==='G')return g.index?.count===75264&&g.index.itemSize===1&&g.index.array instanceof Uint16Array&&!g.index.normalized&&p.count===12769;
  return g.index===null&&p.count===9258;
 };
 const live=(o:Offer)=>!s.overrideMaterial&&o.owner.parent===o.parent&&o.parent.visible&&o.owner.visible&&o.owner.geometry===o.source&&
  o.owner.material===o.original&&o.owner.layers.test(c.layers)&&o.owner.onBeforeRender===Object3D.prototype.onBeforeRender&&
  o.owner.onAfterRender===Object3D.prototype.onAfterRender&&o.material!==o.original&&o.original.visible&&!o.original.transparent&&
  o.original.onBeforeRender===Material.prototype.onBeforeRender&&o.material.onBeforeRender===Material.prototype.onBeforeRender&&
  same(states(o.original),states(o.material))&&o.geometry===o.source&&
  (o.role!=='G'||o.parent===s)&&geometry(o.source,o.role)&&safe(o.valid);
 let active=false,closed=false;
 function draw(offers:readonly Offer[],permit:()=>boolean,body:()=>void){
  const outcomes:Record<Role,Outcome>={G:'original',R:'original'};
  if(active)throw Error('nested East receiver source transaction');
  const stock=()=>{body();return {restored:true,roles:outcomes};};
  if(closed||!safe(permit)||!dsc(Object.getOwnPropertyDescriptor(r,'renderBufferDirect'),stockDescriptor)||
   offers.length<1||offers.length>2||new Set(offers.map(o=>o.role)).size!==offers.length||
   new Set(offers.map(o=>o.owner)).size!==offers.length)return stock();
  const included=offers.filter(o=>live(o)&&safe(o.armed)), owners=new Map(included.map(o=>[o.owner,o]));
  if(!owners.size)return stock();
  const frame=r.info.render.frame,seen=new Set<Role>(),committed=new Set<Role>();
  for(const o of included)outcomes[o.role]='culled';
  function owned(this:WebGLRenderer,...a:Parameters<Direct>){
   const q=owners.get(a[4] as Owner);
   if(!q)return Reflect.apply(base,this,a);
   const index=safe(permit)&&this===r&&r.renderBufferDirect===owned&&r.info.render.frame===frame+1&&!seen.has(q.role)&&
    a[0]===c&&a[1]===s&&a[2]===q.source&&a[3]===q.original&&a[5]===null&&live(q);
   seen.add(q.role);
   const original=()=>{outcomes[q.role]=committed.has(q.role)?'lost-after-draw':'original';return Reflect.apply(base,this,a);};
   if(!index)return original();
   const lists=r.renderLists.get(s,0),rows=lists.opaque.filter(x=>x.object===q.owner);
   if(rows.length!==1||rows[0].material!==q.original||rows[0].geometry!==q.source||rows[0].group!==null||
      lists.transmissive.some(x=>x.object===q.owner)||lists.transparent.some(x=>x.object===q.owner))return original();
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
   try{body();}
   finally{
    if(dsc(Object.getOwnPropertyDescriptor(r,'renderBufferDirect'),ownDesc))
     restored=Reflect.defineProperty(r,'renderBufferDirect',stockDescriptor)&&dsc(Object.getOwnPropertyDescriptor(r,'renderBufferDirect'),stockDescriptor);
   }
   const exactWorld=restored&&r.info.render.frame===frame+1&&safe(permit);
   const rows=exactWorld?r.renderLists.get(s,0):undefined;
   for(const q of included){
    if(committed.has(q.role)&&(!exactWorld||!live(q)))outcomes[q.role]='lost-after-draw';
    else if(outcomes[q.role]==='culled'&&(!rows||!live(q)||rows.opaque.some(x=>x.object===q.owner)||
      rows.transparent.some(x=>x.object===q.owner)||rows.transmissive.some(x=>x.object===q.owner)))outcomes[q.role]='original';
   }
   return {restored,roles:outcomes};
  }finally{active=false;}
 }
 return{draw,close(){closed=true;}};
}

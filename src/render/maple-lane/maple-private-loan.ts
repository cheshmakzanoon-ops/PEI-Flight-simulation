/** Same-sort native row replacement. No camera, UI, stream, or mesh mutation
 * beyond an invisible pre-existing upload carrier during the scoped synchronous world paint. */
import {Object3D,type BufferGeometry,type Camera,type Material,type Mesh,type Scene,type WebGLRenderer}from'three';
type Draw=WebGLRenderer['renderBufferDirect'];
type Owned=Mesh<BufferGeometry,Material>;
type Offer=Readonly<{
 geometry:BufferGeometry;material:Material;carrier?:Owned;
 fence:()=>boolean;assembled:()=>boolean
}>;
export function prepareMapleLoan(r:WebGLRenderer,scene:Scene,camera:Camera,owned:Owned,source:BufferGeometry,stock:Material,allow:()=>boolean){
 const base=r.renderBufferDirect;
 const incoming=Object.getOwnPropertyDescriptor(r,'renderBufferDirect');
 if(!incoming?.configurable||!Object.hasOwn(incoming,'value')||incoming.value!==base)return;
 const old:PropertyDescriptor=incoming;
 const yes=(fn:()=>boolean)=>{try{return fn()===true;}catch{return false;}};
 const sameDescriptor=(a:PropertyDescriptor|undefined,b:PropertyDescriptor|undefined)=>{
  return !!a&&!!b&&Object.hasOwn(a,'value')&&Object.hasOwn(b,'value')&&
   a.value===b.value&&a.configurable===b.configurable&&a.enumerable===b.enumerable&&a.writable===b.writable;
 };
 const plain=()=>owned.parent===scene&&owned.geometry===source&&owned.material===stock&&owned.visible&&owned.layers.test(camera.layers)&&
  owned.onBeforeRender===Object3D.prototype.onBeforeRender&&owned.onAfterRender===Object3D.prototype.onAfterRender&&
  !scene.overrideMaterial&&stock.visible&&!stock.transparent&&!source.index&&!source.groups.length;
 const safe=(b:Offer)=>plain()&&b.material!==stock&&b.material.visible&&!b.material.transparent&&
  b.material.depthFunc===stock.depthFunc&&b.material.depthWrite===stock.depthWrite&&b.material.depthTest===stock.depthTest&&
  b.material.side===stock.side&&b.material.blending===stock.blending&&b.material.opacity===stock.opacity&&
  b.material.alphaToCoverage===stock.alphaToCoverage&&b.material.colorWrite===stock.colorWrite&&
  b.material.polygonOffset===stock.polygonOffset&&b.material.transparent===stock.transparent&&!b.geometry.index&&
  b.geometry.drawRange.start===0&&b.geometry.drawRange.count===Infinity&&!b.geometry.groups.length&&yes(b.fence)&&
  (b.geometry===source?!b.carrier:!!b.carrier&&b.carrier!==owned&&b.carrier.parent===scene&&
    b.carrier.geometry===b.geometry&&!b.carrier.material.visible&&!b.carrier.frustumCulled&&b.carrier.layers.mask===owned.layers.mask);
 let busy=false,dead=false;
 function tryOne(offer:Offer|undefined,body:()=>void){
  const stockDraw=()=>{body();return 'stock' as const;};
  if(busy)throw Error('a Maple native draw never re-enters its own wrapper');
  if(dead||!offer||!yes(allow)||!safe(offer)||!yes(offer.assembled)||offer.carrier?.visible||
    r.renderBufferDirect!==base||!sameDescriptor(Object.getOwnPropertyDescriptor(r,'renderBufferDirect'),old))return stockDraw();
  const b=offer,frame=r.info.render.frame;
  let seen=0,drew=false,touched=false,lost=false,restored=false;
  function ownerDraw(this:WebGLRenderer,...args:Parameters<Draw>){
   if(args[4]!==owned)return Reflect.apply(base,this,args);
   seen++;
   const valid=seen===1&&this===r&&r.renderBufferDirect===ownerDraw&&r.info.render.frame===frame+1&&
     args[0]===camera&&args[1]===scene&&args[2]===source&&args[3]===stock&&args[5]===null&&safe(b)&&yes(allow);
   if(!valid){lost=true;return Reflect.apply(base,this,args);}
   const active=r.renderLists.get(scene,0),q=active.opaque.filter(v=>v.object===owned);
   if(q.length!==1||q[0].geometry!==source||q[0].material!==stock||q[0].group!==null||
      active.opaque.some(x=>x.object===b.carrier)||active.transparent.some(x=>x.object===owned||x.object===b.carrier)||
      active.transmissive.some(x=>x.object===owned||x.object===b.carrier)){
    lost=true;return Reflect.apply(base,this,args);
   }
   const calls=r.info.render.calls;touched=true;
   const value=Reflect.apply(base,this,[camera,scene,b.geometry,b.material,owned,null]);
   drew=r.info.render.calls===calls+1;lost||=!drew;return value;
  }
  busy=true;
  const desc={...old,value:ownerDraw};
  try{
   if(!Reflect.defineProperty(r,'renderBufferDirect',desc))return stockDraw();
   if(b.carrier)b.carrier.visible=true;
   try{body();}
   finally{
    if(b.carrier)b.carrier.visible=false;
    const now=Object.getOwnPropertyDescriptor(r,'renderBufferDirect');
    if(now?.value===ownerDraw){
     restored=Reflect.defineProperty(r,'renderBufferDirect',old)&&sameDescriptor(Object.getOwnPropertyDescriptor(r,'renderBufferDirect'),old);
    }
   }
   return restored&&!lost&&r.info.render.frame===frame+1&&safe(b)?drew?'loaned' as const:'not-visible' as const:
    touched?'lost-after-draw' as const:'stock' as const;
  }finally{busy=false;}
 }
 return {tryOne,stop(){dead=true;}};
}

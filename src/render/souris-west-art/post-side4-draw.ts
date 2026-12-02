import {Mesh,Object3D,type BufferGeometry,type Material,type PerspectiveCamera,type Scene,type WebGLRenderer} from 'three';
type Direct=WebGLRenderer['renderBufferDirect'];
type Owner=Mesh<BufferGeometry,Material>;
type Replacement=Readonly<{source:BufferGeometry;art:BufferGeometry;material:Material;carrier:Owner;current:()=>boolean}>;
type ReturnOffer=Readonly<{old:BufferGeometry;incumbent:Material;geometry:BufferGeometry;material:Material;
 carrier:Owner;current:()=>boolean;nativeAtOwnedRow:()=>boolean}>;
type Dispatch=Readonly<{
 renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;owner:Owner;
 sourceMaterial:Material;branch:()=>Replacement|undefined;permit:()=>boolean;
 chooseMaterial?:()=>Material|undefined;
 chooseReturn?:()=>ReturnOffer|undefined;retireReturn?:()=>void
}>;
/** Must be called INSIDE Side4's painter. Never uses the owner before Side4's
 * renderer gate or adds/removes the separate original wall. Preparation and
 * the byte-deep source fence happen once when a replacement is armed. */
export function makePostSide4Draw(o:Dispatch){
 const {renderer:r,scene,camera,owner,sourceMaterial:stockMaterial}=o;
 const base=r.renderBufferDirect;
 const check=<T>(f:()=>T):T|undefined=>{try{return f();}catch{return;}};
 let busy=false,retired=false;
 const topology=(b:Replacement)=>owner.parent===scene&&owner.visible&&owner.geometry===b.source&&owner.material===stockMaterial&&
  owner.onBeforeRender===Object3D.prototype.onBeforeRender&&owner.onAfterRender===Object3D.prototype.onAfterRender&&
  b.art!==b.source&&b.material!==stockMaterial&&b.carrier!==owner&&b.carrier.parent===scene&&b.carrier.geometry===b.art&&
  !b.carrier.material.visible&&!b.carrier.frustumCulled&&b.carrier.layers.mask===owner.layers.mask;
 function paint(body:()=>void){
  const fallback=()=>{body();return 'stock' as const;};
  const attr=Object.getOwnPropertyDescriptor(r,'renderBufferDirect');
  if(busy)throw new Error('reentrant Souris post-Side4 paint');
  if(retired||!check(o.permit)||!attr?.configurable||!Object.hasOwn(attr,'value')||attr.value!==base)return fallback();
  const b=check(o.branch);
  if(!b||!check(b.current)||!topology(b)||b.carrier.visible)return fallback();
  const frame=r.info.render.frame,carrier=b.carrier;
  const request=o.chooseReturn?check(o.chooseReturn):undefined;
  const childTopology=(w:ReturnOffer)=>w.old===b.art&&w.incumbent!==stockMaterial&&w.material!==stockMaterial&&
   w.material!==w.incumbent&&w.material.visible&&!w.material.transparent&&w.geometry!==b.source&&w.geometry!==b.art&&
   w.carrier!==owner&&w.carrier!==carrier&&w.carrier.parent===scene&&w.carrier.geometry===w.geometry&&
   !w.carrier.material.visible&&!w.carrier.frustumCulled&&w.carrier.layers.mask===owner.layers.mask;
  const extra=request&&!request.carrier.visible&&childTopology(request)?request:undefined;
  const sameDescriptor=()=>{
   const q=Object.getOwnPropertyDescriptor(r,'renderBufferDirect');
   return q?.value===partial&&q.configurable===attr.configurable&&q.enumerable===attr.enumerable&&q.writable===attr.writable;
  };
  let called=false,invalid=false,actual=false,restored=false,attempted=false,usedReturn=false,returnLost=false;
  function partial(this:WebGLRenderer,...args:Parameters<Direct>){
   if(args[4]!==owner)return Reflect.apply(base,this,args);
   const valid=!called&&!retired&&this===r&&r.renderBufferDirect===partial&&r.info.render.frame===frame+1&&
    args[0]===camera&&args[1]===scene&&args[2]===b!.source&&args[3]===stockMaterial&&args[5]===null&&
    topology(b!)&&check(o.permit)&&check(o.branch)===b&&check(b!.current);
   called=true;
   if(!valid){invalid=true;return Reflect.apply(base,this,args);}
   const list=r.renderLists.get(scene,0),matches=list.opaque.filter(i=>i.object===owner);
   if(matches.length!==1||matches[0].geometry!==b!.source||matches[0].material!==stockMaterial||matches[0].group!==null||
      list.opaque.some(i=>i.object===carrier)||list.transparent.some(i=>i.object===owner||i.object===carrier)||
      list.transmissive.some(i=>i.object===owner||i.object===carrier)){
    invalid=true;return Reflect.apply(base,this,args);
   }
   const selected=o.chooseMaterial?check(o.chooseMaterial)??b!.material:b!.material;
   const child=extra&&extra.incumbent===selected&&sameDescriptor()&&extra.carrier.visible&&
    childTopology(extra)&&!list.opaque.some(i=>i.object===extra.carrier)&&
    !list.transparent.some(i=>i.object===extra.carrier)&&!list.transmissive.some(i=>i.object===extra.carrier)&&
    check(extra.nativeAtOwnedRow)===true?extra:undefined;
   if(extra?.incumbent===selected&&!child)returnLost=true;
   const draws=r.info.render.calls;
   attempted=true;usedReturn=!!child;
   const out=Reflect.apply(base,this,[args[0],args[1],child?.geometry??b!.art,child?.material??selected,args[4],args[5]]);
   actual=r.info.render.calls===draws+1;
   if(child)returnLost||=!actual;else invalid||=!actual;
   return out;
  }
  busy=true;
  try{
   try{Object.defineProperty(r,'renderBufferDirect',{...attr,value:partial});}catch{return fallback();}
   carrier.visible=true;
   if(extra)extra.carrier.visible=true;
   try{body();}
   catch(e){if(usedReturn)returnLost=true;throw e;}
   finally{
    if(extra)extra.carrier.visible=false;
    carrier.visible=false;
    // Do not overwrite a distinct subsequently installed renderer callback.
    if(sameDescriptor()){Object.defineProperty(r,'renderBufferDirect',attr);restored=true;}
    if(returnLost&&o.retireReturn)check(o.retireReturn);
   }
   if(!restored||invalid||r.info.render.frame!==frame+1||!topology(b)||!check(b.current))return attempted?'lost-after-draw' as const:'stock' as const;
   return actual?'authored' as const:'not-visible' as const;
  }finally{busy=false;}
 }
 return {paint,retire(){retired=true;}};
}

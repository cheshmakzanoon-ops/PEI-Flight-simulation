import type {BufferGeometry,Camera,Material,Mesh,Scene,WebGLRenderer} from 'three';
type Role='R'|'Q';
type Lane='culled'|'refused'|'lent'|'lost-after-loan';
export type ExactRowOffer=Readonly<{role:Role;mesh:Mesh;geometry:BufferGeometry;stock:Material;paint:Material;readOnlyProof:()=>boolean}>;
export type LoanResult=Readonly<{state:'original'|'loaned'|'lost';roles:readonly Role[];details:Partial<Record<Role,Lane>>}>;
type List=ReturnType<WebGLRenderer['renderLists']['get']>;
type Pristine=Readonly<{r:WebGLRenderer;s:Scene;room:List;sort:List['sort'];descriptor:PropertyDescriptor;direct:WebGLRenderer['renderBufferDirect']}>;
const yes=(fn:()=>boolean)=>{try{return fn()===true;}catch{return false;}};
const state=(a:Material)=>[a.visible,a.transparent,a.side,a.opacity,a.alphaHash,a.alphaTest,a.alphaToCoverage,a.polygonOffset,
 a.polygonOffsetFactor,a.polygonOffsetUnits,a.depthWrite,a.depthTest,a.depthFunc,a.colorWrite,a.blending,a.blendEquation,a.blendSrc,a.blendDst,
 a.blendEquationAlpha,a.blendSrcAlpha,a.blendDstAlpha,a.premultipliedAlpha,a.stencilWrite,a.clippingPlanes,a.clipIntersection,a.clipShadows,
 a.forceSinglePass,'wireframe' in a&&a.wireframe,'transmission' in a&&a.transmission];
const same=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
const sameDescriptor=(a:PropertyDescriptor|undefined,b:PropertyDescriptor)=>!!a&&Object.hasOwn(a,'value')&&
 same([a.value,a.configurable,a.enumerable,a.writable],[b.value,b.configurable,b.enumerable,b.writable]);
const valid=(g:ExactRowOffer,cam:Camera)=>g.stock!==g.paint&&g.mesh.geometry===g.geometry&&
 g.mesh.material===g.stock&&g.mesh.visible&&!!g.mesh.parent&&g.mesh.layers.test(cam.layers)&&g.stock.visible&&g.paint.visible&&
 !g.stock.transparent&&!g.paint.transparent&&g.stock.depthWrite&&g.stock.depthTest&&same(state(g.stock),state(g.paint))&&
 !('transmission'in g.stock&&g.stock.transmission)&&!('wireframe'in g.stock&&g.stock.wireframe)&&
 !g.geometry.index&&!g.geometry.getIndirect()&&!g.geometry.groups.length&&g.geometry.drawRange.start===0&&
 g.geometry.drawRange.count===Infinity&&Object.keys(g.geometry.morphAttributes).length===0&&yes(g.readOnlyProof);
const config=(o:object,k:PropertyKey,d:PropertyDescriptor)=>{try{return Reflect.defineProperty(o,k,d);}catch{return false;}};
/** Collect this only at the independently known renderer startup,
 * before any optional sorted-row adapter has entered a frame. */
export function capturePristineOpaqueSort(r:WebGLRenderer,s:Scene):Pristine|undefined{
 const room=r.renderLists.get(s,0),sort=room.sort,old=Object.getOwnPropertyDescriptor(room,'sort');
 if(!old?.configurable||!old.writable||!Object.hasOwn(old,'value')||old.value!==sort||typeof sort!=='function')return;
 return Object.freeze({r,s,room,sort,descriptor:Object.freeze({...old}),direct:r.renderBufferDirect});
}
/** One original sort, one actual paint, same R if Q is
 * merely culled/refused and R is independently admissible. No body replay. */
export function lendOriginalOpaqueRows(r:WebGLRenderer,s:Scene,c:Camera,offers:readonly ExactRowOffer[],
 policy:'all-required'|'independent'|'r-required-for-q',body:()=>void,pristine:Pristine|undefined):LoanResult{
 const room=r.renderLists.get(s,0), key='sort', desc=Object.getOwnPropertyDescriptor(room,key), frame=r.info.render.frame;
 const details:Partial<Record<Role,Lane>>={};
 const original=():LoanResult=>{body();return {state:'original',roles:[],details};};
 for(const g of offers)details[g.role]='refused';
 if(s.overrideMaterial||!pristine||pristine.r!==r||pristine.s!==s||pristine.room!==room||r.renderBufferDirect!==pristine.direct||
  !sameDescriptor(desc,pristine.descriptor)||!offers.length||offers.length>2||new Set(offers.map(x=>x.role)).size!==offers.length||
  new Set(offers.map(x=>x.mesh)).size!==offers.length)return original();
 const offered=offers.filter(o=>valid(o,c));
 if(!offered.length||policy==='all-required'&&offered.length!==offers.length)return original();
 type Row=(typeof room.opaque)[number];
 type Present={row:Row;offer:ExactRowOffer;desc:PropertyDescriptor};
 const borrowed:Present[]=[];
 let nativeSorts=0,restoreOkay=false,failedWrite=false;
 const own=()=>r.renderBufferDirect===pristine.direct&&room[key]===wrapped&&s.overrideMaterial===null&&
  r.info.render.frame===frame+1&&r.renderLists.get(s,0)===room;
 const wrapped:List['sort']=function(this:List,...args){
  Reflect.apply(pristine.sort,this,args);
  if(++nativeSorts!==1||this!==room||!own()||room.transmissive.length!==0)return;
  let candidates=offered.flatMap(offer=>{
   if(!valid(offer,c)||room.transparent.some(x=>x.object===offer.mesh))return [];
   const list=room.opaque.filter(x=>x.object===offer.mesh);if(!list.length){details[offer.role]='culled';return [];}
   if(list.length!==1)return [];
   const [row]=list,desc=Object.getOwnPropertyDescriptor(row,'material');
   if(row.geometry!==offer.geometry||row.material!==offer.stock||row.group!==null||!desc?.writable||
    !Object.hasOwn(desc,'value')||desc.value!==offer.stock)return [];
   return [{row,offer,desc}];
  });
  if(policy==='all-required'&&candidates.length!==offered.length)return;
  if(policy==='r-required-for-q'&&!candidates.some(c=>c.offer.role==='R'))
   candidates=candidates.filter(c=>c.offer.role!=='Q');
  if(!own()||candidates.some(({offer,row,desc})=>!valid(offer,c)||!sameDescriptor(Object.getOwnPropertyDescriptor(row,'material'),desc)))return;
  for(const each of candidates){
   if(!config(each.row,'material',{...each.desc,value:each.offer.paint})){
    failedWrite=true;
    for(const x of borrowed){
     if(sameDescriptor(Object.getOwnPropertyDescriptor(x.row,'material'),{...x.desc,value:x.offer.paint})&&config(x.row,'material',x.desc))
      details[x.offer.role]='refused';
     else details[x.offer.role]='lost-after-loan';
    }
    borrowed.length=0;return;
   }
   borrowed.push(each);details[each.offer.role]='lent';
  }
 };
 if(!config(room,key,{...pristine.descriptor,value:wrapped}))return original();
 try{body();}
 finally{
  let intact=true;
  for(const {row,offer,desc}of borrowed){
   const expected={...desc,value:offer.paint},actual=Object.getOwnPropertyDescriptor(row,'material');
   if(!sameDescriptor(actual,expected)||row.object!==offer.mesh||row.geometry!==offer.geometry||row.group!==null)intact=false;
   // If the exact borrowed value still exists, try to restore its original
   // descriptor even after metadata drift. Never erase a foreign value.
   if(actual?.value===offer.paint&&config(row,'material',desc)&&sameDescriptor(Object.getOwnPropertyDescriptor(row,'material'),desc)){
    if(!intact)details[offer.role]='lost-after-loan';
   }else{intact=false;details[offer.role]='lost-after-loan';}
  }
  if(room[key]===wrapped){
   restoreOkay=config(room,key,pristine.descriptor)&&sameDescriptor(Object.getOwnPropertyDescriptor(room,key),pristine.descriptor)&&intact;
  }
 }
 if(!restoreOkay||failedWrite||nativeSorts!==1||r.renderBufferDirect!==pristine.direct||
   r.info.render.frame!==frame+1||borrowed.some(({offer})=>!valid(offer,c)))return {state:'lost',roles:[],details};
 return {state:borrowed.length?'loaned':'original',roles:borrowed.map(x=>x.offer.role),details};
}

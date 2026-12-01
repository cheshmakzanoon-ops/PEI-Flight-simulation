import type {BufferGeometry,Material,Mesh,PerspectiveCamera,Scene,WebGLRenderer} from 'three';
type Owner={mesh:Mesh<BufferGeometry,Material>;geometry:BufferGeometry;original:Material;detail:Material};
export type SortLoan='original'|'owner-culled'|'one-sorted-slot';
const accepts=(x:()=>boolean)=>{try{return x()===true;}catch{return false;}};
/** Do not wrap renderBufferDirect: the existing four-facade owner uses its
 * exact descriptor as a frame guard. Borrow only this parking sort-row
 * material, with the same original mesh, geometry, layer and draw range. */
export function lendSortedParkingMaterial(r:WebGLRenderer,scene:Scene,cam:PerspectiveCamera,o:Owner,
  permit:()=>boolean,body:()=>void):SortLoan{
 const {mesh,geometry,original,detail}=o,list=r.renderLists.get(scene,0),sort=list.sort,key='sort';
 const d=Object.getOwnPropertyDescriptor(list,key),before=r.info.render.frame,drawBefore=r.renderBufferDirect;
 const good=()=>mesh.geometry===geometry&&mesh.material===original&&mesh.visible&&mesh.layers.test(cam.layers)&&
  geometry.index===null&&!geometry.getIndirect()&&geometry.groups.length===0&&!Object.keys(geometry.morphAttributes).length&&
  geometry.drawRange.start===0&&geometry.drawRange.count===Infinity&&geometry.getAttribute('position')?.count===23268&&
  original.visible&&detail.visible&&original.depthWrite&&detail.depthWrite&&original.depthTest&&detail.depthTest&&
  !original.transparent&&!detail.transparent&&original.side===detail.side&&detail.alphaToCoverage===original.alphaToCoverage;
 if(!d?.configurable||!Object.hasOwn(d,'value')||d.value!==sort||typeof sort!=='function'||!good()||!accepts(permit)){
  body();return 'original';
 }
 type Row=typeof list.opaque[number];
 let row:Row|undefined,passes=0,appeared=false,restored=false;
 const wrapper:typeof sort=function(this:typeof list,...args){
  // This runs the exact current renderer's sort once; sorter/renderer exceptions are never replayed.
  Reflect.apply(sort,this,args);
  if(++passes!==1||this!==list||list.sort!==wrapper||r.info.render.frame!==before+1||!good()||!accepts(permit))return;
  if(list.transmissive.some(t=>t.object===mesh)||list.transparent.some(t=>t.object===mesh)){appeared=true;return;}
  const q=list.opaque.filter(t=>t.object===mesh);
  if(!q.length)return;
  appeared=true;
  const a=q[0];
  if(q.length!==1||a.geometry!==geometry||a.material!==original||a.group!==null||
      Object.getOwnPropertyDescriptor(a,'material')?.writable!==true)return;
  a.material=detail;row=a;
 };
 try{Object.defineProperty(list,key,{...d,value:wrapper});}catch{body();return 'original';}
 try{body();}
 finally{
  if(row?.material===detail)row.material=original;
  if(list.sort===wrapper){Object.defineProperty(list,key,d);restored=true;}
 }
 // This receipt confirms a sorted slot only. Native evidence must show the
 // actual returned K draw together with the independently borrowed Q draw.
 if(!restored||passes!==1||r.info.render.frame!==before+1||r.renderBufferDirect!==drawBefore||!good()||!accepts(permit))return 'original';
 return row?'one-sorted-slot':appeared?'original':'owner-culled';
}

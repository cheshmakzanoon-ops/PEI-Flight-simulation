import * as T from 'three';

type Owner=T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
const fields=[['position',3],['normal',3],['uv',2],['color',3],['topFlag',1],['facadeStyle',1]] as const;
export const DALTON_STOCK_VERTICES=24762,DALTON_HIP_VERTICES=24918;
const ROW_START=9693,STOCK_ROW_END=9966,HIP_ROW_END=10122;

function snapshot(g:T.BufferGeometry,count:number){
 if(g.index!==null||g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||
    Object.keys(g.attributes).length!==fields.length||Object.keys(g.morphAttributes).length||g.getIndirect()!==null)return;
 const pinned=[];
 for(const [name,size] of fields){
  const a=g.getAttribute(name);
  if(!(a instanceof T.BufferAttribute)||a.itemSize!==size||a.normalized||a.count!==count||
    a.version!==(name==='normal'?1:0)||a.array.length!==count*size||
    !(name==='facadeStyle'?a.array instanceof Uint8Array:a.array instanceof Float32Array))return;
  pinned.push({name,a,size,array:a.array,version:a.version,count});
 }
 return pinned;
}

// One-time byte parity of every untouched emitted vertex, not a RAF hash.
export function daltonPeerVertices(stock:T.BufferGeometry,hip:T.BufferGeometry){
 const a=snapshot(stock,DALTON_STOCK_VERTICES),b=snapshot(hip,DALTON_HIP_VERTICES);
 if(!a||!b)return false;
 return a.every(({array,size},k)=>{
  const old=new Uint8Array(array.buffer,array.byteOffset,array.byteLength),next=b[k].array;
  const proposed=new Uint8Array(next.buffer,next.byteOffset,next.byteLength);
  const step=size*array.BYTES_PER_ELEMENT;
  for(let i=0;i<ROW_START*step;i++)if(old[i]!==proposed[i])return false;
  for(let i=STOCK_ROW_END*step,j=HIP_ROW_END*step;i<old.length;i++,j++)if(old[i]!==proposed[j])return false;
  return true;
 });
}

export function prepareDaltonRoofSeat(owner:Owner,hip:Owner,root:T.Scene,registered:()=>T.Object3D|undefined,expectedMaterial:T.ShaderMaterial){
 const stock=owner.geometry,alt=hip.geometry,mat=owner.material;
 if(owner===hip||stock===alt||!daltonPeerVertices(stock,alt)||mat!==expectedMaterial||
    hip.material!==mat||hip.parent!==null||owner.parent!==root||registered()!==owner||
    !hip.position.equals(owner.position)||!hip.quaternion.equals(owner.quaternion)||!hip.scale.equals(owner.scale))return;
 const vertex=mat.vertexShader,fragment=mat.fragmentShader,version=mat.version;
 const pos=owner.position.clone(),rot=owner.quaternion.clone(),scale=owner.scale.clone();
 const before=owner.onBeforeRender,after=owner.onAfterRender;
 const stockSphere=stock.boundingSphere,altSphere=alt.boundingSphere;
 if(!stockSphere||!altSphere)return;
 const sphereA=stockSphere.clone(),sphereB=altSphere.clone();
 const uniforms=mat.uniforms,defines=mat.defines,cache=mat.customProgramCacheKey;
 const materialBefore=mat.onBeforeRender,materialCompile=mat.onBeforeCompile;
 const a=snapshot(stock,DALTON_STOCK_VERTICES)!,b=snapshot(alt,DALTON_HIP_VERTICES)!;
 let active=false,disposed=false,invalid=false;
 const pin=(g:T.BufferGeometry,attrs:typeof a)=>
  !g.index&&g.groups.length===0&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
  !g.getIndirect()&&Object.keys(g.attributes).length===fields.length&&!Object.keys(g.morphAttributes).length&&
  attrs.every(p=>g.getAttribute(p.name)===p.a&&p.a.array===p.array&&p.a.version===p.version&&
   p.a.count===p.count&&p.a.itemSize===p.size&&!p.a.normalized);
 const valid=()=>{
  if(disposed||invalid||registered()!==owner||owner.parent!==root||!owner.visible||owner.material!==mat||
    owner.geometry!==(active?alt:stock)||owner.layers.mask!==1||!owner.matrixAutoUpdate||!owner.matrixWorldAutoUpdate||
    owner.renderOrder!==0||!owner.frustumCulled||owner.castShadow||owner.receiveShadow||
    stock.boundingSphere!==stockSphere||alt.boundingSphere!==altSphere||!stockSphere.equals(sphereA)||!altSphere.equals(sphereB)||
    owner.onBeforeRender!==before||owner.onAfterRender!==after||!owner.position.equals(pos)||
    !owner.quaternion.equals(rot)||!owner.scale.equals(scale)||!mat.visible||mat.version!==version||
    mat.vertexShader!==vertex||mat.fragmentShader!==fragment||mat.onBeforeRender!==materialBefore||mat.onBeforeCompile!==materialCompile||
    mat.transparent||mat.opacity!==1||mat.side!==T.DoubleSide||mat.blending!==T.NormalBlending||
    !mat.depthTest||!mat.depthWrite||!mat.colorWrite||mat.depthFunc!==T.LessEqualDepth||mat.wireframe||
    !mat.toneMapped||mat.alphaHash||mat.premultipliedAlpha||mat.clippingPlanes!==null||mat.clipping||
    mat.uniforms!==uniforms||Object.keys(mat.uniforms).length||mat.defines!==defines||Object.keys(mat.defines??{}).length||mat.customProgramCacheKey!==cache||
    mat.alphaToCoverage||mat.alphaTest!==0||mat.stencilWrite||mat.polygonOffset||!mat.vertexColors||
    !pin(stock,a)||!pin(alt,b))return false;
  return true;
 };
 const release=()=>{
  // Never overwrite an unrelated replacement.
  if(active&&owner.geometry===alt)owner.geometry=stock;
  active=false;
 };
 const invalidate=()=>{release();invalid=true;};
 if(!valid())return;
 stock.addEventListener('dispose',invalidate);mat.addEventListener('dispose',invalidate);alt.addEventListener('dispose',invalidate);
 return {
  owner,
  ready(){return !active&&valid();},
  get active(){return active;},
  begin(wanted:boolean){
   release();
   if(!wanted||!valid())return false;
   // Naturally enrolled by Three's scene traversal, not a cold direct draw.
   owner.geometry=alt;active=true;return true;
  },
  frame(eligible:boolean){
   if(active&&(!eligible||!valid()))release();
  },
  release,
  matchesStockDraw(items:readonly {object:T.Object3D;geometry:T.BufferGeometry|null;material:T.Material;group:unknown}[]){
   if(active||!valid())return false;
   let hits=0;
   for(const i of items)if(i.object===owner){if(i.geometry!==stock||i.material!==mat||i.group!==null)return false;hits++;}
   return hits===1;
  },
  dispose(){
   if(disposed)return;
   release();disposed=true;
   stock.removeEventListener('dispose',invalidate);mat.removeEventListener('dispose',invalidate);alt.removeEventListener('dispose',invalidate);
   alt.dispose();
  }
 };
}

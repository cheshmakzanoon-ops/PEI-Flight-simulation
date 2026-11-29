import * as T from 'three';
import {eastRoofRimWire as q} from './east-roof-rim-wire.generated.ts';
export type EastRimOwner = Readonly<{
 wire:ArrayBuffer;mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>;current:()=>boolean
}>;
const names=['position','uv','color','topFlag','normal','facadeStyle'] as const;
const same=<V>(a:ArrayLike<V>,b:ArrayLike<V>)=>a.length===b.length&&Array.prototype.every.call(a,(v:V,i:number)=>v===b[i]);
const bytes=(a:ArrayBufferView)=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const hash=async(a:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a.slice().buffer)),
 x=>x.toString(16).padStart(2,'0')).join('');
const exactShape=(g:T.BufferGeometry)=>!g.index&&!g.groups.length&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
 names.every(k=>g.getAttribute(k) instanceof T.BufferAttribute)&&Object.keys(g.attributes).length===names.length&&
 !Object.keys(g.morphAttributes).length;
/** Complete six-stream fingerprints of the single raw-corroborated row. The older two-roof packet/preview is unchanged. */
export const eastRim49Pins={"position":"05fa59bb7a8629552c1275246d7455f1adff8e0a521d79f884ecb7fa7ff80979","uv":"22e76b535e9d555b8879d369d4a8db3ea0c4d4a7e44257797261137300c3c3bc","color":"b788964454cfa913b9c1272336fe7b0842fe4fcde116d4f3137289bd5a91cacf","topFlag":"a8ed3c2d62c0ad524bf44995d5a923020eba6ad391eaf9a3ddf5ffa4e4520380","normal":"17ffcd6572db2fa459018f504dccd3257fc43361a60369ac18d1e4450a823792","facadeStyle":"3db24ff5a7d8af977a091e5d9d849d569adb0c324b8d62ecd5ccf1e4fae6b5ae"} as const;
export async function prepareEastRim(src:EastRimOwner,individual?:49){
 if(!globalThis.crypto?.subtle||!src.current())return;
 const {mesh,wire}=src,g=mesh.geometry,mat=mesh.material;
 const table=names.map(k=>g.getAttribute(k)) as T.BufferAttribute[];
 const versions=table.map(a=>a.version),arrays=table.map(a=>a.array);
 const matrix=mesh.matrixWorld.elements.slice(),shader=[mat.vertexShader,mat.fragmentShader] as const;
 const valid=()=>src.current()&&mesh.geometry===g&&mesh.material===mat&&same(mesh.position.toArray(),q.owner)&&
  same(matrix,mesh.matrixWorld.elements)&&mesh.visible&&!mesh.castShadow&&!mesh.receiveShadow&&
  mesh.layers.mask===1&&!mat.transparent&&mat.depthTest&&mat.depthWrite&&mat.colorWrite&&
  mat.vertexShader===shader[0]&&mat.fragmentShader===shader[1]&&exactShape(g)&&
  table.every((a,i)=>a===g.getAttribute(names[i])&&a.version===versions[i]&&a.array===arrays[i]);
 if(!valid()||await hash(new Uint8Array(wire))!==q.sourceWire||!valid())return;
 const [from,to]=individual===49?[3036,3084]:q.oldRows,newVertices=individual===49?12090:q.nextVertices;
 const candidate=new T.BufferGeometry();
 try{
  for(let i=0;i<names.length;i++){
   const k=names[i],prior=table[i],spec=q.lane[k],Ctor=k==='facadeStyle'?Uint8Array:Float32Array;
   if(!(prior.array instanceof Ctor)||prior.normalized||prior.itemSize!==spec.size||prior.count!==q.sourceVertices||
      await hash(bytes(prior.array))!==spec.pin||!valid())throw Error('old geometry '+k);
   const unit=Ctor.BYTES_PER_ELEMENT,srcBytes=bytes(prior.array),
    low=from*unit*spec.size,high=to*unit*spec.size;
   const pair=Uint8Array.from(atob(spec.inserted),c=>c.charCodeAt(0));
   const insertion=individual===49?pair.subarray(198*unit*spec.size):pair;
   if(individual===49&&insertion.byteLength!==150*unit*spec.size)throw Error('single shell');
   const next=new Uint8Array(newVertices*unit*spec.size);
   next.set(srcBytes.subarray(0,low));next.set(insertion,low);next.set(srcBytes.subarray(high),low+insertion.length);
   if(await hash(next)!==(individual===49?eastRim49Pins[k]:spec.newProof)||!valid())throw Error('new geometry '+k);
   candidate.setAttribute(k,new T.BufferAttribute(new Ctor(next.buffer),spec.size));
  }
  candidate.computeBoundingSphere();
  if(!valid()||!candidate.boundingSphere||!Number.isFinite(candidate.boundingSphere.radius))throw Error('expired geometry');
  return {mesh,g,mat,candidate,valid,dispose:()=>candidate.dispose()};
 }catch{candidate.dispose();return;}
}

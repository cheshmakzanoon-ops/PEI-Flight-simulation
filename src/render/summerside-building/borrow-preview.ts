import type {PaintSlot} from '../summerside-block/lender.ts';
import {BROAD as PACK} from './broad-wire.ts';
/** Detached same-scope adapter only. The original emitted roof and other parent
 * rows remain the sole base. No options/route behavior or admission lives here. */
import {BufferGeometry,BufferAttribute,Mesh,ShaderMaterial,Scene,Vector3} from 'three';
import {exactStockWallOmission,type Intake} from './omit-stock-wall.ts';
import {SOURCE_264 as S} from './signed-stock-facade.ts';
type Owner=Parameters<typeof exactStockWallOmission>[0]&{mesh:Mesh<BufferGeometry>;scene:Scene};
const matrixMatches=(m:Mesh,offset:readonly number[])=>{
 const a=m.matrixWorld.elements;
 return a[0]===1&&a[5]===1&&a[10]===1&&a[15]===1&&a[1]===0&&a[2]===0&&a[3]===0&&a[4]===0&&a[6]===0&&a[7]===0&&
  a[8]===0&&a[9]===0&&a[11]===0&&[12,13,14].every((k,i)=>Object.is(a[k],offset[i]));
};
export async function createDetachedFacadeBorrow(owner:Owner,art:Mesh<BufferGeometry,ShaderMaterial>,report:Intake=()=>{}){
 const {mesh,geometry,scene,current}=owner,a=art.geometry,P=a.getAttribute('position'),sphere=geometry.boundingSphere,mat=mesh.material;
 const intact={unattachedArt:!art.parent,authoredOpaque:!art.material.transparent&&art.material.depthWrite,
  exactAuthoredCorners:P instanceof BufferAttribute&&P.count===PACK.positions,stockBounds:!!sphere,originalGeometry:mesh.geometry===geometry,
  liveSceneMesh:mesh.parent===scene&&mesh.visible,origin:matrixMatches(mesh,S.localM)};
 const scope=Object.values(intact).every(Boolean);
 report({kind:'real-current-building-borrow-parent',ok:scope,facts:{...intact,matrix:mesh.matrixWorld.elements.slice(),translation:mesh.position.toArray()}});
 if(!scope||!(P instanceof BufferAttribute)||!sphere)return;
 const v=new Vector3();let over=0;
 for(let i=0;i<P.count;i++)over=Math.max(over,Math.sqrt(sphere.center.distanceToSquared(v.fromBufferAttribute(P,i)))-sphere.radius);
 report({kind:'authored-inside-original-local-culling-sphere',ok:over===0,facts:{over}});
 if(over>0)return;
 const prepared=await exactStockWallOmission(owner,report);
 const valid=!!prepared&&matrixMatches(mesh,S.localM)&&prepared.valid();
 report({kind:'exact-original-use-now',ok:valid});
 if(!valid||!prepared)return;
 const remainder=new BufferGeometry();
 // Keep the existing geometry, VAO, and all attribute objects unchanged.
 // r187 only binds an element buffer when given a non-null index; toggling
 // one original geometry would leave a stale E in its shared stock VAO.
 for(const [name,words] of Object.entries(geometry.attributes))remainder.setAttribute(name,words);
 remainder.setIndex(prepared.index);
 remainder.boundingSphere=sphere.clone();
 remainder.boundingBox=geometry.boundingBox?.clone()??null;
 let disposed=false,busy=false;
 art.position.copy(mesh.position); // Do not recompute the current renderer-owned origin.
 art.visible=false;scene.add(art);
 const draw=(permit:()=>boolean,body:()=>void,attached?:PaintSlot)=>{
  if(disposed||busy||!permit()||!current()||!prepared.valid()||art.parent!==scene||art.visible||
     art.geometry!==a||art.material.transparent||!art.material.depthWrite||mesh.material!==mat||mesh.geometry!==geometry||
     mesh.parent!==scene||!mesh.visible||mesh.layers.mask!==art.layers.mask||!matrixMatches(mesh,S.localM)){
   body();return false;
  }
  busy=true;mesh.geometry=remainder;art.visible=true;
  let restored=false;
  try{
   if(attached)attached({mesh:mesh as import('../summerside-block/lease.ts').NativeMesh,
    remainder,incumbent:art,shape:prepared.shape},body);
   else body();
  }
  finally{
   art.visible=false;
   if(mesh.geometry===remainder){mesh.geometry=geometry;restored=true;}
   busy=false;
  }
  return restored;
 };
 const release=(keepArt:boolean)=>{
  if(disposed||busy)return false;disposed=true;art.visible=false;
  if(mesh.geometry===remainder)mesh.geometry=geometry;
  // Three's WebGLGeometries removes the attributes of a disposed geometry
  // from its global cache. Detach the shared pointers first; still dispose
  // this remainder's unique E and binding states to avoid a leak.
  for(const name of Object.keys(remainder.attributes))remainder.deleteAttribute(name);
  remainder.dispose();
  if(art.parent===scene)scene.remove(art);
  if(!keepArt){a.dispose();art.material.dispose();}
  return true;
 };
 return {draw,dispose:()=>release(false),retainArtAndRelease:()=>release(true),shape:prepared.shape,base:geometry,
  stockMaterial:mat,still:()=>!disposed&&mesh.geometry===geometry&&prepared.valid()};
}

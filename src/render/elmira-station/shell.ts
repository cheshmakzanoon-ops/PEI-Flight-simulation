import * as T from 'three';
import {ELMIRA_PACKET as P}from'./elmira.generated.ts';
import {elmiraFinish,elmiraSha}from'./material.ts';
const keys=['position','uv','color','topFlag','facadeStyle','normal']as const;
const widths=[3,2,3,1,1,3]as const;
const unpack=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const floats=(s:string)=>new Float32Array(unpack(s).buffer);
// Two exact, separately reproduced projection/UV tuples. A one-ULP METRES_PER_LON difference
// moves the tile X by 2.91e-11 m. The 112 differing UV words are all outside this station.
function uvForOrigin(o:readonly number[]){if(o.length!==3||o[1]!==P.tileOrigin[1]||o[2]!==P.tileOrigin[2])return;
 if(o[0]===P.tileOrigin[0])return P.stockHash.uv;
 if(o[0]===88941.43916029067)return 'b7babb0ae6f5e348606ee35d2fe01ce3a80cbbdf9579d95d5558a5b99ed0bc87';}

/** Reject a changed source, renderer layout, stock station or peer array. No geometry changes on refusal. */
export async function elmiraLower(g:T.BufferGeometry,wire:string|undefined,origin:readonly number[]=P.tileOrigin){
 const uvHash=uvForOrigin(origin);if(!uvHash)return;
 if(T.REVISION!=='187'||wire!==P.wire||g.index||g.indirect||g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||Object.keys(g.morphAttributes).length||Object.keys(g.attributes).sort().join(',')!==[...keys].sort().join(','))return;
 for(const [i,k]of keys.entries()){
  const a=g.attributes[k];if(!(a instanceof T.BufferAttribute)||a.count!==P.stockSize||a.itemSize!==widths[i]||a.normalized||!(k==='facadeStyle'?a.array instanceof Uint8Array:a.array instanceof Float32Array))return;
  const buf=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);if(await elmiraSha(buf.slice().buffer)!==(k==='uv'?uvHash:P.stockHash[k]))return;
 }
 const next=new T.BufferGeometry();try{for(const k of keys){
  const a=g.attributes[k]as T.BufferAttribute,src=a.array as Uint8Array|Float32Array,body=k==='facadeStyle'?unpack(P.body[k]):floats(P.body[k]);
  if(body.length!==P.lowerNewVertices*a.itemSize||!body.every(Number.isFinite))throw Error('Bad clipped wall data');
  const s=P.span[0]*a.itemSize,e=P.span[1]*a.itemSize,dst=k==='facadeStyle'?new Uint8Array(src.length-e+s+body.length):new Float32Array(src.length-e+s+body.length);
  dst.set(src.subarray(0,s));dst.set(body,s);dst.set(src.subarray(e),s+body.length);next.setAttribute(k,new T.BufferAttribute(dst,a.itemSize,false));
 }
 next.computeBoundingSphere();return next;
 }catch{next.dispose();return;}
}
/** The 36 measured upper triangles retain the exact local Float32 triples and original world transform.
 * The only added surfaces here are vertical closures of pre-existing discontinuities, after those 108 vertices. */
export function elmiraUpperGeometry(){
 const p=floats(P.upper.position),uv=floats(P.upper.uv),r=unpack(P.upper.role),n=P.upperMeasuredVertices+P.closureVertices;
 if(p.length!==n*3||uv.length!==n*2||r.length!==n||!p.every(Number.isFinite)||!uv.every(Number.isFinite)||r.some((v,i)=>v!==(i<P.upperMeasuredVertices?0:1)))throw Error('Bad station upper packet');
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('elmiraClosure',new T.BufferAttribute(r,1));g.computeVertexNormals();g.computeBoundingSphere();return g;
}
/** Purely visual scoped mesh exchange. Original footprint, terrain and contact code are not inputs or destinations. */
export async function applyElmira(mesh:T.Mesh,wire:string|undefined,active:()=>boolean,signal:AbortSignal){
 if(!active()||!mesh.parent||!mesh.visible||!uvForOrigin(mesh.position.toArray())||mesh.quaternion.x||mesh.quaternion.y||mesh.quaternion.z||mesh.quaternion.w!==1||mesh.scale.toArray().some(v=>v!==1)||Array.isArray(mesh.material))return;
 const stock=mesh.geometry,parent=mesh.parent,baseMaterial=mesh.material;let lower:T.BufferGeometry|undefined,upper:T.BufferGeometry|undefined,finish:Awaited<ReturnType<typeof elmiraFinish>>;
 try{lower=await elmiraLower(stock,wire,mesh.position.toArray());if(!lower||!active())return;upper=elmiraUpperGeometry();finish=await elmiraFinish(signal);if(!finish||!active()||mesh.geometry!==stock||mesh.parent!==parent||mesh.material!==baseMaterial)return;
  const child=new T.Mesh(upper,finish.material);child.name='Elmira passenger station / 2020 roof envelope';child.position.set(P.origin[0]-mesh.position.x,P.origin[1],P.origin[2]-mesh.position.z);
  const g=upper,material=finish;const dispose=()=>{child.removeFromParent();g.dispose();material.retire();};mesh.geometry=lower;mesh.add(child);mesh.userData.elmiraStationRoof2020=true;stock.dispose();lower=upper=undefined;finish=undefined;return dispose;
 }catch{return;}finally{lower?.dispose();upper?.dispose();finish?.retire();}
}

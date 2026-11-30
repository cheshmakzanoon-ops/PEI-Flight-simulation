/** Detached Q733 material bridge. Builds materials only; it never changes any
 * object, BufferGeometry, receiver, draw callback, or scene membership. */
import {BufferAttribute,BufferGeometry,FloatType,FrontSide,Group,Mesh,
 MeshStandardMaterial,REVISION,StaticDrawUsage} from 'three';
import {ISSUED,CPU_GROUP} from './issued.generated.ts';
import {attachTerminalFinish,TERMINAL_FINISH_ID} from './terminal-shader.ts';
import type {Run} from './terminal-profile.ts';
export {ISSUED,CPU_GROUP,attachTerminalFinish,TERMINAL_FINISH_ID};
export type Gain=0|1;
const IDENTITY_PROFILES='word-exact-Q733-stock-CPU-terminal-1';
type TerminalMesh=Mesh<BufferGeometry,MeshStandardMaterial>;
type Source=Readonly<{group:Group;meshes:readonly TerminalMesh[]}>;
const assigned=new WeakSet<Group>(),laneNames=['color','contactRole','normal','position','uv'];
const neutral=()=>new MeshStandardMaterial({roughness:.95,metalness:0,vertexColors:true,side:FrontSide,depthWrite:false});
const compare=(a:ArrayLike<unknown>,b:ArrayLike<unknown>)=>a.length===b.length&&Array.from(a).every((x,i)=>Object.is(x,b[i]));
const plain=(m:object)=>m as Record<string,unknown>;
const ignored=new Set(['uuid','name','userData','_listeners','onBeforeCompile','customProgramCacheKey']);
const fields=(m:MeshStandardMaterial)=>{
 const q=plain(m),keys=Object.keys(q).filter(k=>!ignored.has(k)).sort();
 function values(n:unknown):unknown[]{
  if(n===null||typeof n!=='object')return [n];
  const a=plain(n);
  if(a['isColor']===true)return [a['r'],a['g'],a['b']];
  if(a['isVector2']===true)return [a['x'],a['y']];
  if(a['isEuler']===true)return [(n as {x:number}).x,(n as {y:number}).y,(n as {z:number}).z,(n as {order:string}).order];
  if(n===q['defines']&&Object.getPrototypeOf(n)===Object.prototype){
   const k=Object.keys(n).sort();return k.flatMap(k=>[k,a[k]]);
  }
  // All other expected named Three state here is null; no texture aliases.
  return [n];
 }
 return keys.flatMap(k=>[k,...values(q[k])]);
};
const hold=neutral(),matState=fields(hold);
const stdCompile=hold.onBeforeCompile,stdCache=hold.customProgramCacheKey,stdBefore=hold.onBeforeRender;
hold.dispose();
const wholeMaterial=(m:MeshStandardMaterial)=>m instanceof MeshStandardMaterial&&Object.getPrototypeOf(m)===MeshStandardMaterial.prototype&&
 m.onBeforeRender===stdBefore&&compare(matState,fields(m));
const sameBase=(m:MeshStandardMaterial)=>wholeMaterial(m)&&m.name===''&&
 m.onBeforeCompile===stdCompile&&m.customProgramCacheKey===stdCache;
const sourceGeo=(g:BufferGeometry)=>Object.getPrototypeOf(g)===BufferGeometry.prototype&&!g.index&&!g.groups.length&&
 g.drawRange.start===0&&g.drawRange.count===Infinity&&!g.morphTargetsRelative&&Object.keys(g.morphAttributes).length===0&&
 compare(Object.keys(g.attributes).sort(),laneNames);
const sameDefaultTransform=(x:Group|TerminalMesh)=>{
 return x.rotation.x===0&&x.rotation.y===0&&x.rotation.z===0&&
  x.quaternion.x===0&&x.quaternion.y===0&&x.quaternion.z===0&&x.quaternion.w===1&&
  x.scale.x===1&&x.scale.y===1&&x.scale.z===1&&x.matrixAutoUpdate&&x.matrixWorldAutoUpdate&&
  x.visible&&x.layers.mask===1&&x.renderOrder===0;
};
const frame=(s:Source)=>s.group instanceof Group&&Object.getPrototypeOf(s.group)===Group.prototype&&s.group.children.length===3&&
 Array.isArray(s.meshes)&&s.meshes.length===3&&s.group.name==='Broadway modeled paving-to-ground contacts (not installed)'&&
 compare(s.group.position.toArray(),CPU_GROUP)&&sameDefaultTransform(s.group);
const digest=async(v:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',v)),
 b=>b.toString(16).padStart(2,'0')).join('');
const bytes=(v:Float32Array)=>new Uint8Array(v.buffer,v.byteOffset,v.byteLength);
function geometryLanes(g:BufferGeometry,index:Run){
 if(!sourceGeo(g))return;
 const plan=ISSUED[index],lane=plan.lanes.map(p=>{
  const a=g.getAttribute(p.key);
  if(!(a instanceof BufferAttribute)||!(a.array instanceof Float32Array)||a.normalized||a.count!==plan.vertices||
   a.itemSize!==p.width||a.array.length!==a.count*p.width||a.gpuType!==FloatType||a.usage!==StaticDrawUsage||
   a.updateRanges.length||a.version!==p.version)return;
  const raw=a.array,copy=bytes(raw).slice();
  return {a,raw,copy,p};
 });
 if(!lane.every(a=>a!==undefined))return;
 return lane as NonNullable<typeof lane[number]>[];
}
const completeRole=(g:BufferGeometry,index:Run)=>{
 const r=ISSUED[index],k=g.getAttribute('contactRole'),t=g.getAttribute('uv'),[a,b]=r.profile;
 for(let j=0;j<r.vertices;j++){
  if(k.getX(j)!==+(j>=r.cap)||Math.abs(t.getX(j))>.67501||
   t.getY(j)<a-.00004||t.getY(j)>b+.00004)return false;
 }
 return true;
};
const shadowless=(m:TerminalMesh)=>!m.receiveShadow&&!m.castShadow&&m.frustumCulled;
const sourceMeta=(m:TerminalMesh,i:Run)=>m.userData['sourceWay']===1285029105&&m.userData['disconnected']===true&&
 m.userData['installed']===false&&m.userData['modelOnly']===true&&m.userData['capVertices']===ISSUED[i].cap&&
 Array.isArray(m.userData['sourceStations'])&&compare(m.userData['sourceStations'],ISSUED[i].profile.slice(0,2));
export const TERMINAL_UNIFORMS=Object.freeze({gain:'bwyTerminalFinishGain',profile:'bwyTerminalProfileM',tip:'bwyTerminalTipScale'});
type Art=Readonly<{material:MeshStandardMaterial;uniforms:Readonly<{
  bwyTerminalFinishGain:Readonly<{value:Gain}>;
  bwyTerminalProfileM:Readonly<{value:readonly number[]}>;
  bwyTerminalTipScale:Readonly<{value:readonly number[]}>;
 }>}>;

export async function certifyTerminalFinish(s:Source){
 if(REVISION!=='187'||!globalThis.crypto?.subtle||!s||!frame(s)||s.group.parent!==null||assigned.has(s.group))return;
 const family=[0,1,2] as const;
 const capture=family.map(i=>{
  const m=s.meshes[i],g=m?.geometry,b=m?.material;
  if(!(m instanceof Mesh)||Object.getPrototypeOf(m)!==Mesh.prototype||m.name!=='Broadway modeled dry contact '+(i+1)||
    s.group.children[i]!==m||m.parent!==s.group||m.position.lengthSq()!==0||!sameDefaultTransform(m)||!shadowless(m)||
    !sourceMeta(m,i)||!(g instanceof BufferGeometry)||!g.boundingBox||g.boundingBox.isEmpty()||!g.boundingSphere||
    m.onBeforeRender!==Mesh.prototype.onBeforeRender||m.onAfterRender!==Mesh.prototype.onAfterRender||
    !b||!sameBase(b))return;
  const lanes=geometryLanes(g,i);if(!lanes||!completeRole(g,i))return;
  const box=g.boundingBox,sphere=g.boundingSphere,words=[...box.min.toArray(),...box.max.toArray(),...sphere.center.toArray(),sphere.radius];
  return {i,m,g,b,lanes,box,sphere,words,byGain:new Map<Gain,Art|null>(),art:new Map<MeshStandardMaterial,{
   art:Art;compile:MeshStandardMaterial['onBeforeCompile'];key:MeshStandardMaterial['customProgramCacheKey'];retire:()=>void}>()};
 });
 if(!capture.every(q=>q!==undefined))return;
 const q=capture as NonNullable<typeof capture[number]>[];
 assigned.add(s.group);
 let ended=false,ownerGone=false;
 const drop=()=>{ownerGone=true;};
 const anchors=q.flatMap(({g,b})=>[g,b]);
 for(const {g,b} of q){g.addEventListener('dispose',drop);b.addEventListener('dispose',drop);}
 const strictTuple=(full=false,allowsArt=false)=>{
  if(ended||ownerGone||!frame(s))return false;
  return q.every(({i,m,g,b,lanes,art,box,sphere,words})=>{
   const maybe=art.get(m.material),mat=(m.material===b&&sameBase(b))||
    (allowsArt&&maybe&&wholeMaterial(m.material)&&m.material.onBeforeCompile===maybe.compile&&
     m.material.customProgramCacheKey===maybe.key&&m.material.name===TERMINAL_FINISH_ID);
   return mat&&sameBase(b)&&s.meshes[i]===m&&s.group.children[i]===m&&m.parent===s.group&&m.geometry===g&&
    m.position.lengthSq()===0&&sameDefaultTransform(m)&&shadowless(m)&&sourceMeta(m,i)&&
    m.onBeforeRender===Mesh.prototype.onBeforeRender&&m.onAfterRender===Mesh.prototype.onAfterRender&&
    sourceGeo(g)&&g.boundingBox===box&&g.boundingSphere===sphere&&
    compare([...box.min.toArray(),...box.max.toArray(),...sphere.center.toArray(),sphere.radius],words)&&lanes.every(({a,raw,copy,p})=>
     g.getAttribute(p.key)===a&&a.array===raw&&a.version===p.version&&a.itemSize===p.width&&a.count===ISSUED[i].vertices&&
     !a.normalized&&a.usage===StaticDrawUsage&&a.gpuType===FloatType&&!a.updateRanges.length&&
     raw.byteLength===copy.byteLength&&(!full||bytes(raw).every((v,i)=>v===copy[i])));
  });
 };
 const dispose=()=>{
  if(ended)return;
  ended=true;assigned.delete(s.group);
  // Never dispose or restore (write) an external owner pair.
  for(const p of anchors)p.removeEventListener('dispose',drop);
  for(const a of q){
   const all=[...a.art.entries()];a.art.clear();a.byGain.clear();
   for(const [p,record]of all){p.removeEventListener('dispose',record.retire);p.dispose();}
  }
 };
 try{
  const check=await Promise.all(q.flatMap(q=>q.lanes.map(async ({copy,p})=>(await digest(copy))===p.sha)));
  if(check.some(p=>!p)||s.group.parent!==null||!strictTuple(true)){dispose();return;}
  const make=(run:Run,gain:Gain):Art|undefined=>{
   const a=q[run];if(!a||gain!==0&&gain!==1||!strictTuple(true))return;
   if(a.byGain.has(gain))return a.byGain.get(gain)??undefined;
   const p=neutral();
   const uniforms=Object.freeze({
    bwyTerminalFinishGain:Object.freeze({value:gain}),
    bwyTerminalProfileM:Object.freeze({value:Object.freeze(Array.from(ISSUED[run].profile,Math.fround))}),
    bwyTerminalTipScale:Object.freeze({value:Object.freeze(Array.from(ISSUED[run].tips,Math.fround))}),
   });
   const key=()=>TERMINAL_FINISH_ID,compile:MeshStandardMaterial['onBeforeCompile']=s=>{
    const art=a.art.has(p)&&strictTuple(false,true)&&wholeMaterial(p)&&p.name===TERMINAL_FINISH_ID&&
     p.onBeforeCompile===compile&&p.customProgramCacheKey===key&&attachTerminalFinish(s.vertexShader,s.fragmentShader);
    if(!art)throw Error('Terminal finish lost its exact detached Q733 CPU lease or normalized Three source');
    Object.assign(s.uniforms,uniforms);Object.assign(s,art);
   };
   p.name=TERMINAL_FINISH_ID;p.onBeforeCompile=compile;p.customProgramCacheKey=key;
   const art=Object.freeze({material:p,uniforms});
   const retire=()=>{p.removeEventListener('dispose',retire);a.art.delete(p);a.byGain.set(gain,null);};
   a.art.set(p,{art,compile,key,retire});a.byGain.set(gain,art);p.addEventListener('dispose',retire);
   return art;
  };
  return Object.freeze({
   profile:IDENTITY_PROFILES,sourceOnly:true,material:make,still:(full=true)=>strictTuple(full),
   /** Caller must verify actual selected lane, programmed state and order.
    * Merely holding a created alternate is not a runtime lease. */
   comparisonStill:(full=true)=>strictTuple(full,true),dispose,
  });
 }catch{dispose();return;}
}

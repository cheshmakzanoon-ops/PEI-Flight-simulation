/** The unchanged baseline tower and panes. No terrain, contact or wind changes. */
import * as T from 'three';
import {makeNorthCapeDetachedStudy} from '../../tools/art/north-cape-lighthouse/north-cape-lens-draft.ts';
import {NORTH_CAPE_TERRAIN_SHA as SOURCE} from './north-cape-stream.ts';
import type {NorthCapeLightPrograms} from './north-cape-light-program.ts';
export {northCapeLightPrograms} from './north-cape-light-program.ts';
import {NORTH_CAPE_LIGHT_ANCHOR as A,northCapeLightSeat,type NorthCapeLightWorld} from './north-cape-light-seat.ts';
export {NORTH_CAPE_LIGHT_SITE as NORTH_CAPE_LIGHT_PREVIEW} from '../app/north-cape-light-option.ts';
type Link=(groups:readonly [T.Group,T.Group],signal:AbortSignal)=>Promise<NorthCapeLightPrograms|undefined>;
type Art=ReturnType<typeof makeNorthCapeDetachedStudy>;
type Stage={lease:NonNullable<ReturnType<typeof northCapeLightSeat>>;near:Art;middle:Art;lod:T.LOD;
 signal:AbortController;valid:()=>boolean;linked?:NorthCapeLightPrograms;};
type SceneState='idle'|'waiting'|'ready'|'active'|'held';
const unit=(o:T.Object3D)=>o.matrixAutoUpdate&&o.matrixWorldAutoUpdate&&o.layers.mask===1&&o.renderOrder===0&&
 o.position.lengthSq()===0&&o.quaternion.x===0&&o.quaternion.y===0&&o.quaternion.z===0&&o.quaternion.w===1&&
 o.scale.x===1&&o.scale.y===1&&o.scale.z===1;
function artProbe(a:Art,lod:T.LOD){
 const {exterior,panes,group}=a,hold=[exterior,panes].map(m=>{
  const g=m.geometry,mat=m.material,p=Object.entries(g.attributes).map(([n,v])=>{
   if(!(v instanceof T.BufferAttribute))throw Error('Unrecognized lighthouse attribute');return [n,v,v.array,v.version]as const;
  });
  return ()=>m.parent===group&&m.geometry===g&&m.material===mat&&m.layers.mask===1&&m.renderOrder===0&&
   !m.castShadow&&!m.receiveShadow&&m.onBeforeRender===T.Object3D.prototype.onBeforeRender&&
   m.onAfterRender===T.Object3D.prototype.onAfterRender&&m.position.lengthSq()===0&&m.quaternion.x===0&&m.quaternion.y===0&&m.quaternion.z===0&&
   m.quaternion.w===1&&m.scale.x===1&&m.scale.y===1&&m.scale.z===1&&mat.visible&&mat.depthTest&&mat.colorWrite&&mat.side===T.FrontSide&&
   !mat.alphaToCoverage&&!mat.alphaTest&&mat.blending===T.NormalBlending&&mat.depthFunc===T.LessEqualDepth&&!mat.polygonOffset&&
   g.index===null&&g.indirect===null&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
   g.groups.length===0&&!Object.keys(g.morphAttributes).length&&
   Object.keys(g.attributes).length===p.length&&p.every(([k,x,a,v])=>x===g.getAttribute(k)&&x.array===a&&x.version===v);
 });
 return ()=>group.parent===lod&&unit(group)&&group.children.length===2&&group.children[0]===exterior&&group.children[1]===panes&&
  exterior.material.transparent===false&&exterior.material.depthWrite&&exterior.material.opacity===1&&
  panes.material.transparent&&!panes.material.depthWrite&&panes.material.opacity===.49&&panes.material.transmission===0&&
  hold.every(fn=>fn());
}
export function createNorthCapeLightPreview(scene:T.Scene,w:NorthCapeLightWorld,terrainSHA:string,link:Link){
 const allowed=terrainSHA===SOURCE;
 let phase:SceneState=allowed?'idle':'held';
 let solidDraws=0,paneDraws=0,stage:Stage|undefined;
 const clear=()=>{
  const s=stage;stage=undefined;
  if(s){s.signal.abort();s.lod.removeFromParent();s.lod.clear();s.near.dispose();s.middle.dispose();}
 };
 const freshDispatch=()=>{clear();solidDraws=0;paneDraws=0;phase=allowed?'idle':'held';};
 const hold=()=>{clear();phase='held';};
 const mounted=()=>stage?.lod.parent===scene;
 const matched=()=>{
  try{return !!stage?.linked&&stage.valid()&&stage.lease.still()&&stage.linked.still();}
  catch{return false;}
 };
 function prepare(){
  const lease=northCapeLightSeat(w,scene);if(!lease)return;
  let near:Art|undefined,middle:Art|undefined;
  try{
   near=makeNorthCapeDetachedStudy(true);middle=makeNorthCapeDetachedStudy(false);
   const lod=new T.LOD(),checks=[artProbe(near,lod),artProbe(middle,lod)];
   lod.position.set(A.x,lease.base,A.z);
   const far=new T.Group();
   lod.addLevel(near.group,0).addLevel(middle.group,780,.06).addLevel(far,5200,.05);
   const n=near.group,m=middle.group;
   const s:Stage={lease,near,middle,lod,signal:new AbortController(),valid:()=>
    (lod.parent===null||lod.parent===scene)&&lod.position.x===A.x&&lod.position.y===lease.base&&lod.position.z===A.z&&
    lod.visible&&lod.autoUpdate&&lod.update===T.LOD.prototype.update&&lod.matrixAutoUpdate&&lod.matrixWorldAutoUpdate&&
    lod.layers.mask===1&&lod.renderOrder===0&&lod.scale.x===1&&lod.scale.y===1&&lod.scale.z===1&&
    lod.quaternion.x===0&&lod.quaternion.y===0&&lod.quaternion.z===0&&lod.quaternion.w===1&&
    lod.children.length===3&&lod.children[0]===n&&lod.children[1]===m&&lod.children[2]===far&&!far.children.length&&
    lod.levels.length===3&&lod.levels.every((v,i)=>v.object===lod.children[i]&&v.distance===[0,780,5200][i]&&v.hysteresis===[0,.06,.05][i])&&
    checks.every(f=>f())};
   stage=s;
   // LOD subgroups ordinarily remain children of the LOD. Compile clones
   // of the group shells sharing the exact original materials and attributes only.
   const group=(a:Art)=>{
    const g=new T.Group();g.add(new T.Mesh(a.exterior.geometry,a.exterior.material),new T.Mesh(a.panes.geometry,a.panes.material));return g;
   };
   const groups=[group(near),group(middle)] as const;
   void Promise.resolve().then(()=>s.signal.signal.aborted?undefined:link(groups,s.signal.signal)).then(proof=>{
    if(stage!==s||s.signal.signal.aborted)return;
    if(!proof||!proof.still()||!s.valid()||!s.lease.still()){hold();return;}
    s.linked=proof;phase='ready';
   }).catch(()=>{if(stage===s)hold();});
  }catch{if(stage)hold();else{near?.dispose();middle?.dispose();phase='held';}}
 }
 return {
  freshDispatch,
  get phase(){return phase;},
  get state(){return Object.freeze({phase,mounted:mounted(),y:stage?.lease.base??null,solidDraws,paneDraws,
   minimumCover:stage?.lease.minimumCover??null,exactSeatAvailable:!!stage?.lease.still()});},
  dispatch(wanted:boolean,supported:boolean){
   if(!allowed)return;
   if(!wanted){freshDispatch();return;}
   if(phase==='held')return;
   if(!supported){clear();phase='waiting';return;}
   if(stage&&(!stage.valid()||!stage.lease.still()||(stage.linked&&!matched()))){hold();return;}
   if(!stage){phase='waiting';prepare();}
  },
  begin(wanted:boolean,fromDisplayedTrustedDispatch:boolean,supported:boolean){
   if(wanted&&supported&&fromDisplayedTrustedDispatch&&phase==='ready'&&matched()){phase='active';return;}
   hold();
  },
  update(wantsFlightDraw:boolean,normalFrame:boolean){
   solidDraws=0;paneDraws=0;
   if(phase!=='active')return;
   if(!wantsFlightDraw||!normalFrame||!matched()){hold();return;}
   if(stage!.lod.parent===null)scene.add(stage!.lod);
  },
  /** Immediately inside ordinary submitWorld, never on unrelated renders.
   * No native delegation or counts for a refused art role. All peer calls keep
   * the original argument list and placement in the exact native sort. */
  render(renderer:T.WebGLRenderer,camera:T.Camera,paint:()=>void){
   const s=stage;
   if(phase!=='active'||!s||!mounted()){paint();return;}
   const ready=()=>{try{return !!s.linked&&s.valid()&&s.lease.still()&&s.linked.frame();}catch{return false;}};
   if(!ready()){hold();paint();return;}
   const old=renderer.renderBufferDirect,tones=[s.near.exterior,s.near.panes,s.middle.exterior,s.middle.panes] as const;
   let blocked=false,used=0,drawing=false;
   const proper=(a:Parameters<T.WebGLRenderer['renderBufferDirect']>,i:number)=>{
    try{
     const o=tones[i];
     return stage===s&&renderer.renderBufferDirect===direct&&a[0]===camera&&a[1]===scene&&a[2]===o.geometry&&a[3]===o.material&&
      a[5]===null&&s.lod.getCurrentLevel()===Math.floor(i/2)&&o.parent?.visible===true&&
      !(used&(1<<i))&&s.valid()&&s.lease.still()&&s.linked!.before(direct);
    }catch{return false;}
   };
   const direct:T.WebGLRenderer['renderBufferDirect']=(...a)=>{
    const i=tones.findIndex(o=>o===a[4]);
    if(i<0){old.call(renderer,...a);return;}
    if(blocked||drawing||!proper(a,i)){blocked=true;return;}
    used|=1<<i;drawing=true;
    try{
     old.call(renderer,...a);
     if(i%2)paneDraws++;else solidDraws++;
    }catch(e){blocked=true;throw e;}finally{drawing=false;}
   };
   renderer.renderBufferDirect=direct;
   try{paint();}catch(e){blocked=true;throw e;}finally{
    if(renderer.renderBufferDirect===direct)renderer.renderBufferDirect=old;
    else blocked=true;
    if(blocked&&stage===s)hold();
   }
  },
  dispose:hold,
 };
}

import type {PaintSlot} from '../summerside-block/lender.ts';
import {REVISION} from 'three';
import {firstRoadBracket,type ScopedRoadState} from './first-road-bracket.ts';
import type {BufferGeometry, Mesh, Object3D, PerspectiveCamera, Scene, ShaderMaterial, WebGLRenderer} from 'three';
import {createDetachedFacadeBorrow} from './borrow-preview.ts';
import {cohortBits, frameSettler, ordinaryCohortExpansion} from './dispatch-continuity.ts';
import {modeled264FitStill,prepareModeled264} from './read-wires.ts';
import {SOURCE_264 as S} from './signed-stock-facade.ts';

export type WaterfrontBuildingSource={
 wire:ArrayBuffer;
 mesh:Mesh<BufferGeometry,ShaderMaterial>;
 current:()=>boolean;
 pairedCohortRoots:()=>{wharf?:Object3D;station?:Object3D};
};
type Art=NonNullable<Awaited<ReturnType<typeof prepareModeled264>>>;
type Borrow=NonNullable<Awaited<ReturnType<typeof createDetachedFacadeBorrow>>>;
type FlightScope=()=>boolean;
type Lease={
 source:WaterfrontBuildingSource;
 abort:AbortController;
 art?:Art;
 originalBanks?:Readonly<Record<string,import('three').BufferAttribute|import('three').InterleavedBufferAttribute>>;
 borrow?:Borrow;
 linked?:()=>boolean;
 working:boolean;
 deadline:ReturnType<typeof setTimeout>;
 transitions:number;
};
const safely=(fn:()=>boolean)=>{try{return fn();}catch{return false;}};
const destroyArt=(art:Art)=>{art.geometry.dispose();art.material.dispose();};

/** One optional building-local finish per ordinary Dispatch. Existing road and
 * artwork are independent: this class can never hold or initiate a Start. */
export class SummersideFacade<Flight extends object>{
 private job?:Lease;
 private flight?:Flight;
 private looked=false;
 private readonly frames=frameSettler(3);
 private readonly roadBracket=firstRoadBracket();
 constructor(
  private readonly renderer:WebGLRenderer,private readonly scene:Scene,
  private readonly camera:PerspectiveCamera,
 ){}
 private exactRoots(l:Lease){
  if(!l.borrow)return false;
  const roots=l.source.pairedCohortRoots(),mode=cohortBits(l.borrow.shape.id);
  return mode>=0&&!!roots.wharf===!!(mode&1)&&!!roots.station===!!(mode&2);
 }
 private current(l:Lease){
  return this.job===l&&!l.abort.signal.aborted&&safely(l.source.current);
 }
 private fit(l:Lease){
  if(!l.art||!l.originalBanks||!modeled264FitStill(l.art))return false;
  const live=l.source.mesh.geometry.attributes,keys=Object.keys(l.originalBanks);
  return Object.keys(live).length===keys.length&&keys.every(key=>live[key]===l.originalBanks![key]);
 }
 private valid(l:Lease){
  return this.current(l)&&!!l.borrow?.still()&&l.linked?.()===true&&this.exactRoots(l)&&this.fit(l);
 }
 private close(l:Lease){
  clearTimeout(l.deadline);l.abort.abort();
  if(this.job===l){this.job=undefined;this.flight=undefined;this.frames.clear();}
  if(!l.working)this.dispose(l);
 }
 private dispose(l:Lease){
  l.borrow?.retainArtAndRelease();l.borrow=undefined;
  if(l.art){destroyArt(l.art);l.art=undefined;}
 }
 reset(retry=true){
  if(this.job)this.close(this.job);
  this.looked=!retry;this.frames.clear();this.roadBracket.reset();
 }
 private async borrow(l:Lease){
  const {mesh}=l.source,art=l.art;
  if(!art)return;
  return createDetachedFacadeBorrow({geometry:mesh.geometry,mesh,scene:this.scene,current:l.source.current,
   tile:S.tile,ordinal:S.ordinal,row:S.sourceRow,chunk:S.chunk,matrix:mesh.position.toArray()},art);
 }
 private async link(l:Lease){
  const r=this.renderer,art=l.art,stock=l.source.mesh.material;
  if(!art)return;
  const environment=this.scene.environment,uniforms=stock.uniforms,gl=r.getContext();
  if(REVISION!=='187'||!environment||gl.isContextLost()||art.parent!==this.scene||art.visible)return;
  const path=()=>!gl.isContextLost()&&r.getContext()===gl&&this.scene.environment===environment&&
   l.source.mesh.material===stock&&stock.uniforms===uniforms&&art.material.uniforms===uniforms;
  // Match r187's public compile target and the single actual authored program,
  // but own the cancellable poll. compileAsync itself leaves an unbounded KHR
  // timer even when the route has gone away.
  const mats=r.compile(art,this.camera,this.scene);
  if(mats.size!==1||!mats.has(art.material))return;
  type WebGLProgramRecord={program:WebGLProgram;isReady:()=>boolean};
  const record=()=> (r.properties.get(art.material) as {currentProgram?:WebGLProgramRecord}).currentProgram;
  const original=record(),program=original?.program;
  if(!original||!program||typeof original.isReady!=='function')return;
  const linked=()=>path()&&record()===original;
  const live=()=>linked()&&gl.isProgram(program)&&gl.getProgramParameter(program,gl.LINK_STATUS)===true;
  const deadline=performance.now()+5000;
  for(let tick=0;tick<=313&&performance.now()<deadline;tick++){
   if(!this.current(l)||!linked()||art.parent!==this.scene||art.visible)return;
   if(!original.isReady()){await new Promise<void>(resume=>setTimeout(resume,16));continue;}
   if(!gl.isProgram(program)||gl.getProgramParameter(program,gl.LINK_STATUS)!==true||
    !['projectionMatrix','modelMatrix','viewMatrix'].every(k=>gl.getUniformLocation(program,k)!==null)||
    !['position','normal','color','uv','topFlag','facadeStyle','townWallFit','bUV','bLocal','bLayer','bSpec'].every(k=>gl.getAttribLocation(program,k)>=0))return;
   return live;
  }
 }
 private async prepare(l:Lease,permit:FlightScope){
  let keep=false;
  try{
   const {mesh,wire}=l.source;
   l.originalBanks={...mesh.geometry.attributes};
   l.art=await prepareModeled264(wire,l.abort.signal,mesh.geometry,mesh.material,this.scene.environment,()=>{});
   if(!l.art||!this.current(l)||!safely(permit)||!this.fit(l))return;
   l.borrow=await this.borrow(l);
   if(!l.borrow?.still()||!this.current(l)||!safely(permit))return;
   l.linked=await this.link(l);
   keep=l.linked?.()===true&&this.current(l)&&safely(permit)&&this.fit(l);
   // The cap covers I/O and preparation, not a pilot's time in Dispatch.
   if(keep)clearTimeout(l.deadline);
  }catch{/* Ordinary scenery stays visible for an unsupported or unavailable candidate. */}
  finally{
   l.working=false;
   if(!keep||!this.current(l))this.close(l);
  }
 }
 private async followMountedPeer(l:Lease,old:Borrow,permit:FlightScope){
  let keep=false,candidate:Borrow|undefined;
  try{
   if(!old.retainArtAndRelease())return;
   l.borrow=undefined;
   candidate=await this.borrow(l);
   if(!candidate?.still()||!ordinaryCohortExpansion(old.shape.id,candidate.shape.id)||
    !this.current(l)||!safely(permit)||!l.linked?.()||!this.fit(l))return;
   l.borrow=candidate;candidate=undefined;keep=true;
   clearTimeout(l.deadline);
  }catch{/* An unfamiliar render cohort is not a match. */}
  finally{
   candidate?.retainArtAndRelease();
   l.working=false;
   if(!keep||!this.current(l))this.close(l);
  }
 }
 afterDispatchPaint(owner:()=>WaterfrontBuildingSource|undefined,permit:FlightScope,ordinaryPaint:boolean,roadReady:boolean){
  if(this.flight||!safely(permit)){this.frames.clear();return;}
  const l=this.job;
  if(l){
   if(!this.current(l)){this.close(l);return;}
   const b=l.borrow;
   if(b&&!l.working&&!b.still()){
    const next=l.source.mesh.geometry;
    const oldAttributes=b.base.attributes,newAttributes=next.attributes;
    const sameAttributes=Object.keys(oldAttributes).length===Object.keys(newAttributes).length&&
     Object.keys(oldAttributes).every(key=>oldAttributes[key]===newAttributes[key]);
    if(l.transitions>=2||!l.linked?.()||next===b.base||!sameAttributes||l.source.mesh.material!==b.stockMaterial){this.close(l);return;}
    l.transitions++;l.working=true;this.frames.clear();
    l.deadline=setTimeout(()=>this.close(l),12000);
    void this.followMountedPeer(l,b,permit);
   }
   this.frames.paint(ordinaryPaint&&roadReady&&!l.working&&this.valid(l),l.borrow);
   return;
  }
  if(this.looked)return;
  const source=owner();
  if(!source||!safely(source.current))return;
  this.looked=true;
  const lease:Lease={source,abort:new AbortController(),working:true,transitions:0,
   deadline:setTimeout(()=>{if(!this.flight)this.close(lease);},12000)};
  this.job=lease;void this.prepare(lease,permit);
 }
 blockIntakeOffered(){
  const l=this.job;
  return !!l&&this.frames.ready(this.valid(l),l.borrow);
 }
 blockFlightHost(flight:Flight){
  const l=this.job;
  return this.flight===flight&&!!l&&this.valid(l);
 }
 begin(ordinary:boolean,roadSeatReady:boolean){
  const l=this.job;
  if(!ordinary||!roadSeatReady||!l||!this.frames.ready(this.valid(l),l.borrow)){
   this.reset(false);return;
  }
  clearTimeout(l.deadline);
  return (flight:Flight)=>{
   if(!this.flight&&this.valid(l))this.flight=flight;
   else this.reset(false);
  };
 }
 paint(flight:Flight,host:FlightScope,originalRoad:()=>ScopedRoadState,paint:()=>void,attached?:PaintSlot){
  const l=this.job;
  if(!l||!this.flight){paint();return;}
  if(this.flight!==flight||!this.valid(l)||!safely(host)){
   this.reset(false);paint();return;
  }
  const it=this.roadBracket.paint(originalRoad());
  if(it==='retire'){this.reset(false);paint();return;}
  if(it==='stock'){paint();return;}
  if(!l.borrow!.draw(()=>this.valid(l)&&safely(host)&&originalRoad()==='drawing',paint,attached))this.reset(false);
 }
}

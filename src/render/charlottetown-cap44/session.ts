/** Optional weathered material on one signed original Charlottetown cap. */
import {Group,Mesh,type WebGLRenderer,type Camera} from 'three';
import type {Cap44Owner} from './owner.ts';
import type {resolveCap44} from './owner.ts';
import {olearyLinkPrograms} from '../oleary-railway/program-gate.ts';
import {submitCap44Frame} from './submission.ts';
type Lease=NonNullable<Awaited<ReturnType<typeof resolveCap44>>>;
type Wall=NonNullable<Awaited<ReturnType<typeof import('../charlottetown-wall44/compat.ts')['prepareCapCompatibleWalls']>>>;
type WallPaint=typeof import('../charlottetown-wall44/sorted.ts')['paintWallsWithReleased44'];
type Ready={lease:Lease;camera:Camera;renderer:WebGLRenderer;linked:()=>boolean;wall?:{fit:Wall;linked:()=>boolean;paint:WallPaint}};
export const CAP44_ROUTE='harbour-low';
export const CAP44_P=Object.freeze([1.1885569095611572,0,0,0,0,2.0056896209716797,0,0,0,0,-1.0000004768371582,-1,0,0,-.1600000411272049,0]);
type Permit=()=>boolean;
export class CharlottetownCap44<Flight extends object>{
 private loading?:AbortController;
 private wallPending?:AbortController;
 private ready?:Ready;
 private active?:Ready&{flight:Flight};
 private blocked=false;
 private gen=0;
 wait(permit:Permit,owner:Cap44Owner|undefined,renderer:WebGLRenderer,camera:Camera){
  if(!permit()){this.reset();return;}
  if(this.ready){if(!this.ready.lease.current()||!this.ready.linked())this.reset();return;}
  if(this.blocked||this.loading||this.active||!owner?.alive()||owner.mesh.geometry.getAttribute('position')?.count!==79632)return;
  const ctrl=new AbortController(),gen=++this.gen;
  this.loading=ctrl;
  const valid=()=>!ctrl.signal.aborted&&this.gen===gen&&permit()&&owner.alive();
  void (async()=>{
   const [{resolveCap44},uri]=await Promise.all([import('./owner.ts'),import('./mineral-grey.rgba.gz?url')]);
   if(!valid())return;
   const v=await fetch(uri.default,{signal:ctrl.signal,credentials:'same-origin'});
   if(!v.ok||!valid())return;
   const reported=v.headers.get('content-length');
   if(reported!==null&&reported!=='27953')return;
   const bytes=new Uint8Array(await v.arrayBuffer());
   if(!valid()||bytes.length!==27953)return;
   const art=await resolveCap44(owner,bytes);
   if(!art)return;
   const projected=new Group(),m=new Mesh(art.geometry,art.material);
   m.frustumCulled=false;projected.add(m);
   let keep=false;
   try{
    if(!valid()||!art.current())return;
    const proof=await olearyLinkPrograms(renderer,camera,owner.scene,1,false,16500)(projected,ctrl.signal);
    if(!proof?.()||!valid()||!art.current())return;
    this.ready={lease:art,camera,renderer,linked:proof};keep=true;
    this.prepareWall(this.ready,permit);
   }finally{projected.clear();if(!keep)art.dispose();}
  })().catch(()=>{}).finally(()=>{
   if(this.loading===ctrl){this.loading=undefined;if(!this.ready)this.blocked=true;}
  });
 }
 /** Roof is already independently ready. Never make ordinary Begin wait for
  * the optional walls, and never admit a result that arrives after Begin. */
 private prepareWall(q:Ready,permit:Permit){
  if(this.wallPending||q.wall)return;
  const ctrl=new AbortController(),stamp=this.gen;this.wallPending=ctrl;
  const comp=()=>!ctrl.signal.aborted&&this.gen===stamp&&this.ready===q&&permit()&&q.linked()&&q.lease.current();
  void (async()=>{
   const [lease,view,src]=await Promise.all([import('../charlottetown-wall44/compat.ts'),
    import('../charlottetown-wall44/sorted.ts'),import('../charlottetown-wall44/ctown44-walls.bin.gz?url')]);
   if(!comp())return;
   const r=await fetch(src.default,{signal:ctrl.signal,credentials:'same-origin'});
   if(!r.ok||!comp())return;
   const len=r.headers.get('content-length');
   if(len!==null&&len!=='42963')return;
   const packed=new Uint8Array(await r.arrayBuffer());
   if(!comp()||packed.byteLength!==42963)return;
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',packed)),b=>b.toString(16).padStart(2,'0')).join('');
   if(!comp()||hash!=='b1dee4f1bc9db9aeca01ab03a8c3313c3ff3e3d440011f507fec2b4cf5ed2923')return;
   const raw=new Uint8Array(await new Response(new Response(packed).body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
   if(!comp()||raw.byteLength!==464490)return;
   const fit=await lease.prepareCapCompatibleWalls(q.lease,raw);
   if(!fit)return;
   let success=false;
   const bench=new Group(),unit=new Mesh(fit.geometry,fit.material);
   unit.frustumCulled=false;bench.add(unit);
   try{
    if(!comp()||!fit.ready())return;
    const link=await olearyLinkPrograms(q.renderer,q.camera,q.lease.o.scene,1,false,22000)(bench,ctrl.signal);
    const gl=q.renderer.getContext(),at=()=>((q.renderer.properties.get(fit.material) as {currentProgram?:{program?:WebGLProgram}}).currentProgram?.program);
    const shader=at();
    if(!comp()||!fit.ready()||!link?.()||!shader||gl.isContextLost()||
       !gl.getProgramParameter(shader,gl.LINK_STATUS)||gl.getAttribLocation(shader,'homeFinish')<0||
       gl.getUniformLocation(shader,'cap44Gain')===null||gl.getUniformLocation(shader,'cap44Atlas')===null)return;
    q.wall={fit,linked:()=>link()&&!gl.isContextLost()&&at()===shader,paint:view.paintWallsWithReleased44};success=true;
   }finally{bench.clear();if(!success)fit.dispose();}
  })().catch(()=>{}).finally(()=>{if(this.wallPending===ctrl)this.wallPending=undefined;});
 }
 start(trusted:boolean,permit:Permit){
  const q=this.ready,stamp=this.gen;
  if(!trusted||!permit()||!q?.linked()||!q.lease.exact()){this.reset(true);return;}
  this.wallPending?.abort();this.wallPending=undefined;
  if(q.wall&&(!q.wall.linked()||!q.wall.fit.ready())){q.wall.fit.dispose();q.wall=undefined;}
  this.ready=undefined;
  return (flight:Flight)=>{
   if(this.gen!==stamp||!q.lease.current()){q.wall?.fit.dispose();q.lease.dispose();return;}
   this.active={...q,flight};this.blocked=true;
  };
 }
 draw(flight:Flight,permit:Permit,body:()=>void){
  const item=this.active;
  if(!item){body();return;}
  const permitActive=()=>this.active===item&&item.flight===flight&&permit();
  const current=()=>permitActive()&&item.linked()&&item.lease.current();
  if(!current()){this.reset(true);body();return;}
  const w=item.wall;
  if(w?.linked()&&w.fit.current()){
   const painted=w.paint({renderer:item.renderer,camera:item.camera,fit:w.fit,permit:permitActive,
     releasedLinked:item.linked,candidateLinked:w.linked},body);
   if(!painted){w.fit.dispose();item.wall=undefined;}
   return;
  }
  if(w){w.fit.dispose();item.wall=undefined;}
  const q=item.lease,o=q.o;
  if(!submitCap44Frame({renderer:item.renderer,camera:item.camera,scene:o.scene,mesh:o.mesh,geometry:q.geometry,
      stock:q.stock,art:q.material,live:current,gain:v=>q.set(v)},body))this.reset(true);
 }
 reset(block=false){
  this.gen++;this.loading?.abort();this.loading=undefined;
  this.wallPending?.abort();this.wallPending=undefined;
  this.active?.wall?.fit.dispose();this.ready?.wall?.fit.dispose();
  this.active?.lease.dispose();this.ready?.lease.dispose();this.active=undefined;this.ready=undefined;this.blocked=block;
 }
}

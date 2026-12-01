/** Synchronous, identity-bound native co-owner return tokens.
 * Never measures, issues, queues or replays a GL draw itself. */
import type {BufferGeometry,Camera,Mesh,Scene,WebGLRenderer} from 'three';
type Permit=()=>boolean;
type Role='ground'|'road';
type Owner=Readonly<{mesh:Mesh;geometry:BufferGeometry}>;
export type RoadsidePeers=Readonly<{ground:Owner;road:Owner}>;
type Frame=Readonly<{renderer:WebGLRenderer;camera:Camera;scene:Scene;flight:object;building:Owner;peers:RoadsidePeers;current:Permit}>;
type Peer=Readonly<{current:Permit;after:number;frame:number}>;
export type PeerIssue=Readonly<{renderer:WebGLRenderer;camera:Camera;scene:Scene;flight:object;mesh:Mesh;geometry:BufferGeometry;current:Permit}>;
const safe=(p:Permit)=>{try{return p()===true;}catch{return false;}};
const elements={ground:75264,road:8427};
function expected(role:Role,g:BufferGeometry){
 const n=elements[role];
 const position=g.getAttribute('position');
 return g.drawRange.start===0&&g.drawRange.count===Infinity&&!g.groups.length&&
  (role==='ground'?g.index?.count===n&&position?.count===12769:g.index===null&&position?.count===n);
}
export class RoadsidePaint {
 private readonly source:Frame;
 private readonly plannedFrame:number;
 private active=true;
 private allowed=true;
 private choosing=false;
 private started=new Set<Role>();
 private returned:Partial<Record<Role,Peer>>={};
 constructor(source:Frame){
  this.source=source;
  this.plannedFrame=source.renderer.info.render.frame+1;
  const {ground,road}=source.peers;
  if(new Set([ground.mesh,road.mesh,source.building.mesh]).size!==3||
     !Number.isSafeInteger(this.plannedFrame)||!safe(source.current))this.allowed=false;
 }
 private context(q:PeerIssue){
  const t=this.source;
  return this.active&&this.allowed&&q.renderer===t.renderer&&q.scene===t.scene&&q.camera===t.camera&&q.flight===t.flight&&
   t.renderer.info.render.frame===this.plannedFrame&&safe(t.current);
 }
 /** Called immediately before the real existing substitution. The receipt
  * callback is invoked only after the ordinary native draw has returned. */
 before(role:Role,q:PeerIssue){
  const deny=()=>{this.allowed=false;};
  const target=this.source.peers[role],n=q.renderer.info.render;
  if(!this.context(q)||target.mesh!==q.mesh||target.geometry!==q.geometry||q.mesh.geometry!==q.geometry||
     this.started.has(role)||this.choosing||!expected(role,q.geometry)||
     (role==='ground'?(this.started.has('road')||!!this.returned.road):(!this.returned.ground||!safe(this.returned.ground.current)||
       this.returned.ground.after>n.calls))){deny();return;}
  this.started.add(role);
  const f=n.frame,d=n.calls,t=n.triangles;let spent=false;
  return ()=>{
   if(spent||!this.context(q)||this.returned[role]||
      n.frame!==f||n.calls!==d+1||n.triangles!==t+elements[role]/3||
      target.mesh.geometry!==target.geometry||!safe(q.current)){deny();return;}
   spent=true;this.returned[role]={current:q.current,after:n.calls,frame:f};
  };
 }
 disturb(){this.allowed=false;}
 choose(q:PeerIssue){
  const t=this.source,g=this.returned.ground,r=this.returned.road;
  if(this.choosing||!this.context(q)||!g||!r||g.frame!==this.plannedFrame||r.frame!==g.frame||
     g.after>=r.after||q.renderer.info.render.calls<r.after||
     q.mesh!==t.building.mesh||q.geometry!==t.building.geometry||q.mesh.geometry!==q.geometry||
     !safe(g.current)||!safe(r.current)||!safe(q.current))return false;
  this.choosing=true;return true;
 }
 close(){this.active=this.allowed=false;this.started.clear();this.returned={};}
}

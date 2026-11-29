export {fieldClearance} from './airframe.ts';
import * as THREE from 'three';
import {safeFieldDismiss,approachReady,inFieldBox,local,type FieldPose} from './airframe.ts';
import {fieldHeight} from './height.ts';
import {firstSeam,materializeFieldShape} from './geometry.ts';
import {loadKingsFieldPacket} from './packet.ts';
import {PINS} from './pins.ts';
const V='a71f9476607f8cb5313693f8558281963fdffa6ec6cbc0c8591010505eba9496',F='73cab7e333f8ac218b2f12b826ec06f10fcba6a8ed0ceaa827aa2108ddbbfce0';
const coverPin='e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9';
function ordinaryPaint(mesh:Mesh){
 const m=mesh.material;return m.visible&&m.side===THREE.FrontSide&&!m.transparent&&m.opacity===1&&m.depthTest&&m.depthWrite&&
  m.depthFunc===THREE.LessEqualDepth&&m.colorWrite&&!m.stencilWrite&&!m.polygonOffset&&m.alphaTest===0&&!m.alphaToCoverage&&
  m.blending===THREE.NormalBlending&&!m.wireframe&&!m.clippingPlanes?.length&&!m.clipping&&
  m.onBeforeCompile===THREE.Material.prototype.onBeforeCompile&&m.customProgramCacheKey===THREE.Material.prototype.customProgramCacheKey&&
  mesh.onBeforeRender===THREE.Object3D.prototype.onBeforeRender&&mesh.onAfterRender===THREE.Object3D.prototype.onAfterRender&&
  !mesh.castShadow&&!mesh.receiveShadow&&mesh.renderOrder===0&&mesh.matrixAutoUpdate;
}
const sum=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),a=>a.toString(16).padStart(2,'0')).join('');
type Mesh=THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>;
export interface FieldSource{mesh:Mesh;seam:string}
export interface FieldGround {contains:(x:number,z:number)=>boolean;visual:(x:number,z:number)=>number|undefined;physical:(x:number,z:number,stock:number,land:boolean,runway:boolean)=>number}
type Proof={mesh:Mesh;old:THREE.BufferGeometry;next:THREE.BufferGeometry;still:()=>boolean;ground:FieldGround};
type Phase='cold'|'pending'|'ready'|'stock';
export type FieldDecision='stock'|'measured'|'hold';
/** Arms once, only from a real warmed dispatch action; failed/late data never enter an existing flight. */
export class KingsFieldShoulder{
 private req?:AbortController;private proof?:Proof;private who?:object;private active=false;private held=false;private phase:Phase='cold';
 private published?:FieldGround;private readonly frustum=new THREE.Frustum();private readonly cameraMatrix=new THREE.Matrix4();
 constructor(private readonly source:()=>FieldSource|undefined,private readonly validScene:()=>boolean,
  private readonly install:(g?:FieldGround)=>void,private readonly cover:()=>Promise<string|undefined>,private readonly load=loadKingsFieldPacket){}
 get stage(){return this.phase;}
 get measured(){return this.active&&!this.held;}
 private ground(g?:FieldGround){if(this.published!==g){this.install(g);this.published=g;}}
 private retire(who?:object){this.req?.abort();this.req=undefined;this.ground();this.proof?.next.dispose();this.proof=undefined;this.phase=who?'stock':'cold';this.who=who;this.active=false;this.held=false;}
 dispatch(onsite:boolean,fresh=false){
  if(!onsite||fresh){if(this.phase!=='cold'||this.who)this.retire();}
  if(!onsite||this.phase!=='cold'||!this.validScene())return;
  const source=this.source();if(!source)return;
  const req=new AbortController();this.req=req;this.phase='pending';
  void this.prepare(source,req.signal).then(q=>{
   if(this.req!==req||req.signal.aborted){q?.next.dispose();return;}
   this.proof=q;this.phase=q?'ready':'stock';
  },()=>{if(this.req===req&&!req.signal.aborted)this.phase='stock';});
 }
 /** Bound to freshly spawned identity and action-edge readiness, not a later RAF. */
 begin(who:FieldPose,fromWarmDispatch:boolean,sourceGround:number){
  if(!fromWarmDispatch||this.phase!=='ready'||!this.proof?.still()||!this.validScene()||!approachReady(who,sourceGround)){this.retire(who);return;}
  this.who=who;this.active=true;this.ground(this.proof.ground);
 }
 private fault(a:FieldPose,b=a):FieldDecision{
  const who=this.who;this.retire(who);
  if(!safeFieldDismiss(a,b)){this.held=true;return 'hold';}
  return 'stock';
 }
 before(who:FieldPose,retained:boolean):FieldDecision{
  if(!retained||this.who!==who){if(this.who||this.active||this.held)this.retire();return 'stock';}
  if(this.held)return 'hold';if(!this.active)return 'stock';
  return this.validScene()&&this.proof?.still()?'measured':this.fault(who);
 }
 /** Validate again after World.update, just before paint. A near/low fault must roll back the pending step, not sample from the replacement. */
 after(previous:FieldPose,current:FieldPose):FieldDecision{
  if(this.held)return 'hold';if(!this.active)return 'stock';
  return this.who===current&&this.proof?.still()&&this.validScene()?'measured':this.fault(previous,current);
 }
 rejectFrame(previous:FieldPose,current:FieldPose){return this.fault(previous,current);}
 draw(render:()=>void,renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.PerspectiveCamera):boolean{
  const q=this.proof;if(!q||!this.measured){render();return true;}
  if(!q.still()||!this.validScene()||!scene.visible)return false;
  const owner=q.mesh,prior=owner.onAfterRender;
  this.cameraMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  this.frustum.setFromProjectionMatrix(this.cameraMatrix,camera.coordinateSystem,camera.reversedDepth);
  const expected=!owner.frustumCulled||this.frustum.intersectsObject(owner);
  let submitted=0,bad=false;
  const observed:typeof prior=function(this:Mesh,r,s,c,g,m,group){
   if(this!==owner||r!==renderer||s!==scene||c!==camera||g!==q.next||m!==owner.material||group!==null)bad=true;
   submitted++;prior.call(this,r,s,c,g,m,group);
  };
  owner.onAfterRender=observed;owner.geometry=q.next;
  try{render();}finally{
   if(owner.onAfterRender===observed)owner.onAfterRender=prior;
   if(owner.geometry===q.next)owner.geometry=q.old;
  }
  return !bad&&submitted===(expected?1:0)&&q.still();
 }
 reset(){this.retire();}
 private async prepare(s:FieldSource,signal:AbortSignal):Promise<Proof|undefined>{
  const {mesh,seam}=s;if(seam!==firstSeam)return;
  const m=mesh.material,g=mesh.geometry,oldMat={v:m.vertexShader,f:m.fragmentShader,key:m.customProgramCacheKey,compile:m.onBeforeCompile,version:m.version};
  const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,e=g.index;
  if(!(p instanceof THREE.BufferAttribute)||!(n instanceof THREE.BufferAttribute)||!(u instanceof THREE.BufferAttribute)||!e)return;
  const original=[p,n,u,e],versions=original.map(a=>a.version),arrays=original.map(a=>a.array),parent=mesh.parent;
  const worldPose=mesh.matrixWorld.clone(),org=mesh.position.clone();
  const sameSource=()=>{const a=this.source();return !!a&&ordinaryPaint(mesh)&&a.mesh===mesh&&a.seam===seam&&mesh.parent===parent&&!!parent&&mesh.geometry===g&&mesh.material===m&&mesh.visible&&mesh.layers.mask===1&&mesh.matrixWorld.equals(worldPose)&&mesh.position.equals(org)&&mesh.scale.x===1&&mesh.scale.y===1&&mesh.scale.z===1&&mesh.quaternion.x===0&&mesh.quaternion.y===0&&mesh.quaternion.z===0&&mesh.quaternion.w===1&&
    m.version===oldMat.version&&m.vertexShader===oldMat.v&&m.fragmentShader===oldMat.f&&m.customProgramCacheKey===oldMat.key&&m.onBeforeCompile===oldMat.compile&&
    g.groups.length===0&&!Object.keys(g.morphAttributes).length&&g.drawRange.start===0&&g.drawRange.count===Infinity&&Object.keys(g.attributes).length===3&&g.attributes.position===p&&g.attributes.normal===n&&g.attributes.uv===u&&g.index===e&&original.every((a,i)=>a.version===versions[i]&&a.array===arrays[i]);};
  if(!sameSource())return;
  const [v,f,c]=await Promise.all([sum(m.vertexShader),sum(m.fragmentShader),this.cover()]);if(signal.aborted||v!==V||f!==F||c!==coverPin||!sameSource()||!this.validScene())return;
  const w=await this.load(AbortSignal.any([signal,AbortSignal.timeout(7000)]));if(!w||signal.aborted||!sameSource())return;
  const made=await materializeFieldShape(mesh,w,seam);if(!made)return;
  const next=made.geometry;
  try{
   if(signal.aborted||!sameSource())throw Error('stale source');
   const rows=PINS.rows.map(([x,z])=>{const i=z*113+x;return[p.getX(i),p.getZ(i),p.getX(i+114),p.getZ(i+114),p.getY(i),p.getY(i+1),p.getY(i+114),p.getY(i+113)] as const;});
   const samples=fieldHeight({p:w.p,faces:w.faces,weight:w.weight,old:rows,end:PINS.rows.map((_,i)=>w.rows[4*i+2]+w.rows[4*i+3])});
   if(!samples||samples.maximumBin!==32)throw Error('wrong surface bin');
   const ns=['position','normal','uv'] as const,ng=ns.map(k=>next.getAttribute(k) as THREE.BufferAttribute),ni=next.index!,nvs=ng.map(a=>a.version),nas=ng.map(a=>a.array),iev=ni.version,iea=ni.array;
   const still=()=>sameSource()&&next.index===ni&&ni.array===iea&&ni.version===iev&&next.groups.length===0&&next.drawRange.start===0&&next.drawRange.count===Infinity&&!Object.keys(next.morphAttributes).length&&Object.keys(next.attributes).length===3&&ng.every((a,i)=>next.getAttribute(ns[i])===a&&a.array===nas[i]&&a.version===nvs[i]);
   const ground:FieldGround={contains:inFieldBox,
    visual:(x,z)=>{if(!inFieldBox(x,z))return;const s=samples.sample(...local(x,z));return s&&s.weight>0?s.y:undefined;},
    physical:(x,z,base,land,runway)=>inFieldBox(x,z)?samples.contact(...local(x,z),base,land,runway):base
   };
   if(signal.aborted||!still()||!this.validScene())throw Error('current world changed');
   return {mesh,old:g,next,still,ground};
  }catch{next.dispose();return;}
 }
}

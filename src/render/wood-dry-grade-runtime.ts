import * as T from 'three';
import {reconstructWoodDryDelta} from './wood-dry-delta.ts';
import {triangleHeight} from './wood-dry-triangle-height.ts';
import type {Terrain} from '../sim/terrain.ts';

const V='a71f9476607f8cb5313693f8558281963fdffa6ec6cbc0c8591010505eba9496';
const F='73cab7e333f8ac218b2f12b826ec06f10fcba6a8ed0ceaa827aa2108ddbbfce0';
const P=12769,N=15452;
const A=37_509,B=64_604;
const near=([x,z]:readonly [number,number])=>x>34000&&x<35600&&z>60600&&z<61700;
const CELLS=[[77,90],[77,91],[78,90],[78,91],[79,89],[79,90],[79,91],[80,89],[80,90],[80,91],[81,89],[81,90],[82,89],[82,90],[83,89],[83,90]] as const;
type Mesh=T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
export type WoodDryPublicSource={mesh:Mesh;terrain:Terrain};
export type DryContact={
 visual:(x:number,z:number)=>number|undefined;
 height:(x:number,z:number,sign:number,original:number)=>number;
};
type Verified={g:T.BufferGeometry;stock:T.BufferGeometry;mesh:Mesh;stable:()=>boolean;contact:DryContact};

const hash=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),p=>p.toString(16).padStart(2,'0')).join('');
const v3=(g:T.Object3D)=>[g.position.x,g.position.y,g.position.z,g.rotation.x,g.rotation.y,g.rotation.z,g.scale.x,g.scale.y,g.scale.z,g.layers.mask];

async function boundedPack(url:string,signal:AbortSignal){
 const response=await fetch(url,{signal,credentials:'same-origin'});
 if(!response.ok||!response.body)return;
 const r=response.body.getReader(),parts=new Uint8Array(B);
 let n=0;
 try{
  while(true){
   const {value,done}=await r.read();if(done)break;
   if(!value||n+value.byteLength>B){await r.cancel();return;}
   parts.set(value,n);n+=value.byteLength;
  }
  if(n===A||n===B)return parts.subarray(0,n);
 }finally{r.releaseLock();}
}

function data(g:T.BufferGeometry,name:string,c:number,sz:number){
 const a=g.getAttribute(name);
 return a instanceof T.BufferAttribute&&a.array instanceof Float32Array&&!a.normalized&&a.count===c&&a.itemSize===sz&&a.gpuType===T.FloatType?
  a as T.BufferAttribute&{array:Float32Array<ArrayBuffer>}:undefined;
}
export class WoodDryGradeRuntime {
 private proof?:Verified;
 private abort?:AbortController;
 private made=false;
 private stage:'cold'|'pending'|'ready'|'stock'='cold';
 private who:object|undefined;
 private active=false;
 private held=false;
 constructor(private readonly source:()=>WoodDryPublicSource|undefined,
  private readonly suitable:()=>boolean,private readonly publish:(value?:DryContact)=>void,
  private readonly coverHash:()=>Promise<string|undefined>,private readonly base:string){}
 get dispatchState(){return this.stage;}
 get usesMeasured(){return this.active&&!this.held;}
 private reset(){
  this.abort?.abort();this.abort=undefined;this.made=false;this.held=false;this.active=false;this.publish();
  this.proof?.g.dispose();this.proof=undefined;this.stage='cold';this.who=undefined;
 }
 enterDispatch(relevant:boolean,fresh:boolean){
  if(fresh||!relevant){if(this.stage!=='cold'||this.who)this.reset();}
  if(!relevant||this.made||!this.suitable()||!this.source())return;
  this.made=true;this.stage='pending';
  const req=new AbortController();this.abort=req;
  const promise = this.prepare(req.signal);
  void promise.then(result=>{
   if(this.abort!==req||req.signal.aborted){result?.g.dispose();return;}
   this.stage=result?'ready':'stock';this.proof=result;
  },()=>{if(this.abort===req&&!req.signal.aborted)this.stage='stock';});
 }
 beginFlight(owner:object,fromCheckedDispatch:boolean){
  const q=this.proof;
  if(!fromCheckedDispatch||this.stage!=='ready'||!q?.stable()||!this.suitable()){
   this.reset();this.who=owner;this.stage='stock';return;
  }
  this.held=false;this.who=owner;this.active=true;
 }
 beforeFlight(owner:object,inRoute:boolean,playing:boolean,retained:boolean,x:number,z:number){
  if(!inRoute||!retained){if(this.who||this.active)this.reset();return 'stock' as const;}
  if(!this.who||owner!==this.who){this.reset();return 'stock' as const;}
  if(this.held)return 'hold' as const;
  if(!this.active)return 'stock' as const;
  if(owner!==this.who||!this.suitable()||!this.proof?.stable()){
   if(near([x,z]))return this.freeze();
   this.active=false;this.publish();return 'stock' as const;
  }
  this.publish(this.proof.contact);
  return 'measured' as const;
 }
 private freeze(){
  this.held=true;this.active=false;this.publish();
  return 'hold' as const;
 }
 checkFrame(){
  if(this.held)return false;
  if(!this.active)return true;
  if(this.proof?.stable()&&this.suitable())return true;
  this.freeze();return false;
 }
 draw(draw:()=>void){
  const q=this.proof;
  if(!q||!this.active||this.held){draw();return;}
  // Only the authenticated draw uses the alternate geometry. The tile's
  // normal boundary stitching and streamer always retain the original.
  q.mesh.geometry=q.g;
  try{draw();}finally{q.mesh.geometry=q.stock;}
 }
 dispose(){this.reset();}
 private async prepare(abort:AbortSignal):Promise<Verified|undefined> {
  const a=this.source();if(!a||abort.aborted||!this.suitable()||!crypto.subtle)return;
  const {mesh,terrain}=a,m=mesh.material,g=mesh.geometry,tx=mesh.position.x,tz=mesh.position.z;
  if(g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||!mesh.parent||!mesh.visible||
     Math.fround(tx)!==33511.66796875||mesh.position.y!==0||Math.fround(tz)!==59319.59765625)return;
  const p=data(g,'position',P,3),u=data(g,'uv',P,2),n=data(g,'normal',P,3),e=g.index;
  if(!p||!u||!n||!e||!(e.array instanceof Uint16Array)||e.count!==75264||
     Object.keys(g.attributes).sort().join('/')!=='normal/position/uv')return;
  const tune=[...v3(mesh),p.version,u.version,n.version,e.version,g.drawRange.start,g.drawRange.count,m.version,m.vertexShader,m.fragmentShader];
  const stable=()=>{const b=this.source();return !!b&&b.mesh===mesh&&mesh.geometry===g&&mesh.material===m&&mesh.visible&&
    g.getAttribute('position')===p&&g.getAttribute('uv')===u&&g.getAttribute('normal')===n&&g.index===e&&g.groups.length===0&&
    [...v3(mesh),p.version,u.version,n.version,e.version,g.drawRange.start,g.drawRange.count,m.version,m.vertexShader,m.fragmentShader].every((x,i)=>x===tune[i]);};
  const [v,f,c]=await Promise.all([hash(m.vertexShader),hash(m.fragmentShader),this.coverHash()]);
  if(abort.aborted||v!==V||f!==F||c!=='e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9'||!stable())return;
  const wire=await boundedPack(this.base+'wood-islands/wood-dry-grade.wdp.gz',AbortSignal.any([abort,AbortSignal.timeout(4800)]));
  if(!wire||abort.aborted||!stable())return;
  const pack=await reconstructWoodDryDelta(wire,p.array,e.array as Uint16Array<ArrayBuffer>,()=>!abort.aborted&&stable());
  if(!pack||abort.aborted||!stable())return;
  const sampler=triangleHeight(pack.position,pack.elements,25056,5);
  const orig=p.array;
  const at=(i:number,j:number)=>[(j*113+i)*3,orig[(j*113+i)*3],orig[(j*113+i)*3+2]] as const;
  const chosen=new Set(CELLS.map(([i,j])=>i+':'+j));
  const rim=CELLS.flatMap(([i,j])=>{
   const edge=[[i-1,j,i,j,i,j+1],[i+1,j,i+1,j,i+1,j+1],[i,j-1,i,j,i+1,j],[i,j+1,i,j+1,i+1,j+1]];
   return edge.filter(([i,j])=>!chosen.has(i+':'+j)).map(t=>[...at(t[2],t[3]).slice(1),...at(t[4],t[5]).slice(1)]);
  });
  const xyz=pack.position,uv=new Float32Array(N*2),normal=new Float32Array(N*3);
  uv.set(u.array);normal.set(n.array);
  for(let i=P;i<N;i++){
   const [s,t]=terrain.uv(xyz[i*3]+tx,xyz[i*3+2]+tz);uv[i*2]=s;uv[i*2+1]=t;
   normal[i*3+1]=1;normal[i*3+2]=2.220446049250313e-16;
  }
  const proposal=new T.BufferGeometry();
  proposal.setAttribute('position',new T.BufferAttribute(xyz,3));proposal.setIndex(new T.BufferAttribute(pack.elements,1));
  proposal.setAttribute('uv',new T.BufferAttribute(uv,2));proposal.setAttribute('normal',new T.BufferAttribute(normal,3));proposal.computeBoundingSphere();
  const left=at(0,0),right=at(112,112);
  const visual=(x:number,z:number)=>sampler.height(x-tx,z-tz);
  const height=(x:number,z:number,sign:number,original:number)=>{
   if(sign<3||x<34300||x>35110||z<60880||z>61400)return original;
   const h=visual(x,z);if(h===undefined)return original;
   const X=x-tx,Z=z-tz;
   const i=Math.max(0,Math.min(111,Math.floor((X-left[1])/(right[1]-left[1])*112))),
    j=Math.max(0,Math.min(111,Math.floor((Z-left[2])/(right[2]-left[2])*112)));
   const L=at(i,j),R=at(i+1,j+1),u=(X-L[1])/(R[1]-L[1]),v=(Z-L[2])/(R[2]-L[2]),k=L[0]+1;
   const a=orig[k],b=orig[k+3],c=orig[k+339],d=orig[k+342];
   const legacy=u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
   let q=49;
   for(const [l,t,r,b] of rim){
    const dx=X-Math.min(r,Math.max(l,X)),dz=Z-Math.min(b,Math.max(t,Z));q=Math.min(q,dx*dx+dz*dz);
   }
   const s=Math.sqrt(q)/7;return h+(1-s*s*(3-2*s))*(original-legacy);
  };
  if(!stable()||abort.aborted){proposal.dispose();return;}
  return {g:proposal,stock:g,mesh,stable,contact:{visual,height}};
 }
}

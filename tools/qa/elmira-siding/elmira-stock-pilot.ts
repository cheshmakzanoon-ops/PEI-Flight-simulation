import * as T from 'three';
import {ELMIRA_PACKET as p} from './render/elmira-station/elmira.generated.ts';
type PlaneView={time:number;x:number;y:number;z:number;status:string};
type Observed={mesh:T.Mesh|undefined;mode:string;view:number;site:string;plane:PlaneView;neutral:boolean};
const attr=['position','uv','color','topFlag','facadeStyle','normal'] as const;
const begin=p.span[0],end=begin+9;
const anchor='float mist=1.-exp(-d*.000022);';
const main='void main(){vec4 p=modelMatrix*vec4(position,1.);';
const expectedT=[.18,1.40],lastT=[.36,1.60];
const exact=<Q>(a:ArrayLike<Q>,b:ArrayLike<Q>)=>a.length===b.length&&Array.from(a).every((x,i)=>x===b[i]);
const raw=(a:T.BufferAttribute,lo=0,hi=a.count)=>new Uint8Array(a.array.buffer,a.array.byteOffset+lo*a.itemSize*a.array.BYTES_PER_ELEMENT,(hi-lo)*a.itemSize*a.array.BYTES_PER_ELEMENT);
export function installElmiraStockPilot(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,read:()=>Observed){
 const state:{ready:boolean;error:string|null;frames:any[];trusted:boolean;t:number;type:string;view:number;input:boolean}={ready:false,error:null,frames:[],trusted:false,t:0,type:'',view:0,input:true};
 const test={state};Object.assign(window,{elmiraSelectedWall:test});
 document.addEventListener('click',e=>{if(e.target instanceof Element&&e.target.closest('button#start'))state.trusted=e.isTrusted;},true);
 const original=renderer.render;
 let quiet=false,prepared:{owner:T.Mesh;upper:T.Mesh;geometry:T.BufferGeometry;marked:T.BufferGeometry;base:T.ShaderMaterial;m:T.ShaderMaterial[];}|undefined;
 function prepare(owner:T.Mesh){
  const g=owner.geometry,base=owner.material;
  const upper=owner.children.find(x=>x.name==='Elmira passenger station / 2020 roof envelope');
  if(!(upper instanceof T.Mesh)||!(base instanceof T.ShaderMaterial)||g.index||g.getAttribute('position').count!==16506||g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||
    base.vertexShader.split(main).length!==2||base.fragmentShader.split(anchor).length!==2||
    !base.depthTest||!base.depthWrite||base.transparent||!base.vertexColors||base.alphaToCoverage)throw Error('unsupported current original owner');
  for(const name of attr){
   const a=g.getAttribute(name);
   if(!(a instanceof T.BufferAttribute)||!exact(raw(a,begin,begin+132),Uint8Array.from(atob(p.body[name]),c=>c.charCodeAt(0))))throw Error('changed actual owner '+name);
  }
  const marked=g.clone(),selection=new Uint8Array(16506);selection.fill(1,begin,end);
  marked.setAttribute('elmiraQATrack',new T.BufferAttribute(selection,1));
  const m=[true,false].map(a=>{
   const q=new T.ShaderMaterial().copy(Object.create(base,{uniforms:{value:{}}}));q.uniforms=base.uniforms;
   q.vertexShader='attribute float elmiraQATrack;varying float elmiraQAWall;\n'+q.vertexShader.replace(main,main+'elmiraQAWall=elmiraQATrack;');
   q.fragmentShader='varying float elmiraQAWall;\n'+q.fragmentShader.replace(anchor,'if(elmiraQAWall>.5){gl_FragColor=vec4('+(a?'1.,0.,1.':'0.,1.,0.')+',1.);return;}'+anchor);
   return q;
  });
  // Upload detached attributes/programs through ordinary Three traversal, never touch stock arrays.
  try{owner.geometry=marked;for(const material of m){owner.material=material;original.call(renderer,scene,camera);}}
  finally{owner.geometry=g;owner.material=base;original.call(renderer,scene,camera);}
  prepared={owner,upper,geometry:g,marked,base,m};state.ready=true;
 }
 function capture(obs:Observed){
  const d=prepared!;const {owner,upper,geometry,marked,base,m}=d;
  if(obs.mesh!==owner||owner.geometry!==geometry||owner.material!==base||owner.parent!==scene||upper.parent!==owner)
   throw Error('owner or context changed');
  const gl=renderer.getContext();
  if(renderer.domElement.width!==1080||renderer.domElement.height!==640||renderer.getRenderTarget()!==null||
   !(gl instanceof WebGL2RenderingContext)||gl.getParameter(gl.SAMPLES)!==4)throw Error('original native sample support');
  const direct=renderer.renderBufferDirect;
  function take(id:string,mat?:T.ShaderMaterial){
   const queue:string[]=[];let hits=0,roof=0;
   renderer.renderBufferDirect=function(...args){
    const [c,s,g,x,o]=args;
    if(c!==camera||s!==scene)throw Error('wrong current frame renderer call');
    queue.push(o.uuid+':'+g.uuid+':'+x.uuid);
    if(o===owner){hits++;if(g!==geometry||x!==base)throw Error('wrong current owner');
     if(mat){args[2]=marked;args[3]=mat;}
    }else if(o===upper)roof++;
    return direct.apply(renderer,args);
   };
   try{
    original.call(renderer,scene,camera);
    if(hits!==1||roof!==1)throw Error('actual old owner/roof draw count');
    return {id,queue,calls:renderer.info.render.calls,tris:renderer.info.render.triangles,png:renderer.domElement.toDataURL('image/png')};
   }finally{renderer.renderBufferDirect=direct;}
  }
  const a=geometry.getAttribute('position'),local=[];
  for(let i=begin;i<end;i++)local.push([a.getX(i),a.getY(i),a.getZ(i)]);
  const pos={...obs.plane},view=camera.matrixWorldInverse.toArray(),projection=camera.projectionMatrix.toArray(),world=owner.matrixWorld.toArray();
  const frames=[take('old'),take('A',m[0]),take('B',m[1]),take('restore')];
  if(frames.some(q=>!exact(q.queue,frames[0].queue)||q.calls!==frames[0].calls||q.tris!==frames[0].tris))throw Error('changed ordinary draw order');
  state.frames.push({pos,view,projection,world,local,frames,neutral:obs.neutral,trust:state.trusted,source:{tile:p.tile,ordinal:p.ordinal,first:begin,count:end-begin,samples:4,viewport:[1080,640]}});
 }
 renderer.render=function(s,c){
  const v=original.call(renderer,s,c);
  if(s!==scene||c!==camera||quiet||state.error||state.frames.length===2)return v;
  try{
   const obs=read();if(obs.site!=='elmira-station-low')return v;
   state.t=obs.plane.time;state.type=obs.mode;state.view=obs.view;
   quiet=true;
   if(!prepared&&obs.mode==='dispatch'&&obs.mesh?.userData.elmiraStationRoof2020)prepare(obs.mesh);
   if(obs.mode!=='flight')return v;
   state.input&&=obs.neutral;
   if(!state.input||!state.trusted||obs.view!==0||obs.plane.status!=='flying'||!prepared)throw Error('unqualified natural start');
   const i=state.frames.length;
   if(obs.plane.time>lastT[i])throw Error('missed original observation window '+i);
   if(obs.plane.time>=expectedT[i])capture(obs);
  }catch(e){state.error=String(e);}finally{quiet=false;}
  return v;
 };
}

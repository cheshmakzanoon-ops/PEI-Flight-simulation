import * as T from 'three';
import roster from './road-probe-roster.json';
type Plane={x:number;y:number;z:number;time:number;status:string};
type State={site:string;mode:string;view:number;plane:Plane;roadHash:string|undefined;mesh:T.Mesh|undefined;roadRoot:T.Group|undefined;neutral:boolean};
const SOURCE='72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1';
const TIMES=[18,22];
const same=<V>(a:readonly V[],b:readonly V[])=>a.length===b.length&&a.every((q,i)=>q===b[i]);
export function observeCoreRoad(r:T.WebGLRenderer,s:T.Scene,c:T.PerspectiveCamera,read:()=>State){
 const raw={mode:'',t:0,ready:false,trusted:false,frames:[] as unknown[],fail:null as null|string,owners:[] as unknown[]};
 Object.assign(window,{peiCoreRoadReadback:raw});
 window.addEventListener('click',e=>{if(e.target instanceof Element&&e.target.closest('button#start'))raw.trusted=e.isTrusted;},true);
 const normal=r.render;let occupied=false;
 let saved:{m:T.Mesh;routeGroup:T.Group;base:T.MeshStandardMaterial;g:T.BufferGeometry;gq:T.BufferGeometry;
  modes:T.MeshStandardMaterial[][]}|undefined;
 function ready(m:T.Mesh,routeGroup:T.Group|undefined,pose:Plane){
  if(!(routeGroup instanceof T.Group)||routeGroup.name!=='PEI National Road Network'||m.parent!==routeGroup||routeGroup.parent!==s)
    throw Error('unmatched original road network group');
  const base=m.material,g=m.geometry;
  if(!(base instanceof T.MeshStandardMaterial)||base.customProgramCacheKey()!==roster.sourceMaterial+'|mapped-crossings-v1'
   ||g.index||g.groups.length||g.drawRange.start!==0||g.getAttribute('position').count!==roster.fullVertexCount)throw Error('unmatched stock asphalt tile');
  const p=g.getAttribute('position'),n=g.getAttribute('normal'),rr=g.getAttribute('roadSurface'),old=g.getAttribute('crossingSlot');
  const stockSlots=new Map<number,number>();
  for(let j=0;j<old.count;j++){const v=old.getX(j);if(v)stockSlots.set(v,(stockSlots.get(v)??0)+1);}
  if(stockSlots.size!==roster.stockBefore||Array.from({length:roster.stockBefore},(_,i)=>i+1).some(i=>stockSlots.get(i)!==6))
    throw Error('unexpected existing original paint roles');
  const tags=new Uint8Array(p.count);
  roster.rows.forEach((q,j)=>{
   if(q.position.some((v,k)=>v!==p.array[q.start*3+k])||q.normal.some((v,k)=>v!==n.array[q.start*3+k]))throw Error('original CPU-to-native source position');
   for(let i=0;i<6;i++){
    if(old.getX(q.start+i)!==0||rr.array[2*(q.start+i)+1]!==64||n.getY(q.start+i)<=.6)throw Error('unqualified source role');
    tags[q.start+i]=j+1;
   }
  });
  let gq=g.clone();gq.setAttribute('qaOriginalCrossing',new T.BufferAttribute(tags,1));
  const mode=(i:number,sign:boolean)=>{
   const row=roster.rows[i],q=base.clone(),parent=base.onBeforeCompile;
   q.customProgramCacheKey=()=>base.customProgramCacheKey()+':qa-only-old-registered:'+i+':'+sign;
   q.onBeforeCompile=(z,rr)=>{
    parent.call(base,z,rr);
    const v='#include <begin_vertex>',f='#include <dithering_fragment>';
    if(z.vertexShader.split(v).length!==2||z.fragmentShader.split(f).length!==2)throw Error('exact native shader anchors');
    z.uniforms.qaCrossAxis={value:new T.Vector4(...row.axis)};
    z.uniforms.qaHalf={value:row.halfLength};
    z.vertexShader='attribute float qaOriginalCrossing; flat out float qaMark;varying vec2 qaMetric;uniform vec4 qaCrossAxis;\n'+z.vertexShader.replace(v,v+`
     qaMark=qaOriginalCrossing;
     vec2 qaCoreOffset=position.xz-qaCrossAxis.xy;
     qaMetric=vec2(dot(qaCoreOffset,qaCrossAxis.zw),dot(qaCoreOffset,vec2(-qaCrossAxis.w,qaCrossAxis.z)));
    `);
    z.fragmentShader='flat in float qaMark;varying vec2 qaMetric;uniform float qaHalf;\n'+z.fragmentShader.replace(f,f+`
     if(qaMark==${i+1}.&&abs(qaMetric.x)<=qaHalf&&abs(qaMetric.y)<=1.2){gl_FragColor=vec4(${sign?'1.,0.,1.':'0.,1.,0.'},1.);}
    `);
   };
   return q;
  };
  const modes=roster.rows.map((_,i)=>[mode(i,true),mode(i,false)]);
  try{m.geometry=gq;for(const q of modes.flat()){m.material=q;normal.call(r,s,c);}}
  finally{m.geometry=g;m.material=base;normal.call(r,s,c);}
  const previous=saved;
  raw.owners.push({time:pose.time,owner:m.uuid,geometry:g.uuid,base:base.uuid,program:base.customProgramCacheKey()});
  saved={m,routeGroup,base,g,gq,modes};raw.ready=true;
  if (previous){previous.gq.dispose();for(const material of previous.modes.flat())material.dispose();}

 }
 function capture(q:State){
  const {m,routeGroup,base,g,gq,modes}=saved!;
  if(m!==q.mesh||m.geometry!==g||m.material!==base||q.roadRoot!==routeGroup||m.parent!==routeGroup||routeGroup.parent!==s)throw Error('original painted tile owner changed');
  const gl=r.getContext();
  if(r.getRenderTarget()!==null||gl.getParameter(gl.SAMPLES)!==4||r.domElement.width!==1080||r.domElement.height!==640)throw Error('unsupported original sampling');
  const direct=r.renderBufferDirect;
  const pose={p:c.projectionMatrix.toArray(),v:c.matrixWorldInverse.toArray(),world:m.matrixWorld.toArray(),plane:q.plane};
  const take=(id:string,paint?:T.MeshStandardMaterial)=>{
   let target=0;const queue:string[]=[];r.renderBufferDirect=function(...a){
    const [cam,sc,gg,mm,obj]=a;
    if(cam!==c||sc!==s)throw Error('foreign render');
    queue.push(obj.uuid+':'+gg.uuid+':'+mm.uuid);
    if(obj===m){target++;if(gg!==g||mm!==base||m.parent!==routeGroup||routeGroup.parent!==s)throw Error('wrong typed source draw');if(paint){a[2]=gq;a[3]=paint;}}
    return direct.apply(r,a);
   };
   try{normal.call(r,s,c);if(target!==1)throw Error('wrong draw count');return{id,queue,draws:r.info.render.calls,tris:r.info.render.triangles,png:r.domElement.toDataURL()};}
   finally{r.renderBufferDirect=direct;}
  };
  const frames=[take('old'),...modes.flatMap(([a,b],i)=>[take('A'+i,a),take('B'+i,b)]),take('restore')];
  if(frames.some(x=>!same(x.queue,frames[0].queue)||x.draws!==frames[0].draws||x.tris!==frames[0].tris))throw Error('original queue mismatch');
  raw.frames.push({pose,frames,trust:raw.trusted,north:roster.tile,ownerHistory:raw.owners.slice()});
 }
 r.render=function(scene,camera){
  const value=normal.call(r,scene,camera);
  if(scene!==s||camera!==c||occupied||raw.fail||raw.frames.length>=2)return value;occupied=true;
  try{
   const q=read();if(q.site!=='harbour-low')return value;
   raw.t=q.plane.time;raw.mode=q.mode;
   if(q.roadHash!==SOURCE)return value;
   const m=q.mesh;
   // Real standard streaming can rebuild visible tile 1,5 after Dispatch.
   // Re-certify its original complete source at each new received identity;
   // never pull a tile into view, alter pose or synthesize a replacement.
   if ((q.mode==='dispatch'||q.mode==='flight')&&m&&
       (!saved||saved.m!==m||saved.g!==m.geometry||saved.base!==m.material||saved.routeGroup!==q.roadRoot))ready(m,q.roadRoot,q.plane);

   if(q.mode!=='flight')return value;
   if(!saved||!q.neutral||!raw.trusted||q.view!==0||q.plane.status!=='flying')throw Error('unqualified real Begin');
   const t=TIMES[raw.frames.length];
   if(q.plane.time<t)return value;
   if(q.plane.time>t+.14)throw Error('missed frozen ordinary view');
   capture(q);
  }catch(e){raw.fail=String(e);}finally{occupied=false;}
  return value;
 };
}

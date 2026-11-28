import * as T from 'three';
import type {Flight} from '../sim/flight.ts';
import {project} from '../sim/geo.ts';
type Mesh=T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
type Role='curtain'|'terrain'|'water'|'sky'|'seal';
type Frame={site:string;selected:string;mode:string;view:number;flight:Flight};
const key='wood-islands-harbour',start=project(-62.74180423339354,45.946935219494925);
const bands=[[278,290],[329,341],[641,661]]as const;
const roles=['curtain','terrain','water','sky']as const, all=[...roles,'seal']as const;
const RGB=[new T.Vector3(227/255,34/255,107/255),new T.Vector3(23/255,177/255,237/255)];
const guard=(b:unknown,m:string)=>{if(!b)throw Error(m);};
const b64=(a:Uint8Array)=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.slice(i,i+8192));return btoa(s);};
// Private QA: only existing construction-born product pointers are inspected.
function productInternals(world:object){
 const tile=Reflect.get(world,'byId')?.get('21-21'),layer=Reflect.get(world,'woodSkyUnderlay');
 return {tile,layer,curtain:Reflect.get(world,'woodOldCurtain'),water:Reflect.get(world,'woodOldOcean'),sky:Reflect.get(world,'sky')};
}
export function readProductOwners(world:object):Partial<Record<Role,Mesh>>{
 const a=productInternals(world),stock=(o:unknown)=>o instanceof T.Mesh&&o.material instanceof T.ShaderMaterial?o as Mesh:undefined;
 return {curtain:stock(a.curtain),water:stock(a.water),sky:stock(a.sky),terrain:stock(a.tile?.fine),seal:stock(a.layer?.mesh)};
}
export async function readProductDebug(world:object){
 const a=productInternals(world),own=readProductOwners(world),out:Record<string,unknown>={};
 const hex=async(b:BufferSource)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 for(const [k,m]of Object.entries(own)){
  if(!m){out[k]='absent';continue;}
  const g=m.geometry,material=m.material,attrs:Record<string,unknown>={};
  for(const [name,data]of [['position',g.getAttribute('position')],['uv',g.getAttribute('uv')],['index',g.index]]as const){
   if(data instanceof T.BufferAttribute)attrs[name]={count:data.count,normalized:data.normalized,version:data.version,format:data.array.constructor.name,
    gpu:data.gpuType,item:data.itemSize,digest:await hex(new Uint8Array(data.array.buffer,data.array.byteOffset,data.array.byteLength).slice().buffer)};
  }
  out[k]={name:m.name,parent:!!m.parent,visible:m.visible,order:m.renderOrder,side:material.side,material:material.type,
    mask:m.layers.mask,matrix:m.matrixWorld.elements.map(Math.fround),range:g.drawRange,
    p:attrs,v:await hex(new TextEncoder().encode(material.vertexShader)),f:await hex(new TextEncoder().encode(material.fragmentShader)),uniforms:Object.keys(material.uniforms).sort(),
    keys:Object.entries(material.uniforms).filter(([,u])=>Object.keys(u).sort().join(',')!=='value').map(([k,u])=>[k,Object.keys(u)])};
 }
 return {owners:out,phase:a.layer?.phase,source:a.layer?!!a.layer.source():null,attempted:!!a.layer?.attempted,
  pinned:!!a.layer?.pinned,program:!!a.layer?.program?.(),mesh:!!a.layer?.mesh,terrainLOD:a.tile?.lod,terrainFine:a.tile?.fine?.visible,coarse:a.tile?.coarse?.visible};
}
export function woodCoastOwnership(r:T.WebGLRenderer,world:T.Scene,camera:T.PerspectiveCamera,
    status:()=>Frame,assets:()=>Partial<Record<Role,Mesh>>,phase:()=>string){
 const gl=r.getContext() as WebGL2RenderingContext;
 const valid=()=>T.REVISION==='187'&&r.getRenderTarget()===null&&r.getPixelRatio()===1&&r.domElement.width===1200&&
  r.domElement.height===760&&r.capabilities.logarithmicDepthBuffer&&gl.getParameter(gl.SAMPLES)===4&&
  gl.getParameter(gl.ALPHA_BITS)===8&&gl.getParameter(gl.DEPTH_BITS)===24&&!r.getScissorTest()&&!world.overrideMaterial;
 let armed=false,n=0,refused='';
 type Awaited={query:WebGLQuery;entry:{id:number;samples?:boolean}};
 type Event={payload:Record<string,unknown>;queries:Awaited[];done:boolean};
 const events:Event[]=[];
 // Observe individual ordinary presentation frames as actually submitted.
 // This supplemental trace never renders a substitute or alters returned
 // color; the expensive sample pairs remain confined to the three old gates.
 const trace:{travelM:number;productDraws:number;phase:string;support:string;maxClip?:number[]}[]=[];
 const classify=(o:Mesh|undefined)=>{
  if(!o)return {support:'not-prepared'};
  const p=o.geometry.getAttribute('position');if(!(p instanceof T.BufferAttribute)||p.count!==192)return {support:'unregistered'};
  const fp=(m:T.Matrix4)=>new T.Matrix4().fromArray(m.elements.map(Math.fround));
  const transform=fp(camera.projectionMatrix).multiply(fp(camera.matrixWorldInverse)).multiply(fp(o.matrixWorld));
  const max=[-Infinity,-Infinity,-Infinity,-Infinity,-Infinity];
  for(let i=0;i<p.count;i++){
   const v=new T.Vector4(p.getX(i),p.getY(i),p.getZ(i),1).applyMatrix4(transform);
   [v.x+v.w,v.w-v.x,v.y+v.w,v.w-v.y,v.w].forEach((q,i)=>max[i]=Math.max(max[i],q));
  }
  return {support:max.some(q=>q<-.12)?'certified-offscreen':'potential-visible',maxClip:max};
 };
 const present=(draw:(enabled:boolean)=>void)=>{
  const z=status(),v=z.flight,travelM=Math.hypot(v.x-start.x,v.z-start.z);
  if(z.site!==key||z.mode!=='flight'||z.view!==0||travelM>690||trace.length>=1200){draw(true);return;}
  const patch=assets().seal,pre=r.renderBufferDirect;let submitted=0;
  r.renderBufferDirect=(...args)=>{
   if(!patch||args[4]!==patch)return pre.call(r,...args);
   const fn=gl.drawArrays;gl.drawArrays=(mode,offset,count)=>{
    const prog=gl.getParameter(gl.CURRENT_PROGRAM)as WebGLProgram,loc=gl.getUniformLocation(prog,'woodOldCoastSupportsOnlySky');
    if(mode===gl.TRIANGLES&&offset===0&&count===192&&loc&&gl.getUniform(prog,loc)===1)submitted++;
    else refused='unsupported GL exposure in ordinary continuity capture';
    return fn.call(gl,mode,offset,count);
   };
   try{return pre.call(r,...args);}finally{gl.drawArrays=fn;}
  };
  try{draw(true);}finally{r.renderBufferDirect=pre;}
  trace.push({travelM,productDraws:submitted,phase:phase(),...classify(patch)});
 };

 const resolve=()=>{
  for(const e of events){
   if(e.done||!e.queries.every(x=>gl.getQueryParameter(x.query,gl.QUERY_RESULT_AVAILABLE)))continue;
   for(const x of e.queries){
    x.entry.samples=!!gl.getQueryParameter(x.query,gl.QUERY_RESULT);
    gl.deleteQuery(x.query);
    if(x.entry.samples)refused='actual old blended support in signed sky-underlay aperture';
   }
   e.done=true;
  }
 };
 Reflect.set(window,'__woodCoastProof',{
  continuity:()=>trace,
  status:()=>{resolve();return {armed,ready:valid(),phase:phase(),queued:events.filter(x=>x.done).length,n,refused};},
  take:()=>{resolve();return !refused&&events[0]?.done?events.shift()?.payload:undefined;}
 });
 return (draw:(enabled:boolean)=>void)=>{
  const f=status(),v=f.flight,patch=assets().seal;
  if(assets().curtain&&assets().water&&assets().sky&&f.mode==='dispatch'&&f.site===key&&v.x===start.x&&v.z===start.z&&v.time===0)armed=true;
  if(!armed||n>=bands.length||refused||f.mode!=='flight'||f.site!==key||f.selected!==key||f.view!==0||
     v.status!=='flying'||v.stalled||v.engineOut){present(draw);return;}
  const d=Math.hypot(v.x-start.x,v.z-start.z),[a,b]=bands[n];
  if(d<a){present(draw);return;}
  if(d>b){refused='missed unchanged active flight band';present(draw);return;}
  if(!patch){refused='product has no original constructed seal at qualified band; '+phase();present(draw);return;}
  const prev=r.renderBufferDirect,oldA=gl.drawArrays,oldE=gl.drawElements,oldClear=gl.clear;
  const picked=assets(),owned=new Map<Mesh,Role>();
  // This separate test admits a no-raster control only when the entire
  // actual fixed geometry provably lies beyond a native clip half-plane.
  // Ordinary world matrices are unchanged; the renderer will compute the
  // same standard camera update at the beginning of draw.
  camera.updateMatrixWorld();
  const qpos=patch?.geometry.getAttribute('position');
  const matrix=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const max={left:-Infinity,right:-Infinity,bottom:-Infinity,top:-Infinity,behind:-Infinity};
  if(qpos)for(let i=0;i<qpos.count;i++){
   const v=new T.Vector4(qpos.getX(i),qpos.getY(i),qpos.getZ(i),1).applyMatrix4(matrix);
   max.left=Math.max(max.left,v.w+v.x);max.right=Math.max(max.right,v.w-v.x);
   max.bottom=Math.max(max.bottom,v.w+v.y);max.top=Math.max(max.top,v.w-v.y);
   max.behind=Math.max(max.behind,v.w);
  }
  const clipHidden=!!qpos&&Object.values(max).some(v=>v<-.12);
  const xy=qpos?.array;
  const clipNativeWords=xy?b64(new Uint8Array(xy.buffer,xy.byteOffset,xy.byteLength)):undefined;
  const clipLength=xy?.byteLength;

  if(n===0&&clipHidden){refused='positive clipped out completely';present(draw);return;}

  for(const k of all){const m=picked[k];if(m&&m.parent===world&&(m.visible||k==='seal'))owned.set(m,k);}
  const M=new Map<Role,{original:T.ShaderMaterial,marker:T.ShaderMaterial,color:{value:T.Vector3}}>();
  const images:Record<string,string>={},record:Record<string,unknown>={},data:Record<string,unknown>={},once=new Set<string>(),queries:Awaited[]=[];
  let knownOrder:string|undefined,knownClear:string|undefined;
  const orderReceipt:Record<string,unknown>={},blends:{id:number;samples?:boolean}[]=[];
  const shape=(x:Mesh,role:Role)=>({
   role,name:x.name,count:x.geometry.getAttribute('position')?.count,index:x.geometry.index?.count??null,
   box:x.geometry.boundingSphere?.center.toArray(),radius:x.geometry.boundingSphere?.radius,
  });
  try{
   guard(valid()&&camera.fov===53&&camera.zoom===1&&camera.near===.08,'native viewport drift');
   guard(owned.size===new Set(owned.keys()).size&&owned.size>=3,'missing exact resident owner scene');
   if(n<2)guard(owned.size===5&&picked.seal===patch&&patch?.renderOrder===-9&&!patch?.material.depthWrite&&!patch?.material.depthTest,'no complete stock and local underlay receivers');
   for(const [o,k] of owned){
    const old=o.material,m=new T.ShaderMaterial(),anchor='#include <colorspace_fragment>';
    guard(old instanceof T.ShaderMaterial&&old.fragmentShader.split(anchor).length===2&&!old.transparent,'unexpected linked opaque source '+k);
    m.copy(Object.create(old,{uniforms:{value:Object.create(null)}}));
    const color={value:new T.Vector3()};
    m.uniforms={...old.uniforms,qaBiRoleRGB:color};
    m.fragmentShader='uniform vec3 qaBiRoleRGB;\n'+old.fragmentShader.replace(anchor,anchor+`
     if(${k==='seal'?'true':'gl_FragCoord.x<272.&&gl_FragCoord.y<228.'})
       gl_FragColor.rgb=qaBiRoleRGB;`);
    M.set(k,{original:old,marker:m,color});
   }
   const before=[v.x,v.y,v.z,v.time,v.heading,v.bank,v.pitch],labels=['original',...roles.flatMap(k=>[k+'A',k+'B']),'seat',...roles.flatMap(k=>['in-'+k+'A','in-'+k+'B']),
    'sealA','sealB','seatRepeat','restore'];
   for(const k of labels){
    const isSeat=k==='seat'||k==='seatRepeat'||k.startsWith('in-')||k.startsWith('seal');
    guard(!patch.visible,'product scene leak at arm entry');
    const selected=(k.startsWith('in-')?k.slice(3,-1):k.slice(0,-1)) as Role,pair=k.endsWith('A')?0:1;
    const hits:Record<string,number>={},rd:Record<string,unknown>={};
    const oldOrder:unknown[]=[],actual:unknown[]=[],clear:unknown[]=[];
    gl.clear=(mask)=>{clear.push([actual.length?1:0,mask]);oldClear.call(gl,mask);};
    r.renderBufferDirect=(...arg)=>{
     const o=arg[4]as Mesh,role=owned.get(o);
     actual.push(role??o.id);
     if(role!=='seal')oldOrder.push([o.id,arg[2].id,arg[3].uuid,arg[5]?.start??null,arg[5]?.count??null]);
     if(!role){
      const m=arg[3];
      if(k!=='seat'||n>=2||clipHidden||(!m.transparent&&m.blending===T.NormalBlending))return prev.call(r,...arg);
      guard(!(o instanceof T.BatchedMesh),'unclassified multi-draw');
      const aa=gl.drawArrays,ee=gl.drawElements,ai=gl.drawArraysInstanced,ei=gl.drawElementsInstanced;
      const checkBlend=(fn:()=>void)=>{
       if(!gl.isEnabled(gl.BLEND)){fn();return;}
       const target=gl.ANY_SAMPLES_PASSED,sc=gl.getParameter(gl.SCISSOR_BOX)as Int32Array;
       const colors=gl.getParameter(gl.COLOR_WRITEMASK)as boolean[],d=!!gl.getParameter(gl.DEPTH_WRITEMASK);
       guard(!gl.isEnabled(gl.SCISSOR_TEST)&&!gl.isEnabled(gl.STENCIL_TEST)&&gl.getQuery(target,gl.CURRENT_QUERY)===null&&queries.length<60,
        'unsupported local blended visibility query');
       const query=gl.createQuery();guard(query,'no query capacity');
       gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,272,228);
       gl.colorMask(false,false,false,false);gl.depthMask(false);
       gl.beginQuery(target,query!);
       try{fn();}finally{
        gl.endQuery(target);gl.colorMask(colors[0],colors[1],colors[2],colors[3]);gl.depthMask(d);
        gl.scissor(sc[0],sc[1],sc[2],sc[3]);gl.disable(gl.SCISSOR_TEST);
       }
       const entry={id:o.id};blends.push(entry);queries.push({entry,query:query!});fn();
      };
      gl.drawArrays=(...q)=>checkBlend(()=>aa.call(gl,...q));gl.drawElements=(...q)=>checkBlend(()=>ee.call(gl,...q));
      gl.drawArraysInstanced=(...q)=>checkBlend(()=>ai.call(gl,...q));gl.drawElementsInstanced=(...q)=>checkBlend(()=>ei.call(gl,...q));
      try{return prev.call(r,...arg);}
      finally{gl.drawArrays=aa;gl.drawElements=ee;gl.drawArraysInstanced=ai;gl.drawElementsInstanced=ei;}
     }
     const m=M.get(role)!;
     guard(arg[0]===camera&&arg[1]===world&&arg[2]===o.geometry&&arg[3]===m.original&&arg[5]===null,'recognized old owner not ordinarily submitted');
     const g=o.geometry,p=g.getAttribute('position');
     const isProbe=selected===role&&n<2;
     if(isProbe)m.color.value.copy(RGB[pair]);
     const receive=()=>{
      hits[role]=(hits[role]??0)+1;
      if(role==='seal')guard(!gl.isEnabled(gl.BLEND)&&!gl.isEnabled(gl.DEPTH_TEST)&&!gl.getParameter(gl.DEPTH_WRITEMASK)&&
       (gl.getParameter(gl.COLOR_WRITEMASK)as boolean[]).every(Boolean),'underlay not exact opaque overlay after sky');

      const program=gl.getParameter(gl.CURRENT_PROGRAM)as WebGLProgram;
      const uniforms:Record<string,number[]>={};
      for(const a of ['modelMatrix','viewMatrix','projectionMatrix']){
       const h=gl.getUniformLocation(program,a);
       if(h)uniforms[a]=Array.from(gl.getUniform(program,h)as Float32Array);
      }
      if(isProbe){
       const h=gl.getUniformLocation(program,'qaBiRoleRGB');
       guard(h,'marker uniform not linked '+role);
       const a=gl.getUniform(program,h!)as Float32Array,v=RGB[pair];
       guard(a[0]===Math.fround(v.x)&&a[1]===Math.fround(v.y)&&a[2]===Math.fround(v.z),'marker uniform is not executed '+role);
      }
      const shaders=(gl.getAttachedShaders(program)??[]).map(s=>[gl.getShaderParameter(s,gl.SHADER_TYPE),gl.getShaderSource(s)]);
      guard(shaders.length===2,'link stages missing');
      const liveGate=role==='seal'?gl.getUniformLocation(program,'woodOldCoastSupportsOnlySky'):null;
      if(role==='seal')guard(liveGate&&gl.getUniform(program,liveGate)===1,'exact selected product slot missing its live linked gate');
      const assertedSource=role==='seal'&&!isProbe?shaders.some(([stage,source])=>stage===gl.FRAGMENT_SHADER&&typeof source==='string'&&source.includes(m.original.fragmentShader.substring(0,36))):undefined;
      if(role==='seal'&&!isProbe)guard(assertedSource,'unexpected original V2 fragment structure');
      rd[role]={...shape(o,role),uniforms,shaders,actualProductGate:role==='seal'?1:null};
      if((k==='original'||k==='seat'&&role==='seal')&&!once.has(role)){
       const at=gl.getAttribLocation(program,'position');
       if(at>=0&&role!=='sky'){
        const fmt=(loc:number,size:number)=>[
         gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_ENABLED)===true,
         gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_TYPE)===gl.FLOAT,
         gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_NORMALIZED)===false,
         gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_SIZE)===size,
         gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_STRIDE)===4*size,
         gl.getVertexAttribOffset(loc,gl.VERTEX_ATTRIB_ARRAY_POINTER)===0,
         gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_DIVISOR)===0,
        ].every(Boolean);
        guard(fmt(at,3),'position is not native Float32x3 at stride 12 / offset 0 / divisor 0 '+role);
        const handle=gl.getVertexAttrib(at,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);
        const backup=gl.getParameter(gl.COPY_READ_BUFFER_BINDING);
        guard(gl.isBuffer(handle),'missing true stock position '+role);
        try{
         gl.bindBuffer(gl.COPY_READ_BUFFER,handle);
         const exp=new Uint8Array(p.array.buffer,p.array.byteOffset,p.array.byteLength),got=new Uint8Array(exp.length);
         gl.getBufferSubData(gl.COPY_READ_BUFFER,0,got);
         guard(got.every((e,i)=>e===exp[i]),'stock owned GPU position words differ '+role);
         data[role]={data:b64(got),bytes:got.length};
         const i=g.index;
         if(i){
          const ebo=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING);guard(gl.isBuffer(ebo),'missing actual old element buffer '+role);
          gl.bindBuffer(gl.COPY_READ_BUFFER,ebo);
          const ix=new Uint8Array(i.array.buffer,i.array.byteOffset,i.array.byteLength),ew=new Uint8Array(ix.length);
          gl.getBufferSubData(gl.COPY_READ_BUFFER,0,ew);
          guard(ew.every((x,k)=>x===ix[k]),'old EBO bytes changed '+role);
          data[role+'-index']={data:b64(ew),bytes:ew.length};
         }
         if(role==='curtain'&&gl.getAttribLocation(program,'uv')>=0){
          const uv=g.getAttribute('uv'),loc=gl.getAttribLocation(program,'uv'),h=gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);
          guard(gl.isBuffer(h)&&fmt(loc,2),'curtain active UV format changed');gl.bindBuffer(gl.COPY_READ_BUFFER,h);
          const x=new Uint8Array(uv.array.buffer,uv.array.byteOffset,uv.array.byteLength),v=new Uint8Array(x.length);
          gl.getBufferSubData(gl.COPY_READ_BUFFER,0,v);guard(v.every((a,k)=>a===x[k]),'old curtain UV bytes changed');
          data['curtain-uv']={data:b64(v),bytes:v.length};
         }
        }finally{gl.bindBuffer(gl.COPY_READ_BUFFER,backup);}
       }
       once.add(role);
      }
     };
     const count=()=>Math.min(p.count,g.drawRange.count);
     gl.drawArrays=(mode,start,count0)=>{guard(mode===gl.TRIANGLES&&start===0&&count0===count(),'stock curtain array range');receive();oldA.call(gl,mode,start,count0);};
     gl.drawElements=(mode,num,type,off)=>{guard(mode===gl.TRIANGLES&&type===gl.UNSIGNED_SHORT&&off===0&&num===g.index?.count,'stock original EBO range');receive();oldE.call(gl,mode,num,type,off);};
     try{return prev.call(r,arg[0],arg[1],g,isProbe?m.marker:m.original,o,arg[5]);}
     finally{gl.drawArrays=oldA;gl.drawElements=oldE;}
    };
    try{draw(isSeat);}finally{r.renderBufferDirect=prev;gl.drawArrays=oldA;gl.drawElements=oldE;gl.clear=oldClear;}
    const order=JSON.stringify(oldOrder),clr=JSON.stringify(clear);
    if(knownOrder===undefined){knownOrder=order;knownClear=clr;}
    else guard(order===knownOrder&&clr===knownClear,'old draw list or GPU clear moved inside locked frame');
    guard(clear.every(q=>(q as number[])[0]===0),'later framebuffer clear');
    orderReceipt[k]={oldDrawCount:oldOrder.length,front:actual.slice(0,2),clear};
    if(n<2){
     guard(actual[0]==='sky'&&(!isSeat||clipHidden&&!(hits.seal??0)||actual[1]==='seal'),'not the exact sky-underlay-then-opaque order');
     guard(roles.every(j=>(hits[j]??0)>=1),'old owner did not draw before marker '+k);
     guard((hits.seal??0)===Number(isSeat)||clipHidden&&!(hits.seal??0),'component did not draw exactly once in signed test '+k);
    }
    guard(gl.getError()===gl.NO_ERROR,'native role error '+k);
    images[k]=r.domElement.toDataURL('image/png');record[k]=rd;
   }
   guard(images.seat===images.seatRepeat,'product seat did not exactly repeat');
   guard(images.original===images.restore&&before.every((x,i)=>x===[v.x,v.y,v.z,v.time,v.heading,v.bank,v.pitch][i]),'exact original restoration or frozen pose changed');
   if(clipHidden)guard(images.seat===images.original,'clip-certified control has unexpected change');
   if(n===2)guard(clipHidden&&Object.values(images).every(z=>z===images.original),'late native change');
   events.push({payload:{id:n,travel:d,images,record,wire:data,flight:{...v},orderReceipt,blends,clipGuard:{clipHidden,allPackedVerticesMaximum:max,data:clipNativeWords,bytes:clipLength}},queries,done:queries.length===0});n++;
  }catch(e){refused=String(e)+' ; phase='+phase();}
  finally{r.renderBufferDirect=prev;gl.drawArrays=oldA;gl.drawElements=oldE;gl.clear=oldClear;for(const p of M.values())p.marker.dispose();}
  present(draw);
 };
}

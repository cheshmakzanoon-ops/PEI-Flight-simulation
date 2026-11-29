import * as T from 'three';
import {knownTrough as scope} from './queens-trough-scope.ts';
type Mesh=T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
type Tile={id:string;fine?:Mesh;local:T.ShaderMaterial;lod:number;status:string;seams?:string;relief?:unknown};
type Tick={time:number;x:number;y:number;z:number;status:string};
const routeId='queens-meadow-low',times=[127.65,129.50],frames:unknown[]=[];
let fail:string|undefined,trust=false,initial:Tick|undefined,last=-Infinity,skipped=0,drew=0,state:unknown;
const expectedOwner=scope.originalWords;
const selected=new Set<number>(expectedOwner);
const stableParents=[1029,1030,1141,1142] as const;
const runs:{first:number;count:number;tag:boolean;cell?:number}[]=[];
for(let i=0;i<12544;i++){
 const tag=selected.has(i),p=runs.at(-1);
 if(!tag&&p?.tag===false)p.count+=6;
 else runs.push({first:i*6,count:6,tag,cell:tag?i:undefined});
}
const H=async(b:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const bytes=(v:ArrayBufferView)=>new Uint8Array(v.buffer,v.byteOffset,v.byteLength).slice();
function text64(b:Uint8Array){let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s);}
function req(x:unknown,m:string):asserts x{if(!x)throw Error(m);}
window.addEventListener('click',e=>{if(e.target instanceof Element&&e.target.closest('button#start'))trust=e.isTrusted;},true);

export function observeQueensTroughOld(r:T.WebGLRenderer,s:T.Scene,c:T.PerspectiveCamera,world:unknown,
 route:string,mode:string,view:number,f:Tick,neutral:boolean,draw:()=>void){
 if(route!==routeId)return false;
 state={mode,view,t:f.time,trust,fail,count:frames.length,skipped,drew};
 if(fail||mode!=='flight'||view!==0||!trust||frames.length===2)return false;
 if(!neutral||f.status!=='flying'){fail='old source flight not ordinary neutral and continuous';return false;}
 initial??={...f};
 if(f.time<124.5&&f.time<last+1.25){
  if(s.matrixWorldAutoUpdate)s.updateMatrixWorld();
  if(c.parent===null&&c.matrixWorldAutoUpdate)c.updateMatrixWorld();
  (s.onBeforeRender as unknown as (renderer:T.WebGLRenderer,scene:T.Scene,camera:T.Camera,target:null)=>void).call(s,r,s,c,null);
  skipped++;
  return true;
 }
 last=f.time;drew++;
 if(f.time<times[frames.length])return false;
 let showed=false;
 try{
  req(f.time<=times[frames.length]+.16,'missed locked old physical source motion');
  const gl=r.getContext(),x=world as {byId:Map<string,Tile>},t=x.byId.get(scope.tile),o=t?.fine;
  req(t&&o&&o.visible&&t.lod===112&&!t.relief&&o.parent===s&&o.material===t.local&&t.status==='ready'&&
   o.userData.subdiv===112&&!o.userData.localGrade&&!o.userData.coastalSurvey&&!o.userData.coastalRefinement,'missing actual untouched q15-16 regular owner');
  req(gl instanceof WebGL2RenderingContext&&gl.getParameter(gl.SAMPLES)===4&&r.getRenderTarget()===null&&
   r.domElement.width===1200&&r.domElement.height===760&&r.getPixelRatio()===1&&c.fov===53&&c.zoom===1,'invalid 4x actual default');
  req(Math.abs(o.matrixWorld.elements[12]-scope.origin[0])<1e-9&&o.matrixWorld.elements[13]===0&&
   Math.abs(o.matrixWorld.elements[14]-scope.origin[1])<1e-9,'wrong exact old transform');
  const original=o.material,g=o.geometry,edge=g.index;
  req(edge&&edge.count===75264&&edge.array instanceof Uint16Array&&!g.groups.length&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
   g.getAttribute('position').count===12769&&original.uniformsGroups.length===0,'unverified native indexed stock receiver');
  for(const w of expectedOwner){
   const x=w%112,y=Math.floor(w/112),a=y*113+x,b=a+1,c=(y+1)*113+x,d=c+1;
   req([a,c,b,c,d,b].every((v,i)=>v===edge.getX(w*6+i)),'wrong original signed cell triangle order');
  }
  const arrays=[...Object.entries(g.attributes),['index',edge]as const].map(([n,a])=>{
   req(a instanceof T.BufferAttribute,'old exact nonconverted typed attributes required');
   return {n,a,words:a.array,version:a.version,copied:bytes(a.array)};
  });
  const uniforms=['coverMap','imageMap','detailMap'].map(n=>{
   const t=original.uniforms[n]?.value;
   req(t instanceof T.Texture,'original texture missing '+n);
   const p=r.properties.get(t)as{__webglTexture?:WebGLTexture;__version?:number},handle=p.__webglTexture;
   req(handle&&gl.isTexture(handle)&&p.__version===t.version,'actual old selected texture not resident');
   return {n,t,p,handle,v:t.version,source:t.source,sv:t.source.version};
  });
  const authentic=Promise.all(arrays.map(q=>H(q.copied).then(h=>[q.n,h])));
  const tag=new T.ShaderMaterial().copy(Object.create(original,{uniforms:{value:{}}})as T.ShaderMaterial);
  tag.uniforms={...original.uniforms,nativeTroughRole:{value:0}};
  const key='#include <colorspace_fragment>';
  req(original.fragmentShader.split(key).length===2,'foreign original terrain output stage');
  tag.fragmentShader='uniform int nativeTroughRole;\n'+original.fragmentShader.replace(key,key+
   '\nif(nativeTroughRole!=0)gl_FragColor.rgb=nativeTroughRole==1?vec3(1.,0.,1.):vec3(0.,1.,0.);');
  const GL=gl as WebGL2RenderingContext,originalDraw=gl.drawElements,oldDirect=r.renderBufferDirect;
  const ids=new WeakMap<object,number>();let serial=0;
  const id=(q:object)=>ids.get(q)??(ids.set(q,++serial),serial);
  const once=(mode:number,parent?:number)=>{
   const order:string[]=[],submissions:unknown[]=[];let active=false,hits=0,nativeCalls=0;
   gl.drawElements=function(...args:Parameters<WebGLRenderingContext['drawElements']>){
    if(!active)return originalDraw.apply(GL,args);
    const p=GL.getParameter(GL.CURRENT_PROGRAM)as WebGLProgram|null,v=GL.getParameter(0x85b5)as WebGLVertexArrayObject|null;
    const bound=GL.getParameter(GL.ELEMENT_ARRAY_BUFFER_BINDING)as WebGLBuffer|null;
    req(p&&v&&bound&&GL.getProgramParameter(p,GL.LINK_STATUS)&&args[0]===GL.TRIANGLES&&args[1]===75264&&args[2]===GL.UNSIGNED_SHORT&&args[3]===0,
     'original stock gl.drawElements source changed');
    const initial=GL.getParameter(GL.ACTIVE_TEXTURE)as number;
    const stamps=uniforms.map(u=>{
     const q=GL.getUniformLocation(p,u.n);
     req(q&&u.p.__webglTexture===u.handle&&u.p.__version===u.v&&u.t.version===u.v&&u.t.source===u.source&&u.source.version===u.sv,
      'original bound source '+u.n+' changed');
     const slot=GL.getUniform(p,q)as number;
     try{GL.activeTexture(GL.TEXTURE0+slot);req(GL.getParameter(GL.TEXTURE_BINDING_2D)===u.handle,'foreign original sampler');}
     finally{GL.activeTexture(initial);}
     return [u.n,id(u.handle),u.v,u.sv,slot];
    });
    submissions.push({program:id(p),geometry:id(v),elements:id(bound),range:args,depth:GL.isEnabled(GL.DEPTH_TEST),write:GL.getParameter(GL.DEPTH_WRITEMASK),stamps});
    if(mode<0){nativeCalls=1;return originalDraw.apply(GL,args);}
    const u=GL.getUniformLocation(p,'nativeTroughRole');
    req(u,'detached original native role uniform not active');
    try{for(const q of runs){
     GL.uniform1i(u,q.tag&&(parent===undefined||q.cell===parent)?mode:0);
     originalDraw.call(GL,args[0],q.count,args[2],q.first*2);
     nativeCalls++;
    }}finally{GL.uniform1i(u,0);}
   };
   r.renderBufferDirect=(...z)=>{
    const [eye,scene,shape,m,item,group]=z;req(eye===c&&scene===s,'foreign render composition');
    order.push([shape.uuid,m.uuid,item.uuid,group?.materialIndex??-1].join('/'));
    if(item!==o)return oldDirect.apply(r,z);
    req(shape===g&&g.index===edge&&group==null&&m===original&&arrays.every(q=>{
     const a=q.n==='index'?g.index:g.getAttribute(q.n);
     return a===q.a&&a.array===q.words&&a.version===q.version;
    }),'changed old owner arrays or caller');
    hits++;active=true;
    if(mode>=0)z[3]=tag;
    try{return oldDirect.apply(r,z);}finally{active=false;}
   };
   try{draw();}finally{gl.drawElements=originalDraw;r.renderBufferDirect=oldDirect;}
   req(hits===1&&submissions.length===1&&GL.getError()===GL.NO_ERROR,'unexpected original draw submission');
   const pix=new Uint8Array(1200*760*4);GL.readPixels(0,0,1200,760,GL.RGBA,GL.UNSIGNED_BYTE,pix);
   req(GL.getError()===GL.NO_ERROR,'wrong actual native default frame data');
   return {png:r.domElement.toDataURL(),nativeBottom:H(pix),order,submissions,nativeCalls,calls:r.info.render.calls,tris:r.info.render.triangles};
  };
  const reads:Record<string,ReturnType<typeof once>>={};
  try{reads.old=once(-1);showed=true;reads.disabledSplit=once(0);reads.A=once(1);reads.B=once(2);for(const w of stableParents){reads['pA'+w]=once(1,w);reads['pB'+w]=once(2,w);}reads.restore=once(-1);}
  finally{tag.dispose();}
  frames.push({f:{...f},initial,neutral,trust,skipped,drew,camera:{p:c.projectionMatrix.elements.slice(),v:c.matrixWorldInverse.elements.slice()},
    world:o.matrixWorld.elements.slice(),arrays:arrays.map(a=>[a.n,text64(a.copied)]),authentic,runs,reads});
  return true;
 }catch(e){fail=String(e);return showed;}
}
Object.assign(window,{__queensTroughState:()=>state,__queensTroughFrames:frames});

import * as T from 'three';
const spans=[[8631,8769],[12765,12867]] as const;
const P='2b7bf5ba37218c6c8ab7948228607be25f95cb91054fa8158c7bf1b3bb7600f9';
const N='3bbcfea6d2ef1f8043cdc5297f10eb604aefd32347b17162a49ef1291572040b';
const E='1f1fcf49ec32307ad886384eeee2a3e3e06b5cc1d5e9d3e66a40d3a29e89e9e9';
type F={time:number;x:number;y:number;z:number;heading:number;status:string};
type Mesh=T.Mesh<T.BufferGeometry,T.Material>;
const frames:unknown[]=[];let state:unknown,error:string|undefined;
const mats=new Map<string,T.ShaderMaterial>();
function mark(stock:T.ShaderMaterial,span:readonly [number,number],a:boolean){
 const k=[stock.uuid,...span,a].join(':');const old=mats.get(k);if(old)return old;
 const anchor='void main(){',tone='#include <tonemapping_fragment>';
 if(stock.vertexShader.split(anchor).length!==2||stock.fragmentShader.split(tone).length!==2||stock.transparent||!stock.depthWrite)
  throw Error('unsupported original stock shader');
 const m=new T.ShaderMaterial().copy(Object.create(stock,{uniforms:{value:{}}}) as T.ShaderMaterial);
 m.uniforms={...stock.uniforms};m.onBeforeCompile=stock.onBeforeCompile;m.customProgramCacheKey=stock.customProgramCacheKey;
 m.vertexShader='flat varying int witnessRole;\n'+stock.vertexShader.replace(anchor,anchor+
  'witnessRole=(gl_VertexID>='+span[0]+'&&gl_VertexID<'+span[1]+')?1:0;');
 m.fragmentShader='flat varying int witnessRole;\n'+stock.fragmentShader.replace(tone,
  'if(witnessRole==1&&roof>.5)gl_FragColor=vec4('+(a?'1.,.01,.96':'.01,1.,.07')+',1.);\n'+tone);
 mats.set(k,m);return m;
}
async function hash(x:T.BufferAttribute|T.InterleavedBufferAttribute){
 const bytes=new Uint8Array(x.array.buffer,x.array.byteOffset,x.array.byteLength) as Uint8Array<ArrayBuffer>;
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),q=>q.toString(16).padStart(2,'0')).join('');
}
export const stockRoofWitness={take(r:T.WebGLRenderer,s:T.Scene,c:T.PerspectiveCamera,bld:unknown,route:string,mode:string,view:number,f:F,draw:()=>void){
 if(route!=='oleary-railway-low')return false;
 const b=bld as {meshes:Map<string,Mesh>}|undefined, target=b?.meshes.get('q20213');
 state={route,mode,view,t:f.time,exists:!!target,frames:frames.length,error};
 if(error||!target||view!==0||mode!=='flight'||f.status!=='flying'||frames.length>=2)return false;
 const t=[18,22][frames.length];if(f.time<t||f.time>t+.14)return false;
 let ordinaryDone=false;
 try{
  const gl=r.getContext(),g=target.geometry,p=g.getAttribute('position'),top=g.getAttribute('topFlag'),e=g.index;
  if(r.getRenderTarget()||r.xr.isPresenting||gl.isContextLost()||gl.getParameter(gl.SAMPLES)!==4||
    r.domElement.width!==1200||r.domElement.height!==760||!target.visible||!e||e.count!==32142||g.groups.length||
    g.drawRange.start!==0||g.drawRange.count!==Infinity||p.count!==top.count)
    throw Error('not the expected stock/indexed co-owner viewport');
  const selected=new Uint8Array(p.count);
  for(const [a,b]of spans)selected.fill(1,a,b);
  const seen=new Uint8Array(p.count);for(const d of e.array)if(selected[d])seen[d]=1;
  if(selected.some((v,i)=>v!==seen[i]))throw Error('stock selected lane omitted or changed');
  const width=spans.map(([a,b])=>{
   const y=[];for(let i=a;i<b;i++)if(top.getX(i)>.5)y.push(p.getY(i));
   return Math.max(...y)-Math.min(...y);
  });
  const orig=r.renderBufferDirect;let held:T.ShaderMaterial|undefined;
  const shot=(mat?:T.ShaderMaterial)=>{
   let hits=0;const queue:string[]=[];
   r.renderBufferDirect=(...args)=>{
    const [qc,qs,geo,stock,obj,group]=args;
    if(qc!==c||qs!==s||r.getRenderTarget())throw Error('foreign nested viewport');
    queue.push([geo.id,obj.id,stock.uuid,group?.materialIndex??-1].join(':'));
    if(obj===target){
     if(geo!==g||g.index!==e||g.getAttribute('position')!==p||g.getAttribute('topFlag')!==top||
       !(stock instanceof T.ShaderMaterial)||group!=null)throw Error('foreign native stock draw');
     held=stock;hits++;if(mat)args[3]=mat;
    }
    return orig.apply(r,args);
   };
   try{draw();}finally{r.renderBufferDirect=orig;}
   if(hits!==1||gl.getError())throw Error('expected one old visible receiver');
   return {png:r.domElement.toDataURL(),queue,calls:r.info.render.calls,tris:r.info.render.triangles};
  };
  const old=shot();ordinaryDone=true;
  if(!held)throw Error('not an actual old material');
  const arms=spans.flatMap(span=>[shot(mark(held!,span,true)),shot(mark(held!,span,false))]);const restored=shot();
  const seal=Promise.all([hash(p),hash(top),hash(e)]).then(([a,b,c])=>({P:a,top:b,index:c,match:a===P&&b===N&&c===E}));
  frames.push({route,ids:[124,180],spans,flatHeightSpreadY:width,indexCount:e.count,exactPose:{...f},camera:c.position.toArray(),
   eye:c.matrixWorldInverse.elements.slice(),projection:c.projectionMatrix.elements.slice(),old,arms,restored,seal});
  return true;
 }catch(e){error=String(e);return ordinaryDone;}
}};
Object.assign(window,{__olearyStockState:()=>state,__olearyStockFrames:frames});

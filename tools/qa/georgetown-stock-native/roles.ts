import * as T from 'three';
const cfg={"route":"georgetown-low","tile":"q11220","times":[14,18],"ids":[148,130],"spans":[[10284,10386],[9096,9198]],"flat":[16.681550979614258,18.280000686645508],"vertices":31179,"alternateCount":31113,"alternateSha":"3650b47bd283d708f4c67f277577dcc574234b6a8b554741ab4be3af113f23be","tuples":[{"attributes":{"position":"c1ba6a09ceaa872d14c5b420784bb18b733340ccfd4d744a9817dd240e64e8d6","normal":"dc8e36e3ae3b92510cc61104022c5af14478e2df17cabe92078495d77a6a316f","color":"5a2875f5bacf8d483a780a68a1fd14e70e177cd3ccb03677d8bcfc2d41a4ccd7","uv":"b6decc727fd02a2ba7dd914b02f8461d298855bb03743986fca0740bd35f7061","topFlag":"4e6fa46892a48bc7dc0994b924641536a9f10d59f8e41695c3305ee2ad39cbda","facadeStyle":"769c21e08897c5a96c84897ea30fdd725a8d32c6209561347c3efe8112692d69"},"world":[1,0,0,0,0,1,0,0,0,0,1,0,51377.24199477866,0,35951.55096605661,1]},{"attributes":{"position":"c1ba6a09ceaa872d14c5b420784bb18b733340ccfd4d744a9817dd240e64e8d6","normal":"dc8e36e3ae3b92510cc61104022c5af14478e2df17cabe92078495d77a6a316f","color":"5a2875f5bacf8d483a780a68a1fd14e70e177cd3ccb03677d8bcfc2d41a4ccd7","uv":"b6decc727fd02a2ba7dd914b02f8461d298855bb03743986fca0740bd35f7061","topFlag":"4e6fa46892a48bc7dc0994b924641536a9f10d59f8e41695c3305ee2ad39cbda","facadeStyle":"769c21e08897c5a96c84897ea30fdd725a8d32c6209561347c3efe8112692d69"},"world":[1,0,0,0,0,1,0,0,0,0,1,0,51377.24199477867,0,35951.55096605661,1]}]} as const;const spans=cfg.spans;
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
 if(route!==cfg.route)return false;
 const b=bld as {meshes:Map<string,Mesh>}|undefined, target=b?.meshes.get(cfg.tile);
 state={route,mode,view,t:f.time,exists:!!target,frames:frames.length,error};
 if(error||!target||view!==0||mode!=='flight'||f.status!=='flying'||frames.length>=2)return false;
 const t=cfg.times[frames.length];if(f.time<t)return false;if(f.time>t+.14){error='missed fixed time';state={route,mode,view,t:f.time,error};return false;}
 let ordinaryDone=false;
 try{
  const gl=r.getContext(),g=target.geometry,p=g.getAttribute('position'),top=g.getAttribute('topFlag'),e=g.index;
  if(r.getRenderTarget()||r.xr.isPresenting||gl.isContextLost()||gl.getParameter(gl.SAMPLES)!==4||
    r.domElement.width!==1200||r.domElement.height!==760||!target.visible||p.count!==cfg.vertices||!!e!==!!(bld as {stDavidsActive?:boolean}).stDavidsActive|| (!!e&&e.count!==cfg.alternateCount)||g.groups.length||
    g.drawRange.start!==0||g.drawRange.count!==Infinity||p.count!==top.count)
    throw Error('not the expected stock/indexed co-owner viewport');
  const selected=new Uint8Array(p.count);
  for(const [a,b]of spans)selected.fill(1,a,b);
  const seen=new Uint8Array(p.count);if(e){for(const d of e.array)if(selected[d])seen[d]=1;}else{seen.set(selected);}
  if(selected.some((v,i)=>v!==seen[i]))throw Error('stock selected lane omitted or changed');
  const width=spans.map(([a,b],j)=>{
   const y=[];for(let i=a;i<b;i++)if(top.getX(i)>.5)y.push(p.getY(i));
   if(y.length!==30||y.some(q=>q!==cfg.flat[j]))throw Error("unexpected old roof stock");return Math.max(...y)-Math.min(...y);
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
  const geomNames=Object.keys(g.attributes).sort();if(JSON.stringify(geomNames)!==JSON.stringify(Object.keys(cfg.tuples[0].attributes).sort()))throw Error('attribute owner roster');
  const keys=Object.keys(cfg.tuples[0].attributes) as (keyof typeof cfg.tuples[0]['attributes'])[],world=target.matrixWorld.elements.slice();
  const seal=Promise.all([Promise.all(keys.map(k=>hash(g.getAttribute(k)))),e?hash(e):Promise.resolve(null),
   crypto.subtle.digest('SHA-256',new TextEncoder().encode(held.vertexShader+'\n'+held.fragmentShader))]).then(([a,b,h])=>{
   const matched=cfg.tuples.findIndex(p=>keys.every((k,i)=>p.attributes[k]===a[i])&&p.world.every((q,i)=>q===world[i]));
   return{attributes:Object.fromEntries(keys.map((k,i)=>[k,a[i]])),P:a[keys.indexOf('position')],top:a[keys.indexOf('topFlag')],index:b,stockProgram:Array.from(new Uint8Array(h),q=>q.toString(16).padStart(2,'0')).join(''),stockTuple:matched,match:matched>=0&&b===(e?cfg.alternateSha:null)};});
  const states=bld as {stDavidsActive:boolean;georgetownSchoolWallsActive:boolean;georgetownSchoolWallStage:string};
  frames.push({route,ids:cfg.ids,spans,flatHeightSpreadY:width,indexCount:e?.count??0,exactPose:{...f},camera:c.position.toArray(), matrixWorld:world,
   currentCoowners:{church:states.stDavidsActive,schoolWalls:states.georgetownSchoolWallsActive,schoolStage:states.georgetownSchoolWallStage},eye:c.matrixWorldInverse.elements.slice(),projection:c.projectionMatrix.elements.slice(),old,arms,restored,seal});
  return true;
 }catch(e){error=String(e);state={route,mode,view,t:f.time,frames:frames.length,exists:!!target,error};return ordinaryDone;}
}};
Object.assign(window,{__regionalStockState:()=>state,__regionalStockFrames:frames});

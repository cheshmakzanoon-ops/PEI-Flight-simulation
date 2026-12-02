import {makeOptionalFoldSeat} from './fold-frontage/optional-fold-seat.ts';
import{DoubleSide,LessEqualDepth,Mesh,MeshBasicMaterial,REVISION,ShaderMaterial,type BufferGeometry,type Material,type PerspectiveCamera,type Scene,type WebGLRenderer}from'three';
import{captureSharedMaplePaint,type Offer as SharedOffer}from './ground-light/shared-maple-paint.ts';
import{type Offer}from './road-finish/dual-maple-draw.ts';
import{appendMaple}from './append-maple.ts';
import{prepareMapleLoan}from './maple-private-loan.ts';
import{mapleSiding,mapleTail,priorStage}from './siding-source.ts';
type Mesh0=Mesh<BufferGeometry,ShaderMaterial>;
type Linked={program:WebGLProgram;isReady:()=>boolean};
type Input=Readonly<{r:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;owner:Mesh0;exists:()=>boolean;
 dispatch:()=>boolean;room:()=>boolean;inFlight:()=>boolean;signal:AbortSignal;roadOffer:()=>Offer|undefined;roadRefused:()=>void;foldDispatch:()=>boolean;groundOffer:()=>SharedOffer|undefined;groundRefused:()=>void}>;
const digest=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,'0')).join('');
/** Opt-in through the supported departure. No markers or measurements. */
export async function prepareMapleSiding(i:Input){
 const {r,scene,camera,owner,signal}=i;
 const source=owner.geometry,stock=owner.material,gl=r.getContext(),get=(m:Material)=>(r.properties.get(m)as {currentProgram?:Linked}).currentProgram;
 const incumb=get(stock),uniforms=stock.uniforms,key=stock.customProgramCacheKey(),version=stock.version,
       vs=stock.vertexShader,fs=stock.fragmentShader,originalHook=stock.onBeforeCompile;
 const linked=(p:Linked|undefined)=>!!p&&p.isReady()&&gl.isProgram(p.program)&&gl.getProgramParameter(p.program,gl.LINK_STATUS)===true;
 const current=()=>!signal.aborted&&i.exists()&&REVISION==='187'&&typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext&&
  r.getContext()===gl&&!gl.isContextLost()&&r.getRenderTarget()===null&&!r.xr.isPresenting&&!scene.overrideMaterial&&owner.geometry===source&&
  owner.material===stock&&stock.vertexShader===vs&&stock.fragmentShader===fs&&stock.version===version&&stock.uniforms===uniforms&&stock.onBeforeCompile===originalHook&&
  stock.visible&&!stock.transparent&&stock.vertexColors&&!stock.lights&&stock.opacity===1&&stock.side===DoubleSide&&!stock.alphaToCoverage&&
  stock.depthTest&&stock.depthWrite&&stock.depthFunc===LessEqualDepth&&stock.colorWrite&&!stock.wireframe&&!stock.polygonOffset&&get(stock)===incumb&&linked(incumb);
 const preparation=()=>i.dispatch()&&i.room()&&current();
 if(!preparation()||(await Promise.all([digest(vs),digest(fs)])).some((m,j)=>m!==priorStage[j])||!preparation())return;
 const next=await appendMaple(source,mapleTail(),()=>owner.matrixWorld.elements.map(Math.fround),signal);
 if(!next)return;
 const geometry=next.geometry,mat=new ShaderMaterial().copy(Object.create(stock,{uniforms:{value:{}}})as ShaderMaterial);
 let carry:Mesh<BufferGeometry,MeshBasicMaterial>|undefined,kept=false,closed=false;
 const folded=makeOptionalFoldSeat<Offer>(signal);
 let safeBegin=false;
 const all=(deep=false)=>!closed&&current()&&next.sourceStill(deep)&&next.candidateStill(deep);
 try{
  if(!preparation()||!all(true))return;
  mat.name=stock.name;mat.uniforms=uniforms;mat.vertexShader=mapleSiding.vertex;mat.fragmentShader=mapleSiding.fragment;
  mat.customProgramCacheKey=()=>key+'|maple-lane-three-siding-v2';
  const shaderKey=mat.customProgramCacheKey,rev=mat.version,t=new Mesh(geometry,mat);t.layers.mask=owner.layers.mask;
  const set=r.compile(t,camera,scene),program=get(mat);
  if(!program||set.size!==1||!set.has(mat)||!gl.isProgram(program.program))return;
  const ends=performance.now()+7500;
  while(!program.isReady()){
   if(!preparation()||get(mat)!==program||performance.now()>=ends)return;
   await new Promise(resolve=>setTimeout(resolve,20));
  }
  const holding=()=>all()&&mat.uniforms===uniforms&&mat.version===rev&&mat.customProgramCacheKey===shaderKey&&
   mat.vertexShader===mapleSiding.vertex&&mat.fragmentShader===mapleSiding.fragment&&get(mat)===program&&linked(program)&&gl.getAttribLocation(program.program,'mapleArt')>=0;
  if(!preparation()||!all(true)||!holding())return;
  const loan=prepareMapleLoan(r,scene,camera,owner,source,stock,()=>i.inFlight()&&holding());
  if(!loan)return;
  const dual=captureSharedMaplePaint(r,scene,camera);
  const carrier=new Mesh(geometry,new MeshBasicMaterial({visible:false}));
  carry=carrier;carrier.visible=false;carrier.frustumCulled=false;carrier.layers.mask=owner.layers.mask;scene.add(carrier);
  const valid=()=>holding()&&carrier.parent===scene&&!carrier.visible;
  if(!valid())return;
  // The installed frontage is returned at once. Its newer extension warms
  // independently; an early Begin or failed module leaves this original seat.
  folded.warm(()=>i.foldDispatch()&&i.room()&&valid(),async (optional,admitted)=>{
   const [draw,data]=await Promise.all([import('./fold-frontage/prepare-clean-fold.ts'),import('./fold-frontage/folded-frontage-data.ts')]);
   if(!admitted())return;
   const f=await draw.prepareCleanFold({r,scene,camera,source:owner,published:geometry,prior:mat,tail:data.tail(),
      shader:data.shader,priorHash:data.priorHashes,cleanHash:data.cleanHashes,dispatch:admitted,present:holding,signal:optional});
   if(!f)return;
   if(!admitted()||!f.valid(true)){f.dispose();return;}
   const upload=new Mesh(f.geometry,new MeshBasicMaterial({visible:false}));
   upload.visible=false;upload.frustumCulled=false;upload.layers.mask=owner.layers.mask;scene.add(upload);
   const held=(deep=false)=>upload.parent===scene&&!upload.visible&&f.valid(deep);
   const drawHeld=()=>upload.parent===scene&&f.valid();
   return {valid:held,value:{role:'Q',owner,parent:scene,source,original:stock,geometry:f.geometry,material:f.material,carrier:upload,
     valid:drawHeld,armed:()=>held()},dispose(){upload.removeFromParent();upload.material.dispose();f.dispose();}};
  });
  kept=true;
  return {ready:()=>valid()&&all(true),forFlight(){
    const published=valid();
    if(!safeBegin){safeBegin=true;folded.begin(published);}
    return published;
  },paint(body:()=>void){
    if(!valid()||!i.room()){i.groundRefused();body();return 'stock' as const;}
    // Deep byte fences are taken on arming. Typed/value/version guards keep
    // the exact source and candidate read-only through every live draw.
    const road=dual&&i.roadOffer(),newFront=folded.select();
    if(!road||!newFront)i.groundRefused();
    const ground=road&&newFront?i.groundOffer():undefined;
    if(dual&&road){
     const original:Offer={role:'Q',owner,parent:scene,source,original:stock,geometry,material:mat,carrier,valid:holding,armed:()=>all()};
     const {G,Q,R}=dual.draw(ground?[ground,newFront??original,road]:[newFront??original,road],
      ()=>i.inFlight()&&holding(),body).roles;
     if(ground&&(G==='lost-after-draw'||G==='original'&&Q==='lent'&&R==='lent'||
      Q==='lost-after-draw'||Q==='original'||R==='lost-after-draw'||R==='original'))i.groundRefused();
     if(R==='lost-after-draw'||R==='original'&&Q==='lent')i.roadRefused();
     // A refusal before any alternate draw falls back on the next world
     // paint. Never undo or replay the just-submitted original scene.
     if(newFront&&Q==='original'){folded.close();return 'not-visible' as const;}
     return Q==='lent'?'loaned':Q==='culled'?'not-visible':Q==='lost-after-draw'?'lost-after-draw':'stock';
    }
    if(newFront){
     const result=loan.tryOne({geometry:newFront.geometry,material:newFront.material,carrier:newFront.carrier,
       fence:newFront.valid,assembled:newFront.armed},body);
     if(result==='stock'){folded.close();return 'not-visible' as const;}
     return result;
    }
    return loan.tryOne({geometry,material:mat,carrier,fence:holding,assembled:all},body);
   },drop(){
    if(closed)return;closed=true;folded.close();loan.stop();dual?.close();carrier.removeFromParent();carrier.material.dispose();
    try{mat.dispose();}finally{geometry.dispose();}
   }};
 }finally{if(!kept){folded.close();if(carry){carry.removeFromParent();carry.material.dispose();}try{mat.dispose();}finally{geometry.dispose();}}}
}

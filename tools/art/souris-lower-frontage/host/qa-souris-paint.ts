import * as T from 'three';
import {actualFirst,stockFrames,untouchedRGBA} from './qa-souris-civic-stock.ts';
import {watchSourisCivicFront,oldRoleRGBA} from './qa-souris-civic-front.ts';
import {issueSourisFront,makeSourisCivicFront,readSourisCivicPlate,SOURIS_CIVIC_FRONT as K,type FrontOwner} from './souris-civic-front.ts';
type OwnerToken=NonNullable<Awaited<ReturnType<typeof issueSourisFront>>>;
type Visual=NonNullable<ReturnType<typeof makeSourisCivicFront>>;
type Internal={meshes?:Map<string,FrontOwner>;sourceAtlasSha256?:string};
type Snaps={frames:Record<string,{old:{d:number;world:number[];P:number[];V:number[];originalFrameHash:Promise<string>};arms:Record<string,unknown>}>;errors:string[]};
const w=window as unknown as {__sourisFrontOptical:Snaps;__sourisCivicPaint?:{stage:string;why?:string;frames:Record<string,unknown>;partial:Record<string,unknown>;paintSubmissions:number}};
const receipt=w.__sourisCivicPaint={stage:'waiting',frames:{},partial:{},paintSubmissions:0} as NonNullable<typeof w.__sourisCivicPaint>;
let lock:{owner:OwnerToken;visual:Visual}|undefined,oldTried:FrontOwner|undefined;
let plate:T.Texture|undefined,loading=false,preparing=false;
const aa=1080*700*4;
const h=async(raw:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),a=>a.toString(16).padStart(2,'0')).join('');
const exact=(a:ArrayLike<number>,b:ArrayLike<number>)=>a.length===b.length&&Array.from(a).every((v,i)=>v===b[i]);
export function watchSourisPaintDispatch(scene:T.Scene,buildings:unknown,root:string){
 const b=buildings as Internal|undefined, o=b?.meshes?.get(K.tile);
 if(!o||b?.sourceAtlasSha256!==K.atlas||lock||receipt.stage==='held')return;
 const s=new AbortController();
 if(!plate&&!loading){
  loading=true;
  void readSourisCivicPlate(root,s.signal).then(t=>{
   if(!t){receipt.stage='held';receipt.why='verified frontage plate unavailable';return;}
   plate=t;receipt.stage='asset-ready';
  }).finally(()=>{loading=false;});
  return;
 }
 if(!plate||preparing||o===oldTried||o.geometry.index?.count!==K.indexCount)return;
 const found=plate;
 oldTried=o;preparing=true;
 void (async()=>{
  const own=await issueSourisFront(o,scene,{atlas:K.atlas,tile:K.tile,ordinal:K.ordinal,wire:K.wire,row:K.row},s.signal);
  if(!own)throw Error('exact original facade owner did not authenticate');
  const vis=makeSourisCivicFront(own.material,found);
  if(!vis||!own.isLive()){found.dispose();throw Error('frontage owner/material changed before preparation');}
  lock={owner:own,visual:vis};receipt.stage='ready';
 })().catch(e=>{receipt.stage='held';receipt.why=String(e);}).finally(()=>{preparing=false;});
}
export function watchSourisPaint(...[draw,r,scene,c,buildings,f]:Parameters<typeof watchSourisCivicFront>){
 if(receipt.stage!=='ready'||!lock?.owner.isLive())return draw();
 const before=Object.keys(stockFrames).length;
 watchSourisCivicFront(draw,r,scene,c,buildings,f);
 if(w.__sourisFrontOptical.errors.length){receipt.stage='held';receipt.why=w.__sourisFrontOptical.errors.join(';');return;}
 const keys=Object.keys(stockFrames);if(keys.length===before)return;
 const key=keys.at(-1)!,snap=w.__sourisFrontOptical.frames[key],context=actualFirst.get(key);
 const my=lock,{owner,visual}=my,{owner:o,material:stock,geometry:g}=owner,gl=r.getContext();
 const old=r.renderBufferDirect;
 let entered=0,actual=0,coverages:Record<string,unknown>={};
 const hud=Array.from(document.querySelectorAll('.bar,#telemetry,#inflight,#modal,footer,#touch')).flatMap(e=>{
  const s=getComputedStyle(e),b=e.getBoundingClientRect();
  return s.display==='none'||s.visibility==='hidden'||b.width<=0||b.height<=0?[]:[{id:e.id||e.className||e.tagName,rect:[b.left,b.top,b.right,b.bottom]}];});
 const completed={arms:coverages,d:snap?.old.d,hud,closed:false};
 receipt.partial[key]=completed;
 const originalRGBA=untouchedRGBA.get(key),role=oldRoleRGBA.get(key);
 const same=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
 let activeRGBA:Uint8Array<ArrayBuffer>|undefined;
 try{
  if(!snap||!context||!(gl instanceof WebGL2RenderingContext)||!owner.isLive()||r.xr.isPresenting||r.getRenderTarget()||
     c.fov!==53||c.zoom!==1||devicePixelRatio!==1||gl.drawingBufferWidth!==1080||gl.drawingBufferHeight!==700||
     gl.getParameter(gl.SAMPLES)!==4||gl.getParameter(gl.DEPTH_BITS)!==24||scene.overrideMaterial)throw Error('missing actual stock front context');
  if(!originalRGBA||!role||!same(role.neutral,originalRGBA)||!same(role.restore,originalRGBA))
   throw Error('literal untouched stock control or role-neutral failed before paint');
  let known=0;
  for(let a=0;a<aa;a+=4){
   if(originalRGBA[a+3]!==255||role.frontA[a+3]!==255||role.frontB[a+3]!==255)throw Error('pre-paint alpha custody');
   if(role.frontA[a]===255&&role.frontA[a+1]===0&&role.frontA[a+2]===255&&
      role.frontB[a]===0&&role.frontB[a+1]===255&&role.frontB[a+2]===0)known++;
  }
  if(known<240)throw Error('no meaningful original primary wall owner before paint');
  const orig=gl.drawElements;
  for(const [name,gain]of [['paintNeutral',0],['paint',1],['paintRepeat',1],['paintRestored',-1]] as const){
   visual.gain.value=gain>=0?gain:0;visual.material.uniformsNeedUpdate=true;
   const queue:unknown[]=[];entered=actual=0;let own=false,proof:unknown;
   gl.drawElements=function(...q){
    if(own){
     if(actual!==0||!exact(q,[4,34203,5123,0])||gl.getParameter(gl.FRAMEBUFFER_BINDING)!==null||
       gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING)!==context.lanes.get('index')||
       !gl.isEnabled(gl.DEPTH_TEST)||gl.getParameter(gl.DEPTH_WRITEMASK)!==true)throw Error('changed stock index/depth/raster scope');
     const p=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram,vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING);
     const desired=gain<0?stock:visual.material;
     const linked=(r.properties.get(desired) as {currentProgram?:{program?:WebGLProgram}}).currentProgram?.program;
     if(!p||!vao||linked!==p||gl.getProgramParameter(p,gl.LINK_STATUS)!==true)throw Error('not actual native frontage program');
     if(gain<0&&(p!==context.program||vao!==context.vao))throw Error('foreign literal original restore');
     if(gain>=0){
      const u=gl.getUniformLocation(p,'sourisCivicFrontGain'),tex=gl.getUniformLocation(p,'sourisCivicPlate');
      if(!u||!tex||gl.getUniform(p,u)!==gain||p===context.program)throw Error('wrong actual frontage paint sampler/gain');
      const unit=gl.getUniform(p,tex),saved=gl.getParameter(gl.ACTIVE_TEXTURE);
      try{gl.activeTexture(gl.TEXTURE0+unit);
       const texture=gl.getParameter(gl.TEXTURE_BINDING_2D);
       const uploaded=(r.properties.get(visual.material.uniforms.sourisCivicPlate.value) as {__webglTexture?:WebGLTexture}).__webglTexture;
       if(!texture||texture!==uploaded)throw Error('candidate private texture not bound');
      }finally{gl.activeTexture(saved);}
     }
     let count=0;
     for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);i++){
      const a=gl.getActiveAttrib(p,i);if(!a)throw Error('unknown original vertex lane');
      const loc=gl.getAttribLocation(p,a.name);
      if(loc<0&&a.name==='gl_VertexID')continue;
      if(loc<0||gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING)!==context.lanes.get(a.name))
       throw Error('changed old buffer: '+a.name);
      count++;
     }
     if(count!==context.lanes.size-1)throw Error('missing stock shader lanes');
     proof={nativeIndex:true,originalGPUData:true,gain,draw:[...q],originalProgram:gain<0};
    }
    const out=Reflect.apply(orig,gl,q);
    if(own){
     if(gl.getError()!==gl.NO_ERROR)throw Error('actual front primitive failed');
     actual++;
     if(gain===1)receipt.paintSubmissions++;
    }
    return out;
   };
   r.renderBufferDirect=(...a)=>{
    queue.push([a[4].id,a[2].id,a[3].uuid,a[5]?.materialIndex??-1]);
    if(a[4]!==o)return Reflect.apply(old,r,a);
    if(++entered!==1||a[0]!==c||a[1]!==scene||a[2]!==g||a[3]!==stock||a[5]||!owner.isLive())
     throw Error('foreign sorted original Hall owner');
    if(gain>=0)a[3]=visual.material;
    own=true;try{return Reflect.apply(old,r,a);}finally{own=false;}
   };
   try{draw();}finally{r.renderBufferDirect=old;gl.drawElements=orig;}
   if(entered!==1||actual!==1||JSON.stringify(queue)!==context.queue||!exact(c.projectionMatrix.elements,snap.old.P)||
     !exact(c.matrixWorldInverse.elements,snap.old.V)||!exact(o.matrixWorld.elements,snap.old.world)||!owner.isLive())
    throw Error('actual peer queue, camera, or city owner changed');
   const raw=new Uint8Array(aa);gl.readPixels(0,0,1080,700,gl.RGBA,gl.UNSIGNED_BYTE,raw);
   if(gl.getError()!==gl.NO_ERROR)throw Error('invalid native frontage RGBA');
   coverages[name]={sha:h(raw),png:r.domElement.toDataURL('image/png'),proof};
   if((name==='paintNeutral'||name==='paintRestored')&&!same(raw,originalRGBA))
    throw Error(name+' changed native stock');
   if(name==='paint')activeRGBA=raw;
   if(name==='paintRepeat'&&(!activeRGBA||!same(raw,activeRGBA)))throw Error('active same-frame replay drift');
  }
  completed.closed=true;receipt.frames[key]=completed;
 }catch(e){
  r.renderBufferDirect=old;visual.gain.value=0;
  try{draw();
   if(gl instanceof WebGL2RenderingContext){
    const raw=new Uint8Array(aa);gl.readPixels(0,0,1080,700,gl.RGBA,gl.UNSIGNED_BYTE,raw);
    coverages.emergencyRestore={sha:h(raw),png:r.domElement.toDataURL('image/png'),exact:!!originalRGBA&&same(raw,originalRGBA)};
   }
  }catch{/** Preserve the prior successful raw arms, not an assumed restore. */}
  receipt.stage='held';receipt.why=String(e);
 }
 finally{visual.gain.value=0;}
}

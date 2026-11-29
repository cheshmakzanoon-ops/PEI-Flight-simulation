import * as T from 'three';
import {kingsStockDetailReceipt} from './detail.ts';
import type {Cover} from '../sim/cover.ts';
import {verifyDecodedCover} from '../sim/cover-proof.ts';

/** Detached original-ground diagnostic. No atlas changes or seam repair. */
const route='kings-woodland-view';
const ids=['28-12','29-12','28-13','29-13'] as const;
const owners=['28-13','29-13'] as const;
const fingerprint:Readonly<Record<string,string>>={
 '28-12':'6bdcd60338c38c6fa785a51e226125f0390ab43057258917c19bf0228dafbefe',
 '29-12':'a4371e9ed5f018e9f1e96251c59ce351a971603011de92e2855085f0232fd642',
 '28-13':'85b9a68e37f049add0f2060fd64458d13d78ee134a256b36d26a7761af729f96',
 '29-13':'2b1de39cd8b60ca2e6381498cde82329ab7a7c03ea293a476028a0bbb6fb197c',
};
const X=79209.40083469571,W=9.520360677247046*1.25,Z0=9545.010671764918,Z1=9599.959616575077;
type F={time:number;x:number;y:number;z:number;heading:number;status:string};
type Tile={id:string;x0:number;z0:number;w:number;d:number;lod:number;detailSince?:number;
 status:string;seams?:string;relief?:unknown;fine?:T.Mesh<T.BufferGeometry,T.Material>;coarse:T.Mesh;
 local:T.ShaderMaterial;detail?:T.Texture;};
type Mode='roleA'|'roleB'|'settledA'|'settledB'|'raw'|'baseOnly'|'off';
type Cut=Readonly<{tile:string;triangles:readonly (readonly number[][])[];position:number;uv:number;index:number;}>;
type Snap={progress:number};
let root:{x:number;z:number}|undefined,begin:{id:string;trusted:boolean}|undefined;
let state:unknown,error:string|undefined;
const COVER_SHA='e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9';
let coverStage:{source:Cover;sha?:string}|undefined;
const box=[3711,1607,2,4] as const;
function coverPixels(cover:Cover){
 const out:number[][]=[];
 for(let j=0;j<box[3];j++)for(let i=0;i<box[2];i++){
  const o=((box[1]+j)*cover.width+box[0]+i)*2;
  out.push([cover.bytes[o],cover.bytes[o+1]]);
 }
 return out;
}
function version(a:T.BufferAttribute|T.InterleavedBufferAttribute|null){
 return a instanceof T.InterleavedBufferAttribute?a.data.version:a?.version??null;
}
const frames:Array<Snap&Record<string,unknown>>=[];
const mCache=new WeakMap<T.ShaderMaterial,Map<Mode,T.ShaderMaterial>>();
const H=async(a:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),v=>v.toString(16).padStart(2,'0')).join('');
const attr=(a:T.BufferAttribute|T.InterleavedBufferAttribute)=>H(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength) as Uint8Array<ArrayBuffer>);
const req=(x:unknown,msg:string)=>{if(!x)throw Error(msg);};
window.addEventListener('click',e=>{
 const el=e.target instanceof Element?e.target.closest('button#start'):null;
 if(el)begin={id:el.id,trusted:e.isTrusted};
},true);
function opt(base:T.ShaderMaterial,kind:Mode){
 let cache=mCache.get(base);if(!cache)mCache.set(base,cache=new Map());
 const previous=cache.get(kind);if(previous)return previous;
 const a='vec2 bu=dFdx(uv),bv=dFdy(uv);',b='#include <colorspace_fragment>';
 const original='col=textureGrad(detailMap,detailUV,du,dv).rgb;';
 req(base.fragmentShader.split(a).length===2&&base.fragmentShader.split(b).length===2&&base.fragmentShader.split(original).length===2,
  'unsupported actual stock land fragment');
 req(!base.transparent&&base.depthWrite&&base.depthTest,'nonstock land depth');
 const qp=`bool qaReceiver=abs(p.x-${X.toFixed(9)})<${W.toFixed(9)}&&p.z>${Z0.toFixed(9)}&&p.z<${Z1.toFixed(9)};
 vec2 qaDx=du*640.,qaDy=dv*640.;
 bool qaSettled=qaReceiver&&hasDetail==1.&&amount==1.&&dot(qaDx,qaDx)+dot(qaDy,qaDy)<.3025;`;
 const m=new T.ShaderMaterial().copy(Object.create(base,{uniforms:{value:{}}}) as T.ShaderMaterial);
 m.uniforms=base.uniforms;m.onBeforeCompile=base.onBeforeCompile;m.customProgramCacheKey=base.customProgramCacheKey;
 const t=`if(${kind.startsWith('settled')?'qaSettled':'qaReceiver'})gl_FragColor.rgb=vec3(${kind.endsWith('A')?'1.,0.,1.':'0.,1.,0.'});`;
 if(kind==='off')m.fragmentShader=base.fragmentShader;
 else if(kind==='baseOnly')m.fragmentShader=base.fragmentShader.replace(a,a+qp+'if(qaSettled)amount=0.;');
 else if(kind==='raw')m.fragmentShader=base.fragmentShader.replace(a,a+qp).replace(b,b+'\nif(qaSettled)gl_FragColor.rgb=textureGrad(detailMap,detailUV,du,dv).rgb;');
 else m.fragmentShader=base.fragmentShader.replace(a,a+qp).replace(b,b+'\n'+t);
 cache.set(kind,m);return m;
}
function cut(t:Tile):Cut{
 const g=t.fine!.geometry,idx=g.index!,p=g.getAttribute('position'),uv=g.getAttribute('uv');
 req(idx&&g.groups.length===0&&g.drawRange.start===0&&g.drawRange.count===Infinity&&p.count===uv.count,'foreign list shape');
 const points:number[][][]=[],tmp=new T.Vector3(),mat=t.fine!.matrixWorld;
 for(let i=0;i<idx.count;i+=3){
  const three=[0,1,2].map(a=>tmp.fromBufferAttribute(p,idx.getX(i+a)).applyMatrix4(mat).toArray());
  const sx=three.map(q=>q[0]),sz=three.map(q=>q[2]);
  if(Math.max(...sx)>=X-W&&Math.min(...sx)<=X+W&&Math.max(...sz)>=Z0&&Math.min(...sz)<=Z1)points.push(three);
 }
 req(points.length>0&&points.length<=48,'wrong closed original triangular supports');
 return{tile:t.id,triangles:points,position:p.count,uv:uv.count,index:idx.count};
}

export function recordKingsEdge(r:T.WebGLRenderer,s:T.Scene,c:T.PerspectiveCamera,world:unknown,
 departure:string,mode:string,view:number,f:F,draw:()=>void){
 if(departure!==route)return false;
 if(mode==='dispatch'&&f.time===0)root={x:f.x,z:f.z};
 const w=world as {byId:Map<string,Tile>;cover:Cover;nativeRegularGroundStill:(id:string,g:T.BufferGeometry)=>boolean};
 if(mode==='dispatch'&&w.cover&&coverStage?.source!==w.cover){
  const m={source:w.cover,sha:undefined as string|undefined};coverStage=m;
  void verifyDecodedCover(w.cover).then(v=>{m.sha=v;},()=>undefined);
 }
 const tiles=ids.map(id=>w.byId.get(id));
 const D=root?Math.hypot(f.x-root.x,f.z-root.z):0;
 state={route,mode,view,t:f.time,d:D,begin,error,frames:frames.length,owners:tiles.map(t=>[t?.id,t?.lod,t?.status])};
 if(!root||mode!=='flight'||view!==0||!begin?.trusted||error||frames.length===2||f.status!=='flying')return false;
 const threshold=frames.length?frames[0].progress+5:240;
 if(D<threshold)return false;
 let drew=false;
 try{
  const gl=r.getContext();
  if(!(gl instanceof WebGL2RenderingContext))throw Error('not actual WebGL2');
  req(D<=threshold+5.5&&r.getRenderTarget()===null&&r.getPixelRatio()===1&&
    r.domElement.width===1200&&r.domElement.height===760&&gl.getParameter(gl.SAMPLES)===4&&!gl.isContextLost()&&!r.xr.isPresenting,
    'missed fixed old window or wrong native default viewport');
  req(tiles.every(t=>t&&t.status==='ready'&&t.detail&&t.detailSince!==undefined&&
    t.local.uniforms.detailClock.value-t.detailSince>=.38&&t.local.uniforms.hasDetail.value===1&&
    t.local.uniforms.detailMap.value===t.detail&&t.detail.colorSpace===T.NoColorSpace&&t.detail.flipY===false&&t.detail.image instanceof ImageBitmap&&t.detail.image.width===640&&t.detail.image.height===640&&
    kingsStockDetailReceipt.get(t.detail)?.id===t.id&&kingsStockDetailReceipt.get(t.detail)?.sha===fingerprint[t.id]&&
    t.detail.version>0&&!!(r.properties.get(t.detail) as {__webglTexture?:WebGLTexture}).__webglTexture&&
    (r.properties.get(t.detail) as {__version?:number}).__version===t.detail.version),'four dated input textures not currently settled on the real renderer');
  const t=tiles.slice(2) as Tile[];
  req(t.every(x=>x.lod===112&&!x.relief&&x.fine?.visible&&x.fine.parent===s&&x.fine.material===x.local&&!x.coarse.visible&&w.nativeRegularGroundStill(x.id,x.fine.geometry)),'invalid regular native old land owner');
  req(t.every((x,j)=>x.id===owners[j]),'wrong candidates');
  const cover=coverStage?.source;
  req(cover&&cover===w.cover&&coverStage?.sha===COVER_SHA,'unknown decoded original cover');
  const coverMap=t[0].local.uniforms.coverMap.value as T.Texture;
  if(!(coverMap instanceof T.DataTexture))throw Error('original cover is not stock DataTexture');
  const rawBox=coverPixels(cover!);
  req(coverMap instanceof T.DataTexture&&coverMap.image.data===cover!.bytes&&coverMap.image.width===cover!.width&&
    coverMap.image.height===cover!.height&&coverMap.format===T.RGFormat&&t[1].local.uniforms.coverMap.value===coverMap&&
    rawBox.every(([a,b])=>a===10&&b===255),'unknown shared original dry-cover image or support bytes');
  const source=t.map(x=>x.fine!.geometry);
  const attrOwners=source.map(g=>[g.getAttribute('position'),g.getAttribute('uv'),g.hasAttribute('normal')?g.getAttribute('normal'):null,g.index] as const);
  const armedAttributes=attrOwners.map(row=>row.map(a=>({a,buffer:a?.array??null,v:version(a)})));
  const scopeStill=()=>{
   req(w.cover===cover&&t.every(q=>q.local.uniforms.coverMap.value===coverMap)&&
    coverMap.image.data===cover!.bytes&&JSON.stringify(coverPixels(cover!))===JSON.stringify(rawBox),'original cover owner changed mid-frame');
   for(const [i,g]of source.entries()){
    const current=[g.getAttribute('position'),g.getAttribute('uv'),g.hasAttribute('normal')?g.getAttribute('normal'):null,g.index];
    req(t[i].fine?.geometry===g&&armedAttributes[i].every((x,j)=>x.a===current[j]&&x.buffer===(current[j]?.array??null)&&x.v===version(current[j])),'original ground P/UV/N/E pointer, buffer or version changed');
   }
  };
  const sig=()=>{
   return tiles.map(t=>{const q=t!,m=q.local;return{
    id:q.id,renderBounds:[q.x0,q.z0,q.w,q.d],owner:q.fine?.uuid??null,programSource:m.uuid,
    status:q.status,lod:q.lod,seams:q.seams??null,ready:q.detailSince,
    clock:m.uniforms.detailClock.value,readyValue:m.uniforms.detailReady.value,cardinal:m.uniforms.detailCardinal.value.toArray(),
    diagonal:m.uniforms.detailDiagonal.value.toArray(),detailBox:m.uniforms.detailBox.value.toArray(),
    image:q.detail!.uuid,verified:kingsStockDetailReceipt.get(q.detail!),textureEpoch:[q.detail!.version,q.detail!.source.version],
    originalSampler:[q.detail!.minFilter,q.detail!.magFilter,q.detail!.anisotropy,q.detail!.wrapS,q.detail!.wrapT]};});
  };
  const identity=sig(),cuts=t.map(cut),original=r.renderBufferDirect;
  const nativeIds=new WeakMap<object,number>();let serial=0;
  const nativeId=(x:object)=>{let v=nativeIds.get(x);if(v===undefined){v=++serial;nativeIds.set(x,v);}return v;};
  const render=(mode:Mode|'old'|'restore',pick?:number)=>{
   scopeStill();
   const count=[0,0];const ordered:string[]=[],linked:unknown[]=[];
   let inside=-1;
   const ordinaryElements=gl.drawElements,ordinaryInstances=gl.drawElementsInstanced;
   const note=()=>{
    if(inside<0)return;
    const g=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram|null;
    const vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject|null;
    if(!g||!vao||gl.getProgramParameter(g,gl.LINK_STATUS)!==true)throw Error('missing real linked original land program/VAO');
    const readSampler=(label:string,expected:T.Texture)=>{
     const u=gl.getUniformLocation(g,label);
     if(!u)throw Error('unlinked original land sampler '+label);
     const unit=gl.getUniform(g,u) as number,prior=gl.getParameter(gl.ACTIVE_TEXTURE) as number;
     req(Number.isInteger(unit)&&unit>=0&&unit<gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS),'invalid real sampler unit');
     let source:WebGLTexture|null=null;
     try{gl.activeTexture(gl.TEXTURE0+unit);source=gl.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture|null;}
     finally{gl.activeTexture(prior);}
     const props=r.properties.get(expected) as {__webglTexture?:WebGLTexture;__version?:number};
     if(!source||source!==props.__webglTexture||props.__version!==expected.version)throw Error('actual native sampler is not original '+label);
     return {source:nativeId(source),unit};
    };
    const d=readSampler('detailMap',t[inside].detail!),wet=readSampler('coverMap',coverMap);
    linked.push([t[inside].id,nativeId(g),nativeId(vao),d.source,d.unit,wet.source,wet.unit,
      gl.getParameter(gl.DEPTH_WRITEMASK),gl.isEnabled(gl.DEPTH_TEST)]);
   };
   gl.drawElements=function(...a:Parameters<WebGL2RenderingContext['drawElements']>){
    note();return ordinaryElements.apply(gl,a);
   };
   gl.drawElementsInstanced=function(...a:Parameters<WebGL2RenderingContext['drawElementsInstanced']>){
    note();return ordinaryInstances.apply(gl,a);
   };
   r.renderBufferDirect=(...a)=>{
    const [camera,scene,g,m,obj,group]=a;req(camera===c&&scene===s&&r.getRenderTarget()===null,'unexpected nested camera');
    ordered.push([g.uuid,m.uuid,obj.uuid,group?.materialIndex??-1].join('/'));
    const j=t.findIndex(x=>x.fine===obj);
    if(j>=0){
     req(g===source[j]&&m===t[j].local&&group==null,'foreign default land program');
     count[j]++;
     if(mode!=='old'&&mode!=='restore'&&(pick===undefined||j===pick))a[3]=opt(t[j].local,mode);
    }
    const k=inside;inside=j;
    try{return original.apply(r,a);}finally{inside=k;}
   };
   try{draw();}finally{r.renderBufferDirect=original;gl.drawElements=ordinaryElements;gl.drawElementsInstanced=ordinaryInstances;}
   req(count.every(x=>x===1)&&linked.length===2&&gl.getError()===gl.NO_ERROR,'missing exact ordinary submitted land owner');
   const pixels=new Uint8Array(1200*760*4);
   gl.readPixels(0,0,1200,760,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   req(gl.getError()===gl.NO_ERROR,'cannot read actual native DEFAULT framebuffer');
   return {png:r.domElement.toDataURL(),nativeRGBAFromBottom:H(pixels),ordered,linked,calls:r.info.render.calls,tris:r.info.render.triangles};
  };
  const old=render('old');drew=true;
  const arms:Record<string,ReturnType<typeof render>>={old};
  try{
   arms.off=render('off');
   for(const j of [0,1])for(const cfg of ['roleA','roleB','settledA','settledB']as const)arms[cfg+j]=render(cfg,j);
   arms.raw=render('raw');arms.baseOnly=render('baseOnly');
  }finally{arms.restore=render('restore');}
  scopeStill();
  req(JSON.stringify(sig())===JSON.stringify(identity),'original land/receipt state changed');
  const signatures=Promise.all(t.map(async (x,j)=>{
   const m=x.local,g=source[j],p=g.getAttribute('position'),uv=g.getAttribute('uv');
   const [position,tex,indices,normal,shader]=await Promise.all([attr(p),attr(uv),attr(g.index!),
    g.hasAttribute('normal')?attr(g.getAttribute('normal')):Promise.resolve(null),H(new TextEncoder().encode(m.vertexShader+'\n'+m.fragmentShader))]);
   return {id:x.id,position,tex,indices,normal,shader,matrixWorld:x.fine!.matrixWorld.elements.slice()};
  }));
  frames.push({progress:D,threshold,sourceIds:ids,signatures,identity,cuts,arms,begin,cover:{sha:COVER_SHA,box,rawBox,texture:coverMap.uuid,version:coverMap.version,sourceVersion:coverMap.source.version},armedVersions:armedAttributes.map(a=>a.map(b=>b.v)),
   trueFlight:{...f},eye:c.position.toArray(),P:c.projectionMatrix.elements.slice(),V:c.matrixWorldInverse.elements.slice()});
  return true;
 }catch(e){
  error=String(e);state={route,mode,view,t:f.time,d:D,begin,error,frames:frames.length};
  return drew;
 }
}
Object.assign(window,{__kingsOriginalEdge:()=>state,__kingsOriginalEdgeFrames:frames});

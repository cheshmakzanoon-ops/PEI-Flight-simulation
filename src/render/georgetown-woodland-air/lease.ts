import * as T from 'three';
import type {Vegetation} from '../vegetation.ts';
import {olearyLinkPrograms} from '../oleary-railway/program-gate.ts';
import {scopedMaterialDraw} from '../seacow-clay-preview/material-draw-scope.ts';
import {makeForestAir,stockCrownMaterial,FOREST_SOURCE} from './material.ts';
import {ForestRosterLock} from './roster.ts';import {confirmForestAtlas,loadedForestImage,textHash} from './atlas.ts';
const identity=new T.Matrix4();
const rosterName=(a:object)=>Object.keys(a).sort().join(',');
export async function warmForest(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,v:Vegetation,signal:AbortSignal,warm:()=>boolean,owns:()=>boolean,livePath:()=>boolean){
 const b=v.stockBordenCanopyOwners();if(!b||!warm()||signal.aborted)return;
 const m=b.crown.material,g=b.crown.geometry,shadow=b.shadow,shadowMat=shadow.material,o=b.crown,gl=renderer.getContext();
 if(!stockCrownMaterial(m)||!g.isInstancedBufferGeometry||rosterName(g.attributes)!=='hedgeGround,position,shape,stem,uv'||
   g.morphAttributes&&Object.keys(g.morphAttributes).length||g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||
   b.crown.name!=='Mixed woodland canopies'||shadow.name!=='Canopy ground shadows'||b.crown.frustumCulled||shadow.frustumCulled||
   b.crown.onBeforeRender!==T.Object3D.prototype.onBeforeRender||b.crown.onAfterRender!==T.Object3D.prototype.onAfterRender)return;
 const pa=g.getAttribute('position') as T.BufferAttribute,uv=g.getAttribute('uv')as T.BufferAttribute,e=g.index;
 const sa=g.getAttribute('stem')as T.InstancedBufferAttribute,ha=g.getAttribute('shape')as T.InstancedBufferAttribute,ga=g.getAttribute('hedgeGround')as T.InstancedBufferAttribute;
 if(!e||!(e.array instanceof Uint16Array)||Array.from(e.array).join(',')!=='0,2,1,2,3,1'||e.count!==6||e.normalized||
  Array.from(pa.array).join(',')!=='-0.5,0.5,0,0.5,0.5,0,-0.5,-0.5,0,0.5,-0.5,0'||Array.from(uv.array).join(',')!=='0,1,1,1,0,0,1,0'||
  pa.itemSize!==3||uv.itemSize!==2||pa.normalized||uv.normalized||!(pa.array instanceof Float32Array)||!(uv.array instanceof Float32Array)||
  ![sa,ha,ga].every((a,i)=>a.isInstancedBufferAttribute&&a.array instanceof Float32Array&&a.meshPerAttribute===1&&!a.normalized&&a.itemSize===(i===0?3:4)&&a.count===45000))return;
 const uniforms=m.uniforms,texU=uniforms.canopy,sunU=uniforms.canopySun,tex=texU.value as T.Texture,source=tex.source,img=loadedForestImage(tex),sun=sunU.value,
 matVersion=m.version,srcVersion=source.version,texVersion=tex.version,uvVer=uv.version,pVer=pa.version,indexVer=e.version,
 ea=e.array,pa0=pa.array,ua=uv.array,stemA=sa.array,shapeA=ha.array,hedgeA=ga.array,defs=m.defines,shadowV=shadowMat.vertexShader,shadowF=shadowMat.fragmentShader;
 if(!img||rosterName(defs)!==''||tex.colorSpace!==T.SRGBColorSpace||tex.anisotropy!==2||!tex.generateMipmaps||
  tex.mapping!==T.UVMapping||tex.wrapS!==T.ClampToEdgeWrapping||tex.wrapT!==T.ClampToEdgeWrapping||tex.minFilter!==T.LinearMipmapLinearFilter||tex.magFilter!==T.LinearFilter||!tex.flipY||tex.premultiplyAlpha||tex.mapping!==T.UVMapping)return;
 const url=img.currentSrc;
 const coat=makeForestAir(m);if(!coat)return;let retained=false,dead=false;
 const lock=new ForestRosterLock();let activeRoots=0;
 const registered=()=>{
  if(dead||signal.aborted||!owns()||gl.isContextLost()||renderer.getContext()!==gl||o.parent!==scene||shadow.parent!==scene||!o.visible||!shadow.visible||
   o.geometry!==g||o.material!==m||shadow.geometry!==g||shadow.material!==shadowMat||shadowMat.vertexShader!==shadowV||shadowMat.fragmentShader!==shadowF||
   o.onBeforeRender!==T.Object3D.prototype.onBeforeRender||o.onAfterRender!==T.Object3D.prototype.onAfterRender||!o.matrixWorld.equals(identity)||!shadow.matrixWorld.equals(identity)||
   Object.keys(g.attributes).length!==5||Object.keys(g.morphAttributes).length!==0||g.morphTargetsRelative||
   (g as typeof g&{indirect?:unknown}).indirect!=null||g.index!==e||e.array!==ea||e.version!==indexVer||g.drawRange.start!==0||g.drawRange.count!==Infinity||g.groups.length||
   g.getAttribute('position')!==pa||pa.array!==pa0||pa.version!==pVer||g.getAttribute('uv')!==uv||uv.array!==ua||uv.version!==uvVer||
   g.getAttribute('stem')!==sa||g.getAttribute('shape')!==ha||g.getAttribute('hedgeGround')!==ga||sa.array!==stemA||ha.array!==shapeA||ga.array!==hedgeA||
   m.version!==matVersion||!stockCrownMaterial(m)||m.uniforms!==uniforms||m.defines!==defs||Object.keys(defs).length!==0||
   m.uniforms.canopy!==texU||m.uniforms.canopySun!==sunU||texU.value!==tex||sunU.value!==sun||
   coat.uniforms.canopy!==texU||coat.uniforms.canopySun!==sunU||tex.source!==source||source.version!==srcVersion||tex.version!==texVersion||
   tex.image!==img||img.currentSrc!==url||!img.complete||img.naturalWidth!==1024||img.naturalHeight!==512||tex.colorSpace!==T.SRGBColorSpace||tex.anisotropy!==2||
   tex.mapping!==T.UVMapping||tex.wrapS!==T.ClampToEdgeWrapping||tex.wrapT!==T.ClampToEdgeWrapping||tex.minFilter!==T.LinearMipmapLinearFilter||tex.magFilter!==T.LinearFilter||!tex.flipY||tex.premultiplyAlpha||!tex.generateMipmaps)return false;
  const r=v.ordinarySceneryCrownRoster();
  if(r.stock!==shadow||r.stems!==stemA||r.shapes!==shapeA||r.total!==g.instanceCount)return false;
  const n=lock.check(r,{stem:sa.version,shape:ha.version,hedge:ga.version});if(n===undefined)return false;
  activeRoots=n;if(coat.uniforms.peiForestStop.value!==r.original){coat.uniforms.peiForestStop.value=r.original;coat.uniformsNeedUpdate=true;}return true;
 };
 try{
  if(!registered())return;
  const digests=await Promise.all([textHash(m.vertexShader),textHash(m.fragmentShader),confirmForestAtlas(tex,signal,warm)]);
  if(digests[0]!==FOREST_SOURCE.vertex||digests[1]!==FOREST_SOURCE.fragment||digests[2]!==true||!warm()||!registered())return;
  const proxy=new T.Group();proxy.add(new T.Mesh(g,coat));const link=await olearyLinkPrograms(renderer,camera,scene,1,false,4000)(proxy,signal);
  if(!link?.()||!warm()||!registered())return;
  const valid=()=>registered()&&link()&&!renderer.xr.enabled&&!renderer.xr.isPresenting&&renderer.getRenderTarget()===null&&!scene.overrideMaterial;
  const draw=(submit:()=>void)=>{
   if(!activeRoots||Math.hypot(Math.max(50112-camera.position.x,0,camera.position.x-50688),Math.max(34368-camera.position.z,0,camera.position.z-34944))>=2048){submit();return 'culled' as const;}
   const before=renderer.renderBufferDirect;let wrapper:typeof before|undefined;
   return scopedMaterialDraw(renderer,()=>{wrapper=renderer.renderBufferDirect;submit();},o,coat,a=>wrapper!==before&&renderer.renderBufferDirect===wrapper&&livePath()&&a[2]===g&&a[3]===m&&a[5]==null&&registered(),valid,
     a=>a[0]===camera&&a[1]===scene&&renderer.getRenderTarget()===null&&!gl.isContextLost());
  };
  retained=true;return {receiver:o,chosenMaterial:coat,valid,draw,stats:()=>({activeRoots,scans:lock.scans}),dispose(){if(!dead){dead=true;coat.dispose();}}};
 }finally{if(!retained)coat.dispose();}
}

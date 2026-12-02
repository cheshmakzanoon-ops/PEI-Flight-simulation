/** Detached, optional local material hook. Does not mount, paint or stream by construction. */
import {BufferGeometry,BufferAttribute,Mesh,MeshStandardMaterial,DoubleSide,LessEqualDepth,CustomBlending,AddEquation,OneFactor,ZeroFactor,
 type Camera,type Scene,type WebGLRenderer,type Material,type Object3D} from 'three';
import {KEY,SPAN,replaceAsphaltColorOnly} from './material.ts';
import {pickServiceGeometryAtRSlot,type ServiceRoadPick} from '../oleary-service-link/road-slot.ts';
const VERTICES=5532;
const pin={
 position:['19a8fc5b802c81d19f48ee93de82fcfe71f75a918a0aebb3dc2efc0fcb5dd0de',3,Float32Array],
 normal:['e069de1f7e8c728c06fd8d0300a211ed3373e9bdea4d97e9e6c64438f0ab7395',3,Float32Array],
 color:['08fed1fbc49a5d6c56213f07fe590226325ea981cdcf6946eddb19d03e8eea15',3,Float32Array],
 roadSurface:['3eb67b7d62eb41b47de87c5f61b4d78a4257a34e919d7a31dd17546e5bafb830',2,Int8Array]
} as const;
const ATS=Object.keys(pin) as Array<keyof typeof pin>;
const world=[1,0,0,0,0,1,0,0,0,0,1,0,-77500,0,-22500,1];
export const OLEARY_ROAD_SOURCE='72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1';
const TARGET='oleary-railway-low';
const sha=async (x:ArrayBufferView)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(new Uint8Array(x.buffer,x.byteOffset,x.byteLength)))),b=>b.toString(16).padStart(2,'0')).join('');
type Gate={route:()=>string;source:()=>string|undefined;current:()=>boolean;context:()=>boolean};
const shape=(g:BufferGeometry)=>g.index===null&&!g.indirect&&!g.groups.length&&!Object.keys(g.morphAttributes).length&&
 g.drawRange.start===0&&g.drawRange.count===Infinity&&Object.keys(g.attributes).length===ATS.length;
const spatial=(m:Mesh)=>m.matrixWorld.elements.every((f,i)=>f===world[i]);
function state(m:MeshStandardMaterial){
 return [m.side,m.vertexColors,m.depthTest,m.depthWrite,m.depthFunc,m.opacity,m.alphaToCoverage,m.transparent,m.blending,
  m.blendEquation,m.blendEquationAlpha,m.blendDst,m.blendSrc,m.blendSrcAlpha,m.blendDstAlpha,m.polygonOffset,m.polygonOffsetFactor,
 m.polygonOffsetUnits,m.alphaHash,m.alphaTest,m.wireframe,m.visible,m.colorWrite,m.onBeforeCompile,m.customProgramCacheKey,m.version];
}
export function matchesOlearyMaterialABI(m:unknown){
 return m instanceof MeshStandardMaterial&&m.customProgramCacheKey()===KEY&&m.side===DoubleSide&&m.vertexColors&&
  m.depthTest&&m.depthWrite&&m.depthFunc===LessEqualDepth&&m.opacity===1&&m.alphaToCoverage&&!m.transparent&&
  m.blending===CustomBlending&&m.blendEquation===AddEquation&&m.blendEquationAlpha===AddEquation&&m.blendSrc===OneFactor&&
  m.blendDst===ZeroFactor&&m.blendSrcAlpha===ZeroFactor&&m.blendDstAlpha===OneFactor&&m.polygonOffset&&m.polygonOffsetFactor===-2&&
  m.polygonOffsetUnits===-2&&!m.alphaHash&&m.alphaTest===0&&!m.wireframe&&m.visible&&m.colorWrite;
}
export async function prepareDetachedOlearyRoad(owner:Mesh<BufferGeometry,MeshStandardMaterial>,g:Gate){
 const geo=owner.geometry,base=owner.material,group=owner.parent;
 const permitted=()=>!!group?.visible&&g.route()===TARGET&&g.source()===OLEARY_ROAD_SOURCE&&g.context()&&g.current();
 if(!permitted()||group?.name!=='PEI National Road Network'||!spatial(owner)||!shape(geo)||!matchesOlearyMaterialABI(base))return;
 const items=ATS.map(k=>({k,a:geo.getAttribute(k),p:pin[k]}));
 if(!items.every(({k,a,p})=>a instanceof BufferAttribute&&a.array instanceof p[2]&&a.count===VERTICES&&a.itemSize===p[1]&&a.normalized===(k==='roadSurface')))return;
 const refs=items.map(({a})=>({attr:a,array:a.array,version:(a as BufferAttribute).version}));
 const snap=state(base);
 const oldLive=()=>owner.visible&&owner.parent===group&&owner.material===base&&owner.geometry===geo&&shape(geo)&&spatial(owner)&&permitted()&&
  items.every(({k,a},i)=>geo.getAttribute(k)===a&&a.array===refs[i].array&&(a as BufferAttribute).version===refs[i].version)&&
  state(base).every((x,i)=>Object.is(x,snap[i]));
 const digests=await Promise.all(refs.map(({array})=>sha(array)));
 if(!oldLive()||!digests.every((x,i)=>x===items[i].p[0]))return;
 const road=geo.getAttribute('roadSurface').array as Int8Array;
 for(let n=SPAN.lo;n<SPAN.hi;n++)if(road[2*n+1]!==64)return;
 const material=base.clone(),gain={value:0},hook=base.onBeforeCompile;
 let grammarRejected=false;
 material.onBeforeCompile=(p,r)=>{
  hook.call(base,p,r);
  const s=replaceAsphaltColorOnly(p.vertexShader,p.fragmentShader);
  if(!s){grammarRejected=true;return;} // Leave the original shader intact on an unexpected composer.
  p.vertexShader=s.vertex;p.fragmentShader=s.fragment;p.uniforms.olAsphaltRecoveredGain=gain;
 };
 material.customProgramCacheKey=()=>KEY+'|oleary-recovered-metre-oxidation';
 let retired=false,active=false,disposed=false;
 function free(){if(disposed)return;disposed=true;material.dispose();}
 return {material,oldLive,retire(){retired=true;if(!active)free();},
  draw(renderer:WebGLRenderer,scene:Scene,camera:Camera,paint:()=>void,level:0|1,servicePick?:ServiceRoadPick){
   if(retired||active||!oldLive()){paint();return false;}
   const original=renderer.renderBufferDirect;
   let draws=0;
   const dispatch=function(this:WebGLRenderer,c:Camera,s:Scene,geometry:BufferGeometry,m:Material,obj:Object3D,grp:Parameters<WebGLRenderer['renderBufferDirect']>[5]){
    if(obj===owner&&s===scene&&c===camera&&geometry===geo&&m===base&&oldLive()&&!retired){
      draws++;
      // The original sorted R slot owns the released pavement material/gain.
      // An admitted local link may extend only its geometry argument.
      const borrowed=servicePick&&draws===1&&this===renderer&&grp===null?
       pickServiceGeometryAtRSlot(renderer,scene,camera,owner,geo,base,servicePick):undefined;
      return original.call(this,c,s,borrowed??geometry,material,obj,grp);
    }
    return original.call(this,c,s,geometry,m,obj,grp);
   };
   renderer.renderBufferDirect=dispatch;gain.value=level;active=true;
   try{paint();return draws===1&&!grammarRejected;}
   finally{
    if(renderer.renderBufferDirect===dispatch)renderer.renderBufferDirect=original;
    gain.value=0;active=false;if(retired)free();
   }
  }};
}

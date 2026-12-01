import {ShaderMaterial,Texture} from 'three';
import {programPins,assignment,helpers,siding,joinery} from './roadside-shader-pieces.ts';
export const ROADSIDE_GAIN='srsRoadsideV3On';
type Program=Readonly<{vertex:string;fragment:string}>;
const VARY='varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;';
const VERT=' attribute float topFlag, facadeStyle;';
const POSITION='gl_Position=projectionMatrix*viewMatrix*p;';
const DEPTH='#include <logdepthbuf_vertex>';
const LIGHT=' c*=.61+.51*k;';
const once=(s:string,a:string,b:string)=>s.split(a).length===2?s.replace(a,()=>b):undefined;
export function composeSourisRoadside(base:Program):Program|undefined{
 const va=once(base.vertex,VERT,VERT+[
  '', 'uniform highp float '+ROADSIDE_GAIN+';', 'flat out highp int peiWall;', 'varying highp vec2 peiWindow;',
  'flat out highp int peiV3House;', 'varying highp vec4 peiV3Join;',' '
 ].join('\n'));
 const v=va&&once(va,POSITION,assignment+[
  '', 'bool peiV3Tail=(gl_VertexID>=23877&&gl_VertexID<24621&&topFlag==0.&&facadeStyle==0.);',
  'peiV3House=peiV3Tail?(gl_VertexID<24333?1:2):0;', 'peiV3Join=peiV3Tail?homeFinish:vec4(0.);',' '
 ].join('\n')+POSITION);
 const vertex=v&&once(v,DEPTH,DEPTH+'\n if(gl_VertexID>=23877&&gl_VertexID<24621&&'+ROADSIDE_GAIN+'!=1.)gl_Position=vec4(0.,0.,2.,1.);\n');
 const fa=once(base.fragment,VARY,VARY+helpers+'\n flat in highp int peiV3House;\n varying highp vec4 peiV3Join;\n');
 const fragment=fa&&once(fa,LIGHT,siding+'\n }\n if('+ROADSIDE_GAIN+'==1.&&peiV3House>0){\n'+joinery+'\n }\n '+LIGHT);
 return vertex&&fragment?{vertex,fragment}:undefined;
}
const opacity=(m:ShaderMaterial)=>m instanceof ShaderMaterial&&m.visible&&!m.transparent&&m.depthTest&&m.depthWrite&&m.vertexColors&&m.colorWrite&&
 m.opacity===1&&!m.alphaToCoverage&&!m.alphaHash&&!m.wireframe&&!m.polygonOffset;
const texture=(m:ShaderMaterial)=>m.uniforms.capMap75?.value;
const safe=(fn:()=>boolean)=>{try{return fn()===true;}catch{return false;}};
const sha=async (s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),
 v=>v.toString(16).padStart(2,'0')).join('');
/** Same live roof and existing school uniforms. Only two reviewed façade spans
 * get the local shader and only during their actual selected Q draw. */
export async function prepareRoadsideMaterial(base:ShaderMaterial,owner:()=>boolean,
 link:(material:ShaderMaterial,signal:AbortSignal)=>Promise<(()=>boolean)|undefined>,signal:AbortSignal){
 if(!globalThis.crypto?.subtle||signal.aborted||!safe(owner)||!opacity(base))return;
 const tex=texture(base);
 if(!(tex instanceof Texture)||!base.uniforms.capGain75||!base.uniforms.srsV5CutPermit||
    base.uniforms.srsWestLive?.value!==1||base.uniforms.q822CompactWeatherOn?.value!==0)return;
 const vertex=base.vertexShader,fragment=base.fragmentShader,u=base.uniforms,source=tex.source,version=base.version;
 const parentStill=()=>safe(owner)&&opacity(base)&&base.uniforms===u&&base.version===version&&
  texture(base)===tex&&tex.source===source&&base.vertexShader===vertex&&base.fragmentShader===fragment&&
  u.srsWestLive?.value===1&&u.q822CompactWeatherOn?.value===0;
 const art=composeSourisRoadside({vertex,fragment});
 if(!art||u[ROADSIDE_GAIN])return;
 const got=await Promise.all([vertex,fragment,art.vertex,art.fragment].map(sha));
 if(![...programPins.parent,...programPins.roadside].every((p,i)=>got[i]===p)||signal.aborted||!parentStill())return;
 const uniforms=Object.entries(u),gain={value:0};
 const m=new ShaderMaterial().copy(Object.create(base,{uniforms:{value:{}}}) as ShaderMaterial);
 const target:ShaderMaterial['uniforms']=m.uniforms={...u,[ROADSIDE_GAIN]:gain};
 m.vertexShader=art.vertex;m.fragmentShader=art.fragment;
 const mv=m.version;let keep=false,alive=true;
 try{
  const linked=await link(m,signal);
  const current=()=>alive&&!!linked&&safe(linked)&&parentStill()&&opacity(m)&&m.uniforms===target&&m.version===mv&&
   m.vertexShader===art.vertex&&m.fragmentShader===art.fragment&&m.uniforms[ROADSIDE_GAIN]===gain&&
   Object.keys(target).length===uniforms.length+1&&Object.keys(u).length===uniforms.length&&
   uniforms.every(([k,p])=>u[k]===p&&target[k]===p)&&(gain.value===0||gain.value===1);
  if(!current()||signal.aborted)return;
  keep=true;
  return Object.freeze({material:m,current,gain,dispose(){if(alive){alive=false;gain.value=0;m.dispose();}}});
 }catch{return;}finally{if(!keep)m.dispose();}
}

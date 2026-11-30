/** Offline expanded ABI form only. Historical native shader is not a Q733 draw. */
import {readFileSync as read} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {ShaderLib,ShaderChunk} from 'three';
import {TERMINAL_VDECL,TERMINAL_VBODY,TERMINAL_FDECL,TERMINAL_FCOLOR,TERMINAL_FNORMAL,attachTerminalFinish} from './terminal-shader.ts';
const h=x=>createHash('sha256').update(x).digest('hex');
const banks={
 vertex:['reference/old-shape.vert','156c6c6bf9a026cbcac972ae1ba87a902a131ad3f66ae37c0a4e2fabe2849902'],
 fragment:['reference/old-shape.frag','e8e3ce360a603f167316063d7e8ae74a0ab54269e01afed8c47ba7db321a4a45'],
};
const get=k=>{const[f,s]=banks[k],a=read(f,'utf8');assert.equal(h(a),s);return a;};
const ranged=(a,from,to,newer)=>{
 const i=a.indexOf(from),j=a.indexOf(to,i+from.length);
 assert(i>=0&&j>i&&i===a.lastIndexOf(from)&&j===a.lastIndexOf(to));
 return a.slice(0,i)+newer+a.slice(j);
};
const once=(s,p,a)=>{
 const i=s.indexOf(p);assert(i>=0&&i===s.lastIndexOf(p));return s.slice(0,i)+a+s.slice(i+p.length);
};
const rawV=get('vertex'),rawF=get('fragment');
const prepared=k=>once(once(k,'#define DOUBLE_SIDED','#define USE_COLOR'), '#define SHADER_NAME broadway-three-literal-runs-detached-wear-v1','#define SHADER_NAME broadbandCpuTerminalAbi');
const vertex=(a,b)=>{
 let o=ranged(prepared(rawV),'\n attribute vec2 walkUVLab;','\n#ifdef USE_BATCHING\n\t#if ! defined( GL_ANGLE_multi_draw )',a);
 return ranged(o,'\n bwyV2UV=walkUVLab;','\n#ifdef USE_MORPHTARGETS\n\ttransformed *= morphTargetBaseInfluence;',b);
};
const fragment=(a,b,n)=>{
 let o=ranged(prepared(rawF),'\n varying float bwyMultiRunStation;','\n#ifdef DITHERING\n\tvec3 dithering(',a);
 o=once(o,'\n diffuseColor.rgb=bwyV2Weathered(diffuseColor.rgb,bwyV2UV,bwyV2Role);\n',b);
 return once(o,ShaderChunk.normal_fragment_maps,ShaderChunk.normal_fragment_maps+n);
};
const oldV=vertex('',''),oldF=fragment('','','');
const V=vertex(TERMINAL_VDECL,TERMINAL_VBODY),F=fragment(TERMINAL_FDECL,TERMINAL_FCOLOR,TERMINAL_FNORMAL);
const live=attachTerminalFinish(ShaderLib.standard.vertexShader,ShaderLib.standard.fragmentShader);
assert(live&&V.includes(TERMINAL_VDECL)&&V.includes(TERMINAL_VBODY)&&F.includes(TERMINAL_FDECL)&&F.includes(TERMINAL_FCOLOR)&&F.includes(TERMINAL_FNORMAL));
for(const s of [oldV,oldF,V,F])assert(s.startsWith('#version 300 es')&&!s.includes('bwyV2')&&!s.includes('#define DOUBLE_SIDED')&&s.includes('#define USE_COLOR'));
console.log(JSON.stringify({oldV,oldF,V,F,hashes:{historicalV:h(rawV),historicalF:h(rawF),neutralAbiV:h(oldV),neutralAbiF:h(oldF),
 expandedTerminalV:h(V),expandedTerminalF:h(F),r187HookedV:h(live.vertexShader),r187HookedF:h(live.fragmentShader)}}));

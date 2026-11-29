/** One private detached studio material study. No runtime game imports. */
import * as T from 'three';
import {buffer,fit,origin} from '../model-source/envelope.ts';
import {ELMIRA_PACKET} from '../vendor/runtime/elmira.generated.ts';
const role='studio/existing six historic-geometry seam closures (not measured)';
const host='36 measured faces / fixed original pose';
const BASE=0x535a53;
const expectedP=buffer(ELMIRA_PACKET.upper.position).slice(108*3*4);
const typed=(a:T.BufferAttribute)=>new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);
const equal=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const q=new T.BufferGeometry();
q.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(expectedP.slice().buffer),3));q.computeVertexNormals();
const expectedN=typed(q.getAttribute('normal') as T.BufferAttribute).slice();
q.dispose();
const U=fit.world.worldXZPerU,V=fit.world.worldXZPerV,D=U[0]*V[1]-U[1]*V[0];
export const MONITOR_BOXES=Object.freeze([[.56,1.51],[1.58,1.51]].map(c=>Object.freeze(c as [number,number])));
export const MONITOR_FRAME_SIZE=Object.freeze([.87,.55]as const);
const cname=(a:number,b:number)=>[a,b].map(x=>x.toFixed(5)).join(',');
const box0=cname(...MONITOR_BOXES[0]),box1=cname(...MONITOR_BOXES[1]);
const frames=cname(MONITOR_FRAME_SIZE[0]*.5,MONITOR_FRAME_SIZE[1]*.5);
const hex=(v:number)=>{const c=new T.Color(v);return c.toArray().map(x=>x.toFixed(8)).join(',');};
export const MONITOR_PROGRAM_KEY='elmira-studio-monitor-only-r187-draft1';
function splice(old:string,token:string,body:string){
 if(old.indexOf(token)<0||old.indexOf(token)!==old.lastIndexOf(token))throw Error('Unexpected original studio material chunk');
 return old.replace(token,token+'\n'+body);
}
type ShaderSource={vertexShader:string;fragmentShader:string};
export function withMonitorShader<T extends ShaderSource>(original:T):T{
 const v0=splice(original.vertexShader,'#include <common>','varying vec2 elmiraMonitorST;\nflat out int elmiraMonitorFace;');
 const v=splice(v0,'#include <begin_vertex>',`elmiraMonitorST = vec2(dot(position.xz, vec2(${(V[1]/D).toFixed(12)}, ${(-V[0]/D).toFixed(12)})), position.y);
 elmiraMonitorFace = gl_VertexID / 3;`);
 const f0=splice(original.fragmentShader,'#include <common>',`
 varying vec2 elmiraMonitorST;
 flat in int elmiraMonitorFace;
 // One hard architectural shape, filtered continuously in the original chart.
 float elmiraRect(vec2 p, vec2 c, vec2 r, vec2 dd) {
   vec2 d = r - abs(p - c);
   vec2 a = smoothstep(-dd, dd, d);
   return a.x * a.y;
 }
 `);
 const f1=splice(f0,'#include <color_fragment>',`
 float elmiraGlassAmount = 0.0;
 vec2 elmiraMonitorWidth = fwidth(elmiraMonitorST);
 vec2 elmiraAA = max(0.55 * elmiraMonitorWidth, vec2(0.00012));
 if (elmiraMonitorFace >= 1 && elmiraMonitorFace <= 5) {
   vec2 p = elmiraMonitorST;
   vec2 centre0 = vec2(${box0});
   vec2 centre1 = vec2(${box1});
   float w = max(elmiraRect(p, centre0, vec2(${frames}), elmiraAA),
                 elmiraRect(p, centre1, vec2(${frames}), elmiraAA));
   float inner = max(elmiraRect(p, centre0, vec2(0.3525,0.1885), elmiraAA),
                     elmiraRect(p, centre1, vec2(0.3525,0.1885), elmiraAA));
   float sill = max(elmiraRect(p, centre0 + vec2(0.,-0.231), vec2(0.425,0.026), elmiraAA),
                    elmiraRect(p, centre1 + vec2(0.,-0.231), vec2(0.425,0.026), elmiraAA));
   float strip = max(elmiraRect(p, centre0, vec2(0.021,0.187), elmiraAA),
                     elmiraRect(p, centre1, vec2(0.021,0.187), elmiraAA));
   // Worn broad timber courses. Damped analytically when underresolved.
   float q = 4.45 * (p.y - 0.04);
   float woodReach = 1. - smoothstep(0.06, 0.22, 4.45*elmiraMonitorWidth.y);
   vec3 wood = diffuseColor.rgb * (0.994 + woodReach*0.046*cos(q*6.2831853));
   vec3 timber = mix(vec3(${hex(0x393e36)}), vec3(${hex(0x59615b)}), sill);
   vec3 glaze = mix(vec3(${hex(0x293840)}), vec3(${hex(0x4b575a)}), 0.73*smoothstep(1.30,1.69,p.y));
   elmiraGlassAmount = min(inner,w) * (1. - strip);
   diffuseColor.rgb = mix(mix(wood,timber,w),glaze,elmiraGlassAmount);
 }`);
 const f=splice(f1,'#include <roughnessmap_fragment>',
  'roughnessFactor = mix(roughnessFactor, 0.46, elmiraGlassAmount);');
 return {...original,vertexShader:v,fragmentShader:f};
}
export function shadeElmiraStudioMonitor(roof:T.Group):boolean{
 if(roof.name!==host||roof.position.toArray().some((n,i)=>n!==origin[i])||
 !roof.scale.toArray().every(n=>n===1)||!roof.quaternion.toArray().every((n,i)=>n===(i===3?1:0)))return false;
 const match=roof.children.filter(o=>o.name===role);
 if(match.length!==1)return false;
 const a=match[0];
 if(!(a instanceof T.Mesh)||a.parent!==roof||
 !a.matrix.elements.every((n,i)=>n===(i%5===0?1:0))||
 !a.position.toArray().every(n=>n===0)||!a.scale.toArray().every(n=>n===1)||
 !a.quaternion.toArray().every((n,i)=>n===(i===3?1:0)))return false;
 const g=a.geometry;if(!(g instanceof T.BufferGeometry))return false;
 const p=g.getAttribute('position'),n=g.getAttribute('normal');
 const m=a.material;
 if(g.index!==null||g.groups.length!==0||Object.keys(g.attributes).sort().join(',')!=='normal,position'||
    g.drawRange.start!==0||g.drawRange.count!==Infinity||Object.keys(g.morphAttributes).length!==0||
    !(p instanceof T.BufferAttribute)||!(n instanceof T.BufferAttribute)||
    !(p.array instanceof Float32Array)||!(n.array instanceof Float32Array)||
    p.itemSize!==3||n.itemSize!==3||p.normalized||n.normalized||
    !equal(typed(p),expectedP)||!equal(typed(n),expectedN))return false;
 if(!(m instanceof T.MeshStandardMaterial)||m.color.getHex()!==BASE||m.side!==T.DoubleSide||m.roughness!==.91||
    m.depthWrite!==true||m.depthTest!==true||m.colorWrite!==true||m.opacity!==1||
    m.transparent||m.alphaTest!==0||m.alphaToCoverage||m.vertexColors||m.map||m.normalMap||m.emissive.getHex()!==0||
    m.onBeforeCompile!==T.Material.prototype.onBeforeCompile||
    m.customProgramCacheKey!==T.Material.prototype.customProgramCacheKey)return false;
 const fork=m.clone();
 fork.customProgramCacheKey=()=>MONITOR_PROGRAM_KEY;
 fork.onBeforeCompile=shader=>{const s=withMonitorShader(shader);shader.vertexShader=s.vertexShader;shader.fragmentShader=s.fragmentShader;};
 a.material=fork;
 return true;
}

import {BufferAttribute,BufferGeometry,Color,DoubleSide,LessEqualDepth,MeshStandardMaterial,REVISION,ShaderLib} from 'three';

/** Strictly detached Broadway finish V2. Separate from installed and legacy finishes. */
export const CAST_MINERAL_ID='broadway-three-cast-mineral-dressed-edge-detached-v2';
export const RUNS=Object.freeze([
 Object.freeze({lo:0,hi:102,cap:30,from:Math.fround(.3582898681007222),to:Math.fround(91.77949137526831)}),
 Object.freeze({lo:102,hi:330,cap:72,from:Math.fround(99.05351279919208),to:Math.fround(283.50969051011975)}),
 Object.freeze({lo:330,hi:396,cap:18,from:Math.fround(290.7476912246163),to:Math.fround(359.61283740334727)}),
] as const);
export const FINISH=Object.freeze({
 body:0x5c5b55,spent:0x555247,halfWidth:Math.fround(.675),
 // Metres, not UV, field scale in cycles/m. Midpoint-level shifts are not surface heights.
 macro:[.31,.191,21.1,-.343,.146,10.87] as const,
 grain:[7.48,4.73,4.1,-4.19,9.79,-17.23] as const,
 baseRange:[.20,.54] as const,grainRange:[.12,.44] as const,
 rhythm:1.58, rhythmOffset:.38,jitter:.29,jointRadius:.093,
 jointFade:[.46,1.08] as const,jointStrength:.108,
 bareEndM:[.09,3.66] as const,endDrift:.71,endBacklay:.10,
 upperLightBlend:.70,shoulderPx:[.45,1.30] as const,exposedHeightM:.082,
});
const P=FINISH;
const fmt=(x:number)=>Number.isInteger(x)?x.toFixed(1):String(x);
export const CAST_BASE=new Color(P.body).toArray() as [number,number,number];
const spent=new Color(P.spent).toArray() as [number,number,number];
const arr=(a:readonly number[])=>a.map(fmt).join(',');
const vec=(p:readonly number[])=>`vec2(${fmt(p[0])}*t.x+${fmt(p[1])}*t.y+${fmt(p[2])},${fmt(p[3])}*t.x+${fmt(p[4])}*t.y+${fmt(p[5])})`.replaceAll('+-','-');
export const CAST_VARYINGS=`
 varying vec3 bwyCastMeters;
 flat varying vec3 bwyCastRun;
`;
export const CAST_VDECL=`
 attribute vec2 walkUVLab;
 attribute vec3 walkRoleLab;
 attribute float walkSourceStation;
 attribute vec2 walkRunBounds;
`+CAST_VARYINGS;
export const CAST_VBODY=`
 bwyCastMeters=vec3(walkUVLab.x*walkRoleLab.z,walkSourceStation,position.y);
 bwyCastRun=vec3(walkRunBounds,walkRoleLab.y);
`;
export const CAST_FDECL=CAST_VARYINGS+`
 uniform float bwyCastFinishGain;
 float bwyCastHash(ivec2 k){
   uint v=uint(k.x)*0x85ebca6bu ^ uint(k.y)*0xc2b2ae35u ^ 0x61ab0d29u;
   v=(v^(v>>16u))*0x7feb352du;
   v=(v^(v>>15u))*0x846ca68bu;
   return float((v^(v>>16u))>>8u)/16777216.0;
 }
 float bwyCastNoise(vec2 t){
   ivec2 i=ivec2(floor(t));vec2 u=fract(t);u=u*u*(3.0-2.0*u);
   return mix(mix(bwyCastHash(i),bwyCastHash(i+ivec2(1,0)),u.x),
      mix(bwyCastHash(i+ivec2(0,1)),bwyCastHash(i+ivec2(1,1)),u.x),u.y)-0.5;
 }
 float bwyCastBand(vec2 t,vec2 extent,vec2 limits){
   float w=1.0-smoothstep(limits.x,limits.y,max(extent.x,extent.y));
   if(w<=0.0)return 0.0;
   return bwyCastNoise(t)*w;
 }
 // Exact signed primitive of 1-smoothstep(0,1,abs(t)) over its compact support.
 float bwyCastJIntegral(float x){
   float u=min(1.0,abs(x)),u2=u*u;
   return sign(x)*(u-u2*u+0.5*u2*u2);
 }
 float bwyCastSeam(float d,float halfFoot){
   float r=${fmt(P.jointRadius)};
   if(halfFoot<0.001)return 1.0-smoothstep(0.0,r,abs(d));
   return clamp((bwyCastJIntegral((d+halfFoot)/r)-bwyCastJIntegral((d-halfFoot)/r))*r/(2.0*halfFoot),0.0,1.0);
 }
 float bwyCastJoins(float station,float footprint){
   float q=station+${fmt(P.rhythmOffset)},s=${fmt(P.rhythm)};
   int i=int(floor(q/s));
   float left=s*float(i)+(bwyCastHash(ivec2(i,31))-.5)*${fmt(P.jitter)};
   float right=s*float(i+1)+(bwyCastHash(ivec2(i+1,31))-.5)*${fmt(P.jitter)};
   float a=1.0-smoothstep(${arr(P.jointFade)},footprint);
   float h=min(0.5*footprint,${fmt(P.jointFade[1]*.5)});
   return a*(bwyCastSeam(q-left,h)+bwyCastSeam(q-right,h));
 }
 vec3 bwyCastPigment(vec3 base,vec3 meter,vec3 runRole){
   vec2 t=meter.xy;
   vec2 big=${vec(P.macro)},mineral=${vec(P.grain)};
   // In uniform control flow, before any role/gain or resolution branch.
   vec2 bigFoot=fwidth(big),stoneFoot=fwidth(mineral);
   float shot=fwidth(t.y);
   float mottling=bwyCastBand(big,bigFoot,vec2(${arr(P.baseRange)}));
   float grit=bwyCastBand(mineral,stoneFoot,vec2(${arr(P.grainRange)}));
   float reach=${fmt(P.bareEndM[1])}+${fmt(P.endDrift)}*mottling+.27*t.x;
   float d=min(t.y-runRole.x,runRole.y-t.y);
   float unspent=smoothstep(${fmt(P.bareEndM[0])},reach,d);
   float fineBond=bwyCastJoins(t.y,shot)*(1.0-step(0.5,runRole.z));
   // Dim some junctions together. The two slopes are nonparallel, no black marginal ruled line.
   float density=1.0+.296*mottling+.088*grit-${fmt(P.jointStrength)}*fineBond*(.72+.22*mottling)*unspent;
   vec3 fresher=base*density;
   vec3 worn=vec3(${arr(spent)})*(1.0+${fmt(P.endBacklay)}*mottling+.071*grit);
   return mix(worn,fresher,unspent);
 }
 float bwyCastShoulder(vec3 meter,vec3 runRole){
   // On a long wall one varying is station; on the end wall only cross varies.
   // Jacobian of (along-wall metres, original Y) estimates projected exposed height,
   // independently of the sloped grade term. Never filters actual surface coverage.
   float h=meter.x+meter.y;
   vec2 g=vec2(dFdx(h),dFdy(h));
   vec2 j=vec2(dFdx(meter.z),dFdy(meter.z));
   float dd=abs(g.x*j.y-g.y*j.x),gg=length(g);
   float px=${fmt(P.exposedHeightM)}*gg/max(dd,0.0000001);
   float valid=step(0.0000002,min(dd,gg));
   return valid*step(.5,runRole.z)*${fmt(P.upperLightBlend)}*(1.0-smoothstep(${arr(P.shoulderPx)},px));
 }
`;
export const CAST_FCOLOR=`
 float bwyCastSideBlend=bwyCastShoulder(bwyCastMeters,bwyCastRun)*bwyCastFinishGain;
 vec3 bwyCastPaint=bwyCastPigment(diffuseColor.rgb,bwyCastMeters,bwyCastRun);
 if(bwyCastFinishGain>0.0)diffuseColor.rgb=bwyCastPaint;
`;
export const CAST_FNORMAL=`
 // Cosmetic diffuse/specular lighting normal for unresolved original shoulders.
 // Original geometry, uploaded normals, shadow state, and all upper caps remain exact.
 if(bwyCastSideBlend>0.0){
   vec3 bwyMilledUp=normalize(mat3(viewMatrix)*vec3(0.0,1.0,0.0));
   normal=normalize(mix(normal,bwyMilledUp,bwyCastSideBlend));
 }
`;
function once(s:string,anchor:string,q:string){
 const k=s.indexOf(anchor);if(k<0||k!==s.lastIndexOf(anchor))return;
 return s.slice(0,k+anchor.length)+q+s.slice(k+anchor.length);
}
// Only literal local Three r187 MeshStandard inputs are supported. Never rewrites legacy.
export function attachCastMineral(v:string,f:string){
 if(REVISION!=='187'||v!==ShaderLib.standard.vertexShader||f!==ShaderLib.standard.fragmentShader)return;
 const a=once(v,'#include <common>',CAST_VDECL),b=a&&once(a,'#include <begin_vertex>',CAST_VBODY);
 const d=once(f,'#include <common>',CAST_FDECL),e=d&&once(d,'#include <color_fragment>',CAST_FCOLOR);
 const g=e&&once(e,'#include <normal_fragment_maps>',CAST_FNORMAL);
 return b&&g?{vertexShader:b,fragmentShader:g}:undefined;
}
const digest=async (v:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',v)),
 b=>b.toString(16).padStart(2,'0')).join('');
const pin=(k:string,n:number,sha:string)=>Object.freeze({key:k,shader:k,width:n,sha});
export const NATIVE_LANES=Object.freeze([
 pin('position',3,'6792b32afa9f6e3282d5c6eeafc2bb177e8af60a7d010f8d9f73b96730f2c775'),
 pin('normal',3,'5de188515e4e366eb0c587791797ce3116012c9dcbbbc211bd41c2148acbb978'),
 pin('walkUVLab',2,'38179f8167600fa0f6711323053158181f6a42cf49ad6362ed2f73cceae52434'),
 pin('walkRoleLab',3,'0c70863e55358c44207d431210fb1836ccd760d9ad621415bbc10ef7d07d60ba'),
 pin('walkSourceStation',1,'b2bb7e8f99962329b087a4cbf94a630a992866f3cfada4df61797ea0b955366b'),
 pin('walkRunBounds',2,'99ce53b0359a8bd0763906bd3dc9ec9d916866fcc1c60525884cf66b40992f0b'),
] as const);
type Gain=0|1;
const standardState=()=>({color:P.body,roughness:.96,metalness:0,side:DoubleSide,
 transparent:false,opacity:1,depthTest:true,depthWrite:false,depthFunc:LessEqualDepth});
function finiteLayout(g:BufferGeometry){
 if(g.index||g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||Object.keys(g.morphAttributes).length||
    !Object.keys(g.attributes).every(k=>k==='uv'||k==='walkStyle'||NATIVE_LANES.some(p=>p.key===k)))return;
 const lanes=NATIVE_LANES.map(p=>({p,a:g.getAttribute(p.key)}));
 if(!lanes.every(({p,a})=>a instanceof BufferAttribute&&a.array instanceof Float32Array&&
     !a.normalized&&a.itemSize===p.width&&a.count===396&&a.array.length===396*p.width))return;
 return lanes.map(({p,a})=>{const attr=a as BufferAttribute,v=attr.array as Float32Array;
  return {p,attr,v,epoch:attr.version,words:new Uint8Array(v.buffer,v.byteOffset,v.byteLength).slice()};
 });
}
const active=new WeakSet<BufferGeometry>();
/** CPU custody of a single externally supplied detached issued buffer tuple.
 * Never mutates geometry or scene. Caller still must prove the original ground,
 * stock renderer, default target, projective support, and actual program/VAO. */
export async function certifyCastMineral(g:BufferGeometry){
 if(REVISION!=='187'||!(g instanceof BufferGeometry)||!globalThis.crypto?.subtle||active.has(g))return;
 const lanes=finiteLayout(g);if(!lanes)return;
 active.add(g);
 try{
  const bytesMatch=()=>{
   if(g.index||g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||
     Object.keys(g.morphAttributes).length||!Object.keys(g.attributes).every(k=>k==='uv'||k==='walkStyle'||NATIVE_LANES.some(p=>p.key===k)))return false;
   return lanes.every(({p,attr,v,epoch,words})=>
    g.getAttribute(p.key)===attr&&attr.array===v&&attr.version===epoch&&attr.count===396&&attr.itemSize===p.width&&!attr.normalized&&
    v.byteLength===words.byteLength&&new Uint8Array(v.buffer,v.byteOffset,v.byteLength).every((b,i)=>b===words[i]));
  };
  const matches=await Promise.all(lanes.map(async r=>(await digest(r.words))===r.p.sha));
  if(!matches.every(Boolean)||!bytesMatch()){active.delete(g);return;}
  let live=true;const allocations=new Set<MeshStandardMaterial>(),still=()=>live&&bytesMatch();
  const material=(gain:Gain)=>{
   if(!still()||gain!==0&&gain!==1)return;
   const m=new MeshStandardMaterial(standardState()),u={value:gain};
   m.name=CAST_MINERAL_ID;m.customProgramCacheKey=()=>CAST_MINERAL_ID;
   m.onBeforeCompile=s=>{
    const q=still()&&attachCastMineral(s.vertexShader,s.fragmentShader);
    if(!q)throw Error('Worn paving requires exact issued detached geometry and r187 MeshStandard');
    s.uniforms.bwyCastFinishGain=u;Object.assign(s,q);
   };
   allocations.add(m);return m;
  };
  const dispose=()=>{if(!live)return;live=false;active.delete(g);allocations.forEach(m=>m.dispose());allocations.clear();};
  return Object.freeze({still,material,dispose});
 }catch{active.delete(g);return;}
}

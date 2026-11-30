/** Geometry-matched original concrete for detached Broadway terminal contact. No textures/draws. */
import {Color,REVISION,ShaderLib} from 'three';
import {PROFILE} from './terminal-profile.ts';
export const TERMINAL_FINISH_ID='broadway-terminal-contact-cast-concrete-v1';
export const PAINT=Object.freeze({
 // Muted relative to the old 396-vertex cast finish (#5c5b55), not a display-luma guarantee.
 body:0x5a5950,tip:0x555348,
 macro:[.272,.231,17.63,-.314,.192,13.47] as const,
 grain:[8.84,5.32,4.17,-5.45,9.21,-15.7] as const,
 macroFoot:[.16,.62] as const,grainFoot:[.07,.39] as const,
 period:1.73,phase:.313,shift:.275,shear:.081,radius:.081,jointFoot:[.32,.92] as const,
 jointFade:[.73,.94] as const,jointStrength:.078,
});
const L=new Color(PAINT.body).toArray(),E=new Color(PAINT.tip).toArray();
export const BODY_LINEAR=Object.freeze(L),TIP_LINEAR=Object.freeze(E);
const C=PAINT,M=PROFILE,fmt=(x:number)=>Number.isInteger(x)?x.toFixed(1):String(x);
const csv=(a:readonly number[])=>a.map(fmt).join(',');
const vec=(p:readonly number[])=>`vec2(${fmt(p[0])}*p.x+${fmt(p[1])}*p.y+${fmt(p[2])},${fmt(p[3])}*p.x+${fmt(p[4])}*p.y+${fmt(p[5])})`.replaceAll('+-','-');
export const TERMINAL_VARYINGS=`
 varying vec4 bwyTermM; // cross m, original station m, Y m, physically modeled top lift m
 varying vec2 bwyTermSection; // actual authored half-width m and piecewise taper core
 flat varying float bwyTermRole; // exact original 0 cap / 1 skirt
`;
export const TERMINAL_VDECL=TERMINAL_VARYINGS+`
 attribute float contactRole;
 uniform vec4 bwyTerminalProfileM; // original chainage ends, lead and tail lengths
 uniform vec2 bwyTerminalTipScale;
 float bwyTermKnot(float t){return t*t*(3.0-2.0*t);}
 vec2 bwyTermShape(float s){
   float a=(s-bwyTerminalProfileM.x)/bwyTerminalProfileM.z;
   float b=(bwyTerminalProfileM.y-s)/bwyTerminalProfileM.w;
   float section=clamp(min(a,b),0.0,1.0)*${fmt(M.knots)};
   float k=floor(section);
   float core=mix(bwyTermKnot(k/${fmt(M.knots)}),bwyTermKnot(min(1.0,(k+1.0)/${fmt(M.knots)})),section-k);
   float tip=a<1.0?bwyTerminalTipScale.x:bwyTerminalTipScale.y;
   return vec2(${fmt(M.half)}*mix(tip,1.0,core),core);
 }
`;
export const TERMINAL_VBODY=`
 bwyTermSection=bwyTermShape(uv.y);
 bwyTermM=vec4(uv,position.y,mix(${fmt(M.tipLift)},${fmt(M.coreLift)},bwyTermSection.y));
 bwyTermRole=contactRole;
`;
export const TERMINAL_FDECL=TERMINAL_VARYINGS+`
 uniform float bwyTerminalFinishGain;
 uint bwyTermHashRaw(ivec2 k){
   uint v=uint(k.x)*0x8da6b343u^uint(k.y)*0xd8163841u^0xcb1ab31fu;
   v=(v^(v>>16u))*0x7feb352du;
   v=(v^(v>>15u))*0x846ca68bu;
   return v^(v>>16u);
 }
 float bwyTermHash(ivec2 k){return float(bwyTermHashRaw(k)>>8u)/16777216.0;}
 float bwyTermNoise(vec2 p){
   ivec2 c=ivec2(floor(p));vec2 t=fract(p);t=t*t*(3.0-2.0*t);
   return mix(mix(bwyTermHash(c),bwyTermHash(c+ivec2(1,0)),t.x),
     mix(bwyTermHash(c+ivec2(0,1)),bwyTermHash(c+ivec2(1,1)),t.x),t.y)-0.5;
 }
 float bwyTermField(vec2 p,vec2 width,vec2 cut){
   float s=1.0-smoothstep(cut.x,cut.y,max(width.x,width.y));
   if(s<=0.0)return 0.0;
   return bwyTermNoise(p)*s;
 }
 float bwyTermSeamArea(float d){
   float u=min(1.0,abs(d)),v=u*u;
   return sign(d)*(u-v*u+0.5*v*v);
 }
 float bwyTermSeam(float d,float pw){
   float r=${fmt(C.radius)};
   if(pw<0.001)return 1.0-smoothstep(0.0,r,abs(d));
   return clamp((bwyTermSeamArea((d+pw)/r)-bwyTermSeamArea((d-pw)/r))*r/(2.0*pw),0.0,1.0);
 }
 float bwyTermJoints(float station,float footprint){
   float w=1.0-smoothstep(${csv(C.jointFoot)},footprint);
   if(w<=0.0)return 0.0;
   float period=${fmt(C.period)},q=station+${fmt(C.phase)};
   int i=int(floor(q/period)); float a=0.0;
   for(int j=-1;j<=1;++j){
      int n=i+j;
      float center=period*float(n)+(bwyTermHash(ivec2(n,17))-.5)*${fmt(C.shift)};
      float seasoning=.58+.42*bwyTermHash(ivec2(n,23));
      a+=seasoning*bwyTermSeam(q-center,0.5*footprint);
   }
   return a*w;
 }
 void bwyTermConcrete(vec4 meter,vec2 section,float role,out vec3 color,out float skirtLift){
   vec2 p=meter.xy; vec2 big=${vec(C.macro)},aggregate=${vec(C.grain)};
   float along=p.x+p.y, jointStation=p.y+${fmt(C.shear)}*p.x;
   // All derivatives in one uniform call before the gain, role or mip branches.
   vec2 wideF=fwidth(big),closeF=fwidth(aggregate);
   float jointF=fwidth(jointStation);
   vec2 g=vec2(dFdx(along),dFdy(along)),j=vec2(dFdx(meter.z),dFdy(meter.z));
   float det=abs(g.x*j.y-g.y*j.x),glen=length(g);
   float px=meter.w*glen/max(det,0.0000001);
   float valid=step(0.0000002,min(det,glen));
   skirtLift=valid*step(.5,role)*${fmt(M.shoulderInfluence)}*(1.0-smoothstep(${csv(M.softPixels)},px));
   float slow=bwyTermField(big,wideF,vec2(${csv(C.macroFoot)}));
   float grain=bwyTermField(aggregate,closeF,vec2(${csv(C.grainFoot)}));
   // One base for cap and skirt. The neutral slab marks have no contribution at
   // the real lateral edge or while near the lowered terminal surface.
   float interior=1.0-smoothstep(${csv(C.jointFade)},abs(p.x)/max(section.x,0.20));
   float body=smoothstep(.21,.89,section.y);
   float joins=bwyTermJoints(jointStation,jointF)*interior*body*(1.0-step(.5,role));
   float density=1.0+.255*slow+.077*grain-${fmt(C.jointStrength)}*joins*(.90+.15*slow);
   float worn=1.0+.215*slow+.063*grain;
   color=mix(vec3(${csv(TIP_LINEAR)})*worn,vec3(${csv(BODY_LINEAR)})*density,body);
 }
`;
export const TERMINAL_FCOLOR=`
 vec3 bwyTermRgb;float bwyTermSideLite;
 bwyTermConcrete(bwyTermM,bwyTermSection,bwyTermRole,bwyTermRgb,bwyTermSideLite);
 if(bwyTerminalFinishGain==1.0)diffuseColor.rgb=bwyTermRgb;
`;
export const TERMINAL_FNORMAL=`
 // Only unresolved existing skirt lighting; physically modeled top lift,
 // not the full skirt down to its below-ground foot. Never moves coverage.
 if(bwyTerminalFinishGain==1.0 && bwyTermSideLite>0.0){
   vec3 bwyTermUp=normalize(mat3(viewMatrix)*vec3(0.0,1.0,0.0));
   normal=normalize(mix(normal,bwyTermUp,bwyTermSideLite));
 }
`;
function once(s:string,anchor:string,q:string){
 const p=s.indexOf(anchor);if(p<0||p!==s.lastIndexOf(anchor))return;
 return s.slice(0,p+anchor.length)+q+s.slice(p+anchor.length);
}
export function attachTerminalFinish(vertex:string,fragment:string){
 if(REVISION!=='187'||vertex!==ShaderLib.standard.vertexShader||fragment!==ShaderLib.standard.fragmentShader)return;
 const v=once(vertex,'#include <common>',TERMINAL_VDECL),
  a=v&&once(v,'#include <begin_vertex>',TERMINAL_VBODY);
 const f=once(fragment,'#include <common>',TERMINAL_FDECL),
  b=f&&once(f,'#include <color_fragment>',TERMINAL_FCOLOR),c=b&&once(b,'#include <normal_fragment_maps>',TERMINAL_FNORMAL);
 return a&&c?{vertexShader:a,fragmentShader:c}:undefined;
}

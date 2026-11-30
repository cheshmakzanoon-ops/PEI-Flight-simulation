/** Material-only abrasion and mineral exposure beside two authenticated old road rails. */
export type V2=readonly[number,number];
export type V3=readonly[number,number,number];
export type VergeChart=Readonly<{origin:V2;along:V2;across:V2;halfWidthM:number}>;
export const vergeABI='kensington-paved-shoulder-v1';
export const bound=Object.freeze({s0:-23,s1:27,lo:.012,hi:.94});
const clamp=(a:number,b:number,x:number)=>Math.max(a,Math.min(b,x)),unit=(x:number)=>clamp(0,1,x);
const s=(a:number,b:number,x:number)=>{const t=unit((x-a)/(b-a));return t*t*(3-2*t);};
const dot=(x:V2,y:V2)=>x[0]*y[0]+x[1]*y[1];
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const luminance=(x:V3)=>.2126*x[0]+.7152*x[1]+.0722*x[2];
function u32(i:number,j:number,w:number){
 let k=(Math.imul(i,1597334677)^Math.imul(j,3812015801)^w)>>>0;
 k=Math.imul(k^(k>>>16),2146121005)>>>0;k=Math.imul(k^(k>>>15),2221713035)>>>0;return ((k^(k>>>16))>>>8)/16777216;
}
function n(a:number,b:number,seed:number){
 const j=Math.floor(a),k=Math.floor(b),x=s(0,1,a-j),y=s(0,1,b-k);
 return mix(mix(u32(j,k,seed),u32(j+1,k,seed),x),mix(u32(j,k+1,seed),u32(j+1,k+1,seed),x),y);
}
export function metric(c:VergeChart,p:V2):V2{
 if(![...c.origin,...c.along,...c.across,c.halfWidthM,...p].every(Number.isFinite)||
    Math.abs(dot(c.along,c.along)-1)>3e-12||Math.abs(dot(c.across,c.across)-1)>3e-12||
    Math.abs(dot(c.along,c.across))>3e-12||c.halfWidthM<1||c.halfWidthM>8)throw Error('invalid old authenticated shoulder chart');
 const q:V2=[p[0]-c.origin[0],p[1]-c.origin[1]];return [dot(c.along,q),dot(c.across,q)];
}
export function sampleVerge(st:V2,h:number,r:number,px:number,acrossPx:number,gain:0|1,foot:V3,coast=254,oldNormalY=1){
 if((gain!==0&&gain!==1)||![...st,h,r,px,acrossPx,...foot,coast,oldNormalY].every(Number.isFinite)||h<1||h>8||
    Math.min(r,px,acrossPx,...foot)<0)throw Error('bad verge CPU oracle input');
 const [d,t]=st,u=Math.abs(t)-h;
 const F=(1-s(111,169,r))*(1-s(.32,1.44,px))*(1-s(.25,.85,acrossPx));
 const E=s(-23,-17,d)*(1-s(20,27,d))*s(.012,.083,u)*(1-s(.62,.94,u));
 const active=gain!==0&&E>0&&F>0&&coast>=204&&oldNormalY>.966;
 if(!active)return {rgb:foot,amt:0,grain:0,distanceOutsideM:u};
 const side=t<0?17.504:0,x=d+side,p=n(x*.271+4.79,u*2.39+1.26,213199),w=n(x*.109-.37,u*1.44+4.172,921883),
  q=n(x*.69+8.21,u*3.38-1.37,182087), width=.24+.58*(.61*p+.39*w);
 // Interrupted pebbly patches below .94 m, independently phased on each side.
 const cloud=s(.44,.722,.64*p+.36*q)*s(.32,.61,q*.70+w*.30)*(1-s(width-.18,width,u));
 const amt=.66*F*E*cloud;
 if(amt===0)return {rgb:foot,amt:0,grain:0,distanceOutsideM:u};
 const fine=(1-s(.046,.216,px))*(n(x*14.3+n(x*.91,u*.93,378421)*.87,u*13.76,721511)-.50);
 const y=luminance(foot);
 // Relative to own stock reflected light: no nighttime look change or white line.
 // Keep the low-frequency pebbly tone in the exact asphalt design family
 // without touching its shader, light, old vertex colours or textures.
 const shape=1.01+.19*(q-.50)+.12*(w-.5)+.21*fine;
 const a:V3=[.09458290055394172,.09833949640393257,.09677951113134622]; // exact settled asphalt diffuse reference ~.095:.098:.097
 const colour:[number,number,number]=[1.18,1.00,.807];
 const ref=a.map((z,i)=>z*colour[i]);
 const sref=luminance(ref as unknown as V3);
 const rgb=foot.map((a,i)=>{
  const t=y*ref[i]/sref*shape;
  return mix(a,clamp(a*.75,a*1.26,t),amt);
 }) as unknown as V3;
 return {rgb,amt,grain:fine,distanceOutsideM:u};
}
export const DECL_V=`varying vec2 kvPlaneMetres;
uniform vec2 kvOrigin,kvAlong,kvAcross;`;
export const ENTRY_V=`
vec2 kvXZ=position.xz-kvOrigin;
kvPlaneMetres=vec2(dot(kvXZ,kvAlong),dot(kvXZ,kvAcross));`;
export const DECL_F=`
varying vec2 kvPlaneMetres;
uniform float kvGain,kvRoadHalf;
uint kvSeed(ivec2 ij,uint s0){
 uvec2 p=uvec2(ij);uint n=(p.x*1597334677u)^(p.y*3812015801u)^s0;
 n=(n^(n>>16u))*2146121005u;n=(n^(n>>15u))*2221713035u;return (n^(n>>16u))>>8u;
}
float kvNoise(vec2 p,uint seed){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);ivec2 c=ivec2(i);
 float a=mix(float(kvSeed(c,seed)),float(kvSeed(c+ivec2(1,0),seed)),f.x);
 float b=mix(float(kvSeed(c+ivec2(0,1),seed)),float(kvSeed(c+ivec2(1),seed)),f.x);
 return mix(a,b,f.y)*(1.0/16777216.0);
}
float kvWeight(vec2 st,vec2 gradM,float distM,out vec3 pat){
 pat=vec3(0.);
 float offs=abs(st.y)-kvRoadHalf,ds=st.x,foot=gradM.x;
 float dFade=(1.-smoothstep(111.,169.,distM))*(1.-smoothstep(.32,1.44,foot))*(1.-smoothstep(.25,.85,gradM.y));
 float edge=smoothstep(-23.,-17.,ds)*(1.-smoothstep(20.,27.,ds))*
   smoothstep(.012,.083,offs)*(1.-smoothstep(.62,.94,offs));
 if(edge<=0.||dFade<=0.)return 0.;
 float x=ds+(st.y<0.?17.504:0.);
 float p=kvNoise(vec2(x*.271+4.79,offs*2.39+1.26),213199u);
 float w=kvNoise(vec2(x*.109-.37,offs*1.44+4.172),921883u);
 float q=kvNoise(vec2(x*.69+8.21,offs*3.38-1.37),182087u);
 float ww=.24+.58*(.61*p+.39*w);
 float cloud=smoothstep(.44,.722,.64*p+.36*q)*smoothstep(.32,.61,q*.70+w*.30)*
  (1.-smoothstep(ww-.18,ww,offs));
 float amt=.66*dFade*edge*cloud;
 if(amt>0.&&foot<.216)
  pat.z=(1.-smoothstep(.046,.216,foot))*(kvNoise(vec2(x*14.3+kvNoise(vec2(x*.91,offs*.93),378421u)*.87,offs*13.76),721511u)-.50);
 pat.xy=vec2(w,q);
 return amt;
}
vec3 kvTint(vec3 c,float amt,vec3 pat){
 const vec3 lean=vec3(.09458290055394172,.09833949640393257,.09677951113134622)*vec3(1.18,1.,.807);
 const vec3 Y=vec3(.2126,.7152,.0722);
 float s0=1.01+.19*(pat.y-.50)+.12*(pat.x-.50)+.21*pat.z;
 vec3 gravel=dot(c,Y)*lean/dot(lean,Y)*s0;
 return mix(c,clamp(gravel,c*.75,c*1.26),amt);
}`;
export const DERIV=`
vec2 kvGrad=vec2(0.);
if(kvGain>0.){
 vec2 kvX=dFdx(kvPlaneMetres),kvY=dFdy(kvPlaneMetres);
 kvGrad=vec2(sqrt(dot(kvX,kvX)+dot(kvY,kvY)),abs(kvX.y)+abs(kvY.y));
}`;
export const LAND_COL=`
if(kvGain>0.&&coast>=204.&&n.y>.966){
 vec3 kvFields;
 float kvAmount=kvWeight(kvPlaneMetres,kvGrad,d,kvFields);
 if(kvAmount>0.)col=kvTint(col,kvAmount,kvFields);
}`;
export const PBR_COL=`
if(kvGain>0.){
 vec3 kvFields;
 float kvAmount=kvWeight(kvPlaneMetres,kvGrad,length(vViewPosition),kvFields);
 if(kvAmount>0.)diffuseColor.rgb=kvTint(diffuseColor.rgb,kvAmount,kvFields);
}`;
function add(x:string,a:string,b:string){
 const i=x.indexOf(a);if(i<0||i!==x.lastIndexOf(a))throw Error('wrong original terrain shader anchor: '+a);
 return x.slice(0,i+a.length)+'\n'+b+'\n'+x.slice(i+a.length);
}
function actualMain(x:string,before:string,body:string){
 const k=' void main(){',i=x.indexOf(k);if(i<0||i!==x.lastIndexOf(k))throw Error('wrong original ground main');
 return x.slice(0,i)+'\n'+before+'\n'+k+'\n'+body+'\n'+x.slice(i+k.length);
}
/** For the exact signed ordinary receiver only. A future host must attest its live source and lease. */
export function graftWorldVerge(vertexShader:string,fragmentShader:string){
 if(!vertexShader.includes('p=w.xyz;vuv=uv;gl_Position=projectionMatrix*viewMatrix*w;')||
    !fragmentShader.includes('float d=distance(cameraPosition,p);')||!fragmentShader.includes('if(coast<0.)discard;')||
    !fragmentShader.includes('gl_FragColor=vec4(peiairSurface(mist(col,d,p.y),col,p,cameraPosition,d),1.);'))
  throw Error('not the qualified old regular World material shape');
 return {vertexShader:actualMain(vertexShader,DECL_V,ENTRY_V),
  fragmentShader:add(actualMain(fragmentShader,DECL_F,DERIV),'col=stationGround(col,p.xz,coast);',LAND_COL)};
}
/** Detached same-optics fixture hook; never attaches to all game terrain. */
export function graftStudioVerge(vertexShader:string,fragmentShader:string,witness=false){
 let f=add(add(add(fragmentShader,'#include <common>',DECL_F+(witness?'\nuniform float kvWitness;':'')),
  'void main() {',witness?'float kvShow=0.;\n'+DERIV.replace('if(kvGain>0.)','if(kvGain>0.||abs(kvWitness)>.5)'):DERIV),
  '#include <color_fragment>',witness?PBR_COL.replace('if(kvGain>0.)','if(kvGain>0.||abs(kvWitness)>.5)')
  .replace('if(kvAmount>0.)diffuseColor.rgb=kvTint(diffuseColor.rgb,kvAmount,kvFields);',
  'if(kvAmount>0.){kvShow=kvAmount;if(kvGain>0.)diffuseColor.rgb=kvTint(diffuseColor.rgb,kvAmount,kvFields);}')
  :PBR_COL);
 if(witness)f=add(f,'#include <dithering_fragment>',
  'if(abs(kvWitness)>.5&&kvShow>0.)gl_FragColor.rgb=kvWitness>0.?vec3(15.,232.,160.)/255.:vec3(240.,24.,91.)/255.;');
 return {vertexShader:add(add(vertexShader,'#include <common>',DECL_V),'#include <begin_vertex>',ENTRY_V),fragmentShader:f};
}

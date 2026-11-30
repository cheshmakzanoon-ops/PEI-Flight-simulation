/** Original detached wall material, no borrowed images and no geometry changes. */
import {makeStudy,sealedOriginal,chartPoint,type Role} from './original/east-bays.ts';
export const PROJECT='east-193-sheltered-course-v3';
export const BASEGLB_SHA='13482211c9d56637b438b6f37e3323ccc261fddb2acd6f65fbd9f23e39f6cfcd';
export const COURSE_M=.235;
export const roleList=['wall','rim','head','end','ledge','back','panel','glass'] as const;
export type RoleType=typeof roleList[number];
export type RGB=[number,number,number];
export const finishRoles=Object.freeze(Object.fromEntries(roleList.map((s,i)=>[s,i])) as Record<RoleType,number>);
const palette:Record<RoleType,RGB>={
 wall:[.677,.660,.608],rim:[.784,.743,.647],head:[.545,.507,.441],end:[.622,.587,.513],
 ledge:[.718,.687,.606],back:[.570,.549,.482],panel:[.412,.470,.444],glass:[.263,.339,.376],
};
const rough:Record<RoleType,number>={wall:.845,rim:.66,head:.876,end:.758,ledge:.705,back:.8,panel:.83,glass:.235};
const fr=(x:number)=>x-Math.floor(x),s=(x:number,a:number,b:number)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const hash=(x:number)=>fr(fr(x*.321+.137)*fr(x*.137+.357)*41.784);
const intBand=(x:number,a:number,b:number)=>Math.floor(x)*(b-a)+clamp(fr(x)-a,0,b-a);
// Exact box filter. As the footprint grows, period approaches its mean without aliasing.
function band(x:number,a:number,b:number,w:number){w=Math.max(w,1e-5);return (intBand(x+w*.5,a,b)-intBand(x-w*.5,a,b))/w;}
/** V3 keeps the metre course, but replaces hard-edged stripes with a
 * bevel and a broad feather. Shape parameters are fractions of one course. */
type Shoulder=readonly [start:number,plateau:number,drop:number,end:number];
const shadeShoulder:Shoulder=[0,.044,.090,.204];
const lipShoulder:Shoulder=[.112,.164,.191,.281];
const pulseMean=([a,b,c,d]:Shoulder)=>((c+d)-(a+b))*.5;
const rampArea=(x:number,a:number,b:number)=>{
 if(x<=a)return 0;
 if(x>=b)return x-(a+b)*.5;
 const z=(x-a)/(b-a);return (b-a)*z*z*z*(1-.5*z);
};
function pulseArea(x:number,p:Shoulder){
 const i=Math.floor(x),t=x-i;
 return i*pulseMean(p)+rampArea(t,p[0],p[1])-rampArea(t,p[2],p[3]);
}
function pulseAverage(v:number,w:number,p:Shoulder){
 return clamp((pulseArea(v+.5*w,p)-pulseArea(v-.5*w,p))/w,0,1);
}
export const pointwiseOldLapMean=-.190*.116 + .046*(.227-.116);
export function lapRelief(v:number,w:number,exposure:number){
 if(!Number.isFinite(v)||!Number.isFinite(w)||w<0||!Number.isFinite(exposure)||exposure<.62||exposure>.98)throw Error('invalid course filter');
 const footprint=Math.max(w,1e-5),shadow=pulseAverage(v,footprint,shadeShoulder),
  lip=pulseAverage(v,footprint,lipShoulder);
 // Centre only the lap coefficients around the old one-period mean. Original
 // palette, damp field and lighting do not get regraded.
 const light=pointwiseOldLapMean+exposure*(-.118*(shadow-pulseMean(shadeShoulder))+.025*(lip-pulseMean(lipShoulder)));
 return {light,shadow};
}
const cToLinear=(x:number)=>x<.04045?x*.0773993808:((x+.055)/1.055)**2.4;
export function finishSample(role:RoleType,side:0|1,u:number,y0:number,x:number,z:number,du:number,dv:number){
 if(!(roleList as readonly string[]).includes(role)||![u,y0,x,z,du,dv].every(Number.isFinite)||du<0||dv<0||!(side===0||side===1))throw Error('invalid authored sample');
 const y=clamp(y0,0,4.25),v=y/COURSE_M,level=Math.floor(v),pw=Math.max(1e-5,dv/COURSE_M);
 const lobe=.56*Math.cos(.69*x+.28*z+.47*y)+.27*Math.sin(1.43*x-.295*z+.76*y)+.17*Math.cos(.30*x+.93*z-.39*y);
 const damp=1-s(y,.11,.85+.14*lobe),micro=(1-s(dv,.065,.52))*(1-s(du,.24,1.45));
 const u0=u+hash(level*.83+side*29.27)*4.2,len=2.82+.87*hash(level*.49+side*31.9+5.8),i=Math.floor(u0/len);
 const grain=.44*Math.sin(u*11.765+y*189.99)+.31*Math.sin(u*16.22-y*128.17)+.25*Math.cos(u*5.85+y*92.56);
 const grainFade=(1-s(du,.032,.18))*(1-s(dv,.011,.078));
 let lum:number, r:number;
 if(role==='wall'){
  // A slow local exposure field quiets coherent runs without curving or
  // skipping courses. Tone is trapped in the existing cladding chart only.
  const patchField=.62*lobe+.38*Math.cos(.93*u+.62*y+.83*side);
  const exposure=.62+.36*s(patchField,-.60,.64),lap=lapRelief(v,pw,exposure),
    joint=band(u0/len,0,.012,du/len);
  const plank=(hash(level*17.41+i*2.63+side*9.17)-.5)*.043*micro;
  lum=1+.040*lobe-.084*damp+plank+lap.light-.057*joint*micro+grain*grainFade*.012;
  r=rough[role]+.047*damp+.03*lobe+.045*exposure*lap.shadow;
 }else if(role==='glass'){
  // These are baked backed-glass body tints; runtime adds only a small angle-dependent reflection.
  const light=.034*s(y,1.07,3.40)+.022*lobe;
  lum=.96+light+.018*side;
  r=rough.glass+.047*(1-s(y,1.19,3.25))+.012*lobe;
 }else{
  const wet=(role==='ledge'||role==='panel')?.052*damp:.021*damp;
  lum=1+.036*lobe-wet+grain*grainFade*.016;
  r=rough[role]+.024*damp+.028*lobe;
 }
 const sky=s(y,.95,3.35)*(.92+.08*Math.cos(u*.38+side*1.3));
 const base=palette[role].map((p,j)=>clamp(p*lum+(role==='wall'?[.005,0,-.005][j]*damp:role==='glass'?[.018,.035,.049][j]*sky:0),0,1)) as RGB;
 return {srgb:base,linear:base.map(cToLinear) as RGB,roughness:clamp(r,.18,.98),opacity:1,metalness:0};
}
export const sourceRoles=async(raw:Uint8Array)=>{
 const o=await sealedOriginal(raw),built=makeStudy(o),g=built.authored;
 const role=new Uint8Array(g.position.length/3),side=new Uint8Array(role.length),filled=new Uint8Array(role.length);
 for(const p of g.parts){
  const r=finishRoles[p.role as RoleType];
  if(r===undefined||p.face<0||p.face>1||p.start%3||p.end%3)throw Error('unqualified role');
  for(let i=p.start;i<p.end;i++){if(filled[i])throw Error('overlapping source parts');filled[i]=1;role[i]=r;side[i]=p.face;}
 }
 if(filled.some(x=>x!==1)||role.length!==660)throw Error('missing signed role');
 return {original:o,authored:g,role,side,whole:built.face};
};
export const chartPosition=(f:Awaited<ReturnType<typeof sourceRoles>>['whole'][number],u:number,v:number)=>chartPoint(f,u,v,0);

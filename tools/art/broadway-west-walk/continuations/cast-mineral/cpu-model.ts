import {Color} from 'three';
import {CAST_BASE,FINISH as P,RUNS} from './cast-mineral.ts';

type Foot=Readonly<{dx:readonly [cross:number,station:number,y:number];dy:readonly [cross:number,station:number,y:number]}>;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const smooth=(a:number,b:number,x:number)=>{const v=clamp((x-a)/(b-a));return v*v*(3-2*v);};
const H=(x:number,y:number)=>{
 let v=Math.imul(x,0x85ebca6b)^Math.imul(y,0xc2b2ae35)^0x61ab0d29;
 v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);
 return ((v^(v>>>16))>>>8)/16777216;
};
function noise(x:number,y:number){
 const i=Math.floor(x),j=Math.floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j);
 return mix(mix(H(i,j),H(i+1,j),u),mix(H(i,j+1),H(i+1,j+1),u),v)-.5;
}
export function J(x:number){const u=Math.min(1,Math.abs(x)),u2=u*u;return Math.sign(x)*(u-u2*u+.5*u2*u2);}
export function seam(d:number,halfFoot:number){
 const r=P.jointRadius;
 if(halfFoot<.001)return 1-smooth(0,r,Math.abs(d));
 return clamp((J((d+halfFoot)/r)-J((d-halfFoot)/r))*r/(2*halfFoot));
}
const spent=new Color(P.spent).toArray();
export const centre=(i:number)=>P.rhythm*i+(H(i,31)-.5)*P.jitter-P.rhythmOffset;
export function joint(s:number,w:number){
 const q=s+P.rhythmOffset,n=Math.floor(q/P.rhythm),h=Math.min(w*.5,P.jointFade[1]*.5);
 return (1-smooth(...P.jointFade,w))*(seam(s-centre(n),h)+seam(s-centre(n+1),h));
}
export function shoulder(side:boolean,foot:Foot){
 const [a,b]=[foot.dx[0]+foot.dx[1],foot.dy[0]+foot.dy[1]];
 const [x,y]=[foot.dx[2],foot.dy[2]],d=Math.abs(a*y-b*x),g=Math.hypot(a,b);
 const valid=Math.min(d,g)>=.0000002;
 const px=P.exposedHeightM*g/Math.max(d,1e-7),blend=side&&valid?P.upperLightBlend*(1-smooth(...P.shoulderPx,px)):0;
 return {valid,px,blend};
}
export function analyticCast(run:number,s:number,x:number,side:boolean,foot:Foot,gain:0|1=1){
 const r=RUNS[run];if(!r||!Number.isInteger(run)||!Number.isFinite(s)||!Number.isFinite(x)||
   s<r.from||s>r.to||Math.abs(x)>P.halfWidth||!foot.dx.every(Number.isFinite)||!foot.dy.every(Number.isFinite)||
   typeof side!=='boolean'||gain!==0&&gain!==1)return;
 const band=(a:readonly number[],limits:readonly [number,number])=>{
  const d=(i:number)=>Math.abs(a[i]*foot.dx[0]+a[i+1]*foot.dx[1])+Math.abs(a[i]*foot.dy[0]+a[i+1]*foot.dy[1]);
  const w=1-smooth(...limits,Math.max(d(0),d(3)));
  return {w,value:!w?0:noise(a[0]*x+a[1]*s+a[2],a[3]*x+a[4]*s+a[5])*w};
 };
 const wide=band(P.macro,P.baseRange),ali=band(P.grain,P.grainRange),reach=P.bareEndM[1]+P.endDrift*wide.value+.27*x;
 const core=smooth(P.bareEndM[0],reach,Math.min(s-r.from,r.to-s));
 const strength=side?0:joint(s,Math.abs(foot.dx[1])+Math.abs(foot.dy[1]));
 const g=1+.296*wide.value+.088*ali.value-P.jointStrength*strength*(.72+.22*wide.value)*core;
 const worn=1+P.endBacklay*wide.value+.071*ali.value;
 const pigment=gain===1?CAST_BASE.map((v,i)=>mix(spent[i]*worn,v*g,core)):[...CAST_BASE];
 const arm=shoulder(side,foot);
 return {pigment,core,grain:ali.w,patchWeight:wide.w,jointStrength:strength,apparentSidePx:arm.px,lightingNormalBlend:gain*arm.blend};
}

/** Detached finish; no world receiver or game wiring. Form comes from signed stock. */
import { Color } from 'three';
export type Pair=readonly [number,number];
export type Triple=readonly [number,number,number];
type Wing=Readonly<{key:string;ring:readonly Pair[];start:Pair;end:Pair;axis:Pair;color:Triple}>;
export type CapDesign=Readonly<{outline:readonly Pair[];zones:readonly Wing[];axis:Pair;datum:Pair}>;
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(x,b));
export const mix=(a:number,b:number,q:number)=>a+(b-a)*q;
export const ease=(a:number,b:number,p:number)=>{const t=clamp((p-a)/(b-a));return t*t*(3-2*t);};
const sub=(a:Pair,b:Pair):Pair=>[a[0]-b[0],a[1]-b[1]];
const mul=(a:Pair,b:Pair)=>a[0]*b[0]+a[1]*b[1];
const det=(a:Pair,b:Pair)=>a[0]*b[1]-a[1]*b[0];
const unit=(a:Pair):Pair=>{const k=Math.hypot(...a); if(k<1e-7)throw Error('degenerate chart');return [a[0]/k,a[1]/k];};
const lin=(n:number):Triple=>{const c=new Color(n);return [c.r,c.g,c.b];};
const frac=(n:number)=>n-Math.floor(n);
export const texture=(x:number,z:number,s=0)=>{
 const ax=Math.floor(x),az=Math.floor(z),a=ease(0,1,frac(x)),b=ease(0,1,frac(z));
 const p=(x:number,z:number)=>frac(Math.sin(x*127.1+z*311.7+s*5.211)*41428.5353);
 return mix(mix(p(ax,az),p(ax+1,az),a),mix(p(ax,az+1),p(ax+1,az+1),a),b);
};
export function inside(p:Pair,ring:readonly Pair[]){
 let hit=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [x,z]=ring[i],[u,v]=ring[j];
  if((z>p[1])!==(v>p[1])&&p[0]<(u-x)*(p[1]-z)/(v-z)+x)hit=!hit;
 }
 return hit;
}
export function segDist(p:Pair,a:Pair,b:Pair){
 const s=sub(b,a),q=sub(p,a),t=clamp(mul(s,q)/(mul(s,s)||1));
 return Math.hypot(q[0]-s[0]*t,q[1]-s[1]*t);
}
export const edgeDist=(p:Pair,ring:readonly Pair[])=>Math.min(...ring.map((v,i)=>segDist(p,v,ring[(i+1)%ring.length])));
const smoothBox=(distance:number,width:number,pixel:number)=>{
 const d=Math.max(.012,pixel*.5);
 return 1-ease(Math.max(0,width*.5-d),width*.5+d,Math.max(0,distance));
};
const bandIntegral=(u:number,a:number,b:number)=>Math.floor(u)*(b-a)+clamp(frac(u)-a,0,b-a);
export function band(u:number,a:number,b:number,width:number){
 const w=Math.max(1e-5,Math.min(Math.abs(width),30));
 return (bandIntegral(u+w*.5,a,b)-bandIntegral(u-w*.5,a,b))/w;
}
export function capDesign(ring:readonly Pair[]):CapDesign{
 if(ring.length!==15||ring.some(p=>p.length!==2||!p.every(Number.isFinite)))throw Error('signed /75 outline differs');
 const notch=(i:number)=>det(sub(ring[i],ring[(i+14)%15]),sub(ring[(i+1)%15],ring[i]))<0;
 if([0,12,3,6].some(i=>!notch(i)))throw Error('required stock re-entrant corners changed');
 const west=[ring[12],ring[13],ring[14],ring[0]], north=[ring[3],ring[4],ring[5],ring[6]];
 const typeA=unit(sub(ring[13],ring[12])),typeB=unit(sub(ring[5],ring[4]));
 const chart={outline:ring,axis:unit(sub(ring[7],ring[6])),datum:ring[12],zones:[
 {key:'west bar',ring:west,start:ring[0],end:ring[12],axis:typeA,color:lin(0x65665e)},
 {key:'north wing',ring:north,start:ring[3],end:ring[6],axis:typeB,color:lin(0x535a5b)}
 ]} as CapDesign;
 for(const wing of chart.zones){
  for(let i=1;i<40;i++){
   const u=i/40,p:Pair=[mix(wing.start[0],wing.end[0],u),mix(wing.start[1],wing.end[1],u)];
   if(!inside(p,ring)||edgeDist(p,ring)<.05)throw Error('articulation station not inside source cap');
  }
 }
 return chart;
}
type Optics=Readonly<{linear:Triple;wing:number;coping:number;agedSeam:number;openSectionJoin:number}>;
/** Physically flat all the way through. The two drawn sections are a finish chart, not measured joints. */
export function roofFinish(cap:CapDesign,p:Pair,du:number,dv:number):Optics{
 const width=Math.max(.012,Math.min(5,Math.hypot(du,dv)));
 const q=sub(p,cap.datum);
 const segment=cap.zones.findIndex(w=>inside(p,w.ring));
 const wing=segment<0?0:segment+1,w=segment<0?null:cap.zones[segment];
 const axis=w?.axis??cap.axis,perp:Pair=[-axis[1],axis[0]];
 const u=mul(q,axis), v=mul(q,perp);
 const dist=edgeDist(p,cap.outline),coping=smoothBox(dist,.31,width*.70);
 const transition=w?ease(.04,.78,segDist(p,w.start,w.end)):0;
 const cold=lin(0x5d6060);
 const tone=wx(cold,w?.color??cold,transition);
 const big=(texture(u/12,v/4.1,32+wing)-.50),small=texture(u/3.7,v/3.1,67+wing)-.49;
 const period=wing===1?4.01:wing===2?3.98:4.23;
 const uv=(v+wing*1.73+.087*(texture(u/8,v/15,5)-.5))/period;
 // Aged membrane lapping suggests assembly direction. It integrates its
 // whole pixel footprint (not a black etch nor a raster-threshold outline).
 const seam=band(uv,.044,.077,width/period), bed=band(uv,.011,.132,width/period);
 const ghost=(.55+.45*texture(u/6,v/40,23))*bed;
 const joint=Math.max(...cap.zones.map(f=>smoothBox(segDist(p,f.start,f.end),.115,width*.60)));
 const weather=.017*big+.010*small-ghost*.008-seam*.025+.011*coping-.008*joint;
 const edgeTint=wx([weather,weather,weather],[.035,.036,.042],coping*.64);
 return {linear:tone.map((a,i)=>clamp(a+edgeTint[i],.07,.22)) as unknown as Triple,wing,coping,agedSeam:seam,openSectionJoin:joint};
}
const wx=(a:Triple,b:Triple,t:number):Triple=>[...a.map((v,i)=>mix(v,b[i],t))] as unknown as Triple;

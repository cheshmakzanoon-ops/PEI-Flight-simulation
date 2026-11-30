import {unpackMid} from './meter-chart.ts';

export const intervals=Object.freeze([
 Object.freeze([.094,.343,.593,.765]),Object.freeze([.121,.354,.622,.819]),
 Object.freeze([.158,.320,.668,.839]),Object.freeze([.169,.347,.628,.781]),
]);
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const sm=(a:number,b:number,x:number)=>{const y=clamp((x-a)/(b-a));return y*y*(3-2*y);};
const area=(q:number,a:number,b:number)=>Math.floor(q)*(b-a)+Math.max(0,Math.min(q-Math.floor(q)-a,b-a));
export function lineCoverage(q:number,foot:number,a:number,b:number){
 const h=Math.max(.0001,foot);
 return clamp((Math.min(q+h*.5,b)-Math.max(q-h*.5,a))/h);
}
export function repeatsCoverage(q:number,foot:number,a:number,b:number){
 const h=Math.max(.0001,foot);
 return clamp((area(q+h*.5,a,b)-area(q-h*.5,a,b))/h);
}
export type Chart=readonly [number,number,number,number];
type RGB=readonly [number,number,number];
export const palettes:readonly RGB[]=[[.515,.427,.325],[.336,.405,.360],[.353,.415,.466]];
/** CPU mirror of metric samples (chart box average, not screen MSAA).
 * Derivative feet in local metres on each axis, before branch. */
export function midMasks(chart:Chart,x:number,worldY:number,fx:number,fy:number,dist:number,gain=1){
 const [w,base,roof,word]=chart,d=unpackMid(word);
 if(!d||!Number.isFinite(x+worldY+fx+fy+dist+gain)||gain<=0||fx<=0||fy<=0)return;
 const q=(d.flip?w-x:x)/(2*w/d.bays),t=fx/(2*w/d.bays),h=roof-base,v=worldY-base,
  sep=d.salt/63*.021-.0105;
 const cut=(i:number,m:number)=>
   repeatsCoverage(q,t,intervals[i][0]+sep-m,intervals[i][1]+sep+m)+
   repeatsCoverage(q,t,intervals[i][2]-sep-m,intervals[i][3]-sep+m);
 const lo=.51+d.salt/63*.15,hi=Math.min(h-.48,lo+Math.min(1.59,h*.43));
 const topLo=h*.59,topHi=h*.83,margin=.102/(2*w/d.bays);
 const pane0=cut(d.pair,0)*lineCoverage(v,fy,lo,hi);
 const trim0=cut(d.pair,margin)*lineCoverage(v,fy,lo-.116,hi+.106)-pane0;
 const pane1=d.tiers===2?cut(2+(1-d.pair),0)*lineCoverage(v,fy,topLo,topHi):0;
 const trim1=d.tiers===2?cut(2+(1-d.pair),margin)*lineCoverage(v,fy,topLo-.095,topHi+.083)-pane1:0;
 const aperture=Math.max(fx/(w/d.bays*.39),fy/Math.max(.94,hi-lo));
 const weight=clamp(gain)*sm(.105,.184,aperture)*(1-sm(1.08,1.66,aperture))*(1-sm(740,1040,dist));
 return {pane:clamp(pane0+pane1),trim:clamp(trim0+trim1),pane0,pane1,weight,aperture};
}

const colors=palettes.map(a=>'vec3('+a.join(',')+')');
const pairs=intervals.map(a=>'vec4('+a.join(',')+')');
const COMMON=' varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;';
const VDECL=' attribute float topFlag, facadeStyle;';
const VASSIGN='wp=p.xyz;normalW=normal;uv2d=uv;tint=color;roof=topFlag;facade=facadeStyle;';
const MAIN=' void main(){';
const START=' vec3 c=tint,n=normalize(normalW);';
const STOCK=' else if(roof<.5){\n  vec2 grid=uv2d/vec2(2.62,3.08);';
const END='  c*=1.-.11*fine*band(uv2d.y*4.5,.0,.18);c*=.81+.19*smoothstep(0.,3.8,uv2d.y);';
const BODY=`
uniform float peiMidWallGain;
float midPlain(float q,float d,float a,float b){
 return clamp((min(q+d*.5,b)-max(q-d*.5,a))/d,0.,1.);
}
float midPeriod(float q,float d,float a,float b){
 return clamp((area(q+d*.5,a,b)-area(q-d*.5,a,b))/d,0.,1.);
}
float midBays(float p,float dp,vec4 b,float salt,float inset){
 return midPeriod(p,dp,b.x+salt-inset,b.y+salt+inset)+midPeriod(p,dp,b.z-salt-inset,b.w-salt+inset);
}
vec3 midFinish(vec3 stock,vec3 source,vec2 f,vec4 lane,float light,float dist){
 int word=int(lane.w)-1;
 float upper=float(word&1), family=float((word>>1)&3), flip=float((word>>3)&1);
 float bays=float(((word>>4)&3)+1), pattern=float((word>>6)&1), salt=float(word>>7)*(1./63.);
 float w=lane.x,h=lane.z-lane.y,y=wp.y-lane.y,local=uv2d.x,bay=w/bays,period=2.*bay;
 float p=mix(local,w-local,flip)/period,dp=f.x/period,j=salt*.021-.0105;
 vec4 lower=mix(${pairs[0]},${pairs[1]},pattern),high=mix(${pairs[3]},${pairs[2]},pattern);
 float lo=.51+salt*.15,hi=min(h-.48,lo+min(1.59,h*.43)),loTop=h*.59,hiTop=h*.83;
 float ratio=max(f.x/(bay*.39),f.y/max(.94,hi-lo));
 float gain=clamp(peiMidWallGain,0.,1.)*smoothstep(.105,.184,ratio)*
      (1.-smoothstep(1.08,1.66,ratio))*(1.-smoothstep(740.,1040.,dist));
 if(gain<=0.)return stock;
 float inset=.102/period;
 float pane0=midBays(p,dp,lower,j,0.)*midPlain(y,f.y,lo,hi);
 float trim0=midBays(p,dp,lower,j,inset)*midPlain(y,f.y,lo-.116,hi+.106)-pane0;
 float pane1=0.,trim1=0.;
 if(upper>.5){
  pane1=midBays(p,dp,high,j,0.)*midPlain(y,f.y,loTop,hiTop);
  trim1=midBays(p,dp,high,j,inset)*midPlain(y,f.y,loTop-.095,hiTop+.083)-pane1;
 }
 vec3 pigment=family<.5?${colors[0]}:family<1.5?${colors[1]}:${colors[2]};
 vec3 body=mix(source,pigment,.42+.09*salt);
 vec3 frame=mix(body,vec3(.678,.623,.531),.52);
 vec3 pane=mix(vec3(.062,.102,.117),vec3(.144,.199,.203),.24+.61*light);
 // Board courses fade before they can scintillate. The metre datum stays
 // horizontal across the inherited grade, including the stone-tone base.
 float lap=midPeriod((wp.y+.076*salt)/.232,f.y/.232,.08,.22);
 float basal=midPlain(y,f.y,-4.,.036);
 float cap=midPlain(wp.y-lane.z,f.y,-.231,-.015);
 float tone=1.+(.073*(salt-.5))-.10*lap*(1.-smoothstep(.14,.43,f.y));
 vec3 shell=mix(body*tone,body*vec3(.638,.673,.704),basal*.76);
 shell=mix(shell,frame,cap*.63);
 shell=mix(shell,frame,clamp(trim0+trim1,0.,1.)*.81);
 shell=mix(shell,pane,clamp(pane0+pane1,0.,1.)*.89);
 return mix(stock,shell,gain);
}
`;
const once=(s:string,p:string)=>s.indexOf(p)>=0&&s.indexOf(p)===s.lastIndexOf(p);
/** Same exact q032122 generic branch only. Fully authenticated original source
 * and linked program (not substrings alone) are required by any future host. */
export function graftMidWalls(vertex:string,fragment:string){
 if((vertex+fragment).includes('peiMidWall')||vertex.includes('owShellLane')||fragment.includes('peiEnvelopeLook')||
    ![COMMON,VDECL,VASSIGN].every(k=>once(vertex,k))||
    ![COMMON,MAIN,START,STOCK,END].every(k=>once(fragment,k)))return;
 return {
  vertexShader:vertex.replace(VDECL,VDECL+'\n attribute vec4 peiMidWallChart;flat varying vec4 peiMidWall;')
   .replace(VASSIGN,VASSIGN+'peiMidWall=peiMidWallChart;'),
  fragmentShader:fragment.replace(COMMON,COMMON+'\n flat varying vec4 peiMidWall;')
   .replace(MAIN,BODY+MAIN)
   .replace(START,' vec2 midFoot=vec2(.0001);if(peiMidWallGain>0.)midFoot=max(midFoot,vec2(fwidth(uv2d.x),fwidth(wp.y)));\n'+START)
   .replace(END,END+'\n  if(peiMidWallGain>0.&&facade==0.&&peiMidWall.w>.5)c=midFinish(c,tint,midFoot,peiMidWall,k,d);'),
 };
}
